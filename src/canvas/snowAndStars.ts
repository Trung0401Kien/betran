/**
 * Atmospheric 60fps Vector Canvas Sky & Snowy Meadow:
 * 1) Twilight sunset-amber horizon transitioning into starry midnight sky & Aurora Borealis
 * 2) Random & click-triggered Shooting Stars + Enlarged Santa & 4-Reindeer Sleigh
 * 3) Rolling snow-dusted alpine mountains & snowy meadow floor matching the Manor House ground plane
 * 4) Flanking manor props: pine trees, oversized gift boxes, vintage sleigh, striped baubles,
 *    campfires, fluffy puppy, snowmen, snow lanterns, frozen pond & the 4 Outdoor Couples
 * 5) Dynamic night lighting mask when Aurora Stargazing mode is active
 * 6) Snow squall trigger ("Gọi bão tuyết"), winter fireflies, stardust & full-screen fireworks
 */

export interface CoupleAnchor {
  id: 'childhood' | 'youth' | 'middle' | 'elder';
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftPhase: number;
  driftAmp: number;
  layer: 0 | 1 | 2;
  alpha: number;
}

interface BgStar {
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
  warm: boolean;
}

interface Firefly {
  xRatio: number;
  yRatio: number;
  phase: number;
  speed: number;
  ampX: number;
  ampY: number;
  size: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ConfettiSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  twinklePhase: number;
}

interface ExtraTreeSpec {
  xRatio: number;
  yOffset: number;
  height: number;
  hasLights: boolean;
}

const CONFETTI_COLORS = ['#ffe8a8', '#f6cf73', '#fff7e0', '#ff9ebb', '#7ef9c8', '#7cd6ff', '#f7b267'];
const DUST_COLORS = ['#ffe8a8', '#f6cf73', '#d9f2ff', '#ffffff'];

export class SkyEffectsCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lightMaskCanvas: HTMLCanvasElement;
  private lightMaskCtx: CanvasRenderingContext2D;

  private width = 0;
  private height = 0;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTime = 0;
  private reducedMotion = false;

  private snowflakes: Snowflake[] = [];
  private bgStars: BgStar[] = [];
  private fireflies: Firefly[] = [];
  private shootingStars: ShootingStar[] = [];
  private nextShootingStarIn = 2.2;
  private stardust: DustParticle[] = [];
  private sparks: ConfettiSpark[] = [];
  private extraTrees: ExtraTreeSpec[] = [];
  private coupleAnchors: CoupleAnchor[] = [];
  private onLayoutUpdate?: (anchors: CoupleAnchor[]) => void;

  private auroraNightTarget = 0;
  private auroraNight = 0;
  private squallBoost = 0;
  private santaProgress = 0.14;
  private lastSantaTrail = 0;

  private windTarget = 0;
  private windCurrent = 0;
  private parallaxTargetX = 0;
  private parallaxTargetY = 0;
  private parallaxX = 0;
  private parallaxY = 0;
  private onParallaxUpdate?: (dx: number, dy: number) => void;
  private lastTrailTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onLayoutUpdate?: (anchors: CoupleAnchor[]) => void,
    onParallaxUpdate?: (dx: number, dy: number) => void,
  ) {
    this.canvas = canvas;
    this.onLayoutUpdate = onLayoutUpdate;
    this.onParallaxUpdate = onParallaxUpdate;
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) {
      throw new Error('Could not initialize 2D sky canvas');
    }
    this.ctx = context;

    this.lightMaskCanvas = document.createElement('canvas');
    const maskCtx = this.lightMaskCanvas.getContext('2d');
    if (!maskCtx) {
      throw new Error('Could not initialize lighting mask canvas');
    }
    this.lightMaskCtx = maskCtx;

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
    this.initScene();
    this.bindEvents();
    this.start();
  }

  public getCoupleAnchors(): CoupleAnchor[] {
    return this.coupleAnchors;
  }

  public toggleAuroraNight(): boolean {
    this.auroraNightTarget = this.auroraNightTarget > 0.5 ? 0 : 1;
    return this.auroraNightTarget > 0.5;
  }

  public triggerSnowSquall(): void {
    if (this.reducedMotion) return;
    this.squallBoost = 1;
  }

  public spawnShootingStar(targetX?: number, targetY?: number): void {
    if (this.reducedMotion) return;
    const fromLeft = targetX !== undefined ? targetX < this.width * 0.6 : Math.random() > 0.45;
    const dirX = fromLeft ? 1 : -1;
    const startX =
      targetX !== undefined
        ? targetX - dirX * (90 + Math.random() * 50)
        : this.width * (fromLeft ? 0.08 + Math.random() * 0.4 : 0.52 + Math.random() * 0.4);
    const startY =
      targetY !== undefined
        ? Math.max(20, targetY - (45 + Math.random() * 25))
        : this.height * (0.06 + Math.random() * 0.24);

    const speed = 420 + Math.random() * 200;
    const angle = fromLeft ? 0.34 + Math.random() * 0.16 : Math.PI - (0.34 + Math.random() * 0.16);

    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: 78 + Math.random() * 48,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.28,
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);

    window.addEventListener(
      'pointermove',
      (e: PointerEvent) => {
        if (this.reducedMotion) return;
        const normX = (e.clientX / Math.max(1, this.width)) * 2 - 1;
        const normY = (e.clientY / Math.max(1, this.height)) * 2 - 1;
        this.windTarget = normX * 42;
        this.parallaxTargetX = normX;
        this.parallaxTargetY = normY;

        const now = performance.now();
        if (now - this.lastTrailTime > 22) {
          this.lastTrailTime = now;
          this.spawnStardust(e.clientX, e.clientY, e.pointerType === 'touch' ? 2 : 1);
        }
      },
      { passive: true },
    );

    document.addEventListener(
      'pointerleave',
      () => {
        this.parallaxTargetX = 0;
        this.parallaxTargetY = 0;
      },
      { passive: true },
    );

    window.addEventListener(
      'pointerdown',
      (e: PointerEvent) => {
        if (this.reducedMotion) return;
        this.spawnStardust(e.clientX, e.clientY, 5);
      },
      { passive: true },
    );

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
    });
  }

  private handleResize = (): void => {
    this.resize();
    this.initScene();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.stop();
    } else {
      this.lastTime = performance.now();
      this.start();
    }
  };

  private resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.lightMaskCanvas.width = Math.max(1, this.width);
    this.lightMaskCanvas.height = Math.max(1, this.height);
  }

  private initScene(): void {
    const area = this.width * this.height;
    const snowCount = Math.min(165, Math.max(70, Math.floor(area / 9500)));
    const starCount = Math.min(95, Math.max(40, Math.floor(area / 15500)));

    this.snowflakes = Array.from({ length: snowCount }, (_, idx) => {
      const layer = (idx % 3) as 0 | 1 | 2;
      const radius =
        layer === 0
          ? 1 + Math.random() * 1.1
          : layer === 1
            ? 1.8 + Math.random() * 1.5
            : 2.9 + Math.random() * 1.9;
      const speedY =
        layer === 0
          ? 18 + Math.random() * 14
          : layer === 1
            ? 32 + Math.random() * 20
            : 52 + Math.random() * 24;
      const alpha =
        layer === 0
          ? 0.3 + Math.random() * 0.22
          : layer === 1
            ? 0.48 + Math.random() * 0.25
            : 0.68 + Math.random() * 0.25;
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius,
        speedY,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 10 + layer * 8,
        layer,
        alpha,
      };
    });

    this.bgStars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * (this.height * 0.56),
      radius: 0.75 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.8,
      warm: Math.random() > 0.35,
    }));

    this.fireflies = Array.from({ length: 24 }, (_, idx) => ({
      xRatio: idx < 12 ? 0.03 + Math.random() * 0.26 : 0.71 + Math.random() * 0.26,
      yRatio: 0.75 + Math.random() * 0.17,
      phase: Math.random() * Math.PI * 2,
      speed: 0.9 + Math.random() * 1.4,
      ampX: 8 + Math.random() * 12,
      ampY: 5 + Math.random() * 8,
      size: 1.5 + Math.random() * 1.5,
    }));

    this.extraTrees = [
      { xRatio: 0.035, yOffset: -8, height: 86, hasLights: true },
      { xRatio: 0.1, yOffset: -16, height: 62, hasLights: false },
      { xRatio: 0.24, yOffset: -10, height: 106, hasLights: true },
      { xRatio: 0.745, yOffset: -8, height: 106, hasLights: true },
      { xRatio: 0.88, yOffset: -14, height: 74, hasLights: false },
      { xRatio: 0.96, yOffset: -8, height: 92, hasLights: true },
    ];

    this.computeCoupleAnchors();
  }

  private computeCoupleAnchors(): void {
    const w = this.width;
    const h = this.height;
    const isNarrow = w < 640;

    if (isNarrow) {
      this.coupleAnchors = [
        { id: 'childhood', x: w * 0.09, y: h * 0.74, width: 44, height: 44 },
        { id: 'youth', x: w * 0.13, y: h * 0.84, width: 48, height: 50 },
        { id: 'middle', x: w * 0.84, y: h * 0.84, width: 48, height: 50 },
        { id: 'elder', x: w * 0.91, y: h * 0.74, width: 50, height: 46 },
      ];
    } else {
      // Positioned cleanly outdoors on the snow wings left & right of the Manor House
      // Right wing couples frame the winding glacier river cleanly without stepping in it
      this.coupleAnchors = [
        { id: 'childhood', x: w * 0.085, y: h * 0.86, width: 58, height: 58 },
        { id: 'youth', x: w * 0.215, y: h * 0.865, width: 64, height: 68 },
        { id: 'middle', x: w * 0.778, y: h * 0.865, width: 66, height: 68 },
        { id: 'elder', x: w * 0.922, y: h * 0.868, width: 72, height: 62 },
      ];
    }

    this.onLayoutUpdate?.(this.coupleAnchors);
  }

  public spawnStardust(x: number, y: number, count = 2): void {
    if (this.stardust.length > 120) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 10 + Math.random() * 28;
      this.stardust.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 12,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.35,
        size: 1.4 + Math.random() * 2.2,
        color: DUST_COLORS[Math.floor(Math.random() * DUST_COLORS.length)],
      });
    }
  }

  public spawnBurst(x: number, y: number, count = 64, power = 1): void {
    if (this.reducedMotion) return;
    const cap = Math.min(count, 110);
    for (let i = 0; i < cap; i++) {
      const angle = (Math.PI * 2 * i) / cap + (Math.random() - 0.5) * 0.42;
      const speed = (120 + Math.random() * 290) * power;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45 * power,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.9,
        size: 2.5 + Math.random() * 3.8,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public spawnGrandFireworks(originX: number, originY: number): void {
    if (this.reducedMotion) return;

    this.spawnBurst(originX, originY, 70, 1.05);
    this.spawnShootingStar(this.width * 0.25, this.height * 0.16);

    const salvos = [
      { delay: 80, xr: 0.14, yr: 0.22, count: 78, power: 1.18 },
      { delay: 160, xr: 0.86, yr: 0.22, count: 78, power: 1.18 },
      { delay: 250, xr: 0.5, yr: 0.14, count: 86, power: 1.25 },
      { delay: 340, xr: 0.1, yr: 0.52, count: 70, power: 1.05 },
      { delay: 430, xr: 0.9, yr: 0.5, count: 70, power: 1.05 },
      { delay: 540, xr: 0.28, yr: 0.34, count: 76, power: 1.12 },
      { delay: 650, xr: 0.72, yr: 0.32, count: 76, power: 1.12 },
      { delay: 780, xr: 0.18, yr: 0.72, count: 68, power: 1.0 },
      { delay: 890, xr: 0.82, yr: 0.7, count: 68, power: 1.0 },
      { delay: 1020, xr: 0.38, yr: 0.18, count: 82, power: 1.22 },
      { delay: 1140, xr: 0.62, yr: 0.18, count: 82, power: 1.22 },
      { delay: 1280, xr: 0.5, yr: 0.26, count: 92, power: 1.3 },
    ];

    salvos.forEach((s) => {
      window.setTimeout(() => {
        if (document.hidden) return;
        const bx = this.width * (s.xr + (Math.random() - 0.5) * 0.05);
        const by = this.height * (s.yr + (Math.random() - 0.5) * 0.05);
        this.spawnBurst(bx, by, s.count, s.power);
        if (s.delay === 430 || s.delay === 890) {
          this.spawnShootingStar(this.width * (0.2 + Math.random() * 0.6), this.height * 0.16);
        }
      }, s.delay);
    });
  }

  private start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.render(now / 1000, dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private render(timeSec: number, dt: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.reducedMotion) {
      this.auroraNight = this.auroraNightTarget;
      this.parallaxX = 0;
      this.parallaxY = 0;
      this.squallBoost = 0;
    } else {
      this.auroraNight += (this.auroraNightTarget - this.auroraNight) * Math.min(1, dt * 4.5);
      const pLerp = Math.min(1, dt * 5.2);
      this.parallaxX += (this.parallaxTargetX - this.parallaxX) * pLerp;
      this.parallaxY += (this.parallaxTargetY - this.parallaxY) * pLerp;
      if (this.squallBoost > 0) {
        this.squallBoost = Math.max(0, this.squallBoost - dt * 0.38);
      }
    }

    const fgPx = -this.parallaxX * 14;
    const fgPy = -this.parallaxY * 4;
    this.onParallaxUpdate?.(fgPx, fgPy);

    // 1. Twilight Sunset-Amber Horizon Glow
    this.drawTwilightHorizon(ctx);

    // 2. Far Sky Layer: Aurora Borealis, Moon, Stars, Shooting Stars & Santa
    ctx.save();
    ctx.translate(-this.parallaxX * 5, -this.parallaxY * 2.5);
    this.drawAurora(ctx, timeSec);
    this.drawMoon(ctx);
    for (let i = 0; i < this.bgStars.length; i++) {
      const s = this.bgStars[i];
      const baseTwinkle = this.reducedMotion
        ? 0.55
        : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * s.speed + s.phase));
      const twinkle = Math.min(1, baseTwinkle + this.auroraNight * 0.32);
      ctx.fillStyle = s.warm ? `rgba(255, 232, 168, ${twinkle})` : `rgba(216, 238, 255, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (1 + this.auroraNight * 0.18), 0, Math.PI * 2);
      ctx.fill();
    }
    this.renderShootingStars(ctx, dt);
    this.drawSantaSleigh(ctx, timeSec, dt);
    ctx.restore();

    // 3. Mid-Far Depth Layer: Layered Snow Mountains
    ctx.save();
    ctx.translate(-this.parallaxX * 10, -this.parallaxY * 3.5);
    this.drawMountains(ctx);
    ctx.restore();

    // 4. Foreground Landscape Layer: Raised Snow Valley (house sits right ON it!), Glacier, Props & 4 Outdoor Couples
    ctx.save();
    ctx.translate(fgPx, fgPy);
    this.drawSnowValleyAndProps(ctx, timeSec);
    this.drawCampfireAt(ctx, timeSec, this.width * 0.255, this.height * 0.875, 1.0, false);
    this.drawCampfireAt(ctx, timeSec, this.width * 0.735, this.height * 0.872, 0.92, true);
    this.drawSnowLanterns(ctx, timeSec);
    this.drawWinterDog(ctx, timeSec);
    this.drawSnowmen(ctx);
    this.drawFourCouples(ctx, timeSec);
    if (this.auroraNight > 0.01) {
      this.drawNightLightingOverlay(ctx, timeSec);
    }
    this.renderSnowFireflies(ctx, timeSec);
    ctx.restore();

    // 5. 3-layer Parallax Snow (boosted by "Gọi bão tuyết")
    this.windCurrent += (this.windTarget - this.windCurrent) * Math.min(1, dt * 3.5);
    const windFactor = this.reducedMotion ? 0 : this.windCurrent + this.squallBoost * 155;
    const speedMult = 1 + this.squallBoost * 2.4;

    for (let i = 0; i < this.snowflakes.length; i++) {
      const f = this.snowflakes[i];
      if (!this.reducedMotion) {
        const layerSpeed = f.layer === 0 ? 0.45 : f.layer === 1 ? 0.85 : 1.3;
        f.y += f.speedY * speedMult * dt;
        f.x += (Math.sin(timeSec * 0.9 + f.driftPhase) * f.driftAmp + windFactor * layerSpeed) * dt;

        if (f.y > this.height + 10) {
          f.y = -10;
          f.x = Math.random() * this.width;
        }
        if (f.x > this.width + 12) f.x = -10;
        if (f.x < -12) f.x = this.width + 10;
      }

      ctx.fillStyle = `rgba(247, 250, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Stardust trail & full-screen fireworks
    for (let i = this.stardust.length - 1; i >= 0; i--) {
      const p = this.stardust[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.stardust.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;

      const t = 1 - p.life / p.maxLife;
      ctx.globalAlpha = t * 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + t * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.vy += 210 * dt;
      sp.vx *= 0.985;
      sp.vy *= 0.985;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      const progress = sp.life / sp.maxLife;
      const flicker = 0.65 + 0.35 * Math.sin(timeSec * 18 + sp.twinklePhase);
      const alpha = Math.max(0, (1 - progress) * flicker);

      ctx.globalAlpha = alpha * 0.32;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * (1 - progress * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  private drawTwilightHorizon(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;
    const sunFade = 1 - this.auroraNight * 0.85;

    const horizonGlow = ctx.createLinearGradient(0, h * 0.34, 0, h * 0.78);
    horizonGlow.addColorStop(0, 'rgba(18, 34, 58, 0)');
    horizonGlow.addColorStop(0.55, `rgba(116, 86, 82, ${0.32 * sunFade})`);
    horizonGlow.addColorStop(0.84, `rgba(222, 146, 84, ${0.46 * sunFade})`);
    horizonGlow.addColorStop(1, `rgba(242, 178, 108, ${0.22 * sunFade})`);
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, h * 0.34, w, h * 0.45);

    if (this.auroraNight > 0.01) {
      ctx.fillStyle = `rgba(2, 6, 16, ${0.44 * this.auroraNight})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawAurora(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const w = this.width;
    const h = this.height;
    const t = this.reducedMotion ? 0 : timeSec * 0.32;
    const boost = 1 + this.auroraNight * 1.2;

    const ribbons = [
      {
        baseY: h * 0.38,
        amp: h * 0.04,
        bandH: h * (0.21 + this.auroraNight * 0.06),
        phase: 0.4,
        aBottom: Math.min(0.46, 0.18 * boost),
        aMid: Math.min(0.3, 0.11 * boost),
        c1: [66, 232, 176],
        c2: [92, 204, 255],
      },
      {
        baseY: h * 0.3,
        amp: h * 0.046,
        bandH: h * (0.19 + this.auroraNight * 0.06),
        phase: 2.1,
        aBottom: Math.min(0.4, 0.15 * boost),
        aMid: Math.min(0.26, 0.09 * boost),
        c1: [84, 214, 245],
        c2: [176, 128, 255],
      },
      {
        baseY: h * 0.23,
        amp: h * 0.034,
        bandH: h * 0.16,
        phase: 4.2,
        aBottom: 0.24 * this.auroraNight,
        aMid: 0.14 * this.auroraNight,
        c1: [168, 126, 255],
        c2: [72, 235, 188],
      },
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    ribbons.forEach((r) => {
      if (r.aBottom <= 0.005) return;
      const steps = 20;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= steps; i++) {
        const ratio = i / steps;
        const x = ratio * w;
        const wave =
          Math.sin(ratio * 4.2 + t + r.phase) * r.amp +
          Math.cos(ratio * 7.5 - t * 0.7 + r.phase) * (r.amp * 0.4);
        pts.push({ x, y: r.baseY + wave });
      }

      const grad = ctx.createLinearGradient(0, r.baseY - r.bandH, 0, r.baseY + r.amp);
      grad.addColorStop(0, `rgba(${r.c2[0]}, ${r.c2[1]}, ${r.c2[2]}, 0)`);
      grad.addColorStop(0.45, `rgba(${r.c2[0]}, ${r.c2[1]}, ${r.c2[2]}, ${r.aMid})`);
      grad.addColorStop(0.86, `rgba(${r.c1[0]}, ${r.c1[1]}, ${r.c1[2]}, ${r.aBottom})`);
      grad.addColorStop(1, `rgba(${r.c1[0]}, ${r.c1[1]}, ${r.c1[2]}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, pts[0].y + 18);
      for (let i = 0; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      for (let i = pts.length - 1; i >= 0; i--) {
        const topShift = r.bandH * (0.78 + 0.22 * Math.sin(i * 0.5 + t));
        ctx.lineTo(pts[i].x, pts[i].y - topShift);
      }
      ctx.closePath();
      ctx.fill();
    });

    ctx.restore();
  }

  private renderShootingStars(ctx: CanvasRenderingContext2D, dt: number): void {
    if (!this.reducedMotion) {
      this.nextShootingStarIn -= dt;
      if (this.nextShootingStarIn <= 0) {
        this.spawnShootingStar();
        this.nextShootingStarIn =
          this.auroraNightTarget > 0.5 ? 2.2 + Math.random() * 2.2 : 3.2 + Math.random() * 2.8;
      }
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.shootingStars.splice(i, 1);
        continue;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const progress = s.life / s.maxLife;
      const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);

      const speed = Math.hypot(s.vx, s.vy);
      const nx = s.vx / speed;
      const ny = s.vy / speed;
      const tailX = s.x - nx * s.length;
      const tailY = s.y - ny * s.length;

      const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
      grad.addColorStop(0, 'rgba(255, 232, 168, 0)');
      grad.addColorStop(0.65, `rgba(255, 232, 168, ${0.42 * alpha})`);
      grad.addColorStop(1, `rgba(255, 253, 244, ${0.95 * alpha})`);

      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 253, 240, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawMoon(ctx: CanvasRenderingContext2D): void {
    const mx = this.width > 640 ? this.width * 0.86 : this.width * 0.87;
    const my = this.height * 0.13;
    const moonR = this.width > 640 ? 28 : 20;
    const haloScale = 4.5 + this.auroraNight * 3.8;

    const halo = ctx.createRadialGradient(mx, my, moonR * 0.4, mx, my, moonR * haloScale);
    halo.addColorStop(0, `rgba(255, 246, 218, ${0.28 + this.auroraNight * 0.28})`);
    halo.addColorStop(0.45, `rgba(195, 224, 255, ${0.09 + this.auroraNight * 0.14})`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, moonR * haloScale, 0, Math.PI * 2);
    ctx.fill();

    const disc = ctx.createRadialGradient(mx - moonR * 0.25, my - moonR * 0.25, 2, mx, my, moonR);
    disc.addColorStop(0, '#ffffff');
    disc.addColorStop(0.75, '#f7ebd0');
    disc.addColorStop(1, '#e2d4af');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(mx, my, moonR, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSantaSleigh(ctx: CanvasRenderingContext2D, timeSec: number, dt: number): void {
    if (!this.reducedMotion) {
      this.santaProgress += dt * 0.04;
      if (this.santaProgress > 1.24) {
        this.santaProgress = -0.24;
      }
    }

    const sx = this.santaProgress * this.width;
    const arc = Math.sin(Math.max(0, Math.min(1, this.santaProgress)) * Math.PI);
    const sy = this.height * 0.21 - arc * (this.height * 0.075) + Math.sin(timeSec * 3.1) * 4;
    const scale = this.width < 520 ? 1.12 : 1.68;

    if (!this.reducedMotion && sx > -60 && sx < this.width + 60) {
      const now = performance.now();
      if (now - this.lastSantaTrail > 55) {
        this.lastSantaTrail = now;
        this.spawnStardust(sx - 34 * scale, sy + 7 * scale, 2);
      }
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);

    const sleighAura = ctx.createRadialGradient(20, -2, 6, 20, -2, 85);
    sleighAura.addColorStop(0, 'rgba(246, 207, 115, 0.14)');
    sleighAura.addColorStop(1, 'rgba(246, 207, 115, 0)');
    ctx.fillStyle = sleighAura;
    ctx.beginPath();
    ctx.arc(20, -2, 85, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 148, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-38, 11);
    ctx.quadraticCurveTo(-18, 16, 4, 11);
    ctx.quadraticCurveTo(12, 10, 14, 3);
    ctx.stroke();

    ctx.fillStyle = '#8e1b29';
    ctx.strokeStyle = 'rgba(246, 207, 115, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-35, 9);
    ctx.lineTo(-31, -5);
    ctx.quadraticCurveTo(-17, 2, -2, 0);
    ctx.lineTo(5, -6);
    ctx.quadraticCurveTo(12, 4, 3, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6f2e1f';
    ctx.beginPath();
    ctx.arc(-20, -6, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6cf73';
    ctx.fillRect(-25, -13, 5, 5);

    ctx.fillStyle = '#c82b3a';
    ctx.beginPath();
    ctx.arc(-10, -7, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9d6';
    ctx.beginPath();
    ctx.arc(-9, -13.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8.2, -11.5, 3, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#c82b3a';
    ctx.beginPath();
    ctx.moveTo(-12.5, -14.5);
    ctx.lineTo(-5.5, -14.5);
    ctx.lineTo(-14, -21);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-14.5, -21, 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 148, 0.58)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(82, -2);
    ctx.stroke();

    const offsets = [22, 42, 62, 82];
    offsets.forEach((rx, idx) => {
      const bob = Math.sin(timeSec * 6.2 + idx * 1.1) * 2.4;
      ctx.save();
      ctx.translate(rx, bob);

      ctx.fillStyle = '#4f3322';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.6, 3.6, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, -1);
      ctx.lineTo(8.5, -7.5);
      ctx.lineTo(12, -6.5);
      ctx.lineTo(7.5, 1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#3f281a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.lineTo(-9, 8.5);
      ctx.moveTo(4, 2);
      ctx.lineTo(9, 7.5);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(246, 207, 115, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(7.5, -7.5);
      ctx.lineTo(5.5, -13);
      ctx.moveTo(6.5, -10.5);
      ctx.lineTo(9, -12.8);
      ctx.stroke();

      if (idx === offsets.length - 1) {
        const noseGlow = ctx.createRadialGradient(12.2, -6.6, 0.5, 12.2, -6.6, 8.5);
        noseGlow.addColorStop(0, '#ff4d5a');
        noseGlow.addColorStop(1, 'rgba(255, 77, 90, 0)');
        ctx.fillStyle = noseGlow;
        ctx.beginPath();
        ctx.arc(12.2, -6.6, 8.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ff6b78';
        ctx.beginPath();
        ctx.arc(12.2, -6.6, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });

    ctx.restore();
  }

  private drawMountains(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;
    const baseLine = h * 0.77;

    // 1. Distant alpine ridge (deeper twilight silhouette, taller outer flanks ~43-48%)
    const distantRidge = [
      { x: -0.06, y: 0.6 },
      { x: 0.06, y: 0.45 },
      { x: 0.16, y: 0.54 },
      { x: 0.29, y: 0.47 },
      { x: 0.42, y: 0.58 },
      { x: 0.56, y: 0.57 },
      { x: 0.7, y: 0.46 },
      { x: 0.83, y: 0.52 },
      { x: 0.95, y: 0.43 },
      { x: 1.06, y: 0.59 },
    ];

    ctx.fillStyle = '#12243b';
    ctx.beginPath();
    ctx.moveTo(-40, baseLine);
    distantRidge.forEach((p) => ctx.lineTo(p.x * w, p.y * h));
    ctx.lineTo(w + 40, baseLine);
    ctx.closePath();
    ctx.fill();

    // Faint moonlight mist on distant peaks
    [1, 3, 6, 8].forEach((idx) => {
      const prev = distantRidge[idx - 1];
      const peak = distantRidge[idx];
      const next = distantRidge[idx + 1];
      const px = peak.x * w;
      const py = peak.y * h;
      const rightX = px + (next.x * w - px) * 0.34;
      const rightY = py + (next.y * h - py) * 0.34;
      const leftX = px + (prev.x * w - px) * 0.3;
      const leftY = py + (prev.y * h - py) * 0.3;

      ctx.fillStyle = 'rgba(182, 206, 238, 0.24)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(rightX, rightY);
      ctx.lineTo(px + 2, py + (rightY - py) * 0.75);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(92, 126, 174, 0.16)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(leftX, leftY);
      ctx.lineTo(px + 2, py + (rightY - py) * 0.75);
      ctx.closePath();
      ctx.fill();
    });

    // 2. Main snow-capped alpine range (~40–45% high on wings, open saddle behind manor)
    const mainPeaks = [
      { x: -0.05, y: 0.65 },
      { x: 0.1, y: 0.41 },
      { x: 0.22, y: 0.52 },
      { x: 0.34, y: 0.49 },
      { x: 0.49, y: 0.62 },
      { x: 0.64, y: 0.54 },
      { x: 0.76, y: 0.45 },
      { x: 0.82, y: 0.54 },
      { x: 0.91, y: 0.4 },
      { x: 1.05, y: 0.63 },
    ];

    ctx.fillStyle = '#192e4a';
    ctx.beginPath();
    ctx.moveTo(-40, baseLine);
    mainPeaks.forEach((p) => ctx.lineTo(p.x * w, p.y * h));
    ctx.lineTo(w + 40, baseLine);
    ctx.closePath();
    ctx.fill();

    // Sculpted snow facets (lit vs shaded slopes)
    [1, 3, 6, 8].forEach((idx) => {
      const prev = mainPeaks[idx - 1];
      const peak = mainPeaks[idx];
      const next = mainPeaks[idx + 1];
      const px = peak.x * w;
      const py = peak.y * h;
      const leftX = px + (prev.x * w - px) * 0.42;
      const leftY = py + (prev.y * h - py) * 0.42;
      const rightX = px + (next.x * w - px) * 0.44;
      const rightY = py + (next.y * h - py) * 0.44;

      ctx.fillStyle = 'rgba(232, 242, 255, 0.7)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(rightX, rightY);
      ctx.lineTo(px + 6, py + (rightY - py) * 0.68);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(118, 158, 210, 0.34)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(leftX, leftY);
      ctx.lineTo(px + 6, py + (rightY - py) * 0.68);
      ctx.closePath();
      ctx.fill();
    });

    // 3. Soft foothill shelf behind village cottages
    ctx.fillStyle = '#152941';
    ctx.beginPath();
    ctx.moveTo(-40, baseLine);
    ctx.lineTo(-40, h * 0.66);
    ctx.quadraticCurveTo(w * 0.22, h * 0.7, w * 0.39, h * 0.735);
    ctx.lineTo(w * 0.62, h * 0.735);
    ctx.quadraticCurveTo(w * 0.76, h * 0.7, w + 40, h * 0.66);
    ctx.lineTo(w + 40, baseLine);
    ctx.closePath();
    ctx.fill();
  }

  private getVillageCottages(): Array<{ x: number; y: number; scale: number; warmShift: number }> {
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.73;

    const specs = [
      { xRatio: 0.055, yOffset: -2, scale: 0.92, warmShift: 0.1, wideOnly: false },
      { xRatio: 0.145, yOffset: -6, scale: 0.78, warmShift: 0.6, wideOnly: false },
      { xRatio: 0.215, yOffset: -1, scale: 0.84, warmShift: 1.2, wideOnly: true },
      { xRatio: 0.742, yOffset: -2, scale: 0.82, warmShift: 1.9, wideOnly: true },
      { xRatio: 0.872, yOffset: -6, scale: 0.9, warmShift: 2.5, wideOnly: false },
      { xRatio: 0.948, yOffset: -1, scale: 0.78, warmShift: 3.1, wideOnly: false },
    ];

    return specs
      .filter((c) => {
        if (w < 540 && (c.xRatio > 0.08 && c.xRatio < 0.92)) return false;
        if (w < 1120 && c.wideOnly) return false;
        return true;
      })
      .map((c) => ({
        x: w * c.xRatio,
        y: horizonY + 11 + c.yOffset,
        scale: (w < 640 ? 0.72 : 1) * c.scale,
        warmShift: c.warmShift,
      }));
  }

  private drawVillageCottages(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const cottages = this.getVillageCottages();
    const glowFactor = 0.65 + this.auroraNight * 0.65;

    cottages.forEach((c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);

      // Gentle rising chimney smoke puffs
      if (!this.reducedMotion) {
        for (let i = 0; i < 3; i++) {
          const p = (timeSec * 0.28 + i * 0.33 + c.warmShift * 0.2) % 1;
          const sx = 8 + Math.sin(timeSec * 1.4 + i + c.warmShift) * (3 + p * 5) + p * 8;
          const sy = -31 - p * 22;
          ctx.fillStyle = `rgba(222, 234, 250, ${(1 - p) * 0.32})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 + p * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Chimney
      ctx.fillStyle = '#3c2a26';
      ctx.fillRect(6, -30, 5, 11);
      ctx.fillStyle = '#eef5ff';
      ctx.fillRect(5, -31, 7, 2.4);

      // Soft warm ground halo under cottage windows
      const pool = ctx.createRadialGradient(0, -6, 2, 0, -6, 36);
      pool.addColorStop(0, `rgba(255, 198, 92, ${0.22 * glowFactor})`);
      pool.addColorStop(1, 'rgba(255, 198, 92, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(0, -6, 36, 0, Math.PI * 2);
      ctx.fill();

      // Timber cabin body
      ctx.fillStyle = '#332421';
      ctx.fillRect(-16, -18, 32, 18);

      // Subtle side timber beam highlight
      ctx.fillStyle = '#47332e';
      ctx.fillRect(-16, -18, 32, 3);

      // Gable triangle
      ctx.fillStyle = '#2d201d';
      ctx.beginPath();
      ctx.moveTo(-17, -18);
      ctx.lineTo(0, -31);
      ctx.lineTo(17, -18);
      ctx.closePath();
      ctx.fill();

      // Pitched snow-blanketed roof
      ctx.strokeStyle = '#6b2329';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-19.5, -17);
      ctx.lineTo(0, -32.5);
      ctx.lineTo(19.5, -17);
      ctx.stroke();

      ctx.strokeStyle = '#f2f7ff';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-20, -18.5);
      ctx.lineTo(0, -34);
      ctx.lineTo(20, -18.5);
      ctx.stroke();

      // Warm glowing windows & tiny door
      const winAlpha = Math.min(1, 0.78 + this.auroraNight * 0.22);
      ctx.fillStyle = `rgba(255, 212, 114, ${winAlpha})`;
      ctx.fillRect(-12, -13, 6.5, 6.5);
      ctx.fillRect(5.5, -13, 6.5, 6.5);
      ctx.beginPath();
      ctx.roundRect(-3, -10.5, 6, 10.5, [3, 3, 0, 0]);
      ctx.fillStyle = '#5c3422';
      ctx.fill();
      ctx.fillStyle = `rgba(255, 220, 128, ${winAlpha})`;
      ctx.fillRect(-1.4, -8.5, 2.8, 3);

      // Window mullions
      ctx.strokeStyle = '#332421';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-8.75, -13);
      ctx.lineTo(-8.75, -6.5);
      ctx.moveTo(-12, -9.75);
      ctx.lineTo(-5.5, -9.75);
      ctx.moveTo(8.75, -13);
      ctx.lineTo(8.75, -6.5);
      ctx.moveTo(5.5, -9.75);
      ctx.lineTo(12, -9.75);
      ctx.stroke();

      // Tiny front snow drift at foundation
      ctx.fillStyle = 'rgba(226, 238, 252, 0.75)';
      ctx.beginPath();
      ctx.ellipse(0, 0.5, 19, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  private drawSnowValleyAndProps(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const w = this.width;
    const h = this.height;
    // Raised snow meadow plane so the Manor House & Corner Tree rest firmly ON the snow
    const horizonY = h * 0.73;

    // 1. Cozy foothill cottages & pine trees nestled along the mountain base
    this.drawVillageCottages(ctx, timeSec);

    const treeScale = w < 560 ? 0.62 : 1;
    this.extraTrees.forEach((t, idx) => {
      if (w < 540 && t.xRatio > 0.14 && t.xRatio < 0.86) return;
      const tx = w * t.xRatio;
      const ty = horizonY + 28 + t.yOffset;
      const th = t.height * treeScale;
      const tw = th * 0.56;

      ctx.fillStyle = '#3b2416';
      ctx.fillRect(tx - 3 * treeScale, ty - 4, 6 * treeScale, 9 * treeScale);

      for (let tier = 0; tier < 3; tier++) {
        const tierTop = ty - th + tier * (th * 0.24);
        const tierBot = ty - th * 0.48 + tier * (th * 0.24);
        const halfW = tw * (0.34 + tier * 0.18);

        ctx.fillStyle = tier === 0 ? '#1b4f3f' : tier === 1 ? '#144033' : '#0d3026';
        ctx.beginPath();
        ctx.moveTo(tx, tierTop);
        ctx.lineTo(tx + halfW, tierBot);
        ctx.lineTo(tx - halfW, tierBot);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(235, 245, 255, 0.48)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tx - halfW, tierBot);
        ctx.lineTo(tx + halfW, tierBot);
        ctx.stroke();
      }

      if (t.hasLights) {
        const treeLightDim = 1 - this.auroraNight * 0.45;
        for (let l = 0; l < 5; l++) {
          const lx = tx + Math.sin(l * 2.1 + idx) * (tw * 0.24);
          const ly = ty - th * (0.22 + l * 0.15);
          const blink = this.reducedMotion ? 0.8 : 0.45 + 0.55 * Math.sin(timeSec * 2.8 + l + idx);
          ctx.fillStyle = `rgba(255, 224, 138, ${blink * treeLightDim})`;
          ctx.beginPath();
          ctx.arc(lx, ly, 2.3 * treeScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // 2. Rolling Snow Valley Ground
    const backSnowGrad = ctx.createLinearGradient(0, horizonY - 12, 0, h);
    backSnowGrad.addColorStop(0, '#c8d6e8');
    backSnowGrad.addColorStop(0.5, '#b6c7de');
    backSnowGrad.addColorStop(1, '#9eb3cf');
    ctx.fillStyle = backSnowGrad;
    ctx.beginPath();
    ctx.moveTo(-36, h + 24);
    ctx.lineTo(-36, horizonY + 8);
    ctx.quadraticCurveTo(w * 0.24, horizonY - 8, w * 0.5, horizonY + 4);
    ctx.quadraticCurveTo(w * 0.78, horizonY + 16, w + 36, horizonY - 4);
    ctx.lineTo(w + 36, h + 24);
    ctx.closePath();
    ctx.fill();

    const frontY = h * 0.81;
    const frontSnowGrad = ctx.createLinearGradient(0, frontY - 12, 0, h);
    frontSnowGrad.addColorStop(0, '#edf3fc');
    frontSnowGrad.addColorStop(0.45, '#d6e3f4');
    frontSnowGrad.addColorStop(1, '#bdcfe5');
    ctx.fillStyle = frontSnowGrad;
    ctx.beginPath();
    ctx.moveTo(-36, h + 24);
    ctx.lineTo(-36, frontY + 10);
    ctx.quadraticCurveTo(w * 0.3, frontY - 12, w * 0.55, frontY + 4);
    ctx.quadraticCurveTo(w * 0.82, frontY + 16, w + 36, frontY - 6);
    ctx.lineTo(w + 36, h + 24);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, frontY + 10);
    ctx.quadraticCurveTo(w * 0.3, frontY - 12, w * 0.55, frontY + 4);
    ctx.quadraticCurveTo(w * 0.82, frontY + 16, w + 36, frontY - 6);
    ctx.stroke();

    // 3. Flanking props on the snow plane
    if (w >= 640) {
      this.drawDecorativeSleigh(ctx, w * 0.145, h * 0.825);
      this.drawOversizedGift(ctx, w * 0.255, h * 0.815, 34, 42, '#16382c', '#d4a64a');
      this.drawStripedBauble(ctx, w * 0.292, h * 0.865, 16);
      this.drawOversizedGift(ctx, w * 0.735, h * 0.815, 38, 48, '#16382c', '#d4a64a');
    }
  }

  private drawDecorativeSleigh(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
    ctx.save();
    ctx.translate(sx, sy);

    ctx.fillStyle = 'rgba(92, 118, 152, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 28, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#33465c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-24, 10);
    ctx.lineTo(18, 10);
    ctx.quadraticCurveTo(26, 10, 27, 2);
    ctx.stroke();

    ctx.fillStyle = '#182b3f';
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.lineTo(-26, -12);
    ctx.lineTo(-10, -10);
    ctx.quadraticCurveTo(0, -1, 18, -3);
    ctx.lineTo(22, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawOversizedGift(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    bw: number,
    bh: number,
    boxColor: string,
    ribbonColor: string,
  ): void {
    ctx.save();
    ctx.translate(gx - bw / 2, gy - bh);

    ctx.fillStyle = 'rgba(84, 108, 142, 0.35)';
    ctx.beginPath();
    ctx.ellipse(bw / 2, bh + 2, bw * 0.65, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = boxColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, bw, bh, 4);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(-1, 0, bw + 2, 8);

    ctx.fillStyle = ribbonColor;
    ctx.fillRect(bw * 0.42, 0, bw * 0.16, bh);
    ctx.fillRect(0, bh * 0.4, bw, bh * 0.13);

    ctx.strokeStyle = ribbonColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bw * 0.34, -3, 6, 3.5, -0.35, 0, Math.PI * 2);
    ctx.ellipse(bw * 0.66, -3, 6, 3.5, 0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawStripedBauble(ctx: CanvasRenderingContext2D, bx: number, by: number, r: number): void {
    ctx.save();
    ctx.translate(bx, by);

    ctx.fillStyle = 'rgba(92, 118, 152, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, r, r * 0.9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#e8effa';
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = '#1b3b66';
    ctx.lineWidth = 4.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9 - 8, -r);
      ctx.lineTo(i * 9 + 8, r);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#d4a64a';
    ctx.fillRect(bx - 4, by - r - 3, 8, 4);
  }

  private drawCampfireAt(
    ctx: CanvasRenderingContext2D,
    timeSec: number,
    fx: number,
    fy: number,
    scale: number,
    isBrazier: boolean,
  ): void {
    if (this.width < 460) return;
    const flicker = this.reducedMotion ? 1 : 0.88 + 0.15 * Math.sin(timeSec * 9.5 + fx * 0.01);
    const glowScale = 1 + this.auroraNight * 0.65;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(scale, scale);

    const glowR = 38 * flicker * glowScale;
    const glow = ctx.createRadialGradient(0, -4, 2, 0, -4, glowR);
    glow.addColorStop(0, `rgba(255, 168, 72, ${0.48 + this.auroraNight * 0.28})`);
    glow.addColorStop(0.5, `rgba(255, 120, 48, ${0.18 + this.auroraNight * 0.14})`);
    glow.addColorStop(1, 'rgba(255, 120, 48, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -4, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (isBrazier) {
      ctx.fillStyle = '#2d3748';
      ctx.beginPath();
      ctx.moveTo(-10, -1);
      ctx.lineTo(10, -1);
      ctx.lineTo(7, 5);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#4a2917';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 3);
      ctx.lineTo(9, -1);
      ctx.moveTo(-8, -1);
      ctx.lineTo(8, 3);
      ctx.stroke();
    }

    ctx.fillStyle = '#ff7b29';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-5, -12 * flicker, 0, -16 * flicker);
    ctx.quadraticCurveTo(5, -12 * flicker, 6, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffe588';
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.quadraticCurveTo(-2, -7 * flicker, 0, -10 * flicker);
    ctx.quadraticCurveTo(2, -7 * flicker, 3, 0);
    ctx.closePath();
    ctx.fill();

    if (!this.reducedMotion) {
      for (let i = 0; i < 3; i++) {
        const p = (timeSec * 0.9 + i * 0.33 + fx * 0.002) % 1;
        ctx.fillStyle = `rgba(255, 224, 140, ${(1 - p) * 0.85})`;
        ctx.beginPath();
        ctx.arc(Math.sin(timeSec * 4 + i * 2) * 4, -12 - p * 18, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private getLanternPositions(): Array<{ x: number; y: number }> {
    const w = this.width;
    const h = this.height;
    if (w < 640) {
      return [
        { x: w * 0.06, y: h * 0.8 },
        { x: w * 0.94, y: h * 0.8 },
      ];
    }
    return [
      { x: w * 0.055, y: h * 0.855 },
      { x: w * 0.808, y: h * 0.858 },
      { x: w * 0.96, y: h * 0.858 },
    ];
  }

  private drawSnowLanterns(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const lanterns = this.getLanternPositions();
    lanterns.forEach((pos, idx) => {
      const pulse = this.reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(timeSec * 3.4 + idx * 1.7);
      const glowR = (22 + this.auroraNight * 14) * pulse;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      const halo = ctx.createRadialGradient(0, -8, 1, 0, -8, glowR);
      halo.addColorStop(0, `rgba(255, 198, 102, ${0.42 + this.auroraNight * 0.35})`);
      halo.addColorStop(0.55, `rgba(255, 152, 66, ${0.14 + this.auroraNight * 0.16})`);
      halo.addColorStop(1, 'rgba(255, 152, 66, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -8, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#243247';
      ctx.fillRect(-5, -1, 10, 3);
      ctx.fillStyle = '#ffcf70';
      ctx.fillRect(-4, -12, 8, 11);

      ctx.fillStyle = '#243247';
      ctx.beginPath();
      ctx.moveTo(-7, -12);
      ctx.lineTo(0, -17);
      ctx.lineTo(7, -12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, -13);
      ctx.lineTo(0, -17);
      ctx.lineTo(6, -13);
      ctx.stroke();

      ctx.restore();
    });
  }

  private drawNightLightingOverlay(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const w = this.width;
    const h = this.height;
    const maskCtx = this.lightMaskCtx;
    const intensity = this.auroraNight;

    maskCtx.clearRect(0, 0, w, h);
    maskCtx.globalCompositeOperation = 'source-over';
    const veilGrad = maskCtx.createLinearGradient(0, h * 0.45, 0, h);
    veilGrad.addColorStop(0, 'rgba(3, 8, 22, 0)');
    veilGrad.addColorStop(0.28, `rgba(3, 8, 22, ${0.46 * intensity})`);
    veilGrad.addColorStop(1, `rgba(4, 10, 24, ${0.62 * intensity})`);
    maskCtx.fillStyle = veilGrad;
    maskCtx.fillRect(0, h * 0.45, w, h * 0.55);

    maskCtx.globalCompositeOperation = 'destination-out';
    const punchLight = (lx: number, ly: number, radius: number, strength = 1) => {
      const g = maskCtx.createRadialGradient(lx, ly, radius * 0.12, lx, ly, radius);
      g.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      g.addColorStop(0.55, `rgba(0, 0, 0, ${0.55 * strength})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      maskCtx.fillStyle = g;
      maskCtx.beginPath();
      maskCtx.arc(lx, ly, radius, 0, Math.PI * 2);
      maskCtx.fill();
    };

    punchLight(w * 0.5, h * 0.62, Math.min(w, h) * 0.46, 0.92);

    if (w >= 460) {
      const flickerL = this.reducedMotion ? 1 : 0.9 + 0.12 * Math.sin(timeSec * 9.5);
      const flickerR = this.reducedMotion ? 1 : 0.9 + 0.12 * Math.sin(timeSec * 9.5 + 3);
      punchLight(w * 0.255, h * 0.875, 118 * flickerL, 0.96);
      punchLight(w * 0.735, h * 0.872, 108 * flickerR, 0.96);
    }

    // Soft glow around foothill cottages when Aurora Night is active
    this.getVillageCottages().forEach((c) => {
      punchLight(c.x, c.y - 10 * c.scale, 56 * c.scale, 0.78);
    });

    this.getLanternPositions().forEach((pos) => {
      punchLight(pos.x, pos.y - 8, 72, 0.88);
    });

    this.coupleAnchors.forEach((a) => {
      punchLight(a.x, a.y - 12, 54, 0.62);
    });

    ctx.drawImage(this.lightMaskCanvas, 0, 0, w, h);

    if (w >= 460) {
      const addWarmPool = (lx: number, ly: number, r: number, a: number) => {
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, r);
        g.addColorStop(0, `rgba(255, 174, 72, ${a * intensity})`);
        g.addColorStop(1, 'rgba(255, 174, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
      };
      addWarmPool(w * 0.255, h * 0.875, 96, 0.22);
      addWarmPool(w * 0.735, h * 0.872, 88, 0.2);
      this.getVillageCottages().forEach((c) =>
        addWarmPool(c.x, c.y - 6 * c.scale, 42 * c.scale, 0.16),
      );
      this.getLanternPositions().forEach((pos) => addWarmPool(pos.x, pos.y - 6, 52, 0.16));
    }
  }

  private renderSnowFireflies(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const baseVis = 0.22 + this.auroraNight * 0.78;
    for (let i = 0; i < this.fireflies.length; i++) {
      const f = this.fireflies[i];
      const fx =
        f.xRatio * this.width +
        (this.reducedMotion ? 0 : Math.sin(timeSec * f.speed + f.phase) * f.ampX);
      const fy =
        f.yRatio * this.height +
        (this.reducedMotion ? 0 : Math.cos(timeSec * f.speed * 0.8 + f.phase) * f.ampY);
      const blink = this.reducedMotion
        ? 0.75
        : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * 2.6 + f.phase * 2));
      const alpha = baseVis * blink;

      const halo = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, f.size * 5.5);
      halo.addColorStop(0, `rgba(255, 224, 130, ${alpha})`);
      halo.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(fx, fy, f.size * 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 246, 200, ${alpha})`;
      ctx.beginPath();
      ctx.arc(fx, fy, f.size * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawWinterDog(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const w = this.width;
    const h = this.height;
    if (w < 460) return;

    const dx = w * 0.172;
    const dy = h * 0.862;
    const wag = this.reducedMotion ? 0 : Math.sin(timeSec * 10) * 3.5;

    ctx.save();
    ctx.translate(dx, dy);

    ctx.fillStyle = 'rgba(118, 150, 190, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 11, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f7e6c4';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.quadraticCurveTo(-11, -9 + wag * 0.4, -9 + wag * 0.3, -12);
    ctx.stroke();

    ctx.fillStyle = '#f5dfb6';
    ctx.beginPath();
    ctx.ellipse(0, -3, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#e2c593';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-4, 4);
    ctx.moveTo(4, 0);
    ctx.lineTo(4, 4);
    ctx.stroke();

    ctx.fillStyle = '#c82b3a';
    ctx.fillRect(2, -7.5, 5, 2.2);

    ctx.fillStyle = '#f7e6c4';
    ctx.beginPath();
    ctx.arc(5.5, -10, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfa872';
    ctx.beginPath();
    ctx.ellipse(3.5, -9.5, 1.8, 3, 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d1e16';
    ctx.beginPath();
    ctx.arc(8.8, -10, 1.1, 0, Math.PI * 2);
    ctx.arc(6.6, -11.2, 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawSnowmen(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;
    const isNarrow = w < 640;

    this.drawSnowmanUnit(
      ctx,
      isNarrow ? w * 0.14 : w * 0.125,
      h * 0.858,
      isNarrow ? 0.78 : 1.0,
      '#c82b3a',
      true,
    );

    this.drawSnowmanUnit(
      ctx,
      isNarrow ? w * 0.88 : w * 0.885,
      h * 0.838,
      isNarrow ? 0.78 : 1.04,
      '#196b4d',
      true,
    );

    if (!isNarrow) {
      this.drawSnowmanUnit(ctx, w * 0.965, h * 0.844, 0.68, '#d94854', false);
    }
  }

  private drawSnowmanUnit(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    scale: number,
    scarfColor: string,
    withTopHat: boolean,
  ): void {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(130, 160, 195, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 15, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5a3822';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.lineTo(-17, -8);
    ctx.moveTo(-14, -6);
    ctx.lineTo(-16, -10);
    ctx.moveTo(9, -2);
    ctx.lineTo(17, -8);
    ctx.moveTo(14, -6);
    ctx.lineTo(16, -10);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#c5d6ec';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 1, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -11.5, 7.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1d2d44';
    ctx.beginPath();
    ctx.arc(0, -1.5, 1.1, 0, Math.PI * 2);
    ctx.arc(0, 2.5, 1.1, 0, Math.PI * 2);
    ctx.arc(-2.4, -13.2, 0.9, 0, Math.PI * 2);
    ctx.arc(2.4, -13.2, 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = scarfColor;
    ctx.beginPath();
    ctx.roundRect(-6.5, -6.5, 13, 3.2, 1.5);
    ctx.fill();
    ctx.fillRect(2.2, -6, 3.2, 8.5);

    if (withTopHat) {
      ctx.fillStyle = '#1d2d44';
      ctx.fillRect(-7.5, -18.5, 15, 2.3);
      ctx.fillRect(-4.8, -26, 9.6, 7.5);
      ctx.fillStyle = scarfColor;
      ctx.fillRect(-4.8, -20.2, 9.6, 1.8);
    } else {
      ctx.fillStyle = scarfColor;
      ctx.beginPath();
      ctx.arc(0, -15.5, 6.8, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -23, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f28738';
    ctx.beginPath();
    ctx.moveTo(0, -11.4);
    ctx.lineTo(6.5, -10.3);
    ctx.lineTo(0, -9.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawFourCouples(ctx: CanvasRenderingContext2D, timeSec: number): void {
    const scale = this.width < 640 ? 0.72 : 1;

    this.coupleAnchors.forEach((anchor, idx) => {
      const { x, y, id } = anchor;

      const glow = ctx.createRadialGradient(x, y - 12 * scale, 2, x, y - 12 * scale, 32 * scale);
      glow.addColorStop(0, 'rgba(246, 207, 115, 0.24)');
      glow.addColorStop(1, 'rgba(246, 207, 115, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 12 * scale, 32 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(110, 142, 182, 0.35)';
      ctx.beginPath();
      ctx.ellipse(x, y + 6 * scale, 20 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      if (id === 'childhood') {
        this.drawPerson(ctx, -7, 0, 0.72, '#1f3b5c', '#d93848', false);
        this.drawPerson(ctx, 7, 0, 0.7, '#2a4a6e', '#f6cf73', false);
        ctx.strokeStyle = '#d93848';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-3, -10);
        ctx.lineTo(3, -10);
        ctx.stroke();
      } else if (id === 'youth') {
        this.drawPerson(ctx, -7, 0, 1.0, '#162c46', '#c82b3a', false);
        this.drawPerson(ctx, 6, 0, 0.94, '#293e5c', '#f6cf73', false);
      } else if (id === 'middle') {
        this.drawPerson(ctx, -7, 0, 1.02, '#1b2c44', '#a63446', false);
        this.drawPerson(ctx, 6, 0, 0.97, '#263a56', '#e6b756', false);
        ctx.strokeStyle = '#1b2c44';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-4, -22);
        ctx.quadraticCurveTo(1, -24, 5, -20);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#5e351e';
        ctx.fillRect(-20, -9, 40, 3.5);
        ctx.fillRect(-18, -16, 36, 3);
        ctx.fillRect(-16, -6, 3, 10);
        ctx.fillRect(13, -6, 3, 10);

        this.drawSeatedElder(ctx, -6, -9, '#23354d', '#c82b3a');
        this.drawSeatedElder(ctx, 6, -9, '#2d4059', '#f6cf73');
      }

      const bob = this.reducedMotion ? 0 : Math.sin(timeSec * 2.2 + idx * 1.3) * 2;
      ctx.fillStyle = 'rgba(217, 56, 72, 0.85)';
      ctx.font = '10px serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', 0, (id === 'childhood' ? -29 : id === 'elder' ? -33 : -39) + bob);

      ctx.restore();
    });
  }

  private drawPerson(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    hScale: number,
    coatColor: string,
    scarfColor: string,
    silverHair: boolean,
  ): void {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(hScale, hScale);

    ctx.strokeStyle = '#142030';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2.2, -10);
    ctx.lineTo(-2.8, 3);
    ctx.moveTo(2.2, -10);
    ctx.lineTo(2.8, 3);
    ctx.stroke();

    ctx.fillStyle = coatColor;
    ctx.beginPath();
    ctx.moveTo(-5.5, -9);
    ctx.lineTo(-4.2, -24);
    ctx.lineTo(4.2, -24);
    ctx.lineTo(5.5, -9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = scarfColor;
    ctx.fillRect(-4, -25, 8, 3);

    ctx.fillStyle = '#ffe2cc';
    ctx.beginPath();
    ctx.arc(0, -29, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = silverHair ? '#dce4ef' : scarfColor;
    ctx.beginPath();
    ctx.arc(0, -30.5, 4, Math.PI, 0);
    ctx.fill();

    ctx.restore();
  }

  private drawSeatedElder(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    coatColor: string,
    scarfColor: string,
  ): void {
    ctx.save();
    ctx.translate(px, py);

    ctx.strokeStyle = '#182436';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-2, 11);
    ctx.moveTo(2, 0);
    ctx.lineTo(2, 11);
    ctx.stroke();

    ctx.fillStyle = coatColor;
    ctx.beginPath();
    ctx.roundRect(-5, -14, 10, 15, 3);
    ctx.fill();

    ctx.fillStyle = scarfColor;
    ctx.fillRect(-3.8, -15, 7.6, 2.8);

    ctx.fillStyle = '#ffe2cc';
    ctx.beginPath();
    ctx.arc(0, -19, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6eef8';
    ctx.beginPath();
    ctx.arc(0, -20.5, 3.9, Math.PI, 0);
    ctx.fill();

    ctx.restore();
  }
}
