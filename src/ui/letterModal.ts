import type { LetterContent } from '../data/content';

/**
 * Interactive Wax-Sealed Love Letter Sheet:
 * - Opens with WAAPI clip-path reveal + iOS-like drawer curve (--ease-drawer)
 * - Supports downward drag-to-dismiss with momentum velocity check (> 0.11)
 *   and damped upward resistance (friction)
 * - Asymmetric enter (420ms) / exit (230ms)
 */
export class LetterModal {
  private backdrop: HTMLElement;
  private scrim: HTMLElement;
  private sheet: HTMLElement;
  private closeBtn: HTMLButtonElement;
  private triggerEl: HTMLElement;
  private onOpenEffect?: () => void;

  private isOpen = false;
  private reducedMotion = false;
  private activeAnim: Animation | null = null;

  // Drag-to-dismiss state
  private pointerId: number | null = null;
  private startY = 0;
  private dragStartTime = 0;
  private swipeAmount = 0;
  private isDragging = false;

  constructor(
    letter: LetterContent,
    triggerEl: HTMLElement,
    onOpenEffect?: () => void,
  ) {
    this.triggerEl = triggerEl;
    this.onOpenEffect = onOpenEffect;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.backdrop = document.getElementById('letter-backdrop')!;
    this.scrim = document.getElementById('letter-scrim')!;
    this.sheet = document.getElementById('letter-sheet')!;
    this.closeBtn = document.getElementById('letter-close-btn') as HTMLButtonElement;

    this.populate(letter);
    this.bindEvents();
  }

  private populate(letter: LetterContent): void {
    document.getElementById('letter-date')!.textContent = letter.dateLabel;
    document.getElementById('letter-heading')!.textContent = letter.heading;
    document.getElementById('letter-closing')!.textContent = letter.closing;
    document.getElementById('letter-signature')!.textContent = letter.signature;

    const bodyEl = document.getElementById('letter-body')!;
    bodyEl.innerHTML = '';
    letter.paragraphs.forEach((text, idx) => {
      const p = document.createElement('p');
      p.className = 'letter-paragraph';
      p.style.setProperty('--para-delay', `${120 + idx * 55}ms`);
      p.textContent = text;
      bodyEl.appendChild(p);
    });
  }

  private bindEvents(): void {
    this.triggerEl.addEventListener('click', () => this.open());
    this.closeBtn.addEventListener('click', () => this.close());
    this.scrim.addEventListener('click', () => this.close());

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (this.isOpen && e.key === 'Escape') {
        this.close();
      }
    });

    this.sheet.addEventListener('pointerdown', this.onPointerDown);
    this.sheet.addEventListener('pointermove', this.onPointerMove);
    this.sheet.addEventListener('pointerup', this.onPointerUp);
    this.sheet.addEventListener('pointercancel', this.onPointerUp);
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.isOpen || this.isDragging) return;
    if ((e.target as HTMLElement).closest('button')) return;
    // Allow natural scroll inside sheet if already scrolled down
    if (this.sheet.scrollTop > 4) return;

    this.pointerId = e.pointerId;
    this.startY = e.clientY;
    this.dragStartTime = performance.now();
    this.swipeAmount = 0;
    this.isDragging = true;
    this.sheet.setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging || e.pointerId !== this.pointerId) return;
    const rawDelta = e.clientY - this.startY;

    // Damping at top boundary: upward drag has strong friction instead of hard wall
    if (rawDelta < 0) {
      this.swipeAmount = rawDelta * 0.2;
    } else {
      this.swipeAmount = rawDelta;
    }

    this.sheet.style.transform = `translateY(${this.swipeAmount}px)`;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isDragging || e.pointerId !== this.pointerId) return;
    if (this.sheet.hasPointerCapture(e.pointerId)) {
      this.sheet.releasePointerCapture(e.pointerId);
    }
    this.isDragging = false;
    this.pointerId = null;

    const elapsed = Math.max(1, performance.now() - this.dragStartTime);
    const velocity = this.swipeAmount / elapsed;

    if (this.swipeAmount >= 95 || velocity > 0.11) {
      this.close(this.swipeAmount);
    } else {
      this.sheet.animate(
        [{ transform: this.sheet.style.transform }, { transform: 'translateY(0px)' }],
        { duration: 220, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
      );
      this.sheet.style.transform = '';
    }
  };

  public open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.onOpenEffect?.();

    this.triggerEl.classList.add('is-opened');
    this.backdrop.setAttribute('aria-hidden', 'false');
    this.backdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    this.activeAnim?.cancel();
    this.sheet.style.transform = '';

    if (this.reducedMotion) {
      this.sheet.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 200,
        easing: 'ease',
      });
      this.closeBtn.focus({ preventScroll: true });
      return;
    }

    this.scrim.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 340,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      fill: 'forwards',
    });

    // Brief 90ms delay lets the 3D envelope flap flip open visibly first
    this.activeAnim = this.sheet.animate(
      [
        {
          opacity: 0.35,
          clipPath: 'inset(100% 0 0 0 round 18px)',
          transform: 'translateY(28px) scale(0.96)',
        },
        {
          opacity: 1,
          clipPath: 'inset(0 0 0 0 round 18px)',
          transform: 'translateY(0px) scale(1)',
        },
      ],
      {
        duration: 420,
        delay: 90,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
        fill: 'both',
      },
    );
    this.activeAnim.onfinish = () => {
      this.activeAnim?.cancel();
      this.activeAnim = null;
    };

    this.closeBtn.focus({ preventScroll: true });
  }

  public close(fromOffsetY = 0): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.activeAnim?.cancel();

    const finalize = () => {
      if (this.isOpen) return;
      this.triggerEl.classList.remove('is-opened');
      this.backdrop.classList.remove('is-open');
      this.backdrop.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      this.sheet.style.transform = '';
      this.triggerEl.focus({ preventScroll: true });
    };

    if (this.reducedMotion) {
      const anim = this.sheet.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 160,
        easing: 'ease',
      });
      anim.onfinish = finalize;
      return;
    }

    this.scrim.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 210,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      fill: 'forwards',
    });

    this.activeAnim = this.sheet.animate(
      [
        {
          opacity: 1,
          transform: `translateY(${fromOffsetY}px) scale(1)`,
        },
        {
          opacity: 0,
          transform: 'translateY(36px) scale(0.96)',
        },
      ],
      {
        duration: 230,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        fill: 'forwards',
      },
    );
    this.activeAnim.onfinish = finalize;
  }
}
