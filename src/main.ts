import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';

import { SITE_CONTENT } from './data/content';
import { MusicBox } from './audio/musicBox';
import { SkyEffectsCanvas } from './canvas/snowAndStars';
import { TreeRenderer } from './canvas/treeRenderer';
import { initCountdown } from './ui/countdown';
import { renderTreeOrnaments } from './ui/treeOrnaments';
import { PhotoLightbox } from './ui/lightbox';
import { LetterModal } from './ui/letterModal';
import { Scene3DController } from './ui/globe3d';
import { CuteTooltipManager } from './ui/tooltips';
import { ManorHouseUI } from './ui/manorHouse';

function bootstrap(): void {
  const nameEl = document.getElementById('recipient-name');
  const subtitleEl = document.getElementById('hero-subtitle');
  if (nameEl) nameEl.textContent = SITE_CONTENT.recipientName;
  if (subtitleEl) subtitleEl.textContent = SITE_CONTENT.subtitle;

  // 1. Countdown clock
  const countdownPill = document.getElementById('countdown-pill')!;
  const countdownLabel = document.getElementById('countdown-label')!;
  const countdownValue = document.getElementById('countdown-value')!;
  initCountdown(countdownLabel, countdownValue, countdownPill);

  // 2. Emil-style instant-subsequent cute tooltips
  const tooltipEl = document.getElementById('cute-tooltip')!;
  new CuteTooltipManager(tooltipEl);

  // 3. Web Audio Music Box (0KB audio bundle)
  const musicToggleBtn = document.getElementById('music-toggle-btn') as HTMLButtonElement;
  const musicToggleLabel = document.getElementById('music-toggle-label')!;
  const musicNextBtn = document.getElementById('music-next-btn') as HTMLButtonElement;

  const musicBox = new MusicBox((playing, tuneTitle) => {
    musicToggleBtn.setAttribute('aria-pressed', String(playing));
    const shortTitle =
      tuneTitle === 'We Wish You a Merry Christmas' ? 'Merry Christmas' : tuneTitle;
    musicToggleLabel.textContent = playing ? `Đang phát: ${shortTitle}` : 'Nhạc: Đã tắt';
  });

  const handleFirstGesture = () => {
    musicBox.startOnFirstGesture();
    window.removeEventListener('pointerdown', handleFirstGesture);
  };
  window.addEventListener('pointerdown', handleFirstGesture, { passive: true });

  musicToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    musicBox.toggle();
  });

  musicNextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    musicBox.nextTune();
  });

  // 4. Canvas Twilight-Aurora Sky + Shooting Stars + Standalone Corner Christmas Tree
  const skyCanvas = document.getElementById('sky-canvas') as HTMLCanvasElement;
  const treeCanvas = document.getElementById('tree-canvas') as HTMLCanvasElement;

  const skyEffects = new SkyEffectsCanvas(skyCanvas);
  const treeRenderer = new TreeRenderer(treeCanvas);

  // Tap empty sky to summon a shooting star ✨
  window.addEventListener(
    'pointerdown',
    (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          'button, .manor-house, .corner-tree-wrap, .lightbox-panel, .letter-sheet, .control-dock, .hero-header',
        )
      ) {
        return;
      }
      if (e.clientY < window.innerHeight * 0.65) {
        skyEffects.spawnShootingStar(e.clientX, e.clientY);
        musicBox.playChime(1760);
      }
    },
    { passive: true },
  );

  // 5. 3-Story Advent Manor House (4 Generations inside + 5 Interactive Advent Windows)
  const manorHouseEl = document.getElementById('manor-house')!;
  const manorHouse = new ManorHouseUI(
    manorHouseEl,
    SITE_CONTENT.coupleStories,
    SITE_CONTENT.adventSurprises,
    (x, y, freq) => {
      musicBox.playChime(freq);
      skyEffects.spawnStardust(x, y, 12);
    },
  );

  // 6. 3D Parallax Scene Controller (Manor + Corner Tree + 6 Photo Ornaments)
  const manorTiltWrap = document.getElementById('manor-tilt-wrap')!;
  const cornerTreeWrap = document.getElementById('corner-tree-wrap')!;
  const ornamentsLayer = document.getElementById('ornaments-layer')!;
  new Scene3DController(manorTiltWrap, cornerTreeWrap, ornamentsLayer);

  // 7. Interactive Tree Ornaments (6 photos) + Origin-Aware 3D Lightbox
  let ornamentEls: HTMLElement[] = [];

  const lightbox = new PhotoLightbox(
    SITE_CONTENT.memories,
    (idx) => ornamentEls[idx],
    () => musicBox.playChime(1174.66),
  );

  ornamentEls = renderTreeOrnaments(ornamentsLayer, SITE_CONTENT.memories, (idx, triggerEl) => {
    musicBox.playChime(987.77);
    const rect = triggerEl.getBoundingClientRect();
    skyEffects.spawnStardust(rect.left + rect.width / 2, rect.top + rect.height / 2, 10);
    lightbox.open(idx, triggerEl);
  });

  // 8. 3D Wax-Sealed Love Letter Modal
  const envelopeTrigger = document.getElementById('envelope-trigger')!;
  new LetterModal(SITE_CONTENT.letter, envelopeTrigger, () => {
    musicBox.playCelebrationArpeggio();
    const rect = envelopeTrigger.getBoundingClientRect();
    skyEffects.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 42);
  });

  // 9. Snow Squall ("Gọi bão tuyết"), Aurora Night Toggle, Star & Gift Fireworks
  const squallBtn = document.getElementById('shake-globe-btn') as HTMLButtonElement;
  const celebrateBtn = document.getElementById('celebrate-btn') as HTMLButtonElement;
  const celebrateIcon = document.getElementById('celebrate-icon')!;
  const celebrateLabel = document.getElementById('celebrate-label')!;
  const starBtn = document.getElementById('tree-star-btn') as HTMLButtonElement;
  const giftBurstBtn = document.getElementById('gift-burst-btn') as HTMLButtonElement;

  const triggerFireworks = (originX?: number, originY?: number) => {
    treeRenderer.triggerStarPulse();
    musicBox.playCelebrationArpeggio();
    const starPos = treeRenderer.getStarViewportPosition();
    skyEffects.spawnGrandFireworks(originX ?? starPos.x, originY ?? starPos.y);
  };

  squallBtn.addEventListener('click', () => {
    skyEffects.triggerSnowSquall();
    cornerTreeWrap.classList.remove('is-swaying');
    void cornerTreeWrap.offsetWidth;
    cornerTreeWrap.classList.add('is-swaying');
    musicBox.playChime(1567.98);
  });

  celebrateBtn.addEventListener('click', () => {
    const isAuroraNight = skyEffects.toggleAuroraNight();
    manorHouse.setAuroraMode(isAuroraNight);
    treeRenderer.setMode(isAuroraNight ? 'aurora' : 'warm-gold');
    celebrateBtn.setAttribute('aria-pressed', String(isAuroraNight));
    celebrateIcon.textContent = isAuroraNight ? '✨' : '🌌';
    celebrateLabel.textContent = isAuroraNight ? 'Thắp sáng Noel' : 'Ngắm cực quang';
    celebrateBtn.dataset.tooltip = isAuroraNight
      ? 'Bật sáng lại cả ngôi nhà Noel ✨'
      : 'Tắt bớt đèn phố để ngắm cực quang & ánh lửa ấm nè 🌌';

    celebrateLabel.animate(
      [
        { opacity: 0.65, filter: 'blur(2px)' },
        { opacity: 1, filter: 'blur(0px)' },
      ],
      { duration: 200, easing: 'ease' },
    );

    musicBox.playChime(isAuroraNight ? 1046.5 : 1318.5);
  });

  starBtn.addEventListener('click', () => {
    const starPos = treeRenderer.getStarViewportPosition();
    triggerFireworks(starPos.x, starPos.y);
  });

  giftBurstBtn.addEventListener('click', () => {
    const rect = giftBurstBtn.getBoundingClientRect();
    triggerFireworks(rect.left + rect.width / 2, rect.top + rect.height / 2);
  });
}

bootstrap();
