import type { OrnamentMemory } from '../data/content';

/**
 * Renders the 6 interactive photo Polaroid ornaments on the Christmas tree
 * with non-uniform stagger delays and stores element refs for origin-aware lightbox.
 */
export function renderTreeOrnaments(
  container: HTMLElement,
  memories: OrnamentMemory[],
  onSelect: (index: number, triggerEl: HTMLElement) => void,
): HTMLElement[] {
  container.innerHTML = '';
  const elements: HTMLElement[] = [];

  // Non-uniform stagger delays (35-70ms steps) per choreograph/emil-design-eng
  const staggerMs = [60, 115, 165, 220, 270, 315];

  memories.forEach((memory, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ornament-card';
    btn.style.left = `${memory.xPct}%`;
    btn.style.top = `${memory.yPct}%`;
    btn.style.setProperty('--tilt', `${memory.tiltDeg}deg`);
    btn.style.setProperty('--enter-delay', `${staggerMs[index] ?? index * 55}ms`);
    btn.setAttribute('aria-label', `Xem ảnh kỷ niệm ${index + 1}: ${memory.caption}`);

    const imgWrap = document.createElement('span');
    imgWrap.className = 'ornament-photo-wrap';

    const img = document.createElement('img');
    img.src = memory.src;
    img.alt = memory.alt;
    img.decoding = 'async';
    img.loading = 'eager';
    imgWrap.appendChild(img);

    const label = document.createElement('span');
    label.className = 'ornament-badge';
    label.textContent = `#${index + 1}`;

    btn.appendChild(imgWrap);
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      onSelect(index, btn);
    });

    container.appendChild(btn);
    elements.push(btn);
  });

  return elements;
}
