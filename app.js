/* ==========================================================================
   FUSION CINEMA DIRECTOR (app.js)
   7 Guided Interactive Room Scenes · Real Cake Flames · Projector · Marquee · Fireworks
   ========================================================================== */

(() => {
  'use strict';

  const CFG = window.BDAY_CONFIG;
  const SCENES = ['dark', 'record', 'projector', 'cake', 'peak', 'cards', 'curtain'];
  const SLATES = {
    dark: 'SCENE 01 · THE DARK ROOM',
    record: 'SCENE 02 · THE RECORD',
    projector: 'SCENE 03 · 35MM SLIDES',
    cake: 'SCENE 04 · MAKE A WISH',
    peak: 'SCENE 05 · IN LIGHTS',
    cards: 'SCENE 06 · FROM FRIENDS',
    curtain: 'FINALE · DEC 29'
  };

  let curSceneIdx = 0;
  const slateEl = document.getElementById('slate');
  const festoonEl = document.getElementById('festoon');
  const cordWrap = document.getElementById('cordWrap');
  const dotsWrap = document.getElementById('stepDots');

  // Populate config text
  document.getElementById('marqueeTop').textContent = CFG.marqueeTop;
  document.getElementById('marqueeName').textContent = CFG.marqueeName;
  document.getElementById('curtainName').textContent = `Happy Birthday, ${CFG.name}.`;
  document.getElementById('curtainFrom').textContent = `${CFG.fromLine} · ${CFG.dateLabel}`;

  // Build step indicator dots
  SCENES.forEach((sc, idx) => {
    const b = document.createElement('button');
    b.className = 'step-dot' + (idx === 0 ? ' active' : '');
    b.title = SLATES[sc];
    b.addEventListener('click', () => goScene(sc));
    dotsWrap.appendChild(b);
  });

  function goScene(name) {
    const idx = SCENES.indexOf(name);
    if (idx < 0) return;
    curSceneIdx = idx;
    document.body.setAttribute('data-scene', name);
    slateEl.textContent = SLATES[name];

    document.querySelectorAll('.scene').forEach(el => {
      el.classList.toggle('active', el.dataset.scene === name);
    });
    dotsWrap.querySelectorAll('.step-dot').forEach((d, i) => {
      d.classList.toggle('active', i === idx);
    });

    // Control festoon lights & hanging cord per scene
    cordWrap.classList.toggle('hidden', name !== 'dark');
    if (name === 'dark') {
      festoonEl.classList.remove('lit', 'dim');
    } else if (name === 'cake' || name === 'projector') {
      festoonEl.classList.add('lit', 'dim');
    } else {
      festoonEl.classList.add('lit');
      festoonEl.classList.remove('dim');
    }

    if (name === 'cake') setTimeout(resizeCake, 60);
    if (name === 'peak') {
      launchCelebrationBurst();
      playChord();
    }
  }

  /* ------------------------------------------------------------------------
     WEB AUDIO: LAMP CLICK, SLIDE CLICK, MUSIC-BOX HBD, FIREWORK POP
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

  function playClick(freq = 920) {
    try {
      bootAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.055);
    } catch (_) {}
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
    [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => setTimeout(() => playNote(f, 0.85, 0.06), i * 65));
  }

  function playPop() {
    try {
      bootAudio();
      if (!audioCtx) return;
      const len = Math.floor(audioCtx.sampleRate * 0.22);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const g = audioCtx.createGain(); g.gain.value = 0.11;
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

  const musicPill = document.getElementById('musicPill');
  const musicLbl = document.getElementById('musicLbl');
  const plinthEl = document.getElementById('plinthEl');
  const platterEl = document.getElementById('platterEl');

  function setMusic(on) {
    musicOn = on;
    clearTimeout(musicTimer);
    musicPill.classList.toggle('playing', on);
    musicLbl.textContent = on ? 'ON' : 'SOUND';
    plinthEl.classList.toggle('playing', on);
    platterEl.classList.toggle('spinning', on);
    if (on) { bootAudio(); stepMusic(); }
  }
  musicPill.addEventListener('click', () => setMusic(!musicOn));

  /* ------------------------------------------------------------------------
     SCENE 1: PULL THE BRASS CORD -> LIGHTS ON!
     ------------------------------------------------------------------------ */
  function pullCord() {
    playClick(760);
    if (navigator.vibrate) navigator.vibrate(15);
    cordWrap.classList.add('pulled');
    festoonEl.classList.add('lit');
    setTimeout(() => {
      cordWrap.classList.remove('pulled');
      goScene('record');
    }, 520);
  }
  cordWrap.addEventListener('click', pullCord);
  document.getElementById('lightsBtn').addEventListener('click', pullCord);

  /* ------------------------------------------------------------------------
     SCENE 2: DROP THE VINYL NEEDLE
     ------------------------------------------------------------------------ */
  const recordNextBtn = document.getElementById('recordNextBtn');
  function dropNeedle() {
    if (!musicOn) {
      playClick(520);
      setMusic(true);
      document.getElementById('recordHint').textContent = 'Now spinning: Happy Birthday (Music Box).';
      document.getElementById('dropNeedleBtn').textContent = 'Pause Vinyl';
      recordNextBtn.style.display = 'inline-flex';
    } else {
      setMusic(false);
      document.getElementById('dropNeedleBtn').textContent = 'Drop The Needle';
    }
  }
  plinthEl.addEventListener('click', dropNeedle);
  document.getElementById('dropNeedleBtn').addEventListener('click', dropNeedle);
  recordNextBtn.addEventListener('click', () => { playClick(640); goScene('projector'); });

  /* ------------------------------------------------------------------------
     SCENE 3: 35MM SLIDE PROJECTOR
     ------------------------------------------------------------------------ */
  let slideIdx = 0;
  const slideImg = document.getElementById('slideImg');
  const slideTag = document.getElementById('slideTag');
  const slideCap = document.getElementById('slideCap');
  const nextSlideBtn = document.getElementById('nextSlideBtn');

  function renderSlide() {
    const s = CFG.slides[slideIdx];
    slideImg.classList.add('swap');
    setTimeout(() => {
      slideImg.src = s.src;
      slideTag.textContent = s.tag;
      slideCap.textContent = s.caption;
      slideImg.classList.remove('swap');
      nextSlideBtn.textContent = slideIdx < CFG.slides.length - 1 ? 'Next Slide →' : 'Bring Out The Cake →';
    }, 180);
  }
  renderSlide();

  nextSlideBtn.addEventListener('click', () => {
    playClick(1080); // crisp mechanical projector click
    if (slideIdx < CFG.slides.length - 1) {
      slideIdx++;
      renderSlide();
    } else {
      goScene('cake');
    }
  });

  /* ------------------------------------------------------------------------
     SCENE 4: REAL STUDIO CAKE + PIXEL-LOCKED LIVE FLAMES + MIC BLOW
     ------------------------------------------------------------------------ */
  const cakeStage = document.getElementById('cakeStage');
  const cakeGlow = document.getElementById('cakeGlow');
  const cakeCanvas = document.getElementById('cakeCanvas');
  const fCtx = cakeCanvas.getContext('2d');
  const cakeHint = document.getElementById('cakeHint');

  const WICKS = [
    { nx: 0.3715, ny: 0.2875, lit: true, phase: 0.2, smoke: [] },
    { nx: 0.4317, ny: 0.2815, lit: true, phase: 1.5, smoke: [] },
    { nx: 0.5000, ny: 0.2775, lit: true, phase: 2.8, smoke: [] },
    { nx: 0.5648, ny: 0.2885, lit: true, phase: 4.1, smoke: [] },
    { nx: 0.6250, ny: 0.2885, lit: true, phase: 5.3, smoke: [] }
  ];
  let wind = 0, tWind = 0, fTick = 0, cakeDone = false;

  function resizeCake() {
    const r = cakeStage.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cakeCanvas.width = Math.round(r.width * dpr);
    cakeCanvas.height = Math.round(r.height * dpr);
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resetCake() {
    cakeDone = false;
    WICKS.forEach(w => { w.lit = true; w.smoke = []; });
    cakeStage.classList.remove('dim-4', 'dim-3', 'dim-2', 'dim-1', 'dim-0');
    cakeGlow.style.opacity = '0.95';
    cakeHint.textContent = 'TAP FLAMES, HOLD BLOW, OR USE MIC';
  }

  function snuff(idx) {
    const w = WICKS[idx];
    if (!w || !w.lit) return;
    w.lit = false;
    if (navigator.vibrate) navigator.vibrate(14);
    const r = cakeStage.getBoundingClientRect();
    const wx = w.nx * r.width, wy = w.ny * r.height;
    for (let i = 0; i < 16; i++) {
      w.smoke.push({ x: wx + (Math.random() - 0.5) * 3, y: wy - i * 1.3, vx: (Math.random() - 0.3) * 0.4 + wind * 0.2, vy: -Math.random() * 0.8 - 0.3, r: Math.random() * 3 + 2, alpha: 0.44 - i * 0.015, wave: Math.random() * 6 });
    }
    const lit = WICKS.filter(k => k.lit).length;
    cakeStage.classList.remove('dim-4', 'dim-3', 'dim-2', 'dim-1', 'dim-0');
    if (lit < 5) cakeStage.classList.add('dim-' + lit);
    cakeGlow.style.opacity = String((lit / 5) * 0.95);
    if (lit === 0 && !cakeDone) {
      cakeDone = true;
      cakeHint.textContent = 'WISH MADE! LIGHTS COMING UP…';
      stopMic();
      setTimeout(() => goScene('peak'), 1050);
    } else if (lit > 0) {
      cakeHint.textContent = `${lit} OF 5 CANDLES LEFT`;
    }
  }

  function loopCake() {
    fTick += 0.075;
    wind += (tWind - wind) * 0.14;
    const r = cakeStage.getBoundingClientRect();
    if (r.width > 0) {
      const cw = r.width, ch = r.height, sc = Math.max(0.6, cw / 360);
      fCtx.clearRect(0, 0, cw, ch);
      for (const w of WICKS) {
        const wx = w.nx * cw, wy = w.ny * ch;
        if (w.lit) {
          const fx = Math.sin(fTick * 1.7 + w.phase) * 1.3;
          const bend = wind * 13 * sc + fx * sc;
          const fh = 30 * sc * (1 + Math.sin(fTick * 2.4 + w.phase) * 0.07) * Math.max(0.55, 1 - wind * 0.35);
          const fw = 7.8 * sc;
          const halo = fCtx.createRadialGradient(wx + bend * 0.4, wy - fh * 0.45, 2, wx, wy - fh * 0.45, 48 * sc);
          halo.addColorStop(0, 'rgba(255,214,130,0.56)'); halo.addColorStop(1, 'rgba(255,140,40,0)');
          fCtx.fillStyle = halo; fCtx.beginPath(); fCtx.arc(wx + bend * 0.4, wy - fh * 0.45, 48 * sc, 0, Math.PI * 2); fCtx.fill();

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
    }
    requestAnimationFrame(loopCake);
  }

  cakeCanvas.addEventListener('pointerdown', e => {
    const r = cakeStage.getBoundingClientRect();
    const tx = e.clientX - r.left, ty = e.clientY - r.top;
    let best = -1, bd = 42;
    WICKS.forEach((w, i) => { if (!w.lit) return; const d = Math.hypot(tx - w.nx * r.width, ty - (w.ny * r.height - 14)); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) snuff(best);
  });

  // Hold to blow button
  const blowHoldBtn = document.getElementById('blowHoldBtn');
  let blowTimer = null;
  function startBlow(e) {
    e.preventDefault();
    tWind = 1.25;
    let i = 0;
    clearInterval(blowTimer);
    blowTimer = setInterval(() => {
      const next = WICKS.findIndex(w => w.lit);
      if (next >= 0) snuff(next);
      else stopBlow();
      i++;
    }, 180);
  }
  function stopBlow() { clearInterval(blowTimer); tWind = 0; }
  blowHoldBtn.addEventListener('pointerdown', startBlow);
  blowHoldBtn.addEventListener('pointerup', stopBlow);
  blowHoldBtn.addEventListener('pointerleave', stopBlow);
  blowHoldBtn.addEventListener('pointercancel', stopBlow);

  // Mic Blow (Chrome/Safari HTTPS)
  let micStream = null, micOn = false, micCtx = null;
  const micBlowBtn = document.getElementById('micBlowBtn');
  function stopMic() {
    micOn = false;
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
    if (micCtx) { micCtx.close().catch(() => {}); micCtx = null; }
    micBlowBtn.textContent = 'Blow With Mic';
    tWind = 0;
  }
  micBlowBtn.addEventListener('click', async () => {
    if (micOn) { stopMic(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cakeHint.textContent = 'HOLD THE BLOW BUTTON OR TAP FLAMES';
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
      micOn = true; micBlowBtn.textContent = 'Blow Now…';
      cakeHint.textContent = 'MIC LISTENING · BLOW AT YOUR PHONE!';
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
      cakeHint.textContent = 'MIC BLOCKED · HOLD BLOW BUTTON OR TAP FLAMES';
    }
  });

  /* ------------------------------------------------------------------------
     SCENE 5 & GLOBAL FX: GOLD FOIL CONFETTI + FIREWORKS CANVAS
     ------------------------------------------------------------------------ */
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');
  let confetti = [], fwPts = [];
  const FOIL = ['#ffb55e', '#fff2d8', '#e86284', '#64aeea', '#dea852'];

  function burstConfetti(n = 95) {
    for (let i = 0; i < n; i++) {
      confetti.push({
        x: fxCanvas.width * (0.2 + Math.random() * 0.6),
        y: fxCanvas.height * 0.36,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 10 - 3,
        w: Math.random() * 8 + 4, h: Math.random() * 5 + 3,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25,
        c: FOIL[i % FOIL.length], life: 1
      });
    }
  }

  function burstFirework(x, y) {
    playPop();
    const tx = x ?? fxCanvas.width * (0.18 + Math.random() * 0.64);
    const ty = y ?? fxCanvas.height * (0.18 + Math.random() * 0.38);
    const c1 = FOIL[Math.floor(Math.random() * FOIL.length)];
    for (let i = 0; i < 52; i++) {
      const a = Math.random() * Math.PI * 2, sp = Math.random() * 4.5 + 1;
      fwPts.push({ x: tx, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 2.2 + 1, c: i % 3 ? c1 : '#fff2d8', life: 1, d: Math.random() * 0.015 + 0.01 });
    }
  }

  function launchCelebrationBurst() {
    burstConfetti(100);
    for (let i = 0; i < 5; i++) setTimeout(() => burstFirework(), i * 380);
  }

  function loopFx() {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    confetti = confetti.filter(p => p.life > 0.02 && p.y < fxCanvas.height + 20);
    for (const p of confetti) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.vx *= 0.99; p.rot += p.vr; p.life -= 0.008;
      fxCtx.save(); fxCtx.translate(p.x, p.y); fxCtx.rotate(p.rot);
      fxCtx.globalAlpha = Math.max(0, p.life); fxCtx.fillStyle = p.c;
      fxCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fxCtx.restore();
    }
    fwPts = fwPts.filter(p => p.life > 0.02);
    for (const p of fwPts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.vx *= 0.985; p.life -= p.d;
      fxCtx.save(); fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.fillStyle = p.c; fxCtx.shadowColor = p.c; fxCtx.shadowBlur = 10;
      fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fxCtx.fill(); fxCtx.restore();
    }
    requestAnimationFrame(loopFx);
  }

  document.getElementById('moreFireworksBtn').addEventListener('click', () => {
    burstFirework(); burstConfetti(45);
  });
  document.getElementById('toCardsBtn').addEventListener('click', () => {
    playClick(640);
    cardIdx = 0; renderCueCard();
    goScene('cards');
  });

  /* ------------------------------------------------------------------------
     SCENE 6: CUE CARDS & SQUAD WISHES (BESTIE + ALL FRIENDS)
     ------------------------------------------------------------------------ */
  let cardIdx = 0;
  const cueCard = document.getElementById('cueCard');
  const cueFrom = document.getElementById('cueFrom');
  const cueTitle = document.getElementById('cueTitle');
  const cueBody = document.getElementById('cueBody');
  const cueCounter = document.getElementById('cueCounter');
  const nextCardBtn = document.getElementById('nextCardBtn');

  function renderCueCard() {
    const c = CFG.cards[cardIdx];
    cueFrom.textContent = c.from;
    cueTitle.textContent = c.title;
    cueBody.textContent = c.body;
    cueCounter.textContent = `CARD 0${cardIdx + 1} / 0${CFG.cards.length}`;
    nextCardBtn.textContent = cardIdx < CFG.cards.length - 1 ? 'Next Note →' : 'Final Curtain →';
  }
  renderCueCard();

  nextCardBtn.addEventListener('click', () => {
    playClick(820);
    if (cardIdx < CFG.cards.length - 1) {
      cueCard.classList.add('flip-out');
      setTimeout(() => {
        cardIdx++;
        renderCueCard();
        cueCard.classList.remove('flip-out');
      }, 220);
    } else {
      goScene('curtain');
      burstFirework();
    }
  });

  /* ------------------------------------------------------------------------
     SCENE 7: CLOSING CURTAIN + OPTIONAL BONUS MINI-GAME MODAL
     ------------------------------------------------------------------------ */
  document.getElementById('replayBtn').addEventListener('click', () => {
    playClick(620);
    slideIdx = 0; renderSlide();
    cardIdx = 0; renderCueCard();
    resetCake();
    goScene('dark');
  });

  document.getElementById('curtainFwBtn').addEventListener('click', launchCelebrationBurst);

  // Optional Bonus Catch Mini-Game (tucked cleanly in modal!)
  const gameModal = document.getElementById('gameModal');
  const gameCanvas = document.getElementById('gameCanvas');
  const gCtx = gameCanvas.getContext('2d');
  const gameCover = document.getElementById('gameCover');
  let gPlay = false, gScore = 0, gTime = 20, gLast = 0, gSpawn = 0;
  const gTray = { x: 200, tx: 200, w: 80 };
  let gDrops = [];

  function resizeGame() {
    const r = gameCanvas.parentElement.getBoundingClientRect();
    if (!r.width) return;
    gameCanvas.width = r.width; gameCanvas.height = r.height;
    gTray.x = r.width * 0.5; gTray.tx = r.width * 0.5;
  }

  document.getElementById('openGameBtn').addEventListener('click', () => {
    gameModal.classList.add('open');
    setTimeout(resizeGame, 40);
  });
  document.getElementById('closeGameBtn').addEventListener('click', () => {
    gPlay = false;
    gameModal.classList.remove('open');
  });
  document.getElementById('startMiniBtn').addEventListener('click', () => {
    gScore = 0; gTime = 20; gDrops = []; gSpawn = 0; gPlay = true; gLast = performance.now();
    gameCover.classList.add('hidden');
    document.getElementById('miniHud').textContent = 'SCORE 0 · 20s';
  });

  function loopMini(ts) {
    if (gameModal.classList.contains('open')) {
      const w = gameCanvas.width, h = gameCanvas.height;
      gCtx.clearRect(0, 0, w, h);
      if (gPlay) {
        const dt = Math.min(0.05, (ts - gLast) / 1000 || 0.016);
        gLast = ts; gTime -= dt;
        if (gTime <= 0) {
          gPlay = false;
          gameCover.classList.remove('hidden');
          document.getElementById('miniResult').textContent =
            gScore >= 80 ? `Score ${gScore}! Squad Birthday Treat Unlocked!` : `Score ${gScore}! Try again for 80+!`;
          if (gScore >= 80) { burstConfetti(70); playChord(); }
        } else {
          gTray.tx = Math.max(44, Math.min(w - 44, gTray.tx));
          gTray.x += (gTray.tx - gTray.x) * 0.25;
          gSpawn -= dt;
          if (gSpawn <= 0) {
            const gift = Math.random() > 0.55;
            gDrops.push({ x: 24 + Math.random() * (w - 48), y: -16, vy: 2.5 + Math.random() * 1.4, gift });
            gSpawn = 0.45;
          }
          const by = h - 30;
          for (let i = gDrops.length - 1; i >= 0; i--) {
            const d = gDrops[i]; d.y += d.vy * dt * 60;
            if (d.y + 12 >= by - 8 && d.y - 12 <= by + 10 && Math.abs(d.x - gTray.x) < 48) {
              gScore += d.gift ? 20 : 10;
              playNote(d.gift ? 659 : 523, 0.16, 0.05);
              gDrops.splice(i, 1); continue;
            }
            if (d.y > h + 20) gDrops.splice(i, 1);
          }
          document.getElementById('miniHud').textContent = `SCORE ${gScore} · ${Math.ceil(gTime)}s`;
        }
      }
      for (const d of gDrops) {
        gCtx.fillStyle = d.gift ? '#e86284' : '#ffb55e';
        gCtx.beginPath(); gCtx.arc(d.x, d.y, d.gift ? 11 : 8, 0, Math.PI * 2); gCtx.fill();
      }
      gCtx.fillStyle = '#fff2d8';
      gCtx.beginPath(); gCtx.roundRect(gTray.x - 40, h - 36, 80, 12, 99); gCtx.fill();
    }
    requestAnimationFrame(loopMini);
  }
  gameCanvas.addEventListener('pointerdown', e => { if (!gPlay) return; gameCanvas.setPointerCapture(e.pointerId); gTray.tx = e.clientX - gameCanvas.getBoundingClientRect().left; });
  gameCanvas.addEventListener('pointermove', e => { if (!gPlay) return; gTray.tx = e.clientX - gameCanvas.getBoundingClientRect().left; });

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  function onResize() {
    fxCanvas.width = window.innerWidth; fxCanvas.height = window.innerHeight;
    resizeCake(); resizeGame();
  }
  window.addEventListener('resize', onResize);
  onResize();
  goScene('dark');
  loopCake();
  loopFx();
  requestAnimationFrame(loopMini);
})();
