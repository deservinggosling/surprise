/* ==========================================================================
   js/marquee.js — Real Canvas Incandescent Bulb Marquee Sign Engine
   Samples the actual glyph skeleton of any name into 100+ wired glass bulbs
   with warm tungsten halos, staggered letter ignition, & chase encore!
   ========================================================================== */

window.BulbMarquee = (() => {
  'use strict';

  function create(canvas, text) {
    const ctx = canvas.getContext('2d');
    let bulbs = [];
    let w = 0, h = 0, dpr = 1;
    let mode = 'hidden'; // 'hidden' | 'igniting' | 'lit' | 'chase' | 'ghost'
    let igniteT0 = 0;
    let chasePhase = 0;
    let rafId = null;

    function buildGeometry() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Sample uppercase bold letters onto an offscreen bitmap
      const clean = String(text || 'BESTIE').toUpperCase().trim().slice(0, 14);
      const off = document.createElement('canvas');
      off.width = Math.round(w);
      off.height = Math.round(h);
      const oc = off.getContext('2d');

      let fontSize = Math.min(h * 0.72, (w * 0.88) / Math.max(3.6, clean.length * 0.68));
      fontSize = Math.max(44, Math.min(138, fontSize));
      oc.font = `700 ${fontSize}px "Bungee Hairline", "Plus Jakarta Sans", sans-serif`;
      oc.lineWidth = Math.max(3.5, fontSize * 0.085);
      oc.strokeStyle = '#ffffff';
      oc.fillStyle = '#ffffff';
      oc.textAlign = 'center';
      oc.textBaseline = 'middle';
      oc.strokeText(clean, w / 2, h * 0.54);
      oc.fillText(clean, w / 2, h * 0.54);

      const img = oc.getImageData(0, 0, off.width, off.height).data;
      // Greedy minimum-distance bulb placement across sampled glyph strokes
      const spacing = Math.max(9.5, Math.min(15.5, fontSize * 0.145));
      const pts = [];
      for (let y = 4; y < off.height - 4; y += 3) {
        for (let x = 4; x < off.width - 4; x += 3) {
          const alpha = img[(y * off.width + x) * 4 + 3];
          if (alpha > 130) {
            let ok = true;
            for (let i = 0; i < pts.length; i++) {
              const dx = pts[i].x - x, dy = pts[i].y - y;
              if (dx * dx + dy * dy < spacing * spacing) { ok = false; break; }
            }
            if (ok) {
              pts.push({
                x,
                y,
                // Left-to-right ignition order with subtle organic jitter
                delay: (x / Math.max(1, off.width)) * 950 + (Math.random() - 0.5) * 90,
                phase: Math.random() * Math.PI * 2,
                r: Math.max(2.6, Math.min(4.2, spacing * 0.27))
              });
            }
          }
        }
      }
      bulbs = pts;
    }

    function drawFrame(ts) {
      ctx.clearRect(0, 0, w, h);
      if (mode === 'hidden' || bulbs.length === 0) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      chasePhase += 0.08;
      const elapsed = ts - igniteT0;

      // Subtle painted dark-rose marquee backing channel behind letters
      const clean = String(text || 'BESTIE').toUpperCase().trim().slice(0, 14);
      let fontSize = Math.min(h * 0.72, (w * 0.88) / Math.max(3.6, clean.length * 0.68));
      fontSize = Math.max(44, Math.min(138, fontSize));
      const signAlpha = mode === 'ghost' ? 0.25 : 0.92;
      ctx.save();
      ctx.font = `700 ${fontSize}px "Bungee Hairline", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(9, fontSize * 0.17);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(232, 87, 123, ${(0.28 * signAlpha).toFixed(2)})`;
      ctx.strokeText(clean, w / 2, h * 0.54);
      ctx.restore();

      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        let glow = 0;

        if (mode === 'igniting') {
          const dt = elapsed - b.delay;
          if (dt > 0) {
            glow = Math.min(1, dt / 190);
            // Realistic tungsten filament brief spark overshoot
            if (dt < 140) glow = Math.min(1.2, glow * 1.18);
          }
        } else if (mode === 'lit') {
          glow = 0.9 + 0.1 * Math.sin(chasePhase * 0.9 + b.phase);
        } else if (mode === 'chase') {
          const wave = Math.sin(chasePhase * 2.2 - b.x * 0.045);
          glow = 0.45 + 0.65 * (0.5 + 0.5 * wave);
        } else if (mode === 'ghost') {
          glow = 0.28 + 0.06 * Math.sin(chasePhase * 0.5 + b.phase);
        }

        // Socket ring (always faintly visible once marquee mounts)
        ctx.fillStyle = 'rgba(28, 22, 34, 0.85)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 1.1, 0, Math.PI * 2);
        ctx.fill();

        if (glow > 0.02) {
          // Warm tungsten volumetric halo
          const hr = b.r * (4.6 + glow * 1.6);
          const rad = ctx.createRadialGradient(b.x, b.y, 0.5, b.x, b.y, hr);
          rad.addColorStop(0, `rgba(255, 241, 214, ${(0.88 * Math.min(1, glow)).toFixed(3)})`);
          rad.addColorStop(0.32, `rgba(255, 178, 91, ${(0.42 * Math.min(1, glow)).toFixed(3)})`);
          rad.addColorStop(1, 'rgba(255, 178, 91, 0)');
          ctx.fillStyle = rad;
          ctx.beginPath();
          ctx.arc(b.x, b.y, hr, 0, Math.PI * 2);
          ctx.fill();

          // Hot glass filament core
          ctx.fillStyle = `rgba(255, 248, 232, ${Math.min(1, glow).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 0.88, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Unlit glass bead catching faint room light
          ctx.fillStyle = 'rgba(157, 161, 188, 0.22)';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (mode === 'igniting' && elapsed > 1250) {
        mode = 'lit';
      }

      rafId = requestAnimationFrame(drawFrame);
    }

    buildGeometry();
    rafId = requestAnimationFrame(drawFrame);

    return {
      resize: buildGeometry,
      hide() { mode = 'hidden'; },
      ignite() {
        if (!bulbs.length) buildGeometry();
        mode = 'igniting';
        igniteT0 = performance.now();
      },
      encore() {
        mode = 'chase';
        setTimeout(() => { if (mode === 'chase') mode = 'lit'; }, 2600);
      },
      ghost() { mode = 'ghost'; },
      destroy() { cancelAnimationFrame(rafId); }
    };
  }

  return { create };
})();
