/* ==========================================================================
   HAPPY BIRTHDAY — SIMPLE LUXURY STUDIO EDITION (app.js)
   Smooth 4-Mood Scroll Morph · Live Physics Cake · Squad Wishes · 1 Game · Fireworks
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. SMOOTH 4-MOOD CONTINUOUS SCROLL-MORPH BACKGROUND + EMBERS
     ------------------------------------------------------------------------ */
  const MOODS = [
    { top: [7, 6, 12],   bot: [14, 10, 20], orbA: [226, 190, 125], orbB: [158, 106, 132], accent: [226, 190, 125] }, // Hero Gold
    { top: [24, 13, 8],  bot: [12, 7, 6],   orbA: [250, 180, 88],  orbB: [188, 92, 54],   accent: [248, 196, 114] }, // Candle Amber
    { top: [14, 14, 30], bot: [22, 12, 24], orbA: [228, 148, 152], orbB: [108, 128, 206], accent: [236, 174, 168] }, // Squad Rose Dusk
    { top: [20, 9, 30],  bot: [8, 7, 18],   orbA: [244, 146, 182], orbB: [152, 112, 232], accent: [248, 184, 166] }, // Arcade Velvet
    { top: [7, 9, 22],   bot: [18, 10, 16], orbA: [250, 210, 138], orbB: [216, 116, 142], accent: [250, 214, 148] }  // Fireworks Finale
  ];

  const sections = Array.from(document.querySelectorAll('[data-mood]'));
  const bgCanvas = document.getElementById('bgCanvas');
  const bCtx = bgCanvas.getContext('2d');
  const emberCanvas = document.getElementById('emberCanvas');
  const eCtx = emberCanvas.getContext('2d');

  const cur = {
    top: [...MOODS[0].top],
    bot: [...MOODS[0].bot],
    orbA: [...MOODS[0].orbA],
    orbB: [...MOODS[0].orbB],
    accent: [...MOODS[0].accent]
  };
  let motes = [], embers = [], tBg = 0;

  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = (c, a = 1) => a >= 1
    ? `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`
    : `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

  function initMotes() {
    motes = [];
    for (let i = 0; i < 46; i++) {
      motes.push({
        x: Math.random() * bgCanvas.width,
        y: Math.random() * bgCanvas.height,
        r: Math.random() * 2.2 + 0.6,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -Math.random() * 0.32 - 0.08,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function burstEmbers(count = 75) {
    for (let i = 0; i < count; i++) {
      embers.push({
        x: emberCanvas.width * (0.2 + Math.random() * 0.6),
        y: emberCanvas.height * (0.3 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 5,
        vy: -Math.random() * 5.2 - 1.5,
        r: Math.random() * 2.4 + 0.9,
        life: 1,
        decay: Math.random() * 0.012 + 0.006,
        color: i % 3 === 0 ? '#ffbfd1' : '#fae2b6'
      });
    }
  }

  function getMoodBlend() {
    const vh = window.innerHeight;
    const y = window.scrollY + vh * 0.45;
    const pts = sections.map(s => s.offsetTop + Math.min(s.offsetHeight * 0.35, vh * 0.45));
    if (y <= pts[0]) return [0, 0, 0];
    const last = pts.length - 1;
    if (y >= pts[last]) return [last, last, 0];
    for (let i = 0; i < last; i++) {
      if (y >= pts[i] && y <= pts[i + 1]) {
        const u = (y - pts[i]) / Math.max(1, pts[i + 1] - pts[i]);
        return [i, i + 1, u * u * (3 - 2 * u)];
      }
    }
    return [0, 0, 0];
  }

  function loopBg() {
    tBg += 0.0045;
    const [i0, i1, t] = getMoodBlend();
    const m0 = MOODS[i0], m1 = MOODS[i1];
    const tTop = lerp3(m0.top, m1.top, t);
    const tBot = lerp3(m0.bot, m1.bot, t);
    const tOA = lerp3(m0.orbA, m1.orbA, t);
    const tOB = lerp3(m0.orbB, m1.orbB, t);
    const tAc = lerp3(m0.accent, m1.accent, t);

    for (let k = 0; k < 3; k++) {
      cur.top[k] = lerp(cur.top[k], tTop[k], 0.1);
      cur.bot[k] = lerp(cur.bot[k], tBot[k], 0.1);
      cur.orbA[k] = lerp(cur.orbA[k], tOA[k], 0.1);
      cur.orbB[k] = lerp(cur.orbB[k], tOB[k], 0.1);
      cur.accent[k] = lerp(cur.accent[k], tAc[k], 0.1);
    }
    document.documentElement.style.setProperty('--mood-accent', rgb(cur.accent));

    const w = bgCanvas.width, h = bgCanvas.height;
    const g = bCtx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgb(cur.top));
    g.addColorStop(1, rgb(cur.bot));
    bCtx.fillStyle = g;
    bCtx.fillRect(0, 0, w, h);

    const ax = w * (0.24 + 0.16 * Math.sin(tBg));
    const ay = h * (0.26 + 0.12 * Math.cos(tBg * 0.8));
    const gA = bCtx.createRadialGradient(ax, ay, 0, ax, ay, Math.max(w, h) * 0.6);
    gA.addColorStop(0, rgb(cur.orbA, 0.22));
    gA.addColorStop(1, 'rgba(0,0,0,0)');
    bCtx.fillStyle = gA; bCtx.fillRect(0, 0, w, h);

    const bx = w * (0.76 + 0.14 * Math.cos(tBg * 0.75));
    const by = h * (0.72 + 0.12 * Math.sin(tBg * 0.65));
    const gB = bCtx.createRadialGradient(bx, by, 0, bx, by, Math.max(w, h) * 0.56);
    gB.addColorStop(0, rgb(cur.orbB, 0.18));
    gB.addColorStop(1, 'rgba(0,0,0,0)');
    bCtx.fillStyle = gB; bCtx.fillRect(0, 0, w, h);

    for (const m of motes) {
      m.x += m.vx; m.y += m.vy; m.phase += 0.024;
      if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
      if (m.x < -10) m.x = w + 10;
      if (m.x > w + 10) m.x = -10;
      bCtx.fillStyle = rgb(cur.accent, 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(m.phase)));
      bCtx.beginPath(); bCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2); bCtx.fill();
    }

    eCtx.clearRect(0, 0, emberCanvas.width, emberCanvas.height);
    embers = embers.filter(p => p.life > 0.02);
    for (const p of embers) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.055; p.vx *= 0.99; p.life -= p.decay;
      eCtx.save(); eCtx.globalAlpha = Math.max(0, p.life);
      eCtx.fillStyle = p.color; eCtx.shadowColor = p.color; eCtx.shadowBlur = 10;
      eCtx.beginPath(); eCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); eCtx.fill(); eCtx.restore();
    }
    requestAnimationFrame(loopBg);
  }

  // Scroll reveal
  const revObs = new IntersectionObserver(es => {
    es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); revObs.unobserve(en.target); } });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));

  /* ------------------------------------------------------------------------
     2. GENTLE BIRTHDAY MUSIC-BOX AUDIO ENGINE
     ------------------------------------------------------------------------ */
  let audioCtx = null, musicOn = false, musicTimer = null, mStep = 0;
  const HBD_MELODY = [
    [392, 0.75], [392, 0.25], [440, 1], [392, 1], [523.25, 1], [493.88, 2],
    [392, 0.75], [392, 0.25], [440, 1], [392, 1], [587.33, 1], [523.25, 2],
    [392, 0.75], [392, 0.25], [783.99, 1], [659.25, 1], [523.25, 1], [493.88, 1], [440, 1.5],
    [698.46, 0.75], [698.46, 0.25], [659.25, 1], [523.25, 1], [587.33, 1], [523.25, 2.5]
  ];

  function bootAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function playNote(freq, dur = 0.55, peak = 0.08) {
    try {
      bootAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const harm = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const hg = audioCtx.createGain();
      osc.type = 'sine'; harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      harm.frequency.setValueAtTime(freq * 2, now);
      hg.gain.value = 0.14;
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0007, now + dur + 0.55);
      osc.connect(g); harm.connect(hg); hg.connect(g); g.connect(audioCtx.destination);
      osc.start(now); harm.start(now);
      osc.stop(now + dur + 0.6); harm.stop(now + dur + 0.6);
    } catch (_) {}
  }

  function playChord() {
    [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => setTimeout(() => playNote(f, 0.85, 0.06), i * 70));
  }

  function playPop() {
    try {
      bootAudio();
      if (!audioCtx) return;
      const len = Math.floor(audioCtx.sampleRate * 0.24);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const g = audioCtx.createGain(); g.gain.value = 0.12;
      src.connect(g); g.connect(audioCtx.destination); src.start();
    } catch (_) {}
  }

  function stepMusic() {
    if (!musicOn) return;
    const [f, b] = HBD_MELODY[mStep % HBD_MELODY.length];
    const dur = b * 0.54;
    playNote(f, dur, 0.08);
    mStep = (mStep + 1) % HBD_MELODY.length;
    musicTimer = setTimeout(stepMusic, dur * 1000);
  }

  const soundBtn = document.getElementById('soundBtn');
  const soundLbl = document.getElementById('soundLbl');
  soundBtn.addEventListener('click', () => {
    musicOn = !musicOn;
    clearTimeout(musicTimer);
    soundBtn.classList.toggle('playing', musicOn);
    soundLbl.textContent = musicOn ? 'ON' : 'SOUND';
    if (musicOn) { bootAudio(); stepMusic(); }
  });

  /* ------------------------------------------------------------------------
     3. REAL PHOTOGRAPHED CAKE + PIXEL-LOCKED LIVE FLAMES + MIC BLOW
     ------------------------------------------------------------------------ */
  const cakeFrame = document.getElementById('cakeFrame');
  const cakeGlow = document.getElementById('cakeGlow');
  const cakeCanvas = document.getElementById('cakeCanvas');
  const fCtx = cakeCanvas.getContext('2d');
  const cakeStatus = document.getElementById('cakeStatus');
  const wishBox = document.getElementById('wishBox');

  const WICKS = [
    { nx: 0.3715, ny: 0.2875, lit: true, phase: 0.2, smoke: [] },
    { nx: 0.4317, ny: 0.2815, lit: true, phase: 1.5, smoke: [] },
    { nx: 0.5000, ny: 0.2775, lit: true, phase: 2.8, smoke: [] },
    { nx: 0.5648, ny: 0.2885, lit: true, phase: 4.1, smoke: [] },
    { nx: 0.6250, ny: 0.2885, lit: true, phase: 5.3, smoke: [] }
  ];
  let wind = 0, tWind = 0, fTick = 0;

  function resizeCake() {
    const r = cakeFrame.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cakeCanvas.width = Math.max(1, Math.round(r.width * dpr));
    cakeCanvas.height = Math.max(1, Math.round(r.height * dpr));
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function snuff(idx) {
    const w = WICKS[idx];
    if (!w || !w.lit) return;
    w.lit = false;
    if (navigator.vibrate) navigator.vibrate(12);
    const r = cakeFrame.getBoundingClientRect();
    const wx = w.nx * r.width, wy = w.ny * r.height;
    for (let i = 0; i < 16; i++) {
      w.smoke.push({ x: wx + (Math.random() - 0.5) * 3, y: wy - i * 1.4, vx: (Math.random() - 0.3) * 0.4 + wind * 0.2, vy: -Math.random() * 0.8 - 0.3, r: Math.random() * 3.2 + 2, alpha: 0.42 - i * 0.014, wave: Math.random() * 6 });
    }
    const lit = WICKS.filter(k => k.lit).length;
    cakeFrame.classList.remove('dim-4', 'dim-3', 'dim-2', 'dim-1', 'dim-0');
    if (lit < 5) cakeFrame.classList.add('dim-' + lit);
    cakeGlow.style.opacity = String((lit / 5) * 0.95);
    if (lit === 0) {
      cakeStatus.textContent = 'ALL CANDLES BLOWN OUT!';
      if (!wishBox.classList.contains('show')) { wishBox.classList.add('show'); burstEmbers(110); playChord(); }
    } else {
      cakeStatus.textContent = `0${lit} / 05 CANDLES LIT · TAP FLAMES, HOLD CIRCLE, OR USE MIC`;
      wishBox.classList.remove('show');
    }
  }

  function loopCake() {
    fTick += 0.075;
    wind += (tWind - wind) * 0.14;
    const r = cakeFrame.getBoundingClientRect();
    const cw = r.width, ch = r.height, sc = Math.max(0.65, cw / 380);
    fCtx.clearRect(0, 0, cw, ch);

    for (const w of WICKS) {
      const wx = w.nx * cw, wy = w.ny * ch;
      if (w.lit) {
        const fx = Math.sin(fTick * 1.7 + w.phase) * 1.4;
        const bend = wind * 14 * sc + fx * sc;
        const fh = 32 * sc * (1 + Math.sin(fTick * 2.4 + w.phase) * 0.07) * Math.max(0.55, 1 - wind * 0.35);
        const fw = 8.2 * sc;
        const hr = 52 * sc;
        const halo = fCtx.createRadialGradient(wx + bend * 0.4, wy - fh * 0.45, 2, wx, wy - fh * 0.45, hr);
        halo.addColorStop(0, 'rgba(255, 214, 130, 0.56)');
        halo.addColorStop(1, 'rgba(255, 140, 40, 0)');
        fCtx.fillStyle = halo; fCtx.beginPath(); fCtx.arc(wx + bend * 0.4, wy - fh * 0.45, hr, 0, Math.PI * 2); fCtx.fill();

        fCtx.beginPath();
        fCtx.moveTo(wx, wy + 2 * sc);
        fCtx.bezierCurveTo(wx - fw, wy - fh * 0.25, wx - fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + bend, wy - fh);
        fCtx.bezierCurveTo(wx + fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + fw, wy - fh * 0.25, wx, wy + 2 * sc);
        const gr = fCtx.createLinearGradient(wx, wy, wx + bend, wy - fh);
        gr.addColorStop(0, 'rgba(110,165,255,0.85)'); gr.addColorStop(0.2, 'rgba(255,152,42,0.95)'); gr.addColorStop(0.65, 'rgba(255,224,132,0.96)'); gr.addColorStop(1, 'rgba(255,252,232,0.85)');
        fCtx.fillStyle = gr; fCtx.fill();

        fCtx.beginPath();
        fCtx.moveTo(wx, wy);
        fCtx.bezierCurveTo(wx - fw * 0.4, wy - fh * 0.22, wx - fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + bend * 0.55, wy - fh * 0.68);
        fCtx.bezierCurveTo(wx + fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + fw * 0.4, wy - fh * 0.22, wx, wy);
        fCtx.fillStyle = 'rgba(255,254,244,0.95)'; fCtx.fill();
      }
      w.smoke = w.smoke.filter(s => s.alpha > 0.01);
      for (const s of w.smoke) {
        s.wave += 0.08; s.x += s.vx + Math.sin(s.wave) * 0.4; s.y += s.vy; s.r += 0.14; s.alpha *= 0.975;
        fCtx.fillStyle = `rgba(222,220,226,${s.alpha.toFixed(3)})`;
        fCtx.beginPath(); fCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2); fCtx.fill();
      }
    }
    requestAnimationFrame(loopCake);
  }

  cakeCanvas.addEventListener('pointerdown', e => {
    const r = cakeFrame.getBoundingClientRect();
    const tx = e.clientX - r.left, ty = e.clientY - r.top;
    let best = -1, bd = 44;
    WICKS.forEach((w, i) => { if (!w.lit) return; const d = Math.hypot(tx - w.nx * r.width, ty - (w.ny * r.height - 14)); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) snuff(best);
  });

  const holdBtn = document.getElementById('holdBtn');
  const holdCircle = document.getElementById('holdCircle');
  let holdRaf = null, holdStart = 0;
  function stepHold(ts) {
    const p = Math.min(1, (ts - holdStart) / 980);
    holdCircle.style.strokeDashoffset = String(377 * (1 - p));
    tWind = 0.45 + p * 0.95;
    WICKS.forEach((w, i) => { if (w.lit && p >= (i + 0.7) / 5.1) snuff(i); });
    if (p < 1) holdRaf = requestAnimationFrame(stepHold);
    else endHold();
  }
  function startHold(e) { e.preventDefault(); if (WICKS.every(w => !w.lit)) return; holdBtn.classList.add('holding'); holdStart = performance.now(); cancelAnimationFrame(holdRaf); holdRaf = requestAnimationFrame(stepHold); }
  function endHold() { cancelAnimationFrame(holdRaf); holdBtn.classList.remove('holding'); tWind = 0; setTimeout(() => { holdCircle.style.strokeDashoffset = '377'; }, 180); }
  holdBtn.addEventListener('pointerdown', startHold);
  holdBtn.addEventListener('pointerup', endHold);
  holdBtn.addEventListener('pointerleave', endHold);
  holdBtn.addEventListener('pointercancel', endHold);

  document.getElementById('relightBtn').addEventListener('click', () => {
    WICKS.forEach(w => { w.lit = true; w.smoke = []; });
    cakeFrame.classList.remove('dim-4', 'dim-3', 'dim-2', 'dim-1', 'dim-0');
    cakeGlow.style.opacity = '0.95';
    wishBox.classList.remove('show');
    cakeStatus.textContent = '05 / 05 CANDLES LIT · TAP FLAMES, HOLD CIRCLE, OR USE MIC';
  });

  // Phone Mic Blow
  let micStream = null, micOn = false, micCtx = null;
  const micBtn = document.getElementById('micBtn');
  function stopMic() {
    micOn = false;
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
    if (micCtx) { micCtx.close().catch(() => {}); micCtx = null; }
    micBtn.textContent = 'Use Mic';
    tWind = 0;
  }
  micBtn.addEventListener('click', async () => {
    if (micOn) { stopMic(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cakeStatus.textContent = 'HOLD THE CIRCLE OR TAP FLAMES TO BLOW';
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
      micOn = true; micBtn.textContent = 'Blow Now…';
      cakeStatus.textContent = 'MIC ACTIVE · BLOW AT YOUR PHONE MIC!';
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
      cakeStatus.textContent = 'MIC BLOCKED · HOLD THE CIRCLE OR TAP FLAMES';
    }
  });

  /* ------------------------------------------------------------------------
     4. WISHES FROM ALL YOUR FRIENDS (5 CLEAN CARDS + GROUP TOAST)
     ------------------------------------------------------------------------ */
  const FRIEND_WISHES = [
    { tag: 'FRIEND 01', name: 'From Friend 01', note: 'Happy Birthday!! Tumi chara amader shob hangouts literally incomplete lage. Wishing you endless laughs, peace, ar 2027-e shobcheye boro success!' },
    { tag: 'FRIEND 02', name: 'From Friend 02', note: 'Raat 2tay group chat-e sobcheye best energy tomar! Stay chaotic, stay iconic, ar ajker birthday treat kintu double lagbe!' },
    { tag: 'FRIEND 03', name: 'From Friend 03', note: 'Ek cup gorom cha ar tomar shathe ghontar por ghonta adda — undefeated therapy. May this year bring you calm mornings & unforgettable trips with the gang!' },
    { tag: 'FRIEND 04', name: 'From Friend 04', note: 'Always proud of the person you are becoming. Never doubt yourself — amra shobai always tomar pashe achi. Keep shining brighter!' },
    { tag: 'FRIEND 05', name: 'From Friend 05', note: 'Normally shudhu roast kori, kintu ajke tomar birthday bole bolchi — genuinely one of the best friends anyone could ask for. Happy Birthday, legend!' }
  ];

  const wishModal = document.getElementById('wishModal');
  document.querySelectorAll('.wish-card').forEach(card => {
    card.addEventListener('click', () => {
      const w = FRIEND_WISHES[Number(card.dataset.friend)];
      card.classList.add('opened');
      document.getElementById('mTag').textContent = w.tag;
      document.getElementById('mName').textContent = w.name;
      document.getElementById('mNote').textContent = w.note;
      wishModal.classList.add('open');
      playNote(587.33, 0.4, 0.06);
    });
  });
  document.getElementById('mClose').addEventListener('click', () => wishModal.classList.remove('open'));
  wishModal.addEventListener('click', e => { if (e.target === wishModal) wishModal.classList.remove('open'); });

  document.getElementById('celebrateBtn').addEventListener('click', () => {
    burstEmbers(90); playChord();
  });

  /* ------------------------------------------------------------------------
     5. ONE SIMPLE FUN MINI-GAME: CATCH BIRTHDAY WISHES
     ------------------------------------------------------------------------ */
  const gameCanvas = document.getElementById('gameCanvas');
  const gCtx = gameCanvas.getContext('2d');
  const gameOverlay = document.getElementById('gameOverlay');
  const gameTitle = document.getElementById('gameTitle');
  const gameSub = document.getElementById('gameSub');
  const startGameBtn = document.getElementById('startGameBtn');
  const voucherEl = document.getElementById('voucherBox');

  let playing = false, score = 0, best = 0, tLeft = 25, lastT = 0, spawnT = 0;
  const tray = { x: 200, tx: 200, w: 88 };
  let drops = [], pops = [];

  function resizeGame() {
    const r = gameCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    gameCanvas.width = Math.max(1, Math.round(r.width * dpr));
    gameCanvas.height = Math.max(1, Math.round(r.height * dpr));
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tray.x = r.width * 0.5; tray.tx = r.width * 0.5;
  }

  function syncHud() {
    document.getElementById('gScore').textContent = String(score);
    document.getElementById('gTime').textContent = Math.ceil(tLeft) + 's';
    document.getElementById('gBest').textContent = String(best);
  }

  startGameBtn.addEventListener('click', () => {
    score = 0; tLeft = 25; drops = []; pops = []; spawnT = 0;
    playing = true; lastT = performance.now();
    voucherEl.classList.remove('show');
    gameOverlay.classList.add('hidden');
    syncHud(); playChord();
  });

  function loopGame(ts) {
    const r = gameCanvas.parentElement.getBoundingClientRect();
    const cw = r.width, ch = r.height;
    gCtx.clearRect(0, 0, cw, ch);

    if (playing) {
      const dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016);
      lastT = ts; tLeft -= dt;
      if (tLeft <= 0) {
        tLeft = 0; playing = false;
        if (score > best) best = score;
        syncHud();
        gameOverlay.classList.remove('hidden');
        gameTitle.innerHTML = score >= 100 ? 'Squad Treat <em>Unlocked!</em>' : 'Nice <em>Try!</em>';
        gameSub.textContent = score >= 100
          ? `You scored ${score}! Screenshot this pass and claim your Squad Birthday Treat!`
          : `You scored ${score}! Score 100+ to unlock the Squad Birthday Treat Pass!`;
        if (score >= 100) { voucherEl.classList.add('show'); burstEmbers(95); playChord(); }
        startGameBtn.textContent = 'Play Again';
      } else {
        tray.tx = Math.max(tray.w * 0.5 + 8, Math.min(cw - tray.w * 0.5 - 8, tray.tx));
        tray.x += (tray.tx - tray.x) * 0.25;
        spawnT -= dt;
        if (spawnT <= 0) {
          const roll = Math.random();
          const type = roll > 0.85 ? 'crown' : roll > 0.68 ? 'cloud' : roll > 0.4 ? 'gift' : 'star';
          drops.push({ type, x: 26 + Math.random() * Math.max(40, cw - 52), y: -22, vy: type === 'crown' ? 3.4 : 2.3 + Math.random() * 1.1 });
          spawnT = 0.52;
        }
        const by = ch - 34;
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i]; d.y += d.vy * dt * 60;
          if (d.y + 16 >= by - 10 && d.y - 16 <= by + 12 && Math.abs(d.x - tray.x) <= tray.w * 0.56 + 10) {
            if (d.type === 'cloud') {
              score = Math.max(0, score - 10);
              pops.push({ x: d.x, y: by - 18, t: '-10', c: '#ff8e9e', l: 1 });
              playNote(170, 0.2, 0.06);
            } else {
              const pts = d.type === 'crown' ? 40 : d.type === 'gift' ? 20 : 10;
              score += pts;
              pops.push({ x: d.x, y: by - 18, t: `+${pts}`, c: '#fae2b6', l: 1 });
              playNote(d.type === 'crown' ? 784 : d.type === 'gift' ? 659 : 523, 0.2, 0.06);
            }
            drops.splice(i, 1); syncHud(); continue;
          }
          if (d.y > ch + 28) drops.splice(i, 1);
        }
        syncHud();
      }
    }

    for (const d of drops) {
      gCtx.save(); gCtx.translate(d.x, d.y);
      if (d.type === 'star') {
        gCtx.fillStyle = '#fae2b6'; gCtx.shadowColor = '#fae2b6'; gCtx.shadowBlur = 10;
        gCtx.beginPath();
        for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rad = j % 2 ? 6 : 14; j ? gCtx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : gCtx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); }
        gCtx.closePath(); gCtx.fill();
      } else if (d.type === 'gift') {
        gCtx.fillStyle = '#e38ca6'; gCtx.strokeStyle = '#fae2b6'; gCtx.lineWidth = 1.5;
        gCtx.fillRect(-12, -11, 24, 22); gCtx.strokeRect(-12, -11, 24, 22);
        gCtx.fillStyle = '#fae2b6'; gCtx.fillRect(-2, -11, 4, 22); gCtx.fillRect(-12, -2, 24, 4);
      } else if (d.type === 'crown') {
        gCtx.fillStyle = '#fae2b6'; gCtx.shadowColor = '#fae2b6'; gCtx.shadowBlur = 14;
        gCtx.beginPath(); gCtx.moveTo(-13, 7); gCtx.lineTo(-14, -6); gCtx.lineTo(-5, 0); gCtx.lineTo(0, -11); gCtx.lineTo(5, 0); gCtx.lineTo(14, -6); gCtx.lineTo(13, 7); gCtx.closePath(); gCtx.fill();
      } else {
        gCtx.fillStyle = 'rgba(130,128,152,0.85)'; gCtx.strokeStyle = 'rgba(255,130,150,0.6)';
        gCtx.beginPath(); gCtx.arc(-7, 2, 7.5, 0, Math.PI * 2); gCtx.arc(0, -3, 9.5, 0, Math.PI * 2); gCtx.arc(7.5, 2, 7, 0, Math.PI * 2); gCtx.fill(); gCtx.stroke();
      }
      gCtx.restore();
    }

    const by = ch - 34;
    const tg = gCtx.createLinearGradient(tray.x - tray.w * 0.5, by, tray.x + tray.w * 0.5, by);
    tg.addColorStop(0, '#a67d42'); tg.addColorStop(0.5, '#fae2b6'); tg.addColorStop(1, '#a67d42');
    gCtx.fillStyle = tg; gCtx.shadowColor = 'rgba(250,226,182,0.45)'; gCtx.shadowBlur = 14;
    gCtx.beginPath(); gCtx.roundRect(tray.x - tray.w * 0.5, by - 7, tray.w, 14, 99); gCtx.fill(); gCtx.shadowBlur = 0;

    pops = pops.filter(p => p.l > 0.04);
    for (const p of pops) {
      p.y -= 1.1; p.l -= 0.03;
      gCtx.fillStyle = p.c; gCtx.globalAlpha = p.l; gCtx.font = '600 13px monospace'; gCtx.textAlign = 'center';
      gCtx.fillText(p.t, p.x, p.y);
    }
    gCtx.globalAlpha = 1;
    requestAnimationFrame(loopGame);
  }

  gameCanvas.addEventListener('pointerdown', e => { if (!playing) return; gameCanvas.setPointerCapture(e.pointerId); tray.tx = e.clientX - gameCanvas.getBoundingClientRect().left; });
  gameCanvas.addEventListener('pointermove', e => { if (!playing) return; tray.tx = e.clientX - gameCanvas.getBoundingClientRect().left; });

  /* ------------------------------------------------------------------------
     6. INTERACTIVE FIREWORKS FINALE
     ------------------------------------------------------------------------ */
  const fwCanvas = document.getElementById('fwCanvas');
  const fwCtx = fwCanvas.getContext('2d');
  let rockets = [], fwPts = [];
  const PALS = [['#fae2b6', '#e2be7d', '#fff'], ['#ffbfd1', '#e38ca6', '#fae2b6'], ['#a7d8ff', '#fae2b6', '#fff']];

  function resizeFw() {
    const r = fwCanvas.parentElement.getBoundingClientRect();
    fwCanvas.width = Math.max(1, r.width); fwCanvas.height = Math.max(1, r.height);
  }

  function boom(x, y, heart = false) {
    const pal = PALS[Math.floor(Math.random() * PALS.length)];
    playPop();
    const n = heart ? 50 : 60;
    for (let i = 0; i < n; i++) {
      let vx, vy;
      if (heart) {
        const t = (i / n) * Math.PI * 2;
        vx = (16 * Math.pow(Math.sin(t), 3)) * 0.21;
        vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.21;
      } else {
        const a = Math.random() * Math.PI * 2, sp = Math.random() * 4.2 + 1;
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp;
      }
      fwPts.push({ x, y, vx, vy, r: Math.random() * 2.1 + 1, life: 1, decay: Math.random() * 0.015 + 0.01, c: pal[i % pal.length] });
    }
  }

  function launchFw(tx, ty) {
    const w = fwCanvas.width, h = fwCanvas.height;
    rockets.push({ x: (tx ?? w * (0.2 + Math.random() * 0.6)) + (Math.random() - 0.5) * 40, y: h + 8, tx: tx ?? w * (0.2 + Math.random() * 0.6), ty: ty ?? h * (0.18 + Math.random() * 0.4), heart: Math.random() < 0.28 });
  }

  function loopFw() {
    fwCtx.fillStyle = 'rgba(6, 7, 16, 0.22)';
    fwCtx.fillRect(0, 0, fwCanvas.width, fwCanvas.height);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += (r.tx - r.x) * 0.13; r.y += (r.ty - r.y) * 0.13;
      fwCtx.fillStyle = '#fae2b6'; fwCtx.beginPath(); fwCtx.arc(r.x, r.y, 2.3, 0, Math.PI * 2); fwCtx.fill();
      if (Math.hypot(r.tx - r.x, r.ty - r.y) < 12) { boom(r.tx, r.ty, r.heart); rockets.splice(i, 1); }
    }
    fwPts = fwPts.filter(p => p.life > 0.02);
    for (const p of fwPts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.vx *= 0.985; p.life -= p.decay;
      fwCtx.save(); fwCtx.globalAlpha = Math.max(0, p.life);
      fwCtx.fillStyle = p.c; fwCtx.shadowColor = p.c; fwCtx.shadowBlur = 10;
      fwCtx.beginPath(); fwCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fwCtx.fill(); fwCtx.restore();
    }
    requestAnimationFrame(loopFw);
  }

  fwCanvas.addEventListener('pointerdown', e => {
    const r = fwCanvas.getBoundingClientRect();
    launchFw(e.clientX - r.left, e.clientY - r.top);
  });
  document.getElementById('fwShowBtn').addEventListener('click', () => {
    playChord();
    for (let i = 0; i < 12; i++) setTimeout(() => launchFw(), i * 380);
  });

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  function onResize() {
    bgCanvas.width = window.innerWidth; bgCanvas.height = window.innerHeight;
    emberCanvas.width = window.innerWidth; emberCanvas.height = window.innerHeight;
    initMotes(); resizeCake(); resizeGame(); resizeFw();
  }
  window.addEventListener('resize', onResize);
  onResize();
  loopBg();
  loopCake();
  requestAnimationFrame(loopGame);
  loopFw();
})();
