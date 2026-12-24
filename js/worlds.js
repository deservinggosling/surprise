/* ==========================================================================
   BIRTHDAY WORLD — INTERACTIVE ROOMS & MINI-GAMES (js/worlds.js)
   ========================================================================== */

(() => {
  'use strict';

  const E = window.BdayEngine;
  E.init();

  /* ------------------------------------------------------------------------
     0. COUNTDOWN, MIDNIGHT LOCK CURTAIN & ROTATING SEAL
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
    const map = { d, h, m, s };
    cdEls.forEach(el => { el.textContent = map[el.getAttribute('data-cd')]; });
    if (lockClockEl) lockClockEl.textContent = `${d}:${h}:${m}:${s}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  const lockCurtain = document.getElementById('lockCurtain');
  document.getElementById('lockOpenBtn').addEventListener('click', () => lockCurtain.classList.add('active'));
  document.getElementById('unlockCurtainBtn').addEventListener('click', () => {
    lockCurtain.classList.remove('active');
    E.burstEmbers(65);
  });

  document.getElementById('bdaySealStamp').addEventListener('click', ev => {
    E.haptic(18);
    E.burstEmbers(70, ev.clientX, ev.clientY);
    E.playChimePing();
  });

  /* ------------------------------------------------------------------------
     1. ACT 01 — PHOTOGRAPHED BIRTHDAY CAKE + LIVE PHYSICS FLAMES + MIC BLOW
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

  let windForce = 0, targetWind = 0, flameTick = 0, heatSparks = [];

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
    E.haptic(12);
    const rect = cakeFrame.getBoundingClientRect();
    const wx = w.nx * rect.width, wy = w.ny * rect.height;
    for (let i = 0; i < 18; i++) {
      w.smoke.push({
        x: wx + (Math.random() - 0.5) * 3, y: wy - i * 1.4,
        vx: (Math.random() - 0.3) * 0.45 + windForce * 0.25,
        vy: -Math.random() * 0.85 - 0.35, r: Math.random() * 3.5 + 2.2,
        alpha: 0.44 - i * 0.014, wave: Math.random() * Math.PI * 2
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
        E.burstEmbers(115);
        E.playCelebrationChord();
        E.earnStamp('cake', 'CANDLELIGHT RITUAL');
        E.unlockClue(1, '2', 'Birthday Cake');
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
      const wx = w.nx * cw, wy = w.ny * ch;
      if (w.lit) {
        const flickX = Math.sin(flameTick * 1.7 + w.phase) * 1.4 + Math.cos(flameTick * 3.1 + w.phase) * 0.7;
        const flickH = 1 + Math.sin(flameTick * 2.4 + w.phase) * 0.07;
        const bend = windForce * 14 * scale + flickX * scale;
        const fh = 32 * scale * flickH * Math.max(0.55, 1 - windForce * 0.35);
        const fw = 8.2 * scale;
        if (Math.random() < 0.024) {
          heatSparks.push({ x: wx + bend * 0.5, y: wy - fh, vx: (Math.random() - 0.5) * 0.4 + windForce * 0.5, vy: -Math.random() * 0.9 - 0.4, alpha: 0.75 });
        }
        const haloR = 54 * scale * (0.94 + 0.06 * Math.sin(flameTick * 2 + w.phase));
        const halo = fCtx.createRadialGradient(wx + bend * 0.4, wy - fh * 0.45, 2, wx, wy - fh * 0.45, haloR);
        halo.addColorStop(0, 'rgba(255, 214, 130, 0.58)');
        halo.addColorStop(0.45, 'rgba(255, 165, 66, 0.19)');
        halo.addColorStop(1, 'rgba(255, 140, 40, 0)');
        fCtx.fillStyle = halo;
        fCtx.beginPath(); fCtx.arc(wx + bend * 0.4, wy - fh * 0.45, haloR, 0, Math.PI * 2); fCtx.fill();

        fCtx.beginPath();
        fCtx.moveTo(wx, wy + 2 * scale);
        fCtx.bezierCurveTo(wx - fw, wy - fh * 0.25, wx - fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + bend, wy - fh);
        fCtx.bezierCurveTo(wx + fw * 0.65 + bend * 0.6, wy - fh * 0.75, wx + fw, wy - fh * 0.25, wx, wy + 2 * scale);
        const grad = fCtx.createLinearGradient(wx, wy, wx + bend, wy - fh);
        grad.addColorStop(0, 'rgba(110, 165, 255, 0.85)');
        grad.addColorStop(0.18, 'rgba(255, 152, 42, 0.95)');
        grad.addColorStop(0.62, 'rgba(255, 224, 132, 0.96)');
        grad.addColorStop(1, 'rgba(255, 252, 232, 0.84)');
        fCtx.fillStyle = grad; fCtx.fill();

        fCtx.beginPath();
        fCtx.moveTo(wx, wy);
        fCtx.bezierCurveTo(wx - fw * 0.42, wy - fh * 0.22, wx - fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + bend * 0.55, wy - fh * 0.68);
        fCtx.bezierCurveTo(wx + fw * 0.28 + bend * 0.45, wy - fh * 0.56, wx + fw * 0.42, wy - fh * 0.22, wx, wy);
        fCtx.fillStyle = 'rgba(255, 254, 244, 0.95)'; fCtx.fill();
      }
      if (w.smoke.length > 0) {
        w.smoke = w.smoke.filter(s => s.alpha > 0.01);
        for (const s of w.smoke) {
          s.wave += 0.08; s.x += s.vx + Math.sin(s.wave) * 0.42; s.y += s.vy; s.r += 0.14; s.alpha *= 0.976;
          fCtx.fillStyle = `rgba(224, 220, 226, ${s.alpha.toFixed(3)})`;
          fCtx.beginPath(); fCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2); fCtx.fill();
        }
      }
    }
    heatSparks = heatSparks.filter(sp => sp.alpha > 0.03);
    for (const sp of heatSparks) {
      sp.x += sp.vx; sp.y += sp.vy; sp.alpha *= 0.955;
      fCtx.fillStyle = `rgba(255, 226, 160, ${sp.alpha.toFixed(2)})`;
      fCtx.beginPath(); fCtx.arc(sp.x, sp.y, 1.2 * scale, 0, Math.PI * 2); fCtx.fill();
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
    WICKS.forEach((w, idx) => { if (w.lit && prog >= (idx + 0.7) / 5.1) extinguishWick(idx); });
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

  // RMS + Low-Freq Phone Mic Blow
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
    if (micListening) { stopMic(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cakeStatusEl.textContent = 'OPEN IN CHROME/SAFARI HTTPS FOR MIC · OR HOLD CIRCLE TO BLOW';
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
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
        let sqSum = 0;
        for (let i = 0; i < timeData.length; i++) { const v = (timeData[i] - 128) / 128; sqSum += v * v; }
        const rms = Math.sqrt(sqSum / timeData.length);
        let lowSum = 0;
        for (let i = 0; i < 24; i++) lowSum += freqData[i];
        const lowAvg = lowSum / 24;
        if (rms > 0.09 || lowAvg > 55) {
          targetWind = Math.min(1.5, Math.max(0.4, (rms - 0.07) * 8));
          blowEnergy += 0.09 + Math.min(0.14, rms * 0.6);
          const nextLit = WICKS.findIndex(w => w.lit);
          if (nextLit >= 0 && blowEnergy > 0.55) { extinguishWick(nextLit); blowEnergy = 0.12; }
        } else { targetWind = 0; blowEnergy = Math.max(0, blowEnergy - 0.03); }
        if (WICKS.every(w => !w.lit)) { stopMic(); return; }
        requestAnimationFrame(monitor);
      };
      monitor();
    } catch (_) {
      cakeStatusEl.textContent = 'ALLOW MIC IN CHROME HTTPS · OR HOLD CIRCLE TO BLOW';
    }
  });

  /* ------------------------------------------------------------------------
     2. ACT 02 — 35MM MEMORY ARCHIVE + LIGHTBOX
     ------------------------------------------------------------------------ */
  const photoStories = [
    { img: 'assets/mem-01-chai.jpg', meta: 'FRAME 01 / 04 · PORTRA 400 · BLUE HOUR', title: 'Two Cups of Cha & Three Hours', body: 'Bishal kono plan lage na — ek cup gorom cha ar ekta quiet evening table, shekhanei amader shobcheye bhalo kotha-gulo hoy.' },
    { img: 'assets/mem-02-twilight.jpg', meta: 'FRAME 02 / 04 · ANAMORPHIC 35MM · TWILIGHT', title: 'Rooftop Evenings & City Lights', body: 'Shobcheye memorable din-gulo konodin calendar-e lekha thake na — hothat 5 minute-e banano plan, thanda hawa, ar shondhar aloy endless adda.' },
    { img: 'assets/mem-03-analog.jpg', meta: 'FRAME 03 / 04 · ANALOG ARCHIVE · GOLDEN HOUR', title: 'Inside Jokes & Analog Moments', body: 'Kichu laughter ache jegulo onno keu shunle kichui bujhbe na, kintu amra ek second-ei hashte hashte shesh. Happy Birthday to my favorite storyteller.' },
    { img: 'assets/mem-04-lanterns.jpg', meta: 'FRAME 04 / 04 · BIRTHDAY NIGHT · 2027', title: 'Every Chapter Still Unwritten', body: 'Notun bochor-ta jeno shudhu peace, growth, ar tomar silent dream-gulo reality howar golpo hoy. Always cheering loudest from your corner.' }
  ];

  const lightbox = document.getElementById('storyLightbox');
  const seenFrames = new Set();
  document.querySelectorAll('.photo-card').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 7).toFixed(2)}deg) translateY(-4px)`;
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    card.addEventListener('click', () => {
      const idx = Number(card.getAttribute('data-story'));
      const s = photoStories[idx];
      document.getElementById('lbImg').src = s.img;
      document.getElementById('lbMeta').textContent = s.meta;
      document.getElementById('lbTitle').textContent = s.title;
      document.getElementById('lbBody').textContent = s.body;
      lightbox.classList.add('open');
      seenFrames.add(idx);
      if (seenFrames.size >= 2) E.earnStamp('archive', 'MEMORY ARCHIVE');
    });
  });
  document.getElementById('lbClose').addEventListener('click', () => lightbox.classList.remove('open'));
  lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.classList.remove('open'); });

  /* ------------------------------------------------------------------------
     3. ACT 03 — INTERACTIVE 3D WISH LANTERN SKY
     ------------------------------------------------------------------------ */
  const skyCanvas = document.getElementById('lantern3DCanvas');
  const sCtx = skyCanvas.getContext('2d');
  let lanterns = [], skyStars = [];
  let camX = 0, camY = 0, targetCamX = 0, targetCamY = 0, skyDrag = false, dragX = 0, dragY = 0;

  function init3DSky() {
    const r = skyCanvas.parentElement.getBoundingClientRect();
    skyCanvas.width = Math.max(1, r.width);
    skyCanvas.height = Math.max(1, r.height);
    skyStars = [];
    for (let i = 0; i < 80; i++) {
      skyStars.push({ x: Math.random() * skyCanvas.width, y: Math.random() * skyCanvas.height * 0.72, r: Math.random() * 1.4 + 0.4, phase: Math.random() * Math.PI * 2 });
    }
    if (lanterns.length === 0) {
      for (let i = 0; i < 32; i++) {
        lanterns.push({ x: (Math.random() - 0.5) * 900, y: (Math.random() - 0.5) * 520, z: Math.random() * 680 + 120, vy: -(Math.random() * 0.42 + 0.18), sway: Math.random() * Math.PI * 2, swaySpd: Math.random() * 0.015 + 0.008, size: Math.random() * 12 + 16, wish: null });
      }
    }
  }

  function render3DSky() {
    const w = skyCanvas.width, h = skyCanvas.height;
    sCtx.clearRect(0, 0, w, h);
    camX += (targetCamX - camX) * 0.07;
    camY += (targetCamY - camY) * 0.07;
    for (const st of skyStars) {
      st.phase += 0.025;
      sCtx.fillStyle = `rgba(250, 232, 198, ${(0.2 + 0.65 * (0.5 + 0.5 * Math.sin(st.phase))).toFixed(2)})`;
      sCtx.beginPath(); sCtx.arc((st.x + camX * 0.08 + w) % w, st.y + camY * 0.05, st.r, 0, Math.PI * 2); sCtx.fill();
    }
    for (const l of lanterns) {
      l.sway += l.swaySpd; l.y += l.vy; l.x += Math.sin(l.sway) * 0.28;
      if (l.hero) l.z += 0.22;
      if (l.y < -360) { if (l.hero) { l.y = 260; l.z = 240; } else { l.y = 320; l.x = (Math.random() - 0.5) * 900; } }
    }
    const sorted = lanterns.slice().sort((a, b) => b.z - a.z);
    const fov = 420, cx = w * 0.5, cy = h * 0.46;
    for (const l of sorted) {
      const scale = fov / (fov + l.z);
      const sx = cx + (l.x + camX) * scale, sy = cy + (l.y + camY) * scale;
      const lw = l.size * scale, lh = lw * 1.32;
      if (sx < -80 || sx > w + 80 || sy < -80 || sy > h + 80) continue;
      const flk = 0.88 + 0.12 * Math.sin(l.sway * 4.5);
      const da = Math.min(1, Math.max(0.28, scale * 1.35));
      const gl = sCtx.createRadialGradient(sx, sy, lw * 0.1, sx, sy, lw * 2.5);
      gl.addColorStop(0, `rgba(255, 206, 120, ${(0.52 * da * flk).toFixed(3)})`);
      gl.addColorStop(1, 'rgba(235, 146, 56, 0)');
      sCtx.fillStyle = gl; sCtx.beginPath(); sCtx.arc(sx, sy, lw * 2.5, 0, Math.PI * 2); sCtx.fill();

      sCtx.save(); sCtx.globalAlpha = da;
      const lg = sCtx.createLinearGradient(sx, sy - lh * 0.5, sx, sy + lh * 0.5);
      lg.addColorStop(0, '#c67332'); lg.addColorStop(0.55, '#f2b866'); lg.addColorStop(1, '#fff5d6');
      sCtx.fillStyle = lg;
      sCtx.beginPath();
      sCtx.moveTo(sx - lw * 0.48, sy - lh * 0.35);
      sCtx.quadraticCurveTo(sx, sy - lh * 0.62, sx + lw * 0.48, sy - lh * 0.35);
      sCtx.lineTo(sx + lw * 0.32, sy + lh * 0.46);
      sCtx.quadraticCurveTo(sx, sy + lh * 0.54, sx - lw * 0.32, sy + lh * 0.46);
      sCtx.closePath(); sCtx.fill();
      sCtx.fillStyle = '#fff'; sCtx.beginPath(); sCtx.arc(sx, sy + lh * 0.34, lw * 0.14 * flk, 0, Math.PI * 2); sCtx.fill();
      if (l.wish && scale > 0.35) {
        sCtx.font = `italic ${Math.max(10, Math.round(13 * scale))}px "Cormorant Garamond", Georgia, serif`;
        sCtx.fillStyle = `rgba(250, 226, 182, ${(da * 0.94).toFixed(2)})`;
        sCtx.textAlign = 'center';
        sCtx.fillText(`“${l.wish}”`, sx, sy + lh * 0.5 + 16 * scale);
      }
      sCtx.restore();
    }
    requestAnimationFrame(render3DSky);
  }

  skyCanvas.addEventListener('pointerdown', e => { skyDrag = true; dragX = e.clientX; dragY = e.clientY; });
  window.addEventListener('pointermove', e => {
    if (!skyDrag) return;
    targetCamX = Math.max(-240, Math.min(240, targetCamX + (e.clientX - dragX) * 0.85));
    targetCamY = Math.max(-90, Math.min(90, targetCamY + (e.clientY - dragY) * 0.45));
    dragX = e.clientX; dragY = e.clientY;
  }, { passive: true });
  window.addEventListener('pointerup', () => { skyDrag = false; });

  const wishInput = document.getElementById('wishInput');
  const skyToast = document.getElementById('skyToast');
  document.querySelectorAll('.preset-pill').forEach(btn => {
    btn.addEventListener('click', () => { wishInput.value = btn.getAttribute('data-wish'); wishInput.focus(); });
  });
  document.getElementById('releaseLanternBtn').addEventListener('click', () => {
    const val = (wishInput.value || '').trim() || 'Peace, growth & endless laughs in 2027';
    lanterns.push({ x: -camX * 0.4, y: 230, z: 150, vy: -0.78, sway: 0, swaySpd: 0.02, size: 32, wish: val.slice(0, 44), hero: true });
    E.burstEmbers(50); E.playChimePing(); E.earnStamp('lantern', 'WISH LANTERN');
    skyToast.textContent = `LANTERN RELEASED · “${val.slice(0, 44)}” — DRAG SKY TO ORBIT`;
    wishInput.value = '';
  });

  /* ------------------------------------------------------------------------
     4. ACT 04 — THE 4-GAME BIRTHDAY ARCADE SUITE
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.arcade-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-arcade-tab');
      document.querySelectorAll('.arcade-tab').forEach(t => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.arcade-pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + target));
      if (target === 'catch') setTimeout(resizeArcade, 30);
      if (target === 'constellation') setTimeout(resizeConstCanvas, 30);
    });
  });

  // --- GAME 4A: CATCH THE BIRTHDAY WISHES ---
  const arcadeCanvas = document.getElementById('arcadeCanvas');
  const gCtx = arcadeCanvas.getContext('2d');
  const arcadeOverlay = document.getElementById('arcadeOverlay');
  const arcadeTitle = document.getElementById('arcadeTitle');
  const arcadeSub = document.getElementById('arcadeSub');
  const arcadeStartBtn = document.getElementById('arcadeStartBtn');
  const voucherTicket = document.getElementById('voucherTicket');
  let gameRunning = false, score = 0, bestScore = 0, combo = 0, timeLeft = 30, lastTs = 0, spawnT = 0, shakeMag = 0;
  const basket = { x: 200, targetX: 200, w: 86 };
  let gItems = [], gPopups = [], gSparks = [], gKeys = { l: false, r: false };

  function resizeArcade() {
    const r = arcadeCanvas.parentElement.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    arcadeCanvas.width = Math.round(r.width * dpr);
    arcadeCanvas.height = Math.round(r.height * dpr);
    gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    basket.x = r.width * 0.5; basket.targetX = r.width * 0.5;
  }

  function updateArcadeHud() {
    document.getElementById('hudScore').textContent = String(score);
    document.getElementById('hudTime').textContent = Math.ceil(timeLeft) + 's';
    const mult = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;
    const cEl = document.getElementById('hudCombo');
    cEl.textContent = `x${mult}`;
    cEl.classList.toggle('combo-hot', mult >= 3);
    document.getElementById('hudBest').textContent = String(bestScore);
  }

  arcadeStartBtn.addEventListener('click', () => {
    score = 0; combo = 0; timeLeft = 30; gItems = []; gPopups = []; gSparks = []; spawnT = 0; shakeMag = 0;
    gameRunning = true; lastTs = performance.now();
    voucherTicket.classList.remove('show');
    arcadeOverlay.classList.add('hidden');
    updateArcadeHud(); E.bootAudio(); E.playChimePing();
  });

  document.getElementById('saveVoucherBtn').addEventListener('click', () => {
    E.downloadCardPNG({
      filename: 'VIP-Birthday-Treat-Voucher-Dec29.png',
      kicker: 'OFFICIAL BIRTHDAY PASS · VOUCHER #29-12-26',
      title: 'VIP Birthday Treat Voucher',
      subtitle: 'Unlocked in the December 29 Birthday Arcade',
      lines: [
        'Redeemable for 1x Kacchi, Aesthetic Cafe Coffee,',
        'or Dessert of Your Choice — Zero Excuses!',
        `Verified Arcade High Score: ${Math.max(score, bestScore)} Points`
      ],
      footerCode: 'VALID FROM DECEMBER 29, 2026 · NON-EXPIRING'
    });
  });

  function loopArcade(ts) {
    const rect = arcadeCanvas.parentElement.getBoundingClientRect();
    if (rect.width > 0) {
      const cw = rect.width, ch = rect.height;
      gCtx.clearRect(0, 0, cw, ch);
      if (gameRunning) {
        const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
        lastTs = ts; timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0; gameRunning = false;
          if (score > bestScore) bestScore = score;
          updateArcadeHud();
          arcadeOverlay.classList.remove('hidden');
          arcadeTitle.innerHTML = score >= 150 ? 'Birthday <em>Champion!</em>' : 'Round <em>Complete!</em>';
          arcadeSub.textContent = score >= 150
            ? `Score: ${score}! VIP Treat Voucher unlocked — niche button theke PNG save kore treat claim koro!`
            : `Score: ${score}! Score 150+ to unlock the VIP Birthday Treat Voucher + Vault Clue!`;
          if (score >= 150) {
            document.getElementById('voucherScore').textContent = `SCORE ${score} · VERIFIED`;
            voucherTicket.classList.add('show');
            E.burstEmbers(110); E.playCelebrationChord();
            E.earnStamp('arcade', 'BIRTHDAY ARCADE');
            E.unlockClue(2, '9', 'Birthday Arcade');
          }
          arcadeStartBtn.textContent = 'Play Again';
        } else {
          if (gKeys.l) basket.targetX -= 420 * dt;
          if (gKeys.r) basket.targetX += 420 * dt;
          basket.targetX = Math.max(basket.w * 0.5 + 8, Math.min(cw - basket.w * 0.5 - 8, basket.targetX));
          basket.x += (basket.targetX - basket.x) * 0.24;
          spawnT -= dt;
          if (spawnT <= 0) {
            const roll = Math.random();
            const type = roll > 0.88 ? 'crown' : roll > 0.68 ? 'cloud' : roll > 0.42 ? 'gift' : 'star';
            const spd = 1 + (30 - timeLeft) * 0.022;
            gItems.push({ type, x: 28 + Math.random() * Math.max(40, cw - 56), y: -24, vy: (type === 'crown' ? 3.5 : type === 'cloud' ? 2.7 : 2.3 + Math.random()) * spd, rot: 0, r: 16 });
            spawnT = Math.max(0.32, 0.72 - (30 - timeLeft) * 0.011);
          }
          const by = ch - 36;
          const mult = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;
          for (let i = gItems.length - 1; i >= 0; i--) {
            const it = gItems[i]; it.y += it.vy * dt * 60; it.rot += 0.03;
            if (it.y + it.r >= by - 12 && it.y - it.r <= by + 14 && Math.abs(it.x - basket.x) <= basket.w * 0.55 + it.r * 0.5) {
              if (it.type === 'cloud') {
                combo = 0; score = Math.max(0, score - 15); shakeMag = 7;
                gPopups.push({ x: it.x, y: by - 18, txt: '-15', color: '#ff8e9e', life: 1 });
                E.playWarmVoice(155, 0.22, 0.07); E.haptic(25);
              } else {
                combo++;
                const pts = (it.type === 'crown' ? 50 : it.type === 'gift' ? 25 : 10) * mult;
                score += pts;
                gPopups.push({ x: it.x, y: by - 18, txt: `+${pts}`, color: '#fae2b6', life: 1 });
                for (let s = 0; s < 12; s++) {
                  const a = Math.random() * Math.PI * 2;
                  gSparks.push({ x: it.x, y: by, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2 - 1, life: 1, color: it.type === 'gift' ? '#ffbfd1' : '#fae2b6' });
                }
                const sc = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
                E.playWarmVoice(sc[Math.min(5, combo)], 0.2, 0.06); E.haptic(10);
              }
              gItems.splice(i, 1); updateArcadeHud(); continue;
            }
            if (it.y > ch + 30) { if (it.type !== 'cloud') combo = 0; gItems.splice(i, 1); updateArcadeHud(); }
          }
          updateArcadeHud();
        }
      }

      gCtx.save();
      if (shakeMag > 0.2) { gCtx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag); shakeMag *= 0.85; }
      for (const it of gItems) {
        gCtx.save(); gCtx.translate(it.x, it.y);
        if (it.type === 'star') {
          gCtx.fillStyle = '#fae2b6'; gCtx.shadowColor = '#fae2b6'; gCtx.shadowBlur = 12;
          gCtx.beginPath();
          for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, r = j % 2 ? 6 : 15; j ? gCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : gCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
          gCtx.closePath(); gCtx.fill();
        } else if (it.type === 'gift') {
          gCtx.rotate(it.rot * 0.4); gCtx.fillStyle = '#e38ca6'; gCtx.strokeStyle = '#fae2b6'; gCtx.lineWidth = 1.5;
          gCtx.fillRect(-13, -12, 26, 24); gCtx.strokeRect(-13, -12, 26, 24);
          gCtx.fillStyle = '#fae2b6'; gCtx.fillRect(-2, -12, 4, 24); gCtx.fillRect(-13, -2, 26, 4);
        } else if (it.type === 'crown') {
          gCtx.fillStyle = '#fae2b6'; gCtx.shadowColor = '#fae2b6'; gCtx.shadowBlur = 16;
          gCtx.beginPath(); gCtx.moveTo(-14, 8); gCtx.lineTo(-15, -7); gCtx.lineTo(-5, 0); gCtx.lineTo(0, -12); gCtx.lineTo(5, 0); gCtx.lineTo(15, -7); gCtx.lineTo(14, 8); gCtx.closePath(); gCtx.fill();
        } else {
          gCtx.fillStyle = 'rgba(130,128,152,0.84)'; gCtx.strokeStyle = 'rgba(255,130,150,0.6)';
          gCtx.beginPath(); gCtx.arc(-7, 2, 8, 0, Math.PI * 2); gCtx.arc(0, -3, 10, 0, Math.PI * 2); gCtx.arc(8, 2, 7.5, 0, Math.PI * 2); gCtx.fill(); gCtx.stroke();
        }
        gCtx.restore();
      }
      const by = ch - 36;
      const tg = gCtx.createLinearGradient(basket.x - basket.w * 0.5, by, basket.x + basket.w * 0.5, by);
      tg.addColorStop(0, '#a67d42'); tg.addColorStop(0.5, '#fae2b6'); tg.addColorStop(1, '#a67d42');
      gCtx.fillStyle = tg; gCtx.shadowColor = 'rgba(250,226,182,0.5)'; gCtx.shadowBlur = 14;
      gCtx.beginPath(); gCtx.roundRect(basket.x - basket.w * 0.5, by - 7, basket.w, 14, 99); gCtx.fill(); gCtx.shadowBlur = 0;
      gSparks = gSparks.filter(s => s.life > 0.04);
      for (const s of gSparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.1; s.life -= 0.035; gCtx.fillStyle = s.color; gCtx.globalAlpha = s.life; gCtx.beginPath(); gCtx.arc(s.x, s.y, 2, 0, Math.PI * 2); gCtx.fill(); }
      gCtx.globalAlpha = 1;
      gPopups = gPopups.filter(p => p.life > 0.04);
      for (const p of gPopups) { p.y -= 1.1; p.life -= 0.028; gCtx.fillStyle = p.color; gCtx.globalAlpha = p.life; gCtx.font = '600 13px monospace'; gCtx.textAlign = 'center'; gCtx.fillText(p.txt, p.x, p.y); }
      gCtx.globalAlpha = 1;
      gCtx.restore();
    }
    requestAnimationFrame(loopArcade);
  }
  arcadeCanvas.addEventListener('pointerdown', e => { if (!gameRunning) return; arcadeCanvas.setPointerCapture(e.pointerId); basket.targetX = e.clientX - arcadeCanvas.getBoundingClientRect().left; });
  arcadeCanvas.addEventListener('pointermove', e => { if (!gameRunning) return; if (e.buttons > 0 || e.pointerType !== 'mouse' || true) basket.targetX = e.clientX - arcadeCanvas.getBoundingClientRect().left; });
  window.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') gKeys.l = true; if (e.key === 'ArrowRight') gKeys.r = true; });
  window.addEventListener('keyup', e => { if (e.key === 'ArrowLeft') gKeys.l = false; if (e.key === 'ArrowRight') gKeys.r = false; });

  // --- GAME 4B: INTERACTIVE MIDNIGHT GLASS PIANO ("PLAY HAPPY BIRTHDAY") ---
  const PIANO_NOTES = [
    { id: 'G4', label: 'G', freq: 392.00 },
    { id: 'A4', label: 'A', freq: 440.00 },
    { id: 'B4', label: 'B', freq: 493.88 },
    { id: 'C5', label: 'C', freq: 523.25 },
    { id: 'D5', label: 'D', freq: 587.33 },
    { id: 'E5', label: 'E', freq: 659.25 },
    { id: 'F5', label: 'F', freq: 698.46 },
    { id: 'G5', label: 'G+', freq: 783.99 }
  ];
  // Full 25-note Happy Birthday melody indices
  const HBD_SEQ = [0, 0, 1, 0, 3, 2, 0, 0, 1, 0, 4, 3, 0, 0, 7, 5, 3, 2, 1, 6, 6, 5, 3, 4, 3];
  const pianoKeysWrap = document.getElementById('pianoKeys');
  const pianoPrompt = document.getElementById('pianoPrompt');
  const pianoFill = document.getElementById('pianoProgressFill');
  let pianoStep = 0;

  function highlightPianoTarget() {
    pianoKeysWrap.querySelectorAll('.p-key').forEach((k, i) => {
      k.classList.toggle('target-key', pianoStep < HBD_SEQ.length && HBD_SEQ[pianoStep] === i);
    });
    pianoFill.style.width = `${(pianoStep / HBD_SEQ.length) * 100}%`;
    if (pianoStep >= HBD_SEQ.length) {
      pianoPrompt.textContent = 'BRAVO! YOU JUST PLAYED HAPPY BIRTHDAY ON GLASS PIANO!';
      E.burstEmbers(90); E.earnStamp('arcade', 'BIRTHDAY ARCADE');
    } else {
      pianoPrompt.textContent = `NOTE ${pianoStep + 1} / ${HBD_SEQ.length} · TAP THE GLOWING KEY (${PIANO_NOTES[HBD_SEQ[pianoStep]].label})`;
    }
  }

  PIANO_NOTES.forEach((n, idx) => {
    const k = document.createElement('button');
    k.className = 'p-key';
    k.innerHTML = `<span>${n.label}</span>`;
    const hit = () => {
      E.playWarmVoice(n.freq, 0.72, 0.11);
      E.haptic(8);
      k.classList.add('pressed');
      setTimeout(() => k.classList.remove('pressed'), 160);
      if (pianoStep < HBD_SEQ.length && HBD_SEQ[pianoStep] === idx) {
        pianoStep++;
        highlightPianoTarget();
      }
    };
    k.addEventListener('pointerdown', e => { e.preventDefault(); hit(); });
    pianoKeysWrap.appendChild(k);
  });
  highlightPianoTarget();

  document.getElementById('pianoResetBtn').addEventListener('click', () => { pianoStep = 0; highlightPianoTarget(); });
  document.getElementById('pianoDemoBtn').addEventListener('click', () => {
    pianoStep = 0; highlightPianoTarget();
    HBD_SEQ.forEach((noteIdx, i) => {
      setTimeout(() => {
        const keyEl = pianoKeysWrap.children[noteIdx];
        E.playWarmVoice(PIANO_NOTES[noteIdx].freq, 0.55, 0.09);
        keyEl.classList.add('pressed');
        setTimeout(() => keyEl.classList.remove('pressed'), 200);
        pianoStep = i + 1;
        highlightPianoTarget();
      }, i * 380);
    });
  });

  // --- GAME 4C: 35MM POLAROID MEMORY FLIP ---
  const MEM_MOTIFS = [
    { id: 'crown', name: 'Crown', svg: '<path d="M4 18h16l1-9-5 4-4-7-4 7-5-4z"/>' },
    { id: 'candle', name: 'Candle', svg: '<path d="M12 3c2 2.5 2 4.5 0 6-2-1.5-2-3.5 0-6z"/><rect x="9" y="10" width="6" height="11" rx="1"/>' },
    { id: 'chai', name: 'Cha Cup', svg: '<path d="M5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-5z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/><path d="M9 6c0-1 1-1.5 1-2.5M12 6c0-1 1-1.5 1-2.5"/>' },
    { id: 'star', name: 'Star', svg: '<path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/>' },
    { id: 'vinyl', name: 'Vinyl', svg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>' },
    { id: 'gift', name: 'Gift', svg: '<rect x="4" y="9" width="16" height="12" rx="1"/><path d="M12 9v12M4 13h16M12 9c-2-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3-2-5 1"/>' },
    { id: 'lantern', name: 'Lantern', svg: '<path d="M8 5h8l2 9-2 5H8l-2-5 2-9z"/><circle cx="12" cy="15" r="1.5"/>' },
    { id: 'heart', name: 'Heart', svg: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>' }
  ];
  const memGrid = document.getElementById('memoryGrid');
  let memFlipped = [], memLocked = false, memMoves = 0, memMatched = 0;

  function buildMemoryGame() {
    memGrid.innerHTML = ''; memFlipped = []; memLocked = false; memMoves = 0; memMatched = 0;
    document.getElementById('memMoves').textContent = 'MOVES: 0';
    document.getElementById('memPairs').textContent = 'PAIRS: 0 / 8';
    const deck = [...MEM_MOTIFS, ...MEM_MOTIFS].sort(() => Math.random() - 0.5);
    deck.forEach(item => {
      const card = document.createElement('div');
      card.className = 'm-card';
      card.dataset.id = item.id;
      card.innerHTML = `<div class="m-card-inner"><div class="m-face m-front">29</div><div class="m-face m-back"><svg viewBox="0 0 24 24">${item.svg}</svg><span>${item.name}</span></div></div>`;
      card.addEventListener('click', () => {
        if (memLocked || card.classList.contains('flipped') || card.classList.contains('matched')) return;
        card.classList.add('flipped'); E.haptic(8); E.playWarmVoice(520, 0.16, 0.045);
        memFlipped.push(card);
        if (memFlipped.length === 2) {
          memMoves++;
          document.getElementById('memMoves').textContent = `MOVES: ${memMoves}`;
          const [a, b] = memFlipped;
          if (a.dataset.id === b.dataset.id) {
            a.classList.add('matched'); b.classList.add('matched');
            memMatched++; memFlipped = [];
            document.getElementById('memPairs').textContent = `PAIRS: ${memMatched} / 8`;
            E.playChimePing();
            if (memMatched === 8) {
              E.burstEmbers(95); E.playCelebrationChord();
              E.earnStamp('arcade', 'BIRTHDAY ARCADE');
              E.showToast(`PHOTOGRAPHIC MEMORY! COMPLETED IN ${memMoves} MOVES`);
            }
          } else {
            memLocked = true;
            setTimeout(() => { a.classList.remove('flipped'); b.classList.remove('flipped'); memFlipped = []; memLocked = false; }, 680);
          }
        }
      });
      memGrid.appendChild(card);
    });
  }
  buildMemoryGame();
  document.getElementById('memResetBtn').addEventListener('click', buildMemoryGame);

  // --- GAME 4D: STAR CONSTELLATION CONNECT ---
  const constCanvas = document.getElementById('constCanvas');
  const cCtx = constCanvas.getContext('2d');
  const CONSTELLATIONS = [
    {
      name: 'THE BIRTHDAY CROWN',
      wish: '“Heavy is the head? Never — you wear main-character energy effortlessly.”',
      pts: [[0.22, 0.68], [0.18, 0.34], [0.38, 0.52], [0.50, 0.24], [0.62, 0.52], [0.82, 0.34], [0.78, 0.68], [0.22, 0.68]]
    },
    {
      name: 'THE BIRTHDAY HEART',
      wish: '“May your heart stay light, warm, and surrounded by people who truly see you.”',
      pts: [[0.50, 0.78], [0.24, 0.48], [0.28, 0.26], [0.43, 0.26], [0.50, 0.38], [0.57, 0.26], [0.72, 0.26], [0.76, 0.48], [0.50, 0.78]]
    },
    {
      name: 'THE LUCKY STAR',
      wish: '“Every quiet dream you hold for 2027 is already aligning in your favor.”',
      pts: [[0.50, 0.16], [0.60, 0.42], [0.84, 0.44], [0.64, 0.60], [0.72, 0.84], [0.50, 0.68], [0.28, 0.84], [0.36, 0.60], [0.16, 0.44], [0.40, 0.42], [0.50, 0.16]]
    }
  ];
  let curConst = 0, constStep = 1, constDone = false;

  function resizeConstCanvas() {
    const r = constCanvas.parentElement.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    constCanvas.width = Math.round(r.width * dpr);
    constCanvas.height = Math.round(r.height * dpr);
    cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawConstellation();
  }

  function drawConstellation() {
    const r = constCanvas.parentElement.getBoundingClientRect();
    const w = r.width, h = r.height;
    if (!w) return;
    cCtx.clearRect(0, 0, w, h);
    const c = CONSTELLATIONS[curConst];

    // Connected glowing golden lines
    cCtx.strokeStyle = constDone ? '#fae2b6' : 'rgba(226, 190, 125, 0.72)';
    cCtx.lineWidth = constDone ? 2.6 : 1.8;
    cCtx.shadowColor = '#e2be7d'; cCtx.shadowBlur = constDone ? 16 : 8;
    cCtx.beginPath();
    for (let i = 0; i < constStep; i++) {
      const [nx, ny] = c.pts[i];
      if (i === 0) cCtx.moveTo(nx * w, ny * h);
      else cCtx.lineTo(nx * w, ny * h);
    }
    cCtx.stroke(); cCtx.shadowBlur = 0;

    // Draw star nodes
    c.pts.forEach(([nx, ny], idx) => {
      if (idx === c.pts.length - 1 && !constDone && constStep < c.pts.length - 1) return;
      const x = nx * w, y = ny * h;
      const isNext = !constDone && idx === constStep;
      const isDonePt = idx < constStep;
      if (isNext) {
        cCtx.strokeStyle = 'rgba(250, 226, 182, 0.7)'; cCtx.lineWidth = 1.5;
        cCtx.beginPath(); cCtx.arc(x, y, 16, 0, Math.PI * 2); cCtx.stroke();
      }
      cCtx.fillStyle = isNext ? '#ffffff' : isDonePt ? '#fae2b6' : 'rgba(245, 240, 230, 0.35)';
      cCtx.beginPath(); cCtx.arc(x, y, isNext ? 6.5 : 4.5, 0, Math.PI * 2); cCtx.fill();
      if (!constDone && idx < c.pts.length - 1) {
        cCtx.fillStyle = isNext ? '#fae2b6' : 'rgba(245, 240, 230, 0.5)';
        cCtx.font = '10px monospace'; cCtx.textAlign = 'center';
        cCtx.fillText(String(idx + 1), x, y - 11);
      }
    });

    if (constDone) {
      cCtx.fillStyle = '#fae2b6'; cCtx.font = 'italic 18px "Cormorant Garamond", Georgia, serif';
      cCtx.textAlign = 'center';
      cCtx.fillText(c.wish, w * 0.5, h - 20);
    }
    document.getElementById('constStatus').textContent = constDone
      ? `${c.name} COMPLETED! TAP NEXT CONSTELLATION`
      : `${c.name} · TAP STAR #${constStep + 1} (${constStep}/${c.pts.length})`;
  }

  constCanvas.addEventListener('pointerdown', e => {
    if (constDone) return;
    const r = constCanvas.getBoundingClientRect();
    const tx = e.clientX - r.left, ty = e.clientY - r.top;
    const c = CONSTELLATIONS[curConst];
    const [nx, ny] = c.pts[constStep];
    if (Math.hypot(tx - nx * r.width, ty - ny * r.height) < 34) {
      constStep++;
      E.haptic(10); E.playWarmVoice(420 + constStep * 48, 0.35, 0.06);
      if (constStep >= c.pts.length) {
        constDone = true;
        E.burstEmbers(75); E.playCelebrationChord();
        E.earnStamp('arcade', 'BIRTHDAY ARCADE');
      }
      drawConstellation();
    }
  });
  document.getElementById('constNextBtn').addEventListener('click', () => {
    curConst = (curConst + 1) % CONSTELLATIONS.length;
    constStep = 1; constDone = false;
    drawConstellation();
  });

  /* ------------------------------------------------------------------------
     5. ACT 05 — SWIPEABLE "THIS OR THAT" BESTIE DECK + ARCHETYPE PNG
     ------------------------------------------------------------------------ */
  const SWIPE_QS = [
    { q: 'Late night fuel?', left: '2 AM Rooftop Cha', right: 'Iced Caramel Latte', tagL: 'soul', tagR: 'glam' },
    { q: 'Ideal birthday hangout?', left: 'Unplanned City Drive', right: 'Aesthetic Candle Dinner', tagL: 'chaos', tagR: 'glam' },
    { q: 'Texting style?', left: '4-Min Voice Notes', right: '15 Rapid-Fire Memes', tagL: 'soul', tagR: 'chaos' },
    { q: 'When we say “5 mins away”…', left: 'Still In Towel 😂', right: 'Actually On Time', tagL: 'chaos', tagR: 'calm' },
    { q: 'Ultimate comfort food?', left: 'Royal Kacchi Plate', right: 'Street Fuchka Tour', tagL: 'glam', tagR: 'soul' },
    { q: '2027 main energy?', left: 'Soft, Calm & Winning', right: 'Loud, Bold & Unstoppable', tagL: 'calm', tagR: 'chaos' }
  ];
  const ARCHETYPES = {
    soul: { title: 'The Midnight Poet', desc: 'Deep conversations, warm cha, loyal heart — people feel instantly safe around your energy.' },
    glam: { title: 'The Velvet Icon', desc: 'Effortless taste, main-character aura, and the kind of aesthetic elegance everyone secretly admires.' },
    chaos: { title: 'The Certified Legend', desc: 'Zero boring moments, elite humor, chaotic plans — life is literally 10x better whenever you show up.' },
    calm: { title: 'The Quiet Luminary', desc: 'Peaceful confidence, sharp intuition, and silent big wins coming all through 2027.' }
  };
  const swipeDeck = document.getElementById('swipeDeck');
  const archetypeBox = document.getElementById('archetypeResult');
  let swipeIdx = 0;
  const swipeTallies = { soul: 0, glam: 0, chaos: 0, calm: 0 };
  let winningArchetype = ARCHETYPES.soul;

  function renderSwipeDeck() {
    swipeDeck.innerHTML = '';
    if (swipeIdx >= SWIPE_QS.length) {
      swipeDeck.style.display = 'none';
      const topKey = Object.keys(swipeTallies).sort((a, b) => swipeTallies[b] - swipeTallies[a])[0];
      winningArchetype = ARCHETYPES[topKey];
      document.getElementById('archTitle').textContent = winningArchetype.title;
      document.getElementById('archDesc').textContent = winningArchetype.desc;
      archetypeBox.classList.add('show');
      E.burstEmbers(80); E.playCelebrationChord();
      E.earnStamp('swipe', '2027 ARCHETYPE');
      return;
    }
    swipeDeck.style.display = 'block';
    archetypeBox.classList.remove('show');
    const item = SWIPE_QS[swipeIdx];
    const card = document.createElement('div');
    card.className = 'swipe-card';
    card.innerHTML = `
      <div class="swipe-q-num">CARD 0${swipeIdx + 1} / 0${SWIPE_QS.length} · SWIPE OR TAP</div>
      <div class="swipe-q-title">${item.q}</div>
      <div class="swipe-choices">
        <button class="swipe-choice-btn" data-dir="left">← ${item.left}</button>
        <button class="swipe-choice-btn" data-dir="right">${item.right} →</button>
      </div>
    `;
    function pick(dir) {
      swipeTallies[dir === 'left' ? item.tagL : item.tagR]++;
      card.style.transform = `translateX(${dir === 'left' ? -320 : 320}px) rotate(${dir === 'left' ? -16 : 16}deg)`;
      card.style.opacity = '0';
      E.haptic(10); E.playWarmVoice(dir === 'left' ? 493.88 : 587.33, 0.25, 0.06);
      setTimeout(() => { swipeIdx++; renderSwipeDeck(); }, 280);
    }
    card.querySelectorAll('.swipe-choice-btn').forEach(b => b.addEventListener('click', () => pick(b.dataset.dir)));

    let sx = 0, dx = 0, dragging = false;
    card.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      dragging = true; sx = e.clientX; dx = 0; card.classList.add('dragging');
      card.setPointerCapture(e.pointerId);
    });
    card.addEventListener('pointermove', e => {
      if (!dragging) return;
      dx = e.clientX - sx;
      card.style.transform = `translateX(${dx}px) rotate(${(dx * 0.05).toFixed(1)}deg)`;
    });
    card.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false; card.classList.remove('dragging');
      if (Math.abs(dx) > 75) pick(dx < 0 ? 'left' : 'right');
      else card.style.transform = '';
    });
    swipeDeck.appendChild(card);
  }
  renderSwipeDeck();

  document.getElementById('swipeReplayBtn').addEventListener('click', () => {
    swipeIdx = 0; Object.keys(swipeTallies).forEach(k => swipeTallies[k] = 0);
    renderSwipeDeck();
  });
  document.getElementById('saveArchBtn').addEventListener('click', () => {
    E.downloadCardPNG({
      filename: '2027-Birthday-Archetype-Dec29.png',
      kicker: 'DECEMBER 29 · 2027 ICONIC ARCHETYPE',
      title: winningArchetype.title,
      subtitle: winningArchetype.desc,
      lines: ['Certified Main Character Energy', 'Officially Verified on Your Birthday'],
      footerCode: 'DEC 29 EDITION · BIRTHDAY PASSPORT KEEPSAKE'
    });
  });

  /* ------------------------------------------------------------------------
     6. ACT 06 — "OPEN WHEN…" 6-CAPSULE EMOTIONAL VAULT
     ------------------------------------------------------------------------ */
  const CAPSULES = [
    { tag: 'CAPSULE 01', title: 'Open when you feel overwhelmed', body: 'Breathe in slowly. Tumi ekhono obdi tomar shob tough day 100% survive kore ashcho — ei din-tao pass hoye jabe. Nijeke eto pressure dio na, one step at a time. Ami always ekta text dure achi.' },
    { tag: 'CAPSULE 02 · SECRET INSIDE', title: 'Open when you can’t sleep at 2 AM', body: 'Raat 2tar overthinking kokhono true hoy na — oigulo shudhu tired brain-er drama. Phone-ta rakho, ek glass pani khao, ar mone rekho: tomorrow is a fresh canvas. (Psst… Secret Vault Digit #3 is “1” ✨)', clue: true },
    { tag: 'CAPSULE 03', title: 'Open when you miss our random adda', body: 'Drop everything and send me “CHA?” right now. Zero formal planning needed — best therapy session-ta 15 minute-er notice-ei shuru kora jay.' },
    { tag: 'CAPSULE 04', title: 'Open when you doubt yourself', body: 'Jodi tumi nijeke amar chokh diye ekbar dekhte parte, tahole konodin self-doubt korte na. You are smarter, kinder, and way stronger than you give yourself credit for.' },
    { tag: 'CAPSULE 05', title: 'Open on a rainy Dhaka evening', body: 'Janala khule brishtir shobdo shuno, Vinyl Lounge-e giye Rooftop Rain slider-ta on koro, ar ek cup gorom cha nao. You deserve peaceful, slow evenings like this.' },
    { tag: 'CAPSULE 06', title: 'Open when you hit a big win in 2027', body: 'I KNEW IT!! Told you this was your year! Celebrate loudly, take a photo of this exact moment, ar treat-ta kintu amakei age dite hobe!' }
  ];
  const capModal = document.getElementById('capsuleModal');
  const openedCaps = new Set();
  document.querySelectorAll('.capsule-card').forEach(card => {
    card.addEventListener('click', () => {
      const idx = Number(card.getAttribute('data-cap'));
      const c = CAPSULES[idx];
      card.classList.add('opened');
      document.getElementById('capModalTag').textContent = c.tag;
      document.getElementById('capModalTitle').textContent = c.title;
      document.getElementById('capModalBody').textContent = c.body;
      capModal.classList.add('open');
      E.haptic(12); E.playChimePing();
      openedCaps.add(idx);
      if (c.clue) E.unlockClue(3, '1', '2 AM Capsule');
      if (openedCaps.size >= 2) E.earnStamp('capsules', 'OPEN-WHEN CAPSULES');
    });
  });
  document.getElementById('capModalClose').addEventListener('click', () => capModal.classList.remove('open'));
  capModal.addEventListener('click', e => { if (e.target === capModal) capModal.classList.remove('open'); });

  /* ------------------------------------------------------------------------
     7. ACT 07 — 35MM VINTAGE BIRTHDAY PHOTO BOOTH (LIVE FILTERS + PNG SAVE)
     ------------------------------------------------------------------------ */
  const boothCanvas = document.getElementById('boothCanvas');
  const bCtx = boothCanvas.getContext('2d');
  const boothCaption = document.getElementById('boothCaption');
  let boothFilter = 'portra';
  let boothImg = new Image();
  boothImg.crossOrigin = 'anonymous';
  boothImg.onload = renderBooth;
  boothImg.src = 'assets/mem-01-chai.jpg';

  function renderBooth() {
    const W = 720, H = 900;
    boothCanvas.width = W; boothCanvas.height = H;
    // Polaroid ivory-obsidian luxury frame
    bCtx.fillStyle = '#f3ece0';
    bCtx.fillRect(0, 0, W, H);

    // Inner photo crop (cover)
    const px = 42, py = 46, pw = W - 84, ph = 660;
    bCtx.save();
    bCtx.beginPath(); bCtx.rect(px, py, pw, ph); bCtx.clip();

    if (boothImg.complete && boothImg.naturalWidth > 0) {
      const ir = boothImg.naturalWidth / boothImg.naturalHeight;
      const br = pw / ph;
      let dw, dh, dx, dy;
      if (ir > br) { dh = ph; dw = ph * ir; dx = px - (dw - pw) / 2; dy = py; }
      else { dw = pw; dh = pw / ir; dx = px; dy = py - (dh - ph) / 2; }

      if (boothFilter === 'noir') bCtx.filter = 'grayscale(100%) contrast(122%) brightness(95%)';
      else if (boothFilter === 'gold') bCtx.filter = 'sepia(36%) saturate(135%) contrast(108%) brightness(102%)';
      else if (boothFilter === 'rose') bCtx.filter = 'sepia(18%) hue-rotate(-14deg) saturate(122%) contrast(105%)';
      else bCtx.filter = 'contrast(106%) saturate(118%) sepia(12%) brightness(102%)';

      bCtx.drawImage(boothImg, dx, dy, dw, dh);
      bCtx.filter = 'none';
    }

    // Subtle analog warm vignette + orange 35mm film timestamp
    const vig = bCtx.createRadialGradient(W / 2, py + ph / 2, pw * 0.28, W / 2, py + ph / 2, pw * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(12,8,6,0.38)');
    bCtx.fillStyle = vig; bCtx.fillRect(px, py, pw, ph);

    bCtx.fillStyle = 'rgba(255, 138, 56, 0.9)';
    bCtx.font = '600 22px monospace';
    bCtx.textAlign = 'right';
    bCtx.fillText("'26  12  29", px + pw - 20, py + ph - 22);
    bCtx.restore();

    // Bottom Polaroid handwritten editorial caption
    const cap = (boothCaption.value || '').trim() || 'Happy Birthday · Dec 29, 2026';
    bCtx.fillStyle = '#1b1714';
    bCtx.font = 'italic 42px Georgia, serif';
    bCtx.textAlign = 'center';
    bCtx.fillText(cap.slice(0, 34), W / 2, 792);

    bCtx.fillStyle = '#8c765a';
    bCtx.font = '500 15px monospace';
    bCtx.fillText('KODAK PORTRA 400 · BIRTHDAY EDITION', W / 2, 845);
  }

  document.querySelectorAll('[data-booth-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      boothFilter = btn.getAttribute('data-booth-filter');
      document.querySelectorAll('[data-booth-filter]').forEach(b => b.classList.toggle('active', b === btn));
      renderBooth();
    });
  });
  boothCaption.addEventListener('input', renderBooth);

  document.getElementById('boothUpload').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const nextImg = new Image();
      nextImg.onload = () => { boothImg = nextImg; renderBooth(); E.earnStamp('booth', '35MM PHOTO BOOTH'); };
      nextImg.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('boothSaveBtn').addEventListener('click', () => {
    const a = document.createElement('a');
    a.download = 'Birthday-Polaroid-Dec29.png';
    a.href = boothCanvas.toDataURL('image/png');
    a.click();
    E.haptic(18); E.earnStamp('booth', '35MM PHOTO BOOTH');
    E.showToast('35MM BIRTHDAY POLAROID SAVED TO PHONE!');
  });

  /* ------------------------------------------------------------------------
     8. ACT 08 — HI-FI VINYL TURNTABLE + LO-FI AMBIENT MIXER + VISUALIZER
     ------------------------------------------------------------------------ */
  document.getElementById('vinylPlayBtn').addEventListener('click', () => E.setMusicPlaying(!E.isMusicPlaying()));
  document.getElementById('vinylPlatter').addEventListener('click', () => E.setMusicPlaying(!E.isMusicPlaying()));
  document.getElementById('audioToggleBtn').addEventListener('click', () => E.setMusicPlaying(!E.isMusicPlaying()));

  document.querySelectorAll('.track-row').forEach(row => {
    row.addEventListener('click', () => {
      document.querySelectorAll('.track-row').forEach(r => r.classList.toggle('active', r === row));
      E.selectTrack(Number(row.getAttribute('data-track')));
    });
  });

  ['rain', 'vinyl', 'fire'].forEach(kind => {
    const slider = document.getElementById('mix-' + kind);
    const valLbl = document.getElementById('mix-val-' + kind);
    slider.addEventListener('input', () => {
      const v = Number(slider.value);
      valLbl.textContent = v + '%';
      E.setAmbientLevel(kind, v / 100);
    });
  });

  const vizCanvas = document.getElementById('vinylViz');
  const vCtx = vizCanvas.getContext('2d');
  let vizPhase = 0;
  function renderViz() {
    const playing = E.isMusicPlaying();
    vizPhase += playing ? 0.14 : 0.02;
    const w = vizCanvas.width, h = vizCanvas.height;
    vCtx.clearRect(0, 0, w, h);
    const acc = E.getAccentRGB();
    const bars = 18, bw = 3, gap = (w - bars * bw) / (bars - 1);
    for (let i = 0; i < bars; i++) {
      const wave = playing ? 0.25 + 0.75 * Math.abs(Math.sin(vizPhase + i * 0.55) * Math.cos(vizPhase * 0.6 + i * 0.25)) : 0.14;
      const bh = Math.max(3, wave * (h - 4));
      vCtx.fillStyle = `rgba(${Math.round(acc[0])},${Math.round(acc[1])},${Math.round(acc[2])},${playing ? 0.92 : 0.35})`;
      vCtx.fillRect(i * (bw + gap), (h - bh) * 0.5, bw, bh);
    }
    requestAnimationFrame(renderViz);
  }

  /* ------------------------------------------------------------------------
     9. ACT 09 — LETTER, GOLD-LEAF TRUTHS (VAULT DIGIT #4) & 2027 TIME CAPSULE
     ------------------------------------------------------------------------ */
  const stationery = document.getElementById('stationeryCard');
  const sealTrigger = document.getElementById('sealTrigger');
  function openStationery() {
    stationery.classList.add('opened');
    E.burstEmbers(55); E.playChimePing(); E.earnStamp('letter', 'THE BIRTHDAY LETTER');
  }
  sealTrigger.addEventListener('click', openStationery);

  let toasts = 0;
  document.getElementById('toastBtn').addEventListener('click', () => {
    toasts++; document.getElementById('toastLabel').textContent = `Birthday Toast · 0${toasts}`;
    E.burstEmbers(70); E.playChimePing();
  });

  const foilCvs = Array.from(document.querySelectorAll('.foil-cv'));
  const clearedFoils = new Set();
  function drawBrushedFoil(cv) {
    const r = cv.parentElement.getBoundingClientRect();
    if (!r.width) return;
    cv.width = r.width; cv.height = r.height;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    g.addColorStop(0, '#ba9457'); g.addColorStop(0.5, '#eed5a6'); g.addColorStop(1, '#846334');
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < cv.height; y += 3) { ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.05)'; ctx.fillRect(0, y, cv.width, 1); }
    ctx.fillStyle = 'rgba(10, 10, 12, 0.75)'; ctx.font = '500 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cv.getAttribute('data-foil-label') || 'SCRATCH GOLD LEAF', cv.width / 2, cv.height / 2);
  }
  function checkFoils() {
    const n = clearedFoils.size;
    document.getElementById('foilStatus').textContent = n === 4 ? '04 / 04 UNCOVERED · VAULT DIGIT #4 IS “2”' : `0${n} / 04 UNCOVERED`;
    if (n === 4) { E.burstEmbers(75); E.playChimePing(); E.unlockClue(4, '2', 'Gold-Leaf Truths'); }
  }
  function initFoils() {
    foilCvs.forEach((cv, idx) => {
      drawBrushedFoil(cv);
      let down = false, strokes = 0;
      function scratch(cx, cy) {
        if (clearedFoils.has(idx)) return;
        const r = cv.getBoundingClientRect(); const ctx = cv.getContext('2d');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); ctx.arc(cx - r.left, cy - r.top, 24, 0, Math.PI * 2); ctx.fill();
        if (++strokes > 14) {
          const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
          let emp = 0; for (let i = 3; i < d.length; i += 32) if (d[i] === 0) emp++;
          if (emp / (d.length / 32) > 0.38) { clearedFoils.add(idx); cv.classList.add('cleared'); checkFoils(); }
        }
      }
      cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); scratch(e.clientX, e.clientY); });
      cv.addEventListener('pointermove', e => { if (down) scratch(e.clientX, e.clientY); });
      cv.addEventListener('pointerup', () => { down = false; });
    });
  }
  document.getElementById('revealAllFoilBtn').addEventListener('click', () => {
    foilCvs.forEach((cv, i) => { clearedFoils.add(i); cv.classList.add('cleared'); });
    checkFoils();
  });

  // 2027 Time Capsule (saved to localStorage + Downloadable PNG)
  const tcKey = 'bday_2027_timecapsule_v1';
  const tcWord = document.getElementById('tcWord');
  const tcGoal = document.getElementById('tcGoal');
  const tcPromise = document.getElementById('tcPromise');
  const tcSealed = document.getElementById('tcSealedBox');
  let savedCapsule = null;
  try { savedCapsule = JSON.parse(localStorage.getItem(tcKey) || 'null'); } catch (_) {}
  if (savedCapsule) {
    tcWord.value = savedCapsule.word || '';
    tcGoal.value = savedCapsule.goal || '';
    tcPromise.value = savedCapsule.promise || '';
    document.getElementById('tcSummary').textContent = `2027 Word: “${savedCapsule.word}” · Dream: ${savedCapsule.goal}`;
    tcSealed.classList.add('show');
  }

  document.getElementById('sealCapsuleBtn').addEventListener('click', () => {
    savedCapsule = {
      word: (tcWord.value || '').trim() || 'Fearless',
      goal: (tcGoal.value || '').trim() || 'Peace, big milestones & unforgettable memories',
      promise: (tcPromise.value || '').trim() || 'Always choose myself and never dim my light.'
    };
    try { localStorage.setItem(tcKey, JSON.stringify(savedCapsule)); } catch (_) {}
    document.getElementById('tcSummary').textContent = `2027 Word: “${savedCapsule.word}” · Dream: ${savedCapsule.goal}`;
    tcSealed.classList.add('show');
    E.burstEmbers(65); E.playChimePing(); E.earnStamp('capsule2027', '2027 TIME CAPSULE');
  });

  document.getElementById('saveCapsulePngBtn').addEventListener('click', () => {
    const c = savedCapsule || { word: 'Fearless', goal: 'Unforgettable 2027', promise: 'Shine brighter every day.' };
    E.downloadCardPNG({
      filename: '2027-Time-Capsule-Dec29.png',
      kicker: 'SEALED ON DECEMBER 29, 2026 · OPEN DEC 29, 2027',
      title: `2027: ${c.word}`,
      subtitle: 'My Private Birthday Time Capsule',
      lines: [`Dream: ${c.goal}`, `Promise: ${c.promise}`],
      footerCode: 'TIME CAPSULE SEAL #29-12-26'
    });
  });

  /* ------------------------------------------------------------------------
     10. ACT 10 — SECRET MIDNIGHT VAULT (2-9-1-2) & INTERACTIVE FIREWORKS
     ------------------------------------------------------------------------ */
  const dials = [0, 0, 0, 0];
  const dialEls = Array.from(document.querySelectorAll('[data-dial-val]'));
  const vaultUnlocked = document.getElementById('vaultUnlocked');
  const vaultMsg = document.getElementById('vaultMsg');

  function updateDials() {
    dialEls.forEach((el, i) => { el.textContent = String(dials[i]); });
  }
  document.querySelectorAll('[data-dial-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [idx, delta] = btn.getAttribute('data-dial-step').split(',').map(Number);
      dials[idx] = (dials[idx] + delta + 10) % 10;
      updateDials(); E.haptic(8); E.playWarmVoice(360 + dials[idx] * 28, 0.14, 0.045);
    });
  });

  document.getElementById('vaultTryBtn').addEventListener('click', () => {
    if (dials.join('') === '2912') {
      vaultUnlocked.classList.add('show');
      vaultMsg.textContent = 'VAULT UNLOCKED · WELCOME TO THE MIDNIGHT CROWN CHAMBER!';
      E.burstEmbers(140); E.playCelebrationChord(); E.haptic([30, 40, 60]);
      launchGrandFireworkShow();
    } else {
      vaultMsg.textContent = 'NOT QUITE — HINT: THINK OF TODAY’S DATE (DD-MM) OR CHECK YOUR 4 CLUES!';
      E.playWarmVoice(170, 0.25, 0.06); E.haptic(40);
    }
  });

  document.getElementById('vaultHintBtn').addEventListener('click', () => {
    vaultMsg.textContent = 'CLUE: 29 DECEMBER → TRY 2 - 9 - 1 - 2!';
  });

  // --- INTERACTIVE FIREWORKS CONDUCTOR ---
  const fwCanvas = document.getElementById('fireworksCanvas');
  const fwCtx = fwCanvas.getContext('2d');
  let fwRockets = [], fwParticles = [];
  const FW_PALETTES = [
    ['#fae2b6', '#e2be7d', '#ffffff'],
    ['#ffbfd1', '#e38ca6', '#fae2b6'],
    ['#a7d8ff', '#fae2b6', '#ffffff'],
    ['#ffd166', '#ff8fab', '#c8b6ff']
  ];

  function resizeFireworks() {
    const r = fwCanvas.parentElement.getBoundingClientRect();
    fwCanvas.width = Math.max(1, r.width);
    fwCanvas.height = Math.max(1, r.height);
  }

  function explodeFirework(x, y, style = 'burst') {
    const pal = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    const count = style === 'heart' ? 54 : 68;
    E.playFireworkPop(); E.haptic(14);
    for (let i = 0; i < count; i++) {
      let vx, vy;
      if (style === 'heart') {
        const t = (i / count) * Math.PI * 2;
        vx = (16 * Math.pow(Math.sin(t), 3)) * 0.22;
        vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.22;
      } else if (style === 'ring') {
        const a = (i / count) * Math.PI * 2;
        vx = Math.cos(a) * 3.8; vy = Math.sin(a) * 3.8;
      } else {
        const a = Math.random() * Math.PI * 2;
        const sp = Math.random() * 4.4 + 1.1;
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp;
      }
      fwParticles.push({ x, y, vx, vy, r: Math.random() * 2.2 + 1, life: 1, decay: Math.random() * 0.014 + 0.01, color: pal[i % pal.length] });
    }
  }

  function launchFirework(targetX, targetY) {
    const w = fwCanvas.width, h = fwCanvas.height;
    const tx = targetX ?? (w * (0.18 + Math.random() * 0.64));
    const ty = targetY ?? (h * (0.16 + Math.random() * 0.42));
    const styles = ['burst', 'burst', 'ring', 'heart'];
    fwRockets.push({ x: tx + (Math.random() - 0.5) * 60, y: h + 10, tx, ty, style: styles[Math.floor(Math.random() * styles.length)] });
  }

  function launchGrandFireworkShow() {
    for (let i = 0; i < 16; i++) {
      setTimeout(() => launchFirework(), i * 420);
    }
  }

  function loopFireworks() {
    const w = fwCanvas.width, h = fwCanvas.height;
    fwCtx.fillStyle = 'rgba(6, 7, 16, 0.2)';
    fwCtx.fillRect(0, 0, w, h);

    for (let i = fwRockets.length - 1; i >= 0; i--) {
      const r = fwRockets[i];
      r.x += (r.tx - r.x) * 0.12;
      r.y += (r.ty - r.y) * 0.12;
      fwCtx.fillStyle = '#fae2b6';
      fwCtx.beginPath(); fwCtx.arc(r.x, r.y, 2.5, 0, Math.PI * 2); fwCtx.fill();
      if (Math.hypot(r.tx - r.x, r.ty - r.y) < 12) {
        explodeFirework(r.tx, r.ty, r.style);
        fwRockets.splice(i, 1);
      }
    }

    fwParticles = fwParticles.filter(p => p.life > 0.02);
    for (const p of fwParticles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.042; p.vx *= 0.985; p.life -= p.decay;
      fwCtx.save();
      fwCtx.globalAlpha = Math.max(0, p.life);
      fwCtx.fillStyle = p.color;
      fwCtx.shadowColor = p.color; fwCtx.shadowBlur = 10;
      fwCtx.beginPath(); fwCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fwCtx.fill();
      fwCtx.restore();
    }
    requestAnimationFrame(loopFireworks);
  }

  fwCanvas.addEventListener('pointerdown', e => {
    const r = fwCanvas.getBoundingClientRect();
    launchFirework(e.clientX - r.left, e.clientY - r.top);
  });
  document.getElementById('grandShowBtn').addEventListener('click', () => {
    launchGrandFireworkShow();
    E.playCelebrationChord();
  });

  /* ------------------------------------------------------------------------
     RESIZE & LAUNCH LOOPS
     ------------------------------------------------------------------------ */
  function resizeAllWorlds() {
    resizeFlameCanvas();
    init3DSky();
    resizeArcade();
    resizeConstCanvas();
    resizeFireworks();
    foilCvs.forEach((cv, i) => { if (!clearedFoils.has(i)) drawBrushedFoil(cv); });
  }

  window.addEventListener('resize', resizeAllWorlds);
  resizeAllWorlds();
  renderCakeFlames();
  render3DSky();
  requestAnimationFrame(loopArcade);
  renderViz();
  loopFireworks();
  setTimeout(initFoils, 180);
})();
