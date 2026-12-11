import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createShoeViewer } from './shoeViewer.js';
import { HOTSPOTS } from './hotspots.js';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDevMode = new URLSearchParams(window.location.search).get('dev') === '1';
const shoesContainer = document.getElementById('shoes-container');

function getContrastInk(hex) {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return '#f4f3ef';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.179 ? '#0a0a0d' : '#f4f3ef';
}

function createDevPickerHud() {
  const panel = document.createElement('aside');
  panel.className = 'dev-picker';
  panel.setAttribute('aria-label', 'Developer coordinate picker');
  panel.innerHTML = `
    <div class="dev-picker-header">
      <span class="dev-picker-badge">Dev Mode (?dev=1)</span>
      <div class="dev-picker-controls">
        <button type="button" class="dev-picker-btn" data-action="zoom-in" title="Zoom in">+</button>
        <button type="button" class="dev-picker-btn" data-action="zoom-out" title="Zoom out">&minus;</button>
        <button type="button" class="dev-picker-btn" data-action="reset" title="Reset camera">Reset</button>
      </div>
    </div>
    <p class="dev-picker-status">Rotate/zoom a shoe and click any part to pick its local coordinates.</p>
    <pre class="dev-picker-output">No point picked yet.</pre>
    <button type="button" class="dev-picker-btn" data-action="copy" disabled>Copy coordinates</button>
  `;

  document.body.appendChild(panel);

  const statusEl = panel.querySelector('.dev-picker-status');
  const outputEl = panel.querySelector('.dev-picker-output');
  const copyBtn = panel.querySelector('[data-action="copy"]');
  let activeViewer = null;
  let lastSnippet = '';

  panel.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'zoom-in' && activeViewer) {
      activeViewer.zoomBy(0.8);
    } else if (action === 'zoom-out' && activeViewer) {
      activeViewer.zoomBy(1.25);
    } else if (action === 'reset' && activeViewer) {
      activeViewer.resetView();
    } else if (action === 'copy' && lastSnippet) {
      try {
        await navigator.clipboard.writeText(lastSnippet);
        copyBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyBtn.textContent = 'Copy coordinates';
        }, 1400);
      } catch (err) {
        console.warn('Clipboard copy failed:', err);
      }
    }
  });

  return {
    setActiveViewer(viewer) {
      activeViewer = viewer;
    },
    showPick(payload, viewer) {
      activeViewer = viewer;
      const snippet = [
        `position: { x: ${payload.position.x}, y: ${payload.position.y}, z: ${payload.position.z} },`,
        `cameraPosition: { x: ${payload.cameraPosition.x}, y: ${payload.cameraPosition.y}, z: ${payload.cameraPosition.z} },`,
        `cameraTarget: { x: ${payload.cameraTarget.x}, y: ${payload.cameraTarget.y}, z: ${payload.cameraTarget.z} },`,
      ].join('\n');

      lastSnippet = snippet;
      statusEl.textContent = `Picked on ${payload.shoeId} (logged to console):`;
      outputEl.textContent = snippet;
      copyBtn.disabled = false;
    },
  };
}

/**
 * Build the DOM markup for a single shoe exhibit section.
 */
function createShoeSection(shoe, totalCount) {
  const section = document.createElement('section');
  section.className = 'shoe-section';
  section.id = shoe.id;
  section.style.setProperty('--accent-color', shoe.accentColor);
  section.style.setProperty('--card-ink', getContrastInk(shoe.accentColor));

  section.innerHTML = `
    <div class="shoe-inner">
      <div class="shoe-model-col">
        <div class="progress-track" aria-hidden="true">
          <div class="progress-fill"></div>
        </div>
        <div class="shoe-stage">
          <canvas class="shoe-canvas" aria-label="${shoe.name} 3D model"></canvas>
          <div class="hotspot-layer" hidden></div>
          <div class="drag-hint" aria-hidden="true">Drag to rotate</div>
          <div class="stage-overlay loader-overlay" role="status" aria-live="polite">
            <div class="loader-spinner" aria-hidden="true"></div>
            <p class="loader-text">Loading 3D model</p>
          </div>
          <div class="stage-overlay error-placeholder" hidden>
            <span class="error-badge">Model Unavailable</span>
            <h3 class="error-title">${shoe.name}</h3>
            <p class="error-message">
              Could not load 3D model for ${shoe.colourway}. Scroll to continue exploring.
            </p>
          </div>
        </div>
      </div>

      <div class="shoe-info-col">
        <div class="shoe-meta">
          <span class="shoe-index">${shoe.indexLabel} / 0${totalCount}</span>
          <span class="shoe-meta-divider" aria-hidden="true"></span>
          <span class="shoe-year">${shoe.year}</span>
        </div>
        <h2 class="shoe-name">${shoe.name}</h2>
        <p class="shoe-colourway">${shoe.colourway}</p>
        <p class="shoe-description">${shoe.description}</p>
      </div>
    </div>

    <div
      class="hotspot-card"
      id="${shoe.id}-hotspot-card"
      role="dialog"
      aria-modal="false"
      aria-label="${shoe.name} detail"
      hidden
    >
      <div class="hotspot-card-header">
        <h3 class="hotspot-card-title"></h3>
        <button
          type="button"
          class="hotspot-card-close"
          aria-label="Close hotspot details"
        >&times;</button>
      </div>
      <p class="hotspot-card-body"></p>
    </div>
  `;

  return section;
}

function initHeroAnimation() {
  if (prefersReducedMotion) return;

  gsap.from('.hero-content > *', {
    y: 24,
    opacity: 0,
    duration: 0.9,
    stagger: 0.12,
    ease: 'power3.out',
  });
}

function initShoeSections(shoesData) {
  const devHud = isDevMode ? createDevPickerHud() : null;

  // Observer 1: Lazy-load .glb models ahead of the viewport
  const preloadObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const loadFn = entry.target._loadModel;
          if (loadFn) loadFn();
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '900px 0px' }
  );

  // Observer 2: Pause WebGL animation loop and close any open card when offscreen
  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const setActiveFn = entry.target._setViewerActive;
        if (setActiveFn) setActiveFn(entry.isIntersecting);

        if (entry.isIntersecting && devHud && entry.target._viewer) {
          devHud.setActiveViewer(entry.target._viewer);
        }

        if (!entry.isIntersecting && entry.target._closeHotspot) {
          entry.target._closeHotspot(true);
        }
      });
    },
    { threshold: 0.01 }
  );

  shoesData.forEach((shoe) => {
    const section = createShoeSection(shoe, shoesData.length);
    shoesContainer.appendChild(section);

    const stageEl = section.querySelector('.shoe-stage');
    const canvasEl = section.querySelector('.shoe-canvas');
    const loaderEl = section.querySelector('.loader-overlay');
    const loaderTextEl = section.querySelector('.loader-text');
    const errorEl = section.querySelector('.error-placeholder');
    const hotspotLayerEl = section.querySelector('.hotspot-layer');
    const hotspotCardEl = section.querySelector('.hotspot-card');
    const hotspotCardTitleEl = section.querySelector('.hotspot-card-title');
    const hotspotCardBodyEl = section.querySelector('.hotspot-card-body');
    const hotspotCardCloseEl = section.querySelector('.hotspot-card-close');
    const progressFill = section.querySelector('.progress-fill');
    const infoElements = section.querySelectorAll('.shoe-info-col > *');

    const viewer = createShoeViewer({
      shoeId: shoe.id,
      sectionEl: section,
      stageEl,
      canvasEl,
      loaderEl,
      loaderTextEl,
      errorEl,
      hotspotLayerEl,
      hotspotCardEl,
      hotspotCardTitleEl,
      hotspotCardBodyEl,
      hotspotCardCloseEl,
      hotspots: HOTSPOTS[shoe.id] || [],
      modelPath: shoe.modelPath,
      accentColor: shoe.accentColor,
      isDarkUpper: shoe.isDarkUpper,
      reducedMotion: prefersReducedMotion,
      isDevMode,
      onDevPick: devHud
        ? (payload) => devHud.showPick(payload, viewer)
        : null,
    });

    section._viewer = viewer;
    section._loadModel = viewer.load;
    section._setViewerActive = viewer.setActive;
    section._closeHotspot = viewer.closeHotspot;

    preloadObserver.observe(section);
    visibilityObserver.observe(section);

    // Pin each shoe section, fill its progress bar, and rotate the 3D shoe with scroll
    ScrollTrigger.create({
      trigger: section,
      start: prefersReducedMotion ? 'top 80%' : 'top top',
      end: prefersReducedMotion ? 'bottom 20%' : '+=130%',
      pin: !prefersReducedMotion,
      scrub: prefersReducedMotion ? false : 0.6,
      onUpdate: (self) => {
        progressFill.style.transform = `scaleY(${self.progress})`;
        viewer.setScrollProgress(self.progress);
      },
      onLeave: () => viewer.closeHotspot(false),
      onLeaveBack: () => viewer.closeHotspot(false),
    });

    // Fade and slide text in as the section enters
    if (!prefersReducedMotion) {
      gsap.from(infoElements, {
        y: 28,
        opacity: 0,
        duration: 0.75,
        stagger: 0.09,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 72%',
          toggleActions: 'play none none reverse',
        },
      });
    }
  });

  ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}

async function init() {
  initHeroAnimation();

  try {
    const shoesUrl = new URL('./shoes.json', import.meta.url);
    const response = await fetch(shoesUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const shoesData = await response.json();
    initShoeSections(shoesData);
  } catch (error) {
    console.error('Failed to load shoes.json:', error);
    shoesContainer.innerHTML = `
      <section class="shoe-section" style="height:auto;min-height:40vh;justify-content:center;text-align:center;">
        <div style="max-width:40rem;padding:2rem;">
          <h2 class="shoe-name" style="font-size:2.2rem;">Unable to Load Exhibit Data</h2>
          <p class="shoe-description" style="margin:1rem auto 0;">
            Run <code>npm run dev</code> in the project folder to start Vite and load the 3D sneaker models.
          </p>
        </div>
      </section>
    `;
  }
}

init();
