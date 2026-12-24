/**
 * Interactive Shake Physics for the Glass Snow Globe:
 * - Dragging > 8px shakes the globe with damped resistance and triggers snow swirl
 * - Short taps (< 8px) pass through cleanly to photo ornaments and the star button
 * - Releasing snaps back with a physical spring curve
 */

export class GlobeShakeController {
  private assembly: HTMLElement;
  private onShake: (intensity: number) => void;
  private reducedMotion = false;

  private pointerId: number | null = null;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastTime = 0;
  private isShaking = false;
  private currentX = 0;
  private currentY = 0;
  private suppressClick = false;
  private snapAnim: Animation | null = null;

  constructor(assembly: HTMLElement, onShake: (intensity: number) => void) {
    this.assembly = assembly;
    this.onShake = onShake;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.assembly.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    // Prevent accidental click trigger right after a shake drag
    this.assembly.addEventListener(
      'click',
      (e) => {
        if (this.suppressClick) {
          e.preventDefault();
          e.stopPropagation();
          this.suppressClick = false;
        }
      },
      true,
    );
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.pointerId !== null) return;
    this.pointerId = e.pointerId;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.lastX = e.clientX;
    this.lastTime = performance.now();
    this.isShaking = false;
    this.suppressClick = false;
    this.snapAnim?.cancel();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;

    const dx = e.clientX - this.startX;
    const dy = e.clientY - this.startY;
    const dist = Math.hypot(dx, dy);

    if (!this.isShaking && dist > 8) {
      this.isShaking = true;
      this.suppressClick = true;
      this.assembly.classList.add('is-shaking');
    }

    if (!this.isShaking) return;

    // Damped physical feel
    this.currentX = dx * 0.24;
    this.currentY = dy * 0.14;
    const tilt = Math.max(-7, Math.min(7, dx * 0.045));

    if (!this.reducedMotion) {
      this.assembly.style.transform = `translate(${this.currentX}px, ${this.currentY}px) rotate(${tilt}deg)`;
    }

    const now = performance.now();
    const dt = Math.max(8, now - this.lastTime);
    const speed = Math.abs(e.clientX - this.lastX) / dt;
    if (speed > 0.22) {
      this.onShake(Math.min(1.4, 0.55 + speed * 0.5));
    }
    this.lastX = e.clientX;
    this.lastTime = now;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = null;

    if (!this.isShaking) return;
    this.isShaking = false;
    this.assembly.classList.remove('is-shaking');

    this.onShake(1.1);

    if (this.reducedMotion) {
      this.assembly.style.transform = '';
      return;
    }

    const startTransform = this.assembly.style.transform || 'translate(0px, 0px) rotate(0deg)';
    this.snapAnim = this.assembly.animate(
      [
        { transform: startTransform },
        { transform: `translate(${-this.currentX * 0.22}px, ${-this.currentY * 0.15}px) rotate(${-this.currentX * 0.04}deg)` },
        { transform: 'translate(0px, 0px) rotate(0deg)' },
      ],
      {
        duration: 420,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
    );
    this.assembly.style.transform = '';

    window.setTimeout(() => {
      this.suppressClick = false;
    }, 60);
  };

  public triggerShakeButton(): void {
    this.onShake(1.3);
    if (this.reducedMotion) return;

    this.snapAnim?.cancel();
    this.snapAnim = this.assembly.animate(
      [
        { transform: 'translate(0px, 0px) rotate(0deg)' },
        { transform: 'translate(-12px, -3px) rotate(-3.5deg)' },
        { transform: 'translate(12px, 2px) rotate(3.5deg)' },
        { transform: 'translate(-7px, -1px) rotate(-2deg)' },
        { transform: 'translate(5px, 0px) rotate(1.2deg)' },
        { transform: 'translate(0px, 0px) rotate(0deg)' },
      ],
      {
        duration: 480,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
    );
  }
}
