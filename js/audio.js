/* ==========================================================================
   js/audio.js — Dual Native MP3 Engine (Shizuka hbd.mp3 + Level Five tumi.mp3)
   + On-Demand Lightweight Foley SFX & Optional Midnight Rain Ambience
   Zero WebAudio CPU overhead during music playback (hardware-decoded <audio>).
   ========================================================================== */

window.RoomAudio = (() => {
  'use strict';

  let ctx = null;
  let noiseBuf = null;
  let sfxMaster = null;

  // Dual native <audio> tracks (never routed through WebAudio -> 0% JS CPU!)
  const tracks = {};
  let activeTrackKey = 'birthday';
  let audioEl = null;
  let usingFile = false;
  let playing = false;
  let userPaused = false;
  let duckLevel = 1;
  let fadeTimer = 0;

  let musicGain = null;
  let rainGain = null;
  let rainOn = false;

  let listeners = [];
  let rainListeners = [];

  function emit() {
    listeners.forEach(fn => { try { fn({ playing, userPaused, track: activeTrackKey }); } catch (_) {} });
  }
  function emitRain() {
    rainListeners.forEach(fn => { try { fn({ rainOn }); } catch (_) {} });
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try { ctx.resume().catch(() => {}); } catch (_) {}
    }
    if (!sfxMaster) {
      sfxMaster = ctx.createGain();
      sfxMaster.gain.value = 0.34;
      sfxMaster.connect(ctx.destination);
    }
    if (!musicGain) {
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.85;
      musicGain.connect(ctx.destination);
    }
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, Math.min(ctx.sampleRate, 24000), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function makeAudio(src, preload = 'auto') {
    if (!src || typeof src !== 'string' || !src.trim()) return null;
    const el = new Audio();
    el.preload = preload;
    el.loop = true;
    el.playsInline = true;
    el.src = src.trim();
    return el;
  }

  function init(birthdaySrc, finaleSrc) {
    if (birthdaySrc) tracks.birthday = makeAudio(birthdaySrc, 'auto');
    if (finaleSrc) tracks.finale = makeAudio(finaleSrc, 'metadata');
    useTrack('birthday', false);
  }

  function useTrack(key, autoStart = false, restart = false) {
    const next = tracks[key] || tracks.birthday || tracks.finale || null;
    if (audioEl && audioEl !== next) {
      clearInterval(fadeTimer);
      fadeTimer = 0;
      try { audioEl.pause(); } catch (_) {}
    }
    activeTrackKey = key;
    audioEl = next;
    usingFile = !!audioEl;
    if (!autoStart) {
      playing = false;
      emit();
      return;
    }
    userPaused = false;
    startMusic(restart);
  }

  function unlock() {
    ensureCtx();
  }

  /* ---- Lightweight Foley Helpers (Clean disconnect in onended) ---- */
  function filt(type, f, q = 1) {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  }
  function perc(p, t, peak, attack, decay) {
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(peak, t + attack);
    p.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function wire(src, nodes, out) {
    const all = [src, ...nodes];
    for (let i = 0; i < all.length - 1; i++) all[i].connect(all[i + 1]);
    all[all.length - 1].connect(out);
    src.onended = () => all.forEach(n => { try { n.disconnect(); } catch (_) {} });
  }
  function noise(t, dur, filters, env, out) {
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    s.buffer = noiseBuf;
    s.loop = true;
    env(g.gain);
    wire(s, [...filters, g], out);
    s.start(t, Math.random() * 0.35);
    s.stop(t + dur + 0.04);
  }
  function tone(t, dur, f0, f1, peak, out, type = 'sine') {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    perc(g.gain, t, peak, 0.005, Math.max(0.01, dur - 0.005));
    wire(o, [g], out);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  function sweep(type, f0, f1, q, t, dur) {
    const b = filt(type, f0, q);
    b.frequency.setValueAtTime(f0, t);
    b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    return b;
  }

  const SFX = {
    click(t, o) {
      noise(t, 0.03, [filt('bandpass', 2500, 1.4)], g => perc(g, t, 0.85, 0.002, 0.026), o);
    },
    crackle(t, o) {
      tone(t, 0.06, 92, 48, 0.7, o);
      noise(t + 0.04, 0.24, [filt('bandpass', 3200, 0.8)], g => perc(g, t + 0.04, 0.26, 0.01, 0.22), o);
    },
    kachunk(t, o) {
      tone(t, 0.11, 72, 58, 0.85, o);
      noise(t + 0.08, 0.038, [filt('bandpass', 1800, 2)], g => perc(g, t + 0.08, 0.55, 0.002, 0.034), o);
    },
    strike(t, o) {
      noise(t, 0.16, [sweep('bandpass', 1200, 4000, 2.4, t, 0.16)], g => perc(g, t, 0.72, 0.01, 0.15), o);
      noise(t + 0.14, 0.24, [filt('lowpass', 1400, 0.7)], g => perc(g, t + 0.14, 0.34, 0.06, 0.18), o);
    },
    catch(t, o) {
      noise(t, 0.11, [filt('lowpass', 920, 0.7)], g => perc(g, t, 0.48, 0.02, 0.09), o);
    },
    whoosh(t, o) {
      noise(t, 0.5, [sweep('bandpass', 720, 260, 0.9, t, 0.5)], g => perc(g, t, 0.42, 0.09, 0.4), o);
      tone(t + 0.06, 0.44, 523.25, 783.99, 0.12, o, 'sine');
    },
    scratch(t, o) {
      noise(t, 0.045, [filt('bandpass', 3300, 2)], g => perc(g, t, 0.3, 0.004, 0.04), o);
    },
    clunk(t, o) {
      tone(t, 0.24, 56, 44, 0.95, o);
      noise(t + 0.015, 0.028, [filt('bandpass', 2400, 6)], g => perc(g, t + 0.015, 0.76, 0.001, 0.026), o);
    },
    pop(t, o) {
      noise(t, 0.04, [filt('bandpass', 1020, 1)], g => perc(g, t, 0.85, 0.002, 0.036), o);
      noise(t + 0.09, 0.04, [filt('bandpass', 1120, 1)], g => perc(g, t + 0.09, 0.8, 0.002, 0.036), o);
    },
    whistle(t, o) {
      tone(t, 0.38, 720 + Math.random() * 140, 1920 + Math.random() * 260, 0.075, o, 'sine');
      noise(t, 0.36, [sweep('bandpass', 1000, 2500, 4.5, t, 0.36)], g => perc(g, t, 0.18, 0.06, 0.3), o);
    },
    boom(t, o) {
      tone(t, 0.32, 114, 34, 0.88, o, 'sine');
      noise(t, 0.32, [sweep('lowpass', 880, 200, 0.8, t, 0.32)], g => perc(g, t, 0.78, 0.006, 0.31), o);
      noise(t + 0.12, 0.14, [filt('bandpass', 4200, 2.2)], g => perc(g, t + 0.12, 0.24, 0.01, 0.13), o);
    },
    lemon(t, o) {
      [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
        tone(t + i * 0.06, 0.26, f, f * 1.004, 0.18, o, 'triangle');
      });
    },
    flip(t, o) {
      noise(t, 0.12, [sweep('bandpass', 2800, 1000, 1.2, t, 0.12)], g => perc(g, t, 0.45, 0.025, 0.095), o);
    },
    tick(t, o) {
      noise(t, 0.012, [filt('bandpass', 3000, 1)], g => perc(g, t, 0.62, 0.001, 0.01), o);
      tone(t, 0.26, 120, 118, 0.08, o);
    },
    knock(t, o) {
      // Authentic hollow dark-wood knuckle knock (warm cavity thump + crisp wooden tap!)
      tone(t, 0.11, 198, 108, 0.92, o, 'sine');
      tone(t, 0.065, 340, 210, 0.42, o, 'triangle');
      noise(t, 0.036, [filt('bandpass', 920, 2.2)], g => perc(g, t, 0.72, 0.002, 0.032), o);
    },
    footsteps(t, o) {
      // Two soft muffled footsteps approaching behind the wooden door
      [0, 0.24].forEach((dt, idx) => {
        tone(t + dt, 0.09, 106 - idx * 8, 62, 0.36, o, 'sine');
        noise(t + dt, 0.055, [filt('lowpass', 420, 0.9)], g => perc(g, t + dt, 0.28, 0.008, 0.045), o);
      });
    },
    slide(t, o) {
      // Crisp metallic brass peephole shutter sliding open
      noise(t, 0.11, [sweep('bandpass', 1500, 3600, 3.2, t, 0.11)], g => perc(g, t, 0.56, 0.01, 0.095), o);
      tone(t + 0.095, 0.08, 1380, 960, 0.22, o, 'triangle');
    },
    deadbolt(t, o) {
      // Mechanical brass deadbolt turn + warm subtle wooden door swing open
      tone(t, 0.12, 88, 52, 0.9, o, 'sine');
      noise(t + 0.01, 0.032, [filt('bandpass', 2600, 5.5)], g => perc(g, t + 0.01, 0.78, 0.002, 0.028), o);
      noise(t + 0.18, 0.42, [sweep('bandpass', 540, 860, 5.2, t + 0.18, 0.42)], g => perc(g, t + 0.18, 0.22, 0.08, 0.34), o);
    }
  };

  function sfx(name, gain = 1) {
    try {
      const c = ensureCtx();
      if (!c || userPaused || !SFX[name]) return;
      const out = c.createGain();
      out.gain.value = gain;
      out.connect(sfxMaster);
      SFX[name](c.currentTime + 0.005, out);
      setTimeout(() => { try { out.disconnect(); } catch (_) {} }, 1200);
    } catch (_) {}
  }

  function playNote(freq, dur, peak = 0.065) {
    try {
      const c = ensureCtx();
      if (!c || !musicGain) return;
      const now = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0004, now + dur + 0.55);
      o.connect(g);
      g.connect(musicGain);
      o.start(now);
      o.stop(now + dur + 0.6);
      o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} };
    } catch (_) {}
  }

  /* ---- Optional Procedural Midnight Rain Bed ---- */
  function ensureRainBed() {
    const c = ensureCtx();
    if (!c || rainGain) return;
    const len = c.sampleRate * 3;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
      b6 = w * 0.115926;
      ch[i] = Math.max(-1, Math.min(1, pink));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 740;
    rainGain = c.createGain();
    rainGain.gain.value = 0;
    src.connect(lp);
    lp.connect(rainGain);
    rainGain.connect(c.destination);
    src.start();
  }

  function setRain(on, fadeSec = 0.55) {
    unlock();
    ensureRainBed();
    rainOn = !!on;
    if (rainGain && ctx) {
      rainGain.gain.setTargetAtTime(rainOn ? 0.18 : 0, ctx.currentTime, Math.max(0.08, fadeSec / 3));
    }
    emitRain();
  }
  function toggleRain() { setRain(!rainOn, 0.45); }

  function fadeAudioTo(target, ms, onDone) {
    clearInterval(fadeTimer);
    fadeTimer = 0;
    const to = Math.max(0, Math.min(1, target));
    if (!audioEl) { if (onDone) onDone(); return; }
    if (!ms || ms <= 40) {
      try { audioEl.volume = to; } catch (_) {}
      if (onDone) onDone();
      return;
    }
    const from = audioEl.volume;
    const steps = Math.max(4, Math.round(ms / 45));
    let n = 0;
    fadeTimer = setInterval(() => {
      n++;
      const k = Math.min(1, n / steps);
      try { audioEl.volume = Math.max(0, Math.min(1, from + (to - from) * k)); } catch (_) {}
      if (k >= 1) {
        clearInterval(fadeTimer);
        fadeTimer = 0;
        if (onDone) onDone();
      }
    }, 45);
  }

  function startMusic(restart = false) {
    if (userPaused) return;
    playing = true;
    clearInterval(fadeTimer);
    if (usingFile && audioEl) {
      if (restart) { try { audioEl.currentTime = 0; } catch (_) {} }
      try { audioEl.volume = Math.max(0.05, duckLevel); } catch (_) {}
      const p = audioEl.play();
      if (p && p.catch) p.catch(() => {});
    }
    emit();
  }

  function stopMusic() {
    playing = false;
    clearInterval(fadeTimer);
    if (usingFile && audioEl) {
      try { audioEl.pause(); } catch (_) {}
    }
    emit();
  }

  function duck(level, ms = 900) {
    duckLevel = Math.max(0, Math.min(1, level));
    if (usingFile && audioEl) fadeAudioTo(duckLevel, ms);
  }

  function hush(ms = 1200) {
    duckLevel = 0;
    if (usingFile && audioEl) {
      fadeAudioTo(0, ms, () => {
        if (duckLevel <= 0.02 && audioEl) { try { audioEl.pause(); } catch (_) {} }
      });
    }
  }

  function toggle() {
    if (playing && !userPaused) {
      userPaused = true;
      stopMusic();
    } else {
      userPaused = false;
      duckLevel = Math.max(0.7, duckLevel);
      startMusic(false);
    }
  }

  function seek(sec) {
    if (!usingFile || !audioEl) return;
    const dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 237;
    try { audioEl.currentTime = Math.max(0, Math.min(dur - 0.1, sec)); } catch (_) {}
  }

  function fanfare() {
    if (userPaused) return;
    [261.63, 329.63, 392.00, 523.25].forEach((f, i) => {
      setTimeout(() => playNote(f, 0.9, 0.045), i * 65);
    });
  }

  function getProgress() {
    if (!usingFile || !audioEl) return null;
    const cur = isFinite(audioEl.currentTime) ? audioEl.currentTime : 0;
    const dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : (activeTrackKey === 'finale' ? 237.2 : 77.4);
    return { cur, dur, pct: Math.max(0, Math.min(1, cur / dur)), track: activeTrackKey };
  }

  function preloadTrack(key) {
    const t = tracks[key];
    if (t && t.preload !== 'auto') {
      t.preload = 'auto';
      try { t.load(); } catch (_) {}
    }
  }

  return {
    init,
    useTrack,
    preloadTrack,
    getTrack: () => activeTrackKey,
    unlock,
    sfx,
    playNote,
    fanfare,
    startMusic,
    stopMusic,
    duck,
    hush,
    toggle,
    seek,
    setRain,
    toggleRain,
    isRainOn: () => rainOn,
    onRainChange: fn => rainListeners.push(fn),
    isPlaying: () => playing && !userPaused,
    getProgress,
    onChange: fn => listeners.push(fn)
  };
})();
