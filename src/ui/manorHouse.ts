import type { AdventSurprise } from '../data/content';

/**
 * Renders the Festive 3-Story Vector European Advent Manor House:
 * - Snow-covered pediment gable with lush wreath, twinkling pine & fairy-light garlands
 * - Warm arched mullioned windows with pine arch bows, snow sills, hanging stocking & glowing facade snowflake
 * - 5 Interactive Numbered Advent Windows (04, 12, 18, 24, 25) with 3D hinged shutters
 * - Rich decorative lighting when Aurora Night ("xuống đèn") mode is active
 */
export class ManorHouseUI {
  private root: HTMLElement;
  private adventSurprises: AdventSurprise[];
  private onInteract: (x: number, y: number, freq: number) => void;

  constructor(
    root: HTMLElement,
    adventSurprises: AdventSurprise[],
    onInteract: (x: number, y: number, freq: number) => void,
  ) {
    this.root = root;
    this.adventSurprises = adventSurprises;
    this.onInteract = onInteract;
    this.render();
  }

  public setAuroraMode(active: boolean): void {
    this.root.dataset.aurora = active ? 'true' : 'false';
  }

  private render(): void {
    this.root.innerHTML = `
      <div class="manor-roof-row" aria-hidden="true">
        <div class="manor-eave manor-eave-left">
          ${this.garlandLightsSvg('left')}
        </div>
        <div class="manor-gable">
          <svg class="manor-wreath" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="14" stroke="#1e5c45" stroke-width="7" />
            <circle cx="24" cy="24" r="14" stroke="#2d7a5c" stroke-width="3" stroke-dasharray="3 4" />
            <circle cx="15" cy="18" r="2.3" fill="#d93848" />
            <circle cx="33" cy="20" r="2.3" fill="#ffe084" />
            <circle cx="24" cy="37" r="2.3" fill="#d93848" />
            <circle cx="17" cy="31" r="1.8" fill="#ffe084" />
            <path d="M17 11 L24 16 L31 11 L28 6.5 L24 11 L20 6.5 Z" fill="#c82b3a" />
          </svg>
        </div>
        <div class="manor-eave manor-eave-right">
          ${this.garlandLightsSvg('right')}
        </div>
      </div>

      <div class="manor-facade">
        <!-- Floor 3 -->
        <div class="manor-floor manor-floor-3">
          <div class="manor-bay">
            ${this.archedFestiveWindow('warm')}
            <span class="deco-shutter">02</span>
            <span class="deco-shutter">03</span>
          </div>
          <div class="manor-bay manor-bay-center">
            <div class="advent-slot" data-advent="04"></div>
            ${this.archedFestiveWindow('hearth')}
            <div class="advent-slot" data-advent="25"></div>
          </div>
          <div class="manor-bay">
            <span class="deco-shutter">06</span>
            ${this.archedFestiveWindow('warm')}
            <span class="deco-shutter">08</span>
          </div>
        </div>

        <div class="manor-cornice" aria-hidden="true">
          ${this.stringLightsHtml(16)}
        </div>

        <!-- Floor 2 -->
        <div class="manor-floor manor-floor-2">
          <div class="manor-bay">
            <span class="deco-shutter">11</span>
            <div class="advent-slot" data-advent="12"></div>
            ${this.archedFestiveWindow('tree')}
          </div>
          <div class="manor-bay manor-bay-center">
            <span class="manor-stocking" aria-hidden="true">🧦</span>
            ${this.archedFestiveWindow('hearth')}
            <span class="deco-shutter">14</span>
          </div>
          <div class="manor-bay">
            <span class="deco-shutter">15</span>
            <div class="advent-slot" data-advent="18"></div>
            <span class="manor-snowflake-ornament" aria-hidden="true">❄️</span>
          </div>
        </div>

        <div class="manor-cornice" aria-hidden="true">
          ${this.stringLightsHtml(16)}
        </div>

        <!-- Floor 1 -->
        <div class="manor-floor manor-floor-1">
          <div class="manor-bay">
            ${this.archedFestiveWindow('hearth')}
            <span class="deco-shutter">19</span>
            <span class="deco-shutter">20</span>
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
            ${this.archedFestiveWindow('warm')}
            <span class="deco-shutter">26</span>
          </div>
        </div>
      </div>
    `;

    this.mountAdventWindows();
  }

  private garlandLightsSvg(side: string): string {
    return `
      <svg class="manor-garland-svg" viewBox="0 0 120 22" preserveAspectRatio="none">
        <path d="M2 4 Q30 18 60 5 Q90 18 118 4" stroke="#185942" stroke-width="5.5" stroke-linecap="round" fill="none" />
        <circle class="g-bulb b1" cx="14" cy="9" r="2.5" data-side="${side}" />
        <circle class="g-bulb b2" cx="30" cy="12" r="2.7" />
        <circle class="g-bulb b3" cx="46" cy="9" r="2.4" />
        <circle class="g-bulb b1" cx="74" cy="9" r="2.5" />
        <circle class="g-bulb b2" cx="90" cy="12" r="2.7" />
        <circle class="g-bulb b3" cx="106" cy="9" r="2.4" />
      </svg>
    `;
  }

  private stringLightsHtml(count: number): string {
    const bulbs = Array.from({ length: count }, (_, i) => {
      const cls = `cornice-bulb cb-${(i % 3) + 1}`;
      return `<i class="${cls}"></i>`;
    }).join('');
    return `<span class="cornice-lights">${bulbs}</span>`;
  }

  private archedFestiveWindow(variant: 'warm' | 'hearth' | 'tree'): string {
    const inner =
      variant === 'tree'
        ? `<span class="mini-indoor-tree"></span>`
        : variant === 'hearth'
          ? `<span class="mini-indoor-candle"></span>`
          : '';
    return `
      <div class="festive-arch-win is-${variant}" aria-hidden="true">
        <span class="festive-arch-wreath"></span>
        <span class="festive-glass">
          ${inner}
          <span class="win-mullion-v"></span>
          <span class="win-mullion-h"></span>
        </span>
      </div>
    `;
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
}
