/* ==========================================================================
   js/rainnight.js — Endless Rainy Cold December Night Engine (30 Scenarios)
   Ultra-lightweight offscreen-buffered procedural diorama + 1-pass cold rain
   Designed to play across the entire 3m 57s runtime of "Tumi" by Level Five
   at silky-smooth zero-lag mobile performance (dpr=1, ~30fps anime cadence).
   ========================================================================== */

window.RainNight = (() => {
  'use strict';

  const SCENARIOS = [
    { time: '12:00 AM', title: 'DEC 29 BEGINS', line: 'December 29 arrives quietly — just cold rain and a whole new year ahead.', kind: 'window', sky: ['#070b18', '#101b36', '#1b2c4e'], accent: '#dce7ff', warm: '#ffd599', rain: 0.85 },
    { time: '12:08 AM', title: 'ROOFTOP UNDER TIN SHED', line: 'Chhad-er kinaray dariye brishti dekha — thanda batash ar shob chinta chup.', kind: 'rooftop', sky: ['#080c19', '#121e38', '#1f2d4b'], accent: '#8cb4ff', warm: '#ffb464', rain: 1.0 },
    { time: '12:16 AM', title: 'TONG CHAI STALL AT MIDNIGHT', line: 'Ek cup gorom cha, plastic-er chhauni, ar rasta bhija thanda raat.', kind: 'stall', sky: ['#070a15', '#11192e', '#1a243d'], accent: '#7aa2df', warm: '#ffb25b', rain: 0.9 },
    { time: '12:24 AM', title: 'EMPTY SODIUM STREETLAMP', line: 'Shob shobdo theme geche — shudhu lamp-post er niche brishtir fota.', kind: 'lamp', sky: ['#060a14', '#0e172c', '#182540'], accent: '#88a8e6', warm: '#ffa94d', rain: 0.95 },
    { time: '12:32 AM', title: 'LAST BUS WINDOW SEAT', line: 'Janala-r kache matha rekhe gaan shona — baire shob alo jhapsha.', kind: 'bus', sky: ['#070b17', '#111b33', '#1c2845'], accent: '#64aeea', warm: '#ffb25b', rain: 1.0 },
    { time: '12:40 AM', title: 'RAINY OVERBRIDGE', line: 'Niche gari-r alo chole jacche, upore thanda kuasha ar nirobota.', kind: 'bridge', sky: ['#060914', '#10182f', '#1b2644'], accent: '#e8577b', warm: '#ffc478', rain: 0.9 },
    { time: '12:48 AM', title: 'BALCONY FAIRY LIGHTS', line: 'Balkoni-te jhulano choto alo-gula brishtir raate aro sundor lage.', kind: 'balcony', sky: ['#080c1a', '#131f3b', '#202e50'], accent: '#ffd9a0', warm: '#ffb25b', rain: 0.78 },
    { time: '12:56 AM', title: 'MISTY RIVER GHAT', line: 'Nodi-r pare kuasha — ekta choto boat-er alo dure jholmol kortese.', kind: 'pier', sky: ['#060b17', '#0f1c34', '#182d4a'], accent: '#9bc4f2', warm: '#ffca80', rain: 0.8 },
    { time: '01:05 AM', title: 'MIDNIGHT TRAIN PLATFORM', line: 'Khali station, thanda loha, ar dure kono train-er halka shobdo.', kind: 'station', sky: ['#070a15', '#10172b', '#1b243e'], accent: '#7da5e8', warm: '#ffd089', rain: 0.88 },
    { time: '01:14 AM', title: 'OLD BOOKSHOP WINDOW', line: 'Baire borof thanda brishti, bhitore purono boi-er shanto alo.', kind: 'cafe', sky: ['#080a16', '#131a30', '#1d2642'], accent: '#8ca9e0', warm: '#ffb969', rain: 0.82 },
    { time: '01:22 AM', title: 'WET ASPHALT PUDDLE MIRROR', line: 'Bhija rastay alor chhaya — protita brishtir fotay notun ring.', kind: 'puddle', sky: ['#060914', '#111831', '#1c2544'], accent: '#e8577b', warm: '#64aeea', rain: 1.0 },
    { time: '01:30 AM', title: 'HILLTOP PINE FOREST IN FOG', line: 'Pahar-er kuashay dhaka gach-pala — nishshobdo ek December raat.', kind: 'forest', sky: ['#050a14', '#0c1b2e', '#152e45'], accent: '#a8d0ee', warm: '#dceeff', rain: 0.85 },
    { time: '01:38 AM', title: 'LONE LIGHTHOUSE IN DRIZZLE', line: 'Andhokar jotoi boro hok, dure ekta alo shobshomoy rasta dekhay.', kind: 'lighthouse', sky: ['#050914', '#0d1930', '#172b48'], accent: '#cfe4ff', warm: '#ffe2a6', rain: 0.9 },
    { time: '01:46 AM', title: 'QUIET COFFEE CORNER', line: 'Halka gorom mug, bhire-hin cafe, ar headphone-e priyo gaan.', kind: 'cafe', sky: ['#090b17', '#161b30', '#232842'], accent: '#ffd39b', warm: '#ffaa55', rain: 0.72 },
    { time: '01:54 AM', title: 'NEON RAINY ALLEYWAY', line: 'Choto goli-r bhija path — shob kichu ekta cinema frame-er moto.', kind: 'alley', sky: ['#070916', '#141732', '#231f42'], accent: '#e8577b', warm: '#64aeea', rain: 0.96 },
    { time: '02:02 AM', title: 'SKY LANTERNS IN MIST', line: 'Megh-er majhe vese jawa kichu choto wish — shob shotti hok 2027-e.', kind: 'lanterns', sky: ['#070a18', '#121936', '#1e274b'], accent: '#ffcf86', warm: '#ff9d4d', rain: 0.55 },
    { time: '02:10 AM', title: 'BRIDGE OVER STILL WATER', line: 'Boro bridge-er alo-gula panite pore aro shanto lagteche.', kind: 'waterbridge', sky: ['#060a16', '#0f1a34', '#192b4c'], accent: '#8cbef0', warm: '#ffc470', rain: 0.76 },
    { time: '02:18 AM', title: 'SLEEPING CITY SKYLINE', line: 'Puro shohor ghumiye geche, shudhu koyekta janala ekhono jege ase.', kind: 'skyline', sky: ['#070b18', '#111a34', '#1b2747'], accent: '#95b6eb', warm: '#ffcb7d', rain: 0.82 },
    { time: '02:26 AM', title: 'DESK LAMP & OPEN JOURNAL', line: 'Overthinking-gula khata-y rekhe dao — ajker raat shudhu shantir.', kind: 'desk', sky: ['#080a16', '#12182d', '#1c233d'], accent: '#9eb6e6', warm: '#ffb866', rain: 0.7 },
    { time: '02:34 AM', title: 'PARK BENCH UNDER TREES', line: 'Bheja pata-r niche shanto bench — kono tara nei, kono chap nei.', kind: 'park', sky: ['#060a15', '#0e192f', '#172943'], accent: '#9bc4e8', warm: '#ffe0a3', rain: 0.88 },
    { time: '02:42 AM', title: 'WINDOW CONDENSATION & MOON', line: 'Kach-er gaye jome thaka fota-gula dhire dhire niche goriye pore.', kind: 'window', sky: ['#060b19', '#0e1c3a', '#182f57'], accent: '#e2ecff', warm: '#9ec4ff', rain: 0.92 },
    { time: '02:50 AM', title: 'DISTANT WINTER CLOUDS', line: 'Dure halka megh-er alo — bhitore kintu ekdom safe ar warm.', kind: 'storm', sky: ['#050814', '#0e152c', '#1c2748'], accent: '#c5dcff', warm: '#8eaef2', rain: 1.0 },
    { time: '02:58 AM', title: 'QUIET ARCHED WINDOW', line: 'Shobcheye shanto jayga-gula kokhono halla kore na.', kind: 'arch', sky: ['#070b18', '#111c37', '#1d2b4c'], accent: '#b7cff7', warm: '#ffd18c', rain: 0.74 },
    { time: '03:06 AM', title: 'FERRY DECK AT 3 AM', line: 'Raat 3tay nodi-r thanda hawa — matha ekdom halka hoye jay.', kind: 'pier', sky: ['#050a16', '#0c1831', '#152a48'], accent: '#8db8ee', warm: '#ffbe6b', rain: 0.85 },
    { time: '03:15 AM', title: 'RICKSHAW HOOD IN THE RAIN', line: 'Hood tana rickshaw, bhija rasta, ar thanda December-er batash.', kind: 'rickshaw', sky: ['#070915', '#12182f', '#1d2442'], accent: '#e8577b', warm: '#ffba66', rain: 0.95 },
    { time: '03:24 AM', title: 'BLOSSOM BRANCH IN DRIZZLE', line: 'Thanda brishtir majheo kichu phul nijer moto kore fote thake 🌸', kind: 'blossom', sky: ['#080a18', '#151936', '#25244a'], accent: '#ff9ab5', warm: '#ffd9e4', rain: 0.68 },
    { time: '03:33 AM', title: 'MOONLIGHT THROUGH CLOUDS', line: 'Megh shorle abar chad dekha jay — bhalo din shobshomoy fire ashe.', kind: 'moonclouds', sky: ['#060b19', '#101d3c', '#1c3159'], accent: '#eef4ff', warm: '#b8d1ff', rain: 0.58 },
    { time: '03:42 AM', title: 'WARM PORCH LIGHT WAITING', line: 'Jotoi raat hok, pashe thakar moto ekta alo thaklei jothestho.', kind: 'porch', sky: ['#070a16', '#111a31', '#1b2642'], accent: '#9bb8e8', warm: '#ffb45c', rain: 0.72 },
    { time: '03:50 AM', title: 'FIRST HINT OF PRE-DAWN', line: 'Raat sesh hobar age akash-ta shobcheye shanto rong dhore.', kind: 'skyline', sky: ['#0b1024', '#1b2447', '#353a66'], accent: '#d8b7e8', warm: '#ffba7a', rain: 0.48 },
    { time: 'DEC 29 · 🌸', title: 'HAPPY BIRTHDAY, LIMU 🌸', line: 'Whole song done, whole year ahead — stay soft, stay peaceful. — Nobel', kind: 'dawnblossom', sky: ['#121329', '#252246', '#46355a'], accent: '#ffacc3', warm: '#ffd89e', rain: 0.36 }
  ];

  // Cross-verified millisecond-aligned lyrics for assets/tumi.mp3 (Level Five - Tumi, trimmed -1.45s)
  const LYRICS = [
    { s: 0.0,   e: 30.0,  bn: '♪   ·   ·   ·   ♪', en: 'Tumi — Level Five · acoustic guitar & cold rain', inst: true },
    { s: 30.0,  e: 37.2,  bn: 'তুমি সামনে নেই, তাও তুমি ভাসো', en: 'Tumi shamne nei, tao tumi bhasho' },
    { s: 37.2,  e: 44.8,  bn: '♪   ·   ·   ·', en: 'soft chords in the December rain…', inst: true },
    { s: 44.8,  e: 52.8,  bn: 'মনের মাঝে লুকিয়ে একটুখানি হাসো', en: 'Moner majhe lukiye ektukhani hasho' },
    { s: 52.8,  e: 60.2,  bn: '♪   ·   ·   ·', en: 'quiet midnight breeze outside…', inst: true },
    { s: 60.2,  e: 64.1,  bn: 'স্বপ্নে আমার তোমার ছবি', en: 'Shopne amar tomar chhobi' },
    { s: 64.1,  e: 67.8,  bn: 'চুপটি করে আসে', en: 'Chupti kore ashe' },
    { s: 67.8,  e: 71.5,  bn: 'সকাল থেকে রাতের শেষে', en: 'Shokal theke rater sheshe' },
    { s: 71.5,  e: 76.6,  bn: 'থাকো আমার পাশে', en: 'Thako amar pashe' },
    { s: 76.6,  e: 84.0,  bn: 'তা তা তা তারারা… তারারা…', en: 'Ta ta ta tarara… tarara…' },
    { s: 84.0,  e: 88.0,  bn: 'রারা রারা রারা রারারা…', en: 'Rara rara rara rarara…' },
    { s: 88.0,  e: 95.2,  bn: 'তা তা তা তারারা… তারারা…', en: 'Ta ta ta tarara… tarara…' },
    { s: 95.2,  e: 106.6, bn: 'রারা রারা রারা রারারা…', en: 'Rara rara rara rarara…' },
    { s: 106.6, e: 121.0, bn: '♪   electric guitar solo   ♪', en: 'raindrops racing down the midnight glass…', inst: true },
    { s: 121.0, e: 138.3, bn: '♪   synth & cold wind   ♪', en: 'breathe easy, Limu — Dec 29 is yours 🌸', inst: true },
    { s: 138.3, e: 145.8, bn: 'প্রতি রাতে আমাদের কথা বলা', en: 'Proti rate amader kotha bola' },
    { s: 145.8, e: 153.5, bn: 'তোমার সাথে হাজারো গল্প লেখা', en: 'Tomar shathe hajaro golpo lekha' },
    { s: 153.5, e: 161.1, bn: 'আমাদের আঙুলে জোট বাঁধা', en: 'Amader angule jot badha' },
    { s: 161.1, e: 169.0, bn: 'আমাদের ভালো লাগা…', en: 'Amader bhalo laga…' },
    { s: 169.0, e: 180.7, bn: '♪   ·   ·   ·   ♪', en: 'warm lights reflecting on the wet street…', inst: true },
    { s: 180.7, e: 184.4, bn: 'আলো জ্বলে, আলো জ্বলে', en: 'Alo jole, alo jole' },
    { s: 184.4, e: 188.4, bn: 'আমার মনে, আমার মনে', en: 'Amar mone, amar mone' },
    { s: 188.4, e: 195.6, bn: 'তোমার ছবি চোখের সামনে এসে ভাসে', en: 'Tomar chhobi chokher shamne eshe bhashe' },
    { s: 195.6, e: 199.5, bn: 'বৃষ্টি পড়ে, বৃষ্টি পড়ে', en: 'Brishti pore, brishti pore' },
    { s: 199.5, e: 203.1, bn: 'ঠোঁটের মাঝে গল্প জমে', en: 'Thoter majhe golpo jome' },
    { s: 203.1, e: 208.5, bn: 'তোমায় আমি খুঁজি সারাক্ষণ', en: 'Tomay ami khuji sharakkhon' },
    { s: 208.5, e: 212.5, bn: 'এই আমার মন…', en: 'Ei amar mon…' },
    { s: 212.5, e: 216.5, bn: 'এই আমার মন…', en: 'Ei amar mon…' },
    { s: 216.5, e: 221.2, bn: 'এই আমার মন…', en: 'Ei amar mon…' },
    { s: 221.2, e: 225.1, bn: '♪   ·   ·   ·', en: 'quiet cold December night…', inst: true },
    { s: 225.1, e: 232.0, bn: 'তুমি…', en: 'Tumi…' },
    { s: 232.0, e: 245.0, bn: 'শুভ জন্মদিন, লিমু 🌸', en: 'Happy Birthday, Limu — stay peaceful always. — Nobel' }
  ];

  const SCENE_MS = 7900; // 30 × 7.9s = 237s exact match for "Tumi" runtime!
  const FADE_MS = 1100;

  let cv = null, cx = null, W = 0, H = 0, dpr = 1;
  let bgBuf = null, prevBuf = null;
  let running = false, autoPlay = true, rafId = 0, lastTs = 0, lastDraw = 0;
  let idx = 0, sceneAge = 0, fadeT = 1;
  let drops = [], ripples = [], glints = [];
  let onSceneCb = null;

  function mkBuf(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    return c;
  }

  function initParticles() {
    drops = [];
    const nDrops = W < 760 ? 44 : 68;
    for (let i = 0; i < nDrops; i++) {
      drops.push({
        x: Math.random() * (W + 120) - 40,
        y: Math.random() * H,
        len: 12 + Math.random() * 18,
        vy: 360 + Math.random() * 240,
        vx: -58 - Math.random() * 28,
        a: 0.16 + Math.random() * 0.24
      });
    }
    ripples = [];
    for (let i = 0; i < 9; i++) {
      ripples.push({
        x: W * (0.1 + Math.random() * 0.8),
        y: H * (0.72 + Math.random() * 0.16),
        r: Math.random() * 18,
        max: 14 + Math.random() * 16
      });
    }
    glints = [];
    for (let i = 0; i < 12; i++) {
      glints.push({
        x: Math.random() * W,
        y: H * (0.12 + Math.random() * 0.56),
        r: 1.2 + Math.random() * 2.2,
        ph: Math.random() * Math.PI * 2,
        sp: 0.6 + Math.random() * 1.1
      });
    }
  }

  function drawGlow(g, x, y, r, color, alpha) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /* ---- Procedural Atmospheric Backdrop Painter (Runs ONLY ONCE per 8s scene!) ---- */
  function paintBackdrop(buf, sc, seed) {
    const g = buf.getContext('2d');
    const w = buf.width, h = buf.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);

    // 1. Rich cold midnight sky gradient
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, sc.sky[0]);
    sky.addColorStop(0.55, sc.sky[1]);
    sky.addColorStop(1, sc.sky[2]);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Deterministic mini RNG for crisp consistent buildings/trees/stars
    let s = (seed + 1) * 9301 + 49297;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // Soft distant horizon mist glow
    drawGlow(g, w * 0.5, h * 0.62, Math.max(w, h) * 0.45, sc.accent, 0.14);

    // Subtle high mist stars (for open sky scenes)
    if (sc.kind === 'moonclouds' || sc.kind === 'forest' || sc.kind === 'lanterns' || sc.kind === 'dawnblossom' || sc.kind === 'window') {
      g.fillStyle = '#eef4ff';
      for (let i = 0; i < 24; i++) {
        g.globalAlpha = 0.15 + rnd() * 0.45;
        g.beginPath();
        g.arc(rnd() * w, rnd() * h * 0.44, 0.7 + rnd() * 1.1, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    const hy = h * 0.64; // horizon line above the bottom dock

    if (sc.kind === 'window' || sc.kind === 'arch') {
      // Pale glowing moon outside the rainy glass
      const mx = w * 0.36, my = h * 0.27;
      drawGlow(g, mx, my, Math.min(w, h) * 0.22, sc.accent, 0.32);
      g.fillStyle = '#eef4ff';
      g.globalAlpha = 0.88;
      g.beginPath(); g.arc(mx, my, 20, 0, Math.PI * 2); g.fill();
      g.fillStyle = sc.sky[1];
      g.beginPath(); g.arc(mx + 8, my - 5, 17, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      // Distant blurred city lights below
      for (let i = 0; i < 16; i++) {
        drawGlow(g, w * (0.08 + rnd() * 0.84), h * (0.56 + rnd() * 0.18), 8 + rnd() * 18, i % 3 === 0 ? sc.warm : sc.accent, 0.22);
      }
      // Window frame silhouette
      g.strokeStyle = '#070a14';
      g.lineWidth = Math.max(10, w * 0.028);
      if (sc.kind === 'arch') {
        g.beginPath();
        g.moveTo(w * 0.16, h * 0.85);
        g.lineTo(w * 0.16, h * 0.32);
        g.arc(w * 0.5, h * 0.32, w * 0.34, Math.PI, 0);
        g.lineTo(w * 0.84, h * 0.85);
        g.stroke();
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(w * 0.5, h * 0.08); g.lineTo(w * 0.5, h * 0.85); g.moveTo(w * 0.16, h * 0.48); g.lineTo(w * 0.84, h * 0.48); g.stroke();
      } else {
        g.strokeRect(w * 0.09, h * 0.12, w * 0.82, h * 0.62);
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(w * 0.5, h * 0.12); g.lineTo(w * 0.5, h * 0.74);
        g.moveTo(w * 0.09, h * 0.43); g.lineTo(w * 0.91, h * 0.43);
        g.stroke();
      }
    } else if (sc.kind === 'rooftop' || sc.kind === 'balcony' || sc.kind === 'porch') {
      // Distant dark rooftops + glowing apartment dots
      g.fillStyle = '#0b1020';
      for (let x = 0; x < w; x += 42) {
        const bh = 60 + rnd() * 110;
        g.fillRect(x, hy - bh, 44, bh + h * 0.4);
        for (let wy = hy - bh + 12; wy < hy - 14; wy += 18) {
          if (rnd() > 0.68) {
            g.fillStyle = rnd() > 0.4 ? sc.warm : '#9ec4ff';
            g.globalAlpha = 0.55;
            g.fillRect(x + 8 + Math.floor(rnd() * 20), wy, 6, 8);
            g.globalAlpha = 1;
            g.fillStyle = '#0b1020';
          }
        }
      }
      // Foreground parapet / balcony railing or porch light
      if (sc.kind === 'balcony') {
        g.strokeStyle = '#14192a'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(0, hy + 18); g.lineTo(w, hy + 18); g.stroke();
        for (let rx = 18; rx < w; rx += 26) {
          g.beginPath(); g.moveTo(rx, hy + 18); g.lineTo(rx, h); g.stroke();
        }
        // Hanging warm fairy bulbs along top
        g.strokeStyle = '#252c44'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(0, h * 0.17); g.quadraticCurveTo(w * 0.5, h * 0.25, w, h * 0.17); g.stroke();
        for (let i = 1; i <= 8; i++) {
          const t = i / 9, bx = w * t, by = h * (0.17 + 0.32 * t * (1 - t));
          drawGlow(g, bx, by + 6, 22, sc.warm, 0.42);
          g.fillStyle = '#fff1d6'; g.beginPath(); g.arc(bx, by + 6, 3.2, 0, Math.PI * 2); g.fill();
        }
      } else if (sc.kind === 'porch') {
        g.fillStyle = '#080c17';
        g.beginPath(); g.moveTo(w * 0.18, hy + 30); g.lineTo(w * 0.18, hy - 70); g.lineTo(w * 0.5, hy - 115); g.lineTo(w * 0.82, hy - 70); g.lineTo(w * 0.82, hy + 30); g.closePath(); g.fill();
        drawGlow(g, w * 0.5, hy - 35, 95, sc.warm, 0.45);
        g.fillStyle = '#ffe5b2'; g.fillRect(w * 0.44, hy - 55, w * 0.12, 46);
      } else {
        // Rooftop tin shed overhang + parapet + warm doorway light
        g.fillStyle = '#070a14';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.72, 0); g.lineTo(w * 0.55, h * 0.19); g.lineTo(0, h * 0.14); g.closePath(); g.fill();
        g.fillRect(0, hy + 12, w, h - hy);
        drawGlow(g, w * 0.18, hy - 22, 75, sc.warm, 0.38);
      }
    } else if (sc.kind === 'stall' || sc.kind === 'cafe' || sc.kind === 'desk') {
      // Cozy warm glowing tungsten focal interior against cold indigo rain
      const fx = w * 0.5, fy = h * 0.46;
      drawGlow(g, fx, fy, Math.min(w, h) * 0.36, sc.warm, 0.42);
      g.fillStyle = '#0a0e1b';
      g.fillRect(0, hy + 20, w, h - hy);
      // Warm glass / awning frame
      g.fillStyle = 'rgba(255, 184, 102, 0.16)';
      g.fillRect(w * 0.18, h * 0.28, w * 0.64, h * 0.36);
      g.strokeStyle = '#1b2136'; g.lineWidth = 5;
      g.strokeRect(w * 0.18, h * 0.28, w * 0.64, h * 0.36);
      // Hanging warm bulb / lamp
      g.strokeStyle = '#2c3044'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(fx, h * 0.16); g.lineTo(fx, h * 0.33); g.stroke();
      drawGlow(g, fx, h * 0.35, 34, '#fff1d6', 0.62);
      g.fillStyle = '#fff5df'; g.beginPath(); g.arc(fx, h * 0.35, 5, 0, Math.PI * 2); g.fill();
      // Silhouetted mug on counter
      g.fillStyle = '#141724';
      g.fillRect(fx - 12, h * 0.54, 24, 22);
      g.strokeStyle = 'rgba(255, 241, 214, 0.38)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(fx - 4, h * 0.51); g.quadraticCurveTo(fx - 9, h * 0.45, fx - 2, h * 0.41); g.stroke();
      g.beginPath(); g.moveTo(fx + 5, h * 0.51); g.quadraticCurveTo(fx + 10, h * 0.46, fx + 4, h * 0.42); g.stroke();
    } else if (sc.kind === 'lamp' || sc.kind === 'park' || sc.kind === 'alley') {
      // Wet road / alley floor
      const rd = g.createLinearGradient(0, hy, 0, h);
      rd.addColorStop(0, '#090e1c'); rd.addColorStop(1, '#04060d');
      g.fillStyle = rd; g.fillRect(0, hy, w, h - hy);
      if (sc.kind === 'alley') {
        g.fillStyle = '#070a15';
        g.fillRect(0, 0, w * 0.24, hy + 20);
        g.fillRect(w * 0.76, 0, w * 0.24, hy + 20);
        drawGlow(g, w * 0.26, h * 0.34, 62, sc.accent, 0.45);
        drawGlow(g, w * 0.74, h * 0.42, 68, sc.warm, 0.42);
        // Wet neon road reflections
        drawGlow(g, w * 0.32, hy + 38, 52, sc.accent, 0.25);
        drawGlow(g, w * 0.68, hy + 48, 56, sc.warm, 0.22);
      } else {
        const lx = w * 0.64, ly = h * 0.25;
        g.strokeStyle = '#1b2236'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(lx + 34, hy + 28); g.lineTo(lx + 34, ly); g.quadraticCurveTo(lx + 34, ly - 16, lx, ly - 12); g.stroke();
        // Volumetric light cone
        const cone = g.createLinearGradient(lx, ly, lx, hy + 35);
        cone.addColorStop(0, 'rgba(255, 198, 120, 0.38)');
        cone.addColorStop(1, 'rgba(255, 178, 91, 0)');
        g.fillStyle = cone;
        g.beginPath(); g.moveTo(lx - 10, ly); g.lineTo(lx + 10, ly); g.lineTo(lx + 96, hy + 35); g.lineTo(lx - 96, hy + 35); g.closePath(); g.fill();
        drawGlow(g, lx, ly, 30, sc.warm, 0.7);
        drawGlow(g, lx, hy + 26, 70, sc.warm, 0.22);
        if (sc.kind === 'park') {
          g.fillStyle = '#080c17';
          g.fillRect(w * 0.22, hy - 14, 88, 7);
          g.fillRect(w * 0.22, hy - 26, 88, 6);
          g.fillRect(w * 0.26, hy - 14, 5, 22);
          g.fillRect(w * 0.22 + 78, hy - 14, 5, 22);
        }
      }
    } else if (sc.kind === 'bus' || sc.kind === 'rickshaw' || sc.kind === 'station') {
      // Passing wet traffic bokeh lights & silhouettes
      for (let i = 0; i < 20; i++) {
        const bx = rnd() * w, by = h * (0.28 + rnd() * 0.42);
        const col = i % 3 === 0 ? '#e8577b' : (i % 2 === 0 ? sc.warm : sc.accent);
        drawGlow(g, bx, by, 14 + rnd() * 28, col, 0.34);
      }
      g.fillStyle = '#070a14';
      if (sc.kind === 'rickshaw') {
        // Curved rickshaw hood silhouette framing the wet street
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * 0.45);
        g.quadraticCurveTo(w * 0.88, h * 0.14, w * 0.5, h * 0.12);
        g.quadraticCurveTo(w * 0.12, h * 0.14, 0, h * 0.45);
        g.closePath(); g.fill();
      } else if (sc.kind === 'station') {
        // Perspective railway tracks converging to horizon
        g.fillRect(0, hy + 6, w, h - hy);
        g.strokeStyle = '#334061'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(w * 0.48, hy); g.lineTo(w * 0.14, h); g.moveTo(w * 0.52, hy); g.lineTo(w * 0.86, h); g.stroke();
        drawGlow(g, w * 0.32, hy - 48, 36, sc.warm, 0.55);
        drawGlow(g, w * 0.68, hy - 48, 36, sc.warm, 0.55);
      } else {
        // Bus window pillar frame
        g.fillRect(0, 0, w, h * 0.1);
        g.fillRect(0, h * 0.68, w, h * 0.32);
        g.fillRect(w * 0.68, h * 0.1, 14, h * 0.58);
      }
    } else if (sc.kind === 'pier' || sc.kind === 'waterbridge' || sc.kind === 'lighthouse') {
      // Calm night water horizon with shimmering reflections
      const wt = g.createLinearGradient(0, hy, 0, h);
      wt.addColorStop(0, '#0a1529'); wt.addColorStop(1, '#040812');
      g.fillStyle = wt; g.fillRect(0, hy, w, h - hy);
      if (sc.kind === 'waterbridge') {
        g.strokeStyle = '#18233c'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, hy - 14); g.lineTo(w, hy - 14); g.stroke();
        for (let i = 1; i <= 7; i++) {
          const lx = (w * i) / 8;
          drawGlow(g, lx, hy - 22, 16, sc.warm, 0.55);
          drawGlow(g, lx, hy + 24, 18, sc.warm, 0.22);
        }
      } else if (sc.kind === 'lighthouse') {
        // Rocky cliff + lighthouse tower
        g.fillStyle = '#070b15';
        g.beginPath(); g.moveTo(w * 0.58, hy + 10); g.lineTo(w * 0.72, hy - 35); g.lineTo(w, hy - 20); g.lineTo(w, hy + 20); g.closePath(); g.fill();
        g.fillStyle = '#1a243b';
        g.beginPath(); g.moveTo(w * 0.74, hy - 32); g.lineTo(w * 0.78, hy - 110); g.lineTo(w * 0.83, hy - 110); g.lineTo(w * 0.87, hy - 32); g.closePath(); g.fill();
        drawGlow(g, w * 0.805, hy - 114, 48, sc.warm, 0.65);
      } else {
        // Wooden ghat pier + distant glowing boat
        g.fillStyle = '#080d18';
        g.beginPath(); g.moveTo(w * 0.36, hy + 2); g.lineTo(w * 0.64, hy + 2); g.lineTo(w * 0.86, h); g.lineTo(w * 0.14, h); g.closePath(); g.fill();
        drawGlow(g, w * 0.24, hy - 6, 30, sc.warm, 0.45);
        drawGlow(g, w * 0.24, hy + 18, 26, sc.warm, 0.2);
      }
    } else if (sc.kind === 'forest' || sc.kind === 'moonclouds' || sc.kind === 'storm') {
      // Layered misty pine hills / dramatic clouds
      if (sc.kind === 'moonclouds') {
        drawGlow(g, w * 0.5, h * 0.3, 95, sc.accent, 0.36);
        g.fillStyle = '#f2f6ff'; g.beginPath(); g.arc(w * 0.5, h * 0.3, 24, 0, Math.PI * 2); g.fill();
      }
      // Misty rolling hills
      for (let layer = 0; layer < 3; layer++) {
        g.fillStyle = layer === 0 ? '#0d1930' : layer === 1 ? '#091224' : '#050a15';
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w + 30; x += 28) {
          const y = hy - 30 + layer * 28 + Math.sin(x * 0.014 + layer * 2 + seed) * 22;
          g.lineTo(x, y);
        }
        g.lineTo(w, h); g.closePath(); g.fill();
      }
    } else if (sc.kind === 'blossom' || sc.kind === 'dawnblossom') {
      // Soft moonlight / pre-dawn horizon + cherry blossom silhouette branch!
      drawGlow(g, w * 0.5, h * 0.48, Math.max(w, h) * 0.44, sc.warm, sc.kind === 'dawnblossom' ? 0.32 : 0.2);
      g.strokeStyle = '#181426'; g.lineWidth = 4.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, h * 0.26); g.quadraticCurveTo(w * 0.28, h * 0.34, w * 0.56, h * 0.24); g.stroke();
      g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(w * 0.26, h * 0.31); g.quadraticCurveTo(w * 0.34, h * 0.22, w * 0.42, h * 0.18); g.stroke();
      g.beginPath(); g.moveTo(w * 0.38, h * 0.29); g.quadraticCurveTo(w * 0.48, h * 0.34, w * 0.58, h * 0.32); g.stroke();
      // Soft glowing cherry blossom blooms
      [[0.18, 0.29], [0.28, 0.25], [0.36, 0.21], [0.42, 0.18], [0.46, 0.27], [0.54, 0.24], [0.56, 0.32]].forEach(([bx, by]) => {
        drawGlow(g, w * bx, h * by, 18, '#ff9ab5', 0.42);
        g.fillStyle = '#ffd6e4';
        g.beginPath(); g.arc(w * bx, h * by, 4.5, 0, Math.PI * 2); g.fill();
      });
    } else {
      // 'skyline' | 'bridge' | 'puddle' | 'lanterns'
      g.fillStyle = '#090e1d';
      for (let x = 0; x < w; x += 30) {
        const bh = 42 + rnd() * 115;
        g.fillRect(x, hy - bh, 28, bh + 18);
        for (let wy = hy - bh + 10; wy < hy - 10; wy += 15) {
          if (rnd() > 0.72) {
            g.fillStyle = rnd() > 0.35 ? sc.warm : sc.accent;
            g.globalAlpha = 0.6;
            g.fillRect(x + 6 + Math.floor(rnd() * 12), wy, 4, 6);
            g.globalAlpha = 1;
            g.fillStyle = '#090e1d';
          }
        }
      }
      // Wet mirrored ground
      const gd = g.createLinearGradient(0, hy, 0, h);
      gd.addColorStop(0, '#0c1428'); gd.addColorStop(1, '#04060d');
      g.fillStyle = gd; g.fillRect(0, hy, w, h - hy);
      if (sc.kind === 'bridge' || sc.kind === 'puddle') {
        // Headlight / neon streaks
        drawGlow(g, w * 0.3, hy + 26, 65, sc.accent, 0.32);
        drawGlow(g, w * 0.7, hy + 28, 65, sc.warm, 0.32);
      }
    }

    // Bottom readability gradient scrim so dock copy always has crisp contrast
    const scrim = g.createLinearGradient(0, h * 0.56, 0, h);
    scrim.addColorStop(0, 'rgba(6, 9, 20, 0)');
    scrim.addColorStop(0.55, 'rgba(6, 9, 20, 0.62)');
    scrim.addColorStop(1, 'rgba(6, 9, 20, 0.94)');
    g.fillStyle = scrim;
    g.fillRect(0, h * 0.56, w, h * 0.44);
  }

  function resize() {
    if (!cv) return;
    W = window.innerWidth || 390;
    H = window.innerHeight || 844;
    // Always 1x DPR on mobile -> super fast blits & zero battery drain!
    dpr = W < 760 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    bgBuf = mkBuf(cv.width, cv.height);
    prevBuf = mkBuf(cv.width, cv.height);
    paintBackdrop(bgBuf, SCENARIOS[idx], idx);
    initParticles();
  }

  function switchTo(newIdx) {
    const next = ((newIdx % SCENARIOS.length) + SCENARIOS.length) % SCENARIOS.length;
    if (bgBuf && prevBuf) {
      prevBuf.getContext('2d').clearRect(0, 0, prevBuf.width, prevBuf.height);
      prevBuf.getContext('2d').drawImage(bgBuf, 0, 0);
    }
    idx = next;
    sceneAge = 0;
    fadeT = 0;
    if (bgBuf) paintBackdrop(bgBuf, SCENARIOS[idx], idx);
    if (onSceneCb) onSceneCb(SCENARIOS[idx], idx, SCENARIOS.length);
  }

  function step(ts) {
    if (!running) return;
    rafId = requestAnimationFrame(step);
    // ~30fps anime rain cadence cuts mobile GPU load in half while staying silky!
    if (ts - lastDraw < 32) return;
    const dt = Math.min(0.08, (ts - lastTs) / 1000 || 0.033);
    lastTs = ts;
    lastDraw = ts;

    if (autoPlay) {
      sceneAge += dt * 1000;
      if (sceneAge >= SCENE_MS) switchTo(idx + 1);
    }
    if (fadeT < 1) fadeT = Math.min(1, fadeT + (dt * 1000) / FADE_MS);

    const sc = SCENARIOS[idx];

    // 1. Blit pre-rendered static backdrop (smooth crossfade between scenes)
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1;
    if (fadeT < 1 && prevBuf) {
      cx.drawImage(prevBuf, 0, 0);
      cx.globalAlpha = fadeT;
    }
    if (bgBuf) cx.drawImage(bgBuf, 0, 0);
    cx.globalAlpha = 1;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 2. Lightweight scenario-specific live ambient accent
    const tSec = ts * 0.001;
    if (sc.kind === 'lighthouse') {
      const ang = -0.35 + Math.sin(tSec * 0.7) * 0.35;
      const lx = W * 0.805, ly = H * 0.64 - 114;
      cx.save();
      cx.translate(lx, ly);
      cx.rotate(ang);
      const beam = cx.createLinearGradient(0, 0, -W * 0.7, 0);
      beam.addColorStop(0, 'rgba(255, 232, 180, 0.28)');
      beam.addColorStop(1, 'rgba(255, 232, 180, 0)');
      cx.fillStyle = beam;
      cx.beginPath(); cx.moveTo(0, -6); cx.lineTo(-W * 0.7, -58); cx.lineTo(-W * 0.7, 58); cx.lineTo(0, 6); cx.closePath(); cx.fill();
      cx.restore();
    } else if (sc.kind === 'lanterns' || sc.kind === 'dawnblossom') {
      // Gently rising warm sky lanterns / glowing fireflies
      for (let i = 0; i < glints.length; i++) {
        const g0 = glints[i];
        g0.y -= 14 * g0.sp * dt;
        if (g0.y < H * 0.06) { g0.y = H * 0.62; g0.x = Math.random() * W; }
        const wx = g0.x + Math.sin(tSec * 1.1 + g0.ph) * 10;
        cx.globalAlpha = 0.52 + 0.32 * Math.sin(tSec * 2 + g0.ph);
        cx.fillStyle = sc.kind === 'dawnblossom' ? '#ffd6e4' : '#ffcf86';
        cx.beginPath(); cx.arc(wx, g0.y, g0.r + 1.4, 0, Math.PI * 2); cx.fill();
      }
      cx.globalAlpha = 1;
    } else if (sc.kind === 'storm') {
      // Subtle occasional distant sheet-lightning cloud shimmer
      const pulse = Math.sin(tSec * 1.3) * Math.sin(tSec * 3.7);
      if (pulse > 0.92) {
        cx.globalAlpha = (pulse - 0.92) * 2.2;
        cx.fillStyle = '#c5dcff';
        cx.fillRect(0, 0, W, H * 0.5);
        cx.globalAlpha = 1;
      }
    } else {
      // Subtle slow drifting cold mist/glint particles
      cx.fillStyle = sc.warm;
      for (let i = 0; i < 6; i++) {
        const g0 = glints[i];
        cx.globalAlpha = 0.14 + 0.2 * (0.5 + 0.5 * Math.sin(tSec * 1.4 + g0.ph));
        cx.beginPath(); cx.arc(g0.x + Math.sin(tSec * 0.5 + g0.ph) * 8, g0.y, g0.r, 0, Math.PI * 2); cx.fill();
      }
      cx.globalAlpha = 1;
    }

    // 3. Single batched path for ALL slanting cold raindrops (1 draw call!)
    const rainMul = sc.rain || 0.85;
    const activeDrops = Math.round(drops.length * rainMul);
    cx.strokeStyle = 'rgba(198, 220, 255, 0.28)';
    cx.lineWidth = 1;
    cx.beginPath();
    for (let i = 0; i < activeDrops; i++) {
      const d = drops[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > H + 20) { d.y = -20; d.x = Math.random() * (W + 120) - 20; }
      if (d.x < -40) d.x += W + 100;
      cx.moveTo(d.x, d.y);
      cx.lineTo(d.x + d.vx * 0.032, d.y + d.len);
    }
    cx.stroke();

    // 4. Batched wet puddle rings near bottom horizon
    cx.strokeStyle = 'rgba(190, 215, 255, 0.22)';
    cx.lineWidth = 1;
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      rp.r += 16 * dt;
      if (rp.r > rp.max) {
        rp.r = 1;
        rp.x = W * (0.1 + Math.random() * 0.8);
        rp.y = H * (0.67 + Math.random() * 0.14);
      }
      cx.globalAlpha = (1 - rp.r / rp.max) * 0.34;
      cx.beginPath();
      cx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
      cx.stroke();
    }
    cx.globalAlpha = 1;
  }

  return {
    SCENARIOS,
    LYRICS,
    init(canvas, onScene) {
      cv = canvas;
      cx = cv.getContext('2d');
      onSceneCb = onScene || null;
      resize();
      window.addEventListener('resize', () => { if (running) resize(); });
    },
    start(startIdx = 0) {
      if (!cv) return;
      idx = ((startIdx % SCENARIOS.length) + SCENARIOS.length) % SCENARIOS.length;
      sceneAge = 0;
      fadeT = 1;
      autoPlay = true;
      resize();
      if (onSceneCb) onSceneCb(SCENARIOS[idx], idx, SCENARIOS.length);
      if (!running) {
        running = true;
        lastTs = performance.now();
        lastDraw = 0;
        rafId = requestAnimationFrame(step);
      }
    },
    stop() {
      running = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    },
    next() { switchTo(idx + 1); },
    prev() { switchTo(idx - 1); },
    goTo(targetIdx) { if (targetIdx !== idx) switchTo(targetIdx); },
    toggleAuto() { autoPlay = !autoPlay; return autoPlay; },
    isAuto: () => autoPlay,
    getIndex: () => idx,
    getCount: () => SCENARIOS.length
  };
})();
