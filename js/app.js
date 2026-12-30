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
  const progEl = document.getElementById('sceneProg');
  const rainBtn = document.getElementById('rainToggle');
  const rainLabel = document.getElementById('rainLabel');
  const musicBtn = document.getElementById('musicToggle');
  const musicLabel = document.getElementById('musicLabel');
  const lemonBtn = document.getElementById('lemonEgg');
  const toastEl = document.getElementById('toastEgg');
  const shotTable = document.getElementById('shotTable');
  const signSlot = document.getElementById('signSlot');
  const cakeSlot = document.getElementById('cakeSlot');
  const overlayEl = document.getElementById('overlay');

  let voucherClaimed = false;
  let toastTimer = 0;

  function showToast(msg, ms = 4200) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    stopAnims(toastEl);
    toastEl.textContent = msg;
    toastEl.hidden = false;
    anim(toastEl, [{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: 240, easing: 'ease-out' });
    toastTimer = setTimeout(() => {
      anim(toastEl, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -6px' }], { duration: 260, easing: 'ease-in' })
        .then(() => { toastEl.hidden = true; });
    }, ms);
  }

  let shiftTid = 0;
  const lightTargets = [roomEl, festoonSvg, shotTable];
  const Room = {
    set(lv, ms = 820) {
      clearTimeout(shiftTid);
      if (ms > 0) {
        roomEl.classList.add('is-shifting');
        shiftTid = setTimeout(() => roomEl.classList.remove('is-shifting'), ms + 80);
      }
      lightTargets.forEach(n => {
        if (!n) return;
        n.style.setProperty('--t-light', ms + 'ms');
        for (const k in lv) n.style.setProperty('--l-' + k, String(clamp(lv[k], 0, 1)));
      });
    },
    cue(name, ms = 820) {
      if (CUES[name]) this.set(CUES[name], ms);
    },
    blend(a, b, k, ms = 260) {
      const A = CUES[a], B = CUES[b], out = {};
      for (const key in A) out[key] = lerp(A[key], B[key], clamp(k, 0, 1));
      this.set(out, ms);
    },
    place(o) {
      for (const pool in o) {
        const v = o[pool];
        for (const k in v) {
          const val = typeof v[k] === 'number' ? Math.round(v[k] * 10) / 10 + 'px' : String(v[k]);
          roomEl.style.setProperty(`--${pool}-${k}`, val);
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
    login: 'DOOR #29',
    dark: 'INT. MIDNIGHT ROOM',
    cake: '01 · MAKE A WISH',
    peak: '02 · IN LIGHTS',
    projector: '03 · 35MM SPECIAL REEL',
    card: '04 · FROM ' + (CFG.from || 'NOBEL').toUpperCase(),
    curtain: '05 · LIGHTS OUT',
    record: '06 · THE MIDNIGHT RECORD',
    night: 'FINALE · TUMI — LEVEL FIVE'
  };

  const PROG_ORDER = ['dark', 'cake', 'peak', 'projector', 'card', 'curtain', 'record'];
  function updateProgress(sceneName) {
    if (!progEl) return;
    const idx = PROG_ORDER.indexOf(sceneName);
    if (idx < 0) {
      progEl.hidden = true;
      return;
    }
    progEl.hidden = false;
    progEl.querySelectorAll('i').forEach((dot, i) => {
      dot.classList.toggle('is-done', i < idx);
      dot.classList.toggle('is-now', i === idx);
    });
  }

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
      updateProgress(nextName);
      if (nextName !== 'login') {
        document.title = `Happy Birthday, ${CFG.name} · Dec 29`;
      }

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
      updateProgress(nextName);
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
  musicBtn.addEventListener('click', () => { Audio.toggle(); haptic(10); });

  Audio.onRainChange(({ rainOn }) => {
    if (!rainBtn) return;
    rainBtn.setAttribute('data-state', rainOn ? 'on' : 'off');
    if (rainLabel) rainLabel.textContent = rainOn ? 'Rain on' : 'Rain';
  });
  if (rainBtn) {
    rainBtn.addEventListener('click', () => { Audio.toggleRain(); haptic(10); });
  }

  // Hidden 🌸 Easter Egg Charm (4 rotating bestie roasts + blossom burst!)
  if (lemonBtn) {
    let lemonIdx = 0;
    lemonBtn.addEventListener('click', () => {
      Audio.unlock();
      Audio.sfx('lemon', 0.9);
      haptic([14, 20, 14, 20, 28]);
      lemonBtn.classList.add('is-awake');
      const r = lemonBtn.getBoundingClientRect();
      FX.lemonBurst(r.left + r.width / 2, r.top + r.height / 2);
      const msgs = CFG.lemonSecrets && CFG.lemonSecrets.length
        ? CFG.lemonSecrets
        : ['🌸 Secret bestie charm unlocked!'];
      showToast(msgs[lemonIdx % msgs.length], 4400);
      lemonIdx++;
    });
  }

  // Pause CSS animations cleanly when tab goes to background (zero battery/lag)
  document.addEventListener('visibilitychange', () => {
    rootEl.classList.toggle('is-hidden', document.hidden);
  });

  /* ------------------------------------------------------------------------
     2B. SCENE 0 — MIDNIGHT WOODEN DOOR ("KNOCK 3 TIMES" -> PEEPHOLE WHISPER)
     ------------------------------------------------------------------------ */
  (() => {
    const root = document.querySelector('[data-root="login"]');
    const ui = document.querySelector('[data-ui="login"]');
    const auth = CFG.auth || { enabled: false };
    const doorNum = auth.doorNumber || '29';
    const prompts = (auth.knockPrompts && auth.knockPrompts.length >= 3) ? auth.knockPrompts : [
      'The porch light is on. Tap the door to knock.',
      'Someone stirred inside… knock again.',
      'Soft footsteps behind the door — one more knock.'
    ];

    const EYE_OPEN_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const EYE_OFF_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.7 5.1A10.7 10.7 0 0 1 12 5c6.2 0 10 7 10 7a17.8 17.8 0 0 1-4.1 5.1"/><path d="M6.6 6.6A17.8 17.8 0 0 0 2 12s3.8 7 10 7c1.6 0 3.1-.4 4.4-1"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';

    // 1) Tactile Midnight Corridor & Handcrafted Wooden Door
    const porchGlow = el('div', { class: 'door-porch', 'aria-hidden': 'true' });
    const lightFlood = el('div', { class: 'door-flood', 'aria-hidden': 'true' });
    const rippleLayer = el('div', { class: 'door-ripples', 'aria-hidden': 'true' });

    const peepShutter = el('span', { class: 'door-peep__shutter' });
    const peephole = el('div', { class: 'door-peep', 'aria-hidden': 'true' },
      el('span', { class: 'door-peep__glow' }),
      peepShutter
    );
    const plate = el('div', { class: 'door-plate', 'aria-hidden': 'true' },
      el('i', { class: 'door-screw' }),
      el('span', { class: 'door-plate__num', text: doorNum }),
      el('i', { class: 'door-screw' })
    );
    const knockerRing = el('span', { class: 'door-knocker__ring' });
    const knocker = el('div', { class: 'door-knocker', 'aria-hidden': 'true' },
      el('span', { class: 'door-knocker__mount' }),
      knockerRing,
      el('span', { class: 'door-knocker__strike' })
    );
    const deadbolt = el('span', { class: 'door-bolt__turn' });
    const hardware = el('div', { class: 'door-hardware', 'aria-hidden': 'true' },
      el('div', { class: 'door-bolt' }, deadbolt),
      el('div', { class: 'door-knob' }, el('span', { class: 'door-knob__gleam' }))
    );

    const doorLeaf = el('button', {
      type: 'button',
      class: 'door-leaf',
      'aria-label': 'Midnight wooden door number ' + doorNum + '. Tap 3 times to knock.'
    },
      el('span', { class: 'door-panel door-panel--top', 'aria-hidden': 'true' }),
      el('span', { class: 'door-panel door-panel--bot', 'aria-hidden': 'true' }),
      plate,
      peephole,
      knocker,
      hardware,
      rippleLayer
    );

    const doorFrame = el('div', { class: 'door-frame' },
      el('div', { class: 'door-interior', 'aria-hidden': 'true' }),
      doorLeaf
    );
    const thresholdGlow = el('div', { class: 'door-threshold', 'aria-hidden': 'true' });

    const pips = [0, 1, 2].map(() => el('i', { class: 'door-pip' }));
    const pipBar = el('div', { class: 'door-pips', 'aria-hidden': 'true' }, pips);
    const promptEl = el('p', { class: 'door-prompt', text: prompts[0], role: 'status', 'aria-live': 'polite' });
    const knockHud = el('div', { class: 'door-hud' }, pipBar, promptEl);

    const doorStage = el('div', { class: 'door-stage' },
      porchGlow,
      lightFlood,
      el('div', { class: 'door-wrap' }, doorFrame, thresholdGlow),
      knockHud
    );

    // 2) Peephole Whisper Pass Card (slides in smoothly after Knock #3!)
    const userInput = el('input', {
      type: 'text',
      class: 'gate-input',
      id: 'gateUser',
      placeholder: 'Special name…',
      autocomplete: 'off',
      autocapitalize: 'none',
      spellcheck: 'false',
      enterkeyhint: 'next',
      required: true
    });
    const passInput = el('input', {
      type: 'password',
      class: 'gate-input gate-input--pw',
      id: 'gatePass',
      placeholder: 'Secret passcode…',
      autocomplete: 'off',
      autocapitalize: 'none',
      spellcheck: 'false',
      enterkeyhint: 'go',
      required: true
    });
    const eyeBtn = el('button', {
      type: 'button',
      class: 'gate-eye',
      html: EYE_OPEN_SVG,
      'aria-label': 'Show passcode',
      'aria-pressed': 'false'
    });
    const errEl = el('p', { class: 'gate-error', role: 'alert' });
    const submitBtn = el('button', { type: 'submit', class: 'tape', text: 'Open the door →' });
    const hintBtn = el('button', { type: 'button', class: 'ghost', text: 'Need a hint?' });
    const stepBackBtn = el('button', { type: 'button', class: 'ghost door-back', text: '← Step back' });
    const hintBox = el('p', { class: 'gate-hint-box', text: auth.hintText || '', hidden: true });

    const form = el('form', { class: 'gate-form', novalidate: true },
      el('div', { class: 'gate-field' },
        el('label', { class: 'gate-label', for: 'gateUser', text: 'Who’s knocking?' }),
        userInput
      ),
      el('div', { class: 'gate-field' },
        el('label', { class: 'gate-label', for: 'gatePass', text: 'Secret Passcode' }),
        el('div', { class: 'gate-input-wrap' }, passInput, eyeBtn)
      ),
      errEl,
      el('div', { class: 'gate-actions' },
        submitBtn,
        el('div', { class: 'gate-links' }, hintBtn, stepBackBtn),
        hintBox
      )
    );

    const card = el('div', { class: 'gate-card door-whisper' },
      el('div', { class: 'gate-badge' }, el('span', { class: 'gate-dot' }), auth.badge || 'DOOR #29 · PEEPHOLE OPEN'),
      el('h1', { class: 'gate-title', text: auth.heading || 'Who’s there?' }),
      el('p', { class: 'gate-sub', text: auth.sub || 'Whisper your special name & secret pass to step inside.' }),
      form
    );
    const whisperModal = el('div', { class: 'door-modal', hidden: true }, card);

    ui.append(doorStage, whisperModal);

    let knocks = 0, fails = 0, unlocked = false, peepUnlocked = false;
    let knockCool = 0;

    function spawnRipple(clientX, clientY) {
      const r = doorLeaf.getBoundingClientRect();
      const rx = (clientX && r.width) ? clamp(clientX - r.left, 24, r.width - 24) : r.width * 0.5;
      const ry = (clientY && r.height) ? clamp(clientY - r.top, 48, r.height - 48) : r.height * 0.44;
      const ring = el('span', {
        class: 'door-ripple',
        style: { left: rx + 'px', top: ry + 'px' }
      });
      rippleLayer.appendChild(ring);
      setTimeout(() => ring.remove(), 540);
    }

    function openWhisper() {
      peepUnlocked = true;
      doorStage.classList.add('is-peep-open');
      whisperModal.hidden = false;
      anim(whisperModal, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
      anim(card, [{ opacity: 0, translate: '0 22px', scale: 0.97 }, { opacity: 1, translate: '0 0', scale: 1 }],
        { duration: 380, easing: 'cubic-bezier(0.16,1,0.3,1)' });
      setTimeout(() => { try { userInput.focus({ preventScroll: true }); } catch (_) {} }, 320);
    }

    function closeWhisper() {
      if (unlocked) return;
      userInput.blur();
      passInput.blur();
      anim(card, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 14px' }], { duration: 180, easing: 'ease-in' })
        .then(() => { whisperModal.hidden = true; });
    }

    doorLeaf.addEventListener('click', e => {
      if (unlocked) return;
      const now = performance.now();
      if (now - knockCool < 190) return;
      knockCool = now;

      Audio.unlock();
      if (peepUnlocked) {
        Audio.sfx('click', 0.55);
        openWhisper();
        return;
      }

      knocks = Math.min(3, knocks + 1);
      Audio.sfx('knock', 0.95);
      haptic(knocks === 3 ? [18, 28, 22] : [16]);
      spawnRipple(e.clientX, e.clientY);

      doorLeaf.classList.remove('is-knocked');
      void doorLeaf.offsetWidth;
      doorLeaf.classList.add('is-knocked');
      doorStage.style.setProperty('--door-warmth', String([0.34, 0.62, 0.86, 1][knocks]));
      pips.forEach((p, idx) => p.classList.toggle('is-lit', idx < knocks));

      if (knocks === 1) {
        promptEl.textContent = prompts[1];
      } else if (knocks === 2) {
        promptEl.textContent = prompts[2];
        setTimeout(() => { if (!unlocked) Audio.sfx('footsteps', 0.82); }, 280);
      } else if (knocks >= 3) {
        promptEl.textContent = 'The peephole slides open…';
        setTimeout(() => {
          if (unlocked) return;
          Audio.sfx('slide', 0.9);
          haptic(12);
          openWhisper();
        }, 280);
      }
    });

    stepBackBtn.addEventListener('click', () => {
      Audio.sfx('click', 0.6);
      closeWhisper();
      promptEl.textContent = 'Peephole is still open — tap the door to whisper again.';
    });

    whisperModal.addEventListener('click', e => {
      if (e.target === whisperModal) closeWhisper();
    });

    eyeBtn.addEventListener('click', () => {
      const showing = passInput.type === 'text';
      passInput.type = showing ? 'password' : 'text';
      eyeBtn.innerHTML = showing ? EYE_OPEN_SVG : EYE_OFF_SVG;
      eyeBtn.setAttribute('aria-label', showing ? 'Show passcode' : 'Hide passcode');
      eyeBtn.setAttribute('aria-pressed', String(!showing));
    });

    hintBtn.addEventListener('click', () => {
      hintBox.hidden = !hintBox.hidden;
      hintBtn.textContent = hintBox.hidden ? 'Need a hint?' : 'Hide hint';
    });

    userInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); passInput.focus(); }
    });
    [userInput, passInput].forEach(inp => {
      inp.addEventListener('input', () => { if (errEl.textContent) errEl.textContent = ''; });
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (unlocked) return;
      Audio.unlock();

      const u = userInput.value.trim().toLowerCase().replace(/\s+/g, '');
      const p = passInput.value.trim().toLowerCase().replace(/\s+/g, '');
      const expU = String(auth.username || 'limu🌸').trim().toLowerCase().replace(/\s+/g, '');
      const expP = String(auth.password || 'dec29').trim().toLowerCase().replace(/\s+/g, '');

      if (u === expU && p === expP) {
        unlocked = true;
        errEl.textContent = '';
        userInput.blur();
        passInput.blur();
        Audio.sfx('deadbolt', 0.92);
        Audio.playNote(523.25, 0.35, 0.055);
        setTimeout(() => Audio.playNote(659.25, 0.45, 0.055), 120);
        haptic([14, 24, 20]);
        card.classList.add('is-unlocked');
        submitBtn.textContent = `Come in, ${CFG.name} ✓`;
        submitBtn.disabled = true;

        setTimeout(() => {
          anim(whisperModal, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' })
            .then(() => { whisperModal.hidden = true; });
          promptEl.textContent = `Welcome in, ${CFG.name}…`;
          doorStage.classList.add('is-opening');
        }, 320);

        setTimeout(() => {
          goScene('dark', { via: 'dip' });
        }, 1220);
      } else {
        Audio.sfx('click', 0.9);
        haptic([24, 30, 24]);
        const roasts = auth.roasts && auth.roasts.length ? auth.roasts : ['Wrong pass! Try again.'];
        errEl.textContent = !u || !p
          ? 'Naam ar passcode duitai dao age!'
          : roasts[fails % roasts.length];
        fails++;
        if (fails >= 3 && hintBox.hidden) {
          hintBox.hidden = false;
          hintBtn.textContent = 'Hide hint';
        }
        card.classList.remove('is-shake');
        void card.offsetWidth;
        card.classList.add('is-shake');
      }
    });

    scenes.login = {
      root, ui,
      enter() {
        unlocked = false;
        peepUnlocked = false;
        knocks = 0;
        fails = 0;
        setChrome('off');
        if (lemonBtn) lemonBtn.hidden = true;
        if (rainBtn) rainBtn.hidden = true;
        Room.cue('black', 0);
        doorStage.classList.remove('is-peep-open', 'is-opening');
        doorLeaf.classList.remove('is-knocked');
        doorStage.style.setProperty('--door-warmth', '0.34');
        pips.forEach(p => p.classList.remove('is-lit'));
        promptEl.textContent = prompts[0];
        whisperModal.hidden = true;
        card.classList.remove('is-unlocked', 'is-shake');
        submitBtn.textContent = 'Open the door →';
        submitBtn.disabled = false;
        errEl.textContent = '';
        hintBox.hidden = true;
        hintBtn.textContent = 'Need a hint?';
        userInput.value = '';
        passInput.value = '';
        passInput.type = 'password';
        eyeBtn.innerHTML = EYE_OPEN_SVG;
        eyeBtn.setAttribute('aria-label', 'Show passcode');
        eyeBtn.setAttribute('aria-pressed', 'false');
        stopAnims(doorStage);
      }
    };
  })();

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
        ? { x: '26%', y: '14%', w: '30%', h: '46%' }
        : wide
          ? { x: '27%', y: '12%', w: '26%', h: '34%' }
          : { x: '10%', y: '9.5%', w: '46%', h: '18.5%' };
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
      haptic([18, 34, 22]);

      if (fromY > 4) {
        animateCord([[0, fromY, 'ease-out'], [0.5, -Math.min(9, fromY * 0.16), 'ease-in-out'], [0.78, 3, 'ease-out'], [1, 0]], 480);
      } else {
        animateCord([[0, 0, 'ease-in'], [0.26, 48, 'ease-out'], [0.6, -7, 'ease-in-out'], [0.82, 2, 'ease-out'], [1, 0]], 620);
      }

      seqTimers.push(setTimeout(() => {
        Room.cue('warm', 1200);
        Room.flickerOn();
        if (lemonBtn) lemonBtn.hidden = false;
        // Start Shizuka's birthday track smoothly as soon as the lights turn on!
        setChrome('on');
        musicBtn.hidden = false;
        if (rainBtn) rainBtn.hidden = false;
        Audio.duck(0.92, 100);
        Audio.useTrack('birthday', true, true);
        // Spawn 5 delicate falling 🌸 petals once as the warm lights flicker on!
        if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const W = window.innerWidth || 390, H = window.innerHeight || 844;
          [0.14, 0.34, 0.56, 0.74, 0.88].forEach((fx, idx) => {
            const pt = el('span', { class: 'room-petal', text: '🌸', style: { left: Math.round(W * fx) + 'px' } });
            document.body.appendChild(pt);
            const drift = (idx % 2 ? 1 : -1) * (24 + idx * 7);
            anim(pt, [
              { opacity: 0, transform: 'translate3d(0, -10px, 0) rotate(0deg)' },
              { opacity: 0.85, transform: `translate3d(${drift * 0.4}px, ${Math.round(H * 0.28)}px, 0) rotate(${drift * 2}deg)`, offset: 0.35 },
              { opacity: 0, transform: `translate3d(${drift}px, ${Math.round(H * 0.72)}px, 0) rotate(${drift * 5}deg)` }
            ], { duration: 2900 + idx * 360, delay: idx * 140, easing: 'ease-out' }).then(() => pt.remove());
          });
        }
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

    let pointerId = null, moved = false, latchTicked = false;
    cordBtn.addEventListener('pointerdown', e => {
      if (pulled) return;
      pointerId = e.pointerId;
      sy = e.clientY;
      dragY = 0;
      moved = false;
      latchTicked = false;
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
      if (dy >= 44 && !latchTicked) { latchTicked = true; haptic(8); }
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
      goScene('cake', { via: 'dip' });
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
        if (lemonBtn) lemonBtn.hidden = true;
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
     4. SCENE 7 — CLASSIC CLEAN WALNUT VINYL TURNTABLE (HANDOFF TO LYRIC MP4!)
     ------------------------------------------------------------------------ */
  let TumiCinema = null;

  (() => {
    const root = document.querySelector('[data-root="record"]');
    const ui = document.querySelector('[data-ui="record"]');
    const dock = ui.querySelector('.dock');

    const stage = el('div', { class: 'record-stage' });
    const vinylDisc = el('div', { class: 'vinyl' },
      el('div', { class: 'vinyl-lbl' },
        el('div', { text: 'TUMI · L5' }),
        el('div', { class: 'vinyl-hole' }),
        el('div', { text: 'DEC 29' })
      )
    );
    const turntable = el('div', { class: 'turntable', title: 'Tap to drop the needle' },
      vinylDisc,
      el('div', { class: 'tonearm-base', 'aria-hidden': 'true' },
        el('div', { class: 'tonearm' }, el('div', { class: 'tonearm-cart' }))
      ),
      el('span', { class: 'tt-led', 'aria-hidden': 'true' })
    );
    stage.appendChild(turntable);
    root.appendChild(stage);

    const recordDir = el('p', { class: 'direction', text: 'Tap the turntable to drop the needle.' });
    const startBtn = el('button', { type: 'button', class: 'tape', text: 'Drop the needle 🎵' });
    dock.append(recordDir, el('div', { class: 'dock__row' }, startBtn));

    let autoGlideTimer = 0;
    let needleDropped = false;

    function syncVisual(spinning) {
      turntable.classList.toggle('is-playing', spinning);
      vinylDisc.classList.toggle('is-spinning', spinning);
    }

    function startOrAdvance() {
      if (needleDropped) return;
      clearTimeout(autoGlideTimer);
      needleDropped = true;
      Audio.unlock();
      Audio.useTrack('finale', false); // Ensure zero duplicate MP3 audio!
      Audio.sfx('crackle');
      haptic([14, 22, 10]);
      syncVisual(true);
      // Unlock unmuted <video> synchronously inside user tap gesture for the upcoming title-card premiere!
      if (TumiCinema) TumiCinema.primeFromGesture();
      hideFade(startBtn, 220);
      hideFade(recordDir, 220);
      autoGlideTimer = setTimeout(() => {
        if (currentScene === 'record') {
          goScene('night', { via: 'dip', withIntro: true });
        }
      }, 900);
    }

    turntable.addEventListener('click', startOrAdvance);
    startBtn.addEventListener('click', startOrAdvance);

    scenes.record = {
      root, ui,
      enter() {
        clearTimeout(autoGlideTimer);
        needleDropped = false;
        setChrome('on');
        musicBtn.hidden = true;
        if (rainBtn) rainBtn.hidden = false;
        if (lemonBtn) lemonBtn.hidden = false;
        Room.cue('warm', 1000);
        Audio.useTrack('finale', false);
        if (TumiCinema) TumiCinema.preload();
        syncVisual(false);
        recordDir.textContent = 'Tap the turntable to drop the needle.';
        recordDir.hidden = false;
        recordDir.style.opacity = '1';
        startBtn.textContent = 'Drop the needle 🎵';
        startBtn.hidden = false;
        startBtn.style.opacity = '1';
      },
      exit() { clearTimeout(autoGlideTimer); }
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

    const R = CFG.reel || {};
    const cert = R.certificate || {};
    const fc = R.forecast || {};
    const vch = R.voucher || {};

    // Slide 0: Opening 35mm Cinema Title Card (Soft, Aesthetic & Wholesome!)
    const titleFrame = el('div', { class: 'proj-frame proj-frame--reel' },
      el('div', { class: 'reel-inner' },
        el('p', { class: 'reel-eyebrow', text: R.openingTag || 'NOW SHOWING · DEC 29 EDITION' }),
        el('div', { class: 'reel-crest', text: '🌸', 'aria-hidden': 'true' }),
        el('p', { class: 'reel-big-name', text: CFG.name }),
        el('p', { class: 'proj-sub', text: R.openingSub || `A Soft Midnight Reel · From ${CFG.from}` })
      )
    );

    // Slide 1: Official Bestie Certificate
    const STAR_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l2.2 6.2L20 11.5l-5.8 2.3L12 20l-2.2-6.2L4 11.5l5.8-2.3Z"/></svg>';
    const MOON_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5Z"/></svg>';
    const certFrame = el('div', { class: 'proj-frame proj-frame--reel' },
      el('div', { class: 'reel-inner' },
        el('p', { class: 'reel-eyebrow', text: cert.eyebrow || 'OFFICIAL BESTIE ARCHIVE · REEL 01' }),
        el('div', { class: 'reel-icons', html: MOON_ICON + '<span>🌸</span>' + STAR_ICON, 'aria-hidden': 'true' }),
        el('h3', { class: 'reel-title', text: cert.title || 'Heart of Gold & Safe-Space Bestie' }),
        el('span', { class: 'reel-awardee', text: cert.awardee || (CFG.name + ' 🌸') }),
        el('p', { class: 'reel-copy', text: cert.detail || '' }),
        el('span', { class: 'reel-stamp', text: cert.stamp || `VERIFIED BY ${CFG.from.toUpperCase()}` })
      )
    );

    // Slide 2: 2027 Forecast Card (Soft, Aesthetic Celestial Prediction!)
    const fcRows = (fc.items || []).map((it, idx) => el('div', {
      class: 'forecast-row',
      style: { '--fd': (idx * 120) + 'ms' }
    },
      el('span', { class: 'forecast-ico', text: it.icon || '✨', 'aria-hidden': 'true' }),
      el('div', { class: 'forecast-txt' },
        el('div', { class: 'forecast-head', text: it.head || '' }),
        el('div', { class: 'forecast-body', text: it.text || '' })
      )
    ));
    const forecastFrame = el('div', { class: 'proj-frame proj-frame--reel proj-frame--forecast' },
      el('div', { class: 'reel-inner' },
        el('p', { class: 'reel-eyebrow', text: fc.eyebrow || '2027 FORECAST · REEL 02' }),
        el('h3', { class: 'reel-title', text: fc.title || 'What’s Waiting for You in 2027' }),
        el('div', { class: 'forecast-list' }, fcRows)
      )
    );

    // Slide 3: Interactive Scratch-to-Reveal Open Birthday Treat Voucher
    const foilCanvas = el('canvas', { class: 'voucher-foil', 'aria-label': 'Scratch gold foil to reveal voucher' });
    const revealBtn = el('button', { type: 'button', class: 'ghost voucher-reveal-btn', text: 'Tap to scratch cleanly ✨' });
    const ticketEl = el('div', { class: 'voucher-ticket' },
      el('span', { class: 'voucher-badge', text: vch.badge || 'OFFICIAL BIRTHDAY TREAT PASS' }),
      el('div', { class: 'voucher-prize', text: vch.prize || 'ANYTHING YOU WANT 🌸' }),
      el('div', { class: 'voucher-terms', text: vch.terms || `On ${CFG.from} · Valid Anytime` }),
      el('span', { class: 'voucher-code', text: vch.code || 'PASS: LIMU-DEC29' }),
      foilCanvas
    );
    const voucherFrame = el('div', { class: 'proj-frame proj-frame--reel proj-frame--voucher' },
      el('div', { class: 'reel-inner' },
        el('p', { class: 'reel-eyebrow', text: vch.eyebrow || 'SCRATCH TO REVEAL · REEL 03' }),
        ticketEl,
        revealBtn
      )
    );

    // Lightweight Scratch Foil Engine (0 getImageData calls — uses 10x5 coverage grid!)
    const GCOLS = 10, GROWS = 5;
    let scratchGrid = new Uint8Array(GCOLS * GROWS);
    let scratchCount = 0;
    let foilW = 280, foilH = 128, foilCtx = null;
    let scratching = false, lastScratchSfx = 0;

    function paintFoil() {
      const r = ticketEl.getBoundingClientRect();
      foilW = Math.max(200, Math.round(r.width || 280));
      foilH = Math.max(100, Math.round(r.height || 128));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      foilCanvas.width = Math.round(foilW * dpr);
      foilCanvas.height = Math.round(foilH * dpr);
      foilCtx = foilCanvas.getContext('2d');
      foilCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      foilCtx.globalCompositeOperation = 'source-over';
      const grd = foilCtx.createLinearGradient(0, 0, foilW, foilH);
      grd.addColorStop(0, '#CFA052');
      grd.addColorStop(0.35, '#F5D58E');
      grd.addColorStop(0.65, '#C49042');
      grd.addColorStop(1, '#EBC475');
      foilCtx.fillStyle = grd;
      foilCtx.fillRect(0, 0, foilW, foilH);
      // Subtle metallic diagonal sheen stripes
      foilCtx.strokeStyle = 'rgba(255, 248, 224, 0.22)';
      foilCtx.lineWidth = 2;
      for (let x = -foilH; x < foilW + foilH; x += 14) {
        foilCtx.beginPath(); foilCtx.moveTo(x, 0); foilCtx.lineTo(x + foilH, foilH); foilCtx.stroke();
      }
      foilCtx.fillStyle = '#2A1D12';
      foilCtx.textAlign = 'center';
      foilCtx.textBaseline = 'middle';
      foilCtx.font = '700 15px "Courier Prime", monospace';
      foilCtx.fillText(vch.foilLabel || 'SCRATCH HERE', foilW / 2, foilH / 2 - 9);
      foilCtx.font = 'italic 400 11.5px "Courier Prime", monospace';
      foilCtx.fillText(vch.foilSub || 'Rub with your finger ✨', foilW / 2, foilH / 2 + 12);
      scratchGrid = new Uint8Array(GCOLS * GROWS);
      scratchCount = 0;
      if (voucherClaimed) {
        foilCanvas.classList.add('is-clear');
        revealBtn.hidden = true;
      } else {
        foilCanvas.classList.remove('is-clear');
        revealBtn.hidden = false;
      }
    }

    function revealVoucher() {
      if (voucherClaimed) return;
      voucherClaimed = true;
      scratching = false;
      foilCanvas.classList.add('is-clear');
      revealBtn.hidden = true;
      Audio.fanfare();
      haptic([16, 28, 22]);
      const r = ticketEl.getBoundingClientRect();
      FX.sparks(r.left + r.width / 2, r.top + r.height / 2, 24);
      capEl.textContent = 'Unlocked! Saved inside your final keepsake PNG too.';
      showFade(capEl, false);
    }

    function scratchAt(clientX, clientY) {
      if (!foilCtx || voucherClaimed) return;
      const r = foilCanvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = ((clientX - r.left) / r.width) * foilW;
      const y = ((clientY - r.top) / r.height) * foilH;
      foilCtx.globalCompositeOperation = 'destination-out';
      foilCtx.beginPath();
      foilCtx.arc(x, y, 22, 0, Math.PI * 2);
      foilCtx.fill();

      const gx = clamp(Math.floor((x / foilW) * GCOLS), 0, GCOLS - 1);
      const gy = clamp(Math.floor((y / foilH) * GROWS), 0, GROWS - 1);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const nx = gx + ox, ny = gy + oy;
          if (nx < 0 || nx >= GCOLS || ny < 0 || ny >= GROWS) continue;
          const idx = ny * GCOLS + nx;
          if (!scratchGrid[idx]) { scratchGrid[idx] = 1; scratchCount++; }
        }
      }
      const now = performance.now();
      if (now - lastScratchSfx > 75) {
        lastScratchSfx = now;
        Audio.sfx('scratch', 0.5);
        haptic(6);
      }
      if (scratchCount >= Math.round(GCOLS * GROWS * 0.44)) revealVoucher();
    }

    foilCanvas.addEventListener('pointerdown', e => {
      if (voucherClaimed) return;
      e.stopPropagation();
      Audio.unlock();
      scratching = true;
      try { foilCanvas.setPointerCapture(e.pointerId); } catch (_) {}
      scratchAt(e.clientX, e.clientY);
    });
    foilCanvas.addEventListener('pointermove', e => {
      if (!scratching || voucherClaimed) return;
      e.stopPropagation();
      scratchAt(e.clientX, e.clientY);
    });
    const endScratch = () => { scratching = false; };
    foilCanvas.addEventListener('pointerup', endScratch);
    foilCanvas.addEventListener('pointercancel', endScratch);
    revealBtn.addEventListener('click', e => { e.stopPropagation(); Audio.unlock(); revealVoucher(); });

    const reelFrames = [
      { el: titleFrame, caption: '' },
      { el: certFrame, caption: cert.caption || 'First up — your official bestie certificate, Limu.' },
      { el: forecastFrame, caption: fc.caption || 'Claiming only peaceful days & gentle wins for your 2027.' },
      { el: voucherFrame, caption: vch.caption || 'Rub the gold foil on the wall to unlock your open treat pass!', interactive: true }
    ];
    const TOTAL_REELS = reelFrames.length - 1; // 3 focused reels after opening title card

    const beamEl = el('div', { class: 'proj-beam' });
    const hitEl = el('div', { class: 'proj-hit', title: 'Tap or swipe for next slide' });
    const machineEl = svgEl('svg', { class: 'proj-machine', viewBox: '0 0 160 80', 'aria-hidden': 'true' });
    machineEl.innerHTML = machineSvg();
    const lensNodes = Array.from(machineEl.querySelectorAll('.proj-lens'));

    const wallEl = el('div', { class: 'proj-wall' }, beamEl, titleFrame, certFrame, forecastFrame, voucherFrame, hitEl, machineEl);
    root.appendChild(wallEl);

    const capEl = el('p', { class: 'caption', hidden: true });
    const counterEl = el('p', { class: 'counter', hidden: true });
    const nextBtn = el('button', { type: 'button', class: 'tape', text: 'Start the reel →' });
    const backBtn = el('button', { type: 'button', class: 'ghost', text: '← Back', hidden: true });
    const skipBtn = el('button', { type: 'button', class: 'ghost', text: 'Skip to notes', hidden: true });
    dock.append(capEl, counterEl, el('div', { class: 'dock__row' }, nextBtn, backBtn, skipBtn));

    let k = 0; // 0 = title card, 1..4 = special reel slides
    let shown = titleFrame;
    let changing = false;
    let geo = null;
    let dustHandles = [];

    function frameRatio() {
      const W = window.innerWidth || 390;
      return W < 600 ? 1.06 : 4 / 3;
    }

    function stopDust() {
      dustHandles.forEach(h => h.stop(250));
      dustHandles = [];
    }
    function startDust() {
      stopDust();
      // Skip continuous full-screen dust canvas loop on mobile phones -> 0% idle GPU!
      if ((window.innerWidth || 390) < 760) return;
      if (!geo || !geo.w) return;
      const L = geo.L, w = geo.w, lens = geo.mw * (21 / 160), cx = geo.left + geo.Ww / 2, y0 = geo.top + geo.bottom;
      const at = f => w - (w - lens) * f;
      dustHandles = [
        FX.dust({ x: cx - at(0.45) / 2, y: y0 + 2, w: at(0.45), h: Math.max(12, L * 0.45) }, 6),
        FX.dust({ x: cx - at(0.85) / 2, y: y0 + L * 0.45, w: at(0.85), h: Math.max(12, L * 0.42) }, 4)
      ];
    }

    function layoutWall() {
      const W = window.innerWidth || 390, H = window.innerHeight || 844;
      const dockH = Math.max(178, dock.getBoundingClientRect().height + 16);
      wallEl.style.setProperty('--proj-dock', dockH + 'px');
      const r = wallEl.getBoundingClientRect();
      const Ww = Math.max(160, r.width), Hw = Math.max(180, r.height);
      const beamLen = Math.round(clamp(Hw * 0.14, 44, 98));
      const mw = Math.round(clamp(Math.min(W * 0.25, Hw * 0.26), 68, 144));
      const mh = mw / 2;
      const maxW = W >= 1024 ? Math.min(Ww, 840, W * 0.66) : Ww;
      const below = mh * (1 - 9 / 80);
      const maxH = Math.min(Hw - beamLen - below, H * (W < 600 ? 0.50 : 0.56));

      const ratio = frameRatio();
      const hmax = Math.min(maxW / ratio, maxH);
      const top0 = Math.max(0, (Hw - hmax - beamLen - below) / 2);
      const cy = top0 + hmax / 2;
      const lensY = top0 + hmax + beamLen;
      geo = { Ww, Hw, left: r.left, top: r.top, maxW, cy, lensY, mw, mh, hcap: Math.min(maxH, 2 * cy, 2 * (lensY - 40 - cy)) };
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
      const item = reelFrames[k];
      hitEl.style.pointerEvents = item && item.interactive ? 'none' : 'auto';
      if (k === 0) {
        capEl.hidden = true;
        counterEl.hidden = true;
        nextBtn.textContent = 'Start the reel →';
        backBtn.hidden = true;
        skipBtn.hidden = true;
      } else {
        capEl.textContent = (k === TOTAL_REELS && voucherClaimed)
          ? 'Unlocked! Saved inside your final keepsake PNG too.'
          : item.caption;
        showFade(capEl, true);
        counterEl.innerHTML = `REEL <b>${k}</b> / ${TOTAL_REELS}`;
        counterEl.hidden = false;
        nextBtn.textContent = k < TOTAL_REELS ? 'Next reel →' : 'Open the birthday notes →';
        backBtn.hidden = false;
        skipBtn.hidden = k >= TOTAL_REELS;
      }
    }

    function goSlide(delta) {
      if (changing) return;
      const to = k + delta;
      if (to < 0) return;
      if (to > TOTAL_REELS) {
        goScene('card', { via: 'dip' });
        return;
      }
      changing = true;
      Audio.sfx('kachunk');
      haptic(12);
      const old = shown;
      old.style.opacity = '0';
      if (old === forecastFrame) forecastFrame.classList.remove('is-live');
      setLamp(0.55);

      const target = reelFrames[to].el;
      setTimeout(() => {
        if (currentScene !== 'projector') { changing = false; return; }
        k = to;
        placeFrame(target, frameRatio());
        target.style.opacity = '1';
        setLamp(1);
        shown = target;
        syncControls();
        startDust();
        if (target === forecastFrame) {
          void forecastFrame.offsetWidth;
          forecastFrame.classList.add('is-live');
        }
        if (target === voucherFrame) {
          void voucherFrame.offsetWidth;
          paintFoil();
        }
        changing = false;
      }, 150);
    }

    // Swipe & tap on projection wall (automatically bypassed on Scratch Voucher slide)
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
    skipBtn.addEventListener('click', () => goScene('card', { via: 'dip' }));

    scenes.projector = {
      root, ui,
      enter() {
        k = 0;
        changing = false;
        shown = titleFrame;
        setChrome('on');
        if (rainBtn) rainBtn.hidden = false;
        if (lemonBtn) lemonBtn.hidden = false;
        Room.cue('house', 1100);
        reelFrames.forEach(rf => { rf.el.style.opacity = '0'; });
        forecastFrame.classList.remove('is-live');
        setLamp(0);
        syncControls();
        setTimeout(() => {
          layoutWall();
          placeFrame(titleFrame, frameRatio());
          setTimeout(() => setLamp(1), 220);
          setTimeout(() => {
            titleFrame.style.opacity = '1';
            startDust();
          }, 480);
        }, 40);
      },
      exit() {
        stopDust();
        forecastFrame.classList.remove('is-live');
      },
      resize() {
        if (currentScene !== 'projector') return;
        layoutWall();
        placeFrame(shown, frameRatio());
        if (shown === voucherFrame && !voucherClaimed) paintFoil();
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
      <radialGradient id="ck-shadow"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <g id="cake-scene">
      <ellipse cx="0" cy="235" rx="116" ry="9" fill="url(#ck-shadow)"/>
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
    darkSvg.innerHTML = `<ellipse cx="0" cy="188" rx="122" ry="14" fill="#17121c"/><path d="M-100 ${TOP_Y}V178A100 15 0 0 0 100 178V${TOP_Y}Z" fill="#1a1420"/><ellipse cx="0" cy="${TOP_Y}" rx="${TOP_RX}" ry="${TOP_RY}" fill="#211928"/>`;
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
    const wishInput = el('input', {
      type: 'text',
      class: 'cake-wish-input',
      maxlength: 80,
      placeholder: 'Type a secret 2027 wish (optional — vanishes in smoke)…',
      autocomplete: 'off'
    });
    const wishBox = el('div', { class: 'cake-wishbox', hidden: true }, wishInput);
    const strikeBtn = el('button', { type: 'button', class: 'tape', text: 'Strike a match', hidden: true });
    const lightAllBtn = el('button', { type: 'button', class: 'tape', text: 'Light all candles', hidden: true });
    const holdBtn = el('button', { type: 'button', class: 'tape tape--hold', text: 'Hold to blow out', hidden: true });
    const holdSlot = el('div', { class: 'cake-holdslot', hidden: true }, holdBtn);
    const micBtn = el('button', { type: 'button', class: 'ghost', text: 'Or blow into your mic', hidden: true });
    const micStatus = el('p', { class: 'note', hidden: true });
    const micSlot = el('div', { class: 'cake-micslot', hidden: true }, micBtn, micStatus);
    dock.append(lineEl, counterEl, wishEl, wishBox, strikeBtn, lightAllBtn, holdSlot, micSlot);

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
      haptic([12, 18, 16]);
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
      wishEl.textContent = 'Close your eyes. Make a secret 2027 wish.';
      showFade(wishEl, true);
      wishInput.value = '';
      wishBox.hidden = true;
      holdSlot.hidden = false;
      holdBtn.hidden = true;
      micSlot.hidden = false;
      micBtn.hidden = true;
      micStatus.hidden = true;

      wishTimers.push(setTimeout(() => {
        if (blown) return;
        showFade(wishBox, true);
        showFade(holdBtn, true);
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          micBtn.textContent = 'Or blow into your mic';
          showFade(micBtn, true);
        }
      }, 1500));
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

      const typedWish = wishInput.value.trim();
      wishInput.blur();
      wishBox.hidden = true;
      Audio.sfx('whoosh', 0.72);
      haptic([20, 30, 16]);

      const midC = cands[Math.floor(cands.length / 2)] || cands[0];
      const mw = wickAt(midC);
      FX.wishEmbers(mw.x, mw.y - 8, typedWish ? 30 : 14);
      if (typedWish) {
        const fl = el('p', { class: 'wish-float', text: `“${typedWish}”`, style: { top: Math.max(80, Math.round(mw.y - 34)) + 'px' } });
        document.body.appendChild(fl);
        anim(fl, [
          { opacity: 0, translate: '0 8px', scale: '0.96' },
          { opacity: 1, translate: '0 -18px', scale: '1', offset: 0.22 },
          { opacity: 0.72, translate: '0 -74px', scale: '1.03', offset: 0.65 },
          { opacity: 0, translate: '0 -128px', scale: '1.08' }
        ], { duration: 1950, easing: 'cubic-bezier(0.22,0.8,0.24,1)' }).then(() => fl.remove());
      }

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
      }, (N - 1) * step + (typedWish ? 760 : 140));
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

    // Carry the burning match with your finger across wicks! (Cached layout -> ZERO reflows on drag!)
    let carryId = null, carryMoved = false, carrySx = 0, carrySy = 0, carryBox = null, carryWicks = null;
    function cacheCarryMetrics() {
      const b = cakeSlot.getBoundingClientRect();
      carryBox = { left: b.left, top: b.top, s: b.width / (G.w || b.width || 1) };
      carryWicks = cands.map(c => ({
        i: c.i,
        x: b.left + (c.tipX + UW / 2) / UW * b.width,
        y: b.top + c.tipY / UH * b.height
      }));
    }
    function carryTo(x, y) {
      if (!carryBox) cacheCarryMetrics();
      const ox = (x - carryBox.left) / carryBox.s - G.held.x;
      const oy = (y - LIFT - carryBox.top) / carryBox.s + G.fp - G.held.y;
      matchSet(ox, oy);
      for (let idx = 0; idx < carryWicks.length; idx++) {
        const w = carryWicks[idx];
        const c = cands[w.i];
        if (c.lit || c.pending) continue;
        if (Math.hypot(w.x - x, w.y - (y - LIFT)) <= CATCH) catchCandle(c.i);
      }
    }
    carryEl.addEventListener('pointerdown', e => {
      if (!struck || allDone || blown) return;
      carryId = e.pointerId; carrySx = e.clientX; carrySy = e.clientY; carryMoved = false;
      cacheCarryMetrics();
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
      carryBox = null;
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
    let holdActive = false, holdPulseStage = 0;
    function stepHold(ts) {
      if (!holdActive || blown) return;
      const p = clamp((ts - holdStart) / 1150, 0, 1);
      kHold = p;
      holdBtn.style.setProperty('--hold', p.toFixed(3));
      applyLean();
      if (p >= 0.35 && holdPulseStage < 1) { holdPulseStage = 1; haptic(7); }
      else if (p >= 0.7 && holdPulseStage < 2) { holdPulseStage = 2; haptic(9); }
      if (p >= 1) { holdActive = false; blowOut(); return; }
      holdRaf = requestAnimationFrame(stepHold);
    }
    holdBtn.addEventListener('pointerdown', e => {
      if (blown) return;
      e.preventDefault();
      holdActive = true;
      holdPulseStage = 0;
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
      [lineEl, counterEl, wishEl, wishBox, strikeBtn, lightAllBtn, holdSlot, holdBtn, micSlot, micBtn, micStatus].forEach(n => { n.hidden = true; });
      wishInput.value = '';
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
    const openCardsBtn = el('button', { type: 'button', class: 'tape', text: 'Watch the 35mm reel →', hidden: true });
    dock.append(madeEl, openCardsBtn);

    let marquee = null, built = false, lastBuildW = 0, chaseTimer = 0, chaseStep = 0, animRaf = 0, peakTimers = [], settled = false, encoring = false;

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
      return { maxWidth: phone ? cw : Math.min(840, cw - 2 * g), maxCap: cap, maxCap2: cap2, minCap: 26, reflection: true, budget: phone ? 105 : 240 };
    }

    function ensureBuilt(force = false) {
      const cw = window.innerWidth || 390;
      if (built && !force && Math.abs(cw - lastBuildW) < 4) return;
      const o = computeSizes();
      if (!marquee) marquee = new MQ.Marquee(cv, CFG.marqueeText, o);
      else { marquee.o = o; marquee.text = CFG.marqueeText; marquee.build(); }
      built = true;
      lastBuildW = cw;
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
      let lastPaint = 0;
      const T = durationMs / 1000;
      const step = now => {
        const u = (now - t0) / 1000;
        if (u >= T) {
          marquee.litFrame({ chase: -1, bloom: 0.56 });
          if (onDone) onDone();
          return;
        }
        // ~30fps crisp bulb ignition cuts mobile canvas CPU in HALF!
        if (now - lastPaint >= 32) {
          lastPaint = now;
          marquee.writeFrame(u, T);
        }
        animRaf = requestAnimationFrame(step);
      };
      animRaf = requestAnimationFrame(step);
    }

    function unwriteSign(durationMs = 1100) {
      stopTimers();
      if (!marquee || !built) return Promise.resolve();
      return new Promise(resolve => {
        const t0 = performance.now(), T = durationMs / 1000;
        let lastPaint = 0;
        const step = now => {
          const u = (now - t0) / 1000;
          if (u >= T) { marquee.blank(); resolve(); return; }
          if (now - lastPaint >= 32) {
            lastPaint = now;
            marquee.unwriteFrame(u, T);
          }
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
      Audio.sfx('kachunk');
      goScene('projector', { via: 'dip' });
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

        // 1. PITCH BLACK SUSPENSE! (Uses pre-built marquee — ZERO freeze!)
        setChrome('off');
        if (lemonBtn) lemonBtn.hidden = true;
        Room.cue('black', 0);
        setShotState('normal', true);
        ensureBuilt(false);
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
          haptic([35, 45, 75]);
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
              FX.confetti({ origin: 'corners', count: 68, seed: 7 });
              Audio.sfx('pop');
              for (let i = 0; i < 3; i++) {
                peakTimers.push(setTimeout(() => {
                  if (currentScene === 'peak') {
                    FX.firework();
                    Audio.sfx('boom', 0.42);
                  }
                }, 260 + i * 420));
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
              if (lemonBtn) lemonBtn.hidden = false;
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
      showStatic() { ensureBuilt(); marquee.staticFrame(0.3); },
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

      const vch = (CFG.reel && CFG.reel.voucher) || {};
      const sheet = el('div', { class: 'letter-sheet' },
        W.map(c => el('div', { class: 'letter-entry' },
          el('div', { class: 'letter-entry__from', text: c.from }),
          el('div', { class: 'letter-entry__title', text: c.title }),
          el('p', { class: 'letter-entry__body', text: c.body })
        )),
        el('p', { class: 'letter-signoff', text: CFG.letterSignoff }),
        el('p', { class: 'letter-stamp', text: `${CFG.dateLine} · Wish made at ${fmtTime(wishTime)}` }),
        el('div', { class: 'letter-voucher' },
          el('div', { class: 'letter-voucher__tag', text: (vch.badge || 'OFFICIAL BIRTHDAY TREAT PASS') + (voucherClaimed ? ' · ✓ UNLOCKED' : '') }),
          el('div', { class: 'letter-voucher__prize', text: vch.prize || 'ANYTHING YOU WANT 🌸' }),
          el('div', { class: 'letter-voucher__meta', text: `${vch.terms || 'On Nobel · Valid Anytime'} · ${vch.code || 'PASS: LIMU-DEC29'}` })
        )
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
      const VOUCHER_H = 220;
      H += 68 + VOUCHER_H + 100;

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

      // Official Birthday Treat Voucher Ticket Stamp Box at bottom of Keepsake PNG
      const vch = (CFG.reel && CFG.reel.voucher) || {};
      const vx = PAD, vy = y + 60, vw = inner, vh = VOUCHER_H;
      cx.save();
      cx.fillStyle = 'rgba(232, 87, 123, 0.09)';
      cx.fillRect(vx, vy, vw, vh);
      cx.strokeStyle = '#C73E63';
      cx.lineWidth = 4;
      cx.setLineDash([14, 10]);
      cx.strokeRect(vx, vy, vw, vh);
      cx.setLineDash([]);
      cx.textAlign = 'center';
      cx.font = '700 24px "Courier Prime", monospace';
      cx.fillStyle = '#B83355';
      cx.fillText((vch.badge || 'OFFICIAL BIRTHDAY TREAT PASS') + (voucherClaimed ? ' · ✓ UNLOCKED' : ''), WIDTH / 2, vy + 30);
      cx.font = '700 42px "Shantell Sans", sans-serif';
      cx.fillStyle = '#1B1720';
      cx.fillText(vch.prize || 'ANYTHING YOU WANT 🌸', WIDTH / 2, vy + 82);
      cx.font = 'italic 400 25px "Courier Prime", monospace';
      cx.fillStyle = '#5c5266';
      cx.fillText(`${vch.terms || 'On Nobel · Valid Anytime'} · ${vch.code || 'PASS: LIMU-DEC29'}`, WIDTH / 2, vy + 150);
      cx.restore();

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
        if (rainBtn) rainBtn.hidden = false;
        if (lemonBtn) lemonBtn.hidden = false;
        // Keep the softly glowing LIMU marquee above the 4 cue cards even after 35mm projector!
        PeakAPI.showStatic();
        setShotState('receded', true);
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

    const skyHit = el('div', { style: { position: 'absolute', inset: '0', pointerEvents: 'auto', cursor: 'pointer', touchAction: 'none' }, title: 'Tap or swipe up for fireworks' });
    const lampEl = svgEl('svg', { class: 'curtain-lamp', viewBox: '0 0 120 300', 'aria-hidden': 'true' });
    lampEl.innerHTML = LAMP_SVG;
    root.append(skyHit, lampEl);
    const lGlow = lampEl.querySelector('.curtain-glow');
    const lBulb = lampEl.querySelector('.curtain-bulb');
    const lLit = lampEl.querySelector('.curtain-lit');

    const dirEl = el('p', { class: 'direction curtain-wait', text: 'One light stays on — tap or swipe up for fireworks.' });
    const titleEl = el('h2', { class: 'display display--curtain curtain-title curtain-wait', text: `Happy Birthday, ${CFG.name}.` });
    const playbillEl = el('p', { class: 'label curtain-wait' });
    const noteEl = el('p', { class: 'note curtain-wait', text: CFG.curtainNote });
    const bill = el('div', { class: 'curtain-bill' }, dirEl, titleEl, playbillEl, noteEl);

    const nightBtn = el('button', { type: 'button', class: 'tape', text: 'Put on the midnight record 🎵', hidden: true });
    const fwBtn = el('button', { type: 'button', class: 'tape tape--gaffer', text: 'Fireworks 🎆', hidden: true });
    const readBtn = el('button', { type: 'button', class: 'tape tape--gaffer', text: 'Read all wishes', hidden: true });
    const relightBtn = el('button', { type: 'button', class: 'tape tape--gaffer', text: 'Light candles again', hidden: true });
    const replayBtn = el('button', { type: 'button', class: 'tape tape--gaffer', text: 'Start from the top', hidden: true });
    const miniBtn = el('button', { type: 'button', class: 'ghost', text: 'Bonus: catch a falling star', hidden: true });
    const acts = el('div', { class: 'curtain-acts' },
      el('div', { class: 'dock__row' }, nightBtn),
      el('div', { class: 'dock__row' }, fwBtn, readBtn, relightBtn, replayBtn),
      miniBtn
    );
    dock.append(bill, acts);

    let cTimers = [], fwLoop = 0, spotPos = null;

    function launchOne(tx, ty, vol = 0.65) {
      if (vol > 0) Audio.sfx('whistle', vol * 0.6);
      FX.rocket(tx, ty, () => {
        if (currentScene !== 'curtain') return;
        if (vol > 0) Audio.sfx('boom', vol);
        haptic(vol >= 0.45 ? 18 : 8);
      });
    }

    function launchFinaleVolley(count = 6) {
      const W = window.innerWidth || 390, H = window.innerHeight || 844;
      const slots = [0.2, 0.8, 0.5, 0.32, 0.68, 0.5];
      for (let i = 0; i < count; i++) {
        cTimers.push(setTimeout(() => {
          if (currentScene !== 'curtain') return;
          const x = W * (slots[i % slots.length] + (Math.random() - 0.5) * 0.1);
          const y = H * (0.12 + Math.random() * 0.24);
          launchOne(x, y, 0.68);
        }, i * 360));
      }
    }

    // Tap sky for a rocket, OR swipe upward for a 3-rocket fan bouquet!
    let fwSx = 0, fwSy = 0, fwDown = false;
    skyHit.addEventListener('pointerdown', e => {
      if (currentScene !== 'curtain') return;
      fwDown = true; fwSx = e.clientX; fwSy = e.clientY;
    });
    skyHit.addEventListener('pointerup', e => {
      if (!fwDown || currentScene !== 'curtain') return;
      fwDown = false;
      const W = window.innerWidth || 390, H = window.innerHeight || 844;
      const dy = e.clientY - fwSy;
      const tx = clamp(e.clientX, W * 0.14, W * 0.86);
      const ty = Math.min(Math.max(e.clientY, H * 0.12), H * 0.46);
      if (dy < -42) {
        [-76, 0, 76].forEach((ox, idx) => {
          cTimers.push(setTimeout(() => {
            if (currentScene === 'curtain') launchOne(clamp(tx + ox, 40, W - 40), clamp(ty - (idx === 1 ? 30 : 0), H * 0.1, H * 0.44), 0.7);
          }, idx * 130));
        });
      } else {
        launchOne(tx, ty, 0.65);
      }
    });
    fwBtn.addEventListener('click', () => {
      Audio.fanfare();
      launchFinaleVolley(6);
    });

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
      const msgEl = el('p', { class: 'direction', text: `Catch falling gold stars (+10) & rose gifts (+20) in 20 seconds. Hit 80+ to unlock an official Birthday Treat from ${CFG.from}!` });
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
              ? `Score ${score}! Official Birthday Treat Unlocked — screenshot this & demand cake from ${CFG.from}!`
              : `Score ${score}! Reach 80+ to claim your official Birthday Treat from ${CFG.from}!`;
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

    nightBtn.addEventListener('click', () => {
      Audio.unlock();
      Audio.sfx('click');
      haptic(12);
      goScene('record', { via: 'dip' });
    });
    replayBtn.addEventListener('click', () => {
      Audio.sfx('click');
      Audio.stopMusic();
      Audio.useTrack('birthday', false);
      FX.clear();
      musicBtn.hidden = true;
      if (rainBtn) rainBtn.hidden = true;
      goScene('dark', { via: 'dip' });
    });
    readBtn.addEventListener('click', () => LetterAPI.openLetter());
    relightBtn.addEventListener('click', () => {
      Audio.sfx('click');
      if (Audio.getTrack() !== 'birthday') Audio.useTrack('birthday', false);
      goScene('cake', { via: 'dip', relight: true });
    });
    miniBtn.addEventListener('click', openStarCatcher);

    scenes.curtain = {
      root, ui,
      enter() {
        cTimers.forEach(clearTimeout);
        cTimers = [];
        clearInterval(fwLoop);
        fwLoop = 0;
        setChrome('dim');
        if (rainBtn) rainBtn.hidden = false;
        if (lemonBtn) lemonBtn.hidden = false;
        [lampEl, lGlow, lBulb, lLit].forEach(n => { n.style.opacity = '0'; });
        [dirEl, titleEl, playbillEl, noteEl].forEach(n => n.classList.add('curtain-wait'));
        [nightBtn, replayBtn, fwBtn, readBtn, relightBtn, miniBtn].forEach(n => { n.hidden = true; });

        playbillEl.textContent = `${CFG.dateLine} · WISH MADE AT ${fmtTime(wishTime)} · ${CFG.from.toUpperCase()}`;

        // 1. Marquee switches off backwards, room falls to quiet moonlight, birthday song fades out
        PeakAPI.unwriteSign(1050);
        Room.set({ moon: 0.3, warm: 0, festoon: 0, candle: 0, spill: 0, spot: 0 }, 1300);
        Audio.hush(1600);
        if (TumiCinema) TumiCinema.preload();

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
        revealLine(titleEl, 2550);
        revealLine(playbillEl, 2950);
        revealLine(noteEl, 3200);

        // 3. GRAND FINALE FIREWORKS SHOW! (Clean 5-shell volley -> then 0% idle GPU until tapped!)
        cTimers.push(setTimeout(() => {
          if (currentScene !== 'curtain') return;
          Audio.fanfare();
          launchFinaleVolley(5);
        }, 2600));

        cTimers.push(setTimeout(() => {
          [nightBtn, replayBtn, fwBtn, readBtn, relightBtn, miniBtn].forEach(b => showFade(b, true));
          layoutLamp();
        }, 3550));
      },
      exit() {
        cTimers.forEach(clearTimeout);
        clearInterval(fwLoop);
        fwLoop = 0;
      },
      resize() { if (currentScene === 'curtain') layoutLamp(); }
    };
  })();

  /* ------------------------------------------------------------------------
     9B. SCENE 8 — PURE DISTRACTION-FREE FULL-SCREEN FILM ("TUMI" · LEVEL FIVE)
     ------------------------------------------------------------------------ */
  (() => {
    const root = document.querySelector('[data-root="night"]');
    const ui = document.querySelector('[data-ui="night"]');
    if (!root || !ui) return;
    const dock = ui.querySelector('.dock');

    // Use Range-capable (HTTP 206) video CDN on *.pages.dev so seeking works instantaneously on iOS & Android!
    const localVideoUrl = CFG.lyricVideoSrc || 'assets/tumi-lyric-video.mp4';
    const isPagesHost = /\.pages\.dev$/i.test(location.hostname);
    const primaryVideoUrl = (isPagesHost && CFG.lyricVideoCdnSrc) ? CFG.lyricVideoCdnSrc : localVideoUrl;

    const videoEl = el('video', {
      class: 'night-video',
      src: primaryVideoUrl,
      poster: CFG.lyricPosterSrc || 'assets/tumi-poster.jpg',
      preload: 'metadata',
      playsinline: '',
      'webkit-playsinline': ''
    });
    videoEl.playsInline = true;

    let fellBackToLocal = false;
    videoEl.addEventListener('error', () => {
      if (!fellBackToLocal && videoEl.getAttribute('src') !== localVideoUrl) {
        fellBackToLocal = true;
        videoEl.src = localVideoUrl;
        try { videoEl.load(); } catch (_) {}
      }
    });

    const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.02-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>';
    const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.5" height="15" rx="1.4"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1.4"/></svg>';

    const skipBackBtn = el('button', { type: 'button', class: 'night-skip-btn', 'aria-label': 'Back 10 seconds', text: '-10s' });
    const centerPlayBtn = el('button', { type: 'button', class: 'night-play-btn', 'aria-label': 'Play or pause video' });
    centerPlayBtn.innerHTML = ICON_PLAY;
    const skipFwdBtn = el('button', { type: 'button', class: 'night-skip-btn', 'aria-label': 'Forward 10 seconds', text: '+10s' });
    const ctrlStatusLbl = el('span', { class: 'night-controls__lbl', text: 'Tap to pause' });
    const centerControls = el('div', { class: 'night-controls', hidden: true },
      el('div', { class: 'night-controls__row' }, skipBackBtn, centerPlayBtn, skipFwdBtn),
      ctrlStatusLbl
    );

    const bufferEl = el('div', { class: 'night-buffer', hidden: true, 'aria-live': 'polite' },
      el('span', { class: 'night-buffer__ring', 'aria-hidden': 'true' }),
      el('span', { class: 'night-buffer__lbl', text: 'Loading…' })
    );

    // Centered 2-Beat Cinematic Title Card Sequence (plays automatically right after vinyl needle drop!)
    const introCard1 = el('div', { class: 'night-card night-card--1', hidden: true },
      el('span', { class: 'night-card__rule', 'aria-hidden': 'true' }),
      el('p', { class: 'night-card__lead', text: 'one last unnecessary thing…' }),
      el('span', { class: 'night-card__rule', 'aria-hidden': 'true' })
    );
    const introCard2 = el('div', { class: 'night-card night-card--2', hidden: true },
      el('p', { class: 'night-card__eyebrow', text: `${CFG.dateLine || 'DEC 29'}  ·  A MIDNIGHT SHORT` }),
      el('h2', { class: 'night-card__title', text: '“Tumi”' }),
      el('p', { class: 'night-card__bn', text: 'তুমি' }),
      el('p', { class: 'night-card__meta', text: `Level Five  ·  for ${CFG.name} 🌸` }),
      el('p', { class: 'night-card__cue', text: 'headphones on' })
    );
    const introOverlay = el('div', { class: 'night-intro', hidden: true }, introCard1, introCard2);

    const screenBox = el('div', { class: 'night-screen' }, videoEl, bufferEl, centerControls, introOverlay);
    const cinemaWrap = el('div', { class: 'night-cinema' }, screenBox);
    root.appendChild(cinemaWrap);

    // Sleek auto-hiding Cinema HUD (ZERO HUD while playing; tap once to reveal controls/seekbar!)
    const fmtClock = s => {
      if (!isFinite(s) || s < 0) return '0:00';
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      return `${m}:${sec < 10 ? '0' : ''}${sec}`;
    };
    const timeCurEl = el('span', { text: '0:00' });
    const timeTotEl = el('span', { text: '3:57' });
    const seekBuf = el('div', { class: 'night-song__buf' });
    const seekFill = el('div', { class: 'night-song__fill' });
    const seekThumb = el('span', { class: 'night-song__thumb', 'aria-hidden': 'true' });
    const seekTrack = el('div', {
      class: 'night-seek',
      role: 'slider',
      tabindex: '0',
      'aria-label': 'Seek video',
      'aria-valuemin': '0',
      'aria-valuemax': '237',
      'aria-valuenow': '0'
    },
      el('div', { class: 'night-song__bar' }, seekBuf, seekFill),
      seekThumb
    );
    const songBox = el('div', { class: 'night-song' },
      el('div', { class: 'night-song__row' }, el('span', { text: 'TUMI · LEVEL FIVE' }), el('span', {}, timeCurEl, ' / ', timeTotEl)),
      seekTrack
    );
    const muteBtn = el('button', { type: 'button', class: 'night-pill', text: '🔊 Sound' });
    const fsBtn = el('button', { type: 'button', class: 'night-pill', text: '⛶ Full' });
    const replayBtn = el('button', { type: 'button', class: 'night-pill', text: '↺ Replay' });
    const dlLink = el('a', {
      class: 'night-pill night-pill--dl',
      href: primaryVideoUrl,
      download: 'Happy-Birthday-Limu-Tumi.mp4',
      text: '⬇ Save MP4'
    });
    const backBtn = el('button', { type: 'button', class: 'night-pill', text: '← Back' });
    dock.append(songBox, el('div', { class: 'night-ctrl-row' }, muteBtn, fsBtn, replayBtn, dlLink, backBtn));

    let scrubbing = false;
    let scrubWasPlaying = false;
    let scrubTargetSec = 0;
    let hudVisible = false;
    let hudHideTimer = 0;
    let introTimers = [];
    let inIntro = false;
    let priming = false;

    function getDuration() {
      return isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 237.27;
    }

    function updateBufferedVisual() {
      try {
        const dur = getDuration();
        if (videoEl.buffered && videoEl.buffered.length) {
          const cur = videoEl.currentTime || 0;
          let end = 0;
          for (let i = 0; i < videoEl.buffered.length; i++) {
            if (videoEl.buffered.start(i) <= cur + 1 && videoEl.buffered.end(i) > end) {
              end = videoEl.buffered.end(i);
            }
          }
          if (!end) end = videoEl.buffered.end(videoEl.buffered.length - 1);
          seekBuf.style.transform = `scaleX(${clamp(end / dur, 0, 1)})`;
        }
      } catch (_) {}
    }

    function updateSeekVisual(overrideSec = null) {
      const dur = getDuration();
      const cur = clamp(overrideSec !== null ? overrideSec : (videoEl.currentTime || 0), 0, dur);
      const frac = dur > 0 ? cur / dur : 0;
      seekFill.style.transform = `scaleX(${frac})`;
      seekThumb.style.left = `${(frac * 100).toFixed(3)}%`;
      timeCurEl.textContent = fmtClock(cur);
      timeTotEl.textContent = fmtClock(dur);
      seekTrack.setAttribute('aria-valuemax', String(Math.round(dur)));
      seekTrack.setAttribute('aria-valuenow', String(Math.round(cur)));
      updateBufferedVisual();
    }

    function clearHudTimer() {
      clearTimeout(hudHideTimer);
      hudHideTimer = 0;
    }

    function scheduleHudAutoHide() {
      clearHudTimer();
      if (inIntro || scrubbing || videoEl.paused || videoEl.ended) return;
      hudHideTimer = setTimeout(() => {
        if (!scrubbing && !videoEl.paused && !videoEl.ended && currentScene === 'night') {
          hudVisible = false;
          syncCinemaUi();
        }
      }, 2800);
    }

    function showHudTemporarily() {
      hudVisible = true;
      syncCinemaUi();
      scheduleHudAutoHide();
    }

    function seekToSeconds(sec) {
      const dur = getDuration();
      const target = clamp(sec, 0, Math.max(0, dur - 0.05));
      try {
        videoEl.currentTime = target;
      } catch (_) {}
      updateSeekVisual(target);
    }

    function fracFromClientX(clientX) {
      const rect = seekTrack.getBoundingClientRect();
      if (!rect.width) return 0;
      return clamp((clientX - rect.left) / rect.width, 0, 1);
    }

    seekTrack.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      clearHudTimer();
      scrubbing = true;
      scrubWasPlaying = !videoEl.paused && !videoEl.ended;
      seekTrack.classList.add('is-scrubbing');
      try { seekTrack.setPointerCapture(e.pointerId); } catch (_) {}
      if (scrubWasPlaying) {
        try { videoEl.pause(); } catch (_) {}
      }
      scrubTargetSec = fracFromClientX(e.clientX) * getDuration();
      seekToSeconds(scrubTargetSec);
    });

    seekTrack.addEventListener('pointermove', e => {
      if (!scrubbing) return;
      e.stopPropagation();
      scrubTargetSec = fracFromClientX(e.clientX) * getDuration();
      updateSeekVisual(scrubTargetSec);
      try { videoEl.currentTime = scrubTargetSec; } catch (_) {}
    });

    const endScrub = e => {
      if (!scrubbing) return;
      e.stopPropagation();
      scrubbing = false;
      seekTrack.classList.remove('is-scrubbing');
      seekToSeconds(scrubTargetSec);
      if (scrubWasPlaying) {
        const pr = videoEl.play();
        if (pr && pr.catch) pr.catch(() => {});
      }
      syncCinemaUi();
      scheduleHudAutoHide();
    };
    seekTrack.addEventListener('pointerup', endScrub);
    seekTrack.addEventListener('pointercancel', endScrub);
    songBox.addEventListener('click', e => e.stopPropagation());

    function clearIntro() {
      introTimers.forEach(clearTimeout);
      introTimers = [];
      inIntro = false;
      introOverlay.hidden = true;
      introOverlay.classList.remove('is-fade');
      introCard1.hidden = true;
      introCard1.classList.remove('is-in');
      introCard2.hidden = true;
      introCard2.classList.remove('is-in');
    }

    function setBuffering(on) {
      bufferEl.hidden = !on || inIntro;
    }

    function syncCinemaUi() {
      if (currentScene !== 'night') return;
      if (inIntro) {
        centerControls.hidden = true;
        setBuffering(false);
        document.body.classList.add('hud-hidden');
        return;
      }
      const paused = videoEl.paused || videoEl.ended;
      const showControls = paused || hudVisible || scrubbing;
      centerControls.hidden = false;
      centerPlayBtn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE;
      centerPlayBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
      ctrlStatusLbl.textContent = videoEl.ended ? 'Watch again' : (paused ? 'Paused · tap ▶ to resume' : 'Playing');
      muteBtn.textContent = (videoEl.muted || videoEl.volume === 0) ? '🔇 Muted' : '🔊 Sound';
      const inFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      fsBtn.textContent = inFs ? '⤫ Exit' : '⛶ Full';
      if (paused) setBuffering(false);
      document.body.classList.toggle('hud-hidden', !showControls);
      if (!scrubbing) updateSeekVisual();
    }

    videoEl.addEventListener('timeupdate', () => { if (!scrubbing) updateSeekVisual(); });
    videoEl.addEventListener('progress', updateBufferedVisual);
    videoEl.addEventListener('loadedmetadata', updateSeekVisual);
    videoEl.addEventListener('waiting', () => { if (!videoEl.paused && !inIntro && !scrubbing) setBuffering(true); });
    videoEl.addEventListener('stalled', () => { if (!videoEl.paused && !inIntro && !scrubbing && videoEl.readyState < 3) setBuffering(true); });
    ['playing', 'canplay', 'seeked'].forEach(ev => videoEl.addEventListener(ev, () => setBuffering(false)));

    function startVideoPlayback() {
      priming = false;
      Audio.useTrack('finale', false);
      Audio.setRain(false, 0.2);
      hudVisible = false;
      clearHudTimer();
      try { videoEl.currentTime = 0; } catch (_) {}
      videoEl.muted = false;
      videoEl.volume = 1;
      const pr = videoEl.play();
      if (pr && pr.catch) {
        pr.catch(() => {
          hudVisible = true;
          syncCinemaUi();
        });
      }
      syncCinemaUi();
    }

    function runTitleCardPremiere() {
      clearIntro();
      inIntro = true;
      hudVisible = false;
      clearHudTimer();
      centerControls.hidden = true;
      setBuffering(false);
      document.body.classList.add('hud-hidden');
      introOverlay.hidden = false;

      // Beat 1: "one last unnecessary thing…" (0.12s -> 2.35s)
      introTimers.push(setTimeout(() => {
        if (!inIntro) return;
        introCard1.hidden = false;
        void introCard1.offsetWidth;
        introCard1.classList.add('is-in');
      }, 120));

      introTimers.push(setTimeout(() => {
        if (!inIntro) return;
        introCard1.classList.remove('is-in');
      }, 2100));

      introTimers.push(setTimeout(() => {
        if (!inIntro) return;
        introCard1.hidden = true;
      }, 2600));

      // Beat 2: Video Title Slate — “Tumi” / তুমি · Level Five · for Limu 🌸 (2.70s -> 5.20s)
      introTimers.push(setTimeout(() => {
        if (!inIntro) return;
        introCard2.hidden = false;
        void introCard2.offsetWidth;
        introCard2.classList.add('is-in');
        Audio.playNote(523.25, 0.7, 0.04);
      }, 2700));

      introTimers.push(setTimeout(() => {
        if (!inIntro) return;
        introCard2.classList.remove('is-in');
      }, 4950));

      // Beat 3: Smooth fade straight into Frame 0 of the 1080p film (zero WebAnim dependency!)
      introTimers.push(setTimeout(() => {
        if (!inIntro) return;
        introCard2.hidden = true;
        inIntro = false;
        startVideoPlayback();
        introOverlay.classList.add('is-fade');
        introTimers.push(setTimeout(() => {
          introOverlay.hidden = true;
          introOverlay.classList.remove('is-fade');
        }, 480));
      }, 5450));
    }

    function togglePlay() {
      if (inIntro) return;
      priming = false;
      Audio.useTrack('finale', false);
      if (videoEl.paused || videoEl.ended) {
        if (videoEl.ended) videoEl.currentTime = 0;
        videoEl.muted = false;
        videoEl.volume = 1;
        const pr = videoEl.play();
        if (pr && pr.catch) pr.catch(() => {});
        hudVisible = false;
        clearHudTimer();
      } else {
        videoEl.pause();
        hudVisible = true;
        clearHudTimer();
      }
      syncCinemaUi();
      haptic(8);
    }

    // Tap video surface: toggle clean overlay HUD (if paused, resume or show controls cleanly!)
    screenBox.addEventListener('click', e => {
      if (inIntro) return;
      if (e.target.closest('button, a, .night-seek')) return;
      if (videoEl.paused || videoEl.ended) {
        togglePlay();
      } else if (hudVisible) {
        hudVisible = false;
        clearHudTimer();
        syncCinemaUi();
      } else {
        showHudTemporarily();
      }
    });

    centerPlayBtn.addEventListener('click', e => {
      e.stopPropagation();
      togglePlay();
    });

    skipBackBtn.addEventListener('click', e => {
      e.stopPropagation();
      seekToSeconds((videoEl.currentTime || 0) - 10);
      showHudTemporarily();
      haptic(6);
    });

    skipFwdBtn.addEventListener('click', e => {
      e.stopPropagation();
      seekToSeconds((videoEl.currentTime || 0) + 10);
      showHudTemporarily();
      haptic(6);
    });

    muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      videoEl.muted = !videoEl.muted;
      if (!videoEl.muted && videoEl.volume === 0) videoEl.volume = 1;
      syncCinemaUi();
      scheduleHudAutoHide();
      haptic(6);
    });

    fsBtn.addEventListener('click', e => {
      e.stopPropagation();
      const targetEl = cinemaWrap;
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        } else if (targetEl.requestFullscreen) {
          targetEl.requestFullscreen().catch(() => {});
        } else if (targetEl.webkitRequestFullscreen) {
          targetEl.webkitRequestFullscreen();
        } else if (videoEl.webkitEnterFullscreen) {
          videoEl.webkitEnterFullscreen();
        }
      } catch (_) {}
      scheduleHudAutoHide();
    });

    document.addEventListener('fullscreenchange', syncCinemaUi);
    document.addEventListener('webkitfullscreenchange', syncCinemaUi);

    replayBtn.addEventListener('click', e => {
      e.stopPropagation();
      priming = false;
      Audio.useTrack('finale', false);
      hudVisible = false;
      clearHudTimer();
      videoEl.currentTime = 0;
      videoEl.muted = false;
      videoEl.volume = 1;
      const pr = videoEl.play();
      if (pr && pr.catch) pr.catch(() => {});
      syncCinemaUi();
      haptic(8);
    });

    backBtn.addEventListener('click', e => {
      e.stopPropagation();
      Audio.sfx('click');
      goScene('record', { via: 'dip' });
    });

    document.addEventListener('keydown', e => {
      if (currentScene !== 'night' || inIntro) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/i.test(e.target.tagName)) return;
      if (e.code === 'Space' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekToSeconds((videoEl.currentTime || 0) - 5);
        showHudTemporarily();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekToSeconds((videoEl.currentTime || 0) + 5);
        showHudTemporarily();
      } else if (e.key === 'm' || e.key === 'M') {
        videoEl.muted = !videoEl.muted;
        showHudTemporarily();
      } else if (e.key === 'f' || e.key === 'F') {
        fsBtn.click();
      }
    });

    ['play', 'playing', 'pause', 'ended'].forEach(ev => {
      videoEl.addEventListener(ev, () => {
        if (ev === 'playing') scheduleHudAutoHide();
        if (ev === 'ended') { hudVisible = true; clearHudTimer(); }
        syncCinemaUi();
      });
    });

    // Shared bridge invoked directly inside Scene 7 Vinyl needle-drop tap!
    TumiCinema = {
      preload() {
        try { videoEl.load(); } catch (_) {}
      },
      primeFromGesture() {
        // Synchronously unlock unmuted mobile playback inside the vinyl click gesture,
        // safely guarded by `priming` so slow mobile loads NEVER pause after Beat 3 starts!
        try {
          priming = true;
          videoEl.muted = false;
          videoEl.volume = 0;
          videoEl.currentTime = 0;
          const pr = videoEl.play();
          if (pr && pr.then) {
            pr.then(() => {
              if (!priming) return;
              priming = false;
              if (inIntro || currentScene === 'record') {
                videoEl.pause();
                videoEl.currentTime = 0;
              }
              videoEl.volume = 1;
            }).catch(() => {
              priming = false;
              videoEl.volume = 1;
            });
          } else {
            priming = false;
            videoEl.pause();
            videoEl.currentTime = 0;
            videoEl.volume = 1;
          }
        } catch (_) { priming = false; }
      }
    };

    scenes.night = {
      root, ui,
      enter(opts = {}) {
        FX.clear();
        clearIntro();
        clearHudTimer();
        setChrome('off');
        musicBtn.hidden = true;
        if (rainBtn) rainBtn.hidden = true;
        if (lemonBtn) lemonBtn.hidden = true;
        Room.cue('black', 400);
        Audio.useTrack('finale', false);
        Audio.setRain(false, 0.25);

        document.body.classList.add('hud-hidden');
        if (opts && opts.withIntro) {
          try { videoEl.pause(); videoEl.currentTime = 0; } catch (_) {}
          runTitleCardPremiere();
        } else {
          startVideoPlayback();
        }
      },
      exit() {
        priming = false;
        clearIntro();
        clearHudTimer();
        document.body.classList.remove('hud-hidden');
        try { videoEl.pause(); } catch (_) {}
      }
    };
  })();

  /* ------------------------------------------------------------------------
     10. BOOT & GLOBAL RESIZE
     ------------------------------------------------------------------------ */
  Audio.init(CFG.musicSrc, CFG.finaleMusicSrc);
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

  goScene(CFG.auth && CFG.auth.enabled ? 'login' : 'dark', { via: 'cut', force: true });
})();
