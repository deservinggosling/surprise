/* ==========================================================================
   js/audio.js — Physical Foley Synthesizer + Warm Birthday Soundtrack Engine
   Supports custom MP3 via config.musicSrc OR built-in lush Rhodes/Celeste synth
   ========================================================================== */

window.RoomAudio = (() => {
  'use strict';

  let ctx = null;
  let noiseBuf = null;
  let sfxMaster = null;
  let unlocked = false;

  // Custom MP3 OR synthesized music-box/Rhodes state
  let audioEl = null;
  let usingFile = false;
  let playing = false;
  let userPaused = false;
  let duckLevel = 1;
  let musicTimer = null;
  let stepIdx = 0;
  let vinylGain = null;
  let musicGain = null;
  let listeners = [];

  // Lush Rhodes + Celeste Happy Birthday arrangement (melody, beats, warm chord)
  const HBD_SCORE = [
    [392.00, 0.72, [261.63, 329.63, 196.00]],
    [392.00, 0.28, null],
    [440.00, 1.00, [261.63, 329.63, 196.00]],
    [392.00, 1.00, null],
    [523.25, 1.00, [293.66, 392.00, 220.00]],
    [493.88, 2.00, [246.94, 349.23, 196.00]],

    [392.00, 0.72, [246.94, 349.23, 196.00]],
    [392.00, 0.28, null],
    [440.00, 1.00, [246.94, 349.23, 196.00]],
    [392.00, 1.00, null],
    [587.33, 1.00, [261.63, 329.63, 196.00]],
    [523.25, 2.00, [261.63, 329.63, 196.00]],

    [392.00, 0.72, [261.63, 329.63, 196.00]],
    [392.00, 0.28, null],
    [783.99, 1.00, [261.63, 329.63, 261.63]],
    [659.25, 1.00, null],
    [523.25, 1.00, [220.00, 261.63, 174.61]],
    [493.88, 1.00, null],
    [440.00, 1.65, [174.61, 220.00, 261.63]],

    [698.46, 0.72, [174.61, 220.00, 261.63]],
    [698.46, 0.28, null],
    [659.25, 1.00, [261.63, 329.63, 196.00]],
    [523.25, 1.00, null],
    [587.33, 1.00, [246.94, 293.66, 196.00]],
    [523.25, 2.60, [261.63, 329.63, 392.00, 130.81]]
  ];

  function emit() {
    listeners.forEach(fn => { try { fn({ playing, userPaused }); } catch (_) {} });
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
      musicGain.gain.value = 0.9;
      musicGain.connect(ctx.destination);
    }
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function init(musicSrc) {
    if (musicSrc && typeof musicSrc === 'string' && musicSrc.trim()) {
      audioEl = new Audio();
      audioEl.preload = 'auto';
      audioEl.loop = true;
      audioEl.src = musicSrc.trim();
      usingFile = true;
      audioEl.addEventListener('error', () => {
        usingFile = false;
        audioEl = null;
      });
    }
  }

  function unlock() {
    const c = ensureCtx();
    unlocked = true;
    if (c) {
      try {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch (_) {}
    }
    if (usingFile && audioEl && audioEl.paused && !playing) {
      try {
        const p = audioEl.play();
        audioEl.pause();
        if (p && p.catch) p.catch(() => {});
      } catch (_) {}
    }
  }

  /* ---- Rich Synthesized Foley Graph Helpers ---- */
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
  function noise(t, dur, filters, env, out, buf) {
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    s.buffer = buf || noiseBuf;
    s.loop = !buf;
    env(g.gain);
    wire(s, [...filters, g], out);
    s.start(t, buf ? 0 : Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }
  function tone(t, dur, f0, f1, peak, out) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    perc(g.gain, t, peak, 0.005, Math.max(0.01, dur - 0.005));
    wire(o, [g], out);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  function sweep(type, f0, f1, q, t, dur) {
    const b = filt(type, f0, q);
    b.frequency.setValueAtTime(f0, t);
    b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    return b;
  }

  const SFX = {
    // Pull-cord brass switch snap
    click(t, o) {
      noise(t, 0.032, [filt('bandpass', 2500, 1.4)], g => perc(g, t, 0.9, 0.002, 0.028), o);
    },
    // Vinyl needle drop thump + warm analog dust crackle
    crackle(t, o) {
      tone(t, 0.06, 92, 48, 0.72, o);
      const len = Math.floor(ctx.sampleRate * 0.95);
      const b = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = b.getChannelData(0);
      const n = 16 + Math.floor(Math.random() * 20);
      for (let i = 0; i < n; i++) {
        const at = Math.floor(Math.random() * (len - 200));
        const amp = 0.2 + Math.random() * 0.8;
        for (let j = 0; j < 110; j++) d[at + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / 22);
      }
      noise(t + 0.05, 0.95, [filt('bandpass', 3400, 0.55)], g => g.setValueAtTime(0.7, t), o, b);
    },
    // 35mm carousel projector slide motor kachunk
    kachunk(t, o) {
      tone(t, 0.12, 72, 58, 0.9, o);
      noise(t + 0.09, 0.04, [filt('bandpass', 1800, 2)], g => perc(g, t + 0.09, 0.6, 0.002, 0.038), o);
    },
    // Real wooden match scraping striker strip + flare whoosh
    strike(t, o) {
      noise(t, 0.18, [sweep('bandpass', 1200, 4100, 2.5, t, 0.18)], g => perc(g, t, 0.75, 0.01, 0.17), o);
      noise(t + 0.15, 0.3, [filt('lowpass', 1450, 0.7)], g => {
        g.setValueAtTime(0.0001, t + 0.15);
        g.linearRampToValueAtTime(0.36, t + 0.27);
        g.exponentialRampToValueAtTime(0.0001, t + 0.45);
      }, o);
    },
    // Candle wick catching fire soft bloom
    catch(t, o) {
      noise(t, 0.12, [filt('lowpass', 920, 0.7)], g => perc(g, t, 0.52, 0.02, 0.1), o);
    },
    // Heavy theatre breaker relay clunk for the marquee peak
    clunk(t, o) {
      tone(t, 0.26, 56, 44, 1.0, o);
      noise(t + 0.015, 0.03, [filt('highpass', 3000, 0.7), filt('bandpass', 2400, 8)], g => perc(g, t + 0.015, 0.82, 0.001, 0.029), o);
    },
    // Double confetti cannon pop
    pop(t, o) {
      [0, 0.095].forEach(d => {
        noise(t + d, 0.042, [filt('bandpass', 1020, 1)], g => perc(g, t + d, 0.9, 0.002, 0.038), o);
      });
    },
    // Thick cardstock cue card falling through air
    flip(t, o) {
      noise(t, 0.14, [sweep('bandpass', 3000, 1000, 1.2, t, 0.14)], g => perc(g, t, 0.48, 0.03, 0.11), o);
    },
    // Ghost light brass switch tick + faint hum
    tick(t, o) {
      noise(t, 0.012, [filt('bandpass', 3000, 1)], g => perc(g, t, 0.65, 0.001, 0.01), o);
      tone(t, 0.32, 120, 118, 0.09, o);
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
      setTimeout(() => { try { out.disconnect(); } catch (_) {} }, 1700);
    } catch (_) {}
  }

  /* ---- Lush Electric Piano / Music-Box Voice ---- */
  function playNote(freq, dur, peak = 0.075, warm = false) {
    try {
      const c = ensureCtx();
      if (!c || !musicGain) return;
      const now = c.currentTime;
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      const lp = c.createBiquadFilter();
      const g = c.createGain();
      const g2 = c.createGain();

      o1.type = 'sine';
      o2.type = warm ? 'sine' : 'triangle';
      o1.frequency.setValueAtTime(freq, now);
      o2.frequency.setValueAtTime(warm ? freq * 1.003 : freq * 2, now);
      g2.gain.value = warm ? 0.45 : 0.13;

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(warm ? 950 : 1900, now);
      lp.frequency.exponentialRampToValueAtTime(620, now + dur + 0.55);

      g.gain.setValueAtTime(0.0005, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0004, now + dur + 0.85);

      o1.connect(lp);
      o2.connect(g2);
      g2.connect(lp);
      lp.connect(g);
      g.connect(musicGain);

      o1.start(now);
      o2.start(now);
      o1.stop(now + dur + 0.92);
      o2.stop(now + dur + 0.92);
      o1.onended = () => {
        [o1, o2, g2, lp, g].forEach(n => { try { n.disconnect(); } catch (_) {} });
      };
    } catch (_) {}
  }

  function ensureVinylBed() {
    const c = ensureCtx();
    if (!c || vinylGain) return;
    const len = c.sampleRate * 3;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() < 0.0012 ? (Math.random() * 2 - 1) * 0.55 : (Math.random() * 2 - 1) * 0.014;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2300;
    vinylGain = c.createGain();
    vinylGain.gain.value = 0;
    src.connect(hp);
    hp.connect(vinylGain);
    vinylGain.connect(c.destination);
    src.start();
  }

  function stepSynth() {
    if (!playing || usingFile) return;
    const [freq, beats, chord] = HBD_SCORE[stepIdx % HBD_SCORE.length];
    const dur = beats * 0.58;
    playNote(freq, dur, 0.082, false);
    if (chord) chord.forEach(cf => playNote(cf, dur * 1.25, 0.025, true));
    stepIdx = (stepIdx + 1) % HBD_SCORE.length;
    musicTimer = setTimeout(stepSynth, dur * 1000);
  }

  function startMusic(restart = false) {
    if (userPaused) return;
    unlock();
    playing = true;
    clearTimeout(musicTimer);
    if (usingFile && audioEl) {
      if (restart) { try { audioEl.currentTime = 0; } catch (_) {} }
      audioEl.volume = duckLevel;
      audioEl.play().catch(() => {});
    } else {
      if (restart) stepIdx = 0;
      const c = ensureCtx();
      ensureVinylBed();
      if (musicGain && c) musicGain.gain.setTargetAtTime(0.9 * duckLevel, c.currentTime, 0.15);
      if (vinylGain && c) vinylGain.gain.setTargetAtTime(0.045 * duckLevel, c.currentTime, 0.2);
      musicTimer = setTimeout(stepSynth, 180);
    }
    emit();
  }

  function stopMusic() {
    playing = false;
    clearTimeout(musicTimer);
    if (usingFile && audioEl) {
      try { audioEl.pause(); } catch (_) {}
    }
    if (vinylGain && ctx) vinylGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    emit();
  }

  function duck(level, ms = 1000) {
    duckLevel = Math.max(0, Math.min(1, level));
    const tc = Math.max(0.05, ms / 3000);
    if (usingFile && audioEl) {
      audioEl.volume = duckLevel;
    } else if (ctx) {
      if (musicGain) musicGain.gain.setTargetAtTime(0.9 * duckLevel, ctx.currentTime, tc);
      if (vinylGain && playing) vinylGain.gain.setTargetAtTime(0.045 * duckLevel, ctx.currentTime, tc);
    }
  }

  function hush(ms = 1200) {
    duck(0, ms);
    if (ms <= 0) {
      clearTimeout(musicTimer);
      if (usingFile && audioEl) { try { audioEl.pause(); } catch (_) {} }
    } else {
      setTimeout(() => {
        if (duckLevel <= 0.02) {
          clearTimeout(musicTimer);
          if (usingFile && audioEl) { try { audioEl.pause(); } catch (_) {} }
        }
      }, ms);
    }
  }

  function toggle() {
    if (playing && !userPaused) {
      userPaused = true;
      stopMusic();
    } else {
      userPaused = false;
      duckLevel = Math.max(0.55, duckLevel);
      startMusic(false);
    }
  }

  function fanfare() {
    if (userPaused) return;
    [261.63, 329.63, 392.00, 493.88, 523.25, 659.25].forEach((f, i) => {
      setTimeout(() => playNote(f, 1.15, 0.052, false), i * 62);
    });
  }

  return {
    init,
    unlock,
    sfx,
    playNote,
    fanfare,
    startMusic,
    stopMusic,
    duck,
    hush,
    toggle,
    isPlaying: () => playing && !userPaused,
    onChange: fn => listeners.push(fn)
  };
})();
