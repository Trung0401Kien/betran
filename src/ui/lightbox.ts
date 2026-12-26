import type { OrnamentMemory } from '../data/content';

/**
 * Origin-aware Photo Lightbox:
 * - Expands from the clicked ornament's exact viewport coordinates using WAAPI
 * - Supports horizontal touch swipe with velocity threshold
 * - Bridges photo changes with subtle blur(2px) crossfade
 * - Asymmetric exit (faster close) returning toward the active ornament
 */
export class PhotoLightbox {
  private backdrop: HTMLElement;
  private scrim: HTMLElement;
  private panel: HTMLElement;
  private frame: HTMLElement;
  private sheen: HTMLElement | null;
  private img: HTMLImageElement;
  private captionEl: HTMLElement;
  private indexEl: HTMLElement;
  private dotsEl: HTMLElement;
  private prevBtn: HTMLButtonElement;
  private nextBtn: HTMLButtonElement;
  private closeBtn: HTMLButtonElement;

  private memories: OrnamentMemory[];
  private getOriginEl: (index: number) => HTMLElement | undefined;
  private onNavigateSound?: () => void;

  private currentIndex = 0;
  private isOpen = false;
  private activeAnim: Animation | null = null;
  private reducedMotion = false;

  // Swipe gesture state
  private pointerId: number | null = null;
  private startX = 0;
  private startY = 0;
  private dragOffsetX = 0;
  private dragStartTime = 0;
  private isHorizontalSwipe = false;

  constructor(
    memories: OrnamentMemory[],
    getOriginEl: (index: number) => HTMLElement | undefined,
    onNavigateSound?: () => void,
  ) {
    this.memories = memories;
    this.getOriginEl = getOriginEl;
    this.onNavigateSound = onNavigateSound;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.backdrop = document.getElementById('lightbox-backdrop')!;
    this.scrim = document.getElementById('lightbox-scrim')!;
    this.panel = document.getElementById('lightbox-panel')!;
    this.frame = document.getElementById('polaroid-frame')!;
    this.sheen = document.getElementById('polaroid-sheen');
    this.img = document.getElementById('lightbox-img') as HTMLImageElement;
    this.captionEl = document.getElementById('lightbox-caption')!;
    this.indexEl = document.getElementById('lightbox-index')!;
    this.dotsEl = document.getElementById('lightbox-dots')!;
    this.prevBtn = document.getElementById('lightbox-prev-btn') as HTMLButtonElement;
    this.nextBtn = document.getElementById('lightbox-next-btn') as HTMLButtonElement;
    this.closeBtn = document.getElementById('lightbox-close-btn') as HTMLButtonElement;

    this.buildDots();
    this.bindEvents();
  }

  private buildDots(): void {
    this.dotsEl.innerHTML = '';
    this.memories.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'lightbox-dot';
      dot.setAttribute('aria-label', `Chọn ảnh ${idx + 1}`);
      dot.addEventListener('click', () => {
        if (idx !== this.currentIndex) {
          this.goTo(idx, true);
        }
      });
      this.dotsEl.appendChild(dot);
    });
  }

  private bindEvents(): void {
    this.closeBtn.addEventListener('click', () => this.close());
    this.scrim.addEventListener('click', () => this.close());
    this.prevBtn.addEventListener('click', () => this.step(-1, true));
    this.nextBtn.addEventListener('click', () => this.step(1, true));

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') {
        this.close();
      } else if (e.key === 'ArrowLeft') {
        // Keyboard navigation stays instant without lag
        this.step(-1, false);
      } else if (e.key === 'ArrowRight') {
        this.step(1, false);
      }
    });

    // Horizontal swipe + subtle 3D Polaroid tilt on hover
    this.frame.addEventListener('pointerdown', this.onPointerDown);
    this.frame.addEventListener('pointermove', this.onPointerMove);
    this.frame.addEventListener('pointerup', this.onPointerUp);
    this.frame.addEventListener('pointercancel', this.onPointerUp);
    this.frame.addEventListener('pointerleave', this.onFrameLeave);
  }

  private onFrameLeave = (): void => {
    if (this.pointerId !== null) return;
    this.frame.style.transform = '';
    if (this.sheen) {
      this.sheen.style.opacity = '0';
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.isOpen || this.pointerId !== null) return;
    this.pointerId = e.pointerId;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.dragOffsetX = 0;
    this.dragStartTime = performance.now();
    this.isHorizontalSwipe = false;
    this.frame.setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerId === this.pointerId) {
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;

      if (!this.isHorizontalSwipe && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        this.isHorizontalSwipe = true;
      }

      if (this.isHorizontalSwipe) {
        this.dragOffsetX = dx;
        const rot = dx * 0.03;
        this.frame.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
      }
      return;
    }

    // Subtle 3D tilt when hovering over the Polaroid card on desktop
    if (!this.isOpen || this.reducedMotion || e.pointerType !== 'mouse') return;
    const rect = this.frame.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const rx = (-ny * 6.5).toFixed(2);
    const ry = (nx * 7.5).toFixed(2);
    this.frame.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    if (this.sheen) {
      const px = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
      const py = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
      this.sheen.style.background = `radial-gradient(circle at ${px}% ${py}%, rgba(255, 255, 255, 0.34), transparent 60%)`;
      this.sheen.style.opacity = '1';
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointerId) return;
    if (this.frame.hasPointerCapture(e.pointerId)) {
      this.frame.releasePointerCapture(e.pointerId);
    }
    this.pointerId = null;

    if (!this.isHorizontalSwipe) {
      this.frame.style.transform = '';
      return;
    }

    const elapsed = Math.max(1, performance.now() - this.dragStartTime);
    const velocity = Math.abs(this.dragOffsetX) / elapsed;

    if (Math.abs(this.dragOffsetX) >= 54 || velocity > 0.14) {
      const dir = this.dragOffsetX < 0 ? 1 : -1;
      this.frame.style.transform = '';
      this.step(dir, true);
    } else {
      // Snap back smoothly
      this.frame.animate(
        [{ transform: this.frame.style.transform }, { transform: 'translateX(0) rotate(0deg)' }],
        { duration: 190, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      );
      this.frame.style.transform = '';
    }
  };

  public open(index: number, originEl?: HTMLElement): void {
    this.currentIndex = index;
    this.isOpen = true;
    this.updateView(false);

    this.backdrop.setAttribute('aria-hidden', 'false');
    this.backdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    this.activeAnim?.cancel();

    const triggerEl = originEl ?? this.getOriginEl(index);
    const frameRect = this.frame.getBoundingClientRect();

    if (this.reducedMotion || !triggerEl || frameRect.width === 0) {
      this.frame.animate(
        [
          { opacity: 0, transform: 'scale(0.95)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      );
      this.closeBtn.focus({ preventScroll: true });
      return;
    }

    const originRect = triggerEl.getBoundingClientRect();
    const dx = originRect.left + originRect.width / 2 - (frameRect.left + frameRect.width / 2);
    const dy = originRect.top + originRect.height / 2 - (frameRect.top + frameRect.height / 2);
    const startScale = Math.max(0.2, Math.min(0.65, originRect.width / frameRect.width));

    this.scrim.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 280,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      fill: 'forwards',
    });

    this.activeAnim = this.frame.animate(
      [
        {
          opacity: 0.25,
          transform: `translate(${dx}px, ${dy}px) scale(${startScale})`,
        },
        {
          opacity: 1,
          transform: 'translate(0px, 0px) scale(1)',
        },
      ],
      {
        duration: 340,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        fill: 'forwards',
      },
    );
    this.activeAnim.onfinish = () => {
      this.activeAnim?.cancel();
      this.activeAnim = null;
    };

    this.panel.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 220,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
    });

    this.closeBtn.focus({ preventScroll: true });
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.activeAnim?.cancel();

    const originEl = this.getOriginEl(this.currentIndex);
    const frameRect = this.frame.getBoundingClientRect();

    const finalize = () => {
      if (this.isOpen) return;
      this.backdrop.classList.remove('is-open');
      this.backdrop.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      this.frame.style.transform = '';
      originEl?.focus({ preventScroll: true });
    };

    if (this.reducedMotion || !originEl || frameRect.width === 0) {
      const anim = this.frame.animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(0.95)' },
        ],
        { duration: 170, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      );
      anim.onfinish = finalize;
      return;
    }

    const originRect = originEl.getBoundingClientRect();
    const dx = originRect.left + originRect.width / 2 - (frameRect.left + frameRect.width / 2);
    const dy = originRect.top + originRect.height / 2 - (frameRect.top + frameRect.height / 2);
    const endScale = Math.max(0.2, Math.min(0.6, originRect.width / frameRect.width));

    this.scrim.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 200,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      fill: 'forwards',
    });

    // Asymmetric exit: faster than enter (210ms vs 340ms)
    this.activeAnim = this.frame.animate(
      [
        {
          opacity: 1,
          transform: 'translate(0px, 0px) scale(1)',
        },
        {
          opacity: 0,
          transform: `translate(${dx}px, ${dy}px) scale(${endScale})`,
        },
      ],
      {
        duration: 210,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        fill: 'forwards',
      },
    );
    this.activeAnim.onfinish = finalize;
  }

  private step(delta: number, withMotion: boolean): void {
    const next = (this.currentIndex + delta + this.memories.length) % this.memories.length;
    this.goTo(next, withMotion);
  }

  private goTo(index: number, withMotion: boolean): void {
    this.currentIndex = index;
    this.onNavigateSound?.();
    this.updateView(withMotion);
  }

  private updateView(withBlurBridge: boolean): void {
    const mem = this.memories[this.currentIndex];
    this.img.src = mem.src;
    this.img.alt = mem.alt;
    this.captionEl.textContent = mem.caption;
    this.indexEl.textContent = `${this.currentIndex + 1} / ${this.memories.length}`;

    Array.from(this.dotsEl.children).forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === this.currentIndex);
    });

    if (withBlurBridge && !this.reducedMotion) {
      this.img.animate(
        [
          { opacity: 0.65, filter: 'blur(2px)', transform: 'scale(0.985)' },
          { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' },
        ],
        { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      );
    }
  }
}
