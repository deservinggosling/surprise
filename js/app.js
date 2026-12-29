/* ==========================================================================
   js/app.js — Immersive Dark-Room Cinema Director
   Physical Cord Drag · Festoon Cascade · Volumetric Projector · Real Cake Flames
   Blackout → Bulb Marquee Peak · Momentum-Flick Bestie Cue Cards
   ========================================================================== */

(() => {
  'use strict';

  const CFG = window.BDAY_CONFIG;
  const root = document.documentElement;

  /* ------------------------------------------------------------------------
     1. ROOM LIGHTING CUES & DYNAMIC OVERHEAD FESTOON BUILDER
     ------------------------------------------------------------------------ */
  const CUES = {
    dark:   { moon: 0.95, warm: 0,    festoon: 0,    candle: 0,   spill: 0,    spot: 0 },
    warm:   { moon: 0.22, warm: 1,    festoon: 1,    candle: 0,   spill: 0,    spot: 0 },
    house:  { moon: 0.20, warm: 0.30, festoon: 0.42, candle: 0,   spill: 0,    spot: 0 },
    candle: { moon: 0.10, warm: 0,    festoon: 0,    candle: 1,   spill: 0,    spot: 0 },
    black:  { moon: 0,    warm: 0,    festoon: 0,    candle: 0,   spill: 0,    spot: 0 },
    sign:   { moon: 0.10, warm: 0.35, festoon: 0.95, candle: 0,   spill: 1,    spot: 0 },
    cards:  { moon: 0.12, warm: 0.25, festoon: 0.45, candle: 0,   spill: 0.38, spot: 0.85 },
    ghost:  { moon: 0.45, warm: 0.10, festoon: 0.25, candle: 0,   spill: 0.22, spot: 0.45 }
  };

  function setRoomLight(cueName, ms = 1200) {
    const c = CUES[cueName] || CUES.dark;
    root.style.setProperty('--t-light', ms + 'ms');
    Object.keys(c).forEach(k => root.style.setProperty('--l-' + k, String(c[k])));
  }

  const festoonSvg = document.getElementById('festoon');
  const darkCordEl = document.getElementById('darkCord');

  function buildFestoonAndAnchorCord() {
    const W = Math.max(320, window.innerWidth);
    const wide = W >= 760;
    const n = Math.max(8, Math.round(W / (wide ? 92 : 34)));
    const y0 = wide ? 54 : 50;
    const sag = wide ? Math.min(38, W * 0.022) : 16;
    const s = wide ? 1.38 : 1;

    festoonSvg.setAttribute('viewBox', `0 0 ${W} 112`);
    const ns = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs) => {
      const node = document.createElementNS(ns, tag);
      for (const k in attrs) node.setAttribute(k, attrs[k]);
      return node;
    };

    festoonSvg.innerHTML = '';
    const defs = el('defs', {});
    const grad = el('radialGradient', { id: 'fglow' });
    grad.appendChild(el('stop', { offset: '0%', 'stop-color': '#ffe9c4', 'stop-opacity': '0.92' }));
    grad.appendChild(el('stop', { offset: '34%', 'stop-color': '#ffb25b', 'stop-opacity': '0.42' }));
    grad.appendChild(el('stop', { offset: '100%', 'stop-color': '#ffb25b', 'stop-opacity': '0' }));
    defs.appendChild(grad);
    festoonSvg.appendChild(defs);

    const yAt = x => {
      const t = (x + 8) / (W + 16);
      return y0 + 4 * sag * t * (1 - t);
    };

    festoonSvg.appendChild(el('path', {
      class: 'wire',
      d: `M -8 ${y0} Q ${W / 2} ${y0 + 2 * sag} ${W + 8} ${y0}`
    }));

    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * W) / n;
      const y = yAt(x);
      const tilt = (((i * 37) % 15) - 7).toFixed(1);
      const delay = ((x / W) * 0.85).toFixed(3);
      const cy = y + 2 + 4 * s + 5.2 * s;
      const rx = 3.5 * s, ry = 5.2 * s;

      const g = el('g', { transform: `rotate(${tilt} ${x.toFixed(1)} ${y.toFixed(1)})` });
      g.appendChild(el('rect', { class: 'cap', x: (x - 2.3 * s).toFixed(1), y: y.toFixed(1), width: (4.6 * s).toFixed(1), height: (4.4 * s).toFixed(1), rx: '1' }));
      g.appendChild(el('ellipse', { class: 'glass', cx: x.toFixed(1), cy: cy.toFixed(1), rx: rx.toFixed(1), ry: ry.toFixed(1) }));
      const litG = el('g', { class: 'lit', style: `--d:${delay}s` });
      litG.appendChild(el('circle', { cx: x.toFixed(1), cy: cy.toFixed(1), r: (15 * s).toFixed(1), fill: 'url(#fglow)' }));
      litG.appendChild(el('ellipse', { cx: x.toFixed(1), cy: cy.toFixed(1), rx: rx.toFixed(1), ry: ry.toFixed(1), fill: '#ffe5b2' }));
      g.appendChild(litG);
      g.appendChild(el('ellipse', { class: 'glint', cx: (x - rx * 0.36).toFixed(1), cy: (cy - ry * 0.3).toFixed(1), rx: (0.85 * s).toFixed(1), ry: (1.6 * s).toFixed(1) }));
      festoonSvg.appendChild(g);
    }

    // Physically anchor the dangling brass pull-cord onto the festoon wire between two bulbs!
    const cordX = Math.round(W * (wide ? 0.68 : 0.78));
    const cordTop = Math.round(yAt(cordX));
    darkCordEl.style.setProperty('--cord-x', cordX + 'px');
    darkCordEl.style.setProperty('--cord-top', cordTop + 'px');
  }

  /* ------------------------------------------------------------------------
     2. PROCEDURAL WEB AUDIO FOLEY + POLYPHONIC MUSIC-BOX BIRTHDAY SOUNDTRACK
     ------------------------------------------------------------------------ */
  let audioCtx = null, musicOn = false, musicTimer = null, mStep = 0;
  let vinylCrackleGain = null;

  const HBD_MELODY = [
    [392.00, 0.75, [261.63, 329.63]], [392.00, 0.25, null], [440.00, 1.0, [261.63, 329.63]], [392.00, 1.0, null], [523.25, 1.0, [293.66, 392.00]], [493.88, 2.0, [246.94, 349.23]],
    [392.00, 0.75, [246.94, 349.23]], [392.00, 0.25, null], [440.00, 1.0, [246.94, 349.23]], [392.00, 1.0, null], [587.33, 1.0, [261.63, 329.63]], [523.25, 2.0, [261.63, 329.63]],
    [392.00, 0.75, [261.63, 329.63]], [392.00, 0.25, null], [783.99, 1.0, [261.63, 329.63]], [659.25, 1.0, null], [523.25, 1.0, [220.00, 261.63]], [493.88, 1.0, null], [440.00, 1.5, [174.61, 261.63]],
    [698.46, 0.75, [174.61, 261.63]], [698.46, 0.25, null], [659.25, 1.0, [261.63, 329.63]], [523.25, 1.0, null], [587.33, 1.0, [246.94, 293.66]], [523.25, 2.5, [261.63, 329.63, 392.00]]
  ];

  function bootAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function haptic(p = 12) {
    try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {}
  }

  // Physical lamp pull-chain mechanical clack / electrical breaker clunk
  function playMechanicalClunk(heavy = false) {
    try {
      bootAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(heavy ? 180 : 680, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 48 : 120, now + (heavy ? 0.14 : 0.055));
      g.gain.setValueAtTime(heavy ? 0.26 : 0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.16 : 0.065));
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.18);

      // Subtle metallic transient snap
      const len = Math.floor(audioCtx.sampleRate * 0.035);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const ng = audioCtx.createGain(); ng.gain.value = heavy ? 0.18 : 0.12;
      src.connect(ng); ng.connect(audioCtx.destination); src.start(now);
    } catch (_) {}
  }

  // Soft paper card flick whoosh
  function playPaperFlick() {
    try {
      bootAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const len = Math.floor(audioCtx.sampleRate * 0.12);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800;
      const g = audioCtx.createGain(); g.gain.value = 0.08;
      src.connect(bp); bp.connect(g); g.connect(audioCtx.destination); src.start(now);
    } catch (_) {}
  }

  function playWarmTone(freq, dur = 0.6, peak = 0.08) {
    try {
      bootAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const harm = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      const hg = audioCtx.createGain();
      osc.type = 'sine'; harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      harm.frequency.setValueAtTime(freq * 2, now);
      hg.gain.value = 0.14;
      lp.type = 'lowpass'; lp.frequency.value = 1550;
      g.gain.setValueAtTime(0.0008, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur + 0.62);
      osc.connect(lp); harm.connect(hg); hg.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
      osc.start(now); harm.start(now);
      osc.stop(now + dur + 0.68); harm.stop(now + dur + 0.68);
    } catch (_) {}
  }

  function playFanfareChord() {
    [261.63, 329.63, 392.00, 493.88, 523.25, 659.25].forEach((f, i) => {
      setTimeout(() => playWarmTone(f, 1.1, 0.055), i * 65);
    });
  }

  function ensureVinylCrackle() {
    bootAudio();
    if (!audioCtx || vinylCrackleGain) return;
    const len = audioCtx.sampleRate * 3;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() < 0.0014 ? (Math.random() * 2 - 1) * 0.6 : (Math.random() * 2 - 1) * 0.015;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200;
    vinylCrackleGain = audioCtx.createGain();
    vinylCrackleGain.gain.value = 0;
    src.connect(hp); hp.connect(vinylCrackleGain); vinylCrackleGain.connect(audioCtx.destination);
    src.start();
  }

  function stepMusic() {
    if (!musicOn) return;
    const [freq, beats, chord] = HBD_MELODY[mStep % HBD_MELODY.length];
    const dur = beats * 0.54;
    playWarmTone(freq, dur, 0.075);
    if (chord) chord.forEach(cf => playWarmTone(cf, dur * 1.15, 0.024));
    mStep = (mStep + 1) % HBD_MELODY.length;
    musicTimer = setTimeout(stepMusic, dur * 1000);
  }

  const chromeEl = document.getElementById('chrome');
  const slateEl = document.getElementById('slate');
  const musicBtn = document.getElementById('musicToggle');
  const musicLbl = document.getElementById('musicLabel');
  const turntableEl = document.getElementById('turntable');
  const vinylEl = document.getElementById('vinylDisc');

  function setMusic(on) {
    musicOn = on;
    clearTimeout(musicTimer);
    musicBtn.setAttribute('data-state', on ? 'playing' : 'paused');
    musicLbl.textContent = on ? 'Music on' : 'Music off';
    turntableEl.classList.toggle('is-playing', on);
    vinylEl.classList.toggle('is-spinning', on);
    if (on) {
      bootAudio();
      ensureVinylCrackle();
      if (vinylCrackleGain) vinylCrackleGain.gain.setTargetAtTime(0.055, audioCtx.currentTime, 0.15);
      musicTimer = setTimeout(stepMusic, 220);
    } else if (vinylCrackleGain && audioCtx) {
      vinylCrackleGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.12);
    }
  }
  musicBtn.addEventListener('click', () => setMusic(!musicOn));

  /* ------------------------------------------------------------------------
     3. SCENE DIRECTOR & PERSISTENT TABLE CAMERA SHOT
     ------------------------------------------------------------------------ */
  const shotTable = document.getElementById('shotTable');
  const peakHbdEl = document.getElementById('peakHbd');
  const marqueeCanvas = document.getElementById('marqueeCanvas');
  const marquee = window.BulbMarquee.create(marqueeCanvas, CFG.marqueeText);

  let currentScene = 'dark';
  const SLATES = {
    dark: 'INT. MIDNIGHT ROOM',
    record: '01 · THE RECORD',
    projector: '02 · 35MM MEMORIES',
    cake: '03 · MAKE A WISH',
    peak: '04 · IN LIGHTS',
    cards: '05 · FROM FRIENDS',
    curtain: 'DEC 29 · FINALE'
  };

  function goScene(name) {
    currentScene = name;
    document.querySelectorAll('.scene').forEach(s => {
      s.classList.toggle('is-active', s.dataset.scene === name);
    });
    slateEl.textContent = SLATES[name] || '';

    // Chrome hidden in dark room and blackout peak intro
    chromeEl.classList.toggle('is-off', name === 'dark');

    // Hanging cord only lives in dark room
    if (name === 'dark') {
      darkCordEl.classList.remove('is-gone', 'is-spent');
    } else {
      darkCordEl.classList.add('is-gone');
    }

    // Persistent Table Shot visibility & cinematic camera framing
    const tableVisible = name === 'cake' || name === 'peak' || name === 'cards' || name === 'curtain';
    shotTable.classList.toggle('is-visible', tableVisible);
    shotTable.classList.toggle('is-pushed', name === 'cake');
    shotTable.classList.toggle('is-receded', name === 'cards' || name === 'curtain');

    if (name === 'dark') {
      setRoomLight('dark', 1000);
      marquee.hide();
      peakHbdEl.classList.remove('is-on');
    } else if (name === 'record') {
      setRoomLight('warm', 1200);
    } else if (name === 'projector') {
      setRoomLight('house', 1000);
      setTimeout(resizeBeam, 60);
    } else if (name === 'cake') {
      setRoomLight('candle', 1100);
      marquee.hide();
      peakHbdEl.classList.remove('is-on');
      setTimeout(resizeCake, 60);
    } else if (name === 'peak') {
      runPeakChoreography();
    } else if (name === 'cards') {
      setRoomLight('cards', 900);
      peakHbdEl.classList.remove('is-on');
    } else if (name === 'curtain') {
      setRoomLight('ghost', 1300);
      marquee.ghost();
      peakHbdEl.classList.remove('is-on');
    }
  }

  /* ------------------------------------------------------------------------
     4. SCENE 1 — PHYSICAL DRAGGABLE BRASS PULL-CORD WITH SPRING DAMPING
     ------------------------------------------------------------------------ */
  const cordHandle = document.getElementById('cordHandle');
  const cordLine = document.getElementById('cordLine');
  let cordDragging = false, cordStartY = 0, cordY = 0, cordFired = false;

  // Populate screenplay lines from config
  document.getElementById('darkSlug').innerHTML = CFG.darkLine1;
  document.getElementById('darkLead').innerHTML = CFG.darkLine3.replace('all of us', '<em>all of us</em>');
  document.getElementById('darkDir').textContent = CFG.darkLine2;

  function applyCordPull(dy) {
    // Emil Kowalski boundary friction: elastic resistance past 52px
    const damped = dy <= 52 ? dy : 52 + (dy - 52) * 0.32;
    cordY = Math.max(0, Math.min(86, damped));
    cordHandle.style.transform = `translateX(-50%) translateY(${cordY.toFixed(1)}px)`;
    const baseH = Math.max(120, darkCordEl.offsetHeight);
    cordLine.style.transform = `scaleY(${((baseH + cordY) / baseH).toFixed(4)})`;
  }

  function triggerLightsOn() {
    if (cordFired) return;
    cordFired = true;
    playMechanicalClunk(false);
    haptic([12, 22, 16]);
    darkCordEl.classList.add('is-spent');
    // Spring cord back up cleanly
    cordHandle.style.transition = 'transform 380ms cubic-bezier(0.23, 1, 0.32, 1)';
    cordLine.style.transition = 'transform 380ms cubic-bezier(0.23, 1, 0.32, 1)';
    applyCordPull(0);
    // Cascade festoon lights ON left-to-right!
    setRoomLight('warm', 1350);
    setTimeout(() => {
      cordHandle.style.transition = '';
      cordLine.style.transition = '';
      goScene('record');
    }, 980);
  }

  cordHandle.addEventListener('pointerdown', e => {
    if (cordFired) return;
    cordDragging = true;
    cordStartY = e.clientY;
    cordY = 0;
    darkCordEl.classList.add('is-held');
    cordHandle.setPointerCapture(e.pointerId);
  });

  cordHandle.addEventListener('pointermove', e => {
    if (!cordDragging || cordFired) return;
    const dy = Math.max(0, e.clientY - cordStartY);
    applyCordPull(dy);
    if (dy > 76) {
      cordDragging = false;
      darkCordEl.classList.remove('is-held');
      triggerLightsOn();
    }
  });

  function releaseCord() {
    if (!cordDragging || cordFired) return;
    cordDragging = false;
    darkCordEl.classList.remove('is-held');
    if (cordY >= 40) {
      triggerLightsOn();
    } else if (cordY < 8) {
      // Quick tap auto-pulls 48px and fires!
      cordHandle.style.transition = 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)';
      cordLine.style.transition = 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)';
      applyCordPull(48);
      setTimeout(triggerLightsOn, 230);
    } else {
      // Didn't pull far enough -> gently springs back
      cordHandle.style.transition = 'transform 320ms cubic-bezier(0.23, 1, 0.32, 1)';
      cordLine.style.transition = 'transform 320ms cubic-bezier(0.23, 1, 0.32, 1)';
      applyCordPull(0);
      setTimeout(() => { cordHandle.style.transition = ''; cordLine.style.transition = ''; }, 330);
    }
  }
  cordHandle.addEventListener('pointerup', releaseCord);
  cordHandle.addEventListener('pointercancel', releaseCord);

  /* ------------------------------------------------------------------------
     5. SCENE 2 — VINYL TURNTABLE
     ------------------------------------------------------------------------ */
  const recordStartBtn = document.getElementById('recordStartBtn');
  const recordNextBtn = document.getElementById('recordNextBtn');
  const recordDir = document.getElementById('recordDir');

  function toggleRecord() {
    if (!musicOn) {
      playMechanicalClunk(false);
      haptic(14);
      setMusic(true);
      recordDir.textContent = 'Vinyl spinning. Ready for the memories?';
      recordStartBtn.textContent = 'Start the projector →';
      recordNextBtn.hidden = true;
    } else {
      playMechanicalClunk(false);
      goScene('projector');
    }
  }
  turntableEl.addEventListener('click', () => {
    if (!musicOn) toggleRecord();
    else setMusic(false);
  });
  recordStartBtn.addEventListener('click', toggleRecord);
  recordNextBtn.addEventListener('click', () => { playMechanicalClunk(false); goScene('projector'); });

  /* ------------------------------------------------------------------------
     6. SCENE 3 — OPTICAL 35MM WALL PROJECTOR + VOLUMETRIC DUST BEAM
     ------------------------------------------------------------------------ */
  const beamCanvas = document.getElementById('beamCanvas');
  const bCtx = beamCanvas.getContext('2d');
  const projWall = document.getElementById('projWall');
  const projTitle = document.getElementById('projTitle');
  const projSlideImg = document.getElementById('projSlideImg');
  const projCap = document.getElementById('projCap');
  const projNextBtn = document.getElementById('projNextBtn');
  const projBackBtn = document.getElementById('projBackBtn');

  document.getElementById('projStarName').textContent = CFG.name;
  document.getElementById('projStarFrom').textContent = `Presented by ${CFG.from} · ${CFG.dateLine}`;

  let beamDust = [];
  let beamFlicker = 1;
  let slidePos = -1; // -1 = STARRING title card, 0..N-1 = photos

  function resizeBeam() {
    const r = beamCanvas.parentElement.getBoundingClientRect();
    if (!r.width) return;
    beamCanvas.width = r.width;
    beamCanvas.height = r.height;
    beamDust = [];
    for (let i = 0; i < 36; i++) {
      beamDust.push({
        u: Math.random(), // 0 = lens, 1 = wall
        v: Math.random() * 2 - 1, // horizontal position inside cone
        r: Math.random() * 1.6 + 0.5,
        vu: (Math.random() - 0.5) * 0.0012,
        vv: (Math.random() - 0.5) * 0.003,
        ph: Math.random() * 6
      });
    }
  }

  function loopBeam() {
    if (currentScene === 'projector' && beamCanvas.width > 0) {
      const w = beamCanvas.width, h = beamCanvas.height;
      bCtx.clearRect(0, 0, w, h);
      const wallR = projWall.getBoundingClientRect();
      const stageR = beamCanvas.parentElement.getBoundingClientRect();
      const topL = wallR.left - stageR.left;
      const topR = wallR.right - stageR.left;
      const topY = wallR.bottom - stageR.top - 4;
      const lensX = w * 0.5;
      const lensY = h - 32;

      beamFlicker += (1 - beamFlicker) * 0.14;
      const alpha = (0.14 + Math.random() * 0.015) * beamFlicker;

      // Volumetric trapezoid light cone
      const grad = bCtx.createLinearGradient(lensX, lensY, lensX, topY);
      grad.addColorStop(0, `rgba(255, 232, 186, ${(alpha * 1.9).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 214, 152, ${(alpha * 0.75).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 214, 152, 0.01)');
      bCtx.fillStyle = grad;
      bCtx.beginPath();
      bCtx.moveTo(lensX - 10, lensY);
      bCtx.lineTo(lensX + 10, lensY);
      bCtx.lineTo(topR, topY);
      bCtx.lineTo(topL, topY);
      bCtx.closePath();
      bCtx.fill();

      // Golden dust motes illuminated inside the beam cone
      for (const d of beamDust) {
        d.u += d.vu; d.v += d.vv; d.ph += 0.03;
        if (d.u < 0.05) d.u = 0.95; if (d.u > 0.96) d.u = 0.06;
        if (d.v < -0.95) d.v = 0.92; if (d.v > 0.95) d.v = -0.92;
        const y = lensY + (topY - lensY) * d.u;
        const halfW = 10 + ((topR - topL) * 0.5 - 10) * d.u;
        const x = lensX + d.v * halfW;
        const a = (1 - d.u * 0.65) * (0.3 + 0.45 * (0.5 + 0.5 * Math.sin(d.ph))) * beamFlicker;
        bCtx.fillStyle = `rgba(255, 240, 206, ${a.toFixed(3)})`;
        bCtx.beginPath(); bCtx.arc(x, y, d.r, 0, Math.PI * 2); bCtx.fill();
      }
    }
    requestAnimationFrame(loopBeam);
  }

  function showSlide(pos) {
    slidePos = pos;
    playMechanicalClunk(false);
    beamFlicker = 0.15; // crisp mechanical shutter flash!
    projSlideImg.classList.add('is-shutter');

    setTimeout(() => {
      if (slidePos < 0) {
        projTitle.classList.remove('is-hidden');
        projCap.textContent = 'Tap the screen or press next to advance the film.';
        projNextBtn.textContent = 'First photo →';
        projBackBtn.hidden = true;
      } else {
        const s = CFG.slides[slidePos];
        projTitle.classList.add('is-hidden');
        projSlideImg.src = s.src;
        projCap.textContent = s.caption;
        projNextBtn.textContent = slidePos < CFG.slides.length - 1 ? 'Next photo →' : 'Bring out the cake →';
        projBackBtn.hidden = false;
      }
      setTimeout(() => projSlideImg.classList.remove('is-shutter'), 70);
    }, 120);
  }

  function nextSlide() {
    if (slidePos < CFG.slides.length - 1) showSlide(slidePos + 1);
    else goScene('cake');
  }
  projWall.addEventListener('click', nextSlide);
  projNextBtn.addEventListener('click', nextSlide);
  projBackBtn.addEventListener('click', () => { if (slidePos > -1) showSlide(slidePos - 1); });

  /* ------------------------------------------------------------------------
     7. SCENE 4 — REAL PHOTOGRAPHED CAKE + PIXEL-LOCKED FLAMES & MIC BLOW
     ------------------------------------------------------------------------ */
  const cakeAnchor = document.getElementById('cakeAnchor');
  const cakeGlow = document.getElementById('cakeGlow');
  const cakeCanvas = document.getElementById('cakeCanvas');
  const fCtx = cakeCanvas.getContext('2d');
  const cakeStatus = document.getElementById('cakeStatus');
  const holdTape = document.getElementById('holdBlowTape');
  const holdFill = document.getElementById('holdBlowFill');

  const WICKS = [
    { nx: 0.3715, ny: 0.2875, lit: true, phase: 0.2, smoke: [] },
    { nx: 0.4317, ny: 0.2815, lit: true, phase: 1.5, smoke: [] },
    { nx: 0.5000, ny: 0.2775, lit: true, phase: 2.8, smoke: [] },
    { nx: 0.5648, ny: 0.2885, lit: true, phase: 4.1, smoke: [] },
    { nx: 0.6250, ny: 0.2885, lit: true, phase: 5.3, smoke: [] }
  ];
  let wind = 0, tWind = 0, fTick = 0, cakeCompleted = false;

  function resizeCake() {
    const r = cakeAnchor.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cakeCanvas.width = Math.round(r.width * dpr);
    cakeCanvas.height = Math.round(r.height * dpr);
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resetCake() {
    cakeCompleted = false;
    WICKS.forEach(w => { w.lit = true; w.smoke = []; });
    cakeAnchor.classList.remove('dim-4', 'dim-3', 'dim-2', 'dim-1', 'dim-0');
    cakeGlow.style.opacity = '0.95';
    cakeStatus.textContent = 'Close your eyes, make a wish — then blow.';
  }

  function snuff(idx) {
    const w = WICKS[idx];
    if (!w || !w.lit) return;
    w.lit = false;
    haptic(14);
    const r = cakeAnchor.getBoundingClientRect();
    const wx = w.nx * r.width, wy = w.ny * r.height;
    for (let i = 0; i < 18; i++) {
      w.smoke.push({
        x: wx + (Math.random() - 0.5) * 3, y: wy - i * 1.4,
        vx: (Math.random() - 0.3) * 0.4 + wind * 0.25, vy: -Math.random() * 0.85 - 0.32,
        r: Math.random() * 3 + 2, alpha: 0.46 - i * 0.015, wave: Math.random() * 6
      });
    }
    const lit = WICKS.filter(k => k.lit).length;
    cakeAnchor.classList.remove('dim-4', 'dim-3', 'dim-2', 'dim-1', 'dim-0');
    if (lit < 5) cakeAnchor.classList.add('dim-' + lit);
    cakeGlow.style.opacity = String((lit / 5) * 0.95);

    if (lit === 0 && !cakeCompleted) {
      cakeCompleted = true;
      stopMic();
      stopHoldBlow();
      cakeStatus.textContent = 'Wish made…';
      // Cut straight into Peak Blackout Choreography!
      setTimeout(() => goScene('peak'), 580);
    } else if (lit > 0) {
      cakeStatus.textContent = `${lit} flame${lit === 1 ? '' : 's'} left…`;
    }
  }

  function loopCake() {
    fTick += 0.075;
    wind += (tWind - wind) * 0.14;
    const r = cakeAnchor.getBoundingClientRect();
    if (r.width > 0 && (currentScene === 'cake' || currentScene === 'peak')) {
      const cw = r.width, ch = r.height, sc = Math.max(0.58, cw / 360);
      fCtx.clearRect(0, 0, cw, ch);
      for (const w of WICKS) {
        const wx = w.nx * cw, wy = w.ny * ch;
        if (w.lit) {
          const fx = Math.sin(fTick * 1.7 + w.phase) * 1.3;
          const bend = wind * 14 * sc + fx * sc;
          const fh = 30 * sc * (1 + Math.sin(fTick * 2.4 + w.phase) * 0.07) * Math.max(0.5, 1 - wind * 0.35);
          const fw = 7.8 * sc;
          const halo = fCtx.createRadialGradient(wx + bend * 0.4, wy - fh * 0.45, 2, wx, wy - fh * 0.45, 48 * sc);
          halo.addColorStop(0, 'rgba(255,214,130,0.58)'); halo.addColorStop(1, 'rgba(255,140,40,0)');
          fCtx.fillStyle = halo; fCtx.beginPath(); fCtx.arc(wx + bend * 0.4, wy - fh * 0.45, 48 * sc, 0, Math.PI * 2); fCtx.fill();

          fCtx.beginPath();
          fCtx.moveTo(wx, wy + 2 * sc);
          fCtx.bezierCurveTo(wx - fw, wy - fh * 0.25, wx - fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + bend, wy - fh);
          fCtx.bezierCurveTo(wx + fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + fw, wy - fh * 0.25, wx, wy + 2 * sc);
          const gr = fCtx.createLinearGradient(wx, wy, wx + bend, wy - fh);
          gr.addColorStop(0, 'rgba(110,165,255,0.86)'); gr.addColorStop(0.2, 'rgba(255,152,42,0.95)'); gr.addColorStop(0.65, 'rgba(255,224,132,0.96)'); gr.addColorStop(1, 'rgba(255,252,232,0.86)');
          fCtx.fillStyle = gr; fCtx.fill();

          fCtx.beginPath();
          fCtx.moveTo(wx, wy);
          fCtx.bezierCurveTo(wx - fw * 0.4, wy - fh * 0.22, wx - fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + bend * 0.55, wy - fh * 0.68);
          fCtx.bezierCurveTo(wx + fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + fw * 0.4, wy - fh * 0.22, wx, wy);
          fCtx.fillStyle = 'rgba(255,254,244,0.96)'; fCtx.fill();
        }
        w.smoke = w.smoke.filter(s => s.alpha > 0.01);
        for (const s of w.smoke) {
          s.wave += 0.08; s.x += s.vx + Math.sin(s.wave) * 0.4; s.y += s.vy; s.r += 0.14; s.alpha *= 0.975;
          fCtx.fillStyle = `rgba(222,220,226,${s.alpha.toFixed(3)})`;
          fCtx.beginPath(); fCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2); fCtx.fill();
        }
      }
    }
    requestAnimationFrame(loopCake);
  }

  cakeCanvas.addEventListener('pointerdown', e => {
    if (currentScene !== 'cake') return;
    const r = cakeAnchor.getBoundingClientRect();
    const tx = e.clientX - r.left, ty = e.clientY - r.top;
    let best = -1, bd = 42;
    WICKS.forEach((w, i) => { if (!w.lit) return; const d = Math.hypot(tx - w.nx * r.width, ty - (w.ny * r.height - 14)); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) snuff(best);
  });

  // Emil Kowalski Hold-to-Blow Tape with clip-path progress fill!
  let holdRaf = null, holdStart = 0;
  function stepHoldBlow(ts) {
    const p = Math.min(1, (ts - holdStart) / 1050);
    holdFill.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(1)}% 0 0)`;
    tWind = 0.5 + p * 0.95;
    WICKS.forEach((w, i) => { if (w.lit && p >= (i + 0.7) / 5.1) snuff(i); });
    if (p < 1) holdRaf = requestAnimationFrame(stepHoldBlow);
    else stopHoldBlow();
  }
  function startHoldBlow(e) {
    e.preventDefault();
    if (cakeCompleted) return;
    holdStart = performance.now();
    cancelAnimationFrame(holdRaf);
    holdRaf = requestAnimationFrame(stepHoldBlow);
  }
  function stopHoldBlow() {
    cancelAnimationFrame(holdRaf);
    tWind = 0;
    holdFill.style.transition = 'clip-path 200ms cubic-bezier(0.23, 1, 0.32, 1)';
    holdFill.style.clipPath = 'inset(0 100% 0 0)';
    setTimeout(() => { holdFill.style.transition = ''; }, 210);
  }
  holdTape.addEventListener('pointerdown', startHoldBlow);
  holdTape.addEventListener('pointerup', stopHoldBlow);
  holdTape.addEventListener('pointerleave', stopHoldBlow);
  holdTape.addEventListener('pointercancel', stopHoldBlow);

  // Real Phone Mic Blow
  let micStream = null, micOn = false, micCtx = null;
  const micBlowBtn = document.getElementById('micBlowBtn');
  function stopMic() {
    micOn = false;
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
    if (micCtx) { micCtx.close().catch(() => {}); micCtx = null; }
    micBlowBtn.textContent = 'Blow with mic';
    tWind = 0;
  }
  micBlowBtn.addEventListener('click', async () => {
    if (micOn) { stopMic(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cakeStatus.textContent = 'Hold the blow button or tap each flame.';
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const AC = window.AudioContext || window.webkitAudioContext;
      micCtx = new AC();
      if (micCtx.state === 'suspended') await micCtx.resume();
      const src = micCtx.createMediaStreamSource(micStream);
      const an = micCtx.createAnalyser(); an.fftSize = 512; src.connect(an);
      const td = new Uint8Array(an.fftSize);
      micOn = true; micBlowBtn.textContent = 'Blow now…';
      cakeStatus.textContent = 'Mic active — blow gently at your phone!';
      let energy = 0;
      const watch = () => {
        if (!micOn) return;
        an.getByteTimeDomainData(td);
        let sq = 0; for (let i = 0; i < td.length; i++) { const v = (td[i] - 128) / 128; sq += v * v; }
        const rms = Math.sqrt(sq / td.length);
        if (rms > 0.09) {
          tWind = Math.min(1.5, (rms - 0.06) * 8);
          energy += 0.1 + Math.min(0.14, rms * 0.6);
          const next = WICKS.findIndex(w => w.lit);
          if (next >= 0 && energy > 0.55) { snuff(next); energy = 0.1; }
        } else { tWind = 0; energy = Math.max(0, energy - 0.03); }
        if (WICKS.every(w => !w.lit)) { stopMic(); return; }
        requestAnimationFrame(watch);
      };
      watch();
    } catch (_) {
      cakeStatus.textContent = 'Hold the blow button or tap each flame.';
    }
  });

  /* ------------------------------------------------------------------------
     8. SCENE 5 — PEAK BLACKOUT -> CLUNK -> CANVAS BULB MARQUEE + 3D FOIL FX
     ------------------------------------------------------------------------ */
  const peakDock = document.getElementById('peakDock');

  function runPeakChoreography() {
    // 1. TOTAL BLACKOUT & SUSPENSE
    chromeEl.classList.add('is-off');
    peakDock.style.opacity = '0';
    peakDock.style.pointerEvents = 'none';
    setRoomLight('black', 220);
    marquee.hide();
    peakHbdEl.classList.remove('is-on');

    // 2. HEAVY BREAKER CLUNK -> BULB-BY-BULB IGNITION!
    setTimeout(() => {
      if (currentScene !== 'peak') return;
      playMechanicalClunk(true);
      haptic([24, 30, 40]);
      setRoomLight('sign', 1100);
      marquee.resize();
      marquee.ignite();
      playFanfareChord();

      // 3. TITLE + 3D GOLD FOIL CONFETTI & FIREWORKS CLIMAX
      setTimeout(() => {
        if (currentScene !== 'peak') return;
        peakHbdEl.classList.add('is-on');
        burstFoilConfetti(110);
        for (let i = 0; i < 5; i++) setTimeout(() => burstFirework(), i * 360);
      }, 650);

      // 4. REVEAL NEXT CUE
      setTimeout(() => {
        if (currentScene !== 'peak') return;
        chromeEl.classList.remove('is-off');
        peakDock.style.transition = 'opacity 700ms ease';
        peakDock.style.opacity = '1';
        peakDock.style.pointerEvents = 'auto';
      }, 1550);
    }, 950);
  }

  document.getElementById('marqueeMount').addEventListener('click', () => {
    if (currentScene === 'peak' || currentScene === 'cards' || currentScene === 'curtain') {
      marquee.encore();
      burstFirework();
      burstFoilConfetti(40);
      playFanfareChord();
    }
  });

  document.getElementById('toCardsBtn').addEventListener('click', () => {
    playPaperFlick();
    buildCardDeck();
    goScene('cards');
  });

  /* ------------------------------------------------------------------------
     9. FX CANVAS: 3D TUMBLING GOLD-FOIL CONFETTI + FIREWORKS
     ------------------------------------------------------------------------ */
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');
  let foil = [], fwPts = [];
  const FOIL_COLORS = ['#dea852', '#fff1d6', '#e8577b', '#64aeea', '#ffb25b'];

  function burstFoilConfetti(n = 100) {
    for (let i = 0; i < n; i++) {
      foil.push({
        x: fxCanvas.width * (0.12 + Math.random() * 0.76),
        y: -Math.random() * 60 + fxCanvas.height * 0.2,
        vx: (Math.random() - 0.5) * 6.5,
        vy: -Math.random() * 7.5 - 1.5,
        w: Math.random() * 9 + 4,
        h: Math.random() * 5 + 3,
        rot: Math.random() * 6,
        tilt: Math.random() * 6,
        vt: Math.random() * 0.16 + 0.08,
        c: FOIL_COLORS[i % FOIL_COLORS.length],
        life: 1
      });
    }
  }

  function burstFirework(x, y) {
    const tx = x ?? fxCanvas.width * (0.16 + Math.random() * 0.68);
    const ty = y ?? fxCanvas.height * (0.15 + Math.random() * 0.36);
    const c1 = FOIL_COLORS[Math.floor(Math.random() * FOIL_COLORS.length)];
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * Math.PI * 2, sp = Math.random() * 4.4 + 0.9;
      fwPts.push({ x: tx, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 2 + 1, c: i % 3 ? c1 : '#fff1d6', life: 1, d: Math.random() * 0.014 + 0.01 });
    }
  }

  function loopFx() {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    foil = foil.filter(p => p.life > 0.02 && p.y < fxCanvas.height + 24);
    for (const p of foil) {
      p.x += p.vx + Math.sin(p.tilt) * 0.65;
      p.y += p.vy;
      p.vy += 0.13;
      p.vx *= 0.988;
      p.tilt += p.vt;
      p.rot += 0.05;
      p.life -= 0.0055;
      // 3D tumbling foil catch-light simulation
      const flip = Math.cos(p.tilt);
      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.scale(1, Math.max(0.15, Math.abs(flip)));
      fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.fillStyle = Math.abs(flip) > 0.85 ? '#fff7e5' : p.c;
      fxCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      fxCtx.restore();
    }
    fwPts = fwPts.filter(p => p.life > 0.02);
    for (const p of fwPts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.038; p.vx *= 0.986; p.life -= p.d;
      fxCtx.save(); fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.fillStyle = p.c; fxCtx.shadowColor = p.c; fxCtx.shadowBlur = 10;
      fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fxCtx.fill(); fxCtx.restore();
    }
    requestAnimationFrame(loopFx);
  }

  /* ------------------------------------------------------------------------
     10. SCENE 6 — PHYSICAL MOMENTUM-FLICK BESTIE & SQUAD CUE-CARD STACK
     ------------------------------------------------------------------------ */
  const cardDeck = document.getElementById('cardDeck');
  const cardCounter = document.getElementById('cardCounter');
  const cardNextBtn = document.getElementById('cardNextBtn');
  const cardBackBtn = document.getElementById('cardBackBtn');
  let cardEls = [], cardIdx = 0;

  function layoutCards() {
    cardEls.forEach((el, i) => {
      const d = i - cardIdx;
      el.style.transform = '';
      el.classList.remove('is-dragging');
      if (d < 0) el.setAttribute('data-pos', 'gone');
      else if (d === 0) el.setAttribute('data-pos', 'top');
      else if (d === 1) el.setAttribute('data-pos', 'under');
      else if (d === 2) el.setAttribute('data-pos', 'under2');
      else el.setAttribute('data-pos', 'deep');
    });
    cardCounter.textContent = `${cardIdx + 1} / ${CFG.cards.length}`;
    cardNextBtn.textContent = cardIdx < CFG.cards.length - 1 ? 'Next card →' : 'Lights down →';
    cardBackBtn.hidden = cardIdx === 0;
  }

  function advanceCard(dir = -1) {
    const top = cardEls[cardIdx];
    playPaperFlick();
    haptic(10);
    if (top) {
      top.style.transition = 'transform 340ms cubic-bezier(0.23, 1, 0.32, 1), opacity 280ms ease';
      top.style.transform = `translate3d(${dir * 380}px, -24px, 0) rotate(${dir * 16}deg)`;
      top.style.opacity = '0';
    }
    setTimeout(() => {
      if (top) { top.style.transition = ''; top.style.opacity = ''; }
      if (cardIdx < CFG.cards.length - 1) {
        cardIdx++;
        layoutCards();
      } else {
        goScene('curtain');
      }
    }, 240);
  }

  function buildCardDeck() {
    cardDeck.innerHTML = '';
    cardEls = [];
    cardIdx = 0;
    CFG.cards.forEach((c, i) => {
      const card = document.createElement('article');
      card.className = 'cue-card';
      card.innerHTML = `
        <div>
          <div class="cue-from">${c.from}</div>
          <h3 class="cue-title">${c.title}</h3>
          <p class="cue-body">${c.body}</p>
        </div>
        <div class="cue-foot">
          <span>${CFG.dateLine}</span>
          <span>Swipe or tap next →</span>
        </div>
      `;

      // Emil Kowalski momentum-based swipe/flick drag physics
      let drag = false, sx = 0, sy = 0, dx = 0, t0 = 0;
      card.addEventListener('pointerdown', e => {
        if (card.getAttribute('data-pos') !== 'top') return;
        drag = true; sx = e.clientX; sy = e.clientY; dx = 0; t0 = performance.now();
        card.classList.add('is-dragging');
        card.setPointerCapture(e.pointerId);
      });
      card.addEventListener('pointermove', e => {
        if (!drag) return;
        dx = e.clientX - sx;
        const dy = (e.clientY - sy) * 0.25;
        card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${(dx * 0.045).toFixed(2)}deg)`;
      });
      function endDrag() {
        if (!drag) return;
        drag = false;
        card.classList.remove('is-dragging');
        const vel = Math.abs(dx) / Math.max(1, performance.now() - t0);
        if (Math.abs(dx) >= 75 || vel > 0.12) {
          advanceCard(dx < 0 ? -1 : 1);
        } else {
          card.style.transform = '';
        }
      }
      card.addEventListener('pointerup', endDrag);
      card.addEventListener('pointercancel', endDrag);

      cardDeck.appendChild(card);
      cardEls.push(card);
    });
    layoutCards();
  }

  cardNextBtn.addEventListener('click', () => advanceCard(-1));
  cardBackBtn.addEventListener('click', () => {
    if (cardIdx > 0) { playPaperFlick(); cardIdx--; layoutCards(); }
  });

  /* ------------------------------------------------------------------------
     11. SCENE 7 — CLOSING CURTAIN & OPTIONAL BONUS MINI-GAME
     ------------------------------------------------------------------------ */
  document.getElementById('curtainTitle').textContent = `Happy Birthday, ${CFG.name}.`;
  document.getElementById('curtainFrom').textContent = `From ${CFG.from} · ${CFG.dateLine}`;

  document.getElementById('replayAllBtn').addEventListener('click', () => {
    playMechanicalClunk(false);
    cordFired = false;
    slidePos = -1;
    projTitle.classList.remove('is-hidden');
    projCap.textContent = 'Tap the screen or press next to advance the film.';
    projNextBtn.textContent = 'First photo →';
    projBackBtn.hidden = true;
    resetCake();
    goScene('dark');
  });

  document.getElementById('curtainEncoreBtn').addEventListener('click', () => {
    marquee.encore();
    burstFoilConfetti(70);
    for (let i = 0; i < 4; i++) setTimeout(() => burstFirework(), i * 320);
    playFanfareChord();
  });

  // Optional tucked-away mini-game modal
  const miniOverlay = document.getElementById('miniOverlay');
  const miniCanvas = document.getElementById('miniCanvas');
  const mCtx = miniCanvas.getContext('2d');
  const miniCover = document.getElementById('miniCover');
  let mPlay = false, mScore = 0, mTime = 20, mLast = 0, mSpawn = 0;
  const mTray = { x: 180, tx: 180 };
  let mDrops = [];

  function resizeMini() {
    const r = miniCanvas.parentElement.getBoundingClientRect();
    if (!r.width) return;
    miniCanvas.width = r.width; miniCanvas.height = r.height;
    mTray.x = r.width * 0.5; mTray.tx = r.width * 0.5;
  }

  document.getElementById('openMiniBtn').addEventListener('click', () => {
    miniOverlay.classList.add('is-open');
    setTimeout(resizeMini, 40);
  });
  document.getElementById('closeMiniBtn').addEventListener('click', () => {
    mPlay = false; miniOverlay.classList.remove('is-open');
  });
  document.getElementById('startMiniBtn').addEventListener('click', () => {
    mScore = 0; mTime = 20; mDrops = []; mSpawn = 0; mPlay = true; mLast = performance.now();
    miniCover.classList.add('is-hidden');
  });

  function loopMini(ts) {
    if (miniOverlay.classList.contains('is-open')) {
      const w = miniCanvas.width, h = miniCanvas.height;
      mCtx.clearRect(0, 0, w, h);
      if (mPlay) {
        const dt = Math.min(0.05, (ts - mLast) / 1000 || 0.016);
        mLast = ts; mTime -= dt;
        if (mTime <= 0) {
          mPlay = false; miniCover.classList.remove('is-hidden');
          document.getElementById('miniMsg').textContent = mScore >= 80
            ? `Score ${mScore}! Official Squad Birthday Treat Unlocked!`
            : `Score ${mScore}! Score 80+ to win your Squad Birthday Treat!`;
          if (mScore >= 80) { burstFoilConfetti(60); playFanfareChord(); }
        } else {
          mTray.tx = Math.max(44, Math.min(w - 44, mTray.tx));
          mTray.x += (mTray.tx - mTray.x) * 0.25;
          mSpawn -= dt;
          if (mSpawn <= 0) {
            mDrops.push({ x: 24 + Math.random() * (w - 48), y: -16, vy: 2.5 + Math.random() * 1.4, gift: Math.random() > 0.55 });
            mSpawn = 0.44;
          }
          const by = h - 30;
          for (let i = mDrops.length - 1; i >= 0; i--) {
            const d = mDrops[i]; d.y += d.vy * dt * 60;
            if (d.y + 12 >= by - 8 && d.y - 12 <= by + 10 && Math.abs(d.x - mTray.x) < 48) {
              mScore += d.gift ? 20 : 10;
              playWarmTone(d.gift ? 659 : 523, 0.16, 0.05);
              mDrops.splice(i, 1); continue;
            }
            if (d.y > h + 20) mDrops.splice(i, 1);
          }
          document.getElementById('miniHud').textContent = `SCORE ${mScore} · ${Math.ceil(mTime)}s`;
        }
      }
      for (const d of mDrops) {
        mCtx.fillStyle = d.gift ? '#e8577b' : '#ffb25b';
        mCtx.beginPath(); mCtx.arc(d.x, d.y, d.gift ? 10.5 : 8, 0, Math.PI * 2); mCtx.fill();
      }
      mCtx.fillStyle = '#fff1d6';
      mCtx.beginPath(); mCtx.roundRect(mTray.x - 40, h - 36, 80, 12, 99); mCtx.fill();
    }
    requestAnimationFrame(loopMini);
  }
  miniCanvas.addEventListener('pointerdown', e => { if (!mPlay) return; miniCanvas.setPointerCapture(e.pointerId); mTray.tx = e.clientX - miniCanvas.getBoundingClientRect().left; });
  miniCanvas.addEventListener('pointermove', e => { if (!mPlay) return; mTray.tx = e.clientX - miniCanvas.getBoundingClientRect().left; });

  /* ------------------------------------------------------------------------
     BOOT & RESIZE
     ------------------------------------------------------------------------ */
  function onResize() {
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
    buildFestoonAndAnchorCord();
    marquee.resize();
    resizeBeam();
    resizeCake();
    resizeMini();
  }

  window.addEventListener('resize', onResize);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => marquee.resize());
  }
  onResize();
  goScene('dark');
  loopBeam();
  loopCake();
  loopFx();
  requestAnimationFrame(loopMini);
})();
