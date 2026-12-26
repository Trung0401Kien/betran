/**
 * Retina 2D Canvas Standalone Corner Christmas Tree:
 * Stands naturally at the front-right corner of the Manor House with
 * snow-frosted pine tiers, 68 glowing fairy lights, glossy baubles,
 * golden garlands, apex star, and 9 wrapped gifts at the base.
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
    this.bindEvents();
    this.start();
  }

  private bindEvents(): void {
    const ro = new ResizeObserver(() => {
      this.resize();
      this.buildDecorations();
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

  public getStarViewportPosition(): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.08,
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
    const apexY = h * 0.095;
    const baseY = h * 0.8;
    const maxHalfW = w * 0.43;

    const totalLights = 68;
    this.lights = [];
    for (let i = 0; i < totalLights; i++) {
      const t = 0.06 + (i / totalLights) * 0.9;
      const y = apexY + t * (baseY - apexY);
      const halfSpan = t * maxHalfW * 0.86;
      const wave = Math.sin(i * 2.25) * halfSpan;
      this.lights.push({
        x: w * 0.5 + wave,
        y: y + Math.cos(i * 1.7) * 4,
        radius: 2.3 + (i % 3) * 0.85,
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
      radius: 4.5 + (idx % 3) * 1.3,
      color: BAUBLE_COLORS[idx % BAUBLE_COLORS.length],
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

    const cx = w * 0.5;
    const apexY = h * 0.095;
    const baseY = h * 0.8;

    // 1. Snow shadow & trunk beneath standalone corner tree
    const shadowGrad = ctx.createRadialGradient(cx, h * 0.91, 8, cx, h * 0.91, w * 0.44);
    shadowGrad.addColorStop(0, 'rgba(30, 50, 78, 0.42)');
    shadowGrad.addColorStop(0.65, 'rgba(42, 68, 102, 0.16)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.91, w * 0.44, h * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    const trunkW = w * 0.08;
    const trunkGrad = ctx.createLinearGradient(cx - trunkW / 2, 0, cx + trunkW / 2, 0);
    trunkGrad.addColorStop(0, '#3a2216');
    trunkGrad.addColorStop(0.5, '#6a4028');
    trunkGrad.addColorStop(1, '#2b180f');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.roundRect(cx - trunkW / 2, baseY - 6, trunkW, h * 0.11, 4);
    ctx.fill();

    // 2. 6 Lush Pine Tiers
    const span = baseY - apexY;
    const tiers = [
      { topY: apexY + span * 0.62, botY: baseY, halfW: w * 0.44, c1: '#092820', c2: '#134738' },
      { topY: apexY + span * 0.48, botY: apexY + span * 0.76, halfW: w * 0.38, c1: '#0b2f26', c2: '#165240' },
      { topY: apexY + span * 0.34, botY: apexY + span * 0.61, halfW: w * 0.32, c1: '#0e372c', c2: '#1a5d48' },
      { topY: apexY + span * 0.21, botY: apexY + span * 0.46, halfW: w * 0.25, c1: '#114034', c2: '#1e6951' },
      { topY: apexY + span * 0.1, botY: apexY + span * 0.31, halfW: w * 0.18, c1: '#14493b', c2: '#227359' },
      { topY: apexY, botY: apexY + span * 0.18, halfW: w * 0.115, c1: '#185444', c2: '#278064' },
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
        ctx.quadraticCurveTo(midX, tier.botY + 9, x0, tier.botY);
      }
      ctx.quadraticCurveTo(cx - tier.halfW * 0.55, (tier.topY + tier.botY) * 0.55, cx, tier.topY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(235, 245, 255, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // 3. Sweeping golden garlands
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

      const haloR = l.radius * (3.4 + intensity * 2.2);
      const halo = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, haloR);
      halo.addColorStop(0, this.hexToRgba(color, 0.72 * intensity));
      halo.addColorStop(0.45, this.hexToRgba(color, 0.22 * intensity));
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

    // 6. 9 Wrapped Christmas Gift Boxes tucked at the base of the tree
    this.drawTreeGifts(ctx, cx, w, h);

    // 7. Apex Glowing Star
    this.drawStar(cx, apexY - 4, timeSec);
  }

  private drawTreeGifts(ctx: CanvasRenderingContext2D, cx: number, w: number, h: number): void {
    const gifts = [
      { dx: -0.26, dy: 0.85, gw: 22, gh: 19, box: '#195c46', ribbon: '#ffe8a8', bow: true },
      { dx: -0.1, dy: 0.845, gw: 20, gh: 18, box: '#f6cf73', ribbon: '#b82534', bow: true },
      { dx: 0.1, dy: 0.845, gw: 21, gh: 18, box: '#1e3f66', ribbon: '#ffe8a8', bow: true },
      { dx: 0.26, dy: 0.85, gw: 22, gh: 19, box: '#b31f2e', ribbon: '#ffe8a8', bow: true },
      { dx: -0.18, dy: 0.888, gw: 24, gh: 20, box: '#c82b3a', ribbon: '#ffe8a8', bow: true },
      { dx: -0.04, dy: 0.895, gw: 19, gh: 16, box: '#ffffff', ribbon: '#c82b3a', bow: false },
      { dx: 0.055, dy: 0.896, gw: 18, gh: 15, box: '#d94854', ribbon: '#fff3d1', bow: false },
      { dx: 0.175, dy: 0.888, gw: 24, gh: 20, box: '#ffffff', ribbon: '#195c46', bow: true },
      { dx: 0.305, dy: 0.885, gw: 17, gh: 15, box: '#e6b756', ribbon: '#9f1d2c', bow: false },
    ];

    gifts.forEach((g) => {
      const gx = cx + w * g.dx - g.gw / 2;
      const gy = h * g.dy - g.gh / 2;

      ctx.fillStyle = 'rgba(18, 28, 45, 0.28)';
      ctx.beginPath();
      ctx.roundRect(gx + 1, gy + 2, g.gw, g.gh, 3);
      ctx.fill();

      ctx.fillStyle = g.box;
      ctx.beginPath();
      ctx.roundRect(gx, gy, g.gw, g.gh, 3);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(gx - 0.5, gy, g.gw + 1, Math.max(3, g.gh * 0.22));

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

  private drawGarland(cx: number, apexY: number, baseY: number, w: number): void {
    const ctx = this.ctx;
    const span = baseY - apexY;
    const ribbons = [
      { yStart: apexY + span * 0.16, yEnd: apexY + span * 0.24, hw: w * 0.15 },
      { yStart: apexY + span * 0.34, yEnd: apexY + span * 0.44, hw: w * 0.24 },
      { yStart: apexY + span * 0.54, yEnd: apexY + span * 0.66, hw: w * 0.33 },
      { yStart: apexY + span * 0.73, yEnd: apexY + span * 0.85, hw: w * 0.39 },
    ];

    ctx.save();
    ctx.strokeStyle = this.mode === 'aurora' ? 'rgba(170, 240, 225, 0.48)' : 'rgba(246, 207, 115, 0.5)';
    ctx.lineWidth = 2.2;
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

    const auraR = 38 + boost * 36;
    const aura = ctx.createRadialGradient(x, y, 2, x, y, auraR);
    aura.addColorStop(0, `rgba(255, 244, 195, ${0.85 + boost * 0.15})`);
    aura.addColorStop(0.35, `rgba(246, 207, 115, ${0.38 + boost * 0.3})`);
    aura.addColorStop(1, 'rgba(246, 207, 115, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, auraR, 0, Math.PI * 2);
    ctx.fill();

    const outerR = (16 + boost * 4.5) * (1 + breath);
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
