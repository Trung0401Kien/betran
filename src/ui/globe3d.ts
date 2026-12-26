/**
 * Spring-damped 3D Depth & Tilt Controller for the Manor House and Corner Christmas Tree.
 * Smoothly tilts the scene toward pointer/touch position and sleeps at 0% CPU when settled.
 */

export class Scene3DController {
  private manorWrap: HTMLElement;
  private cornerTreeWrap: HTMLElement;
  private ornamentsLayer: HTMLElement;

  private targetRx = 0;
  private targetRy = 0;
  private curRx = 0;
  private curRy = 0;
  private rafId: number | null = null;
  private lastTime = 0;
  private reducedMotion = false;

  constructor(
    manorWrap: HTMLElement,
    cornerTreeWrap: HTMLElement,
    ornamentsLayer: HTMLElement,
  ) {
    this.manorWrap = manorWrap;
    this.cornerTreeWrap = cornerTreeWrap;
    this.ornamentsLayer = ornamentsLayer;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.bindEvents();
  }

  private bindEvents(): void {
    const updateFromPoint = (clientX: number, clientY: number) => {
      if (this.reducedMotion) return;
      const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.targetRx = -ny * 4.5;
      this.targetRy = nx * 6.0;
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

      const lerp = Math.min(1, dt * 8);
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
    this.manorWrap.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    this.cornerTreeWrap.style.transform = `translate3d(${(ry * 1.1).toFixed(2)}px, ${(-rx * 0.8).toFixed(2)}px, 24px) rotateY(${(ry * 0.8).toFixed(2)}deg)`;
    this.ornamentsLayer.style.transform = `translate3d(${(ry * 0.65).toFixed(2)}px, ${(-rx * 0.5).toFixed(2)}px, 0)`;
  }
}
