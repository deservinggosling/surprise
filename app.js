/* ==========================================================================
   HAPPY BIRTHDAY — DECEMBER 29 STUDIO EDITION ENGINE
   Continuous Scroll-Morphing Atmosphere · Physics Flames · 3D Sky · Mini-Game
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. CINEMATIC OPENING CURTAIN
     ------------------------------------------------------------------------ */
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
      if (p < 100) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          preloader.classList.add('done');
          document.body.classList.remove('locked-scroll');
          document.body.classList.add('ready');
          setTimeout(() => preloader.classList.add('gone'), 1100);
        }, 160);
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

  /* ------------------------------------------------------------------------
     2. CONTINUOUS SCROLL-DRIVEN LIVING BACKGROUND MORPH ENGINE
     Smoothly interpolates 7 distinct atmospheric birthday moods per pixel!
     ------------------------------------------------------------------------ */
  const MOODS = [
    {
      label: '01 · MIDNIGHT EVE',
      top: [7, 6, 11],
      bot: [14, 11, 18],
      orbA: [226, 190, 125],
      orbB: [158, 108, 128],
      accent: [226, 190, 125]
    },
    {
      label: '02 · CANDLELIGHT',
      top: [22, 12, 8],
      bot: [12, 7, 6],
      orbA: [248, 178, 86],
      orbB: [184, 92, 54],
      accent: [246, 192, 112]
    },
    {
      label: '03 · BLUE HOUR',
      top: [13, 15, 32],
      bot: [24, 15, 28],
      orbA: [226, 146, 142],
      orbB: [96, 124, 196],
      accent: [232, 166, 156]
    },
    {
      label: '04 · WISH SKY',
      top: [5, 10, 26],
      bot: [10, 18, 42],
      orbA: [242, 194, 112],
      orbB: [76, 118, 214],
      accent: [244, 206, 134]
    },
    {
      label: '05 · BDAY ARCADE',
      top: [22, 10, 34],
      bot: [12, 7, 22],
      orbA: [242, 136, 174],
      orbB: [156, 106, 232],
      accent: [247, 162, 188]
    },
    {
      label: '06 · VINYL LOUNGE',
      top: [7, 22, 20],
      bot: [6, 13, 15],
      orbA: [222, 186, 116],
      orbB: [56, 154, 136],
      accent: [122, 214, 190]
    },
    {
      label: '07 · GOLDEN FINALE',
      top: [26, 11, 18],
      bot: [16, 10, 14],
      orbA: [248, 208, 138],
      orbB: [212, 116, 136],
      accent: [248, 212, 146]
    }
  ];

  const moodSections = Array.from(document.querySelectorAll('[data-mood]'));
  const moodLabelEl = document.getElementById('moodLabel');
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  const morphCanvas = document.getElementById('morphBgCanvas');
  const mCtx = morphCanvas.getContext('2d');
  const emberCanvas = document.getElementById('emberCanvas');
  const eCtx = emberCanvas.getContext('2d');

  let pointerX = 0.5, pointerY = 0.5;
  let scrollVel = 0, lastScrollY = window.scrollY;
  let morphTime = 0;
  let activeMoodIdx = 0;
  let bgMotes = [];
  let embers = [];

  // Current smoothed RGB state
  const curColor = {
    top: [...MOODS[0].top],
    bot: [...MOODS[0].bot],
    orbA: [...MOODS[0].orbA],
    orbB: [...MOODS[0].orbB],
    accent: [...MOODS[0].accent]
  };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpRGB(c1, c2, t) {
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  }
  function rgbStr(c, a = 1) {
    return a >= 1
      ? `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`
      : `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  }

  function initBgMotes() {
    bgMotes = [];
    for (let i = 0; i < 58; i++) {
      bgMotes.push({
        x: Math.random() * morphCanvas.width,
        y: Math.random() * morphCanvas.height,
        r: Math.random() * 2.5 + 0.6,
        vx: (Math.random() - 0.5) * 0.25,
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
        const span = Math.max(1, centers[i + 1] - centers[i]);
        const rawT = (probeY - centers[i]) / span;
        // Smoothstep easing for ultra-silky palette transitions
        const smoothT = rawT * rawT * (3 - 2 * rawT);
        return { i0: i, i1: i + 1, t: smoothT };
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

  function renderMorphBackground() {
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

    // Extra damping for liquid smooth color morphing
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
      if (moodLabelEl) moodLabelEl.textContent = MOODS[nearest].label;
      railDots.forEach((d, idx) => d.classList.toggle('active', idx === nearest));
    }
    document.documentElement.style.setProperty('--mood-accent', rgbStr(curColor.accent));

    const w = morphCanvas.width, h = morphCanvas.height;
    const bgGrad = mCtx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, rgbStr(curColor.top));
    bgGrad.addColorStop(1, rgbStr(curColor.bot));
    mCtx.fillStyle = bgGrad;
    mCtx.fillRect(0, 0, w, h);

    // Drifting living aurora light orb A
    const ax = w * (0.22 + 0.18 * Math.sin(morphTime * 0.9)) + (pointerX - 0.5) * 40;
    const ay = h * (0.24 + 0.14 * Math.cos(morphTime * 0.7)) + (pointerY - 0.5) * 30;
    const radA = Math.max(w, h) * 0.62;
    const gA = mCtx.createRadialGradient(ax, ay, 0, ax, ay, radA);
    gA.addColorStop(0, rgbStr(curColor.orbA, 0.22));
    gA.addColorStop(0.5, rgbStr(curColor.orbA, 0.06));
    gA.addColorStop(1, 'rgba(0,0,0,0)');
    mCtx.fillStyle = gA;
    mCtx.fillRect(0, 0, w, h);

    // Drifting living aurora light orb B
    const bx = w * (0.78 + 0.16 * Math.cos(morphTime * 0.8)) - (pointerX - 0.5) * 35;
    const by = h * (0.74 + 0.14 * Math.sin(morphTime * 0.65)) - (pointerY - 0.5) * 28;
    const radB = Math.max(w, h) * 0.58;
    const gB = mCtx.createRadialGradient(bx, by, 0, bx, by, radB);
    gB.addColorStop(0, rgbStr(curColor.orbB, 0.2));
    gB.addColorStop(0.5, rgbStr(curColor.orbB, 0.05));
    gB.addColorStop(1, 'rgba(0,0,0,0)');
    mCtx.fillStyle = gB;
    mCtx.fillRect(0, 0, w, h);

    // Living birthday dust & diamond sparklers
    const ox = (pointerX - 0.5) * 16;
    const oy = (pointerY - 0.5) * 12;
    for (const m of bgMotes) {
      m.x += m.vx;
      m.y += m.vy - scrollVel * 0.06 * m.depth;
      m.phase += 0.025;
      if (m.y < -14) { m.y = h + 14; m.x = Math.random() * w; }
      if (m.y > h + 14) { m.y = -14; m.x = Math.random() * w; }
      if (m.x < -14) m.x = w + 14;
      if (m.x > w + 14) m.x = -14;

      const alpha = (0.2 + 0.45 * (0.5 + 0.5 * Math.sin(m.phase))) * (m.spark ? 1.1 : 0.75);
      const px = m.x + ox * m.depth;
      const py = m.y + oy * m.depth;
      mCtx.fillStyle = rgbStr(curColor.accent, Math.min(0.8, alpha));
      if (m.spark) {
        // Tiny 4-point diamond star glint
        const s = m.r * 1.9;
        mCtx.beginPath();
        mCtx.moveTo(px, py - s);
        mCtx.lineTo(px + s * 0.35, py - s * 0.35);
        mCtx.lineTo(px + s, py);
        mCtx.lineTo(px + s * 0.35, py + s * 0.35);
        mCtx.lineTo(px, py + s);
        mCtx.lineTo(px - s * 0.35, py + s * 0.35);
        mCtx.lineTo(px - s, py);
        mCtx.lineTo(px - s * 0.35, py - s * 0.35);
        mCtx.closePath();
        mCtx.fill();
      } else {
        mCtx.beginPath();
        mCtx.arc(px, py, m.r, 0, Math.PI * 2);
        mCtx.fill();
      }
    }

    // Global celebratory embers
    eCtx.clearRect(0, 0, emberCanvas.width, emberCanvas.height);
    embers = embers.filter(p => p.life > 0.02);
    for (const p of embers) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.055;
      p.vx *= 0.99;
      p.life -= p.decay;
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

    requestAnimationFrame(renderMorphBackground);
  }

  window.addEventListener('pointermove', e => {
    pointerX = e.clientX / Math.max(1, window.innerWidth);
    pointerY = e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  /* ------------------------------------------------------------------------
     3. SCROLL RAIL, REVEALS, INNER IMAGE PARALLAX & BIRTHDAY SEAL BURST
     ------------------------------------------------------------------------ */
  const scrollRail = document.getElementById('scrollRail');
  const parallaxImgs = Array.from(document.querySelectorAll('.photo-parallax-img'));

  function onScroll() {
    const curY = window.scrollY;
    scrollVel = Math.max(-45, Math.min(45, curY - lastScrollY));
    lastScrollY = curY;

    const h = document.documentElement;
    const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
    scrollRail.style.width = pct.toFixed(2) + '%';

    const vh = window.innerHeight;
    for (const img of parallaxImgs) {
      const rect = img.parentElement.getBoundingClientRect();
      if (rect.bottom > -60 && rect.top < vh + 60) {
        const prog = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        img.style.transform = `translate3d(0, ${(prog * -22).toFixed(1)}px, 0) scale(1.06)`;
      }
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

  railDots.forEach(dot => {
    dot.addEventListener('click', () => {
      const target = document.querySelector(dot.getAttribute('data-jump'));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  const sealStamp = document.getElementById('bdaySealStamp');
  if (sealStamp) {
    sealStamp.addEventListener('click', e => {
      burstEmbers(70, e.clientX, e.clientY);
      playChimePing();
    });
  }

  /* ------------------------------------------------------------------------
     4. LIVE COUNTDOWN (DEC 29, 2026 00:00 BD TIME) + LOCK CURTAIN
     ------------------------------------------------------------------------ */
  const targetMs = new Date('2026-12-29T00:00:00+06:00').getTime();
  const lockClockEl = document.getElementById('lockClock');
  const cdEls = Array.from(document.querySelectorAll('[data-cd]'));

  function updateClock() {
    const diff = Math.max(0, targetMs - Date.now());
    const d = String(Math.floor(diff / 86400000)).padStart(2, '0');
    const h = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
    const m = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
    const s = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
    const vals = { d, h, m, s };
    cdEls.forEach(el => { el.textContent = vals[el.getAttribute('data-cd')]; });
    if (lockClockEl) lockClockEl.textContent = `${d}:${h}:${m}:${s}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  const lockCurtain = document.getElementById('lockCurtain');
  document.getElementById('lockOpenBtn').addEventListener('click', () => lockCurtain.classList.add('active'));
  document.getElementById('unlockCurtainBtn').addEventListener('click', () => {
    lockCurtain.classList.remove('active');
    burstEmbers(65);
  });

  /* ------------------------------------------------------------------------
     5. REAL PHOTOGRAPHED BIRTHDAY CAKE + PIXEL-LOCKED LIVE PHYSICS FLAMES
     ------------------------------------------------------------------------ */
  const cakeFrame = document.getElementById('cakeStageFrame');
  const cakeWarmOverlay = document.getElementById('cakeWarmOverlay');
  const flameCanvas = document.getElementById('cakeFlameCanvas');
  const fCtx = flameCanvas.getContext('2d');
  const cakeStatusEl = document.getElementById('cakeStatusLine');
  const cakeWishCard = document.getElementById('cakeWishCard');

  const WICKS = [
    { nx: 0.3715, ny: 0.2875, lit: true, phase: 0.2, smoke: [] },
    { nx: 0.4317, ny: 0.2815, lit: true, phase: 1.5, smoke: [] },
    { nx: 0.5000, ny: 0.2775, lit: true, phase: 2.8, smoke: [] },
    { nx: 0.5648, ny: 0.2885, lit: true, phase: 4.1, smoke: [] },
    { nx: 0.6250, ny: 0.2885, lit: true, phase: 5.3, smoke: [] }
  ];

  let windForce = 0, targetWind = 0, flameTick = 0;
  let heatSparks = [];

  function resizeFlameCanvas() {
    const rect = cakeFrame.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    flameCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    flameCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function extinguishWick(idx) {
    const w = WICKS[idx];
    if (!w || !w.lit) return;
    w.lit = false;
    const rect = cakeFrame.getBoundingClientRect();
    const wx = w.nx * rect.width;
    const wy = w.ny * rect.height;
    for (let i = 0; i < 20; i++) {
      w.smoke.push({
        x: wx + (Math.random() - 0.5) * 3,
        y: wy - i * 1.4,
        vx: (Math.random() - 0.3) * 0.45 + windForce * 0.25,
        vy: -Math.random() * 0.85 - 0.35,
        r: Math.random() * 3.6 + 2.2,
        alpha: 0.44 - i * 0.014,
        wave: Math.random() * Math.PI * 2
      });
    }
    syncCakeLighting();
  }

  function syncCakeLighting() {
    const litCount = WICKS.filter(w => w.lit).length;
    cakeFrame.classList.remove('dim-4', 'dim-3', 'dim-2', 'dim-1', 'dim-0');
    if (litCount < 5) cakeFrame.classList.add('dim-' + litCount);
    cakeWarmOverlay.style.opacity = String((litCount / 5) * 0.95);

    if (litCount === 0) {
      cakeStatusEl.textContent = '00 / 05 FLAMES · BIRTHDAY WISH SEALED';
      if (!cakeWishCard.classList.contains('show')) {
        cakeWishCard.classList.add('show');
        burstEmbers(120);
        playCelebrationChord();
      }
    } else {
      cakeStatusEl.textContent = `0${litCount} / 05 FLAMES LIT · TAP FLAMES, HOLD CIRCLE, OR USE MIC`;
      cakeWishCard.classList.remove('show');
    }
  }

  function renderCakeFlames() {
    flameTick += 0.075;
    windForce += (targetWind - windForce) * 0.14;
    const rect = cakeFrame.getBoundingClientRect();
    const cw = rect.width, ch = rect.height;
    fCtx.clearRect(0, 0, cw, ch);

    const scale = Math.max(0.65, cw / 380);

    for (const w of WICKS) {
      const wx = w.nx * cw;
      const wy = w.ny * ch;

      if (w.lit) {
        const flickX = Math.sin(flameTick * 1.7 + w.phase) * 1.4 + Math.cos(flameTick * 3.1 + w.phase) * 0.7;
        const flickH = 1 + Math.sin(flameTick * 2.4 + w.phase) * 0.07;
        const bend = windForce * 14 * scale + flickX * scale;
        const fh = 32 * scale * flickH * Math.max(0.55, 1 - windForce * 0.35);
        const fw = 8.2 * scale;

        // Subtle rising warm micro-ember spark occasionally
        if (Math.random() < 0.025) {
          heatSparks.push({
            x: wx + bend * 0.5,
            y: wy - fh,
            vx: (Math.random() - 0.5) * 0.4 + windForce * 0.5,
            vy: -Math.random() * 0.9 - 0.4,
            alpha: 0.75
          });
        }

        const haloR = 56 * scale * (0.94 + 0.06 * Math.sin(flameTick * 2 + w.phase));
        const halo = fCtx.createRadialGradient(wx + bend * 0.4, wy - fh * 0.45, 2, wx, wy - fh * 0.45, haloR);
        halo.addColorStop(0, 'rgba(255, 214, 130, 0.58)');
        halo.addColorStop(0.45, 'rgba(255, 165, 66, 0.19)');
        halo.addColorStop(1, 'rgba(255, 140, 40, 0)');
        fCtx.fillStyle = halo;
        fCtx.beginPath();
        fCtx.arc(wx + bend * 0.4, wy - fh * 0.45, haloR, 0, Math.PI * 2);
        fCtx.fill();

        fCtx.save();
        fCtx.beginPath();
        fCtx.moveTo(wx, wy + 2 * scale);
        fCtx.bezierCurveTo(wx - fw, wy - fh * 0.25, wx - fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + bend, wy - fh);
        fCtx.bezierCurveTo(wx + fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + fw, wy - fh * 0.25, wx, wy + 2 * scale);
        const grad = fCtx.createLinearGradient(wx, wy, wx + bend, wy - fh);
        grad.addColorStop(0, 'rgba(110, 165, 255, 0.85)');
        grad.addColorStop(0.18, 'rgba(255, 152, 42, 0.95)');
        grad.addColorStop(0.62, 'rgba(255, 224, 132, 0.96)');
        grad.addColorStop(1, 'rgba(255, 252, 232, 0.84)');
        fCtx.fillStyle = grad;
        fCtx.fill();

        fCtx.beginPath();
        fCtx.moveTo(wx, wy);
        fCtx.bezierCurveTo(wx - fw * 0.42, wy - fh * 0.22, wx - fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + bend * 0.55, wy - fh * 0.68);
        fCtx.bezierCurveTo(wx + fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + fw * 0.42, wy - fh * 0.22, wx, wy);
        fCtx.fillStyle = 'rgba(255, 254, 244, 0.95)';
        fCtx.fill();
        fCtx.restore();
      }

      if (w.smoke.length > 0) {
        w.smoke = w.smoke.filter(s => s.alpha > 0.01);
        for (const s of w.smoke) {
          s.wave += 0.08;
          s.x += s.vx + Math.sin(s.wave) * 0.42;
          s.y += s.vy;
          s.r += 0.14;
          s.alpha *= 0.976;
          fCtx.fillStyle = `rgba(224, 220, 226, ${s.alpha.toFixed(3)})`;
          fCtx.beginPath();
          fCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          fCtx.fill();
        }
      }
    }

    heatSparks = heatSparks.filter(sp => sp.alpha > 0.03);
    for (const sp of heatSparks) {
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha *= 0.955;
      fCtx.fillStyle = `rgba(255, 226, 160, ${sp.alpha.toFixed(2)})`;
      fCtx.beginPath();
      fCtx.arc(sp.x, sp.y, 1.2 * scale, 0, Math.PI * 2);
      fCtx.fill();
    }

    requestAnimationFrame(renderCakeFlames);
  }

  flameCanvas.addEventListener('pointerdown', e => {
    const rect = cakeFrame.getBoundingClientRect();
    const tx = e.clientX - rect.left, ty = e.clientY - rect.top;
    let closest = -1, bestD = 44;
    WICKS.forEach((w, i) => {
      if (!w.lit) return;
      const d = Math.hypot(tx - w.nx * rect.width, ty - (w.ny * rect.height - 14));
      if (d < bestD) { bestD = d; closest = i; }
    });
    if (closest >= 0) extinguishWick(closest);
  });

  const holdBtn = document.getElementById('holdBlowBtn');
  const holdRingCircle = document.getElementById('holdRingCircle');
  const RING_LEN = 390;
  let holdAnim = null, holdT0 = 0;

  function stepBlowHold(ts) {
    const prog = Math.min(1, (ts - holdT0) / 1050);
    holdRingCircle.style.strokeDashoffset = String(RING_LEN * (1 - prog));
    targetWind = 0.45 + prog * 0.95;
    WICKS.forEach((w, idx) => {
      if (w.lit && prog >= (idx + 0.7) / 5.1) extinguishWick(idx);
    });
    if (prog < 1) holdAnim = requestAnimationFrame(stepBlowHold);
    else stopBlowHold();
  }

  function startBlowHold(e) {
    e.preventDefault();
    if (WICKS.every(w => !w.lit)) return;
    holdBtn.classList.add('holding');
    holdT0 = performance.now();
    cancelAnimationFrame(holdAnim);
    holdAnim = requestAnimationFrame(stepBlowHold);
  }
  function stopBlowHold() {
    cancelAnimationFrame(holdAnim);
    holdBtn.classList.remove('holding');
    targetWind = 0;
    setTimeout(() => { holdRingCircle.style.strokeDashoffset = String(RING_LEN); }, 200);
  }
  holdBtn.addEventListener('pointerdown', startBlowHold);
  holdBtn.addEventListener('pointerup', stopBlowHold);
  holdBtn.addEventListener('pointerleave', stopBlowHold);
  holdBtn.addEventListener('pointercancel', stopBlowHold);

  document.getElementById('relightBtn').addEventListener('click', () => {
    WICKS.forEach(w => { w.lit = true; w.smoke = []; });
    syncCakeLighting();
  });

  // Optional Mic Breath Blow (RMS + frequency wind detector for mobile & desktop)
  let micStream = null, micListening = false, micAudioCtx = null;
  const micBtn = document.getElementById('micBlowBtn');
  function stopMic() {
    micListening = false;
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
    if (micAudioCtx) { micAudioCtx.close().catch(() => {}); micAudioCtx = null; }
    micBtn.textContent = 'Use Mic To Blow';
    targetWind = 0;
  }

  micBtn.addEventListener('click', async () => {
    if (micListening) {
      stopMic();
      cakeStatusEl.textContent = `0${WICKS.filter(w => w.lit).length} / 05 FLAMES LIT · TAP FLAMES, HOLD CIRCLE, OR USE MIC`;
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cakeStatusEl.textContent = 'OPEN IN CHROME/SAFARI HTTPS FOR MIC · OR HOLD CIRCLE TO BLOW';
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      const AC = window.AudioContext || window.webkitAudioContext;
      micAudioCtx = new AC();
      if (micAudioCtx.state === 'suspended') await micAudioCtx.resume();
      const src = micAudioCtx.createMediaStreamSource(micStream);
      const analyser = micAudioCtx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const timeData = new Uint8Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      micListening = true;
      micBtn.textContent = 'Listening… Blow Now';
      cakeStatusEl.textContent = 'MIC ACTIVE · BLOW DIRECTLY AT YOUR PHONE MIC';

      let blowEnergy = 0;
      const monitor = () => {
        if (!micListening) return;
        analyser.getByteTimeDomainData(timeData);
        analyser.getByteFrequencyData(freqData);
        // Compute time-domain RMS (super sensitive to wind/breath puffs on phone mics)
        let sqSum = 0;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          sqSum += v * v;
        }
        const rms = Math.sqrt(sqSum / timeData.length);
        let lowSum = 0;
        for (let i = 0; i < 24; i++) lowSum += freqData[i];
        const lowAvg = lowSum / 24;

        if (rms > 0.09 || lowAvg > 55) {
          const strength = Math.max((rms - 0.07) * 8, (lowAvg - 45) / 55);
          targetWind = Math.min(1.5, Math.max(0.4, strength));
          blowEnergy += 0.09 + Math.min(0.14, rms * 0.6);
          const nextLit = WICKS.findIndex(w => w.lit);
          if (nextLit >= 0 && blowEnergy > 0.55) {
            extinguishWick(nextLit);
            blowEnergy = 0.12;
          }
        } else {
          targetWind = 0;
          blowEnergy = Math.max(0, blowEnergy - 0.03);
        }
        if (WICKS.every(w => !w.lit)) {
          stopMic();
          return;
        }
        requestAnimationFrame(monitor);
      };
      monitor();
    } catch (err) {
      const msg = (err && err.name === 'NotAllowedError')
        ? 'MIC PERMISSION BLOCKED · ALLOW IN BROWSER OR HOLD CIRCLE TO BLOW'
        : 'MIC UNAVAILABLE HERE · HOLD THE CIRCLE OR TAP FLAMES';
      cakeStatusEl.textContent = msg;
    }
  });

  /* ------------------------------------------------------------------------
     6. 3D SPECULAR TILT EXHIBITION CARDS + LIGHTBOX
     ------------------------------------------------------------------------ */
  const photoStories = [
    {
      img: 'assets/mem-01-chai.jpg',
      meta: 'FRAME 01 / 04 · KODAK PORTRA · BLUE HOUR',
      title: 'Two Cups of Cha & Three Hours',
      body: 'Bishal kono plan lage na — ek cup gorom cha ar ekta quiet evening table, shekhanei amader shobcheye bhalo kotha-gulo hoy. (Final deploy-e tomar real favorite photo & caption ekhane boshiye dibo.)'
    },
    {
      img: 'assets/mem-02-twilight.jpg',
      meta: 'FRAME 02 / 04 · ANAMORPHIC 35MM · TWILIGHT',
      title: 'Rooftop Evenings & City Lights',
      body: 'Shobcheye memorable din-gulo konodin calendar-e lekha thake na — hothat 5 minute-e banano plan, thanda hawa, ar shondhar aloy endless adda.'
    },
    {
      img: 'assets/mem-03-analog.jpg',
      meta: 'FRAME 03 / 04 · ANALOG ARCHIVE · GOLDEN HOUR',
      title: 'Inside Jokes & Analog Moments',
      body: 'Kichu laughter ache jegulo onno keu shunle kichui bujhbe na, kintu amra ek second-ei hashte hashte shesh. Happy Birthday to my favorite storyteller.'
    },
    {
      img: 'assets/mem-04-lanterns.jpg',
      meta: 'FRAME 04 / 04 · BIRTHDAY NIGHT · 2027',
      title: 'Every Chapter Still Unwritten',
      body: 'Notun bochor-ta jeno shudhu peace, growth, ar tomar silent dream-gulo reality howar golpo hoy. Always cheering loudest from your corner.'
    }
  ];

  const lightbox = document.getElementById('storyLightbox');
  document.querySelectorAll('.photo-card').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 7).toFixed(2)}deg) translateY(-4px)`;
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    card.addEventListener('click', () => {
      const s = photoStories[Number(card.getAttribute('data-story'))];
      document.getElementById('lbImg').src = s.img;
      document.getElementById('lbMeta').textContent = s.meta;
      document.getElementById('lbTitle').textContent = s.title;
      document.getElementById('lbBody').textContent = s.body;
      lightbox.classList.add('open');
    });
  });
  document.getElementById('lbClose').addEventListener('click', () => lightbox.classList.remove('open'));
  lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.classList.remove('open'); });

  /* ------------------------------------------------------------------------
     7. INTERACTIVE 3D BIRTHDAY WISH LANTERN SKY
     ------------------------------------------------------------------------ */
  const skyCanvas = document.getElementById('lantern3DCanvas');
  const sCtx = skyCanvas.getContext('2d');
  let lanterns = [], stars = [];
  let camX = 0, camY = 0, targetCamX = 0, targetCamY = 0;
  let skyDrag = false, dragStartX = 0, dragStartY = 0;

  function init3DSky() {
    const r = skyCanvas.parentElement.getBoundingClientRect();
    skyCanvas.width = Math.max(1, r.width);
    skyCanvas.height = Math.max(1, r.height);
    stars = [];
    for (let i = 0; i < 85; i++) {
      stars.push({
        x: Math.random() * skyCanvas.width,
        y: Math.random() * skyCanvas.height * 0.72,
        r: Math.random() * 1.4 + 0.4,
        phase: Math.random() * Math.PI * 2
      });
    }
    if (lanterns.length === 0) {
      for (let i = 0; i < 34; i++) {
        lanterns.push({
          x: (Math.random() - 0.5) * 900,
          y: (Math.random() - 0.5) * 520,
          z: Math.random() * 680 + 120,
          vy: -(Math.random() * 0.42 + 0.18),
          sway: Math.random() * Math.PI * 2,
          swaySpd: Math.random() * 0.015 + 0.008,
          size: Math.random() * 12 + 16,
          wish: null
        });
      }
    }
  }

  function releaseWishLantern(text) {
    lanterns.push({
      x: -camX * 0.4 + (Math.random() - 0.5) * 60,
      y: 230, z: 150, vy: -0.78, sway: 0, swaySpd: 0.02,
      size: 32, wish: text, hero: true
    });
    burstEmbers(45);
    playChimePing();
  }

  function render3DSky() {
    const w = skyCanvas.width, h = skyCanvas.height;
    sCtx.clearRect(0, 0, w, h);
    camX += (targetCamX - camX) * 0.07;
    camY += (targetCamY - camY) * 0.07;

    for (const st of stars) {
      st.phase += 0.025;
      const a = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(st.phase));
      sCtx.fillStyle = `rgba(250, 232, 198, ${a.toFixed(2)})`;
      sCtx.beginPath();
      sCtx.arc((st.x + camX * 0.08 + w) % w, st.y + camY * 0.05, st.r, 0, Math.PI * 2);
      sCtx.fill();
    }

    for (const l of lanterns) {
      l.sway += l.swaySpd;
      l.y += l.vy;
      l.x += Math.sin(l.sway) * 0.28;
      if (l.hero) l.z += 0.22;
      if (l.y < -360) {
        if (l.hero) { l.y = 260; l.z = 240; }
        else { l.y = 320; l.x = (Math.random() - 0.5) * 900; }
      }
    }

    const sorted = lanterns.slice().sort((a, b) => b.z - a.z);
    const fov = 420, cx = w * 0.5, cy = h * 0.46;

    for (const l of sorted) {
      const scale = fov / (fov + l.z);
      const sx = cx + (l.x + camX) * scale;
      const sy = cy + (l.y + camY) * scale;
      const lw = l.size * scale, lh = lw * 1.32;
      if (sx < -80 || sx > w + 80 || sy < -80 || sy > h + 80) continue;

      const flicker = 0.88 + 0.12 * Math.sin(l.sway * 4.5);
      const depthAlpha = Math.min(1, Math.max(0.28, scale * 1.35));

      const glow = sCtx.createRadialGradient(sx, sy, lw * 0.1, sx, sy, lw * 2.6);
      glow.addColorStop(0, `rgba(255, 206, 120, ${(0.52 * depthAlpha * flicker).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(235, 146, 56, ${(0.16 * depthAlpha).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(235, 146, 56, 0)');
      sCtx.fillStyle = glow;
      sCtx.beginPath();
      sCtx.arc(sx, sy, lw * 2.6, 0, Math.PI * 2);
      sCtx.fill();

      sCtx.save();
      sCtx.globalAlpha = depthAlpha;
      const lg = sCtx.createLinearGradient(sx, sy - lh * 0.5, sx, sy + lh * 0.5);
      lg.addColorStop(0, '#c67332');
      lg.addColorStop(0.55, '#f2b866');
      lg.addColorStop(1, '#fff5d6');
      sCtx.fillStyle = lg;
      sCtx.beginPath();
      sCtx.moveTo(sx - lw * 0.48, sy - lh * 0.35);
      sCtx.quadraticCurveTo(sx, sy - lh * 0.62, sx + lw * 0.48, sy - lh * 0.35);
      sCtx.lineTo(sx + lw * 0.32, sy + lh * 0.46);
      sCtx.quadraticCurveTo(sx, sy + lh * 0.54, sx - lw * 0.32, sy + lh * 0.46);
      sCtx.closePath();
      sCtx.fill();

      sCtx.fillStyle = '#ffffff';
      sCtx.beginPath();
      sCtx.arc(sx, sy + lh * 0.34, lw * 0.14 * flicker, 0, Math.PI * 2);
      sCtx.fill();

      if (l.wish && scale > 0.35) {
        sCtx.font = `italic ${Math.max(10, Math.round(13 * scale))}px "Cormorant Garamond", Georgia, serif`;
        sCtx.fillStyle = `rgba(250, 226, 182, ${(depthAlpha * 0.94).toFixed(2)})`;
        sCtx.textAlign = 'center';
        sCtx.fillText(`“${l.wish}”`, sx, sy + lh * 0.5 + 16 * scale);
      }
      sCtx.restore();
    }
    requestAnimationFrame(render3DSky);
  }

  skyCanvas.addEventListener('pointerdown', e => {
    skyDrag = true; dragStartX = e.clientX; dragStartY = e.clientY;
  });
  window.addEventListener('pointermove', e => {
    if (!skyDrag) return;
    targetCamX = Math.max(-240, Math.min(240, targetCamX + (e.clientX - dragStartX) * 0.85));
    targetCamY = Math.max(-90, Math.min(90, targetCamY + (e.clientY - dragStartY) * 0.45));
    dragStartX = e.clientX; dragStartY = e.clientY;
  }, { passive: true });
  window.addEventListener('pointerup', () => { skyDrag = false; });

  const wishInput = document.getElementById('wishInput');
  const skyToast = document.getElementById('skyToast');
  document.querySelectorAll('.preset-pill').forEach(btn => {
    btn.addEventListener('click', () => { wishInput.value = btn.getAttribute('data-wish'); wishInput.focus(); });
  });
  document.getElementById('releaseLanternBtn').addEventListener('click', () => {
    const val = (wishInput.value || '').trim() || 'Peace, growth & endless laughs in 2027';
    releaseWishLantern(val.slice(0, 44));
    skyToast.textContent = `LANTERN RELEASED · “${val.slice(0, 44)}” — DRAG SKY TO ORBIT`;
    wishInput.value = '';
  });

  /* ------------------------------------------------------------------------
     8. BIRTHDAY ARCADE MINI-GAME: "CATCH THE BIRTHDAY WISHES"
     60fps Touch/Mouse/Keyboard Catcher · Combos · VIP Birthday Voucher Unlock
     ------------------------------------------------------------------------ */
  const arcadeCanvas = document.getElementById('arcadeCanvas');
  const gCtx = arcadeCanvas.getContext('2d');
  const arcadeOverlay = document.getElementById('arcadeOverlay');
  const arcadeTitle = document.getElementById('arcadeTitle');
  const arcadeSub = document.getElementById('arcadeSub');
  const arcadeStartBtn = document.getElementById('arcadeStartBtn');
  const hudScore = document.getElementById('hudScore');
  const hudTime = document.getElementById('hudTime');
  const hudCombo = document.getElementById('hudCombo');
  const hudBest = document.getElementById('hudBest');
  const voucherTicket = document.getElementById('voucherTicket');
  const voucherScoreSpan = document.getElementById('voucherScore');

  let gameRunning = false;
  let score = 0;
  let bestScore = 0;
  let combo = 0;
  let timeLeft = 30;
  let lastFrameTs = 0;
  let spawnTimer = 0;
  let shakeMag = 0;

  const basket = { x: 200, targetX: 200, w: 86, h: 24 };
  let items = [];
  let popups = [];
  let sparks = [];
  let keys = { left: false, right: false };

  function resizeArcade() {
    const r = arcadeCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    arcadeCanvas.width = Math.max(1, Math.round(r.width * dpr));
    arcadeCanvas.height = Math.max(1, Math.round(r.height * dpr));
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    basket.x = r.width * 0.5;
    basket.targetX = r.width * 0.5;
  }

  function startArcadeGame() {
    score = 0;
    combo = 0;
    timeLeft = 30;
    items = [];
    popups = [];
    sparks = [];
    spawnTimer = 0;
    shakeMag = 0;
    gameRunning = true;
    lastFrameTs = performance.now();
    voucherTicket.classList.remove('show');
    arcadeOverlay.classList.add('hidden');
    updateHud();
    bootAudio();
    playChimePing();
  }

  function updateHud() {
    hudScore.textContent = String(score);
    hudTime.textContent = Math.ceil(timeLeft) + 's';
    const mult = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;
    hudCombo.textContent = `x${mult}`;
    hudCombo.classList.toggle('combo-hot', mult >= 3);
    hudBest.textContent = String(bestScore);
  }

  function spawnArcadeItem(cw) {
    const roll = Math.random();
    let type = 'star';
    if (roll > 0.88) type = 'crown';
    else if (roll > 0.68) type = 'cloud';
    else if (roll > 0.42) type = 'gift';

    const speedBoost = 1 + (30 - timeLeft) * 0.022;
    items.push({
      type,
      x: 28 + Math.random() * Math.max(40, cw - 56),
      y: -26,
      vy: (type === 'crown' ? 3.5 : type === 'cloud' ? 2.8 : 2.3 + Math.random() * 1.1) * speedBoost,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.05,
      r: type === 'gift' ? 17 : type === 'crown' ? 18 : type === 'cloud' ? 18 : 14
    });
  }

  function spawnMiniBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 3.8 + 1.2;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, r: Math.random() * 2.4 + 1, life: 1, color });
    }
  }

  function playCatchTone(mult, isBad = false) {
    try {
      bootAudio();
      if (isBad) {
        playWarmVoice(155, 0.25, 0.07);
      } else {
        const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
        const freq = scale[Math.min(scale.length - 1, mult)];
        playWarmVoice(freq, 0.22, 0.06);
      }
    } catch (_) {}
  }

  function drawStarShape(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.42;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGiftBox(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * 0.4);
    ctx.shadowColor = '#f49eb5';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#e38ca6';
    ctx.strokeStyle = '#fae2b6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.78, r * 1.7, r * 1.56, 4);
    ctx.fill();
    ctx.stroke();
    // Gold ribbons
    ctx.fillStyle = '#fae2b6';
    ctx.fillRect(-2.5, -r * 0.78, 5, r * 1.56);
    ctx.fillRect(-r * 0.85, -2.5, r * 1.7, 5);
    ctx.restore();
  }

  function drawCrownItem(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = '#fae2b6';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fae2b6';
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.5);
    ctx.lineTo(-r * 0.95, -r * 0.45);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(0, -r * 0.75);
    ctx.lineTo(r * 0.35, 0);
    ctx.lineTo(r * 0.95, -r * 0.45);
    ctx.lineTo(r * 0.85, r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCloudHazard(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(130, 128, 152, 0.82)';
    ctx.strokeStyle = 'rgba(255, 130, 150, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-r * 0.45, 2, r * 0.52, 0, Math.PI * 2);
    ctx.arc(0, -3, r * 0.64, 0, Math.PI * 2);
    ctx.arc(r * 0.48, 2, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function finishArcadeGame() {
    gameRunning = false;
    if (score > bestScore) bestScore = score;
    updateHud();
    arcadeOverlay.classList.remove('hidden');
    arcadeTitle.innerHTML = score >= 150
      ? `Birthday <em>Champion!</em>`
      : `Round <em>Complete!</em>`;
    arcadeSub.textContent = score >= 150
      ? `You scored ${score} points! Tomar official VIP Birthday Treat Voucher unlock hoye geche — screenshot niye treat claim koro!`
      : `You scored ${score} points! Score 150+ to unlock the VIP Birthday Treat Voucher — ekbar aro try koro!`;

    if (score >= 150) {
      voucherScoreSpan.textContent = `SCORE ${score} · VERIFIED`;
      voucherTicket.classList.add('show');
      burstEmbers(110);
      playCelebrationChord();
    } else {
      voucherTicket.classList.remove('show');
    }
    arcadeStartBtn.textContent = 'Play Again';
  }

  function loopArcade(ts) {
    const rect = arcadeCanvas.parentElement.getBoundingClientRect();
    const cw = rect.width, ch = rect.height;
    gCtx.clearRect(0, 0, cw, ch);

    if (gameRunning) {
      const dt = Math.min(0.05, (ts - lastFrameTs) / 1000 || 0.016);
      lastFrameTs = ts;

      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        finishArcadeGame();
      } else {
        if (keys.left) basket.targetX -= 420 * dt;
        if (keys.right) basket.targetX += 420 * dt;
        basket.targetX = Math.max(basket.w * 0.5 + 8, Math.min(cw - basket.w * 0.5 - 8, basket.targetX));
        basket.x += (basket.targetX - basket.x) * 0.24;

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnArcadeItem(cw);
          spawnTimer = Math.max(0.32, 0.72 - (30 - timeLeft) * 0.011);
        }

        const basketY = ch - 36;
        const mult = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += it.vy * (dt * 60);
          it.rot += it.vrot;

          // Catch collision check
          const hitY = it.y + it.r >= basketY - 12 && it.y - it.r <= basketY + 14;
          const hitX = Math.abs(it.x - basket.x) <= basket.w * 0.55 + it.r * 0.5;

          if (hitY && hitX) {
            if (it.type === 'cloud') {
              combo = 0;
              score = Math.max(0, score - 15);
              shakeMag = 7;
              spawnMiniBurst(it.x, basketY, '#ff8e9e', 16);
              popups.push({ x: it.x, y: basketY - 18, txt: '-15 OOPS!', color: '#ff8e9e', life: 1 });
              playCatchTone(0, true);
            } else {
              combo++;
              const base = it.type === 'crown' ? 50 : it.type === 'gift' ? 25 : 10;
              const pts = base * mult;
              score += pts;
              if (it.type === 'crown') shakeMag = 4;
              spawnMiniBurst(it.x, basketY, it.type === 'gift' ? '#ffbfd1' : '#fae2b6', it.type === 'crown' ? 24 : 14);
              popups.push({
                x: it.x,
                y: basketY - 18,
                txt: `+${pts}${mult >= 3 ? '!' : ''}`,
                color: it.type === 'crown' ? '#ffffff' : '#fae2b6',
                life: 1
              });
              playCatchTone(Math.min(5, combo));
            }
            items.splice(i, 1);
            updateHud();
            continue;
          }

          if (it.y > ch + 35) {
            if (it.type !== 'cloud') combo = 0;
            items.splice(i, 1);
            updateHud();
          }
        }
        updateHud();
      }
    }

    // Draw arena with subtle screen shake
    gCtx.save();
    if (shakeMag > 0.2) {
      gCtx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
      shakeMag *= 0.85;
    }

    // Falling items
    for (const it of items) {
      if (it.type === 'star') drawStarShape(gCtx, it.x, it.y, it.r, '#fae2b6');
      else if (it.type === 'gift') drawGiftBox(gCtx, it.x, it.y, it.r, it.rot);
      else if (it.type === 'crown') drawCrownItem(gCtx, it.x, it.y, it.r);
      else drawCloudHazard(gCtx, it.x, it.y, it.r);
    }

    // Golden Birthday Catcher Tray
    const by = ch - 36;
    const trayGrad = gCtx.createLinearGradient(basket.x - basket.w * 0.5, by, basket.x + basket.w * 0.5, by);
    trayGrad.addColorStop(0, '#a67d42');
    trayGrad.addColorStop(0.5, '#fae2b6');
    trayGrad.addColorStop(1, '#a67d42');
    gCtx.save();
    gCtx.shadowColor = 'rgba(250, 226, 182, 0.55)';
    gCtx.shadowBlur = 18;
    gCtx.fillStyle = trayGrad;
    gCtx.beginPath();
    gCtx.roundRect(basket.x - basket.w * 0.5, by - 7, basket.w, 14, 99);
    gCtx.fill();
    // Subtle glowing rim arc above catcher
    gCtx.strokeStyle = 'rgba(255, 240, 206, 0.55)';
    gCtx.lineWidth = 1.5;
    gCtx.beginPath();
    gCtx.moveTo(basket.x - basket.w * 0.36, by - 11);
    gCtx.quadraticCurveTo(basket.x, by - 16, basket.x + basket.w * 0.36, by - 11);
    gCtx.stroke();
    gCtx.restore();

    // Sparks
    sparks = sparks.filter(s => s.life > 0.03);
    for (const s of sparks) {
      s.x += s.vx; s.y += s.vy; s.vy += 0.1; s.life -= 0.032;
      gCtx.save();
      gCtx.globalAlpha = Math.max(0, s.life);
      gCtx.fillStyle = s.color;
      gCtx.beginPath();
      gCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      gCtx.fill();
      gCtx.restore();
    }

    // Floating score popups
    popups = popups.filter(p => p.life > 0.03);
    for (const p of popups) {
      p.y -= 1.1; p.life -= 0.025;
      gCtx.save();
      gCtx.globalAlpha = Math.max(0, p.life);
      gCtx.font = '600 13px "JetBrains Mono", monospace';
      gCtx.fillStyle = p.color;
      gCtx.textAlign = 'center';
      gCtx.fillText(p.txt, p.x, p.y);
      gCtx.restore();
    }

    gCtx.restore();
    requestAnimationFrame(loopArcade);
  }

  function moveBasketFromClient(clientX) {
    const r = arcadeCanvas.getBoundingClientRect();
    basket.targetX = clientX - r.left;
  }
  arcadeCanvas.addEventListener('pointerdown', e => {
    if (!gameRunning) return;
    arcadeCanvas.setPointerCapture(e.pointerId);
    moveBasketFromClient(e.clientX);
  });
  arcadeCanvas.addEventListener('pointermove', e => {
    if (!gameRunning) return;
    if (e.buttons > 0 || e.pointerType === 'mouse' || e.pointerType === 'touch') {
      moveBasketFromClient(e.clientX);
    }
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
  });

  arcadeStartBtn.addEventListener('click', startArcadeGame);

  /* ------------------------------------------------------------------------
     9. HI-FI VINYL TURNTABLE + STUDIO AUDIO + LIVE WAVEFORM VISUALIZER
     ------------------------------------------------------------------------ */
  let audioCtx = null, isPlaying = false, currentTrack = 0, seqTimer = null, seqStep = 0;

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

  function playWarmVoice(freq, durSec, gainPeak = 0.08) {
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
    hg.gain.value = 0.14;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, now);
    g.gain.setValueAtTime(0.0008, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0006, now + durSec + 0.72);
    osc.connect(lp); harm.connect(hg); hg.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
    osc.start(now); harm.start(now);
    osc.stop(now + durSec + 0.78); harm.stop(now + durSec + 0.78);
  }

  function playCelebrationChord() {
    try {
      bootAudio();
      [261.63, 329.63, 392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
        setTimeout(() => playWarmVoice(f, 0.9, 0.06), i * 70);
      });
    } catch (_) {}
  }

  function playChimePing() {
    try {
      bootAudio();
      [523.25, 659.25, 783.99].forEach((f, i) => {
        setTimeout(() => playWarmVoice(f, 0.5, 0.05), i * 65);
      });
    } catch (_) {}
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

  const plinthEl = document.getElementById('turntablePlinth');
  const platterEl = document.getElementById('vinylPlatter');
  const vinylBtn = document.getElementById('vinylPlayBtn');
  const navAudioBtn = document.getElementById('audioToggleBtn');
  const navAudioLabel = document.getElementById('audioLabel');

  function setMusicPlaying(state) {
    isPlaying = state;
    clearTimeout(seqTimer);
    plinthEl.classList.toggle('playing', state);
    platterEl.classList.toggle('spinning', state);
    navAudioBtn.classList.toggle('playing', state);
    navAudioBtn.classList.toggle('active', state);
    navAudioLabel.textContent = state ? 'ON' : 'SOUND';
    vinylBtn.textContent = state ? 'Pause Vinyl' : 'Drop Needle & Play';
    if (state) {
      bootAudio();
      seqTimer = setTimeout(tickMusic, 280);
    }
  }

  vinylBtn.addEventListener('click', () => setMusicPlaying(!isPlaying));
  platterEl.addEventListener('click', () => setMusicPlaying(!isPlaying));
  navAudioBtn.addEventListener('click', () => setMusicPlaying(!isPlaying));

  document.querySelectorAll('.track-row').forEach(row => {
    row.addEventListener('click', () => {
      currentTrack = Number(row.getAttribute('data-track'));
      seqStep = 0;
      document.querySelectorAll('.track-row').forEach(r => r.classList.toggle('active', r === row));
      setMusicPlaying(true);
    });
  });

  // Live Vinyl Waveform Visualizer
  const vizCanvas = document.getElementById('vinylViz');
  const vCtx = vizCanvas.getContext('2d');
  let vizPhase = 0;
  function renderViz() {
    vizPhase += isPlaying ? 0.14 : 0.02;
    const w = vizCanvas.width, h = vizCanvas.height;
    vCtx.clearRect(0, 0, w, h);
    const bars = 18;
    const bw = 3;
    const gap = (w - bars * bw) / (bars - 1);
    for (let i = 0; i < bars; i++) {
      const wave = isPlaying
        ? 0.25 + 0.75 * Math.abs(Math.sin(vizPhase + i * 0.55) * Math.cos(vizPhase * 0.6 + i * 0.25))
        : 0.14;
      const bh = Math.max(3, wave * (h - 4));
      vCtx.fillStyle = rgbStr(curColor.accent, isPlaying ? 0.92 : 0.35);
      vCtx.fillRect(i * (bw + gap), (h - bh) * 0.5, bw, bh);
    }
    requestAnimationFrame(renderViz);
  }

  /* ------------------------------------------------------------------------
     10. SEALED BIRTHDAY LETTER & BRUSHED GOLD-LEAF SCRATCH CARDS
     ------------------------------------------------------------------------ */
  const stationery = document.getElementById('stationeryCard');
  const sealTrigger = document.getElementById('sealTrigger');
  function openStationery() {
    stationery.classList.add('opened');
    burstEmbers(55);
    playChimePing();
  }
  sealTrigger.addEventListener('click', openStationery);
  sealTrigger.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openStationery(); }
  });

  let toasts = 0;
  document.getElementById('toastBtn').addEventListener('click', () => {
    toasts++;
    document.getElementById('toastLabel').textContent = `Birthday Toast · 0${toasts}`;
    burstEmbers(70);
    playChimePing();
  });

  const foilCvs = Array.from(document.querySelectorAll('.foil-cv'));
  const clearedFoils = new Set();

  function drawBrushedFoil(cv) {
    const r = cv.parentElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    cv.width = r.width;
    cv.height = r.height;
    const ctx = cv.getContext('2d');
    const cs = getComputedStyle(document.documentElement);
    const g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    g.addColorStop(0, cs.getPropertyValue('--foil-a').trim());
    g.addColorStop(0.5, cs.getPropertyValue('--foil-b').trim());
    g.addColorStop(1, cs.getPropertyValue('--foil-c').trim());
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < cv.height; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, cv.width, 1);
    }
    ctx.fillStyle = 'rgba(10, 10, 12, 0.75)';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cv.getAttribute('data-foil-label') || 'SCRATCH GOLD LEAF', cv.width / 2, cv.height / 2);
  }

  function updateFoilStatus() {
    const n = clearedFoils.size;
    document.getElementById('foilStatus').textContent =
      n === 4 ? '04 / 04 UNCOVERED · ALL BIRTHDAY TRUTHS REVEALED' : `0${n} / 04 UNCOVERED`;
    if (n === 4) { burstEmbers(75); playChimePing(); }
  }

  function initFoils() {
    foilCvs.forEach((cv, idx) => {
      drawBrushedFoil(cv);
      let down = false, strokes = 0;
      function scratch(cx, cy) {
        if (clearedFoils.has(idx)) return;
        const r = cv.getBoundingClientRect();
        const ctx = cv.getContext('2d');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(cx - r.left, cy - r.top, 24, 0, Math.PI * 2);
        ctx.fill();
        strokes++;
        if (strokes > 14) {
          const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
          let empty = 0;
          for (let i = 3; i < data.length; i += 32) if (data[i] === 0) empty++;
          if (empty / (data.length / 32) > 0.38) {
            clearedFoils.add(idx);
            cv.classList.add('cleared');
            updateFoilStatus();
          }
        }
      }
      cv.addEventListener('pointerdown', e => {
        down = true; cv.setPointerCapture(e.pointerId); scratch(e.clientX, e.clientY);
      });
      cv.addEventListener('pointermove', e => { if (down) scratch(e.clientX, e.clientY); });
      cv.addEventListener('pointerup', () => { down = false; });
      cv.addEventListener('pointercancel', () => { down = false; });
    });
  }

  document.getElementById('revealAllFoilBtn').addEventListener('click', () => {
    foilCvs.forEach((cv, i) => { clearedFoils.add(i); cv.classList.add('cleared'); });
    updateFoilStatus();
  });

  /* ------------------------------------------------------------------------
     BOOT & RESIZE
     ------------------------------------------------------------------------ */
  function resizeEverything() {
    morphCanvas.width = window.innerWidth;
    morphCanvas.height = window.innerHeight;
    emberCanvas.width = window.innerWidth;
    emberCanvas.height = window.innerHeight;
    initBgMotes();
    resizeFlameCanvas();
    init3DSky();
    resizeArcade();
    foilCvs.forEach((cv, i) => { if (!clearedFoils.has(i)) drawBrushedFoil(cv); });
  }

  window.addEventListener('resize', resizeEverything);
  resizeEverything();
  renderMorphBackground();
  renderCakeFlames();
  render3DSky();
  requestAnimationFrame(loopArcade);
  renderViz();
  setTimeout(initFoils, 180);
})();
