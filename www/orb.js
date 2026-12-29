'use strict';

(function (global) {
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixRgb(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t)),
    ];
  }
  function rgba(rgb, alpha) {
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  }
  function clonePalette(p) {
    return {
      core: [...p.core],
      primary: [...p.primary],
      secondary: [...p.secondary],
      deep: [...p.deep],
      rim: [...p.rim],
      accent: [...p.accent],
      prism: [...(p.prism || p.accent)],
    };
  }

  const PALETTES = {
    dark: {
      adrian: {
        core: [244, 250, 255],
        primary: [82, 156, 252],
        secondary: [34, 92, 214],
        deep: [4, 9, 22],
        rim: [218, 238, 255],
        accent: [148, 206, 255],
        prism: [138, 204, 255],
      },
      atlas: {
        core: [228, 255, 252],
        primary: [45, 212, 191],
        secondary: [14, 158, 188],
        deep: [6, 28, 36],
        rim: [165, 248, 236],
        accent: [94, 234, 212],
        prism: [56, 189, 248],
      },
      hermes: {
        core: [255, 248, 226],
        primary: [245, 158, 11],
        secondary: [194, 98, 8],
        deep: [34, 16, 5],
        rim: [253, 230, 148],
        accent: [251, 191, 36],
        prism: [254, 215, 170],
      },
      athena: {
        core: [250, 244, 255],
        primary: [176, 98, 255],
        secondary: [108, 42, 218],
        deep: [14, 7, 30],
        rim: [236, 216, 255],
        accent: [200, 146, 255],
        prism: [152, 108, 255],
      },
    },
    light: {
      adrian: {
        core: [250, 254, 255],
        primary: [0, 154, 250],
        secondary: [0, 98, 218],
        deep: [2, 42, 108],
        rim: [226, 250, 255],
        accent: [48, 220, 255],
        prism: [125, 244, 255],
      },
      atlas: {
        core: [236, 255, 244],
        primary: [16, 185, 129],
        secondary: [5, 150, 105],
        deep: [3, 30, 18],
        rim: [167, 243, 208],
        accent: [52, 211, 153],
        prism: [134, 239, 172],
      },
      hermes: {
        core: [255, 253, 240],
        primary: [245, 158, 11],
        secondary: [217, 119, 6],
        deep: [120, 53, 9],
        rim: [255, 247, 209],
        accent: [251, 191, 36],
        prism: [254, 240, 138],
      },
      athena: {
        core: [252, 248, 255],
        primary: [152, 114, 244],
        secondary: [98, 72, 214],
        deep: [44, 28, 92],
        rim: [236, 234, 255],
        accent: [164, 198, 255],
        prism: [158, 232, 246],
      },
    },
  };

  function getPalette(world, mode) {
    const bucket = PALETTES[mode === 'light' ? 'light' : 'dark'] || PALETTES.dark;
    return bucket[world] || bucket.adrian;
  }

  const BUBBLE_SEEDS = [
    { angle: 0.45, dist: 0.56, size: 0.044, speed: 0.42, wobble: 0.12 },
    { angle: 1.48, dist: 0.40, size: 0.028, speed: 0.55, wobble: 0.15 },
    { angle: 2.38, dist: 0.67, size: 0.052, speed: 0.34, wobble: 0.10 },
    { angle: 3.30, dist: 0.48, size: 0.033, speed: 0.62, wobble: 0.14 },
    { angle: 4.18, dist: 0.63, size: 0.039, speed: 0.46, wobble: 0.11 },
    { angle: 5.05, dist: 0.34, size: 0.024, speed: 0.70, wobble: 0.16 },
    { angle: 5.82, dist: 0.72, size: 0.046, speed: 0.38, wobble: 0.09 },
  ];

  const MOTE_SEEDS = Array.from({ length: 8 }, (_, i) => ({
    angle: (i / 8) * Math.PI * 2 + 0.4,
    dist: 1.14 + (i % 3) * 0.15,
    size: 1.2 + (i % 2) * 0.7,
    speed: (i % 2 === 0 ? 1 : -1) * (0.12 + (i % 3) * 0.035),
    phase: i * 1.1,
  }));

  class LuminousOrb {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.world = options.world || 'adrian';
      this.mode = options.mode || 'light';

      this.currentPalette = clonePalette(getPalette(this.world, this.mode));
      this.targetPalette = clonePalette(this.currentPalette);
      this.aeroMix = this.mode === 'light' ? 1 : 0;

      this.activity = 'idle'; // 'idle' | 'typing' | 'thinking'
      this.pulseEnergy = 0;
      this.thinkMix = 0;
      this.pointerX = 0;
      this.pointerY = 0;
      this.smoothX = 0;
      this.smoothY = 0;

      this.ripples = [];
      this.lastAutoPulse = 0;
      this.phase = 1.2;
      this.rafId = null;
      this.lastTime = 0;
      this.width = 360;
      this.height = 360;
      this.dpr = 1;

      this.resize();
      if (global.ResizeObserver) {
        this.ro = new global.ResizeObserver(() => this.resize());
        this.ro.observe(canvas);
      }
      this.start();
    }

    resize() {
      if (!this.canvas) return;
      const cssW = Math.max(120, Math.round(this.canvas.clientWidth || 360));
      const cssH = Math.max(120, Math.round(this.canvas.clientHeight || 360));
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      if (this.canvas.width !== Math.round(cssW * dpr) || this.canvas.height !== Math.round(cssH * dpr)) {
        this.canvas.width = Math.round(cssW * dpr);
        this.canvas.height = Math.round(cssH * dpr);
      }
      this.width = cssW;
      this.height = cssH;
      this.dpr = dpr;
      this.renderFrame(this.phase);
    }

    setTheme(world, mode) {
      const changed = world !== this.world || mode !== this.mode;
      this.world = world || this.world;
      this.mode = mode || this.mode;
      this.targetPalette = clonePalette(getPalette(this.world, this.mode));
      if (changed) {
        for (const k of Object.keys(this.currentPalette)) {
          this.currentPalette[k] = mixRgb(this.currentPalette[k], this.targetPalette[k], 0.55);
        }
        this.pulseEnergy = Math.min(1, this.pulseEnergy + 0.45);
        this.spawnRipple(0.95);
      }
    }

    setActivity(act) {
      const prev = this.activity;
      this.activity = act || 'idle';
      if (act === 'thinking' && prev !== 'thinking') {
        this.pulseEnergy = 1.0;
        this.spawnRipple(1.2);
      } else if (prev === 'thinking' && act === 'idle') {
        this.triggerBurst();
      }
    }

    setPointer(nx, ny) {
      this.pointerX = Math.max(-1, Math.min(1, nx));
      this.pointerY = Math.max(-1, Math.min(1, ny));
    }

    spawnRipple(strength = 0.85) {
      this.ripples.push({ age: 0, maxAge: 2.5, strength: Math.min(1.3, strength) });
      if (this.ripples.length > 8) this.ripples.shift();
    }

    triggerBurst() {
      this.pulseEnergy = 1.15;
      this.spawnRipple(1.25);
    }

    start() {
      if (this.rafId) return;
      this.lastTime = 0;
      const loop = now => {
        if (!this.canvas.isConnected || this.canvas.offsetParent === null) {
          this.lastTime = now;
          this.rafId = global.requestAnimationFrame(loop);
          return;
        }
        const dt = this.lastTime ? Math.min(0.05, (now - this.lastTime) / 1000) : 0.016;
        this.lastTime = now;

        const isThinking = this.activity === 'thinking';
        this.thinkMix = lerp(this.thinkMix, isThinking ? 1 : 0, Math.min(1, dt * 3.8));
        const speed = isThinking ? 2.15 : (this.activity === 'typing' ? 0.72 : 0.38);
        this.phase += dt * speed;
        this.pulseEnergy = Math.max(0, this.pulseEnergy - dt * 0.85);
        this.smoothX = lerp(this.smoothX, this.pointerX, Math.min(1, dt * 5.2));
        this.smoothY = lerp(this.smoothY, this.pointerY, Math.min(1, dt * 5.2));
        this.aeroMix = lerp(this.aeroMix, this.mode === 'light' ? 1 : 0, Math.min(1, dt * 5.5));

        if (isThinking && now - this.lastAutoPulse > 900) {
          this.lastAutoPulse = now;
          this.spawnRipple(1.05);
          this.pulseEnergy = Math.max(this.pulseEnergy, 0.55);
        }

        for (let i = this.ripples.length - 1; i >= 0; i--) {
          this.ripples[i].age += dt * (isThinking ? 1.45 : 1.0);
          if (this.ripples[i].age >= this.ripples[i].maxAge) this.ripples.splice(i, 1);
        }

        const blend = Math.min(1, dt * 8.5);
        for (const key of Object.keys(this.currentPalette)) {
          this.currentPalette[key] = mixRgb(this.currentPalette[key], this.targetPalette[key], blend);
        }

        this.renderFrame(this.phase);
        this.rafId = global.requestAnimationFrame(loop);
      };
      this.rafId = global.requestAnimationFrame(loop);
    }

    renderFrame(t) {
      const ctx = this.ctx;
      if (!ctx) return;
      const liveW = this.canvas.clientWidth;
      const liveH = this.canvas.clientHeight;
      if (liveW >= 120 && liveH >= 120 && (Math.round(liveW) !== this.width || Math.round(liveH) !== this.height)) {
        this.resize();
        return;
      }

      const w = this.width;
      const h = this.height;
      const dpr = this.dpr;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const p = this.currentPalette;
      const aero = this.aeroMix;
      const think = this.thinkMix;

      const cx = w * 0.5;
      const radius = Math.min(w * 0.27, h * 0.31, 138);
      const baseCy = h * 0.44;
      const bob = Math.sin(t * 1.15) * radius * (0.016 + think * 0.02);
      const cy = baseCy + bob;

      const px = this.smoothX * radius * 0.12;
      const py = this.smoothY * radius * 0.10;
      const breathe = Math.sin(t * 1.2) * 0.016 + this.pulseEnergy * 0.042 + think * 0.028;
      const r = radius * (1 + breathe * 0.52);
      const contactY = baseCy + radius * 1.01;

      // 0. Environmental surface reflection, contact shadow, caustic & water ripples
      this.drawSurfaceInteraction(ctx, cx, contactY, r, w, h, t, p, aero, think, px);

      // 1. Soft atmospheric radial aura (strictly faded before canvas edges)
      const maxSafeHalo = Math.max(r * 1.05, Math.min(cx, w - cx, cy, h - cy) * 0.96);
      const haloRadius = Math.min(maxSafeHalo, r * (1.58 + think * 0.25));
      const halo = ctx.createRadialGradient(cx + px * 0.22, cy + py * 0.22, r * 0.42, cx, cy, haloRadius);
      halo.addColorStop(0, rgba(p.primary, 0.24 + aero * 0.08 + think * 0.16));
      halo.addColorStop(0.55, rgba(p.accent, 0.07 + think * 0.08));
      halo.addColorStop(1, rgba(p.deep, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Answering eclipse crescent corona when thinking
      if (think > 0.03) {
        this.drawAnsweringCorona(ctx, cx, cy, r, t, p, think);
      }

      // 3. Floating atmospheric bokeh motes
      this.drawBokehMotes(ctx, cx, cy, r, t, p, px, py, think);

      // 4. Rear half of single refined orbital light ring
      this.drawOrbitalRing(ctx, cx + px * 0.2, cy + py * 0.2, r, t, p, 'back', aero, think);

      // 5. SPHERE INTERIOR (3D Refractive Crystal & Gossamer Silk Currents)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      const baseGrad = ctx.createRadialGradient(cx + px * 0.45, cy + py * 0.45, r * 0.04, cx, cy, r * 1.24);
      baseGrad.addColorStop(0, rgba(p.primary, lerp(0.36, 0.56, aero)));
      baseGrad.addColorStop(0.48, rgba(p.deep, lerp(0.82, 0.42, aero)));
      baseGrad.addColorStop(0.85, rgba(p.deep, lerp(0.92, 0.68, aero)));
      baseGrad.addColorStop(1, rgba(p.secondary, lerp(0.48, 0.82, aero)));
      ctx.fillStyle = baseGrad;
      ctx.fillRect(cx - r * 1.35, cy - r * 1.35, r * 2.7, r * 2.7);

      // Volumetric nebula + gossamer silk currents + internal refraction arcs
      ctx.globalCompositeOperation = 'lighter';
      this.drawHeroGossamerInterior(ctx, cx, cy, r, t, p, px, py, aero, think);

      // Focused luminous heart
      const coreX = cx + Math.cos(t * 0.9) * r * (0.03 + think * 0.035) + px * 0.78;
      const coreY = cy + Math.sin(t * 1.1) * r * (0.025 + think * 0.035) + py * 0.78;
      const coreR = r * (0.33 + this.pulseEnergy * 0.08 + think * 0.1);
      const coreGrad = ctx.createRadialGradient(coreX, coreY, 0, coreX, coreY, coreR);
      coreGrad.addColorStop(0, rgba([255, 255, 255], lerp(0.76, 0.70, aero)));
      coreGrad.addColorStop(0.24, rgba(p.core, lerp(0.64, 0.56, aero)));
      coreGrad.addColorStop(0.54, rgba(p.accent, 0.34 + think * 0.14));
      coreGrad.addColorStop(0.84, rgba(p.primary, 0.1));
      coreGrad.addColorStop(1, rgba(p.secondary, 0));
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(coreX, coreY, coreR, 0, Math.PI * 2);
      ctx.fill();

      // Lower-left prismatic dispersion rim
      const dispGrad = ctx.createRadialGradient(cx - r * 0.52, cy + r * 0.54, r * 0.05, cx - r * 0.36, cy + r * 0.36, r * 0.94);
      dispGrad.addColorStop(0, rgba(p.prism, lerp(0.32, 0.38, aero)));
      dispGrad.addColorStop(0.42, rgba(p.prism, lerp(0.12, 0.16, aero)));
      dispGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = dispGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.32, 0, Math.PI * 2);
      ctx.fill();

      // Bottom contact bounce light glowing upward inside the glass sphere
      const contactBounce = ctx.createRadialGradient(cx, cy + r * 0.92, r * 0.02, cx, cy + r * 0.88, r * 0.58);
      contactBounce.addColorStop(0, rgba([255, 255, 255], 0.55 + aero * 0.2));
      contactBounce.addColorStop(0.38, rgba(p.accent, 0.34 + aero * 0.18));
      contactBounce.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = contactBounce;
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.88, r * 0.58, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'source-over';

      // Frutiger Aero delicate bubbles + glossy specular dome cap in Light Mode
      if (aero > 0.04) {
        this.drawAeroBubbles(ctx, cx, cy, r, t, p, px, py, aero);
        this.drawAeroGlossCap(ctx, cx, cy, r, px, py, aero);
      }

      // Signature Crescent-Moon Upper-Right Specular Rim Arc
      ctx.save();
      ctx.translate(cx - px * 0.25, cy - py * 0.25);
      ctx.rotate(-0.68 + think * Math.sin(t * 1.4) * 0.22);
      const moonGrad = ctx.createLinearGradient(0, -r * 0.98, 0, -r * 0.42);
      moonGrad.addColorStop(0, rgba([255, 255, 255], 0.96));
      moonGrad.addColorStop(0.38, rgba(p.core, 0.42));
      moonGrad.addColorStop(1, rgba(p.rim, 0));
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.965, -Math.PI * 0.86, -Math.PI * 0.14);
      ctx.quadraticCurveTo(0, -r * 0.72, -r * 0.87, -r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Deep 3D Inner Fresnel glass wall thickness bevel
      const bevel = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
      bevel.addColorStop(0, 'rgba(0,0,0,0)');
      bevel.addColorStop(0.82, rgba(p.deep, lerp(0.42, 0.16, aero)));
      bevel.addColorStop(0.95, rgba(p.rim, lerp(0.42, 0.62, aero)));
      bevel.addColorStop(1, rgba([255, 255, 255], lerp(0.82, 0.94, aero)));
      ctx.fillStyle = bevel;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // end sphere clip

      // 6. Precision outer crystal rim stroke
      const edgeGrad = ctx.createLinearGradient(cx - r, cy + r, cx + r, cy - r);
      edgeGrad.addColorStop(0, rgba(p.prism, lerp(0.68, 0.85, aero)));
      edgeGrad.addColorStop(0.38, rgba(p.primary, lerp(0.34, 0.58, aero)));
      edgeGrad.addColorStop(0.72, rgba(p.rim, lerp(0.56, 0.8, aero)));
      edgeGrad.addColorStop(1, rgba([255, 255, 255], 0.98));
      ctx.strokeStyle = edgeGrad;
      ctx.lineWidth = 1.75 + aero * 0.35;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // 7. Delicate optical specular highlight dot on upper-right rim
      const starAng = -0.68;
      const sx = cx + Math.cos(starAng) * r * 0.94;
      const sy = cy + Math.sin(starAng) * r * 0.94;
      const glR = r * (0.095 + think * 0.03);
      const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, glR);
      gl.addColorStop(0, rgba([255, 255, 255], 0.72));
      gl.addColorStop(0.45, rgba(p.rim, 0.24));
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(sx, sy, glR, 0, Math.PI * 2);
      ctx.fill();

      // 8. Front half of single refined orbital light ring
      this.drawOrbitalRing(ctx, cx + px * 0.2, cy + py * 0.2, r, t, p, 'front', aero, think);

      ctx.restore();
    }

    drawSurfaceInteraction(ctx, cx, contactY, r, w, h, t, p, aero, think, px) {
      const isWater = aero > 0.25 || this.world === 'atlas' || this.world === 'adrian';
      const maxRx = Math.min(w * 0.46, r * 2.45);
      ctx.save();

      // A. Vertically-feathered reflection plume
      if (contactY < h - 4) {
        const reflH = Math.min(h - contactY, r * 0.92);
        const colW = r * 0.86;
        const swayX = isWater ? Math.sin(t * 1.4) * r * 0.042 : 0;

        const plume = ctx.createLinearGradient(cx, contactY, cx, contactY + reflH);
        plume.addColorStop(0, rgba(p.accent, 0.24 + aero * 0.22 + think * 0.14));
        plume.addColorStop(0.28, rgba(p.primary, 0.13 + aero * 0.14));
        plume.addColorStop(0.7, rgba(p.secondary, 0.04));
        plume.addColorStop(1, rgba(p.deep, 0));
        ctx.fillStyle = plume;
        ctx.beginPath();
        ctx.ellipse(cx + swayX + px * 0.24, contactY + reflH * 0.42, colW, reflH * 0.54, 0, 0, Math.PI * 2);
        ctx.fill();

        const coreRefl = ctx.createRadialGradient(
          cx + swayX * 0.5 + px * 0.2, contactY + reflH * 0.1, 0,
          cx + swayX * 0.5, contactY + reflH * 0.14, colW * 0.62
        );
        coreRefl.addColorStop(0, rgba([255, 255, 255], 0.26 + aero * 0.18));
        coreRefl.addColorStop(0.45, rgba(p.rim, 0.14));
        coreRefl.addColorStop(1, rgba(p.primary, 0));
        ctx.fillStyle = coreRefl;
        ctx.beginPath();
        ctx.ellipse(cx + swayX * 0.5 + px * 0.2, contactY + reflH * 0.12, colW * 0.62, reflH * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // B. Deep Ambient Occlusion Contact Shadow
      const aoRx = r * (1.06 + aero * 0.16);
      const aoRy = aoRx * 0.17;
      const aoGrad = ctx.createRadialGradient(cx, contactY + 2, r * 0.04, cx, contactY + 2, aoRx);
      aoGrad.addColorStop(0, rgba([2, 10, 24], 0.56 + aero * 0.12));
      aoGrad.addColorStop(0.55, rgba(p.deep, 0.30));
      aoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aoGrad;
      ctx.beginPath();
      ctx.ellipse(cx, contactY + 2, aoRx, aoRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // C. Refracted Lens Caustic Hot-Spot at contact meniscus
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const causRx = r * (0.76 + aero * 0.2 + think * 0.16);
      const causRy = causRx * 0.2;
      const causGrad = ctx.createRadialGradient(cx + px * 0.2, contactY, 0, cx, contactY, causRx);
      causGrad.addColorStop(0, rgba([255, 255, 255], 0.72 + think * 0.2));
      causGrad.addColorStop(0.35, rgba(p.accent, 0.54 + aero * 0.2));
      causGrad.addColorStop(0.75, rgba(p.primary, 0.20));
      causGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = causGrad;
      ctx.beginPath();
      ctx.ellipse(cx, contactY, causRx, causRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // D. Concentric Water Ripples
      if (aero > 0.12 || this.world === 'atlas' || think > 0.15) {
        const count = aero > 0.15 ? 5 : 3;
        const baseVis = aero * 0.6 + think * 0.28 + (this.world === 'atlas' ? 0.25 : 0);
        for (let i = 0; i < count; i++) {
          const prog = ((t * 0.22 + i / count) % 1);
          const rx = lerp(r * 0.42, maxRx, Math.pow(prog, 0.86));
          const ry = rx * lerp(0.14, 0.22, prog);
          const yOff = contactY + prog * r * 0.28;
          if (yOff - ry > h) continue;
          const fade = Math.sin(prog * Math.PI) * (1 - prog * 0.55) * baseVis;
          if (fade <= 0.01) continue;

          ctx.strokeStyle = rgba(p.deep, fade * 0.34);
          ctx.lineWidth = 1.9 - prog * 0.9;
          ctx.beginPath();
          ctx.ellipse(cx, yOff + 1.5, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = rgba(i % 2 === 0 ? [255, 255, 255] : p.rim, fade * 0.54);
          ctx.lineWidth = 1.45 - prog * 0.7;
          ctx.beginPath();
          ctx.ellipse(cx, yOff, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // E. Interactive tap/send impulse rings
      for (const imp of this.ripples) {
        const prog = imp.age / imp.maxAge;
        const rx = lerp(r * 0.45, maxRx * 1.04, Math.pow(prog, 0.78));
        const ry = rx * lerp(0.15, 0.22, prog);
        const yOff = contactY + prog * r * 0.28;
        const alpha = (1 - prog) * (1 - prog) * (aero > 0.12 ? 0.58 : 0.38) * imp.strength;
        if (alpha <= 0.01) continue;
        ctx.strokeStyle = rgba(p.accent, alpha);
        ctx.lineWidth = 2.0 * (1 - prog * 0.5);
        ctx.beginPath();
        ctx.ellipse(cx, yOff, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawAnsweringCorona(ctx, cx, cy, r, t, p, think) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(cx, cy);
      for (let k = 0; k < 2; k++) {
        ctx.save();
        ctx.rotate(t * (k === 0 ? 1.85 : -1.35) + k * Math.PI);
        const coronaR = r * (1.06 + k * 0.05);
        const grad = ctx.createLinearGradient(-coronaR, 0, coronaR, 0);
        grad.addColorStop(0, rgba(p.primary, 0));
        grad.addColorStop(0.5, rgba(p.accent, 0.45 * think));
        grad.addColorStop(0.85, rgba([255, 255, 255], 0.85 * think));
        grad.addColorStop(1, rgba(p.core, 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.6 * think;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, coronaR, -0.35 * Math.PI, 0.45 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      const pulseProg = (t * 0.55) % 1;
      const pulseR = r * (1.02 + pulseProg * 0.55);
      ctx.strokeStyle = rgba(p.core, (1 - pulseProg) * 0.5 * think);
      ctx.lineWidth = 2.0 * (1 - pulseProg * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawBokehMotes(ctx, cx, cy, r, t, p, px, py, think = 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const m of MOTE_SEEDS) {
        const ang = m.angle + t * m.speed * (1 + think * 1.8);
        const pull = 1 - think * 0.18 * (0.5 + 0.5 * Math.sin(t * 2 + m.phase));
        const rad = (r * m.dist + Math.sin(t * 0.7 + m.phase) * r * 0.06) * pull;
        const mx = cx + Math.cos(ang) * rad * 1.24 + px * 0.4;
        const my = cy + Math.sin(ang) * rad * 0.72 + py * 0.4;
        const alpha = (0.18 + 0.24 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.phase))) * (1 + think * 0.65);
        const mg = ctx.createRadialGradient(mx, my, 0, mx, my, m.size * 2.6);
        mg.addColorStop(0, rgba([255, 255, 255], Math.min(1, alpha * 1.3)));
        mg.addColorStop(0.45, rgba(p.accent, Math.min(1, alpha * 0.65)));
        mg.addColorStop(1, rgba(p.primary, 0));
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, m.size * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawHeroGossamerInterior(ctx, cx, cy, r, t, p, px, py, aero = 0, think = 0) {
      const ox = cx + px * 0.72;
      const oy = cy + py * 0.72;

      // 1. Layered asymmetric volumetric nebula clouds
      const cloudConfigs = [
        { speed: 0.21, phase: 0.4, dist: 0.24, rad: 0.68, col: p.primary, alpha: 0.30 },
        { speed: -0.17, phase: 2.3, dist: 0.30, rad: 0.56, col: p.accent, alpha: 0.24 },
        { speed: 0.29, phase: 4.1, dist: 0.18, rad: 0.48, col: p.core, alpha: 0.18 },
        { speed: -0.24, phase: 5.2, dist: 0.34, rad: 0.52, col: p.secondary, alpha: 0.22 },
      ];
      for (const c of cloudConfigs) {
        const ang = t * c.speed + c.phase;
        const nx = ox + Math.cos(ang) * r * c.dist;
        const ny = oy + Math.sin(ang * 1.15) * r * c.dist * 0.85;
        const cloudR = r * c.rad;
        const cloud = ctx.createRadialGradient(nx, ny, r * 0.02, nx, ny, cloudR);
        cloud.addColorStop(0, rgba(c.col, c.alpha + aero * 0.08 + think * 0.12));
        cloud.addColorStop(0.55, rgba(p.primary, c.alpha * 0.35));
        cloud.addColorStop(1, rgba(p.deep, 0));
        ctx.fillStyle = cloud;
        ctx.beginPath();
        ctx.arc(nx, ny, cloudR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Asymmetric organic gossamer silk currents
      const currents = [
        { base: 0.2, rate: 0.24, reach: 0.92, lift: 0.64, thick: 0.38, alpha: 0.34 },
        { base: 1.55, rate: -0.19, reach: 0.78, lift: 0.48, thick: 0.26, alpha: 0.28 },
        { base: 2.7, rate: 0.31, reach: 0.88, lift: 0.58, thick: 0.32, alpha: 0.25 },
        { base: 4.05, rate: -0.22, reach: 0.84, lift: 0.52, thick: 0.28, alpha: 0.30 },
        { base: 5.15, rate: 0.18, reach: 0.72, lift: 0.44, thick: 0.22, alpha: 0.22 },
      ];
      currents.forEach((cur, i) => {
        const dir = think > 0.1 && i % 2 === 1 ? -1.15 : 1;
        const angle = t * cur.rate * dir + cur.base;
        const breathe = Math.sin(t * (0.7 + i * 0.13) + i * 1.6) * (0.08 + think * 0.05);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(angle);

        const veilGrad = ctx.createLinearGradient(0, -r * 0.15, r * cur.reach, r * cur.thick);
        veilGrad.addColorStop(0, rgba(p.core, cur.alpha + 0.1 + aero * 0.1 + think * 0.14));
        veilGrad.addColorStop(0.42, rgba(i % 2 === 0 ? p.primary : p.accent, cur.alpha * 0.72));
        veilGrad.addColorStop(0.84, rgba(p.secondary, 0.05));
        veilGrad.addColorStop(1, rgba(p.deep, 0));

        ctx.fillStyle = veilGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(
          r * (0.22 + breathe), -r * (cur.lift - breathe),
          r * (cur.reach * 0.96), -r * (cur.thick * 0.55),
          r * cur.reach, r * cur.thick
        );
        ctx.bezierCurveTo(
          r * (cur.reach * 0.65), -r * 0.02,
          r * (0.28 - breathe * 0.4), -r * (cur.lift * 0.45),
          0, 0
        );
        ctx.closePath();
        ctx.fill();

        const edgeGrad = ctx.createLinearGradient(0, 0, r * cur.reach, r * cur.thick);
        edgeGrad.addColorStop(0, rgba([255, 255, 255], 0.58));
        edgeGrad.addColorStop(0.45, rgba(p.rim, 0.34 + aero * 0.14 + think * 0.18));
        edgeGrad.addColorStop(1, rgba(p.primary, 0));
        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = 0.95 + (i % 2) * 0.35;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(
          r * (0.22 + breathe), -r * (cur.lift - breathe),
          r * (cur.reach * 0.96), -r * (cur.thick * 0.55),
          r * cur.reach, r * cur.thick
        );
        ctx.stroke();
        ctx.restore();
      });

      // 3. Soft internal curved refraction arcs for glass depth
      for (let j = 0; j < 2; j++) {
        ctx.save();
        ctx.translate(cx + px * 0.38, cy + py * 0.38);
        ctx.rotate(-t * (0.16 + j * 0.06) + j * 1.45);
        const rx = r * (0.6 + j * 0.16);
        const ry = r * (0.24 + j * 0.08);
        const arcGrad = ctx.createLinearGradient(-rx, 0, rx, 0);
        arcGrad.addColorStop(0, rgba(p.primary, 0));
        arcGrad.addColorStop(0.5, rgba(p.rim, 0.24 + aero * 0.1));
        arcGrad.addColorStop(0.8, rgba([255, 255, 255], 0.18));
        arcGrad.addColorStop(1, rgba(p.primary, 0));
        ctx.strokeStyle = arcGrad;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0.28, 0.2, Math.PI * 1.45);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawAeroGlossCap(ctx, cx, cy, r, px, py, aero) {
      ctx.save();
      ctx.translate(cx - px * 0.22, cy - py * 0.22);
      const capGrad = ctx.createLinearGradient(0, -r * 0.96, 0, -r * 0.06);
      capGrad.addColorStop(0, `rgba(255, 255, 255, ${0.5 * aero})`);
      capGrad.addColorStop(0.55, `rgba(255, 255, 255, ${0.15 * aero})`);
      capGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.48, r * 0.72, r * 0.42, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawAeroBubbles(ctx, cx, cy, r, t, p, px, py, aero) {
      for (let i = 0; i < BUBBLE_SEEDS.length; i++) {
        const b = BUBBLE_SEEDS[i];
        const ang = b.angle + t * b.speed * 0.55;
        const dist = r * b.dist * (0.88 + Math.sin(t * 0.9 + i) * b.wobble);
        const bx = cx + Math.cos(ang) * dist + px * 0.45;
        const by = cy + Math.sin(ang * 1.1) * dist * 0.86 + py * 0.45;
        const br = Math.max(1.8, r * b.size * 1.08);
        const bGrad = ctx.createRadialGradient(bx - br * 0.32, by - br * 0.32, br * 0.08, bx, by, br);
        bGrad.addColorStop(0, `rgba(255, 255, 255, ${0.86 * aero})`);
        bGrad.addColorStop(0.45, rgba(p.rim, 0.18 * aero));
        bGrad.addColorStop(0.85, rgba(p.accent, 0.38 * aero));
        bGrad.addColorStop(1, `rgba(255, 255, 255, ${0.72 * aero})`);
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawOrbitalRing(ctx, cx, cy, r, t, p, half, aero = 0, think = 0) {
      ctx.save();
      ctx.translate(cx, cy);
      const tilt = 0.24 + Math.sin(t * (0.38 + think * 0.6)) * (0.03 + think * 0.09) + this.smoothY * 0.07;
      ctx.rotate(tilt);

      const rx = r * 1.44;
      const ry = r * 0.35;
      const startAngle = half === 'back' ? Math.PI : 0;
      const endAngle = half === 'back' ? Math.PI * 2 : Math.PI;
      const opacityScale = 1 + think * 0.35;

      const ringGrad = ctx.createLinearGradient(-rx, 0, rx, 0);
      ringGrad.addColorStop(0, rgba(p.rim, (half === 'front' ? 0.18 : 0.06) * opacityScale));
      ringGrad.addColorStop(0.28, rgba(p.accent, ((half === 'front' ? 0.58 : 0.2) + aero * 0.16) * opacityScale));
      ringGrad.addColorStop(0.68, rgba([255, 255, 255], ((half === 'front' ? 0.78 : 0.16) + aero * 0.16) * opacityScale));
      ringGrad.addColorStop(1, rgba(p.primary, (half === 'front' ? 0.16 : 0.05) * opacityScale));

      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = (half === 'front' ? 1.3 : 0.85) + aero * 0.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, startAngle, endAngle);
      ctx.stroke();
      ctx.restore();
    }
  }

  global.LuminousOrb = LuminousOrb;
})(window);
