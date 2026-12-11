# Design Elements — Air Jordan Interactive Exhibit

A summary of the visual, typographic, layout, 3D staging, and motion design elements defined in `index.html`, `css/style.css`, `js/main.js`, `js/shoeViewer.js`, and `js/shoes.json`.

---

## 1. Visual Theme & Color Palette

The site uses a dark, minimal "museum exhibit" aesthetic with high-contrast off-white typography, subtle borders, soft radial spotlights, and per-sneaker accent colors.

### Core CSS Tokens (`css/style.css`)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-page` | `#0a0a0d` | Main page and section background |
| `--bg-stage` | `#121218` | Stage surface token (used in dark overlays/cards) |
| `--text-primary` | `#f4f3ef` | Headlines, years, primary copy, button text |
| `--text-secondary` | `#a4a4ae` | Eyebrows, subtitles, descriptions, hints |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | Section divider lines |
| `--accent-color` | `#ce1126` (default) | Progress bar fill, meta divider, colourway title, loader/error accents |

### Background Spotlights & Surfaces
- **Hero background:** `radial-gradient(circle at 50% 45%, #171720 0%, #0a0a0d 70%)`
- **3D Stage glow:** `radial-gradient(circle at 50% 52%, rgba(255, 255, 255, 0.065) 0%, rgba(255, 255, 255, 0.02) 45%, transparent 74%)`
- **Closing section background:** `radial-gradient(circle at 50% 60%, #15151d 0%, #0a0a0d 70%)`

### Per-Shoe Accent Colors (`js/shoes.json`)
Each section overrides `--accent-color` dynamically and tints the 3D accent rim light:
- **01 — Air Jordan 1 ("Chicago", 1985):** `#CE1126` (`isDarkUpper: false`)
- **02 — Air Jordan 3 ("Black Cement", 1988):** `#A2A6AD` (`isDarkUpper: true`)
- **03 — Air Jordan 4 ("Bred", 1989):** `#D62828` (`isDarkUpper: true`)
- **04 — Air Jordan 5 ("Fire Red", 1990):** `#EF3E36` (`isDarkUpper: false`)
- **05 — Air Jordan 6 ("White Infrared", 1991):** `#FF3B5C` (`isDarkUpper: false`)
- **06 — Air Jordan 11 ("Bred", 1996):** `#C8102E` (`isDarkUpper: true`)

---

## 2. Typography

### Font Stacks
- **Display (`--font-display`):** `"Barlow Condensed", "DIN Condensed", "Arial Narrow", sans-serif` (Google Fonts weights `600`, `700`, `800` loaded in `index.html`)
- **Body (`--font-body`):** `"Futura", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (`Inter` weights `400`, `500`, `600` are also linked in `index.html`)

### Type Hierarchy & Styling
- **Hero Title (`.hero-title`):** `clamp(4.25rem, 13vw, 10rem)`, weight `800`, line-height `0.92`, uppercase (contains the responsive logo image)
- **Closing Title (`.closing-title`):** `clamp(2.75rem, 6vw, 5rem)`, weight `800`, line-height `0.96`, uppercase
- **Shoe Name (`.shoe-name`):** `clamp(2.75rem, 5.4vw, 4.75rem)` desktop / `clamp(2.2rem, 9vw, 3rem)` mobile, weight `800`, line-height `0.95`, uppercase
- **Shoe Colourway (`.shoe-colourway`):** `clamp(1.35rem, 2.2vw, 1.9rem)` desktop / `1.2rem` mobile, weight `600`, uppercase, colored with `--accent-color`
- **Eyebrows & Metadata (`.hero-eyebrow`, `.closing-eyebrow`, `.shoe-index`, `.shoe-year`):** Small (`0.78rem–0.85rem`), uppercase, wide letter-spacing (`0.16em–0.28em`)
- **Body Copy (`.hero-subtitle`, `.shoe-description`, `.closing-body`):** Fluid sizing (`~0.94rem–1.25rem`), line-height `1.6–1.75`, constrained measure (`40ch` hero subtitle, `44ch` shoe description, `44rem` closing container)

---

## 3. Page Structure & Responsive Layout

1. **Hero Section (`#hero`, `.hero`)**
   - Full-viewport height (`100vh` / `100svh`), vertically and horizontally centered flex column.
   - Contains year eyebrow (`1985 — 1996`), responsive logo image (`width: min(76vw, 540px)`), one-line subtitle, and a bottom-pinned scroll cue.
2. **Shoe Exhibit Sections (`#shoes-container`, `.shoe-section`)**
   - Six full-viewport sections (`100vh` / `100svh`, `min-height: 620px`) dynamically built from `js/shoes.json`.
   - **Desktop (`> 900px`):** Side-by-side flex row inside `max-width: 1440px`:
     - **Left column (`.shoe-model-col`, 60% width):** Vertical progress bar on the far left + rounded (`12px`) 3D canvas stage.
     - **Right column (`.shoe-info-col`, 40% width):** Index/year meta row, sneaker title, colourway, and story description.
   - **Mobile (`<= 900px`):** Stacked vertical column (`min-height: 640px`), placing the 3D model column on top (`max-height: 52%`, `min-height: 220px`) with the progress bar kept on the model's left, and the text column below.
3. **Closing Legacy Footer (`#legacy`, `.closing`)**
   - `75vh` centered layout with eyebrow, headline, summary paragraph, and a pill-shaped "Back to top" button.

---

## 4. UI Components

- **Scroll Cue (`.scroll-cue`):** Uppercase `"scroll to explore"` label above a `1px × 2.75rem` vertical gradient line with a pulsing animation (`cuePulse`).
- **Vertical Scroll Progress Bar (`.progress-track` / `.progress-fill`):** A `3px` pill track (`rgba(255, 255, 255, 0.12)`) filled top-to-bottom via `scaleY(0..1)` in `--accent-color`.
- **Metadata Row (`.shoe-meta`):** Displays `01 / 06` index, a `2rem × 1px` accent divider line, and the release year.
- **Drag Hint Pill (`.drag-hint`):** Semi-transparent rounded pill (`Drag to rotate`) centered at the bottom of the 3D stage; canvas uses `grab` / `grabbing` cursors and `touch-action: pan-y`.
- **Loading Overlay (`.loader-overlay`):** Translucent backdrop (`rgba(10, 10, 13, 0.72)`) with a `28px` spinning ring (top border in `--accent-color`) and live download percentage text.
- **Error Placeholder (`.error-placeholder`):** Dashed-border fallback card (`rgba(18, 18, 24, 0.85)`) with an accent `"Model Unavailable"` badge, shoe title, and fallback message.
- **Back to Top Button (`.back-to-top`):** Pill button (`border-radius: 999px`) with `1px` subtle white border that brightens and fills slightly on hover.

---

## 5. 3D Stage & Lighting (`js/shoeViewer.js`)

- **Renderer & Tone Mapping:** Transparent WebGL canvas (`antialias: true`), pixel ratio capped at `2`, `SRGBColorSpace`, `ACESFilmicToneMapping` (exposure `1.15` for dark uppers, `1.05` otherwise), and `PCFSoftShadowMap`.
- **Environment:** Procedural `RoomEnvironment` via `PMREMGenerator` (`environmentIntensity: 0.65` for dark uppers, `0.48` for lighter uppers).
- **Studio & Rim Lighting (6 Lights):**
  - `HemisphereLight` (`#f6f6fa` sky / `#16161e` ground)
  - Shadow-casting `DirectionalLight` key light (`1024×1024` shadow map)
  - Cool `DirectionalLight` fill (`#dce6ff`)
  - Cool rear rim light (`#eef4ff`)
  - Accent-colored rear rim light (uses each shoe's `accentColor`)
  - Overhead rear rim light (`#ffffff`)
- **Model Framing & Grounding:** Each `.glb` model is auto-scaled to `2.4` units max dimension, auto-centered at `(0, 0, 0)`, rotated to an initial yaw of `-0.22π`, and grounded over a `ShadowMaterial` plane plus a soft procedural radial contact shadow (`256×256` canvas texture).
- **Camera & Controls:** `PerspectiveCamera` (`35°` FOV, auto-pulls back on narrow viewports where `aspect < 1.1`) paired with `OrbitControls` (zoom and pan disabled so page scrolling is never trapped; polar angle clamped between `0.2π` and `0.62π`; damping `0.06`).

---

## 6. Motion, Scroll & Accessibility

- **Hero Entrance:** GSAP staggered fade-up (`y: 24`, `opacity: 0`, `duration: 0.9`, `stagger: 0.12`, `power3.out`).
- **Scroll Pinning & Scrubbing:** Each shoe section pins for `+=130%` scroll distance (`scrub: 0.6`), filling the vertical progress bar and smoothly interpolating the 3D shoe through a full `360°` (`2π`) horizontal rotation.
- **Info Column Reveal:** Text elements stagger in (`y: 28`, `opacity: 0`, `duration: 0.75`, `stagger: 0.09`) when a section reaches `top 72%`, reversing on scroll back.
- **Performance Optimizations:** `IntersectionObserver` preloads `.glb` files `900px` before entering the viewport and pauses the WebGL `requestAnimationFrame` loop when offscreen.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Disables GSAP hero/text entrance animations, disables ScrollTrigger pinning and scroll-driven 3D rotation, disables `OrbitControls` damping, stops the hero scroll-cue pulse, slows the loader spinner to `1.8s`, and removes CSS hover/overlay transitions.
