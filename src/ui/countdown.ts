/**
 * Live countdown to Christmas (Dec 25 00:00) and New Year (Jan 1 00:00).
 * Updates every second with tabular numerals and switches to celebration mode on Dec 25.
 */

export function initCountdown(
  labelEl: HTMLElement,
  valueEl: HTMLElement,
  pillEl: HTMLElement,
): () => void {
  const pad = (n: number) => String(n).padStart(2, '0');

  const update = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed (11 = Dec)
    const date = now.getDate();

    // Christmas Day celebration (Dec 25)
    if (month === 11 && date === 25) {
      labelEl.textContent = 'Giáng Sinh 25/12';
      valueEl.textContent = 'Merry Christmas ✨';
      pillEl.dataset.celebrating = 'true';
      return;
    }

    // New Year Day celebration (Jan 1)
    if (month === 0 && date === 1) {
      labelEl.textContent = `Chào ${year}`;
      valueEl.textContent = 'Happy New Year ✨';
      pillEl.dataset.celebrating = 'true';
      return;
    }

    pillEl.dataset.celebrating = 'false';

    let target: Date;
    if (month === 11 && date > 25) {
      labelEl.textContent = `Đếm ngược Năm Mới ${year + 1}`;
      target = new Date(year + 1, 0, 1, 0, 0, 0, 0);
    } else {
      const targetYear = month === 11 && date === 25 ? year + 1 : year;
      labelEl.textContent = 'Đếm ngược Giáng Sinh';
      target = new Date(targetYear, 11, 25, 0, 0, 0, 0);
    }

    const diffMs = Math.max(0, target.getTime() - now.getTime());
    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    valueEl.textContent =
      days > 0
        ? `${days} ngày ${pad(hours)}:${pad(mins)}:${pad(secs)}`
        : `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  };

  update();
  const id = window.setInterval(update, 1000);
  return () => window.clearInterval(id);
}
