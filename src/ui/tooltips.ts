/**
 * Emil Kowalski style Tooltip Manager:
 * - Initial hover waits 320ms to prevent accidental popups
 * - Subsequent adjacent tooltips open immediately (data-instant="true", 0ms transition)
 * - Origin-aware transform-origin anchored toward the trigger
 * - Also exposes `flashForElement()` so touch/mobile taps on the 4 couples show their story cleanly
 */

export class CuteTooltipManager {
  private tooltipEl: HTMLElement;
  private openTimer: number | null = null;
  private graceTimer: number | null = null;
  private autoHideTimer: number | null = null;
  private isWarm = false;
  private currentTrigger: HTMLElement | null = null;
  private canHover = false;

  constructor(tooltipEl: HTMLElement) {
    this.tooltipEl = tooltipEl;
    this.canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    this.bindEvents();
  }

  private bindEvents(): void {
    if (this.canHover) {
      document.addEventListener('pointerover', (e) => {
        const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tooltip]');
        if (!target || target === this.currentTrigger) return;
        this.scheduleShow(target);
      });

      document.addEventListener('pointerout', (e) => {
        if (!this.currentTrigger) return;
        const related = (e.relatedTarget as HTMLElement | null)?.closest<HTMLElement>('[data-tooltip]');
        if (related === this.currentTrigger) return;
        if (!this.currentTrigger.contains(e.relatedTarget as Node | null)) {
          this.hide();
        }
      });
    }

    document.addEventListener('pointerdown', (e) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('.couple-hotspot');
      if (!target) {
        this.hide(true);
      }
    });
    window.addEventListener('scroll', () => this.hide(true), { passive: true });
    window.addEventListener('resize', () => this.hide(true), { passive: true });
  }

  /**
   * Explicitly shows the tooltip above an element (useful for mobile taps on couple stories).
   */
  public flashForElement(trigger: HTMLElement, text: string, durationMs = 3800): void {
    if (this.autoHideTimer !== null) {
      window.clearTimeout(this.autoHideTimer);
    }
    this.currentTrigger = trigger;
    this.show(trigger, text, false);
    this.autoHideTimer = window.setTimeout(() => {
      this.hide(true);
    }, durationMs);
  }

  private scheduleShow(trigger: HTMLElement): void {
    if (this.openTimer !== null) {
      window.clearTimeout(this.openTimer);
      this.openTimer = null;
    }
    if (this.graceTimer !== null) {
      window.clearTimeout(this.graceTimer);
      this.graceTimer = null;
    }
    if (this.autoHideTimer !== null) {
      window.clearTimeout(this.autoHideTimer);
      this.autoHideTimer = null;
    }

    this.currentTrigger = trigger;
    const text = trigger.dataset.tooltip;
    if (!text) return;

    if (this.isWarm) {
      this.show(trigger, text, true);
    } else {
      this.openTimer = window.setTimeout(() => {
        if (this.currentTrigger === trigger) {
          this.show(trigger, text, false);
        }
      }, 320);
    }
  }

  private show(trigger: HTMLElement, text: string, instant: boolean): void {
    this.isWarm = true;
    this.tooltipEl.textContent = text;
    this.tooltipEl.dataset.instant = instant ? 'true' : 'false';
    this.tooltipEl.setAttribute('aria-hidden', 'false');

    const rect = trigger.getBoundingClientRect();
    this.tooltipEl.style.left = '0px';
    this.tooltipEl.style.top = '0px';
    this.tooltipEl.dataset.open = 'true';

    const tipRect = this.tooltipEl.getBoundingClientRect();
    const gap = 10;
    const placeBelow = rect.top - tipRect.height - gap < 12;

    const rawLeft = rect.left + rect.width / 2 - tipRect.width / 2;
    const clampedLeft = Math.max(10, Math.min(window.innerWidth - tipRect.width - 10, rawLeft));
    const top = placeBelow ? rect.bottom + gap : rect.top - tipRect.height - gap;

    this.tooltipEl.style.left = `${clampedLeft}px`;
    this.tooltipEl.style.top = `${top}px`;
    this.tooltipEl.style.setProperty(
      '--transform-origin',
      placeBelow ? 'top center' : 'bottom center',
    );
  }

  private hide(immediate = false): void {
    if (this.openTimer !== null) {
      window.clearTimeout(this.openTimer);
      this.openTimer = null;
    }
    if (this.autoHideTimer !== null) {
      window.clearTimeout(this.autoHideTimer);
      this.autoHideTimer = null;
    }
    this.currentTrigger = null;
    this.tooltipEl.dataset.open = 'false';
    this.tooltipEl.setAttribute('aria-hidden', 'true');

    if (immediate) {
      this.isWarm = false;
      return;
    }

    if (this.graceTimer !== null) {
      window.clearTimeout(this.graceTimer);
    }
    this.graceTimer = window.setTimeout(() => {
      this.isWarm = false;
    }, 600);
  }
}
