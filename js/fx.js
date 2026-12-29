/* ==========================================================================
   js/fx.js — Unified High-DPI Stage Particle Engine
   Lit 3D-tumbling foil confetti with marquee clear-zone, corner fireworks,
   match strike sparks, dying embers, curling smoke threads & projector dust.
   Draws ONLY while particles are alive (zero idle GPU/CPU cost).
   ========================================================================== */

window.StageFX = (() => {
  'use strict';

  let MAX = 180;
  const AMB = [14, 18, 40];
  const TWO_PI = Math.PI * 2;
  const COLS = [
    [222, 168, 82],  // Gold foil
    [232, 87, 123],  // Rose surprise
    [100, 174, 234], // Sky blue foil
    [255, 241, 214]  // Warm wick cream
  ];
  const WARM = [255, 178, 91];
  const SMOKE = [157, 161, 188];

  let cv = null, g = null, dpr = 1, W = 0, H = 0, rafId = null, lastTs = 0;
  let parts = [], pendingBursts = [], lightSrc = null, keep = null, halo = null;
  const colCache = {};

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lightAt(x, y) {
    if (!lightSrc) return 1;
    const dx = (x - lightSrc.x) / (lightSrc.rx || 1);
    const dy = (y - lightSrc.y) / (lightSrc.ry || 1);
    return clamp(1.15 - Math.sqrt(dx * dx + dy * dy), 0.12, 1);
  }

  function mix(c, k) {
    return [
      Math.round(AMB[0] + (c[0] - AMB[0]) * k),
      Math.round(AMB[1] + (c[1] - AMB[1]) * k),
      Math.round(AMB[2] + (c[2] - AMB[2]) * k)
    ];
  }

  function flakeStyle(ci, light) {
    const q = Math.round(Math.max(light, 0.52) * 12);
    const key = ci + '|' + q;
    if (!colCache[key]) {
      const c = mix(COLS[ci], q / 12);
      colCache[key] = `rgba(${c[0]},${c[1]},${c[2]},${(0.42 + 0.58 * q / 12).toFixed(2)})`;
    }
    return colCache[key];
  }

  // Smoothstep clear-zone around glowing name & title so foil never hides her name!
  function keepK(x, y) {
    if (!keep || !keep.length) return 1;
    let m = Infinity;
    for (let i = 0; i < keep.length; i++) {
      const r = keep[i];
      const dx = Math.max(r.x - x, 0, x - r.x - r.w);
      const dy = Math.max(r.y - y, 0, y - r.y - r.h);
      m = Math.min(m, Math.sqrt(dx * dx + dy * dy));
    }
    if (m >= 24) return 1;
    const u = m / 24;
    return u * u * (3 - 2 * u);
  }

  function room(n) { return Math.max(0, Math.min(n, MAX - parts.length)); }

  function resize() {
    if (!cv) return;
    W = window.innerWidth || 1;
    H = window.innerHeight || 1;
    const phone = W < 760;
    // Cap DPR to 1 on mobile phones -> 36-75% less full-screen GPU fill-rate!
    dpr = phone ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    MAX = phone ? 120 : 200;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }

  function ensureLoop() {
    if (!rafId && cv) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(step);
    }
  }

  function upd(p, s) {
    p.age += s * 1000;
    if (p.kind === 'flake') {
      if (p.vy < 0 || !p.flutter) {
        p.vy += 1100 * s;
        p.vx -= p.vx * 0.6 * s;
        p.vy -= p.vy * 0.6 * s;
        if (p.vy > 0) p.flutter = true;
      } else {
        p.vy += (p.vt - p.vy) * Math.min(1, 3 * s);
        p.vx -= p.vx * 1.5 * s;
        p.x += Math.sin(p.phi * 0.5) * 28 * s;
      }
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.rot += p.vr * s;
      p.phi += p.vphi * s;
      return p.y < H + 40;
    }
    if (p.kind === 'spark') {
      p.px = p.x; p.py = p.y;
      p.vy += 880 * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      return p.age < p.life;
    }
    if (p.kind === 'fw') {
      p.px = p.x; p.py = p.y;
      p.vy += 175 * s;
      p.vx *= 0.982;
      p.vy *= 0.988;
      p.x += p.vx * s;
      p.y += p.vy * s;
      return p.age < p.life;
    }
    if (p.kind === 'rocket') {
      p.px = p.x; p.py = p.y;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.vy += 260 * s;
      if (p.y <= p.ty || p.vy >= -40 || p.age >= p.life) {
        pendingBursts.push({ x: p.x, y: p.y, color: p.color, onBurst: p.onBurst });
        return false;
      }
      return true;
    }
    if (p.kind === 'mote') {
      p.x += p.vx * s; p.y += p.vy * s;
      const r = p.rect;
      if (p.x < r.x) p.x += r.w; else if (p.x > r.x + r.w) p.x -= r.w;
      if (p.y < r.y) p.y += r.h; else if (p.y > r.y + r.h) p.y -= r.h;
      return true;
    }
    if (p.kind === 'smoke') {
      if (p.age < p.emitMs && p.age - p.lastEmit >= 38) {
        p.lastEmit = p.age;
        if (p.ph0 == null) { p.ph0 = p.rnd() * TWO_PI; p.rise = 40 + p.rnd() * 20; }
        p.pts.push({ age: 0, ph: p.ph0 - p.age / 1000 * 1.2, rise: p.rise, life: 1650 + p.rnd() * 550 });
      }
      p.pts.forEach(q => { q.age += s * 1000; });
      p.pts = p.pts.filter(q => q.age < q.life);
      return p.age < p.emitMs || p.pts.length > 0;
    }
    if (p.kind === 'wish') {
      p.x += (p.vx + Math.sin(p.age * 0.005 + p.tw) * 24) * s;
      p.y += p.vy * s;
      p.vy -= 18 * s;
      return p.age < p.life;
    }
    if (p.kind === 'flash') {
      return p.age < p.life;
    }
    return p.age < p.life;
  }

  function drawSmoke(p, a) {
    const pts = p.pts;
    let prev = null;
    g.lineCap = 'round';
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i], t = q.age / 1000;
      const x = p.x + Math.sin(t * 3.9 + q.ph) * Math.min(10, 8 * t);
      const y = p.y - q.rise * t;
      if (prev) {
        const k = 1 - q.age / q.life;
        const lit = lightAt(x, y);
        const c = lightSrc ? [
          Math.round(SMOKE[0] + (WARM[0] - SMOKE[0]) * lit),
          Math.round(SMOKE[1] + (WARM[1] - SMOKE[1]) * lit),
          Math.round(SMOKE[2] + (WARM[2] - SMOKE[2]) * lit)
        ] : SMOKE;
        g.globalAlpha = a * 0.36 * k * (lightSrc ? 0.35 + 0.65 * lit : 1);
        g.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        g.lineWidth = 1 + 4 * Math.min(1, t / 1.6);
        g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(x, y); g.stroke();
      }
      prev = { x, y };
    }
  }

  function draw(p, a) {
    if (p.kind === 'flake') {
      const kk = keepK(p.x, p.y);
      if (kk <= 0.01) return;
      const c = Math.cos(p.rot), sn = Math.sin(p.rot), sy = Math.max(0.08, Math.abs(Math.cos(p.phi)));
      g.globalAlpha = a * kk;
      g.fillStyle = flakeStyle(p.ci, lightAt(p.x, p.y));
      g.setTransform(dpr * c, dpr * sn, -dpr * sn * sy, dpr * c * sy, dpr * p.x, dpr * p.y);
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      return;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (p.kind === 'spark') {
      const k = 1 - p.age / p.life;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = a * k;
      g.strokeStyle = k > 0.5 ? '#FFF1D6' : '#FFB25B';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
      g.globalCompositeOperation = 'source-over';
    } else if (p.kind === 'fw') {
      const k = 1 - p.age / p.life;
      const kk = keepK(p.x, p.y);
      if (kk <= 0.01) return;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = a * k * kk;
      g.strokeStyle = p.color;
      g.lineWidth = p.r;
      g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
      g.globalCompositeOperation = 'source-over';
    } else if (p.kind === 'ember') {
      const e = 1 - p.age / p.life;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = a * e * e;
      g.drawImage(halo, p.x - 12, p.y - 12, 24, 24);
      g.fillStyle = '#FFB25B';
      g.beginPath(); g.arc(p.x, p.y, 1.7, 0, TWO_PI); g.fill();
      g.globalCompositeOperation = 'source-over';
    } else if (p.kind === 'mote') {
      g.globalAlpha = a * (0.2 + 0.24 * (0.5 + 0.5 * Math.sin(p.age / 700 + p.tw)));
      g.fillStyle = '#FFF1D6';
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, TWO_PI); g.fill();
    } else if (p.kind === 'puff') {
      const u = p.age / p.life;
      g.globalAlpha = a * 0.3 * (1 - u);
      g.fillStyle = 'rgb(157,161,188)';
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(p.x + Math.cos(i * 1.3) * 10 * u, p.y - 18 * u - i * 3, 4 + 18 * u, 0, TWO_PI);
        g.fill();
      }
    } else if (p.kind === 'smoke') {
      drawSmoke(p, a);
    }
  }

  function step(ts) {
    const dtMs = Math.min(80, Math.max(4, ts - lastTs));
    lastTs = ts;
    const s = dtMs / 1000;
    const groups = [];

    parts = parts.filter(p => {
      if (p.grp && p.grp.dead) return false;
      if (p.grp && p.grp.fadeMs && !groups.includes(p.grp)) groups.push(p.grp);
      return upd(p, s);
    });
    groups.forEach(grp => {
      grp.fadeLeft -= dtMs;
      if (grp.fadeLeft <= 0) grp.dead = true;
    });
    parts = parts.filter(p => !(p.grp && p.grp.dead));
    if (pendingBursts.length) {
      const due = pendingBursts;
      pendingBursts = [];
      due.forEach(b => {
        burstShell(b.x, b.y, b.color);
        if (b.onBurst) { try { b.onBurst(); } catch (_) {} }
      });
    }

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, cv.width, cv.height);
    // Pass 1: standard source-over particles
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.kind === 'spark' || p.kind === 'fw' || p.kind === 'ember' || p.kind === 'rocket' || p.kind === 'wish' || p.kind === 'flash') continue;
      const a = p.grp && p.grp.fadeMs ? Math.max(0, p.grp.fadeLeft / p.grp.fadeMs) : 1;
      draw(p, a);
    }
    // Pass 2: batched additive particles (avoids per-particle blend mode switching!)
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.kind !== 'spark' && p.kind !== 'fw' && p.kind !== 'ember' && p.kind !== 'rocket' && p.kind !== 'wish' && p.kind !== 'flash') continue;
      const a = p.grp && p.grp.fadeMs ? Math.max(0, p.grp.fadeLeft / p.grp.fadeMs) : 1;
      if (p.kind === 'flash') {
        const k = 1 - p.age / p.life;
        const rad = p.r * (0.65 + 0.55 * (1 - k));
        g.globalAlpha = a * k * k * 0.58;
        g.drawImage(halo, p.x - rad, p.y - rad, rad * 2, rad * 2);
      } else if (p.kind === 'wish') {
        const k = 1 - p.age / p.life;
        const tw = 0.55 + 0.45 * Math.sin(p.age * 0.02 + p.tw);
        g.globalAlpha = a * k * tw;
        g.drawImage(halo, p.x - 9, p.y - 9, 18, 18);
        g.fillStyle = '#FFF1D6';
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, TWO_PI); g.fill();
      } else if (p.kind === 'spark') {
        const k = 1 - p.age / p.life;
        g.globalAlpha = a * k;
        g.strokeStyle = k > 0.5 ? '#FFF1D6' : '#FFB25B';
        g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
      } else if (p.kind === 'rocket') {
        g.globalAlpha = a * 0.95;
        g.strokeStyle = '#FFE4A8';
        g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
        g.drawImage(halo, p.x - 10, p.y - 10, 20, 20);
      } else if (p.kind === 'fw') {
        const k = 1 - p.age / p.life;
        const kk = keepK(p.x, p.y);
        if (kk <= 0.01) continue;
        // Twinkle slightly near the end of each star trail
        const tw = k < 0.35 ? (0.45 + 0.55 * Math.sin(p.age * 0.045 + p.tw)) : 1;
        g.globalAlpha = a * k * kk * tw;
        g.strokeStyle = p.color;
        g.lineWidth = p.r;
        g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
      } else if (p.kind === 'ember') {
        const e = 1 - p.age / p.life;
        g.globalAlpha = a * e * e;
        g.drawImage(halo, p.x - 12, p.y - 12, 24, 24);
        g.fillStyle = '#FFB25B';
        g.beginPath(); g.arc(p.x, p.y, 1.7, 0, TWO_PI); g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);

    if (parts.length) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = null;
    }
  }

  function makeGroup() {
    const grp = { fadeLeft: 0, fadeMs: 0, dead: false };
    grp.handle = {
      stop(fadeMs = 0) {
        if (grp.dead) return;
        if (fadeMs > 0) { grp.fadeMs = grp.fadeLeft = fadeMs; }
        else grp.dead = true;
      }
    };
    return grp;
  }

  function add(list, grp) {
    list.forEach(p => { p.grp = grp; parts.push(p); });
    ensureLoop();
    return grp.handle;
  }

  function burstShell(tx, ty, color) {
    const palette = ['#FFF1D6', '#FFB25B', '#E8577B', '#64AEEA', '#FFD166'];
    const c1 = color || palette[Math.floor(Math.random() * palette.length)];
    const c2 = palette[(palette.indexOf(c1) + 2) % palette.length];
    const phone = W < 760;
    const outerN = room(phone ? 14 : 22);
    const list = [];
    // Outer chrysanthemum ring
    for (let i = 0; i < outerN; i++) {
      const a = (i / Math.max(1, outerN)) * TWO_PI + (Math.random() - 0.5) * 0.14;
      const sp = 125 + Math.random() * 145;
      list.push({
        kind: 'fw', age: 0, life: 740 + Math.random() * 440,
        x: tx, y: ty, px: tx, py: ty,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: phone ? 2.1 + Math.random() * 1.1 : 1.7 + Math.random() * 1.3,
        color: i % 4 === 0 ? '#FFF1D6' : c1,
        tw: Math.random() * 6
      });
    }
    // Inner golden core ring
    const innerN = room(phone ? 6 : 10);
    for (let i = 0; i < innerN; i++) {
      const a = (i / Math.max(1, innerN)) * TWO_PI;
      const sp = 52 + Math.random() * 46;
      list.push({
        kind: 'fw', age: 0, life: 480 + Math.random() * 260,
        x: tx, y: ty, px: tx, py: ty,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 1.6,
        color: i % 2 === 0 ? '#FFF1D6' : c2,
        tw: Math.random() * 6
      });
    }
    // Brief bright sky illumination halo + center flash ember
    if (room(1)) list.push({ kind: 'flash', age: 0, life: 320, x: tx, y: ty, r: phone ? 76 : 92 });
    if (room(1)) list.push({ kind: 'ember', age: 0, life: 240, x: tx, y: ty });
    return add(list, makeGroup());
  }

  return {
    init(canvas) {
      cv = canvas;
      g = cv.getContext('2d');
      halo = document.createElement('canvas');
      halo.width = halo.height = 48;
      const hg = halo.getContext('2d');
      const grd = hg.createRadialGradient(24, 24, 0, 24, 24, 24);
      grd.addColorStop(0, 'rgba(255,214,150,.95)');
      grd.addColorStop(0.35, 'rgba(255,178,91,.45)');
      grd.addColorStop(1, 'rgba(255,178,91,0)');
      hg.fillStyle = grd;
      hg.fillRect(0, 0, 48, 48);
      resize();
      window.addEventListener('resize', resize);
    },
    light(src) { lightSrc = src || null; },
    keepOut(rects) { keep = Array.isArray(rects) && rects.length ? rects : null; },
    confetti(o = {}) {
      const def = W < 760 ? 40 : 68;
      const n = room(o.count ? Math.min(o.count, W < 760 ? 44 : o.count) : def);
      const r = rng(o.seed || Math.floor(Math.random() * 9999));
      const power = o.power || 1;
      const v0 = Math.sqrt(2 * 1100 * H);
      const list = [];
      for (let i = 0; i < n; i++) {
        let sp = power * v0 * (0.94 + r() * 0.3), x, y, ang;
        if (o.origin === 'bottom') {
          x = W / 2 + (r() - 0.5) * 60; y = H + 10; ang = (r() - 0.5) * 0.9; sp *= 0.82;
        } else {
          const left = i % 2 === 0;
          const half = W > H ? Math.min(W / 2 + 10, Math.max(H * 0.62 + 10, W * 0.43)) : W / 2 + 10;
          x = left ? W / 2 - half : W / 2 + half;
          y = H + 10;
          ang = (0.07 + r() * 0.31) * (left ? 1 : -1);
        }
        list.push({
          kind: 'flake', age: 0, x, y,
          vx: Math.sin(ang) * sp, vy: -Math.cos(ang) * sp,
          w: 5 + r() * 3.2, h: 9 + r() * 4.2,
          rot: r() * TWO_PI, vr: (r() - 0.5) * 7,
          phi: r() * TWO_PI, vphi: 4 + r() * 5,
          vt: 60 + r() * 50, ci: Math.floor(r() * COLS.length), flutter: false
        });
      }
      return add(list, makeGroup());
    },
    firework(x, y, color) {
      const tx = x ?? W * (0.14 + Math.random() * 0.72);
      const ty = y ?? H * (0.12 + Math.random() * 0.28);
      return burstShell(tx, ty, color);
    },
    rocket(tx, ty, onBurst) {
      if (!room(1)) return;
      const xEnd = tx ?? W * (0.14 + Math.random() * 0.72);
      const yEnd = ty ?? H * (0.12 + Math.random() * 0.26);
      const xStart = xEnd + (Math.random() - 0.5) * 70;
      const yStart = H + 8;
      const flight = 0.52 + Math.random() * 0.16;
      const vx = (xEnd - xStart) / flight;
      const vy = (yEnd - yStart - 0.5 * 260 * flight * flight) / flight;
      const palette = ['#FFB25B', '#E8577B', '#64AEEA', '#FFD166', '#FFF1D6'];
      const color = palette[Math.floor(Math.random() * palette.length)];
      return add([{
        kind: 'rocket', age: 0, life: (flight + 0.12) * 1000,
        x: xStart, y: yStart, px: xStart, py: yStart,
        vx, vy, ty: yEnd, color, onBurst
      }], makeGroup());
    },
    sparks(x, y, count = 18) {
      const n = room(count), list = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
        const sp = 120 + Math.random() * 290;
        list.push({
          kind: 'spark', age: 0, life: 240 + Math.random() * 340,
          x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp
        });
      }
      return add(list, makeGroup());
    },
    wishEmbers(x, y, count = 24) {
      const n = room(count), list = [];
      for (let i = 0; i < n; i++) {
        list.push({
          kind: 'wish', age: 0, life: 1550 + Math.random() * 1100,
          x: x + (Math.random() - 0.5) * 140,
          y: y + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 22,
          vy: -(38 + Math.random() * 64),
          r: 1.2 + Math.random() * 1.4,
          tw: Math.random() * TWO_PI
        });
      }
      return add(list, makeGroup());
    },
    lemonBurst(x, y) {
      const n = room(W < 760 ? 16 : 24), list = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * 0.88 + Math.random() * Math.PI * 0.76;
        const sp = 220 + Math.random() * 320;
        list.push({
          kind: 'flake', age: 0, x, y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          w: 6 + Math.random() * 3, h: 9 + Math.random() * 4,
          rot: Math.random() * TWO_PI, vr: (Math.random() - 0.5) * 8,
          phi: Math.random() * TWO_PI, vphi: 5 + Math.random() * 5,
          vt: 55 + Math.random() * 45, ci: i % 3 === 0 ? 3 : (i % 2 === 0 ? 1 : 0), flutter: false
        });
      }
      const spN = room(10);
      for (let i = 0; i < spN; i++) {
        const a = Math.random() * TWO_PI;
        const sp = 90 + Math.random() * 190;
        list.push({ kind: 'spark', age: 0, life: 360 + Math.random() * 260, x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
      }
      return add(list, makeGroup());
    },
    embers(points, lifeMs = 1200) {
      const n = room(points.length);
      const list = points.slice(0, n).map(pt => ({ kind: 'ember', age: 0, life: lifeMs, x: pt.x, y: pt.y }));
      return add(list, makeGroup());
    },
    smoke(x, y, lifeMs = 3500, seed = 1) {
      if (!room(1)) return { stop() {} };
      return add([{
        kind: 'smoke', age: 0, x, y, pts: [], lastEmit: -40,
        emitMs: Math.max(400, lifeMs - 1700), rnd: rng(seed)
      }], makeGroup());
    },
    puff(x, y) {
      if (!room(1)) return;
      add([{ kind: 'puff', age: 0, life: 420, x, y }], makeGroup());
    },
    dust(rect, count = 14) {
      const n = room(count), list = [];
      for (let i = 0; i < n; i++) {
        list.push({
          kind: 'mote', age: 0, rect,
          x: rect.x + Math.random() * rect.w,
          y: rect.y + Math.random() * rect.h,
          vx: (Math.random() - 0.5) * 12,
          vy: (Math.random() - 0.6) * 8,
          r: 0.7 + Math.random() * 1.1,
          tw: Math.random() * TWO_PI
        });
      }
      return add(list, makeGroup());
    },
    clear() {
      parts = [];
      pendingBursts = [];
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
    }
  };
})();
