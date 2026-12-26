/**
 * Spring-damped 3D Snow Globe Tilt & Convex Lens Specular Controller (0KB dependencies).
 * - Smoothly tilts the globe dome ±8° toward pointer / touch drag
 * - Shifts convex glass highlights opposite the tilt for true lens depth
 * - Offsets the 6 photo Polaroids slightly forward relative to the tree
 * - Sleeps at 0% CPU once settled; honors prefers-reduced-motion
 */

export class Globe3DController {
  private tiltWrap: HTMLElement;
  private ornamentsLayer: HTMLElement;
  private specularArc: HTMLElement | null;
  private specularDot: HTMLElement | null;

  private targetRx = 0;
  private targetRy = 0;
  private curRx = 0;
  private curRy = 0;
  private rafId: number | null = null;
  private lastTime = 0;
  private reducedMotion = false;

  constructor(
    tiltWrap: HTMLElement,
    ornamentsLayer: HTMLElement,
    specularArc: HTMLElement | null,
    specularDot: HTMLElement | null,
  ) {
    this.tiltWrap = tiltWrap;
    this.ornamentsLayer = ornamentsLayer;
    this.specularArc = specularArc;
    this.specularDot = specularDot;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.bindEvents();
  }

  private bindEvents(): void {
    const updateFromPoint = (clientX: number, clientY: number) => {
      if (this.reducedMotion) return;
      const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.targetRx = -ny * 7.5;
      this.targetRy = nx * 8.5;
      this.ensureLoop();
    };

    window.addEventListener(
      'pointermove',
      (e: PointerEvent) => updateFromPoint(e.clientX, e.clientY),
      { passive: true },
    );

    window.addEventListener(
      'pointerdown',
      (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') {
          updateFromPoint(e.clientX, e.clientY);
        }
      },
      { passive: true },
    );

    const resetTilt = () => {
      this.targetRx = 0;
      this.targetRy = 0;
      this.ensureLoop();
    };

    document.addEventListener('pointerleave', resetTilt, { passive: true });
    window.addEventListener('touchend', resetTilt, { passive: true });
    window.addEventListener('touchcancel', resetTilt, { passive: true });

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
      if (this.reducedMotion) {
        this.applyTransforms(0, 0);
      }
    });
  }

  private ensureLoop(): void {
    if (this.rafId !== null || this.reducedMotion) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      const lerp = Math.min(1, dt * 8.5);
      this.curRx += (this.targetRx - this.curRx) * lerp;
      this.curRy += (this.targetRy - this.curRy) * lerp;

      this.applyTransforms(this.curRx, this.curRy);

      const settled =
        Math.abs(this.targetRx - this.curRx) < 0.015 &&
        Math.abs(this.targetRy - this.curRy) < 0.015;

      if (settled) {
        this.curRx = this.targetRx;
        this.curRy = this.targetRy;
        this.applyTransforms(this.curRx, this.curRy);
        this.rafId = null;
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private applyTransforms(rx: number, ry: number): void {
    this.tiltWrap.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    this.ornamentsLayer.style.transform = `translate3d(${(ry * 0.72).toFixed(2)}px, ${(-rx * 0.65).toFixed(2)}px, 0)`;

    if (this.specularArc) {
      this.specularArc.style.transform = `translate3d(${(-ry * 1.45).toFixed(2)}px, ${(rx * 1.25).toFixed(2)}px, 0) rotate(-32deg)`;
    }
    if (this.specularDot) {
      this.specularDot.style.transform = `translate3d(${(-ry * 1.85).toFixed(2)}px, ${(rx * 1.55).toFixed(2)}px, 0) rotate(-36deg)`;
    }
  }
}
