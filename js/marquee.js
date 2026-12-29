/* ==========================================================================
   js/marquee.js — Architectural BFS-Ordered 3D-Channel Bulb Marquee Engine
   1. Renders each letter in condensed Bungee Hairline (monoline skeleton).
   2. Walks ink pixels breadth-first so bulbs & painted 3D channel ignite in
      authentic writing stroke order!
   3. Paints 3D rose-pink metal channel + recessed groove + dark sockets +
      pre-rendered tungsten bulb sprites + additive halos + per-letter bloom
      + blurred glossy table reflection. Zero DOM overhead.
   ========================================================================== */

window.BulbMarquee = (() => {
  'use strict';

  const R = {
    face: 0.157, groove: 0.072, shadow: 0.168, depthX: 0.022, depthY: 0.034,
    bulb: 0.027, socket: 0.037, halo: 0.115, bloom: 0.28,
    spacing: 0.102, dense: 0.034, gap: 0.10, space: 0.34, pad: 0.12,
    head: 0.42, lineGap: 0.2, reflect: 0.42
  };
  const FONT = { family: '"Bungee Hairline", "Helvetica Neue", Roboto, sans-serif', weight: '400', sx: 0.64 };
  const SAMPLE = 1;
  const FACE = ['#ff93ac', '#E8577B', '#b8395c'];

  function mkCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function fontAt(px) { return `${FONT.weight} ${px}px ${FONT.family}`; }
  function hash(n) {
    n = (n ^ 61) ^ (n >>> 16);
    n = n + (n << 3);
    n = n ^ (n >>> 4);
    n = Math.imul(n, 0x27d4eb2d);
    return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
  }
  function graphemes(s) {
    s = String(s == null ? '' : s);
    try {
      if (window.Intl && Intl.Segmenter) {
        return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), g => g.segment);
      }
    } catch (_) {}
    return Array.from(s);
  }
  function sprite(r, stops) {
    const c = mkCanvas(r * 2, r * 2);
    const x = c.getContext('2d');
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    x.fillStyle = g;
    x.fillRect(0, 0, r * 2, r * 2);
    return c;
  }

  function sampleGlyph(ch, fontPx) {
    const probe = mkCanvas(4, 4).getContext('2d');
    probe.font = fontAt(fontPx);
    const m = probe.measureText(ch);
    const L = (m.actualBoundingBoxLeft || 0) * FONT.sx;
    const Rt = (m.actualBoundingBoxRight || m.width) * FONT.sx;
    const A = m.actualBoundingBoxAscent || fontPx * 0.7;
    const D = Math.max(0, m.actualBoundingBoxDescent || 0);
    const mar = 4;

    const cv = mkCanvas((L + Rt) * SAMPLE + mar * 2, (A + D) * SAMPLE + mar * 2);
    const cx = cv.getContext('2d');
    cx.scale(SAMPLE, SAMPLE);
    cx.translate(mar / SAMPLE + L, mar / SAMPLE + A);
    cx.scale(FONT.sx, 1);
    cx.font = probe.font;
    cx.fillStyle = '#fff';
    cx.fillText(ch, 0, 0);

    const W = cv.width, Hh = cv.height;
    const px = cx.getImageData(0, 0, W, Hh).data;
    const N = W * Hh;
    const ink = new Uint8Array(N);
    const dist = new Float32Array(N).fill(-1);
    const comps = [];

    for (let i = 0; i < N; i++) ink[i] = px[i * 4 + 3] > 90 ? 1 : 0;

    // Connected-component BFS traversal with typed-array queue (zero GC lag!)
    const qBuf = new Int32Array(N);
    for (let s = 0; s < N; s++) {
      if (!ink[s] || dist[s] >= 0) continue;
      let qi = 0, qLen = 0;
      qBuf[qLen++] = s;
      dist[s] = 0;
      while (qi < qLen) {
        const c = qBuf[qi++], x0 = c % W, y0 = (c / W) | 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y0 + dy;
          if (ny < 0 || ny >= Hh) continue;
          const row = ny * W;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x0 + dx;
            if ((!dx && !dy) || nx < 0 || nx >= W) continue;
            const nb = row + nx;
            if (!ink[nb] || dist[nb] >= 0) continue;
            dist[nb] = dist[c] + (dx && dy ? 1.414 : 1);
            qBuf[qLen++] = nb;
          }
        }
      }
      comps.push(qBuf.slice(0, qLen));
    }
    comps.sort((a, b) => b.length - a.length);

    const order = [];
    let off = 0;
    comps.forEach(q => {
      let mx = 0;
      q.forEach(c => { dist[c] += off; mx = Math.max(mx, dist[c]); order.push(c); });
      off = mx + 8;
    });

    function greedy(spacing, link) {
      const grid = {}, pts = [];
      for (let k = 0; k < order.length; k++) {
        const c = order[k], x = c % W, y = (c / W) | 0;
        const gx = Math.floor(x / spacing), gy = Math.floor(y / spacing);
        let ok = true, par = null, best = 1e9;
        for (let yy = gy - 2; yy <= gy + 2 && ok; yy++) {
          for (let xx = gx - 2; xx <= gx + 2 && ok; xx++) {
            const cell = grid[xx + ',' + yy];
            if (!cell) continue;
            for (let j = 0; j < cell.length; j++) {
              const o = cell[j], dd = Math.hypot(o.x - x, o.y - y);
              if (dd < spacing) { ok = false; break; }
              if (link && dd < spacing * 1.9 && dd < best && dist[c] - o.d <= dd * 1.7 + 1) {
                best = dd; par = o;
              }
            }
          }
        }
        if (!ok) continue;
        const pt = { x, y, d: dist[c], par };
        (grid[gx + ',' + gy] || (grid[gx + ',' + gy] = [])).push(pt);
        pts.push(pt);
      }
      return pts;
    }

    return { L, R: Rt, A, D, mar, greedy };
  }

  function computeLayout(text, o) {
    const probe = mkCanvas(4, 4).getContext('2d');
    const F = 100;
    probe.font = fontAt(F);
    const cap = (probe.measureText('H').actualBoundingBoxAscent || 63) / F;

    function units(str) {
      let u = R.pad * 2, first = true;
      const gs = graphemes(str);
      for (let i = 0; i < gs.length; i++) {
        if (gs[i] === ' ') { u += R.space; first = true; continue; }
        const m = probe.measureText(gs[i]);
        u += ((m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width)) * FONT.sx / (F * cap) + R.face + (first ? 0 : R.gap);
        first = false;
      }
      return u;
    }

    const words = String(text || 'BESTIE').toUpperCase().trim().split(/\s+/).filter(Boolean);
    let lines = [words.join(' ')];
    let H = Math.min(o.maxCap, o.maxWidth / Math.max(0.5, units(lines[0])));
    if (words.length > 1) {
      let best = null;
      for (let s = 1; s < words.length; s++) {
        const a = words.slice(0, s).join(' '), b = words.slice(s).join(' ');
        const u = Math.max(units(a), units(b));
        if (!best || u < best.u) best = { u, l: [a, b] };
      }
      const H2 = Math.min(o.maxCap2 || o.maxCap * 0.8, o.maxWidth / best.u);
      if (H2 > H * 1.25) { lines = best.l; H = H2; }
    }
    H = Math.max(o.minCap || 28, H);
    return { lines, H, fontPx: H / cap, units };
  }

  class Marquee {
    constructor(cv, text, opts) {
      this.cv = cv;
      this.text = text;
      this.o = opts || {};
      this.cache = {};
      this.lit = {};
      this.build();
    }

    build() {
      const o = this.o;
      const lay = computeLayout(this.text, o);
      const H = lay.H;
      this.cache = {};
      this.lit = {};
      this.H = H;
      this.lines = lay.lines;
      const phone = (window.innerWidth || 390) < 760;
      this.dpr = phone ? 1 : Math.min(o.dprCap || 1.5, window.devicePixelRatio || 1);

      const reflH = o.reflection ? H * R.reflect : 0;
      const top = H * R.head;
      const letters = [];

      lay.lines.forEach((line, li) => {
        let x = (o.maxWidth - lay.units(line) * H) / 2 + R.pad * H;
        let first = true;
        const gs = graphemes(line);
        for (let i = 0; i < gs.length; i++) {
          const ch = gs[i];
          if (ch === ' ') { x += R.space * H; first = true; continue; }
          if (!first) x += R.gap * H;
          first = false;
          const g = sampleGlyph(ch, lay.fontPx);
          const w = g.L + g.R;
          letters.push({ ch, g, line: li, x, w });
          x += w + R.face * H;
        }
      });

      const pitch = H * (1 + R.lineGap);
      this.pitch = pitch;
      this.baseY = top + H + (lay.lines.length - 1) * pitch;
      this.wCss = o.maxWidth;
      this.hCss = this.baseY + H * 0.12 + reflH;
      this.cv.width = Math.round(this.wCss * this.dpr);
      this.cv.height = Math.round(this.hCss * this.dpr);
      this.cv.style.width = this.wCss + 'px';
      this.cv.style.height = this.hCss + 'px';

      const toCss = (L, p) => ({
        x: L.ox + (p.x - L.g.mar) / SAMPLE,
        y: L.base - L.g.A + (p.y - L.g.mar) / SAMPLE,
        d: p.d / SAMPLE
      });

      letters.forEach(L => {
        const g = L.g, base = top + H + L.line * pitch;
        L.ox = L.x + R.face * H / 2;
        L.base = base;
        L.box = { x: L.x, y: base - g.A - R.face * H / 2, w: L.w + R.face * H, h: g.A + g.D + R.face * H };
        L.dense = g.greedy(Math.max(2, H * R.dense * SAMPLE), true).map(p => {
          const c = toCss(L, p);
          c.par = p.par ? toCss(L, p.par) : null;
          return c;
        });
        if (L.dense.length) {
          let y0 = Infinity, y1 = -Infinity;
          L.dense.forEach(q => { y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
          L.box.y = y0 - R.face * H / 2;
          L.box.h = y1 - y0 + R.face * H / 2 + (R.shadow / 2 + R.depthY) * H;
        }
      });

      const spacing = Math.max(4.6, H * R.spacing);
      const budget = o.budget || (phone ? 105 : 240);
      let total = 0, widen = 1;
      const sampleAll = k => {
        total = 0;
        letters.forEach(L => {
          L.bulbs = L.g.greedy(spacing * k * SAMPLE, false).map(p => toCss(L, p));
          total += L.bulbs.length;
        });
      };
      sampleAll(widen);
      for (let pass = 0; pass < 3 && total > budget; pass++) {
        widen *= total / budget;
        sampleAll(widen);
      }

      const bulbs = [];
      const cxInit = this.cv.getContext('2d');
      letters.forEach((L, li) => {
        L.maxD = Math.max(1, L.bulbs.reduce((m, p) => Math.max(m, p.d), 0));
        L.denseMax = Math.max(1, L.dense.reduce((m, p) => Math.max(m, p.d), 0));
        L.i = li;
        L.bulbs.forEach(b => { b.li = li; b.k = bulbs.length; bulbs.push(b); });
        L.path = this.facePath(L, Infinity);
        const gr = cxInit.createLinearGradient(0, L.base - L.g.A, 0, L.base + L.g.D);
        gr.addColorStop(0, FACE[0]);
        gr.addColorStop(0.45, FACE[1]);
        gr.addColorStop(1, FACE[2]);
        L.faceGrad = gr;
      });

      this.letters = letters;
      this.bulbs = bulbs;
      const d = this.dpr;
      this.spr = {
        glass: sprite(Math.max(2, H * R.bulb * d), [
          [0, '#fffef8'], [0.4, '#ffe6b4'], [0.72, '#ffb25b'],
          [0.88, 'rgba(227,134,46,.95)'], [1, 'rgba(227,134,46,0)']
        ]),
        halo: sprite(Math.max(4, H * R.halo * d), [
          [0, 'rgba(255,214,160,.72)'], [0.3, 'rgba(255,178,91,.28)'],
          [0.7, 'rgba(255,160,70,.06)'], [1, 'rgba(255,154,64,0)']
        ]),
        bloom: sprite(Math.max(8, H * R.bloom * d), [
          [0, 'rgba(255,170,90,.16)'], [0.5, 'rgba(255,150,70,.06)'],
          [1, 'rgba(255,140,60,0)']
        ])
      };
      this.bloomLayer();
      if (!phone) this.letterBloom();
    }

    facePath(L, upTo) {
      const p = new Path2D();
      L.dense.forEach(q => {
        if (q.d > upTo) return;
        if (q.par) { p.moveTo(q.par.x, q.par.y); p.lineTo(q.x, q.y); }
        else { p.moveTo(q.x, q.y); p.lineTo(q.x + 0.01, q.y); }
      });
      return p;
    }

    paint(st) {
      const cv = this.cv, cx = cv.getContext('2d'), d = this.dpr, H = this.H, s = this.spr;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalAlpha = 1;
      cx.globalCompositeOperation = 'source-over';
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.setTransform(d, 0, 0, d, 0, 0);
      cx.lineCap = 'round';
      cx.lineJoin = 'round';

      this.letters.forEach(L => {
        const lit = st.lit ? st.lit(L) : 0;
        if (st.faces || lit > 0) {
          cx.save();
          cx.translate(H * R.depthX, H * R.depthY);
          cx.strokeStyle = '#2c0b19';
          cx.lineWidth = H * R.shadow;
          cx.stroke(L.path);
          cx.restore();
          cx.strokeStyle = '#26121d';
          cx.lineWidth = H * R.face;
          cx.stroke(L.path);
        }
        if (lit > 0) {
          const part = lit >= 1 ? L.path : this.facePath(L, lit * L.denseMax * 1.02);
          cx.strokeStyle = L.faceGrad || FACE[1];
          cx.lineWidth = H * R.face;
          cx.stroke(part);
          cx.strokeStyle = 'rgba(124,31,61,.52)';
          cx.lineWidth = H * R.groove;
          cx.stroke(part);
        }
      });

      const rS = H * R.socket, rg = s.glass.width / 2 / d, rh = s.halo.width / 2 / d;
      const on = [];
      this.bulbs.forEach(b => {
        const lv = st.level ? st.level(b) : 0;
        if (lv > 0 || st.faces) {
          cx.fillStyle = '#2b0c1a';
          cx.beginPath(); cx.arc(b.x, b.y, rS, 0, Math.PI * 2); cx.fill();
        }
        if (lv > 0) {
          on.push([b, lv]);
          cx.globalAlpha = Math.min(1, lv);
          cx.drawImage(s.glass, b.x - rg, b.y - rg, rg * 2, rg * 2);
          cx.globalAlpha = 1;
        } else if (st.glint && hash(b.k + 7) < (st.glintShare || 1)) {
          cx.fillStyle = `rgba(120,146,230,${st.glint})`;
          cx.beginPath(); cx.arc(b.x - rS * 0.3, b.y - rS * 0.3, rS * 0.35, 0, Math.PI * 2); cx.fill();
        }
      });

      cx.globalCompositeOperation = 'lighter';
      on.forEach(([b, lv]) => {
        const r = rh * (lv > 1 ? 1.24 : 1);
        cx.globalAlpha = Math.min(1, lv) * 0.62;
        cx.drawImage(s.halo, b.x - r, b.y - r, r * 2, r * 2);
      });

      if (st.bloomL && this.cache.lb) {
        this.cache.lb.forEach((e, i) => {
          const k = e ? st.bloomL(this.letters[i]) : 0;
          if (k > 0) { cx.globalAlpha = Math.min(1, k); cx.drawImage(e.c, e.x, e.y, e.w, e.h); }
        });
      } else if (st.bloom > 0) {
        cx.setTransform(1, 0, 0, 1, 0, 0);
        cx.globalAlpha = Math.min(1, st.bloom);
        cx.drawImage(this.bloomLayer(), 0, 0);
        cx.setTransform(d, 0, 0, d, 0, 0);
      }
      cx.globalAlpha = 1;
      cx.globalCompositeOperation = 'source-over';
      if (st.reflect && this.o.reflection) this.reflection(cx);
    }

    bloomLayer() {
      if (this.cache.bloom) return this.cache.bloom;
      const d = this.dpr, c = mkCanvas(this.cv.width, this.cv.height), x = c.getContext('2d');
      const s = this.spr.bloom, r = s.width / 2 / d;
      x.scale(d, d);
      x.globalCompositeOperation = 'lighter';
      this.bulbs.forEach(b => x.drawImage(s, b.x - r, b.y - r, r * 2, r * 2));
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      const fx = x.createLinearGradient(0, 0, c.width, 0);
      fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.08, '#000'); fx.addColorStop(0.92, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = fx; x.fillRect(0, 0, c.width, c.height);
      const fy = x.createLinearGradient(0, 0, 0, this.baseY * d * 1.12);
      fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(0.18, '#000'); fy.addColorStop(0.9, '#000'); fy.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = fy; x.fillRect(0, 0, c.width, c.height);
      return (this.cache.bloom = c);
    }

    letterBloom() {
      if (this.cache.lb) return this.cache.lb;
      const d = this.dpr, q = d / 2, s = this.spr.bloom, r = s.width / 2 / d;
      const W = this.cv.width, Hc = this.cv.height, by = this.baseY;
      return (this.cache.lb = this.letters.map(L => {
        if (!L.bulbs.length) return null;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        L.bulbs.forEach(b => { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x); y1 = Math.max(y1, b.y); });
        x0 -= r; y0 -= r; x1 += r; y1 += r;
        const c = mkCanvas((x1 - x0) * q, (y1 - y0) * q), x = c.getContext('2d');
        x.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
        x.globalCompositeOperation = 'lighter';
        L.bulbs.forEach(b => x.drawImage(s, b.x - r, b.y - r, r * 2, r * 2));
        x.setTransform(q / d, 0, 0, q / d, -x0 * q, -y0 * q);
        x.globalCompositeOperation = 'destination-in';
        const fx = x.createLinearGradient(0, 0, W, 0);
        fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.08, '#000'); fx.addColorStop(0.92, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = fx; x.fillRect(0, 0, W, Hc);
        const fy = x.createLinearGradient(0, 0, 0, by * d * 1.12);
        fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(0.18, '#000'); fy.addColorStop(0.9, '#000'); fy.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = fy; x.fillRect(0, 0, W, Hc);
        return { c, x: x0, y: y0, w: c.width / q, h: c.height / q };
      }));
    }

    reflection(cx) {
      const d = this.dpr, by = this.baseY, h = this.H * R.reflect, c = this.cv;
      if (!this.cache.refl) {
        const q = 0.25, src = mkCanvas(c.width * q, by * d * q);
        src.getContext('2d').drawImage(c, 0, 0, c.width, by * d, 0, 0, src.width, src.height);
        const r = mkCanvas(c.width, h * d), x = r.getContext('2d'), sh = h * d * q / 0.7;
        x.translate(0, r.height); x.scale(1, -1);
        x.drawImage(src, 0, src.height - sh, src.width, sh, 0, 0, r.width, r.height);
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.globalCompositeOperation = 'destination-in';
        const g = x.createLinearGradient(0, 0, 0, r.height);
        g.addColorStop(0, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, r.width, r.height);
        this.cache.refl = r;
      }
      cx.save();
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.drawImage(this.cache.refl, 0, Math.round((by + this.H * 0.04) * d));
      cx.restore();
    }

    hidden() { this.paint({ glint: 0.14, glintShare: 0.14 }); }
    blank() {
      const cx = this.cv.getContext('2d');
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.clearRect(0, 0, this.cv.width, this.cv.height);
    }
    blink(share, seed) {
      this.paint({ level: b => hash(b.k * 31 + seed) < share ? 0.36 : 0, glint: 0.1, glintShare: 0.12 });
    }
    writeFrame(t, T) {
      const n = this.letters.length, per = Math.min(0.45, T * 0.6);
      const start = i => n <= 1 ? 0 : i * (T - per) / (n - 1);
      const lit = L => Math.max(0, Math.min(1, (t - start(L.i)) / per));
      const frac = Math.max(0, Math.min(1, t / Math.max(0.01, T)));
      this.paint({
        lit,
        level: b => {
          const u = t - (start(b.li) + b.d / this.letters[b.li].maxD * per);
          return u < 0 ? 0 : u < 0.05 ? 1 : u < 0.09 ? 0.25 : 1;
        },
        bloomL: this.cache.lb ? (L => 0.48 * lit(L)) : null,
        bloom: this.cache.lb ? 0 : 0.42 * frac
      });
    }
    unwriteFrame(t, T) { this.writeFrame(Math.max(0, T - t), T); }
    litFrame(opts = {}) {
      const ch = opts.chase != null ? opts.chase : -1;
      const bloom = opts.bloom != null ? opts.bloom : 0.56;
      const key = `${ch}|${bloom}`;
      if (this.lit[key]) {
        const cx = this.cv.getContext('2d');
        cx.setTransform(1, 0, 0, 1, 0, 0);
        cx.globalAlpha = 1;
        cx.globalCompositeOperation = 'source-over';
        cx.clearRect(0, 0, this.cv.width, this.cv.height);
        cx.drawImage(this.lit[key], 0, 0);
        return;
      }
      this.paint({
        lit: () => 1,
        level: b => ch < 0 ? 1 : (b.k % 3 === ch ? 1.15 : 0.82),
        bloom,
        reflect: true
      });
      if (this.cv.width > 0) {
        const c = mkCanvas(this.cv.width, this.cv.height);
        c.getContext('2d').drawImage(this.cv, 0, 0);
        this.lit[key] = c;
      }
    }
    staticFrame(bloom = 0.3) { this.litFrame({ chase: -1, bloom }); }

    viewportBoxes() {
      if (!this.wCss || !this.hCss) return [];
      const r = this.cv.getBoundingClientRect();
      const kx = r.width / this.wCss, ky = r.height / this.hCss;
      const by = {};
      this.letters.forEach(L => {
        const b = L.box, u = by[L.line];
        if (!u) { by[L.line] = { x: b.x, y: b.y, r: b.x + b.w, b: b.y + b.h }; return; }
        u.x = Math.min(u.x, b.x); u.y = Math.min(u.y, b.y);
        u.r = Math.max(u.r, b.x + b.w); u.b = Math.max(u.b, b.y + b.h);
      });
      return Object.values(by).map(u => ({
        x: r.left + u.x * kx, y: r.top + u.y * ky,
        w: (u.r - u.x) * kx, h: (u.b - u.y) * ky
      }));
    }

    signRect() {
      const bx = this.viewportBoxes();
      if (!bx.length) return null;
      let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
      bx.forEach(q => { l = Math.min(l, q.x); t = Math.min(t, q.y); r = Math.max(r, q.x + q.w); b = Math.max(b, q.y + q.h); });
      return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
    }
  }

  return { Marquee, R, fontString: fontAt };
})();
