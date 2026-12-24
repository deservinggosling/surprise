/* ==========================================================================
   BIRTHDAY WORLD — CORE ENGINE (js/engine.js)
   10-Mood Scroll-Morph Atmosphere · Passport & Clues · Studio Audio · PNG Export
   ========================================================================== */

window.BdayEngine = (() => {
  'use strict';

  /* ------------------------------------------------------------------------
     HAPTICS & STUDIO TOAST
     ------------------------------------------------------------------------ */
  function haptic(pattern = 12) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('studioToast');
    const txt = document.getElementById('studioToastText');
    if (!el || !txt) return;
    txt.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ------------------------------------------------------------------------
     BIRTHDAY PASSPORT, 8 STAMPS, 5 HIDDEN STARS & 4 VAULT CLUES
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = 'bday_dec29_world_v2';
  const state = {
    stamps: {},
    stars: {},
    clues: {},
    particleMode: 'gold'
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved) {
      Object.assign(state.stamps, saved.stamps || {});
      Object.assign(state.stars, saved.stars || {});
      Object.assign(state.clues, saved.clues || {});
      if (saved.particleMode) state.particleMode = saved.particleMode;
    }
  } catch (_) {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function refreshPassportUI() {
    const stampCount = Object.keys(state.stamps).length;
    const starCount = Object.keys(state.stars).length;
    const clueCount = Object.keys(state.clues).length;
    const pct = Math.min(100, Math.round(((stampCount + starCount * 0.6) / 12) * 100));

    const navCount = document.getElementById('navStampCount');
    if (navCount) navCount.textContent = `${stampCount}/9`;
    const pStamps = document.getElementById('pStatStamps');
    if (pStamps) pStamps.textContent = `0${stampCount} / 09`;
    const pStars = document.getElementById('pStatStars');
    if (pStars) pStars.textContent = `0${starCount} / 05`;
    const pPct = document.getElementById('pStatPct');
    if (pPct) pPct.textContent = `${pct}%`;

    document.querySelectorAll('[data-stamp-badge]').forEach(el => {
      const id = el.getAttribute('data-stamp-badge');
      const has = !!state.stamps[id];
      el.classList.toggle('earned', has);
      el.textContent = has ? 'STAMPED ✓' : 'UNEXPLORED';
    });

    document.querySelectorAll('[data-hidden-star]').forEach(btn => {
      const id = btn.getAttribute('data-hidden-star');
      btn.classList.toggle('found', !!state.stars[id]);
    });

    const vaultDigits = { 1: '2', 2: '9', 3: '1', 4: '2' };
    document.querySelectorAll('[data-clue-slot]').forEach(el => {
      const slot = el.getAttribute('data-clue-slot');
      if (state.clues[slot]) {
        el.classList.add('found');
        el.textContent = `DIGIT ${slot}: ${vaultDigits[slot]}`;
      }
    });

    const statClues = document.getElementById('statClues');
    if (statClues) statClues.textContent = `0${clueCount} / 04`;
  }

  function earnStamp(id, label) {
    if (state.stamps[id]) return;
    state.stamps[id] = true;
    saveState();
    refreshPassportUI();
    haptic([15, 30, 20]);
    showToast(`PASSPORT STAMP UNLOCKED · ${label}`);
  }

  function unlockClue(slot, digit, sourceLabel) {
    if (state.clues[slot]) return;
    state.clues[slot] = true;
    saveState();
    refreshPassportUI();
    showToast(`VAULT CLUE #${slot} FOUND: DIGIT “${digit}” (${sourceLabel})`);
  }

  function collectHiddenStar(id, ev) {
    if (state.stars[id]) {
      showToast(`STAR #${id} ALREADY COLLECTED (${Object.keys(state.stars).length}/5)`);
      return;
    }
    state.stars[id] = true;
    saveState();
    refreshPassportUI();
    haptic([18, 25, 35]);
    burstEmbers(55, ev ? ev.clientX : null, ev ? ev.clientY : null);
    playChimePing();
    const n = Object.keys(state.stars).length;
    showToast(n === 5
      ? 'ALL 5 HIDDEN STARS FOUND · MASTER EXPLORER!'
      : `HIDDEN STAR #${id} DISCOVERED (${n}/5)`);
  }

  /* ------------------------------------------------------------------------
     10-MOOD CONTINUOUS LIQUID SCROLL-MORPHING LIVING BACKGROUND
     ------------------------------------------------------------------------ */
  const MOODS = [
    { label: '01 · MIDNIGHT EVE',    top: [7, 6, 12],   bot: [14, 10, 20], orbA: [226, 190, 125], orbB: [158, 106, 132], accent: [226, 190, 125] },
    { label: '02 · CANDLELIGHT',     top: [24, 13, 8],  bot: [12, 7, 6],   orbA: [250, 180, 88],  orbB: [188, 92, 54],   accent: [248, 196, 114] },
    { label: '03 · BLUE HOUR',       top: [12, 16, 34], bot: [24, 14, 28], orbA: [228, 146, 142], orbB: [94, 126, 202],  accent: [234, 168, 158] },
    { label: '04 · WISH SKY',        top: [5, 10, 28],  bot: [10, 19, 44], orbA: [244, 196, 112], orbB: [74, 122, 220],  accent: [246, 208, 136] },
    { label: '05 · BDAY ARCADE',     top: [24, 10, 36], bot: [12, 6, 22],  orbA: [244, 136, 178], orbB: [156, 104, 236], accent: [248, 164, 192] },
    { label: '06 · THIS OR THAT',    top: [28, 12, 24], bot: [14, 8, 18],  orbA: [242, 164, 128], orbB: [198, 92, 138],  accent: [244, 182, 148] },
    { label: '07 · SQUAD WISHES',    top: [12, 14, 26], bot: [18, 11, 22], orbA: [192, 168, 236], orbB: [226, 180, 126], accent: [212, 192, 244] },
    { label: '08 · PHOTO BOOTH',     top: [22, 16, 12], bot: [12, 9, 10],  orbA: [234, 176, 114], orbB: [176, 124, 96],  accent: [240, 194, 136] },
    { label: '09 · VINYL LOUNGE',    top: [7, 22, 20],  bot: [6, 13, 15],  orbA: [222, 186, 116], orbB: [56, 158, 138],  accent: [126, 218, 194] },
    { label: '10 · VAULT & FINALE',  top: [26, 10, 18], bot: [12, 8, 16],  orbA: [250, 210, 138], orbB: [216, 116, 142], accent: [250, 214, 148] }
  ];

  const morphCanvas = document.getElementById('morphBgCanvas');
  const mCtx = morphCanvas.getContext('2d');
  const emberCanvas = document.getElementById('emberCanvas');
  const eCtx = emberCanvas.getContext('2d');

  let moodSections = [];
  let pointerX = 0.5, pointerY = 0.5;
  let scrollVel = 0, lastScrollY = window.scrollY;
  let morphTime = 0, activeMoodIdx = 0;
  let bgMotes = [], embers = [];

  const curColor = {
    top: [...MOODS[0].top],
    bot: [...MOODS[0].bot],
    orbA: [...MOODS[0].orbA],
    orbB: [...MOODS[0].orbB],
    accent: [...MOODS[0].accent]
  };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpRGB(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
  function rgbStr(c, a = 1) {
    return a >= 1
      ? `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`
      : `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  }

  function initBgMotes() {
    bgMotes = [];
    for (let i = 0; i < 62; i++) {
      bgMotes.push({
        x: Math.random() * morphCanvas.width,
        y: Math.random() * morphCanvas.height,
        r: Math.random() * 2.6 + 0.7,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -Math.random() * 0.35 - 0.08,
        phase: Math.random() * Math.PI * 2,
        depth: Math.random() * 1.5 + 0.35,
        spark: i % 5 === 0
      });
    }
  }

  function computeScrollMood() {
    const vh = window.innerHeight;
    const probeY = window.scrollY + vh * 0.45;
    if (moodSections.length === 0) return { i0: 0, i1: 0, t: 0 };
    const centers = moodSections.map(s => s.offsetTop + Math.min(s.offsetHeight * 0.35, vh * 0.45));
    if (probeY <= centers[0]) return { i0: 0, i1: 0, t: 0 };
    const last = centers.length - 1;
    if (probeY >= centers[last]) return { i0: last, i1: last, t: 0 };
    for (let i = 0; i < last; i++) {
      if (probeY >= centers[i] && probeY <= centers[i + 1]) {
        const rawT = (probeY - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
        return { i0: i, i1: i + 1, t: rawT * rawT * (3 - 2 * rawT) };
      }
    }
    return { i0: 0, i1: 0, t: 0 };
  }

  function burstEmbers(count = 75, originX = null, originY = null) {
    const cx = originX !== null ? originX : emberCanvas.width * 0.5;
    const cy = originY !== null ? originY : emberCanvas.height * 0.42;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * 5.2 + 1.4;
      embers.push({
        x: originX !== null ? cx : emberCanvas.width * (0.18 + Math.random() * 0.64),
        y: originY !== null ? cy : emberCanvas.height * (0.28 + Math.random() * 0.36),
        vx: originX !== null ? Math.cos(ang) * spd : (Math.random() - 0.5) * 5.2,
        vy: originY !== null ? Math.sin(ang) * spd - 2.2 : -Math.random() * 5.4 - 1.5,
        r: Math.random() * 2.5 + 0.9,
        life: 1,
        decay: Math.random() * 0.012 + 0.006,
        color: i % 3 === 0 ? '#ffbfd1' : '#fae2b6'
      });
    }
  }

  function renderAtmosphere() {
    morphTime += 0.005;
    scrollVel *= 0.9;

    const { i0, i1, t } = computeScrollMood();
    const m0 = MOODS[Math.min(i0, MOODS.length - 1)];
    const m1 = MOODS[Math.min(i1, MOODS.length - 1)];

    const targetTop = lerpRGB(m0.top, m1.top, t);
    const targetBot = lerpRGB(m0.bot, m1.bot, t);
    const targetOrbA = lerpRGB(m0.orbA, m1.orbA, t);
    const targetOrbB = lerpRGB(m0.orbB, m1.orbB, t);
    const targetAcc = lerpRGB(m0.accent, m1.accent, t);

    for (let k = 0; k < 3; k++) {
      curColor.top[k] = lerp(curColor.top[k], targetTop[k], 0.1);
      curColor.bot[k] = lerp(curColor.bot[k], targetBot[k], 0.1);
      curColor.orbA[k] = lerp(curColor.orbA[k], targetOrbA[k], 0.1);
      curColor.orbB[k] = lerp(curColor.orbB[k], targetOrbB[k], 0.1);
      curColor.accent[k] = lerp(curColor.accent[k], targetAcc[k], 0.1);
    }

    const nearest = t < 0.5 ? i0 : i1;
    if (nearest !== activeMoodIdx) {
      activeMoodIdx = nearest;
      const lbl = document.getElementById('moodLabel');
      if (lbl) lbl.textContent = MOODS[nearest].label;
    }
    document.documentElement.style.setProperty('--mood-accent', rgbStr(curColor.accent));

    const w = morphCanvas.width, h = morphCanvas.height;
    const bgGrad = mCtx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, rgbStr(curColor.top));
    bgGrad.addColorStop(1, rgbStr(curColor.bot));
    mCtx.fillStyle = bgGrad;
    mCtx.fillRect(0, 0, w, h);

    // Dual shifting liquid aurora orbs
    const ax = w * (0.22 + 0.18 * Math.sin(morphTime * 0.9)) + (pointerX - 0.5) * 38;
    const ay = h * (0.24 + 0.14 * Math.cos(morphTime * 0.7)) + (pointerY - 0.5) * 28;
    const gA = mCtx.createRadialGradient(ax, ay, 0, ax, ay, Math.max(w, h) * 0.62);
    gA.addColorStop(0, rgbStr(curColor.orbA, 0.22));
    gA.addColorStop(0.52, rgbStr(curColor.orbA, 0.05));
    gA.addColorStop(1, 'rgba(0,0,0,0)');
    mCtx.fillStyle = gA;
    mCtx.fillRect(0, 0, w, h);

    const bx = w * (0.78 + 0.16 * Math.cos(morphTime * 0.8)) - (pointerX - 0.5) * 34;
    const by = h * (0.74 + 0.14 * Math.sin(morphTime * 0.65)) - (pointerY - 0.5) * 26;
    const gB = mCtx.createRadialGradient(bx, by, 0, bx, by, Math.max(w, h) * 0.58);
    gB.addColorStop(0, rgbStr(curColor.orbB, 0.2));
    gB.addColorStop(0.52, rgbStr(curColor.orbB, 0.05));
    gB.addColorStop(1, 'rgba(0,0,0,0)');
    mCtx.fillStyle = gB;
    mCtx.fillRect(0, 0, w, h);

    // Selectable ambient particle mode
    const mode = state.particleMode;
    const ox = (pointerX - 0.5) * 16;
    const oy = (pointerY - 0.5) * 12;
    for (const m of bgMotes) {
      m.phase += 0.028;
      if (mode === 'petals') {
        m.x += Math.sin(m.phase) * 0.55 + 0.18;
        m.y += 0.55 + Math.abs(m.vy) * 0.6 - scrollVel * 0.04;
      } else if (mode === 'stars') {
        m.x -= 0.45;
        m.y += 0.75 - scrollVel * 0.05;
      } else if (mode === 'fireflies') {
        m.x += Math.sin(m.phase * 0.8) * 0.6;
        m.y += Math.cos(m.phase * 0.7) * 0.45 - scrollVel * 0.05;
      } else {
        m.x += m.vx;
        m.y += m.vy - scrollVel * 0.055 * m.depth;
      }
      if (m.y < -16) { m.y = h + 16; m.x = Math.random() * w; }
      if (m.y > h + 16) { m.y = -16; m.x = Math.random() * w; }
      if (m.x < -16) m.x = w + 16;
      if (m.x > w + 16) m.x = -16;

      const px = m.x + ox * m.depth;
      const py = m.y + oy * m.depth;
      const pulse = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(m.phase));

      if (mode === 'petals') {
        mCtx.save();
        mCtx.translate(px, py);
        mCtx.rotate(m.phase);
        mCtx.fillStyle = `rgba(242, 168, 186, ${(pulse * 0.68).toFixed(2)})`;
        mCtx.beginPath();
        mCtx.ellipse(0, 0, m.r * 2.2, m.r * 1.0, 0, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.restore();
      } else if (mode === 'fireflies') {
        const ff = mCtx.createRadialGradient(px, py, 0, px, py, m.r * 4.5);
        ff.addColorStop(0, `rgba(255, 232, 146, ${(pulse * 0.95).toFixed(2)})`);
        ff.addColorStop(1, 'rgba(255, 232, 146, 0)');
        mCtx.fillStyle = ff;
        mCtx.beginPath();
        mCtx.arc(px, py, m.r * 4.5, 0, Math.PI * 2);
        mCtx.fill();
      } else if (mode === 'stars') {
        mCtx.strokeStyle = rgbStr(curColor.accent, pulse * 0.65);
        mCtx.lineWidth = 1.2;
        mCtx.beginPath();
        mCtx.moveTo(px, py);
        mCtx.lineTo(px + 6, py - 10);
        mCtx.stroke();
      } else {
        mCtx.fillStyle = rgbStr(curColor.accent, Math.min(0.82, pulse));
        if (m.spark) {
          const s = m.r * 1.9;
          mCtx.beginPath();
          mCtx.moveTo(px, py - s); mCtx.lineTo(px + s * 0.35, py - s * 0.35);
          mCtx.lineTo(px + s, py); mCtx.lineTo(px + s * 0.35, py + s * 0.35);
          mCtx.lineTo(px, py + s); mCtx.lineTo(px - s * 0.35, py + s * 0.35);
          mCtx.lineTo(px - s, py); mCtx.lineTo(px - s * 0.35, py - s * 0.35);
          mCtx.closePath(); mCtx.fill();
        } else {
          mCtx.beginPath(); mCtx.arc(px, py, m.r, 0, Math.PI * 2); mCtx.fill();
        }
      }
    }

    // Celebratory embers
    eCtx.clearRect(0, 0, emberCanvas.width, emberCanvas.height);
    embers = embers.filter(p => p.life > 0.02);
    for (const p of embers) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.055; p.vx *= 0.99; p.life -= p.decay;
      eCtx.save();
      eCtx.globalAlpha = Math.max(0, p.life);
      eCtx.fillStyle = p.color;
      eCtx.shadowColor = p.color;
      eCtx.shadowBlur = 12;
      eCtx.beginPath();
      eCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      eCtx.fill();
      eCtx.restore();
    }

    requestAnimationFrame(renderAtmosphere);
  }

  /* ------------------------------------------------------------------------
     STUDIO WEB AUDIO ENGINE (PIANO, VINYL, AMBIENT LO-FI MIXER, FIREWORKS)
     ------------------------------------------------------------------------ */
  let audioCtx = null;
  let isPlaying = false;
  let currentTrack = 0;
  let seqTimer = null;
  let seqStep = 0;
  const ambientNodes = { rain: null, vinyl: null, fire: null };

  const TRACKS = [
    {
      name: 'Midnight Birthday (Celeste)',
      bpm: 108,
      notes: [
        [392.0, 0.75], [392.0, 0.25], [440.0, 1], [392.0, 1], [523.25, 1], [493.88, 2],
        [392.0, 0.75], [392.0, 0.25], [440.0, 1], [392.0, 1], [587.33, 1], [523.25, 2],
        [392.0, 0.75], [392.0, 0.25], [783.99, 1], [659.25, 1], [523.25, 1], [493.88, 1], [440.0, 1.5],
        [698.46, 0.75], [698.46, 0.25], [659.25, 1], [523.25, 1], [587.33, 1], [523.25, 2.5]
      ]
    },
    {
      name: 'Dhaka Rooftop Lo-Fi (Maj9)',
      bpm: 78,
      chords: [
        [[220.0, 261.63, 329.63, 392.0, 493.88], 2],
        [[174.61, 220.0, 261.63, 329.63, 392.0], 2],
        [[196.0, 246.94, 293.66, 349.23, 440.0], 2],
        [[261.63, 329.63, 392.0, 493.88, 587.33], 2]
      ]
    },
    {
      name: 'Golden Hour Horizon (Pad)',
      bpm: 64,
      chords: [
        [[146.83, 220.0, 293.66, 369.99, 440.0], 3],
        [[130.81, 196.0, 261.63, 329.63, 392.0], 3],
        [[164.81, 246.94, 329.63, 392.0, 493.88], 3]
      ]
    }
  ];

  function bootAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function playWarmVoice(freq, durSec = 0.6, gainPeak = 0.085) {
    try {
      bootAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const harm = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      const hg = audioCtx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      harm.frequency.setValueAtTime(freq * 2, now);
      hg.gain.value = 0.16;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      g.gain.setValueAtTime(0.0008, now);
      g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0006, now + durSec + 0.65);
      osc.connect(lp); harm.connect(hg); hg.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
      osc.start(now); harm.start(now);
      osc.stop(now + durSec + 0.7); harm.stop(now + durSec + 0.7);
    } catch (_) {}
  }

  function playCelebrationChord() {
    [261.63, 329.63, 392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
      setTimeout(() => playWarmVoice(f, 0.9, 0.06), i * 70);
    });
  }

  function playChimePing() {
    [523.25, 659.25, 783.99].forEach((f, i) => {
      setTimeout(() => playWarmVoice(f, 0.45, 0.055), i * 65);
    });
  }

  function playFireworkPop() {
    try {
      bootAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const len = Math.floor(audioCtx.sampleRate * 0.28);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.24));
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420 + Math.random() * 320, now);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(bp); bp.connect(g); g.connect(audioCtx.destination);
      src.start(now);
    } catch (_) {}
  }

  // Real-time procedural Lo-Fi Ambient Mixer layers (Rain, Vinyl Crackle, Fireplace)
  function ensureAmbientLayer(kind) {
    bootAudio();
    if (!audioCtx || ambientNodes[kind]) return ambientNodes[kind];
    const sr = audioCtx.sampleRate;
    const len = sr * 3;
    const buf = audioCtx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === 'rain') {
        last = (last + 0.06 * white) / 1.06;
        ch[i] = last * 2.4;
      } else if (kind === 'vinyl') {
        ch[i] = Math.random() < 0.0018 ? (Math.random() * 2 - 1) * 0.75 : white * 0.04;
      } else {
        last = (last + 0.025 * white) / 1.025;
        ch[i] = last * 3.8 + (Math.random() < 0.0009 ? white * 0.55 : 0);
      }
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const flt = audioCtx.createBiquadFilter();
    flt.type = kind === 'rain' ? 'bandpass' : kind === 'vinyl' ? 'highpass' : 'lowpass';
    flt.frequency.value = kind === 'rain' ? 1100 : kind === 'vinyl' ? 2400 : 380;
    const gain = audioCtx.createGain();
    gain.gain.value = 0;
    src.connect(flt); flt.connect(gain); gain.connect(audioCtx.destination);
    src.start();
    ambientNodes[kind] = gain;
    return gain;
  }

  function setAmbientLevel(kind, val01) {
    const g = ensureAmbientLayer(kind);
    if (!g || !audioCtx) return;
    const maxVol = kind === 'rain' ? 0.16 : kind === 'vinyl' ? 0.14 : 0.22;
    g.gain.setTargetAtTime(val01 * maxVol, audioCtx.currentTime, 0.08);
  }

  function tickMusic() {
    if (!isPlaying) return;
    const tr = TRACKS[currentTrack];
    const beatSec = 60 / tr.bpm;
    if (tr.notes) {
      const [freq, beats] = tr.notes[seqStep % tr.notes.length];
      playWarmVoice(freq, beats * beatSec, 0.085);
      seqStep = (seqStep + 1) % tr.notes.length;
      seqTimer = setTimeout(tickMusic, beats * beatSec * 1000);
    } else if (tr.chords) {
      const [chord, beats] = tr.chords[seqStep % tr.chords.length];
      chord.forEach((f, idx) => setTimeout(() => playWarmVoice(f, beats * beatSec * 1.15, 0.032), idx * 55));
      seqStep = (seqStep + 1) % tr.chords.length;
      seqTimer = setTimeout(tickMusic, beats * beatSec * 1000);
    }
  }

  function setMusicPlaying(flag) {
    isPlaying = flag;
    clearTimeout(seqTimer);
    const plinth = document.getElementById('turntablePlinth');
    const platter = document.getElementById('vinylPlatter');
    const vBtn = document.getElementById('vinylPlayBtn');
    const navBtn = document.getElementById('audioToggleBtn');
    const navLbl = document.getElementById('audioLabel');
    if (plinth) plinth.classList.toggle('playing', flag);
    if (platter) platter.classList.toggle('spinning', flag);
    if (navBtn) { navBtn.classList.toggle('playing', flag); navBtn.classList.toggle('active', flag); }
    if (navLbl) navLbl.textContent = flag ? 'ON' : 'SOUND';
    if (vBtn) vBtn.textContent = flag ? 'Pause Vinyl' : 'Drop Needle & Play';
    if (flag) {
      bootAudio();
      seqTimer = setTimeout(tickMusic, 260);
    }
  }

  function selectTrack(idx) {
    currentTrack = idx;
    seqStep = 0;
    setMusicPlaying(true);
  }

  /* ------------------------------------------------------------------------
     1-TAP LUXURY PNG KEEPSAKE GENERATOR (1080x1350 STORY-READY)
     ------------------------------------------------------------------------ */
  function downloadCardPNG({ filename, kicker, title, subtitle, lines, footerCode }) {
    const cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = 1350;
    const ctx = cv.getContext('2d');

    // Deep obsidian velvet gradient
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#0a0812');
    bg.addColorStop(0.5, '#170f1d');
    bg.addColorStop(1, '#09070d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Warm champagne aurora glow
    const glow = ctx.createRadialGradient(540, 380, 40, 540, 380, 620);
    glow.addColorStop(0, 'rgba(226, 190, 125, 0.24)');
    glow.addColorStop(1, 'rgba(226, 190, 125, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1350);

    // Double architectural gold border
    ctx.strokeStyle = 'rgba(226, 190, 125, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, 968, 1238);
    ctx.strokeStyle = 'rgba(226, 190, 125, 0.2)';
    ctx.strokeRect(72, 72, 936, 1206);

    // Kicker
    ctx.fillStyle = '#e2be7d';
    ctx.font = '500 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(kicker.toUpperCase(), 540, 190);

    // Big Serif Title
    ctx.fillStyle = '#fae2b6';
    ctx.font = 'italic 84px Georgia, serif';
    wrapText(ctx, title, 540, 340, 820, 96);

    // Subtitle
    ctx.fillStyle = 'rgba(245, 240, 230, 0.72)';
    ctx.font = '32px sans-serif';
    wrapText(ctx, subtitle, 540, 540, 780, 48);

    // Hairline divider
    ctx.strokeStyle = 'rgba(226, 190, 125, 0.35)';
    ctx.beginPath(); ctx.moveTo(220, 670); ctx.lineTo(860, 670); ctx.stroke();

    // Detail lines
    ctx.fillStyle = '#f5f0e6';
    ctx.font = 'italic 38px Georgia, serif';
    let y = 765;
    for (const ln of lines) {
      wrapText(ctx, ln, 540, y, 780, 52);
      y += 105;
    }

    // Gold seal circle
    ctx.strokeStyle = '#e2be7d';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(540, 1135, 48, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fae2b6';
    ctx.font = 'italic 44px Georgia, serif';
    ctx.fillText('29', 540, 1150);

    // Footer code
    ctx.fillStyle = 'rgba(245, 240, 230, 0.48)';
    ctx.font = '22px monospace';
    ctx.fillText(footerCode, 540, 1246);

    const a = document.createElement('a');
    a.download = filename;
    a.href = cv.toDataURL('image/png');
    a.click();
    haptic(20);
    showToast(`KEEPSAKE SAVED · ${filename}`);
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const test = line + words[n] + ' ';
      if (ctx.measureText(test).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line.trim(), x, y);
  }

  /* ------------------------------------------------------------------------
     BOOT ENGINE
     ------------------------------------------------------------------------ */
  function init() {
    moodSections = Array.from(document.querySelectorAll('[data-mood]'));

    // Preloader
    const preloader = document.getElementById('preloader');
    const preNum = document.getElementById('preNum');
    const preFill = document.getElementById('preFill');
    function runPreloader() {
      document.body.classList.add('locked-scroll');
      preloader.classList.remove('done', 'gone');
      let p = 0;
      const step = () => {
        p += p < 60 ? 5 : p < 90 ? 3 : 2;
        if (p > 100) p = 100;
        preNum.textContent = String(p).padStart(2, '0');
        preFill.style.width = p + '%';
        if (p < 100) requestAnimationFrame(step);
        else {
          setTimeout(() => {
            preloader.classList.add('done');
            document.body.classList.remove('locked-scroll');
            document.body.classList.add('ready');
            setTimeout(() => preloader.classList.add('gone'), 1080);
          }, 150);
        }
      };
      requestAnimationFrame(step);
    }
    runPreloader();

    const replayBtn = document.getElementById('replayOpeningBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        document.body.classList.remove('ready');
        runPreloader();
      });
    }

    // Passport / Map Drawer
    const drawer = document.getElementById('passportDrawer');
    document.getElementById('mapOpenBtn').addEventListener('click', () => {
      refreshPassportUI();
      drawer.classList.add('open');
      haptic(10);
    });
    document.getElementById('mapCloseBtn').addEventListener('click', () => drawer.classList.remove('open'));
    drawer.querySelectorAll('.map-item').forEach(link => {
      link.addEventListener('click', () => drawer.classList.remove('open'));
    });

    // Particle Mode Picker inside Passport Drawer
    document.querySelectorAll('[data-particle-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-particle-mode') === state.particleMode);
      btn.addEventListener('click', () => {
        state.particleMode = btn.getAttribute('data-particle-mode');
        saveState();
        document.querySelectorAll('[data-particle-mode]').forEach(b => b.classList.toggle('active', b === btn));
        showToast(`ATMOSPHERE CHANGED · ${state.particleMode.toUpperCase()}`);
      });
    });

    // Hidden Easter Egg Stars
    document.querySelectorAll('[data-hidden-star]').forEach(btn => {
      btn.addEventListener('click', ev => collectHiddenStar(btn.getAttribute('data-hidden-star'), ev));
    });

    // Scroll progress & parallax
    const scrollRail = document.getElementById('scrollRail');
    const pImgs = Array.from(document.querySelectorAll('.photo-parallax-img'));
    function onScroll() {
      const curY = window.scrollY;
      scrollVel = Math.max(-45, Math.min(45, curY - lastScrollY));
      lastScrollY = curY;
      const h = document.documentElement;
      scrollRail.style.width = ((h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100).toFixed(2) + '%';
      const vh = window.innerHeight;
      for (const img of pImgs) {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom > -60 && r.top < vh + 60) {
          const prog = (r.top + r.height * 0.5 - vh * 0.5) / vh;
          img.style.transform = `translate3d(0, ${(prog * -22).toFixed(1)}px, 0) scale(1.06)`;
        }
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Scroll reveals
    const revObs = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); revObs.unobserve(en.target); }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));

    // Pointer tracking
    window.addEventListener('pointermove', e => {
      pointerX = e.clientX / Math.max(1, window.innerWidth);
      pointerY = e.clientY / Math.max(1, window.innerHeight);
    }, { passive: true });

    // Resize
    function onResize() {
      morphCanvas.width = window.innerWidth;
      morphCanvas.height = window.innerHeight;
      emberCanvas.width = window.innerWidth;
      emberCanvas.height = window.innerHeight;
      initBgMotes();
    }
    window.addEventListener('resize', onResize);
    onResize();
    refreshPassportUI();
    renderAtmosphere();
  }

  return {
    init,
    haptic,
    showToast,
    earnStamp,
    unlockClue,
    burstEmbers,
    bootAudio,
    playWarmVoice,
    playCelebrationChord,
    playChimePing,
    playFireworkPop,
    setAmbientLevel,
    setMusicPlaying,
    selectTrack,
    isMusicPlaying: () => isPlaying,
    getAccentRGB: () => curColor.accent,
    downloadCardPNG
  };
})();
