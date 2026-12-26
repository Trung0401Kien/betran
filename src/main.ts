import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';

import { SITE_CONTENT } from './data/content';
import { MusicBox } from './audio/musicBox';
import { SkyEffectsCanvas, type CoupleAnchor } from './canvas/snowAndStars';
import { TreeRenderer } from './canvas/treeRenderer';
import { initCountdown } from './ui/countdown';
import { renderTreeOrnaments } from './ui/treeOrnaments';
import { PhotoLightbox } from './ui/lightbox';
import { LetterModal } from './ui/letterModal';
import { GlobeShakeController } from './ui/globePhysics';
import { Globe3DController } from './ui/globe3d';
import { CuteTooltipManager } from './ui/tooltips';

function bootstrap(): void {
  // Populate hero text from editable content config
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
      tuneTitle === 'We Wish You a Merry Christmas'
        ? 'Merry Christmas'
        : tuneTitle;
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

  // 4. Canvas atmospheric snow/mountains/village/Santa/4-couples & sequential story showcase
  const skyCanvas = document.getElementById('sky-canvas') as HTMLCanvasElement;
  const treeCanvas = document.getElementById('tree-canvas') as HTMLCanvasElement;
  const couplesLayer = document.getElementById('couples-layer')!;

  const stageOrder: Array<CoupleAnchor['id']> = ['childhood', 'youth', 'middle', 'elder'];
  let activeStageIdx = 0;
  let stageTimerId: number | null = null;
  let coupleHotspots: HTMLElement[] = [];

  const applyActiveStage = () => {
    const activeId = stageOrder[activeStageIdx];
    coupleHotspots.forEach((el) => {
      el.dataset.active = el.dataset.stage === activeId ? 'true' : 'false';
    });
  };

  const resetStageCycle = () => {
    if (stageTimerId !== null) {
      window.clearInterval(stageTimerId);
    }
    stageTimerId = window.setInterval(() => {
      if (document.hidden) return;
      activeStageIdx = (activeStageIdx + 1) % stageOrder.length;
      applyActiveStage();
    }, 3000);
  };

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      resetStageCycle();
    }
  });

  const syncCouplesLayer = (anchors: CoupleAnchor[]) => {
    couplesLayer.innerHTML = '';
    coupleHotspots = [];

    anchors.forEach((anchor) => {
      const stage = SITE_CONTENT.coupleStories.find((c) => c.id === anchor.id);
      if (!stage) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'couple-hotspot';
      btn.dataset.stage = stage.id;
      btn.style.left = `${anchor.x}px`;
      btn.style.top = `${anchor.y}px`;
      btn.style.width = `${anchor.width}px`;
      btn.style.height = `${anchor.height}px`;
      btn.setAttribute('aria-label', `${stage.eraLabel}: ${stage.story}`);

      const bubble = document.createElement('span');
      bubble.className = 'couple-story-bubble';
      bubble.textContent = stage.story;
      btn.appendChild(bubble);

      const tag = document.createElement('span');
      tag.className = 'couple-era-tag';
      tag.textContent = stage.eraLabel;
      btn.appendChild(tag);

      const focusStage = (withEffects: boolean) => {
        const idx = stageOrder.indexOf(stage.id);
        if (idx !== -1) {
          activeStageIdx = idx;
          applyActiveStage();
          resetStageCycle();
        }
        if (withEffects) {
          musicBox.playChime(1318.5);
          skyEffects.spawnStardust(anchor.x, anchor.y - 20, 12);
        }
      };

      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') {
          focusStage(false);
        }
      });
      btn.addEventListener('click', () => focusStage(true));

      couplesLayer.appendChild(btn);
      coupleHotspots.push(btn);
    });

    applyActiveStage();
  };

  resetStageCycle();

  const skyEffects = new SkyEffectsCanvas(
    skyCanvas,
    syncCouplesLayer,
    (dx, dy) => {
      couplesLayer.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    },
  );
  syncCouplesLayer(skyEffects.getCoupleAnchors());

  // Tap empty night sky to summon a wish shooting star ✨
  window.addEventListener(
    'pointerdown',
    (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          'button, .globe-assembly, .lightbox-panel, .letter-sheet, .control-dock, .hero-header',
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

  const treeRenderer = new TreeRenderer(treeCanvas);

  // 5. Snow Globe 3D Tilt + Shake Physics (drag globe or press Shake button)
  const globeTiltWrap = document.getElementById('globe-tilt-wrap')!;
  const globeAssembly = document.getElementById('globe-assembly')!;
  const ornamentsLayerEl = document.getElementById('ornaments-layer')!;
  const specularArcEl = document.getElementById('glass-specular-arc');
  const specularDotEl = document.getElementById('glass-specular-dot');
  new Globe3DController(globeTiltWrap, ornamentsLayerEl, specularArcEl, specularDotEl);

  const shakeGlobeBtn = document.getElementById('shake-globe-btn') as HTMLButtonElement;
  const globeShake = new GlobeShakeController(globeAssembly, (intensity) => {
    treeRenderer.shakeSnow(intensity);
  });

  shakeGlobeBtn.addEventListener('click', () => {
    globeShake.triggerShakeButton();
    musicBox.playChime(1567.98);
  });

  // 6. Interactive Tree Ornaments (6 photos) + Origin-Aware Lightbox
  const ornamentsLayer = document.getElementById('ornaments-layer')!;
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

  // 7. Wax-Sealed Love Letter Modal
  const envelopeTrigger = document.getElementById('envelope-trigger')!;
  new LetterModal(SITE_CONTENT.letter, envelopeTrigger, () => {
    musicBox.playCelebrationArpeggio();
    const rect = envelopeTrigger.getBoundingClientRect();
    skyEffects.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 42);
  });

  // 8. Star, Gift Box & Aurora Stargazing Toggle
  const celebrateBtn = document.getElementById('celebrate-btn') as HTMLButtonElement;
  const celebrateIcon = document.getElementById('celebrate-icon')!;
  const celebrateLabel = document.getElementById('celebrate-label')!;
  const starBtn = document.getElementById('tree-star-btn') as HTMLButtonElement;
  const giftBurstBtn = document.getElementById('gift-burst-btn') as HTMLButtonElement;

  const triggerFireworks = (originX?: number, originY?: number) => {
    treeRenderer.triggerStarPulse();
    treeRenderer.shakeSnow(0.95);
    musicBox.playCelebrationArpeggio();
    const starPos = treeRenderer.getStarViewportPosition();
    skyEffects.spawnGrandFireworks(originX ?? starPos.x, originY ?? starPos.y);
  };

  celebrateBtn.addEventListener('click', () => {
    const isAuroraNight = skyEffects.toggleAuroraNight();
    treeRenderer.setMode(isAuroraNight ? 'aurora' : 'warm-gold');
    celebrateBtn.setAttribute('aria-pressed', String(isAuroraNight));
    celebrateIcon.textContent = isAuroraNight ? '✨' : '🌌';
    celebrateLabel.textContent = isAuroraNight ? 'Thắp sáng Noel' : 'Ngắm cực quang';
    celebrateBtn.dataset.tooltip = isAuroraNight
      ? 'Bật sáng lại cả phố tuyết Giáng Sinh ✨'
      : 'Tắt bớt đèn phố để ngắm cực quang & ánh lửa ấm nè 🌌';

    // Subtle blur(2px) crossfade on state switch per emil-design-eng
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
