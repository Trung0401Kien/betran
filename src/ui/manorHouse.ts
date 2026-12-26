import type { AdventSurprise, CoupleStage } from '../data/content';

/**
 * Renders the 3-Story Vector European Advent Manor House:
 * - 4 Large Arched Generation Windows (Childhood -> Youth -> Middle -> Elder) inside the same home
 *   with sequential 3s auto-cycling story bubbles
 * - 5 Interactive Numbered Advent Windows (04, 12, 18, 24, 25) with 3D hinged shutters & mini wishes
 * - Decorative masonry bays, snow-covered gable wreath, garlands & candy-cane doorway
 */
export class ManorHouseUI {
  private root: HTMLElement;
  private coupleStories: CoupleStage[];
  private adventSurprises: AdventSurprise[];
  private onInteract: (x: number, y: number, freq: number) => void;

  private stageOrder: Array<CoupleStage['id']> = ['childhood', 'youth', 'middle', 'elder'];
  private activeStageIdx = 0;
  private stageTimerId: number | null = null;
  private genButtons: HTMLElement[] = [];

  constructor(
    root: HTMLElement,
    coupleStories: CoupleStage[],
    adventSurprises: AdventSurprise[],
    onInteract: (x: number, y: number, freq: number) => void,
  ) {
    this.root = root;
    this.coupleStories = coupleStories;
    this.adventSurprises = adventSurprises;
    this.onInteract = onInteract;

    this.render();
    this.resetStageCycle();

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.resetStageCycle();
      }
    });
  }

  public setAuroraMode(active: boolean): void {
    this.root.dataset.aurora = active ? 'true' : 'false';
  }

  private render(): void {
    this.root.innerHTML = `
      <div class="manor-roof-row" aria-hidden="true">
        <div class="manor-eave manor-eave-left">
          <div class="manor-garland"></div>
        </div>
        <div class="manor-gable">
          <svg class="manor-wreath" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="14" stroke="#1e5c45" stroke-width="7" />
            <circle cx="24" cy="24" r="14" stroke="#2d7a5c" stroke-width="3" stroke-dasharray="3 4" />
            <circle cx="15" cy="18" r="2.2" fill="#d93848" />
            <circle cx="33" cy="20" r="2.2" fill="#f6cf73" />
            <circle cx="24" cy="37" r="2.2" fill="#d93848" />
            <path d="M18 11 L24 16 L30 11 L27 7 L24 11 L21 7 Z" fill="#c82b3a" />
          </svg>
        </div>
        <div class="manor-eave manor-eave-right">
          <div class="manor-garland"></div>
        </div>
      </div>

      <div class="manor-facade">
        <!-- Floor 3 -->
        <div class="manor-floor manor-floor-3">
          <div class="manor-bay">
            <div class="gen-slot" data-gen-slot="childhood"></div>
            <span class="deco-shutter">02</span>
            <span class="deco-shutter">03</span>
          </div>
          <div class="manor-bay manor-bay-center">
            <div class="advent-slot" data-advent="04"></div>
            <div class="advent-slot" data-advent="25"></div>
          </div>
          <div class="manor-bay">
            <div class="gen-slot" data-gen-slot="youth"></div>
            <span class="deco-shutter">06</span>
            <span class="deco-shutter">07</span>
          </div>
        </div>

        <div class="manor-cornice" aria-hidden="true"></div>

        <!-- Floor 2 -->
        <div class="manor-floor manor-floor-2">
          <div class="manor-bay">
            <span class="deco-shutter">11</span>
            <div class="advent-slot" data-advent="12"></div>
          </div>
          <div class="manor-bay manor-bay-center">
            <div class="gen-slot" data-gen-slot="middle"></div>
            <span class="deco-shutter">14</span>
          </div>
          <div class="manor-bay">
            <span class="deco-shutter">15</span>
            <span class="deco-shutter">16</span>
            <div class="advent-slot" data-advent="18"></div>
          </div>
        </div>

        <div class="manor-cornice" aria-hidden="true"></div>

        <!-- Floor 1 -->
        <div class="manor-floor manor-floor-1">
          <div class="manor-bay">
            <span class="deco-shutter">19</span>
            <div class="gen-slot" data-gen-slot="elder"></div>
          </div>
          <div class="manor-bay manor-bay-center">
            <div class="manor-door-arch" aria-hidden="true">
              <div class="door-glow"></div>
              <svg class="door-candy-cane" viewBox="0 0 24 36" fill="none">
                <path d="M8 14 C8 6, 18 6, 18 14 L18 33" stroke="#ffffff" stroke-width="5" stroke-linecap="round" />
                <path d="M8 14 C8 6, 18 6, 18 14 L18 33" stroke="#c82b3a" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 5" />
              </svg>
            </div>
            <span class="deco-shutter">23</span>
          </div>
          <div class="manor-bay">
            <div class="advent-slot" data-advent="24"></div>
            <span class="deco-shutter">26</span>
          </div>
        </div>
      </div>
    `;

    this.mountGenerationWindows();
    this.mountAdventWindows();
  }

  private mountGenerationWindows(): void {
    this.genButtons = [];

    this.stageOrder.forEach((stageId, idx) => {
      const slot = this.root.querySelector<HTMLElement>(`[data-gen-slot="${stageId}"]`);
      const stage = this.coupleStories.find((c) => c.id === stageId);
      if (!slot || !stage) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gen-window couple-hotspot';
      btn.dataset.stage = stage.id;
      btn.setAttribute('aria-label', `${stage.eraLabel}: ${stage.story}`);

      btn.innerHTML = `
        <span class="gen-arch-wreath" aria-hidden="true"></span>
        <span class="gen-room-scene" aria-hidden="true">
          ${this.getGenerationInteriorSvg(stage.id)}
        </span>
        <span class="gen-sill-snow" aria-hidden="true"></span>
        <span class="couple-story-bubble">${stage.story}</span>
        <span class="couple-era-tag">${stage.eraLabel}</span>
      `;

      const focusStage = (withEffects: boolean) => {
        this.activeStageIdx = idx;
        this.applyActiveStage();
        this.resetStageCycle();
        if (withEffects) {
          const rect = btn.getBoundingClientRect();
          this.onInteract(rect.left + rect.width / 2, rect.top + rect.height / 2, 1318.5);
        }
      };

      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') {
          focusStage(false);
        }
      });
      btn.addEventListener('click', () => focusStage(true));

      slot.replaceWith(btn);
      this.genButtons.push(btn);
    });

    this.applyActiveStage();
  }

  private mountAdventWindows(): void {
    this.adventSurprises.forEach((item) => {
      const slot = this.root.querySelector<HTMLElement>(`[data-advent="${item.day}"]`);
      if (!slot) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'advent-window';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', `Mở ô cửa số ${item.day}: ${item.message}`);
      btn.dataset.tooltip = `Mở ô số ${item.day} xem điều bất ngờ nha ✨`;

      btn.innerHTML = `
        <span class="advent-interior" aria-hidden="true">
          <span class="advent-icon">${item.icon}</span>
        </span>
        <span class="advent-shutter" aria-hidden="true">${item.day}</span>
        <span class="advent-pop-note" role="status">${item.icon} ${item.message}</span>
      `;

      btn.addEventListener('click', () => {
        const nextOpen = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(nextOpen));
        btn.classList.toggle('is-open', nextOpen);

        const rect = btn.getBoundingClientRect();
        this.onInteract(rect.left + rect.width / 2, rect.top + rect.height / 2, nextOpen ? 1567.98 : 987.77);
      });

      slot.replaceWith(btn);
    });
  }

  private getGenerationInteriorSvg(id: CoupleStage['id']): string {
    if (id === 'childhood') {
      return `
        <svg viewBox="0 0 40 44" fill="none">
          <circle cx="15" cy="27" r="4" fill="#2c2430" />
          <path d="M10 42 C10 34, 20 34, 20 42" fill="#c83745" />
          <circle cx="25" cy="28" r="3.8" fill="#2c2430" />
          <path d="M20 42 C20 35, 30 35, 30 42" fill="#e6a947" />
          <circle cx="20" cy="11" r="4" fill="#fff2b8" opacity="0.8" />
        </svg>
      `;
    }
    if (id === 'youth') {
      return `
        <svg viewBox="0 0 40 44" fill="none">
          <circle cx="15" cy="21" r="4.3" fill="#232b3c" />
          <path d="M9 42 C9 29, 21 29, 21 42" fill="#1d3857" />
          <circle cx="26" cy="22.5" r="4" fill="#232b3c" />
          <path d="M20 42 C20 30, 32 30, 32 42" fill="#c83745" />
          <path d="M19 13 Q20.5 11 22 13 Q20.5 15.5 19 13" fill="#e84d5b" />
        </svg>
      `;
    }
    if (id === 'middle') {
      return `
        <svg viewBox="0 0 40 44" fill="none">
          <circle cx="14" cy="20" r="4.4" fill="#232b3c" />
          <path d="M8 42 C8 28, 20 28, 20 42" fill="#2c445c" />
          <circle cx="25" cy="21.5" r="4.1" fill="#232b3c" />
          <path d="M19 42 C19 29, 31 29, 31 42" fill="#a84b58" />
          <path d="M16 29 Q20 27 23 30" stroke="#2c445c" stroke-width="2.5" stroke-linecap="round" />
        </svg>
      `;
    }
    return `
      <svg viewBox="0 0 40 44" fill="none">
        <rect x="6" y="33" width="28" height="9" rx="2" fill="#6b3d22" />
        <circle cx="14" cy="23" r="4.1" fill="#e5edf7" />
        <path d="M9 36 C9 28, 19 28, 19 36" fill="#3b4d63" />
        <circle cx="26" cy="23.5" r="4" fill="#e5edf7" />
        <path d="M21 36 C21 28, 31 28, 31 36" fill="#b84a54" />
        <circle cx="20" cy="14" r="2.2" fill="#ffe18a" />
      </svg>
    `;
  }

  private applyActiveStage(): void {
    const activeId = this.stageOrder[this.activeStageIdx];
    this.genButtons.forEach((el) => {
      el.dataset.active = el.dataset.stage === activeId ? 'true' : 'false';
    });
  }

  private resetStageCycle(): void {
    if (this.stageTimerId !== null) {
      window.clearInterval(this.stageTimerId);
    }
    this.stageTimerId = window.setInterval(() => {
      if (document.hidden) return;
      this.activeStageIdx = (this.activeStageIdx + 1) % this.stageOrder.length;
      this.applyActiveStage();
    }, 3000);
  }
}
