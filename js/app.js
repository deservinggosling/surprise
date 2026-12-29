/* ==========================================================================
   js/app.js — Immersive Dark-Room Theatre Director (Bestie & Squad Edition)
   7 Cohesive Scenes: Dark Room Cord · 3/4 Wood Turntable · 35mm Carousel Projector
   Strike-a-Match & Blow Cake · 3D Bulb Marquee Peak · Floor-Drop Squad Cards
   + PNG Keepsake Letter · Theatre Ghost Light Curtain & Star-Catcher Bonus
   ========================================================================== */

(() => {
  'use strict';

  const CFG = window.BDAY_CONFIG;
  const Audio = window.RoomAudio;
  const FX = window.StageFX;
  const MQ = window.BulbMarquee;
  const rootEl = document.documentElement;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* ------------------------------------------------------------------------
     UTILITIES
     ------------------------------------------------------------------------ */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const fmtTime = d => {
    let h = d.getHours(), m = d.getMinutes();
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m < 10 ? '0' + m : m} ${ap}`;
  };
  function haptic(p = 12) {
    try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {}
  }
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'text') n.textContent = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') {
          for (const sk in v) {
            if (sk.startsWith('--')) n.style.setProperty(sk, v[sk]);
            else n.style[sk] = v[sk];
          }
        } else if (v === true) n.setAttribute(k, '');
        else n.setAttribute(k, String(v));
      }
    }
    kids.flat().forEach(c => {
      if (c == null || c === false) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }
  function svgEl(tag, attrs, ...kids) {
    const n = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const k in attrs) {
        if (attrs[k] != null) n.setAttribute(k, String(attrs[k]));
      }
    }
    kids.flat().forEach(c => { if (c) n.appendChild(c); });
    return n;
  }
  function anim(node, kf, opts) {
    if (!node || typeof node.animate !== 'function') return Promise.resolve();
    try {
      const a = node.animate(kf, opts);
      return a.finished.catch(() => {});
    } catch (_) {
      return Promise.resolve();
    }
  }
  function stopAnims(node) {
    if (!node || typeof node.getAnimations !== 'function') return;
    try { node.getAnimations().forEach(a => a.cancel()); } catch (_) {}
  }
  function showFade(node, rise = true) {
    if (!node) return;
    stopAnims(node);
    node.hidden = false;
    anim(node, rise ? [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }] : [{ opacity: 0 }, { opacity: 1 }],
      { duration: 320, easing: 'cubic-bezier(0.22,0.8,0.24,1)', fill: 'backwards' });
  }
  function hideFade(node, ms = 220) {
    if (!node || node.hidden) return Promise.resolve();
    if (ms <= 0) { node.hidden = true; return Promise.resolve(); }
    return anim(node, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'none' }).then(() => {
      node.hidden = true;
    });
  }

  /* ------------------------------------------------------------------------
     1. ROOM LIGHTING CUES + DYNAMIC OVERHEAD FESTOON
     ------------------------------------------------------------------------ */
  const CUES = {
    dark:   { moon: 0.95, warm: 0,    festoon: 0,    candle: 0, spill: 0,    spot: 0 },
    warm:   { moon: 0.25, warm: 1,    festoon: 1,    candle: 0, spill: 0,    spot: 0 },
    house:  { moon: 0.25, warm: 0.35, festoon: 0.5,  candle: 0, spill: 0,    spot: 0 },
    candle: { moon: 0.12, warm: 0,    festoon: 0,    candle: 1, spill: 0,    spot: 0 },
    black:  { moon: 0,    warm: 0,    festoon: 0,    candle: 0, spill: 0,    spot: 0 },
    sign:   { moon: 0.10, warm: 0,    festoon: 0,    candle: 0, spill: 1,    spot: 0 },
    spot:   { moon: 0.10, warm: 0,    festoon: 0,    candle: 0, spill: 0.3,  spot: 1 },
    ghost:  { moon: 0.30, warm: 0,    festoon: 0,    candle: 0, spill: 0,    spot: 0.55 }
  };

  const roomEl = document.querySelector('.room');
  const festoonSvg = document.getElementById('festoon');
  const dimmerEl = document.getElementById('dimmer');
  const chromeEl = document.getElementById('chrome');
  const slateEl = document.getElementById('slate');
  const musicBtn = document.getElementById('musicToggle');
  const musicLabel = document.getElementById('musicLabel');
  const shotTable = document.getElementById('shotTable');
  const signSlot = document.getElementById('signSlot');
  const cakeSlot = document.getElementById('cakeSlot');
  const overlayEl = document.getElementById('overlay');

  const Room = {
    set(lv, ms = 1600) {
      [roomEl, festoonSvg].forEach(n => n.style.setProperty('--t-light', ms + 'ms'));
      for (const k in lv) rootEl.style.setProperty('--l-' + k, String(clamp(lv[k], 0, 1)));
    },
    cue(name, ms = 1600) {
      if (CUES[name]) this.set(CUES[name], ms);
    },
    blend(a, b, k, ms = 300) {
      const A = CUES[a], B = CUES[b], out = {};
      for (const key in A) out[key] = lerp(A[key], B[key], clamp(k, 0, 1));
      this.set(out, ms);
    },
    place(o) {
      for (const pool in o) {
        const v = o[pool];
        for (const k in v) {
          const val = typeof v[k] === 'number' ? Math.round(v[k] * 10) / 10 + 'px' : String(v[k]);
          rootEl.style.setProperty(`--${pool}-${k}`, val);
        }
      }
    },
    drawFestoon() {
      const W = Math.max(320, window.innerWidth || 390);
      const wide = W >= 760;
      const gap = wide ? 100 : 32;
      const n = Math.max(4, Math.round(W / gap));
      const y0 = wide ? 56 : 52;
      const sag = wide ? Math.min(40, W * 0.022) : 15;
      const s = wide ? 1.42 : 1;

      festoonSvg.setAttribute('viewBox', `0 0 ${W} 160`);
      festoonSvg.innerHTML = '';
      const defs = svgEl('defs', null,
        svgEl('radialGradient', { id: 'festoon-glow' },
          svgEl('stop', { offset: '0', 'stop-color': '#FFE7BF', 'stop-opacity': '.92' }),
          svgEl('stop', { offset: '.32', 'stop-color': '#FFB25B', 'stop-opacity': '.42' }),
          svgEl('stop', { offset: '1', 'stop-color': '#FFB25B', 'stop-opacity': '0' })
        )
      );
      const yAt = x => {
        const t = (x + 8) / (W + 16);
        return y0 + 4 * sag * t * (1 - t);
      };
      festoonSvg.appendChild(defs);
      festoonSvg.appendChild(svgEl('path', {
        class: 'wire',
        d: `M-8 ${y0} Q${W / 2} ${y0 + 2 * sag} ${W + 8} ${y0}`
      }));

      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * W / n;
        const y = yAt(x);
        const tilt = ((((i * 37 + 11) % 15) - 7) * 0.9).toFixed(1);
        const d = ((x / W) * 0.85 + (((i * 19) % 10) - 5) * 0.014);
        const cy = y + 2 + 4 * s + 5.4 * s;
        const rx = 3.6 * s, ry = 5.4 * s;

        festoonSvg.appendChild(
          svgEl('g', { class: 'bulb', transform: `rotate(${tilt} ${x.toFixed(1)} ${y.toFixed(1)})` },
            svgEl('rect', { class: 'cap', x: (x - 2.4 * s).toFixed(1), y: y.toFixed(1), width: (4.8 * s).toFixed(1), height: (4.6 * s).toFixed(1), rx: '1' }),
            svgEl('ellipse', { class: 'glass', cx: x.toFixed(1), cy: cy.toFixed(1), rx: rx.toFixed(1), ry: ry.toFixed(1) }),
            svgEl('g', { class: 'lit', style: `--d:${Math.max(0, d).toFixed(3)}s` },
              svgEl('circle', { class: 'glow', cx: x.toFixed(1), cy: cy.toFixed(1), r: (15 * s).toFixed(1), fill: 'url(#festoon-glow)' }),
              svgEl('ellipse', { cx: x.toFixed(1), cy: cy.toFixed(1), rx: rx.toFixed(1), ry: ry.toFixed(1), fill: '#FFE3AE' })
            ),
            svgEl('ellipse', { class: 'glint', cx: (x - rx * 0.38).toFixed(1), cy: (cy - ry * 0.3).toFixed(1), rx: (0.9 * s).toFixed(1), ry: (1.7 * s).toFixed(1) })
          )
        );
      }
      return { W, wide, n, y0, sag, yAt };
    },
    flickerOn() {
      festoonSvg.classList.remove('is-flicker');
      void festoonSvg.getBoundingClientRect();
      festoonSvg.classList.add('is-flicker');
      setTimeout(() => festoonSvg.classList.remove('is-flicker'), 1450);
    }
  };

  /* ------------------------------------------------------------------------
     2. DIRECTOR & SCENE LIFECYCLE
     ------------------------------------------------------------------------ */
  let currentScene = null;
  let wishTime = new Date();
  let transitioning = false;
  const scenes = {};

  const SLATES = {
    dark: 'INT. MIDNIGHT ROOM',
    record: '01 · THE RECORD',
    projector: '02 · 35MM MEMORIES',
    cake: '03 · MAKE A WISH',
    peak: '04 · YOUR NAME IN LIGHTS',
    card: '05 · FROM ALL YOUR FRIENDS',
    curtain: 'FINALE · ONE LIGHT STAYS ON'
  };

  function setChrome(mode) {
    chromeEl.classList.remove('is-off', 'is-dim');
    if (mode === 'off') chromeEl.classList.add('is-off');
    else if (mode === 'dim') chromeEl.classList.add('is-dim');
  }

  function setShotState(state, instant = false) {
    shotTable.classList.toggle('is-instant', instant);
    shotTable.classList.remove('is-pushed', 'is-receded', 'is-gone');
    if (state && state !== 'normal') shotTable.classList.add('is-' + state);
    if (instant) void shotTable.offsetWidth;
  }

  function goScene(nextName, opts = {}) {
    if (transitioning && !opts.force) return;
    const via = opts.via || 'dip';
    const prev = currentScene ? scenes[currentScene] : null;
    const next = scenes[nextName];
    if (!next) return;

    const doSwitch = () => {
      if (prev) {
        if (prev.exit) prev.exit();
        prev.root.hidden = true;
        prev.ui.hidden = true;
      }
      currentScene = nextName;
      document.body.setAttribute('data-scene', nextName);
      slateEl.textContent = SLATES[nextName] || '';

      const usesTable = nextName === 'cake' || nextName === 'peak' || nextName === 'card' || nextName === 'curtain';
      shotTable.hidden = !usesTable;
      next.root.hidden = false;
      next.ui.hidden = false;

      if (next.enter) next.enter(opts);
    };

    if (via === 'dip' && prev) {
      transitioning = true;
      dimmerEl.classList.add('is-on');
      setTimeout(() => {
        doSwitch();
        setTimeout(() => {
          dimmerEl.classList.remove('is-on');
          transitioning = false;
        }, 120);
      }, 310);
    } else if (via === 'recede' && prev) {
      transitioning = true;
      setShotState('receded', false);
      if (prev.exit) prev.exit();
      prev.root.hidden = true;
      prev.ui.hidden = true;
      currentScene = nextName;
      document.body.setAttribute('data-scene', nextName);
      slateEl.textContent = SLATES[nextName] || '';
      next.root.hidden = false;
      next.ui.hidden = false;
      if (next.enter) next.enter(opts);
      transitioning = false;
    } else {
      doSwitch();
    }
  }

  Audio.onChange(({ playing }) => {
    musicBtn.setAttribute('data-state', playing ? 'playing' : 'paused');
    musicLabel.textContent = playing ? 'Music on' : 'Music off';
    document.documentElement.setAttribute('data-audio', playing ? 'on' : 'off');
  });
  musicBtn.addEventListener('click', () => Audio.toggle());

  /* ------------------------------------------------------------------------
     3. SCENE 1 — DARK ROOM + CONNECTED BRASS PULL-CORD
     ------------------------------------------------------------------------ */
  (() => {
    const root = document.querySelector('[data-root="dark"]');
    const ui = document.querySelector('[data-ui="dark"]');
    const dock = ui.querySelector('.dock');

    const BRASS = '<stop offset="0" stop-color="#FFF3DC"/><stop offset=".28" stop-color="#D9B480"/><stop offset=".72" stop-color="#8A6239"/><stop offset="1" stop-color="#4B331F"/>';
    const BEAD_SVG = `<svg viewBox="0 0 56 72" aria-hidden="true"><defs><radialGradient id="db-halo"><stop offset="0" stop-color="#FFB25B" stop-opacity=".28"/><stop offset=".5" stop-color="#FFB25B" stop-opacity=".08"/><stop offset="1" stop-color="#FFB25B" stop-opacity="0"/></radialGradient><radialGradient id="db-brass" cx=".34" cy=".3" r=".8">${BRASS}</radialGradient></defs><circle cx="28" cy="37" r="27" fill="url(#db-halo)"/><path d="M28 24.5c4.6 0 8 4.9 8 12.2 0 7.4-3.6 11.8-8 11.8s-8-4.4-8-11.8c0-7.3 3.4-12.2 8-12.2z" fill="url(#db-brass)"/><ellipse cx="28" cy="25.3" rx="2.3" ry=".9" fill="#4B331F"/><path d="M24.4 31c.6-2.1 1.6-3.3 2.8-3.8" stroke="#FFF3DC" stroke-opacity=".78" stroke-width="1.2" stroke-linecap="round" fill="none"/></svg>`;

    const slug = el('p', { class: 'slugline' });
    const lead = el('p', { class: 'line line--lead', text: CFG.dark.lead });
    const line = el('p', { class: 'line', text: CFG.dark.line });
    const scriptBox = el('div', { class: 'dark-script' }, slug, lead, line);

    const flagLabel = el('span', { class: 'dark-cord__label', text: CFG.dark.cordLabel });
    const flag = el('span', { class: 'tape dark-cord__flag' }, flagLabel);
    const bead = el('span', { class: 'dark-cord__bead', html: BEAD_SVG });
    const pullWrap = el('span', { class: 'dark-cord__pull' }, flag, bead);
    const cordBtn = el('button', { type: 'button', class: 'cord', 'aria-label': CFG.dark.cordLabel }, pullWrap);
    const cordStr = el('span', { class: 'dark-cord__string', 'aria-hidden': 'true' });
    const hang = el('div', { class: 'dark-cord' }, cordStr, cordBtn);

    ui.insertBefore(scriptBox, dock);
    ui.insertBefore(hang, dock);

    const hintEl = el('p', { class: 'direction', text: CFG.dark.cordHint, hidden: true });
    const dirEl = el('p', { class: 'direction', text: CFG.dark.lightsUp, hidden: true });
    const playTape = el('button', { type: 'button', class: 'tape', text: CFG.dark.playRecord, hidden: true });
    dock.append(hintEl, dirEl, playTape);

    let pulled = false, dragging = false, sy = 0, dragY = 0, cordLen = 300;
    let hintTimer = 0, seqTimers = [];

    function updateSlug() {
      slug.innerHTML = `${CFG.dark.roomPrefix}<time>${fmtTime(new Date())}</time>.`;
    }

    function place(festInfo) {
      const { W, wide, n, yAt } = festInfo || Room.drawFestoon();
      const land = window.innerWidth > window.innerHeight && window.innerHeight <= 500;
      const frac = land ? 0.76 : wide ? 0.66 : 0.80;
      const k = Math.min(n - 1, Math.max(1, Math.round(frac * n)));
      const x = (k * W) / n;
      const wy = yAt(x);

      ui.style.setProperty('--dark-cord-x', x.toFixed(1) + 'px');
      ui.style.setProperty('--dark-wire-y', wy.toFixed(1) + 'px');

      const moon = land
        ? { x: '27%', y: '16%', w: '30%', h: '48%' }
        : wide
          ? { x: '31%', y: '12%', w: '25%', h: '36%' }
          : { x: '14%', y: '9%', w: '46%', h: '19%' };
      Room.place({ moon });

      cordLen = hang.offsetHeight || 300;
      ui.style.setProperty('--dark-cord-len', cordLen + 'px');

      // Collision guard: keep script above cord flag on tight screens
      scriptBox.style.top = '';
      if (!scriptBox.hidden && !cordBtn.hidden) {
        const a = scriptBox.getBoundingClientRect();
        const f = cordBtn.getBoundingClientRect();
        if (a.right > f.left && a.bottom + 18 > f.top) {
          const floor = (wide ? 136 : 108);
          scriptBox.style.top = Math.round(Math.max(floor, a.top - (a.bottom + 18 - f.top))) + 'px';
        }
      }
    }

    function rubber(dy) {
      return dy >= 0 ? 88 * (1 - Math.exp(-dy / 88)) : -10 * (1 - Math.exp(dy / 40));
    }
    function stretch(y) {
      return `scaleY(${Math.max(0.05, (cordLen + y) / Math.max(1, cordLen)).toFixed(4)})`;
    }
    function holdPose(y) {
      pullWrap.style.transform = y ? `translateY(${y.toFixed(1)}px)` : '';
      cordStr.style.transform = y ? stretch(y) : '';
    }
    function animateCord(pts, ms) {
      cordLen = hang.offsetHeight || cordLen || 300;
      stopAnims(pullWrap);
      stopAnims(cordStr);
      holdPose(0);
      anim(pullWrap, pts.map(p => ({ offset: p[0], transform: `translateY(${p[1]}px)`, easing: p[2] || 'ease-out' })), { duration: ms, fill: 'none' });
      anim(cordStr, pts.map(p => ({ offset: p[0], transform: stretch(p[1]), easing: p[2] || 'ease-out' })), { duration: ms, fill: 'none' });
    }

    function triggerPull(fromY) {
      if (pulled) return;
      pulled = true;
      clearTimeout(hintTimer);
      Audio.unlock();
      Audio.sfx('click');
      haptic(14);

      if (fromY > 4) {
        animateCord([[0, fromY, 'ease-out'], [0.5, -Math.min(9, fromY * 0.16), 'ease-in-out'], [0.78, 3, 'ease-out'], [1, 0]], 480);
      } else {
        animateCord([[0, 0, 'ease-in'], [0.26, 48, 'ease-out'], [0.6, -7, 'ease-in-out'], [0.82, 2, 'ease-out'], [1, 0]], 620);
      }

      seqTimers.push(setTimeout(() => {
        Room.cue('warm', 1600);
        Room.flickerOn();
      }, 140));

      seqTimers.push(setTimeout(() => {
        hideFade(scriptBox, 300);
        hideFade(hintEl, 250);
        hang.classList.add('is-spent');
      }, 300));

      seqTimers.push(setTimeout(() => {
        showFade(dirEl, true);
      }, 1450));

      seqTimers.push(setTimeout(() => {
        showFade(playTape, true);
      }, 2250));
    }

    let pointerId = null, moved = false;
    cordBtn.addEventListener('pointerdown', e => {
      if (pulled) return;
      pointerId = e.pointerId;
      sy = e.clientY;
      dragY = 0;
      moved = false;
      dragging = true;
      stopAnims(pullWrap);
      stopAnims(cordStr);
      cordLen = hang.offsetHeight || 300;
      hang.classList.add('is-held');
      try { cordBtn.setPointerCapture(e.pointerId); } catch (_) {}
    });
    cordBtn.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId !== pointerId || pulled) return;
      const dy = e.clientY - sy;
      if (Math.abs(dy) > 6) moved = true;
      dragY = rubber(dy);
      holdPose(dragY);
    });
    function endCord(e) {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      hang.classList.remove('is-held');
      const dy = e.clientY - sy;
      if (dy >= 44) {
        triggerPull(dragY);
      } else if (!moved) {
        triggerPull(0);
      } else {
        animateCord([[0, dragY, 'ease-out'], [0.6, -5, 'ease-in-out'], [1, 0]], 420);
      }
    }
    cordBtn.addEventListener('pointerup', endCord);
    cordBtn.addEventListener('pointercancel', endCord);

    playTape.addEventListener('click', () => {
      Audio.unlock();
      goScene('record', { via: 'dip' });
    });

    scenes.dark = {
      root, ui,
      enter() {
        pulled = false;
        seqTimers.forEach(clearTimeout);
        seqTimers = [];
        clearTimeout(hintTimer);
        updateSlug();
        setChrome('off');
        Room.cue('dark', 0);
        scriptBox.hidden = false;
        scriptBox.style.opacity = '1';
        hang.classList.remove('is-spent', 'is-held');
        hintEl.hidden = true;
        dirEl.hidden = true;
        playTape.hidden = true;
        place();
        [slug, lead, line].forEach((n, i) => {
          anim(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: i * 320, fill: 'backwards' });
        });
        hintTimer = setTimeout(() => { if (!pulled) showFade(hintEl, true); }, 3800);
      },
      exit() {
        clearTimeout(hintTimer);
        seqTimers.forEach(clearTimeout);
      },
      resize: place
    };
  })();

  /* ------------------------------------------------------------------------
     4. SCENE 2 — 3/4 ISOMETRIC WOOD TURNTABLE ON STOOL
     ------------------------------------------------------------------------ */
  (() => {
    const root = document.querySelector('[data-root="record"]');
    const ui = document.querySelector('[data-ui="record"]');
    const dock = ui.querySelector('.dock');

    function grooves() {
      let s = '';
      for (let r = 108; r > 45; r -= 2.2) s += `<circle r="${r.toFixed(1)}"/>`;
      return s;
    }
    const KNOB = '<stop offset="0" stop-color="#F2ECE0"/><stop offset=".6" stop-color="#A39D93"/><stop offset="1" stop-color="#4E4A45"/>';
    const BASE_SVG = `<svg viewBox="0 0 400 330" aria-hidden="true"><defs>
      <filter id="rec-soft" x="-30%" y="-300%" width="160%" height="700%"><feGaussianBlur stdDeviation="6"/></filter>
      <linearGradient id="rec-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E3A21"/><stop offset=".45" stop-color="#3B2314"/><stop offset="1" stop-color="#1E120A"/></linearGradient>
      <linearGradient id="rec-front-x" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".84" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
      <linearGradient id="rec-seat-side" x1="0" x2="1"><stop offset="0" stop-color="#1A110A"/><stop offset=".5" stop-color="#4A2F1C"/><stop offset="1" stop-color="#1A110A"/></linearGradient>
      <radialGradient id="rec-seat-top" cx=".5" cy=".15" r=".9"><stop offset="0" stop-color="#6B4428"/><stop offset=".6" stop-color="#3A2416"/><stop offset="1" stop-color="#21140C"/></radialGradient>
      <linearGradient id="rec-leg" x1="0" x2="1"><stop offset="0" stop-color="#170E08"/><stop offset=".45" stop-color="#4A3020"/><stop offset="1" stop-color="#170E08"/></linearGradient></defs>
      <ellipse cx="200" cy="318" rx="150" ry="8" fill="#000" opacity=".6" filter="url(#rec-soft)"/>
      <path d="M200 236L201 306" stroke="#1D120B" stroke-width="9" stroke-linecap="round"/>
      <path d="M124 238L96 316M276 238L304 316" stroke="url(#rec-leg)" stroke-width="11" stroke-linecap="round"/>
      <path d="M110 280Q200 299 290 280" stroke="#2A1A0F" stroke-width="5" fill="none"/>
      <path d="M70 214V228A130 26 0 0 0 330 228V214Z" fill="url(#rec-seat-side)"/>
      <ellipse cx="200" cy="214" rx="130" ry="26" fill="url(#rec-seat-top)"/>
      <path d="M76 224A130 26 0 0 0 324 224" stroke="#FFCF96" stroke-opacity=".22" stroke-width="1.2" fill="none"/>
      <ellipse cx="200" cy="204" rx="150" ry="12" fill="#000" opacity=".55" filter="url(#rec-soft)"/>
      <path id="rec-face" d="M20 149.9A18 8.28 0 0 0 38 158.2H362A18 8.28 0 0 0 380 149.9V183.9A18 8.28 0 0 1 362 192.2H38A18 8.28 0 0 1 20 183.9Z" fill="url(#rec-front)"/>
      <use href="#rec-face" fill="url(#rec-front-x)"/>
      <path d="M38 158.9H362" stroke="#FFD19A" stroke-opacity=".55" stroke-width="1.3"/>
      <path d="M38 191.6H362" stroke="#000" stroke-opacity=".4"/>
      <rect x="172" y="172" width="56" height="3" rx="1.5" fill="#D8D0C2" opacity=".3"/>
      <rect x="42" y="191" width="26" height="7" rx="2" fill="#110B09"/><rect x="332" y="191" width="26" height="7" rx="2" fill="#110B09"/></svg>`;

    const DECK_SVG = `<svg viewBox="0 0 360 270" preserveAspectRatio="none" aria-hidden="true"><defs>
      <linearGradient id="rec-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A4D2C"/><stop offset=".6" stop-color="#5B371F"/><stop offset="1" stop-color="#4A2C18"/></linearGradient>
      <radialGradient id="rec-wood-lit" cx=".42" cy="0" r=".95"><stop offset="0" stop-color="#FFB25B" stop-opacity=".28"/><stop offset="1" stop-color="#FFB25B" stop-opacity="0"/></radialGradient>
      <linearGradient id="rec-band" x1="0" x2="1"><stop offset="0" stop-color="#2A2826"/><stop offset=".5" stop-color="#8C867D"/><stop offset="1" stop-color="#2A2826"/></linearGradient>
      <radialGradient id="rec-plat" cx=".45" cy=".3" r=".75"><stop offset="0" stop-color="#ECE6DA"/><stop offset=".7" stop-color="#B5AFA5"/><stop offset="1" stop-color="#77726B"/></radialGradient>
      <radialGradient id="rec-knob" cx=".4" cy=".35" r=".7">${KNOB}</radialGradient>
      <radialGradient id="rec-pilot-g"><stop offset="0" stop-color="#FFE2B0"/><stop offset=".35" stop-color="#FFB25B" stop-opacity=".6"/><stop offset="1" stop-color="#FFB25B" stop-opacity="0"/></radialGradient></defs>
      <rect width="360" height="270" rx="18" fill="url(#rec-wood)"/><rect width="360" height="270" rx="18" fill="url(#rec-wood-lit)"/>
      <g fill="none" stroke="#2B170B" stroke-opacity=".25" stroke-width="1.2"><path d="M0 30C80 26 190 36 360 28"/><path d="M0 74C110 66 220 80 360 70"/><path d="M0 118C90 112 230 124 360 114"/><path d="M0 166C120 158 210 172 360 162"/><path d="M0 214C100 206 240 220 360 210"/><path d="M0 248C130 244 220 254 360 246"/></g>
      <rect x="1" y="1" width="358" height="268" rx="17" fill="none" stroke="#FFD7A3" stroke-opacity=".14" stroke-width="2"/>
      <circle cx="150" cy="146" r="118" fill="url(#rec-band)"/><circle cx="150" cy="132" r="118" fill="url(#rec-plat)"/>
      <circle cx="150" cy="132" r="116" fill="#121115"/>
      <circle cx="318" cy="58" r="24" fill="#19171B"/><circle cx="318" cy="58" r="17" fill="url(#rec-knob)"/>
      <rect x="327" y="226" width="12" height="18" rx="3" fill="#2A272C"/><path d="M328 229h10" stroke="#8C867D" stroke-width="1.5"/>
      <circle cx="34" cy="238" r="14" fill="#19171B"/><circle cx="34" cy="238" r="10.5" fill="url(#rec-knob)"/><path d="M34 238V229" stroke="#4E4A45" stroke-width="2"/>
      <circle cx="62" cy="244" r="4" fill="#3A2A20"/>
      <g class="record-pilot"><circle cx="62" cy="244" r="16" fill="url(#rec-pilot-g)"/><circle cx="62" cy="244" r="3.4" fill="#FFE2B0"/></g></svg>`;

    const DISC_SVG = `<svg viewBox="-114 -114 228 228" aria-hidden="true"><defs>
      <radialGradient id="rec-v"><stop offset="0" stop-color="#1B1B20"/><stop offset=".45" stop-color="#0F0F13"/><stop offset="1" stop-color="#08080B"/></radialGradient>
      <radialGradient id="rec-ls" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#FFF" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient></defs>
      <circle r="114" fill="url(#rec-v)"/><circle r="112.6" fill="none" stroke="#2D2C33" stroke-width="1.4"/>
      <g fill="none" stroke="#26252C" stroke-width=".5">${grooves()}</g>
      <g fill="none" stroke="#050507" stroke-width="1.8"><circle r="93"/><circle r="79"/><circle r="64"/></g>
      <circle r="44" fill="none" stroke="#1C1B21"/>
      <circle r="40" fill="#E8577B"/><circle r="40" fill="url(#rec-ls)"/>
      <g stroke="#FFF1D6" fill="none" stroke-linecap="round"><circle r="36.4" stroke-opacity=".5" stroke-width=".8"/>
      <path d="M-17-22H17" stroke-width="3.2" opacity=".9"/><path d="M-10-15H10" stroke-width="1.8" opacity=".6"/>
      <path d="M-22 15A26 26 0 0 0 22 15" stroke-width="1.3" opacity=".55"/></g>
      <g fill="#FFF1D6"><circle cy="24" r="2.4" opacity=".85"/><circle cx="25" cy="5" r="1.6" opacity=".7"/></g>
      <circle r="3.4" fill="#D9D2C4"/><circle r="1.3" fill="#8F897F"/></svg>`;

    const SHEEN_SVG = `<svg viewBox="-114 -114 228 228" aria-hidden="true"><defs>
      <radialGradient id="rec-sh" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="114"><stop offset="0" stop-color="#FFD9A6" stop-opacity="0"/>
      <stop offset=".38" stop-color="#FFD9A6" stop-opacity="0"/><stop offset=".62" stop-color="#FFD9A6" stop-opacity=".2"/>
      <stop offset=".86" stop-color="#FFD9A6" stop-opacity=".07"/><stop offset="1" stop-color="#FFD9A6" stop-opacity="0"/></radialGradient></defs>
      <path d="M0 0L-42-106A114 114 0 0 1 42-106Z" fill="url(#rec-sh)"/>
      <path d="M0 0L-36 108A114 114 0 0 0 36 108Z" fill="url(#rec-sh)" opacity=".55"/>
      <path d="M-80-81A114 114 0 0 1 80-81" stroke="#FFD9A6" stroke-opacity=".25" stroke-width="1.2" fill="none"/></svg>`;

    const ARM_SVG = `<svg viewBox="0 0 360 270" preserveAspectRatio="none" aria-hidden="true"><defs>
      <linearGradient id="rec-tube" gradientUnits="userSpaceOnUse" x1="315" y1="0" x2="321" y2="0"><stop offset="0" stop-color="#77726B"/><stop offset=".5" stop-color="#F1ECE2"/><stop offset="1" stop-color="#6D6862"/></linearGradient>
      <radialGradient id="rec-wt" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#E9E3D7"/><stop offset=".6" stop-color="#9C968C"/><stop offset="1" stop-color="#4A4642"/></radialGradient>
      <radialGradient id="rec-cap" cx=".4" cy=".35" r=".7">${KNOB}</radialGradient></defs>
      <path d="M323 64L323 242" stroke="#000" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>
      <rect x="308" y="14" width="20" height="28" rx="4" fill="url(#rec-wt)"/><path d="M318 42V52" stroke="#6B665F" stroke-width="4"/>
      <path d="M318 58L318 236" stroke="url(#rec-tube)" stroke-width="5" stroke-linecap="round"/>
      <g transform="rotate(22 318 236)"><rect x="311.5" y="230" width="13" height="28" rx="2.5" fill="#232127"/>
      <rect x="313.5" y="247" width="9" height="10" rx="1.5" fill="#CFC8BB"/><path d="M324.5 233l9-3" stroke="#C9C2B6" stroke-width="2" stroke-linecap="round"/></g>
      <circle cx="318" cy="58" r="9.5" fill="url(#rec-cap)"/><circle cx="318" cy="58" r="3" fill="#6B665F"/></svg>`;

    const pct = (a, b) => (a / b * 100).toFixed(4) + '%';
    const box = { left: pct(150 - 114, 360), top: pct(132 - 114, 270), width: pct(228, 360), height: pct(228, 270) };
    const disc = el('div', { class: 'record-disc', html: DISC_SVG, style: box });
    const arm = el('div', { class: 'record-arm', html: ARM_SVG, style: { transformOrigin: `${pct(318, 360)} ${pct(58, 270)}`, '--record-swing': '33.9deg' } });
    const plane = el('div', { class: 'record-plane', style: { left: pct(20, 400), top: pct(34, 330), width: pct(360, 400), height: pct(270, 330) } },
      el('div', { class: 'record-deck', html: DECK_SVG }), disc, el('div', { class: 'record-sheen', html: SHEEN_SVG, style: box }), arm);
    const rig = el('div', { class: 'record-rig', title: 'Tap to pause/resume record' }, el('div', { class: 'record-base', html: BASE_SVG }), plane);
    root.appendChild(rig);

    const noteEl = el('p', { class: 'direction', text: 'The needle finds the groove. Ready for the memories?', hidden: true });
    const nextTape = el('button', { type: 'button', class: 'tape', text: 'Turn on the projector →', hidden: true });
    dock.append(noteEl, nextTape);

    let seq = [];
    rig.addEventListener('click', () => Audio.toggle());
    nextTape.addEventListener('click', () => {
      Audio.sfx('kachunk');
      goScene('projector', { via: 'dip' });
    });

    scenes.record = {
      root, ui,
      enter() {
        seq.forEach(clearTimeout);
        seq = [];
        setChrome('on');
        musicBtn.hidden = false;
        Room.cue('warm', 1000);
        noteEl.hidden = true;
        nextTape.hidden = true;
        rig.classList.remove('is-down', 'is-spinning');

        seq.push(setTimeout(() => rig.classList.add('is-down', 'is-spinning'), 450));
        seq.push(setTimeout(() => Audio.sfx('crackle'), 1000));
        seq.push(setTimeout(() => { Audio.duck(1, 300); Audio.startMusic(true); }, 1550));
        seq.push(setTimeout(() => showFade(noteEl, true), 1950));
        seq.push(setTimeout(() => showFade(nextTape, true), 2600));
      },
      exit() { seq.forEach(clearTimeout); }
    };
  })();

  /* ------------------------------------------------------------------------
     5. SCENE 3 — OPTICAL 35MM CAROUSEL SLIDE PROJECTOR
     ------------------------------------------------------------------------ */
  (() => {
    const root = document.querySelector('[data-root="projector"]');
    const ui = document.querySelector('[data-ui="projector"]');
    const dock = ui.querySelector('.dock');

    function machineSvg() {
      let ticks = '';
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        ticks += `M${(80 + 33 * c).toFixed(1)} ${(31 + 5.6 * s).toFixed(1)}L${(80 + 47.5 * c).toFixed(1)} ${(31 + 8 * s).toFixed(1)}`;
      }
      return `<defs><radialGradient id="proj-lg"><stop offset="0" class="proj-s-core"/><stop offset=".2" class="proj-s-hot"/><stop offset=".55" class="proj-s-warm"/><stop offset="1" class="proj-s-off"/></radialGradient>
        <linearGradient id="proj-bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2337"/><stop offset="1" stop-color="#101221"/></linearGradient>
        <linearGradient id="proj-tp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3049"/><stop offset="1" stop-color="#20243a"/></linearGradient></defs>
        <g class="proj-lens"><circle cx="80" cy="10" r="34" fill="url(#proj-lg)"/></g>
        <rect x="69" y="7" width="22" height="17" rx="3" fill="#191c2e" stroke="#363b55" stroke-width=".9"/>
        <path d="M69.5 13.5 H90.5" stroke="#2b2f46" stroke-width="1.6"/>
        <g class="proj-lens"><ellipse cx="80" cy="9" rx="10.5" ry="3.4" class="proj-glass"/></g>
        <path d="M34 22 H126 L148 40 H12 Z" fill="url(#proj-tp)" stroke="#3b4163" stroke-width=".8" stroke-linejoin="round"/>
        <path d="M35 22.7 H125" class="proj-rim" stroke-width="1.4" stroke-linecap="round"/>
        <ellipse cx="80" cy="31" rx="50" ry="8.6" fill="#0f1122" stroke="#30354f" stroke-width="1"/>
        <path d="${ticks}" stroke="#3a405d" stroke-width=".7"/>
        <ellipse cx="80" cy="31" rx="31" ry="5.2" fill="#181b2e" stroke="#2c3048" stroke-width=".8"/>
        <ellipse cx="80" cy="31" rx="6" ry="1.9" fill="#363c58"/>
        <path d="M12 40 H148 V68 Q148 72 144 72 H16 Q12 72 12 68 Z" fill="url(#proj-bk)" stroke="#353b58" stroke-width=".8"/>
        <path d="M12.5 40.6 H147.5" stroke="#454c70" stroke-width="1"/>
        <path d="M22 52 H48 M22 56.5 H48 M22 61 H48" stroke="#2a2e46" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="119" cy="59" r="4" fill="#23273b" stroke="#3a4060" stroke-width=".8"/>
        <circle cx="135" cy="50" r="2.1" class="proj-pilot"/>
        <path d="M22 72 h14 v3 h-14 Z M124 72 h14 v3 h-14 Z" fill="#0b0d19"/>`;
    }

    const titleFrame = el('div', { class: 'proj-frame proj-frame--title' },
      el('p', { class: 'label proj-star', text: 'STARRING' }),
      CFG.starringPortrait ? el('img', { class: 'proj-portrait', src: CFG.starringPortrait, alt: CFG.name }) : null,
      el('p', { class: 'proj-name', text: CFG.name }),
      el('p', { class: 'proj-sub', text: `Presented by ${CFG.from} · ${CFG.dateLine}` })
    );

    const slots = [0, 1].map(() => {
      const img = el('img', { class: 'proj-photo', alt: '' });
      return { el: el('div', { class: 'proj-frame' }, img), img, src: '', ratio: 4 / 3 };
    });

    const beamEl = el('div', { class: 'proj-beam' });
    const hitEl = el('div', { class: 'proj-hit', title: 'Tap or swipe for next photo' });
    const machineEl = svgEl('svg', { class: 'proj-machine', viewBox: '0 0 160 80', 'aria-hidden': 'true' });
    machineEl.innerHTML = machineSvg();
    const lensNodes = Array.from(machineEl.querySelectorAll('.proj-lens'));

    const wallEl = el('div', { class: 'proj-wall' }, beamEl, titleFrame, slots[0].el, slots[1].el, hitEl, machineEl);
    root.appendChild(wallEl);

    const capEl = el('p', { class: 'caption', hidden: true });
    const counterEl = el('p', { class: 'counter', hidden: true });
    const nextBtn = el('button', { type: 'button', class: 'tape', text: 'First photo →' });
    const backBtn = el('button', { type: 'button', class: 'ghost', text: '← Back', hidden: true });
    const skipBtn = el('button', { type: 'button', class: 'ghost', text: 'Skip to cake', hidden: true });
    dock.append(capEl, counterEl, el('div', { class: 'dock__row' }, nextBtn, backBtn, skipBtn));

    // Preload natural image aspect ratios so portrait & landscape frames NEVER crop!
    const slides = (CFG.slides || []).map(s => ({ ...s, ratio: 4 / 3 }));
    slides.forEach(s => {
      const im = new Image();
      im.onload = () => {
        if (im.naturalWidth && im.naturalHeight) s.ratio = clamp(im.naturalWidth / im.naturalHeight, 9 / 16, 21 / 9);
      };
      im.src = s.src;
    });

    let k = 0; // 0 = title card, 1..N = slides
    let shown = titleFrame;
    let changing = false;
    let geo = null;
    let dustHandles = [];

    function stopDust() {
      dustHandles.forEach(h => h.stop(250));
      dustHandles = [];
    }
    function startDust() {
      stopDust();
      if (!geo || !geo.w) return;
      const L = geo.L, w = geo.w, lens = geo.mw * (21 / 160), cx = geo.left + geo.Ww / 2, y0 = geo.top + geo.bottom;
      const at = f => w - (w - lens) * f;
      dustHandles = [
        FX.dust({ x: cx - at(0.45) / 2, y: y0 + 2, w: at(0.45), h: Math.max(12, L * 0.45) }, 12),
        FX.dust({ x: cx - at(0.85) / 2, y: y0 + L * 0.45, w: at(0.85), h: Math.max(12, L * 0.42) }, 8)
      ];
    }

    function layoutWall() {
      const W = window.innerWidth || 390, H = window.innerHeight || 844;
      const dockH = Math.max(178, dock.getBoundingClientRect().height + 16);
      wallEl.style.setProperty('--proj-dock', dockH + 'px');
      const r = wallEl.getBoundingClientRect();
      const Ww = Math.max(160, r.width), Hw = Math.max(180, r.height);
      const beamLen = Math.round(clamp(Hw * 0.17, 50, 108));
      const mw = Math.round(clamp(Math.min(W * 0.27, Hw * 0.28), 72, 148));
      const mh = mw / 2;
      const maxW = W >= 1024 ? Math.min(Ww, 900, W * 0.68) : Ww;
      const below = mh * (1 - 9 / 80);
      const maxH = Math.min(Hw - beamLen - below, H * (W < 600 ? 0.46 : 0.56));

      let hmax = Math.min(maxW / (4 / 3), maxH);
      slides.forEach(s => { hmax = Math.max(hmax, Math.min(maxW / s.ratio, maxH)); });

      const top0 = Math.max(0, (Hw - hmax - beamLen - below) / 2);
      const cy = top0 + hmax / 2;
      const lensY = top0 + hmax + beamLen;
      geo = { Ww, Hw, left: r.left, top: r.top, maxW, cy, lensY, mw, mh, hcap: Math.min(maxH, 2 * cy, 2 * (lensY - 46 - cy)) };
      machineEl.style.width = mw + 'px';
      machineEl.style.top = Math.round(lensY - mh * (9 / 80)) + 'px';
    }

    function placeFrame(frame, ratio) {
      if (!geo || !frame) return;
      const h = Math.min(geo.maxW / ratio, geo.hcap);
      const w = h * ratio;
      const x = (geo.Ww - w) / 2;
      const y = geo.cy - h / 2;
      const lensW = geo.mw * (21 / 160);
      const pad = w * 0.006;

      [frame, hitEl].forEach(n => {
        n.style.left = x.toFixed(1) + 'px';
        n.style.top = y.toFixed(1) + 'px';
        n.style.width = w.toFixed(1) + 'px';
        n.style.height = h.toFixed(1) + 'px';
      });
      beamEl.style.clipPath = `polygon(${(x - pad).toFixed(1)}px 0, ${(x + w + pad).toFixed(1)}px 0, ${(geo.Ww / 2 + lensW / 2).toFixed(1)}px 100%, ${(geo.Ww / 2 - lensW / 2).toFixed(1)}px 100%)`;
      geo.w = w;
      geo.bottom = y + h;
      geo.L = Math.max(24, geo.lensY - geo.bottom);
      beamEl.style.top = (geo.bottom - 3).toFixed(1) + 'px';
      beamEl.style.height = (geo.L + 3).toFixed(1) + 'px';
    }

    function setLamp(op) {
      beamEl.style.opacity = String(op);
      lensNodes.forEach(n => { n.style.opacity = String(op); });
    }

    function syncControls() {
      const N = slides.length;
      if (k === 0) {
        capEl.hidden = true;
        counterEl.hidden = true;
        nextBtn.textContent = 'First photo →';
        backBtn.hidden = true;
        skipBtn.hidden = true;
      } else {
        capEl.textContent = slides[k - 1].caption;
        showFade(capEl, true);
        counterEl.innerHTML = `PHOTO <b>${k}</b> / ${N}`;
        counterEl.hidden = false;
        nextBtn.textContent = k < N ? 'Next photo →' : 'Bring out the cake →';
        backBtn.hidden = false;
        skipBtn.hidden = !(N >= 3 && k < N);
      }
    }

    function goSlide(delta) {
      if (changing) return;
      const to = k + delta;
      if (to < 0) return;
      if (to > slides.length) {
        goScene('cake', { via: 'dip' });
        return;
      }
      changing = true;
      Audio.sfx('kachunk');
      const old = shown;
      old.style.opacity = '0';
      setLamp(0.55);

      const finishSwap = (frame, ratio) => {
        setTimeout(() => {
          if (currentScene !== 'projector') { changing = false; return; }
          k = to;
          placeFrame(frame, ratio);
          frame.style.opacity = '1';
          setLamp(1);
          shown = frame;
          syncControls();
          startDust();
          changing = false;
        }, 150);
      };

      if (to === 0) {
        finishSwap(titleFrame, 4 / 3);
      } else {
        const s = slides[to - 1];
        const slot = slots.find(sl => sl.el !== shown) || slots[0];
        slot.src = s.src;
        slot.img.src = s.src;
        slot.img.alt = s.caption || '';
        const dec = slot.img.decode ? slot.img.decode().catch(() => {}) : Promise.resolve();
        Promise.race([dec, new Promise(r => setTimeout(r, 450))]).then(() => {
          if (slot.img.naturalWidth && slot.img.naturalHeight) {
            s.ratio = clamp(slot.img.naturalWidth / slot.img.naturalHeight, 9 / 16, 21 / 9);
          }
          slot.ratio = s.ratio;
          finishSwap(slot.el, s.ratio);
        });
      }
    }

    // Swipe & tap on projection wall
    let sx = 0, swiping = false;
    hitEl.addEventListener('pointerdown', e => { sx = e.clientX; swiping = true; });
    hitEl.addEventListener('pointerup', e => {
      if (!swiping) return;
      swiping = false;
      const dx = e.clientX - sx;
      if (dx < -45) goSlide(1);
      else if (dx > 45) goSlide(-1);
      else goSlide(1);
    });
    nextBtn.addEventListener('click', () => goSlide(1));
    backBtn.addEventListener('click', () => goSlide(-1));
    skipBtn.addEventListener('click', () => goScene('cake', { via: 'dip' }));

    scenes.projector = {
      root, ui,
      enter() {
        k = 0;
        changing = false;
        shown = titleFrame;
        setChrome('on');
        Room.cue('house', 1100);
        titleFrame.style.opacity = '0';
        slots.forEach(s => { s.el.style.opacity = '0'; });
        setLamp(0);
        syncControls();
        setTimeout(() => {
          layoutWall();
          placeFrame(titleFrame, 4 / 3);
          setTimeout(() => setLamp(1), 220);
          setTimeout(() => {
            titleFrame.style.opacity = '1';
            startDust();
          }, 480);
        }, 40);
      },
      exit() { stopDust(); },
      resize() {
        if (currentScene !== 'projector') return;
        layoutWall();
        const ratio = k === 0 ? 4 / 3 : slides[k - 1].ratio;
        placeFrame(shown, ratio);
        startDust();
      }
    };
  })();

  /* ------------------------------------------------------------------------
     6. SCENE 4 — ARTISAN DUAL-LIT CAKE + STRIKE-A-MATCH + CARRY FLAME + BLOW
     ------------------------------------------------------------------------ */
  const CakeAPI = (() => {
    const root = document.querySelector('[data-root="cake"]');
    const ui = document.querySelector('[data-ui="cake"]');
    const dock = ui.querySelector('.dock');

    const VB = '-124 0 248 248', UW = 200, UH = 248, TOP_Y = 90, TOP_RX = 100, TOP_RY = 15;
    const PLAIN_H = 56, WICK = 5.5, FLAME_W = 14, FLAME_H = 27;
    const STAND_RX = 48, FOOT_Y = 234, LIFT = 28, CATCH = 22;
    const WICK_FRESH = '#EFE3CF', WICK_BURNT = '#1D1416', HEAD = '#B8333F', HEAD_BURNT = '#2B1D1A';
    const FLAME_D = 'M10 .5C12.2 8.6 18.6 16.4 18.6 26.6 18.6 34.2 14.8 39.5 10 39.5S1.4 34.2 1.4 26.6C1.4 16.4 7.8 8.6 10 .5Z';

    const f = n => (Math.round(n * 10) / 10).toString();
    const px = n => Math.round(n * 10) / 10 + 'px';
    const pctX = xu => f((xu + UW / 2) / UW * 100) + '%';
    const pctY = yu => f(yu / UH * 100) + '%';
    const pctW = wu => f(wu / UW * 100) + '%';
    const yTop = x => TOP_Y + TOP_RY * Math.sqrt(Math.max(0, 1 - (x / TOP_RX) ** 2));

    function glazePath() {
      let s = 5;
      const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      let d = `M-100 ${TOP_Y}L-100 ${f(yTop(-100) + 5)}`, x = -100;
      const yb = v => yTop(v) + 5;
      while (x < 100) {
        const x1 = Math.min(100, x + 5 + rnd() * 7);
        if (rnd() < 0.74 && x > -99 && x1 < 99) {
          const mid = (x + x1) / 2, face = Math.sqrt(Math.max(0, 1 - (mid / 100) ** 2));
          const depth = (6 + rnd() * (rnd() < 0.3 ? 34 : 18)) * (0.35 + 0.65 * face);
          d += `C${f(x)} ${f(yb(x) + depth)} ${f(x1)} ${f(yb(x1) + depth)} ${f(x1)} ${f(yb(x1))}`;
        } else d += `L${f(x1)} ${f(yb(x1))}`;
        x = x1;
      }
      return d + `L100 ${TOP_Y}Z`;
    }
    function pearls() {
      let out = '';
      for (let i = 0; i <= 16; i++) {
        const x = -96 + i * 12, y = 178 + TOP_RY * Math.sqrt(1 - (x / 100) ** 2) + 0.5;
        const r = 4.3 + 1.1 * (1 - Math.abs(x) / 100);
        out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
      }
      return out;
    }

    const CAKE_MARKUP = `<defs>
      <linearGradient id="ck-side" x1="0" x2="1"><stop offset="0" stop-color="#3E1D20"/><stop offset=".15" stop-color="#97563F"/><stop offset=".5" stop-color="#E3A27A"/><stop offset=".85" stop-color="#97563F"/><stop offset="1" stop-color="#3E1D20"/></linearGradient>
      <linearGradient id="ck-side-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9A6" stop-opacity=".36"/><stop offset=".38" stop-color="#FFD9A6" stop-opacity="0"/><stop offset="1" stop-color="#1A0D10" stop-opacity=".38"/></linearGradient>
      <radialGradient id="ck-top" cx=".5" cy="-.1" r="1.1"><stop offset="0" stop-color="#FFF6E2"/><stop offset=".55" stop-color="#F6DDB8"/><stop offset="1" stop-color="#D39A70"/></radialGradient>
      <linearGradient id="ck-glaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9AB2"/><stop offset=".35" stop-color="#E8577B"/><stop offset="1" stop-color="#A8304F"/></linearGradient>
      <linearGradient id="ck-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E0BD"/><stop offset="1" stop-color="#A88A6C"/></linearGradient>
      <linearGradient id="ck-stem" x1="0" x2="1"><stop offset="0" stop-color="#2E2024"/><stop offset=".5" stop-color="#8A6A58"/><stop offset="1" stop-color="#2E2024"/></linearGradient>
      <linearGradient id="ck-round" x1="0" x2="1"><stop offset="0" stop-color="#FFF" stop-opacity=".42"/><stop offset=".3" stop-color="#FFF" stop-opacity="0"/><stop offset=".62" stop-color="#3A0F1C" stop-opacity="0"/><stop offset="1" stop-color="#3A0F1C" stop-opacity=".34"/></linearGradient>
      <pattern id="ck-twist" width="7" height="9" patternUnits="userSpaceOnUse" patternTransform="skewY(-38)"><rect width="7" height="9" fill="#F7E2C8"/><rect width="7" height="3.3" fill="#E8577B"/></pattern>
      <filter id="ck-soft" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>
    </defs>
    <g id="cake-scene">
      <ellipse cx="0" cy="235" rx="112" ry="5" fill="#000" opacity=".6" filter="url(#ck-soft)"/>
      <path d="M-12 203L12 203 15.5 227-15.5 227Z" fill="url(#ck-stem)"/>
      <ellipse cx="0" cy="227.5" rx="${STAND_RX}" ry="7" fill="#4A3530"/><ellipse cx="0" cy="226" rx="${STAND_RX}" ry="5.5" fill="#9C7F68"/>
      <ellipse cx="0" cy="190" rx="122" ry="15.5" fill="#5A4038"/><ellipse cx="0" cy="187.5" rx="122" ry="14" fill="url(#ck-plate)"/>
      <path d="M-100 ${TOP_Y}V178A100 15 0 0 0 100 178V${TOP_Y}Z" fill="url(#ck-side)"/>
      <path d="M-100 ${TOP_Y}V178A100 15 0 0 0 100 178V${TOP_Y}Z" fill="url(#ck-side-v)"/>
      <path d="M-99 94V178M99 94V178" stroke="#FFB5C4" stroke-opacity=".6" stroke-width="1.8"/>
      <g fill="#F4D7B2">${pearls()}</g>
      <path d="${glazePath()}" fill="url(#ck-glaze)"/>
      <ellipse cx="0" cy="${TOP_Y}" rx="${TOP_RX}" ry="${TOP_RY}" fill="url(#ck-top)"/>
      <path d="M-96 86A100 15 0 0 1 96 86" fill="none" stroke="#FFF6E2" stroke-width="2.6" stroke-linecap="round"/>
      <g class="cake-candles"></g>
    </g>`;

    const MATCHBOX_SVG = `<svg viewBox="0 0 88 64" aria-hidden="true">
      <path d="M14 30H80V44L74 56H8V42Z" fill="#120C11"/>
      <g class="cake-mb-lit"><ellipse cx="44" cy="57.5" rx="40" ry="3.6" fill="#000" opacity=".45"/>
      <path d="M14 30H80L74 42H8Z" fill="#6A4E86"/><path d="M14 30H80L79 32H13Z" fill="#8A6CA6" opacity=".8"/>
      <path d="M8 42H74V56H8Z" fill="#4C3766"/><path d="M74 42 80 30V44L74 56Z" fill="#33244A"/>
      <rect x="10" y="45" width="62" height="7.5" fill="#7A4A3A"/>
      <path d="M10 45.6H72" stroke="#FFB25B" stroke-width="1.3"/>
      <path d="M10 49h62" stroke="#4A2A22" stroke-width=".9" stroke-dasharray="1.4 1.8"/>
      <path d="M31 32H58L55 40H28Z" fill="#FFF1D6"/>
      <path d="M43 32.9c2.2 2.3 2.7 4.3.7 6.3-2-.5-3.1-2.1-.7-6.3Z" fill="#E8577B"/></g></svg>`;

    function makeFlame(id, small = false) {
      const shape = svgEl('svg', { class: 'cake-flame__shape', viewBox: '0 0 20 40', preserveAspectRatio: 'none' },
        svgEl('defs', null,
          svgEl('radialGradient', { id: 'fg-' + id, cx: '.5', cy: '.74', r: '.68' },
            svgEl('stop', { offset: '0', 'stop-color': '#FFF1D6' }),
            svgEl('stop', { offset: '.4', 'stop-color': '#FFF1D6', 'stop-opacity': '.96' }),
            svgEl('stop', { offset: '.72', 'stop-color': '#FFB25B', 'stop-opacity': '.92' }),
            svgEl('stop', { offset: '1', 'stop-color': '#FFB25B', 'stop-opacity': '0' })
          )
        ),
        svgEl('path', { d: FLAME_D, fill: `url(#fg-${id})` }),
        svgEl('ellipse', { cx: '10', cy: '29', rx: '3.4', ry: '6.4', fill: '#FFF1D6', opacity: '.92' }),
        svgEl('ellipse', { cx: '10', cy: '37.2', rx: '4.2', ry: '1.9', fill: 'rgba(120,146,230,.36)' })
      );
      const seed = typeof id === 'number' ? id : 4;
      const body = el('span', { class: 'cake-flame__body', style: { '--cake-fd': (-((seed * 0.37) % 1.1)).toFixed(2) + 's' } },
        el('i', { class: 'cake-flame__halo' }), shape);
      const lean = el('span', { class: 'cake-flame__lean' }, body);
      const wrap = el('span', { class: 'cake-flame' + (small ? ' cake-flame--match' : ''), hidden: true }, lean);
      if (!small) wrap.style.width = pctW(FLAME_W);
      return { el: wrap, lean };
    }

    const carryEl = el('div', { class: 'cake-carry', hidden: true });
    const darkSvg = svgEl('svg', { class: 'cake-art cake-art--dark', viewBox: VB, 'aria-hidden': 'true' });
    darkSvg.innerHTML = '<defs><filter id="ck-night" x="-10%" y="-10%" width="120%" height="120%"><feFlood flood-color="#120C11"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs><use href="#cake-scene" filter="url(#ck-night)"/>';
    const litSvg = svgEl('svg', { class: 'cake-art cake-art--lit', viewBox: VB, 'aria-hidden': 'true' });
    litSvg.innerHTML = CAKE_MARKUP;
    const glowEl = el('i', { class: 'cake-glow' });
    const flamesEl = el('div', { class: 'cake-flames' });
    const hitsEl = el('div', { class: 'cake-hits' });
    const mbEl = el('div', { class: 'cake-matchbox', html: MATCHBOX_SVG, title: 'Swipe or tap to strike a match' });
    const mbArt = mbEl.firstChild;

    const matchHead = svgEl('ellipse', { cx: '0', cy: '1.2', rx: '2.9', ry: '3.9', fill: HEAD });
    const matchStick = svgEl('svg', { class: 'cake-match__stick', viewBox: '-6 -6 12 62' },
      svgEl('rect', { x: '-1.5', y: '2', width: '3', height: '50', rx: '1', fill: '#E2C29A' }),
      svgEl('rect', { x: '-1.5', y: '2', width: '1.1', height: '50', fill: '#FFF', opacity: '.3' }),
      matchHead
    );
    const matchTilt = el('span', { class: 'cake-match__tilt' }, matchStick);
    const matchFlame = makeFlame('match', true);
    const flareEl = el('i', { class: 'cake-flare', hidden: true });
    const matchEl = el('span', { class: 'cake-match' }, matchTilt, flareEl, matchFlame.el);

    cakeSlot.append(carryEl, darkSvg, litSvg, glowEl, flamesEl, hitsEl, mbEl, matchEl);

    // Dock controls
    const lineEl = el('p', { class: 'direction', text: 'First, strike a match to light your candles.', hidden: true });
    const counterEl = el('p', { class: 'counter', hidden: true });
    const wishEl = el('p', { class: 'line', text: 'Close your eyes. Make a wish.', hidden: true });
    const strikeBtn = el('button', { type: 'button', class: 'tape', text: 'Strike a match', hidden: true });
    const lightAllBtn = el('button', { type: 'button', class: 'tape', text: 'Light all candles', hidden: true });
    const holdBtn = el('button', { type: 'button', class: 'tape tape--hold', text: 'Hold to blow out', hidden: true });
    const holdSlot = el('div', { class: 'cake-holdslot', hidden: true }, holdBtn);
    const micBtn = el('button', { type: 'button', class: 'ghost', text: 'Or blow into your mic', hidden: true });
    const micStatus = el('p', { class: 'note', hidden: true });
    const micSlot = el('div', { class: 'cake-micslot', hidden: true }, micBtn, micStatus);
    dock.append(lineEl, counterEl, wishEl, strikeBtn, lightAllBtn, holdSlot, micSlot);

    // Build candles: either age digit candles (if CFG.age is set) or classic twisted striped candles
    const digitsStr = CFG.age && /^\d{1,3}$/.test(String(CFG.age).trim()) ? String(CFG.age).trim() : null;
    const N = digitsStr ? digitsStr.length : clamp(CFG.candleCount || 5, 3, 7);
    const cands = [];
    const holderG = litSvg.querySelector('.cake-candles');
    const stepX = digitsStr ? (N > 1 ? 58 : 64) : (N <= 5 ? 42 : Math.max(26, 176 / (N - 1)));
    for (let i = 0; i < N; i++) {
      const x = (i - (N - 1) / 2) * stepX;
      const k = (x / 92) ** 2;
      const base = digitsStr ? 91 + 3 * k : 88 + 6 * k;
      const top = base - (digitsStr ? 58 : PLAIN_H);
      const tipY = top - WICK;
      const wickPath = svgEl('path', { d: `M0 ${f(top - base + 0.6)}V${f(tipY - base)}`, stroke: WICK_FRESH, 'stroke-width': '1.6', 'stroke-linecap': 'round', fill: 'none' });
      const kids = [svgEl('ellipse', { cx: '0', cy: '1', rx: digitsStr ? '18' : '5.4', ry: digitsStr ? '2.4' : '1.7', fill: '#6B3A33', opacity: '.5' })];
      if (digitsStr) {
        const ch = digitsStr[i];
        kids.push(
          svgEl('text', { x: '0', y: '0', 'font-size': '70', 'font-family': '"Bungee Hairline", sans-serif', 'text-anchor': 'middle', fill: 'none', stroke: '#5E2F37', 'stroke-width': '10', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', transform: 'translate(.9 1.1)' }, document.createTextNode(ch)),
          svgEl('text', { x: '0', y: '0', 'font-size': '70', 'font-family': '"Bungee Hairline", sans-serif', 'text-anchor': 'middle', fill: 'none', stroke: 'url(#ck-twist)', 'stroke-width': '7.4', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, document.createTextNode(ch)),
          svgEl('text', { x: '0', y: '0', 'font-size': '70', 'font-family': '"Bungee Hairline", sans-serif', 'text-anchor': 'middle', fill: 'none', stroke: '#FFF', 'stroke-opacity': '.4', 'stroke-width': '1.3', transform: 'translate(-1.4 -1.3)' }, document.createTextNode(ch))
        );
      } else {
        kids.push(
          svgEl('rect', { x: '-3.5', y: f(-PLAIN_H), width: '7', height: f(PLAIN_H), rx: '1.6', fill: 'url(#ck-twist)' }),
          svgEl('rect', { x: '-3.5', y: f(-PLAIN_H), width: '7', height: f(PLAIN_H), rx: '1.6', fill: 'url(#ck-round)' }),
          svgEl('ellipse', { cx: '0', cy: f(-PLAIN_H), rx: '3.5', ry: '1.2', fill: '#FFEAD0' })
        );
      }
      kids.push(wickPath);
      const g = svgEl('g', { transform: `translate(${f(x)} ${f(base)})` }, kids);
      holderG.appendChild(g);

      const flame = makeFlame(i, false);
      flame.el.style.left = pctX(x);
      flame.el.style.top = pctY(tipY + 2.5);
      flame.el.style.marginLeft = '-' + pctW(FLAME_W / 2);
      flame.el.style.marginTop = '-' + pctW(FLAME_H);
      flame.el.style.height = pctY(FLAME_H);
      flamesEl.appendChild(flame.el);

      const btn = el('button', {
        type: 'button', class: 'cake-candle', 'aria-label': `Light candle ${i + 1}`, hidden: true,
        style: { left: pctX(x), width: pctW(stepX), top: `calc(${pctY(tipY)} - 24px)`, height: `calc(${pctY(base + 4 - tipY)} + 24px)` }
      });
      hitsEl.appendChild(btn);

      const item = { i, x, base, tipX: x, tipY, wick: wickPath, flame, btn, lit: false, pending: false, dir: 0.84 + (i % 3) * 0.1 };
      btn.addEventListener('click', () => requestLight(i));
      cands.push(item);
    }

    let struck = false, allDone = false, blown = false, nLit = 0;
    let queue = [], lightingCur = -1, homeTimer = 0, wishTimers = [];
    let G = { w: 200, h: 248, u: 1, artW: 80, held: { x: 220, y: 90 }, lying: { x: 240, y: 210 }, fp: 7 };
    let mT = { x: 0, y: 0 };
    let kHold = 0, kMic = 0, holdRaf = 0, holdStart = 0;
    let micStream = null, micCtx = null, micActive = false;

    function setOwnLight(k, ms = 300) {
      cakeSlot.style.setProperty('--cake-t', ms + 'ms');
      cakeSlot.style.setProperty('--cake-own', String(clamp(k, 0, 1).toFixed(3)));
    }

    function applyLean() {
      const k = Math.max(kHold, kMic);
      cakeSlot.classList.toggle('is-blowing', k > 0.05);
      cands.forEach(c => {
        c.flame.lean.style.transform = k > 0.005 ? `rotate(${(15 * k * c.dir).toFixed(1)}deg) scale(${(1 - 0.42 * k).toFixed(3)})` : '';
      });
    }

    function fitTable() {
      const inner = shotTable.clientHeight - (parseFloat(getComputedStyle(shotTable).paddingTop) || 0) - (parseFloat(getComputedStyle(shotTable).paddingBottom) || 0);
      const foot = parseFloat(getComputedStyle(shotTable).getPropertyValue('--sign-foot')) || 0;
      const hS = cakeSlot.offsetHeight;
      const over = signSlot.offsetHeight - foot + hS - inner;
      const m = over > 2 ? Math.min(Math.ceil(over), Math.round(0.42 * hS)) : 0;
      cakeSlot.style.marginTop = m ? -m + 'px' : '';
    }

    function layoutProps() {
      const w = cakeSlot.clientWidth, h = cakeSlot.clientHeight;
      if (!w || !h) return false;
      fitTable();
      const u = w / UW;
      const box = cakeSlot.getBoundingClientRect();
      const table = cakeSlot.parentNode.getBoundingClientRect();
      const sc = box.width / w || 1;
      const right = (table.right - box.left) / sc - 14;
      const mbW = Math.max(82, 76 * u), mbH = mbW * 64 / 88, artW = clamp(76 * u, 52, mbW);
      const standR = w / 2 + STAND_RX * u, kh = mbW / 88, k = artW / 88;
      const mbL = Math.min(standR + clamp(right - standR - mbW - 4, 6, Math.min(115, 0.45 * w)), right - mbW);
      const mbT = FOOT_Y * u - mbH * 56 / 64;
      const artT = 56 * (kh - k);

      mbEl.style.left = px(mbL); mbEl.style.top = px(mbT);
      mbEl.style.width = px(mbW); mbEl.style.height = px(mbH);
      mbArt.style.top = px(artT); mbArt.style.width = px(artW); mbArt.style.height = px(64 * k);

      G = {
        w, h, u, artW,
        lying: { x: mbL + 71 * k, y: mbT + artT + 35 * k },
        held: { x: Math.min(right - 8, Math.max(mbL + 0.44 * artW, w + 16 * u)), y: Math.min(108 * u, mbT + artT - 20 * k) },
        fp: 7 * u
      };
      matchEl.style.left = px(G.held.x);
      matchEl.style.top = px(G.held.y);
      matchEl.style.setProperty('--cake-mk', k.toFixed(3));
      matchEl.style.setProperty('--cake-mu', u.toFixed(3) + 'px');

      // Place candle room light pool right over the flame row
      const midC = cands[Math.floor(cands.length / 2)] || cands[0];
      const fy = box.top + (midC.tipY - 10) * (box.height / UH);
      Room.place({ candle: { x: box.left + box.width / 2, y: fy, r: Math.max(280, box.width * 1.9) } });
      return true;
    }

    function matchSet(x, y) {
      stopAnims(matchEl);
      mT.x = x; mT.y = y;
      matchEl.style.translate = `${px(x)} ${px(y)}`;
    }
    function matchGlide(x, y, ms) {
      stopAnims(matchEl);
      const from = `${px(mT.x)} ${px(mT.y)}`, to = `${px(x)} ${px(y)}`;
      mT.x = x; mT.y = y;
      matchEl.style.translate = to;
      return anim(matchEl, [{ translate: from }, { translate: to }], { duration: ms, easing: 'cubic-bezier(0.65,0,0.35,1)', fill: 'none' });
    }
    function matchTiltTo(deg, ms) {
      const from = matchTilt.style.rotate || '20deg', to = deg + 'deg';
      stopAnims(matchTilt);
      matchTilt.style.rotate = to;
      if (ms) anim(matchTilt, [{ rotate: from }, { rotate: to }], { duration: ms, easing: 'ease-out', fill: 'none' });
    }
    function slotScale() { const b = cakeSlot.getBoundingClientRect(); return { b, s: b.width / (G.w || b.width || 1) }; }
    function headAt() { const q = slotScale(); return { x: q.b.left + (G.held.x + mT.x) * q.s, y: q.b.top + (G.held.y + mT.y) * q.s }; }
    function offsetFor(vx, vy) {
      const q = slotScale();
      return { x: (vx - q.b.left) / q.s - G.held.x, y: (vy - q.b.top) / q.s + G.fp - G.held.y };
    }
    function wickAt(c) {
      const b = cakeSlot.getBoundingClientRect();
      return { x: b.left + (c.tipX + UW / 2) / UW * b.width, y: b.top + c.tipY / UH * b.height };
    }

    function flameOn(fl, grow = true) {
      stopAnims(fl.el);
      fl.el.hidden = false;
      fl.lean.style.transform = '';
      if (grow) anim(fl.el, [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 290, easing: 'ease-out' });
    }
    function flameOut(fl, ms = 120) {
      if (fl.el.hidden) return;
      stopAnims(fl.el);
      anim(fl.el, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0.2 }], { duration: ms, easing: 'ease-in' }).then(() => {
        fl.el.hidden = true;
      });
    }

    function updateCounter() {
      counterEl.innerHTML = `CANDLES LIT <b>${nLit}</b> / ${N}`;
      counterEl.hidden = false;
    }

    function strikeMatch() {
      if (struck || blown) return;
      struck = true;
      Audio.sfx('strike');
      haptic(15);
      mbEl.classList.add('is-spent');
      const p = headAt();
      FX.sparks(p.x, p.y - 3, 18);
      flareEl.hidden = false;
      anim(flareEl, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.45)' }], { duration: 210, easing: 'ease-out' })
        .then(() => { flareEl.hidden = true; });

      matchHead.setAttribute('fill', HEAD);
      flameOn(matchFlame, true);
      matchGlide(0, 0, 260);
      matchTiltTo(20, 260);

      lineEl.textContent = 'Drag the match across the candles — or tap to light them.';
      showFade(lineEl, false);
      updateCounter();
      strikeBtn.hidden = true;
      showFade(lightAllBtn, true);
      carryEl.hidden = false;
      cands.forEach(c => { c.btn.hidden = c.lit; });
    }

    function catchCandle(i) {
      const c = cands[i];
      if (!c || c.lit || blown) return;
      c.lit = true;
      c.pending = false;
      c.btn.hidden = true;
      c.wick.setAttribute('stroke', WICK_BURNT);
      flameOn(c.flame, true);
      Audio.sfx('catch');
      haptic(10);
      nLit++;
      setOwnLight(nLit / N, 300);
      Room.blend('warm', 'candle', nLit / N, 350);
      updateCounter();
      if (nLit >= N) finishLighting();
    }

    function runQueue() {
      if (lightingCur >= 0 || allDone) return;
      clearTimeout(homeTimer);
      const next = queue.shift();
      if (next === undefined) {
        homeTimer = setTimeout(() => { if (!allDone && !carryId) matchGlide(0, 0, 280); }, 340);
        return;
      }
      lightingCur = next;
      const w = wickAt(cands[next]);
      const o = offsetFor(w.x, w.y);
      matchGlide(o.x, o.y, 210).then(() => {
        lightingCur = -1;
        catchCandle(next);
        runQueue();
      });
    }

    function requestLight(i) {
      const c = cands[i];
      if (!c || c.lit || c.pending || !struck || allDone || blown) return;
      c.pending = true;
      c.btn.hidden = true;
      queue.push(i);
      runQueue();
    }

    function lightAll() {
      if (!struck || allDone || blown) return;
      lightAllBtn.disabled = true;
      cands.forEach(c => {
        if (!c.lit && !c.pending) {
          c.pending = true;
          c.btn.hidden = true;
          queue.push(c.i);
        }
      });
      runQueue();
    }

    function finishLighting() {
      if (allDone) return;
      allDone = true;
      queue = [];
      lightingCur = -1;
      carryEl.hidden = true;
      lightAllBtn.hidden = true;
      lightAllBtn.disabled = false;
      hideFade(counterEl, 250);
      hideFade(lineEl, 250);

      // Shake out the match with a puff of smoke!
      const p = headAt();
      flameOut(matchFlame, 140);
      matchHead.setAttribute('fill', HEAD_BURNT);
      FX.puff(p.x, p.y - 6);
      anim(matchTilt, [{ rotate: '20deg' }, { rotate: '2deg' }, { rotate: '36deg' }, { rotate: '9deg' }, { rotate: '20deg' }], { duration: 380 });
      wishTimers.push(setTimeout(() => {
        anim(matchEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 280 }).then(() => { matchEl.hidden = true; });
      }, 400));

      wishTimers.push(setTimeout(() => enterWishPhase(), 1100));
    }

    function enterWishPhase() {
      setShotState('pushed', false);
      setChrome('dim');
      Audio.hush(2400);
      wishEl.textContent = 'Close your eyes. Make a wish.';
      showFade(wishEl, true);
      holdSlot.hidden = false;
      holdBtn.hidden = true;
      micSlot.hidden = false;
      micBtn.hidden = true;
      micStatus.hidden = true;

      wishTimers.push(setTimeout(() => {
        if (blown) return;
        showFade(holdBtn, true);
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          micBtn.textContent = 'Or blow into your mic';
          showFade(micBtn, true);
        }
      }, 1750));
    }

    function stopMic() {
      micActive = false;
      kMic = 0;
      applyLean();
      if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
      if (micCtx) { micCtx.close().catch(() => {}); micCtx = null; }
    }

    function blowOut() {
      if (blown) return;
      blown = true;
      stopMic();
      cancelAnimationFrame(holdRaf);
      kHold = 0;
      holdBtn.style.setProperty('--hold', '0');

      const step = 62;
      cands.forEach((c, j) => {
        setTimeout(() => {
          const w = wickAt(c), left = N - j - 1;
          flameOut(c.flame, 120);
          FX.embers([w], 1250);
          FX.smoke(w.x, w.y, 3500, c.i + 1);
          setOwnLight(left / N, 120);
          Room.blend('black', 'candle', left / N, 120);
        }, j * step);
      });

      setTimeout(() => {
        nLit = 0;
        wishTime = new Date();
        goScene('peak', { via: 'cut' });
      }, (N - 1) * step + 130);
    }

    // Matchbox swipe or tap
    let mbDrag = false, mbSx = 0, mbMoved = false;
    mbEl.addEventListener('pointerdown', e => {
      if (struck) return;
      mbDrag = true; mbSx = e.clientX; mbMoved = false;
      try { mbEl.setPointerCapture(e.pointerId); } catch (_) {}
    });
    mbEl.addEventListener('pointermove', e => {
      if (!mbDrag || struck) return;
      const dx = e.clientX - mbSx;
      if (Math.abs(dx) > 6) mbMoved = true;
      matchSet(G.lying.x - G.held.x + clamp(dx, -0.62 * G.artW, 0.25 * G.artW), G.lying.y - G.held.y);
    });
    function endMb(e) {
      if (!mbDrag || struck) return;
      mbDrag = false;
      const dx = e.clientX - mbSx;
      if (Math.abs(dx) >= 48 || !mbMoved) strikeMatch();
      else matchGlide(G.lying.x - G.held.x, G.lying.y - G.held.y, 200);
    }
    mbEl.addEventListener('pointerup', endMb);
    mbEl.addEventListener('pointercancel', endMb);
    strikeBtn.addEventListener('click', strikeMatch);
    lightAllBtn.addEventListener('click', lightAll);

    // Carry the burning match with your finger across wicks!
    let carryId = null, carryMoved = false, carrySx = 0, carrySy = 0;
    function carryTo(x, y) {
      const o = offsetFor(x, y - LIFT);
      matchSet(o.x, o.y);
      cands.forEach(c => {
        if (c.lit || c.pending) return;
        const w = wickAt(c);
        if (Math.hypot(w.x - x, w.y - (y - LIFT)) <= CATCH) catchCandle(c.i);
      });
    }
    carryEl.addEventListener('pointerdown', e => {
      if (!struck || allDone || blown) return;
      carryId = e.pointerId; carrySx = e.clientX; carrySy = e.clientY; carryMoved = false;
      try { carryEl.setPointerCapture(e.pointerId); } catch (_) {}
      carryTo(e.clientX, e.clientY);
    });
    carryEl.addEventListener('pointermove', e => {
      if (e.pointerId !== carryId) return;
      if (Math.abs(e.clientX - carrySx) + Math.abs(e.clientY - carrySy) > 10) carryMoved = true;
      carryTo(e.clientX, e.clientY);
    });
    function endCarry(e) {
      if (e.pointerId !== carryId) return;
      carryId = null;
      if (!carryMoved && !allDone) {
        const nextUnlit = cands.find(c => !c.lit && !c.pending);
        if (nextUnlit) requestLight(nextUnlit.i);
      } else if (!allDone && lightingCur < 0) {
        matchGlide(0, 0, 280);
      }
    }
    carryEl.addEventListener('pointerup', endCarry);
    carryEl.addEventListener('pointercancel', endCarry);

    // Hold-to-blow tape
    let holdActive = false;
    function stepHold(ts) {
      if (!holdActive || blown) return;
      const p = clamp((ts - holdStart) / 1150, 0, 1);
      kHold = p;
      holdBtn.style.setProperty('--hold', p.toFixed(3));
      applyLean();
      if (p >= 1) { holdActive = false; blowOut(); return; }
      holdRaf = requestAnimationFrame(stepHold);
    }
    holdBtn.addEventListener('pointerdown', e => {
      if (blown) return;
      e.preventDefault();
      holdActive = true;
      holdStart = performance.now();
      try { holdBtn.setPointerCapture(e.pointerId); } catch (_) {}
      cancelAnimationFrame(holdRaf);
      holdRaf = requestAnimationFrame(stepHold);
    });
    function cancelHold() {
      if (!holdActive || blown) return;
      holdActive = false;
      cancelAnimationFrame(holdRaf);
      if (kHold > 0.05 && kHold < 0.98) {
        wishEl.textContent = 'Hold a little longer to blow them all out…';
      }
      kHold = 0;
      holdBtn.style.setProperty('--hold', '0');
      applyLean();
    }
    holdBtn.addEventListener('pointerup', cancelHold);
    holdBtn.addEventListener('pointercancel', cancelHold);

    // Real phone microphone blow
    micBtn.addEventListener('click', async () => {
      if (micActive || blown) return;
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        });
        const AC = window.AudioContext || window.webkitAudioContext;
        micCtx = new AC();
        if (micCtx.state === 'suspended') await micCtx.resume();
        const src = micCtx.createMediaStreamSource(micStream);
        const an = micCtx.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        const td = new Uint8Array(an.fftSize);
        micActive = true;
        micBtn.hidden = true;
        micStatus.textContent = 'Listening — blow gently at your phone!';
        showFade(micStatus, false);

        let sustained = 0;
        const watch = () => {
          if (!micActive || blown) return;
          an.getByteTimeDomainData(td);
          let sq = 0;
          for (let i = 0; i < td.length; i++) { const v = (td[i] - 128) / 128; sq += v * v; }
          const rms = Math.sqrt(sq / td.length);
          const lvl = clamp((rms - 0.055) / 0.14, 0, 1);
          kMic += (lvl - kMic) * 0.35;
          applyLean();
          if (rms > 0.095) sustained += 16;
          else sustained = Math.max(0, sustained - 14);
          if (sustained >= 340) { blowOut(); return; }
          requestAnimationFrame(watch);
        };
        watch();
      } catch (_) {
        micBtn.hidden = true;
        micStatus.textContent = 'Mic unavailable here — hold the blow button above.';
        showFade(micStatus, false);
      }
    });

    function resetCake(relightMode = false) {
      wishTimers.forEach(clearTimeout);
      wishTimers = [];
      stopMic();
      cancelAnimationFrame(holdRaf);
      holdActive = false;
      kHold = 0; kMic = 0;
      holdBtn.style.setProperty('--hold', '0');
      queue = []; lightingCur = -1;
      [lineEl, counterEl, wishEl, strikeBtn, lightAllBtn, holdSlot, holdBtn, micSlot, micBtn, micStatus].forEach(n => { n.hidden = true; });
      carryEl.hidden = true;
      lightAllBtn.disabled = false;

      if (relightMode) {
        struck = true; allDone = true; blown = false; nLit = N;
        mbEl.classList.add('is-spent');
        matchEl.hidden = true;
        cands.forEach(c => {
          c.lit = true; c.pending = false; c.btn.hidden = true;
          c.wick.setAttribute('stroke', WICK_BURNT);
          flameOn(c.flame, false);
        });
        setOwnLight(1, 0);
        applyLean();
      } else {
        struck = false; allDone = false; blown = false; nLit = 0;
        mbEl.classList.remove('is-spent');
        matchEl.hidden = false; matchEl.style.opacity = '1';
        matchHead.setAttribute('fill', HEAD);
        matchFlame.el.hidden = true;
        cands.forEach(c => {
          c.lit = false; c.pending = false; c.btn.hidden = true;
          c.wick.setAttribute('stroke', WICK_FRESH);
          c.flame.el.hidden = true;
        });
        setOwnLight(0, 0);
        applyLean();
      }
    }

    scenes.cake = {
      root, ui,
      enter(opts) {
        const relight = opts && opts.relight;
        setShotState('normal', true);
        PeakAPI.ensureBuilt();
        PeakAPI.showHidden();
        resetCake(relight);

        setTimeout(() => {
          layoutProps();
          if (relight) {
            Room.cue('candle', 0);
            enterWishPhase();
          } else {
            matchSet(G.lying.x - G.held.x, G.lying.y - G.held.y);
            matchTiltTo(97, 0);
            setChrome('on');
            Room.cue('warm', 1200);
            wishTimers.push(setTimeout(() => {
              lineEl.textContent = 'First, strike a match to light your candles.';
              showFade(lineEl, true);
              showFade(strikeBtn, true);
            }, 420));
          }
        }, 40);
      },
      exit() {
        wishTimers.forEach(clearTimeout);
        stopMic();
        carryEl.hidden = true;
        cakeSlot.style.setProperty('--cake-t', '1300ms');
      },
      resize() {
        if (currentScene === 'cake' && layoutProps() && !struck) {
          matchSet(G.lying.x - G.held.x, G.lying.y - G.held.y);
        }
      }
    };

    return { fitTable };
  })();

  /* ------------------------------------------------------------------------
     7. SCENE 5 — PEAK: BLACKOUT -> CLUNK -> 3D BULB MARQUEE + LIT FOIL CANNONS
     ------------------------------------------------------------------------ */
  const PeakAPI = (() => {
    const root = document.querySelector('[data-root="peak"]');
    const ui = document.querySelector('[data-ui="peak"]');
    const dock = ui.querySelector('.dock');

    const cv = el('canvas', { class: 'peak-canvas', width: '0', height: '0' });
    const signBtn = el('button', { type: 'button', class: 'sign', disabled: true, title: 'Tap sign for an encore' }, cv);
    signSlot.appendChild(signBtn);

    const titleEl = el('h2', { class: 'display peak-title', text: 'Happy birthday,' });
    ui.insertBefore(titleEl, dock);

    const madeEl = el('p', { class: 'direction', hidden: true });
    const openCardsBtn = el('button', { type: 'button', class: 'tape', text: 'Open the cards →', hidden: true });
    dock.append(madeEl, openCardsBtn);

    let marquee = null, built = false, chaseTimer = 0, chaseStep = 0, animRaf = 0, peakTimers = [], settled = false, encoring = false;

    function computeSizes() {
      const cw = window.innerWidth || 390, ih = window.innerHeight || 844;
      const g = cw >= 1024 ? 32 : cw >= 760 ? 24 : 16;
      const phone = cw < 760, short = ih <= 700;
      let cap = phone ? Math.min(132, 0.165 * ih) : short ? 0.22 * ih : 196;
      let cap2 = phone ? 104 : short ? 0.18 * ih : 160;
      const inner = ih - (phone ? 248 : 236);
      const cakeW = phone ? Math.min(0.58 * cw, 0.33 * ih, 320) : Math.min(310, Math.max(220, Math.min(0.22 * cw, 0.3 * ih)));
      const room = inner - 0.86 * 1.24 * cakeW - 16;
      if (room > 60 && room / 1.42 < cap) cap *= Math.max(0.62, (room / 1.42) / cap);
      return { maxWidth: phone ? cw : Math.min(840, cw - 2 * g), maxCap: cap, maxCap2: cap2, minCap: 26, reflection: true, budget: 320 };
    }

    function ensureBuilt(force = false) {
      if (built && !force) return;
      const o = computeSizes();
      if (!marquee) marquee = new MQ.Marquee(cv, CFG.marqueeText, o);
      else { marquee.o = o; marquee.text = CFG.marqueeText; marquee.build(); }
      built = true;
      shotTable.style.setProperty('--sign-cap', Math.round(marquee.H * 10) / 10 + 'px');
      shotTable.style.setProperty('--sign-foot', Math.round(marquee.H * 5) / 10 + 'px');
      CakeAPI.fitTable();
    }

    function updateLightAndKeepOut() {
      if (!marquee || !built) return;
      const box = marquee.signRect();
      if (!box || box.width <= 0) return;
      Room.place({ spill: { x: box.left + box.width / 2, y: box.top + box.height / 2, rx: 0.82 * box.width, ry: 1.6 * box.height } });
      FX.light({ x: box.left + box.width / 2, y: box.top + 0.6 * box.height, rx: 0.55 * window.innerWidth, ry: 0.42 * window.innerHeight });

      const zones = marquee.viewportBoxes().map(b => ({ x: b.x - 10, y: b.y - 10, w: b.w + 20, h: b.h + 20 }));
      if (titleEl.classList.contains('is-on')) {
        const tr = titleEl.getBoundingClientRect();
        if (tr.width > 0) zones.push({ x: tr.left - 8, y: tr.top - 8, w: tr.width + 16, h: tr.height + 16 });
      }
      FX.keepOut(zones);
    }

    function positionTitle() {
      if (!marquee || !built) return;
      const cr = cv.getBoundingClientRect(), ur = ui.getBoundingClientRect();
      if (!cr.width || !ur.height) return;
      const k = cr.height / marquee.hCss;
      const cap = cr.top + marquee.H * MQ.R.head * k;
      let y = cap + 0.02 * marquee.H * k;
      let scaleK = 1;
      titleEl.style.setProperty('--peak-title-l', Math.round(cr.left - ur.left) + 'px');
      titleEl.style.setProperty('--peak-title-w', Math.round(cr.width) + 'px');
      titleEl.style.setProperty('--peak-title-k', '1');
      titleEl.style.setProperty('--peak-title-b', Math.round(ur.bottom - y) + 'px');

      const tr = titleEl.getBoundingClientRect();
      const lim = 52;
      if (tr.top < lim && tr.height > 0) {
        scaleK = clamp((y - lim) / tr.height, 0.66, 1);
        titleEl.style.setProperty('--peak-title-k', scaleK.toFixed(3));
      }
    }

    function stopTimers() {
      peakTimers.forEach(clearTimeout);
      peakTimers = [];
      clearInterval(chaseTimer);
      chaseTimer = 0;
      cancelAnimationFrame(animRaf);
      animRaf = 0;
    }

    function startChase() {
      clearInterval(chaseTimer);
      chaseStep = 0;
      chaseTimer = setInterval(() => {
        if (!marquee || currentScene !== 'peak' || encoring) return;
        marquee.litFrame({ chase: chaseStep });
        chaseStep = (chaseStep + 1) % 3;
      }, 650);
    }

    function writeSign(durationMs, onDone) {
      cancelAnimationFrame(animRaf);
      const t0 = performance.now();
      const T = durationMs / 1000;
      const step = now => {
        const u = (now - t0) / 1000;
        if (u >= T) {
          marquee.litFrame({ chase: -1, bloom: 0.56 });
          if (onDone) onDone();
          return;
        }
        marquee.writeFrame(u, T);
        animRaf = requestAnimationFrame(step);
      };
      animRaf = requestAnimationFrame(step);
    }

    function unwriteSign(durationMs = 1100) {
      stopTimers();
      if (!marquee || !built) return Promise.resolve();
      return new Promise(resolve => {
        const t0 = performance.now(), T = durationMs / 1000;
        const step = now => {
          const u = (now - t0) / 1000;
          if (u >= T) { marquee.blank(); resolve(); return; }
          marquee.unwriteFrame(u, T);
          animRaf = requestAnimationFrame(step);
        };
        animRaf = requestAnimationFrame(step);
      });
    }

    function chaseWaveOnce() {
      if (!marquee || !built) return;
      let k = 0;
      const id = setInterval(() => {
        if (k < 3) { marquee.litFrame({ chase: k }); k++; }
        else { clearInterval(id); marquee.staticFrame(0.3); }
      }, 360);
    }

    signBtn.addEventListener('click', () => {
      if (!settled || encoring || currentScene !== 'peak') return;
      encoring = true;
      clearInterval(chaseTimer);
      marquee.hidden();
      Room.set({ spill: 0.1 }, 120);
      setTimeout(() => {
        Audio.sfx('clunk');
        Audio.fanfare();
        haptic([24, 30, 50]);
        Room.set({ spill: 1 }, 1100);
        writeSign(1150, () => {
          FX.confetti({ origin: 'bottom', count: 48 });
          FX.firework();
          Audio.sfx('pop');
          encoring = false;
          startChase();
        });
      }, 280);
    });

    openCardsBtn.addEventListener('click', () => {
      Audio.sfx('flip');
      goScene('card', { via: 'recede' });
    });

    scenes.peak = {
      root, ui,
      enter() {
        stopTimers();
        settled = false;
        encoring = false;
        signBtn.disabled = true;
        titleEl.classList.remove('is-on');
        madeEl.hidden = true;
        openCardsBtn.hidden = true;

        // 1. PITCH BLACK SUSPENSE!
        setChrome('off');
        Room.cue('black', 0);
        setShotState('normal', true);
        ensureBuilt(true);
        marquee.blank();
        positionTitle();

        // Subtle filament test blinks in the dark!
        peakTimers.push(setTimeout(() => { marquee.blink(0.05, 1); }, 320));
        peakTimers.push(setTimeout(() => { marquee.blank(); }, 410));
        peakTimers.push(setTimeout(() => { marquee.blink(0.09, 2); }, 640));
        peakTimers.push(setTimeout(() => { marquee.blank(); }, 730));

        // 2. HEAVY STAGE BREAKER CLUNK -> LETTER-BY-LETTER IGNITION!
        peakTimers.push(setTimeout(() => {
          if (currentScene !== 'peak') return;
          Audio.sfx('clunk');
          Audio.fanfare();
          Audio.duck(1, 500);
          Audio.startMusic(false);
          haptic([30, 40, 70]);
          Room.cue('sign', 1250);
          positionTitle();
          updateLightAndKeepOut();

          writeSign(1250, () => {
            if (currentScene !== 'peak') return;
            titleEl.classList.add('is-on');
            anim(titleEl, [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }],
              { duration: 500, easing: 'cubic-bezier(0.2,0.9,0.2,1.15)' });
            updateLightAndKeepOut();
            startChase();

            // 3. DOUBLE FOIL CONFETTI CANNONS + CELEBRATORY FIREWORKS!
            peakTimers.push(setTimeout(() => {
              if (currentScene !== 'peak') return;
              FX.confetti({ origin: 'corners', count: 120, seed: 7 });
              Audio.sfx('pop');
              for (let i = 0; i < 4; i++) {
                peakTimers.push(setTimeout(() => {
                  if (currentScene === 'peak') FX.firework();
                }, 220 + i * 380));
              }
            }, 340));

            // 4. WISH TIMESTAMP + OPEN CARDS TAPE
            peakTimers.push(setTimeout(() => {
              if (currentScene !== 'peak') return;
              madeEl.textContent = `Wish made at ${fmtTime(wishTime)}. Tap your name anytime for an encore.`;
              showFade(madeEl, true);
            }, 950));

            peakTimers.push(setTimeout(() => {
              if (currentScene !== 'peak') return;
              settled = true;
              signBtn.disabled = false;
              setChrome('dim');
              showFade(openCardsBtn, true);
            }, 1350));
          });
        }, 1000));
      },
      exit() {
        stopTimers();
        signBtn.disabled = true;
        titleEl.classList.remove('is-on');
        FX.light(null);
        FX.keepOut(null);
        if (marquee && built) marquee.staticFrame(0.3);
      },
      resize() {
        if (!built) return;
        ensureBuilt(true);
        if (currentScene === 'peak') {
          marquee.litFrame({ chase: -1, bloom: 0.56 });
          positionTitle();
          updateLightAndKeepOut();
        } else if (currentScene === 'card') {
          marquee.staticFrame(0.3);
        }
      }
    };

    return {
      ensureBuilt,
      showHidden() { ensureBuilt(); marquee.hidden(); },
      signRect() { return marquee && built ? marquee.signRect() : null; },
      chaseWaveOnce,
      unwriteSign
    };
  })();

  /* ------------------------------------------------------------------------
     8. SCENE 6 — FLOOR-DROP BESTIE & SQUAD CUE CARDS + KEEPSAKE LETTER OVERLAY
     ------------------------------------------------------------------------ */
  const LetterAPI = (() => {
    function openLetter() {
      overlayEl.innerHTML = '';
      const W = CFG.cards || [];
      const closeBtn = el('button', { type: 'button', class: 'ghost', text: 'Close ✕' });
      const saveBtn = el('button', { type: 'button', class: 'tape', text: 'Save as a keepsake picture' });
      const statusEl = el('p', { class: 'note', hidden: true });
      const previewImg = el('img', { class: 'letter-image', alt: 'Birthday notes keepsake', hidden: true });

      const sheet = el('div', { class: 'letter-sheet' },
        W.map(c => el('div', { class: 'letter-entry' },
          el('div', { class: 'letter-entry__from', text: c.from }),
          el('div', { class: 'letter-entry__title', text: c.title }),
          el('p', { class: 'letter-entry__body', text: c.body })
        )),
        el('p', { class: 'letter-signoff', text: CFG.letterSignoff }),
        el('p', { class: 'letter-stamp', text: `${CFG.dateLine} · Wish made at ${fmtTime(wishTime)}` })
      );

      const page = el('div', { class: 'letter-page' },
        el('div', { class: 'letter-head' }, el('p', { class: 'label', text: CFG.letterHeading }), closeBtn),
        sheet, previewImg,
        el('div', { class: 'letter-foot' }, saveBtn, statusEl)
      );

      closeBtn.addEventListener('click', () => { overlayEl.hidden = true; });
      saveBtn.addEventListener('click', () => exportLetterPng(sheet, previewImg, saveBtn, statusEl));

      overlayEl.appendChild(page);
      overlayEl.scrollTop = 0;
      overlayEl.hidden = false;
    }

    function wrapLines(ctx, text, maxW) {
      const words = String(text || '').split(/\s+/).filter(Boolean);
      const out = [];
      let line = '';
      words.forEach(w => {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) line = test;
        else { if (line) out.push(line); line = w; }
      });
      if (line) out.push(line);
      return out;
    }

    function exportLetterPng(sheet, previewImg, saveBtn, statusEl) {
      const WIDTH = 1080, PAD = 92, inner = WIDTH - PAD * 2;
      const cv = document.createElement('canvas');
      const cx = cv.getContext('2d');
      const blocks = [];

      const push = (font, color, text, lh, gap) => {
        cx.font = font;
        const lines = wrapLines(cx, text, inner);
        blocks.push({ font, color, lines, lh, gap });
      };

      push('700 30px "Courier Prime", monospace', '#9DA1BC', CFG.letterHeading, 42, 0);
      (CFG.cards || []).forEach((c, i) => {
        push('700 26px "Courier Prime", monospace', '#E8577B', c.from, 34, i === 0 ? 54 : 58);
        push('700 44px "Shantell Sans", sans-serif', '#1B1720', c.title, 54, 12);
        push('700 32px "Shantell Sans", sans-serif', '#2d2534', c.body, 48, 12);
      });
      push('700 38px "Shantell Sans", sans-serif', '#1B1720', CFG.letterSignoff, 50, 74);
      push('italic 400 26px "Courier Prime", monospace', '#5c5266', `${CFG.dateLine} · Wish made at ${fmtTime(wishTime)}`, 38, 22);

      let H = 110;
      blocks.forEach(b => { H += b.gap + b.lines.length * b.lh; });
      H += 110;

      cv.width = WIDTH;
      cv.height = Math.min(12000, Math.ceil(H));
      const g = cx.createLinearGradient(0, 0, 0, cv.height);
      g.addColorStop(0, '#FFF7E6');
      g.addColorStop(0.5, '#FFF1D6');
      g.addColorStop(1, '#F1DDBA');
      cx.fillStyle = g;
      cx.fillRect(0, 0, cv.width, cv.height);

      let y = 110;
      cx.textBaseline = 'top';
      blocks.forEach(b => {
        y += b.gap;
        cx.font = b.font;
        cx.fillStyle = b.color;
        b.lines.forEach(ln => { cx.fillText(ln, PAD, y); y += b.lh; });
      });

      const dataUrl = cv.toDataURL('image/png');
      try {
        const a = el('a', { href: dataUrl, download: `birthday-notes-${(CFG.name || 'bestie').toLowerCase().replace(/\s+/g, '-')}.png` });
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        statusEl.textContent = 'Keepsake picture saved! (Or long-press the image below to save.)';
      } catch (_) {
        statusEl.textContent = 'Long-press the image below to save it to your gallery.';
      }
      previewImg.src = dataUrl;
      previewImg.hidden = false;
      sheet.hidden = true;
      saveBtn.hidden = true;
      showFade(statusEl, false);
    }

    return { openLetter };
  })();

  (() => {
    const root = document.querySelector('[data-root="card"]');
    const ui = document.querySelector('[data-ui="card"]');
    const dock = ui.querySelector('.dock');

    const deck = el('div', { class: 'card-deck' });
    root.appendChild(deck);

    const counterEl = el('p', { class: 'counter' });
    const nextBtn = el('button', { type: 'button', class: 'tape', text: 'Next card →' });
    const offBtn = el('button', { type: 'button', class: 'tape', text: 'Turn off the lights', hidden: true });
    const backBtn = el('button', { type: 'button', class: 'ghost', text: '← Back', hidden: true });
    const readAllBtn = el('button', { type: 'button', class: 'tape tape--gaffer', text: 'Read all wishes', hidden: true });
    dock.append(counterEl, el('div', { class: 'card-row' }, nextBtn, offBtn, backBtn), readAllBtn);

    const list = CFG.cards || [];
    const cards = [];
    let k = 1;

    list.forEach((c, i) => {
      const side = i % 2 ? 1 : -1;
      const tilt = (-side * (0.6 + ((i * 17) % 10) * 0.12)).toFixed(2);
      const fallR = (side * (8 + ((i * 13) % 7))).toFixed(2);
      const fallX = (side * (10 + ((i * 11) % 12))).toFixed(1);

      const card = el('article', {
        class: 'cue-card',
        style: { '--tilt': tilt + 'deg', '--card-fall-r': fallR + 'deg', '--card-fall-x': fallX + '%' }
      },
        el('div', null,
          el('div', { class: 'cue-from', text: c.from }),
          el('h3', { class: 'cue-title', text: c.title }),
          el('p', { class: 'cue-body', text: c.body })
        ),
        el('div', { class: 'cue-foot' },
          el('span', { text: CFG.dateLine }),
          el('span', { text: i < list.length - 1 ? 'Swipe or tap next →' : 'Last note' })
        )
      );

      // Momentum-flick drag + tap support
      let drag = false, sx = 0, sy = 0, dx = 0, t0 = 0;
      card.addEventListener('pointerdown', e => {
        if (card.getAttribute('data-pos') !== 'top') return;
        drag = true; sx = e.clientX; sy = e.clientY; dx = 0; t0 = performance.now();
        card.classList.add('is-dragging');
        try { card.setPointerCapture(e.pointerId); } catch (_) {}
      });
      card.addEventListener('pointermove', e => {
        if (!drag) return;
        dx = e.clientX - sx;
        const dy = (e.clientY - sy) * 0.25;
        card.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
        card.style.rotate = `${(dx * 0.045).toFixed(2)}deg`;
      });
      function endDrag() {
        if (!drag) return;
        drag = false;
        card.classList.remove('is-dragging');
        card.style.translate = '';
        card.style.rotate = '';
        const vel = Math.abs(dx) / Math.max(1, performance.now() - t0);
        if (dx < -55 || (dx < -20 && vel > 0.2)) goCard(1);
        else if (dx > 55 || (dx > 20 && vel > 0.2)) goCard(-1);
        else if (Math.abs(dx) < 8 && k < list.length) goCard(1);
      }
      card.addEventListener('pointerup', endDrag);
      card.addEventListener('pointercancel', endDrag);

      deck.appendChild(card);
      cards.push(card);
    });

    function layoutStack() {
      cards.forEach((c, i) => {
        const d = k - (i + 1);
        const pos = d > 0 ? (d <= 3 ? 'pile-' + d : 'gone') : d === 0 ? 'top' : d === -1 ? 'under' : d === -2 ? 'under2' : 'deep';
        c.setAttribute('data-pos', pos);
      });
      const last = k >= list.length;
      counterEl.innerHTML = `NOTE <b>${k}</b> / ${list.length}`;
      nextBtn.hidden = last;
      offBtn.hidden = !last;
      readAllBtn.hidden = !last;
      backBtn.hidden = k <= 1;
    }

    function placeDeck() {
      deck.classList.remove('card-below');
      deck.style.removeProperty('--card-top');
      deck.style.removeProperty('--card-h');

      const sr = PeakAPI.signRect();
      const vh = window.innerHeight || 844;
      const top = deck.offsetTop;
      const availBottom = top + deck.offsetHeight;

      // Seat cards cleanly BELOW the softly glowing marquee sign if room allows!
      if (sr && sr.bottom > 0) {
        const from = Math.ceil(sr.bottom + 14);
        const avail = availBottom - from;
        if (from > top && avail >= 270) {
          deck.classList.add('card-below');
          deck.style.setProperty('--card-top', from + 'px');
          deck.style.setProperty('--card-h', Math.min(390, Math.floor(avail - 10)) + 'px');
        }
      }

      // Compute exact floor drop distance so fallen card tops softly peek at bottom edge
      const peek = clamp(vh * 0.042, 24, 38);
      const mid = deck.offsetTop + (cards[0] ? cards[0].offsetTop + cards[0].offsetHeight / 2 : deck.offsetHeight / 2);
      cards.forEach(c => {
        const h = c.offsetHeight || 300;
        c.style.setProperty('--card-fall-y', Math.round(vh - peek + h * 0.52 - mid) + 'px');
      });

      const topCard = cards[k - 1];
      if (topCard) {
        const r = topCard.getBoundingClientRect();
        Room.place({ spot: { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(260, Math.hypot(r.width, r.height) * 0.85) } });
      }
    }

    function goCard(delta) {
      const to = k + delta;
      if (to < 1 || to > list.length) return;
      const idx = (delta > 0 ? k : to) - 1;
      const moved = cards[idx];
      k = to;
      if (moved) {
        moved.setAttribute('data-move', delta > 0 ? 'fall' : 'rise');
        setTimeout(() => moved.removeAttribute('data-move'), 460);
      }
      Audio.sfx('flip');
      haptic(10);
      layoutStack();
      if (delta > 0 && k === list.length) PeakAPI.chaseWaveOnce();
    }

    nextBtn.addEventListener('click', () => goCard(1));
    backBtn.addEventListener('click', () => goCard(-1));
    readAllBtn.addEventListener('click', () => LetterAPI.openLetter());
    offBtn.addEventListener('click', () => goScene('curtain', { via: 'cut' }));

    scenes.card = {
      root, ui,
      enter() {
        k = 1;
        setChrome('on');
        Room.cue('spot', 900);
        Audio.duck(0.45, 1000);
        deck.classList.add('card-instant');
        layoutStack();
        void deck.offsetWidth;
        deck.classList.remove('card-instant');
        setTimeout(() => {
          placeDeck();
          anim(deck, [{ opacity: 0, translate: '0 34px' }, { opacity: 1, translate: '0 0' }], { duration: 480, easing: 'cubic-bezier(0.22,0.8,0.24,1)' });
        }, 40);
        setTimeout(() => { if (currentScene === 'card') placeDeck(); }, 640);
      },
      resize() { if (currentScene === 'card') placeDeck(); }
    };
  })();

  /* ------------------------------------------------------------------------
     9. SCENE 7 — QUIET THEATRE GHOST LIGHT CURTAIN + ATMOSPHERIC STAR CATCHER
     ------------------------------------------------------------------------ */
  (() => {
    const root = document.querySelector('[data-root="curtain"]');
    const ui = document.querySelector('[data-ui="curtain"]');
    const dock = ui.querySelector('.dock');

    const CAGE = '<ellipse cx="60" cy="79" rx="30" ry="47"/><ellipse cx="60" cy="79" rx="15" ry="47"/><path d="M60 32 V126"/><ellipse cx="60" cy="55" rx="26" ry="4.2"/><ellipse cx="60" cy="79" rx="30" ry="5"/><ellipse cx="60" cy="103" rx="26" ry="4.2"/>';
    const LAMP_SVG = `<defs>
      <radialGradient id="ct-glow"><stop offset="0" class="curtain-s-core"/><stop offset=".16" class="curtain-s-hot"/><stop offset=".45" class="curtain-s-warm"/><stop offset="1" class="curtain-s-off"/></radialGradient>
      <radialGradient id="ct-glass" cx=".5" cy=".42" r=".62"><stop offset="0" class="curtain-s-core"/><stop offset=".55" class="curtain-s-wick"/><stop offset="1" class="curtain-s-edge"/></radialGradient>
      <radialGradient id="ct-warm" gradientUnits="userSpaceOnUse" cx="60" cy="72" r="66"><stop offset="0" class="curtain-s-hot"/><stop offset=".6" class="curtain-s-warm"/><stop offset="1" class="curtain-s-off"/></radialGradient>
      <linearGradient id="ct-pole" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="curtain-s-hot"/><stop offset=".5" class="curtain-s-off"/></linearGradient>
    </defs>
    <g class="curtain-glow"><circle cx="60" cy="74" r="104" fill="url(#ct-glow)"/></g>
    <g fill="none" stroke="#454a5e" stroke-width="1.6" stroke-linecap="round">
      <path d="M67 116 C80 146 66 200 66 248 C66 276 84 290 116 296" stroke="#202336" stroke-width="1.4"/>
      <path d="M53 25 Q60 12 67 25 M60 25 V32"/>${CAGE}
      <rect x="51.5" y="100" width="17" height="18" rx="2" fill="#262938"/><path d="M52 105.5 H68 M52 110 H68 M52 114 H68" stroke="#363a4c" stroke-width="1"/>
      <rect x="56" y="124" width="8" height="8" rx="1.5" fill="#262938"/>
      <rect x="58.6" y="132" width="2.8" height="130" rx="1" fill="#30334a" stroke="none"/>
      <path d="M60 262 L22 294 M60 262 L98 294 M60 262 L60 288" stroke="#30334a" stroke-width="2.6"/>
      <circle cx="60" cy="262" r="3.6" fill="#30334a" stroke="none"/>
    </g>
    <g class="curtain-lit" fill="none" stroke="url(#ct-warm)" stroke-width="1.7" stroke-linecap="round">${CAGE}<path d="M52 100.7 H68" stroke-width="1.1"/><rect x="58.6" y="132" width="2.8" height="96" fill="url(#ct-pole)" stroke="none"/></g>
    <g class="curtain-bulb"><path d="M60 46 C72 46 77 56 76 66 C75 77 68 83 67.5 92 L67.5 100 H52.5 L52.5 92 C52 83 45 77 44 66 C43 56 48 46 60 46 Z" fill="url(#ct-glass)"/>
      <path d="M56 98 L55 72 M64 98 L65 72" class="curtain-wire" stroke-width=".8" fill="none"/>
      <path d="M54 71 C56 62 58 62 60 71 C62 62 64 62 66 71" class="curtain-filament" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    </g>`;

    const lampEl = svgEl('svg', { class: 'curtain-lamp', viewBox: '0 0 120 300', 'aria-hidden': 'true' });
    lampEl.innerHTML = LAMP_SVG;
    root.appendChild(lampEl);
    const lGlow = lampEl.querySelector('.curtain-glow');
    const lBulb = lampEl.querySelector('.curtain-bulb');
    const lLit = lampEl.querySelector('.curtain-lit');

    const dirEl = el('p', { class: 'direction curtain-wait', text: 'One light stays on.' });
    const titleEl = el('h2', { class: 'display display--curtain curtain-title curtain-wait', text: `Happy Birthday, ${CFG.name}.` });
    const playbillEl = el('p', { class: 'label curtain-wait' });
    const noteEl = el('p', { class: 'note curtain-wait', text: CFG.curtainNote });
    const bill = el('div', { class: 'curtain-bill' }, dirEl, titleEl, playbillEl, noteEl);

    const replayBtn = el('button', { type: 'button', class: 'tape', text: 'Start from the top', hidden: true });
    const readBtn = el('button', { type: 'button', class: 'tape tape--gaffer', text: 'Read all wishes', hidden: true });
    const relightBtn = el('button', { type: 'button', class: 'tape tape--gaffer', text: 'Light candles again', hidden: true });
    const miniBtn = el('button', { type: 'button', class: 'ghost', text: 'Bonus: catch a falling star', hidden: true });
    const acts = el('div', { class: 'curtain-acts' },
      el('div', { class: 'dock__row' }, replayBtn),
      el('div', { class: 'dock__row' }, readBtn, relightBtn),
      miniBtn
    );
    dock.append(bill, acts);

    let cTimers = [], spotPos = null;

    function layoutLamp() {
      const W = window.innerWidth || 390, H = window.innerHeight || 844;
      const dockR = dock.getBoundingClientRect();
      const top = 66, bottom = Math.max(190, (dockR.top > 120 ? dockR.top : H * 0.56) - 18);
      const room = Math.max(110, bottom - top);
      const F = clamp(Math.min(room, H * 0.38, 340), 115, 340);
      const w = F * (120 / 300);
      const lampTop = top + (room - F) * 0.45;
      lampEl.style.width = w.toFixed(1) + 'px';
      lampEl.style.left = (W / 2 - w / 2).toFixed(1) + 'px';
      lampEl.style.top = lampTop.toFixed(1) + 'px';
      spotPos = { x: Math.round(W / 2), y: Math.round(lampTop + F * (74 / 300)) };
    }

    function openStarCatcher() {
      overlayEl.innerHTML = '';
      const closeBtn = el('button', { type: 'button', class: 'ghost', text: 'Close ✕' });
      const hudEl = el('span', { class: 'label', text: 'SCORE 0 · 20s', style: { color: '#FFB25B' } });
      const cv = el('canvas');
      const msgEl = el('p', { class: 'direction', text: 'Catch falling gold stars (+10) & rose gifts (+20) in 20 seconds. Hit 80+ to unlock an official Squad Birthday Treat!' });
      const startBtn = el('button', { type: 'button', class: 'tape', text: 'Start catching' });
      const cover = el('div', { class: 'mini-cover' }, msgEl, startBtn);
      const arena = el('div', { class: 'mini-arena' }, cv, cover);
      const box = el('div', { class: 'mini-box' }, el('div', { class: 'mini-head' }, hudEl, closeBtn), arena);
      overlayEl.appendChild(el('div', { class: 'mini-wrap' }, box));
      overlayEl.hidden = false;

      const cx = cv.getContext('2d');
      const r = arena.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = r.width || 340, H = r.height || 340;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let play = false, score = 0, time = 20, last = 0, spawn = 0, raf = 0;
      const tray = { x: W / 2, tx: W / 2 };
      let drops = [], pops = [];

      function drawStar(x, y, rad, rot) {
        cx.save(); cx.translate(x, y); cx.rotate(rot);
        cx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          const a2 = a1 + Math.PI / 5;
          cx.lineTo(Math.cos(a1) * rad, Math.sin(a1) * rad);
          cx.lineTo(Math.cos(a2) * rad * 0.45, Math.sin(a2) * rad * 0.45);
        }
        cx.closePath();
        cx.fillStyle = '#FFE4A8';
        cx.shadowColor = '#FFB25B'; cx.shadowBlur = 12;
        cx.fill();
        cx.restore();
      }

      function drawGift(x, y, s) {
        cx.save(); cx.translate(x, y);
        cx.fillStyle = '#E8577B';
        cx.shadowColor = '#E8577B'; cx.shadowBlur = 10;
        cx.fillRect(-s, -s, s * 2, s * 2);
        cx.fillStyle = '#FFF1D6';
        cx.fillRect(-2, -s, 4, s * 2);
        cx.fillRect(-s, -2, s * 2, 4);
        cx.restore();
      }

      function frame(ts) {
        if (overlayEl.hidden) return;
        cx.clearRect(0, 0, W, H);
        if (play) {
          const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
          last = ts; time -= dt;
          if (time <= 0) {
            play = false;
            cover.hidden = false;
            msgEl.textContent = score >= 80
              ? `Score ${score}! Official Squad Birthday Treat Unlocked — screenshot this & demand cake from everyone!`
              : `Score ${score}! Reach 80+ to claim your official Squad Birthday Treat!`;
            startBtn.textContent = 'Play again';
            if (score >= 80) { FX.confetti({ origin: 'bottom', count: 65 }); Audio.fanfare(); }
          } else {
            tray.tx = clamp(tray.tx, 46, W - 46);
            tray.x += (tray.tx - tray.x) * 0.25;
            spawn -= dt;
            if (spawn <= 0) {
              drops.push({ x: 26 + Math.random() * (W - 52), y: -16, vy: 145 + Math.random() * 80, rot: Math.random() * 6, gift: Math.random() > 0.62 });
              spawn = 0.42;
            }
            const by = H - 30;
            for (let i = drops.length - 1; i >= 0; i--) {
              const d = drops[i];
              d.y += d.vy * dt; d.rot += dt * 2.2;
              if (d.y + 12 >= by - 8 && d.y - 12 <= by + 10 && Math.abs(d.x - tray.x) < 48) {
                score += d.gift ? 20 : 10;
                Audio.playNote(d.gift ? 659.25 : 523.25, 0.16, 0.055);
                pops.push({ x: d.x, y: by - 14, txt: d.gift ? '+20' : '+10', a: 1 });
                drops.splice(i, 1);
                continue;
              }
              if (d.y > H + 20) drops.splice(i, 1);
            }
            hudEl.textContent = `SCORE ${score} · ${Math.ceil(time)}s`;
          }
        }
        drops.forEach(d => d.gift ? drawGift(d.x, d.y, 9.5) : drawStar(d.x, d.y, 11, d.rot));
        pops = pops.filter(p => p.a > 0.04);
        pops.forEach(p => {
          p.y -= 0.9; p.a -= 0.03;
          cx.save(); cx.globalAlpha = p.a; cx.fillStyle = '#FFF1D6';
          cx.font = '700 13px "Courier Prime", monospace'; cx.textAlign = 'center';
          cx.fillText(p.txt, p.x, p.y); cx.restore();
        });
        // Brass catcher tray
        const tg = cx.createLinearGradient(tray.x - 42, H - 36, tray.x + 42, H - 24);
        tg.addColorStop(0, '#8A6239'); tg.addColorStop(0.5, '#FFF1D6'); tg.addColorStop(1, '#8A6239');
        cx.fillStyle = tg;
        cx.beginPath(); cx.roundRect(tray.x - 42, H - 36, 84, 11, 99); cx.fill();
        raf = requestAnimationFrame(frame);
      }

      const moveTray = e => { if (play) tray.tx = e.clientX - arena.getBoundingClientRect().left; };
      arena.addEventListener('pointerdown', e => { arena.setPointerCapture(e.pointerId); moveTray(e); });
      arena.addEventListener('pointermove', moveTray);
      startBtn.addEventListener('click', () => {
        score = 0; time = 20; drops = []; pops = []; spawn = 0; play = true; last = performance.now();
        cover.hidden = true;
      });
      closeBtn.addEventListener('click', () => { play = false; cancelAnimationFrame(raf); overlayEl.hidden = true; });
      raf = requestAnimationFrame(frame);
    }

    replayBtn.addEventListener('click', () => {
      Audio.sfx('click');
      Audio.stopMusic();
      FX.clear();
      musicBtn.hidden = true;
      goScene('dark', { via: 'dip' });
    });
    readBtn.addEventListener('click', () => LetterAPI.openLetter());
    relightBtn.addEventListener('click', () => {
      Audio.sfx('click');
      goScene('cake', { via: 'dip', relight: true });
    });
    miniBtn.addEventListener('click', openStarCatcher);

    scenes.curtain = {
      root, ui,
      enter() {
        cTimers.forEach(clearTimeout);
        cTimers = [];
        setChrome('dim');
        [lampEl, lGlow, lBulb, lLit].forEach(n => { n.style.opacity = '0'; });
        [dirEl, titleEl, playbillEl, noteEl].forEach(n => n.classList.add('curtain-wait'));
        [replayBtn, readBtn, relightBtn, miniBtn].forEach(n => { n.hidden = true; });

        playbillEl.textContent = `${CFG.dateLine} · WISH MADE AT ${fmtTime(wishTime)} · ${CFG.from.toUpperCase()}`;

        // 1. Marquee switches off backwards, room falls to quiet moonlight, song softens
        PeakAPI.unwriteSign(1050);
        Room.set({ moon: 0.3, warm: 0, festoon: 0, candle: 0, spill: 0, spot: 0 }, 1300);
        Audio.duck(0.25, 1600);

        cTimers.push(setTimeout(() => {
          setShotState('gone', false);
          layoutLamp();
          lampEl.style.opacity = '0.35';
        }, 550));

        // 2. TICK! The vintage Broadway Theatre Ghost Light switches ON!
        cTimers.push(setTimeout(() => {
          Audio.sfx('tick');
          if (spotPos) Room.place({ spot: { x: spotPos.x, y: spotPos.y, r: '38vmin' } });
          Room.cue('ghost', 650);
          [lampEl, lGlow, lBulb, lLit].forEach(n => { n.style.opacity = '1'; });
        }, 1650));

        const revealLine = (node, delay) => {
          cTimers.push(setTimeout(() => {
            node.classList.remove('curtain-wait');
            anim(node, [{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'ease-out' });
          }, delay));
        };
        revealLine(dirEl, 2150);
        revealLine(titleEl, 2600);
        revealLine(playbillEl, 3000);
        revealLine(noteEl, 3250);

        cTimers.push(setTimeout(() => {
          [replayBtn, readBtn, relightBtn, miniBtn].forEach(b => showFade(b, true));
          layoutLamp();
        }, 3600));
      },
      exit() { cTimers.forEach(clearTimeout); },
      resize() { if (currentScene === 'curtain') layoutLamp(); }
    };
  })();

  /* ------------------------------------------------------------------------
     10. BOOT & GLOBAL RESIZE
     ------------------------------------------------------------------------ */
  Audio.init(CFG.musicSrc);
  FX.init(document.getElementById('fxCanvas'));
  Room.drawFestoon();

  let resizeTid = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTid);
    resizeTid = setTimeout(() => {
      const f = Room.drawFestoon();
      if (currentScene && scenes[currentScene] && scenes[currentScene].resize) {
        scenes[currentScene].resize(f);
      }
    }, 120);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (currentScene === 'dark' && scenes.dark.resize) scenes.dark.resize();
    });
  }

  // Expose subtle debug hook for QA inspection
  window.__THEATRE = { goScene, getScene: () => currentScene };

  goScene('dark', { via: 'cut', force: true });
})();
