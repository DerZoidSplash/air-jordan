import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createShoeViewer } from './shoeViewer.js';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shoesContainer = document.getElementById('shoes-container');

/**
 * Build the DOM markup for a single shoe exhibit section.
 */
function createShoeSection(shoe, totalCount) {
  const section = document.createElement('section');
  section.className = 'shoe-section';
  section.id = shoe.id;
  section.style.setProperty('--accent-color', shoe.accentColor);

  section.innerHTML = `
    <div class="shoe-inner">
      <div class="shoe-model-col">
        <div class="progress-track" aria-hidden="true">
          <div class="progress-fill"></div>
        </div>
        <div class="shoe-stage">
          <canvas class="shoe-canvas" aria-label="${shoe.name} 3D model"></canvas>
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

  // Observer 2: Pause WebGL animation loop when a section is offscreen
  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const setActiveFn = entry.target._setViewerActive;
        if (setActiveFn) setActiveFn(entry.isIntersecting);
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
    const progressFill = section.querySelector('.progress-fill');
    const infoElements = section.querySelectorAll('.shoe-info-col > *');

    const viewer = createShoeViewer({
      stageEl,
      canvasEl,
      loaderEl,
      loaderTextEl,
      errorEl,
      modelPath: shoe.modelPath,
      accentColor: shoe.accentColor,
      isDarkUpper: shoe.isDarkUpper,
      reducedMotion: prefersReducedMotion,
    });

    section._loadModel = viewer.load;
    section._setViewerActive = viewer.setActive;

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
