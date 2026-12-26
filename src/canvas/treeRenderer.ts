/**
 * Retina 2D Canvas inside the Glass Snow Globe:
 * 1) Inner white snow cushion + red-and-white tiered gift podium & mini gifts
 * 2) Lush 6-tier Christmas tree with snow-kissed tips, baubles, garlands & 68 fairy lights
 * 3) Dome-clipped swirling snow particles triggered when shaking the globe
 */

export type LightMode = 'warm-gold' | 'sparkle' | 'aurora';

interface FairyLight {
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
  paletteIndex: number;
}

interface GlassBauble {
  x: number;
  y: number;
  radius: number;
  color: string;
}

interface InnerFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  settled: boolean;
}

const PALETTES: Record<LightMode, string[]> = {
  'warm-gold': ['#ffe8a8', '#f6cf73', '#ffb36b', '#fff5d6'],
  sparkle: ['#ffffff', '#ffe8a8', '#ff9ebb', '#9ce8ff'],
  aurora: ['#7ef9c8', '#7cd6ff', '#ffe8a8', '#c6a4ff'],
};

const BAUBLE_COLORS = ['#c82b3a', '#e6b756', '#d84b5a', '#f3d488'];

export class TreeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private rafId: number | null = null;
  private mode: LightMode = 'warm-gold';
  private lights: FairyLight[] = [];
  private baubles: GlassBauble[] = [];
  private innerSnow: InnerFlake[] = [];
  private swirlEnergy = 0;
  private starBoost = 0;
  private reducedMotion = false;
  private lastTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) {
      throw new Error('Could not initialize 2D tree canvas');
    }
    this.ctx = context;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
    this.buildDecorations();
    this.buildInnerSnow();
    this.bindEvents();
    this.start();

    // Gentle initial snow swirl on load
    if (!this.reducedMotion) {
      this.shakeSnow(0.75);
    }
  }

  private bindEvents(): void {
    const ro = new ResizeObserver(() => {
      this.resize();
      this.buildDecorations();
      this.buildInnerSnow();
    });
    ro.observe(this.canvas);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stop();
      } else {
        this.lastTime = performance.now();
        this.start();
      }
    });

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
    });
  }

  public setMode(mode: LightMode): void {
    this.mode = mode;
    this.starBoost = Math.max(this.starBoost, 0.55);
  }

  public triggerStarPulse(): void {
    this.starBoost = 1;
  }

  /**
   * Swirls snow inside the glass sphere like shaking a real snow globe.
   */
  public shakeSnow(intensity = 1): void {
    if (this.reducedMotion) return;
    this.swirlEnergy = Math.min(1.5, Math.max(this.swirlEnergy, intensity));
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;

    for (let i = 0; i < this.innerSnow.length; i++) {
      const f = this.innerSnow[i];
      if (f.settled || Math.random() < 0.85) {
        f.settled = false;
        const dx = f.x - cx;
        const dy = f.y - cy;
        // Tangential vortex + upward lift
        const angle = Math.atan2(dy, dx) + Math.PI * 0.5;
        const burst = (55 + Math.random() * 140) * intensity;
        f.vx = Math.cos(angle) * burst + (Math.random() - 0.5) * 70;
        f.vy = -Math.abs(Math.sin(angle) * burst) - (40 + Math.random() * 90) * intensity;
      }
    }
  }

  public getStarViewportPosition(): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.1,
    };
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private buildDecorations(): void {
    const w = this.width;
    const h = this.height;
    const apexY = h * 0.11;
    const baseY = h * 0.745;
    const maxHalfW = w * 0.39;

    const totalLights = 62;
    this.lights = [];
    for (let i = 0; i < totalLights; i++) {
      const t = 0.06 + (i / totalLights) * 0.9;
      const y = apexY + t * (baseY - apexY);
      const halfSpan = t * maxHalfW * 0.85;
      const wave = Math.sin(i * 2.25) * halfSpan;
      this.lights.push({
        x: w * 0.5 + wave,
        y: y + Math.cos(i * 1.7) * 4,
        radius: 2.2 + (i % 3) * 0.8,
        phase: Math.random() * Math.PI * 2,
        speed: 1.8 + Math.random() * 2.6,
        paletteIndex: i % 4,
      });
    }

    const baubleRatios = [
      { t: 0.18, xOffset: 0.54 },
      { t: 0.29, xOffset: -0.6 },
      { t: 0.42, xOffset: 0.12 },
      { t: 0.53, xOffset: 0.7 },
      { t: 0.62, xOffset: -0.72 },
      { t: 0.75, xOffset: 0.58 },
      { t: 0.78, xOffset: -0.58 },
      { t: 0.88, xOffset: 0.75 },
      { t: 0.89, xOffset: -0.74 },
    ];

    this.baubles = baubleRatios.map((b, idx) => ({
      x: w * 0.5 + b.t * maxHalfW * b.xOffset,
      y: apexY + b.t * (baseY - apexY),
      radius: 4.8 + (idx % 3) * 1.4,
      color: BAUBLE_COLORS[idx % BAUBLE_COLORS.length],
    }));
  }

  private buildInnerSnow(): void {
    const w = this.width;
    const h = this.height;
    const count = 95;
    this.innerSnow = Array.from({ length: count }, () => ({
      x: w * (0.14 + Math.random() * 0.72),
      y: h * (0.1 + Math.random() * 0.75),
      vx: (Math.random() - 0.5) * 16,
      vy: 14 + Math.random() * 20,
      radius: 1.2 + Math.random() * 2.1,
      alpha: 0.55 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      settled: false,
    }));
  }

  private start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.render(now / 1000, dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private render(timeSec: number, dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    if (this.starBoost > 0) {
      this.starBoost = Math.max(0, this.starBoost - dt * 0.85);
    }
    if (this.swirlEnergy > 0) {
      this.swirlEnergy = Math.max(0, this.swirlEnergy - dt * 0.28);
    }

    const cx = w * 0.5;
    const apexY = h * 0.11;
    const baseY = h * 0.745;

    // 1. Inner White Snow Cushion + Red & White Podium + Mini Gifts (like reference photo)
    this.drawInnerGlobeBase(ctx, cx, w, h, baseY);

    // 2. 6 Lush Pine Tiers (taller & wider inside larger dome)
    const span = baseY - apexY;
    const tiers = [
      { topY: apexY + span * 0.62, botY: baseY, halfW: w * 0.395, c1: '#092820', c2: '#134738' },
      { topY: apexY + span * 0.48, botY: apexY + span * 0.76, halfW: w * 0.345, c1: '#0b2f26', c2: '#165240' },
      { topY: apexY + span * 0.34, botY: apexY + span * 0.61, halfW: w * 0.285, c1: '#0e372c', c2: '#1a5d48' },
      { topY: apexY + span * 0.21, botY: apexY + span * 0.46, halfW: w * 0.225, c1: '#114034', c2: '#1e6951' },
      { topY: apexY + span * 0.1, botY: apexY + span * 0.31, halfW: w * 0.165, c1: '#14493b', c2: '#227359' },
      { topY: apexY, botY: apexY + span * 0.18, halfW: w * 0.105, c1: '#185444', c2: '#278064' },
    ];

    tiers.forEach((tier) => {
      const grad = ctx.createLinearGradient(cx, tier.topY, cx, tier.botY);
      grad.addColorStop(0, tier.c2);
      grad.addColorStop(1, tier.c1);
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(cx, tier.topY);
      ctx.quadraticCurveTo(cx + tier.halfW * 0.55, (tier.topY + tier.botY) * 0.55, cx + tier.halfW, tier.botY);
      const steps = 4;
      for (let s = steps; s >= 1; s--) {
        const x1 = cx - tier.halfW + (s / steps) * tier.halfW * 2;
        const x0 = cx - tier.halfW + ((s - 1) / steps) * tier.halfW * 2;
        const midX = (x0 + x1) * 0.5;
        ctx.quadraticCurveTo(midX, tier.botY + 8, x0, tier.botY);
      }
      ctx.quadraticCurveTo(cx - tier.halfW * 0.55, (tier.topY + tier.botY) * 0.55, cx, tier.topY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(235, 245, 255, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // 3. Sweeping golden garland ribbons
    this.drawGarland(cx, apexY, baseY, w);

    // 4. Glossy glass baubles
    for (let i = 0; i < this.baubles.length; i++) {
      const b = this.baubles[i];
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(b.x - b.radius * 0.32, b.y - b.radius * 0.32, b.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Fairy lights
    const palette = PALETTES[this.mode];
    for (let i = 0; i < this.lights.length; i++) {
      const l = this.lights[i];
      const pulse = this.reducedMotion
        ? 0.85
        : this.mode === 'sparkle'
          ? 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * l.speed * 1.45 + l.phase), 2)
          : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * l.speed + l.phase));

      const intensity = Math.min(1, pulse + this.starBoost * 0.45);
      const color = palette[l.paletteIndex];

      const haloR = l.radius * (3.2 + intensity * 2.2);
      const halo = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, haloR);
      halo.addColorStop(0, this.hexToRgba(color, 0.7 * intensity));
      halo.addColorStop(0.45, this.hexToRgba(color, 0.2 * intensity));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(l.x, l.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.5 + 0.5 * intensity;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.radius * (0.9 + intensity * 0.25), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 6. Apex Glowing Star
    this.drawStar(cx, apexY - 4, timeSec);

    // 7. Swirling Snow inside the Globe Dome
    this.renderInnerSnow(ctx, w, h, timeSec, dt);
  }

  private drawInnerGlobeBase(
    ctx: CanvasRenderingContext2D,
    cx: number,
    w: number,
    h: number,
    treeBaseY: number,
  ): void {
    // Soft snow floor filling the bottom bowl of the glass dome
    const snowFloorTop = h * 0.77;
    const snowGrad = ctx.createLinearGradient(0, snowFloorTop, 0, h);
    snowGrad.addColorStop(0, '#ffffff');
    snowGrad.addColorStop(0.5, '#e8f1fb');
    snowGrad.addColorStop(1, '#c3d7ee');
    ctx.fillStyle = snowGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, snowFloorTop + 12);
    ctx.quadraticCurveTo(cx, snowFloorTop - 16, w, snowFloorTop + 12);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Red-and-white circular podium under the tree (inspired by reference globe!)
    const podY = h * 0.805;
    const podRx = w * 0.27;
    const podRy = h * 0.048;

    // Lower crimson ring
    ctx.fillStyle = '#a81d2b';
    ctx.beginPath();
    ctx.ellipse(cx, podY + 8, podRx, podRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // White cream platform tier
    const platGrad = ctx.createLinearGradient(cx - podRx, podY, cx + podRx, podY);
    platGrad.addColorStop(0, '#dde6f2');
    platGrad.addColorStop(0.5, '#ffffff');
    platGrad.addColorStop(1, '#d6e1ee');
    ctx.fillStyle = platGrad;
    ctx.beginPath();
    ctx.ellipse(cx, podY, podRx * 0.92, podRy * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Upper red ribbon band directly under tree
    ctx.fillStyle = '#c82b3a';
    ctx.beginPath();
    ctx.ellipse(cx, treeBaseY + 18, w * 0.145, h * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5ea';
    ctx.beginPath();
    ctx.ellipse(cx, treeBaseY + 13, w * 0.132, h * 0.026, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden trunk rising from the upper podium
    const trunkW = w * 0.055;
    const trunkGrad = ctx.createLinearGradient(cx - trunkW / 2, 0, cx + trunkW / 2, 0);
    trunkGrad.addColorStop(0, '#3a2216');
    trunkGrad.addColorStop(0.5, '#6a4028');
    trunkGrad.addColorStop(1, '#2b180f');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.roundRect(cx - trunkW / 2, treeBaseY - 4, trunkW, 20, 3);
    ctx.fill();

    // Rich cluster of wrapped Christmas gift boxes tucked under the tree
    const gifts = [
      // Back row peeking around trunk
      { dx: -0.215, dy: 0.755, gw: 22, gh: 19, box: '#195c46', ribbon: '#ffe8a8', bow: true },
      { dx: -0.075, dy: 0.752, gw: 20, gh: 18, box: '#f6cf73', ribbon: '#b82534', bow: true },
      { dx: 0.085, dy: 0.752, gw: 21, gh: 18, box: '#1e3f66', ribbon: '#ffe8a8', bow: true },
      { dx: 0.215, dy: 0.755, gw: 22, gh: 19, box: '#b31f2e', ribbon: '#ffe8a8', bow: true },
      // Front row along podium tier
      { dx: -0.15, dy: 0.786, gw: 24, gh: 20, box: '#c82b3a', ribbon: '#ffe8a8', bow: true },
      { dx: -0.035, dy: 0.794, gw: 19, gh: 16, box: '#ffffff', ribbon: '#c82b3a', bow: false },
      { dx: 0.045, dy: 0.796, gw: 18, gh: 15, box: '#d94854', ribbon: '#fff3d1', bow: false },
      { dx: 0.145, dy: 0.786, gw: 24, gh: 20, box: '#ffffff', ribbon: '#195c46', bow: true },
      { dx: 0.245, dy: 0.78, gw: 17, gh: 15, box: '#e6b756', ribbon: '#9f1d2c', bow: false },
    ];
    gifts.forEach((g) => {
      const gx = cx + w * g.dx - g.gw / 2;
      const gy = h * g.dy - g.gh / 2;

      // Subtle drop shadow on podium
      ctx.fillStyle = 'rgba(18, 28, 45, 0.22)';
      ctx.beginPath();
      ctx.roundRect(gx + 1, gy + 2, g.gw, g.gh, 3);
      ctx.fill();

      // Gift body
      ctx.fillStyle = g.box;
      ctx.beginPath();
      ctx.roundRect(gx, gy, g.gw, g.gh, 3);
      ctx.fill();

      // Crisp gift box lid edge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(gx - 0.5, gy, g.gw + 1, Math.max(3, g.gh * 0.22));

      // Vertical & horizontal satin ribbons
      ctx.fillStyle = g.ribbon;
      ctx.fillRect(gx + g.gw * 0.42, gy, g.gw * 0.16, g.gh);
      ctx.fillRect(gx, gy + g.gh * 0.42, g.gw, g.gh * 0.16);

      if (g.bow) {
        ctx.strokeStyle = g.ribbon;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(gx + g.gw * 0.36, gy - 2, 3.6, 2.2, -0.35, 0, Math.PI * 2);
        ctx.ellipse(gx + g.gw * 0.64, gy - 2, 3.6, 2.2, 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }

  private renderInnerSnow(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timeSec: number,
    dt: number,
  ): void {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const floorY = h * 0.84;

    for (let i = 0; i < this.innerSnow.length; i++) {
      const f = this.innerSnow[i];
      if (!this.reducedMotion) {
        if (f.settled) {
          // Wait until next shake or slowly recirculate a few gentle flakes
          if (Math.random() < 0.004) {
            f.settled = false;
            f.y = h * 0.06;
            f.x = w * (0.2 + Math.random() * 0.6);
            f.vx = (Math.random() - 0.5) * 14;
            f.vy = 16 + Math.random() * 14;
          }
        } else {
          // Vortex drag during swirl + gentle gravity settling
          if (this.swirlEnergy > 0.08) {
            const dx = f.x - cx;
            const dy = f.y - cy;
            const dist = Math.max(18, Math.hypot(dx, dy));
            f.vx += (-dy / dist) * 130 * this.swirlEnergy * dt;
            f.vy += (dx / dist) * 45 * this.swirlEnergy * dt;
          }

          // Buoyant water-globe gravity + drag
          f.vy += 26 * dt;
          f.vx *= 0.985;
          f.vy = Math.min(f.vy, 38 + this.swirlEnergy * 60);

          f.x += (f.vx + Math.sin(timeSec * 1.8 + f.phase) * 9) * dt;
          f.y += f.vy * dt;

          // Keep inside dome sphere gently
          const distFromCenter = Math.hypot(f.x - cx, f.y - cy);
          const maxR = w * 0.46;
          if (distFromCenter > maxR) {
            const nx = (f.x - cx) / distFromCenter;
            const ny = (f.y - cy) / distFromCenter;
            f.x = cx + nx * maxR;
            f.y = cy + ny * maxR;
            f.vx *= -0.4;
            if (ny < 0) f.vy = Math.abs(f.vy) * 0.3;
          }

          if (f.y >= floorY) {
            f.y = floorY - Math.random() * 6;
            f.settled = true;
          }
        }
      }

      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawGarland(cx: number, apexY: number, baseY: number, w: number): void {
    const ctx = this.ctx;
    const span = baseY - apexY;
    const ribbons = [
      { yStart: apexY + span * 0.16, yEnd: apexY + span * 0.24, hw: w * 0.13 },
      { yStart: apexY + span * 0.34, yEnd: apexY + span * 0.44, hw: w * 0.21 },
      { yStart: apexY + span * 0.54, yEnd: apexY + span * 0.66, hw: w * 0.28 },
      { yStart: apexY + span * 0.73, yEnd: apexY + span * 0.85, hw: w * 0.33 },
    ];

    ctx.save();
    ctx.strokeStyle = this.mode === 'aurora' ? 'rgba(170, 240, 225, 0.45)' : 'rgba(246, 207, 115, 0.48)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);

    ribbons.forEach((r) => {
      ctx.beginPath();
      ctx.moveTo(cx - r.hw * 0.88, r.yStart);
      ctx.quadraticCurveTo(cx, r.yEnd + 14, cx + r.hw * 0.92, r.yEnd - 4);
      ctx.stroke();
    });
    ctx.restore();
  }

  private drawStar(x: number, y: number, timeSec: number): void {
    const ctx = this.ctx;
    const breath = this.reducedMotion ? 0 : Math.sin(timeSec * 2.2) * 0.08;
    const boost = this.starBoost;

    const auraR = 36 + boost * 36;
    const aura = ctx.createRadialGradient(x, y, 2, x, y, auraR);
    aura.addColorStop(0, `rgba(255, 244, 195, ${0.85 + boost * 0.15})`);
    aura.addColorStop(0.35, `rgba(246, 207, 115, ${0.38 + boost * 0.3})`);
    aura.addColorStop(1, 'rgba(246, 207, 115, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, auraR, 0, Math.PI * 2);
    ctx.fill();

    const outerR = (15.5 + boost * 4.5) * (1 + breath);
    const innerR = outerR * 0.44;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const starGrad = ctx.createLinearGradient(0, -outerR, 0, outerR);
    starGrad.addColorStop(0, '#fffdf2');
    starGrad.addColorStop(0.55, '#ffe18a');
    starGrad.addColorStop(1, '#e5a93c');
    ctx.fillStyle = starGrad;
    ctx.fill();
    ctx.restore();
  }

  private hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }
}
