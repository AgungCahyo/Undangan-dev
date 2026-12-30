/**
 * The Noir — Cinematic Dark Luxury Wedding Invitation Design System
 *
 * Strictly scoped to `.kn-tpl-the-noir`. Zero global selectors, zero cross-template leakage.
 * Color ratio: ~60% Obsidian & Velvet Charcoal, ~30% Warm Ivory & Muted Silver,
 * ~10% Deep Oxblood & Luminous Rose-Halation Accents (never generic black + yellow gold).
 */

export const NOIR_BASE_CSS = `
.kn-tpl-the-noir {
  --nr-obsidian: #0d0b0e;
  --nr-charcoal: #151217;
  --nr-slate: #1c181f;
  --nr-card: #1a161d;
  --nr-ivory: #f2ede6;
  --nr-ivory-bright: #faf6f0;
  --nr-silver: #c9c2b8;
  --nr-muted: #a69e94;
  --nr-rule: #3a323e;
  --nr-rule-soft: #26202a;
  --nr-oxblood: color-mix(in srgb, #6e1c27 88%, var(--accent, #6e1c27));
  --nr-oxblood-deep: color-mix(in srgb, #52121b 88%, var(--accent, #52121b));
  --nr-oxblood-soft: color-mix(in srgb, #34131a 88%, var(--accent, #34131a));
  --nr-accent-text: color-mix(in srgb, #e8b0b6 84%, var(--accent, #c96d78));
  --nr-accent-line: color-mix(in srgb, #9e3d49 78%, var(--accent, #9e3d49));
  --nr-on-oxblood: #f7f2ec;

  --nr-font-display: var(--font-instrument-serif), "Cormorant Garamond", Georgia, serif;
  --nr-font-condensed: var(--font-oswald), "Antonio", "Helvetica Neue", sans-serif;
  --nr-font-body: var(--font-manrope), system-ui, -apple-system, sans-serif;
  --nr-font-mono: var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace;

  /* Safe bridge tokens for shared KalaNikah components (lightbox, modals, theme menus) */
  --bg-primary: var(--nr-obsidian);
  --bg-secondary: var(--nr-charcoal);
  --bg-elevated: var(--nr-card);
  --background: var(--nr-obsidian);
  --muted: var(--nr-slate);
  --text-primary: var(--nr-ivory);
  --text-secondary: var(--nr-silver);
  --text-tertiary: var(--nr-muted);
  --border: var(--nr-rule);
  --border-subtle: var(--nr-rule-soft);
  --overlay: #070508;

  position: relative;
  background-color: var(--nr-obsidian);
  color: var(--nr-ivory);
  font-family: var(--nr-font-body);
  font-size: 16px;
  line-height: 1.65;
  overflow-x: clip;
  -webkit-font-smoothing: antialiased;
}

.kn-tpl-the-noir .nr-container {
  width: 100%;
  max-width: 1180px;
  margin-left: auto;
  margin-right: auto;
  padding-left: clamp(1.1rem, 4vw, 2.75rem);
  padding-right: clamp(1.1rem, 4vw, 2.75rem);
}

.kn-tpl-the-noir .nr-container-narrow {
  width: 100%;
  max-width: 820px;
  margin-left: auto;
  margin-right: auto;
  padding-left: clamp(1.1rem, 4vw, 2.5rem);
  padding-right: clamp(1.1rem, 4vw, 2.5rem);
}

.kn-tpl-the-noir .nr-section {
  position: relative;
  padding-top: clamp(4.25rem, 8.5vw, 7rem);
  padding-bottom: clamp(4.25rem, 8.5vw, 7rem);
  overflow-x: clip;
}

.kn-tpl-the-noir .nr-surface-obsidian {
  position: relative;
  background-color: var(--nr-obsidian);
  background-image: linear-gradient(180deg, rgba(13, 11, 14, 0.9), rgba(13, 11, 14, 0.93)),
    url("/images/templates/noir-film-grain.webp");
  background-size: 100% 100%, cover;
  background-repeat: no-repeat, no-repeat;
  background-position: center, center;
  color: var(--nr-ivory);
}

.kn-tpl-the-noir .nr-surface-charcoal {
  position: relative;
  background-color: var(--nr-charcoal);
  background-image: linear-gradient(180deg, rgba(21, 18, 23, 0.88), rgba(21, 18, 23, 0.92)),
    url("/images/templates/noir-film-grain.webp");
  background-size: 100% 100%, cover;
  background-repeat: no-repeat, no-repeat;
  background-position: center, center;
  color: var(--nr-ivory);
}

.kn-tpl-the-noir .nr-surface-oxblood {
  position: relative;
  background-color: var(--nr-oxblood-soft);
  background-image: radial-gradient(
      ellipse 85% 65% at 50% 0%,
      color-mix(in srgb, #6e1c27 42%, transparent),
      rgba(13, 11, 14, 0.96) 76%
    ),
    url("/images/templates/noir-film-grain.webp");
  background-size: 100% 100%, cover;
  background-repeat: no-repeat, no-repeat;
  background-position: center, center;
  color: var(--nr-ivory);
}

/* Typography system */
.kn-tpl-the-noir .nr-display {
  font-family: var(--nr-font-display);
  font-weight: 400;
  line-height: 1.01;
  letter-spacing: -0.015em;
  text-wrap: balance;
}

.kn-tpl-the-noir .nr-condensed {
  font-family: var(--nr-font-condensed);
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  line-height: 1.1;
}

.kn-tpl-the-noir .nr-mono {
  font-family: var(--nr-font-mono);
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  line-height: 1.35;
}

.kn-tpl-the-noir .nr-num {
  font-variant-numeric: tabular-nums;
}

.kn-tpl-the-noir .nr-body {
  font-family: var(--nr-font-body);
  font-weight: 300;
  line-height: 1.72;
}

/* Cinematic analog overlays — pure black light leak blended with screen */
.kn-tpl-the-noir .nr-light-leak {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  mix-blend-mode: screen;
  pointer-events: none;
  user-select: none;
}

.kn-tpl-the-noir .nr-cinema-photo {
  filter: contrast(1.04) saturate(0.84) brightness(1.01);
  transition: transform 0.9s cubic-bezier(0.22, 0.88, 0.28, 1);
}

.kn-tpl-the-noir .nr-cover-plate-photo {
  filter: contrast(1.06) saturate(0.74) brightness(0.98);
}

.kn-tpl-the-noir .nr-frame-card {
  position: relative;
  border: 1px solid var(--nr-rule);
  background-color: var(--nr-card);
}

.kn-tpl-the-noir .nr-film-rule {
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--nr-rule) 18%,
    var(--nr-accent-line) 50%,
    var(--nr-rule) 82%,
    transparent 100%
  );
}

.kn-tpl-the-noir .nr-film-rule-left {
  height: 1px;
  background: linear-gradient(90deg, var(--nr-accent-line) 0%, var(--nr-rule) 52%, transparent 100%);
}

/* Hairline viewfinder corner ticks on editorial frames (minimalist, never loud) */
.kn-tpl-the-noir .nr-viewfinder-frame {
  position: relative;
}

.kn-tpl-the-noir .nr-viewfinder-frame::before,
.kn-tpl-the-noir .nr-viewfinder-frame::after {
  content: "";
  position: absolute;
  width: 14px;
  height: 14px;
  pointer-events: none;
  z-index: 3;
}

.kn-tpl-the-noir .nr-viewfinder-frame::before {
  top: 10px;
  left: 10px;
  border-top: 1px solid rgba(242, 237, 230, 0.55);
  border-left: 1px solid rgba(242, 237, 230, 0.55);
}

.kn-tpl-the-noir .nr-viewfinder-frame::after {
  bottom: 10px;
  right: 10px;
  border-bottom: 1px solid rgba(242, 237, 230, 0.55);
  border-right: 1px solid rgba(242, 237, 230, 0.55);
}

/* Buttons — sharp cinematic frame buttons (zero pills) */
.kn-tpl-the-noir .nr-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  min-height: 46px;
  padding: 0.75rem 1.85rem;
  border: 1px solid color-mix(in srgb, #e8b0b6 28%, var(--nr-oxblood));
  border-radius: 0px;
  background-color: var(--nr-oxblood);
  color: var(--nr-on-oxblood);
  font-family: var(--nr-font-condensed);
  font-size: 0.85rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.3s ease, border-color 0.3s ease, transform 0.3s ease;
}

.kn-tpl-the-noir .nr-btn-primary:hover {
  background-color: var(--nr-oxblood-deep);
  border-color: var(--nr-ivory);
}

.kn-tpl-the-noir .nr-btn-primary:focus-visible {
  outline: 2px solid var(--nr-accent-text);
  outline-offset: 3px;
}

.kn-tpl-the-noir .nr-btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.kn-tpl-the-noir .nr-btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-height: 44px;
  padding: 0.65rem 1.25rem;
  border: 1px solid var(--nr-rule);
  border-radius: 0px;
  background-color: rgba(21, 18, 23, 0.72);
  color: var(--nr-ivory);
  font-family: var(--nr-font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  cursor: pointer;
  transition: border-color 0.25s ease, color 0.25s ease, background-color 0.25s ease;
}

.kn-tpl-the-noir .nr-btn-ghost:hover {
  border-color: var(--nr-accent-text);
  color: var(--nr-accent-text);
  background-color: rgba(34, 24, 30, 0.9);
}

.kn-tpl-the-noir .nr-btn-ghost:focus-visible {
  outline: 2px solid var(--nr-accent-text);
  outline-offset: 2px;
}

/* Form controls — elevated dark charcoal with high-contrast text & clear focus */
.kn-tpl-the-noir .nr-input,
.kn-tpl-the-noir .nr-textarea,
.kn-tpl-the-noir .nr-select {
  width: 100%;
  min-height: 46px;
  padding: 0.75rem 0.95rem;
  border: 1px solid var(--nr-rule);
  border-radius: 0px;
  background-color: #110e13;
  color: var(--nr-ivory-bright);
  font-family: var(--nr-font-body);
  font-size: 0.95rem;
  line-height: 1.5;
  transition: border-color 0.22s ease, background-color 0.22s ease;
}

.kn-tpl-the-noir .nr-input::placeholder,
.kn-tpl-the-noir .nr-textarea::placeholder {
  color: var(--nr-muted);
}

.kn-tpl-the-noir .nr-input:focus,
.kn-tpl-the-noir .nr-textarea:focus,
.kn-tpl-the-noir .nr-select:focus {
  outline: none;
  border-color: var(--nr-accent-text);
  background-color: #161218;
}

.kn-tpl-the-noir .nr-label {
  display: block;
  margin-bottom: 0.45rem;
  color: var(--nr-silver);
  font-family: var(--nr-font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

/* Opening cover layout */
.kn-tpl-the-noir .nr-cover-root {
  min-height: calc(100svh - var(--kn-preview-header-h, 0px));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background-color: #09070a;
  color: var(--nr-ivory-bright);
  overflow: hidden;
}

.kn-tpl-the-noir .nr-cover-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(
      to bottom,
      rgba(9, 7, 10, 0.56) 0%,
      rgba(9, 7, 10, 0.12) 26%,
      rgba(9, 7, 10, 0.18) 54%,
      rgba(9, 7, 10, 0.78) 80%,
      rgba(9, 7, 10, 0.94) 100%
    ),
    radial-gradient(ellipse 70% 60% at 50% 42%, rgba(9, 7, 10, 0.02) 0%, rgba(9, 7, 10, 0.52) 100%);
}

.kn-tpl-the-noir .nr-cover-scrim-editorial {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(
      to right,
      rgba(9, 7, 10, 0.86) 0%,
      rgba(9, 7, 10, 0.42) 48%,
      rgba(9, 7, 10, 0.16) 100%
    ),
    linear-gradient(
      to top,
      rgba(9, 7, 10, 0.86) 0%,
      rgba(9, 7, 10, 0.1) 42%,
      rgba(9, 7, 10, 0.42) 100%
    );
}

/* Theatrical poster stage for asymmetric / editorial covers */
.kn-tpl-the-noir .nr-cover-stage {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 410px);
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: center;
}

.kn-tpl-the-noir .nr-cover-stage-editorial {
  grid-template-columns: minmax(0, 400px) minmax(0, 1.15fr);
}

.kn-tpl-the-noir .nr-cover-stage-editorial .nr-cover-stage-media {
  order: -1;
}

.kn-tpl-the-noir .nr-cover-stage-text {
  min-width: 0;
}

.kn-tpl-the-noir .nr-cover-stage-media {
  width: 100%;
  max-width: 410px;
  justify-self: end;
}

.kn-tpl-the-noir .nr-cover-stage-editorial .nr-cover-stage-media {
  justify-self: start;
}

/* Couple grid */
.kn-tpl-the-noir .nr-couple-editorial-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 72px minmax(0, 1fr);
  gap: clamp(1.5rem, 3vw, 2.5rem);
  align-items: start;
}

.kn-tpl-the-noir .nr-couple-card-offset {
  margin-top: clamp(2.5rem, 6vw, 5.25rem);
}

.kn-tpl-the-noir .nr-couple-sbs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(1.5rem, 3vw, 2.75rem);
}

.kn-tpl-the-noir .nr-couple-portrait-stack {
  display: flex;
  flex-direction: column;
  gap: clamp(3.5rem, 6vw, 5.25rem);
  max-width: 780px;
  margin-left: auto;
  margin-right: auto;
}

/* Events grids */
.kn-tpl-the-noir .nr-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(1.25rem, 2.5vw, 2rem);
}

.kn-tpl-the-noir .nr-events-grid-single {
  grid-template-columns: minmax(0, 680px);
  justify-content: center;
}

/* Story alternating act grid */
.kn-tpl-the-noir .nr-act-row {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) minmax(0, 1.35fr);
  gap: clamp(1rem, 3vw, 2.5rem);
  align-items: start;
  padding-top: clamp(2rem, 4vw, 3rem);
  padding-bottom: clamp(2rem, 4vw, 3rem);
  border-top: 1px solid var(--nr-rule-soft);
}

.kn-tpl-the-noir .nr-act-row:last-child {
  border-bottom: 1px solid var(--nr-rule-soft);
}

/* Gallery cinematic contact-sheet wall */
.kn-tpl-the-noir .nr-gallery-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: clamp(0.9rem, 2vw, 1.5rem);
}

.kn-tpl-the-noir .nr-gallery-lead {
  grid-column: span 8;
}

.kn-tpl-the-noir .nr-gallery-side {
  grid-column: span 4;
}

.kn-tpl-the-noir .nr-gallery-half {
  grid-column: span 6;
}

.kn-tpl-the-noir .nr-gallery-third {
  grid-column: span 4;
}

.kn-tpl-the-noir .nr-gallery-btn {
  display: block;
  width: 100%;
  text-align: left;
  cursor: pointer;
  padding: 0;
  border: 0;
  background: transparent;
}

.kn-tpl-the-noir .nr-gallery-btn:hover .nr-cinema-photo {
  transform: scale(1.035);
}

.kn-tpl-the-noir .nr-gallery-btn:focus-visible {
  outline: 2px solid var(--nr-accent-text);
  outline-offset: 4px;
}

/* Countdown grid */
.kn-tpl-the-noir .nr-countdown-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--nr-rule);
  border-bottom: 1px solid var(--nr-rule);
}

.kn-tpl-the-noir .nr-countdown-cell {
  padding: clamp(1.4rem, 3vw, 2.25rem) clamp(0.5rem, 1.5vw, 1.5rem);
  text-align: center;
  border-right: 1px solid var(--nr-rule-soft);
}

.kn-tpl-the-noir .nr-countdown-cell:last-child {
  border-right: 0;
}

/* Wishes horizontal rail */
.kn-tpl-the-noir .nr-wishes-track {
  display: flex;
  gap: 1.25rem;
  width: max-content;
}

.kn-tpl-the-noir .nr-wish-card {
  width: min(340px, 78vw);
  flex-shrink: 0;
  border: 1px solid var(--nr-rule);
  background-color: var(--nr-card);
  padding: 1.5rem;
}

/* Letterbox subtle film-strip bars in image break */
.kn-tpl-the-noir .nr-letterbox-bar {
  height: clamp(10px, 1.4vw, 20px);
  background-color: #060507;
}

/* Keyframes (strictly namespaced) */
@keyframes kn-tpl-the-noir-disc-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes kn-tpl-the-noir-leak-drift {
  0%,
  100% {
    transform: scale(1.04) translate3d(0, 0, 0);
    opacity: 0.34;
  }
  50% {
    transform: scale(1.08) translate3d(-1.5%, 1%, 0);
    opacity: 0.44;
  }
}

@keyframes kn-tpl-the-noir-silk-float {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, -7px, 0);
  }
}

@keyframes kn-tpl-the-noir-leak-breathe {
  0%,
  100% {
    opacity: 0.72;
    transform: scale(1);
  }
  50% {
    opacity: 0.92;
    transform: scale(1.035);
  }
}

.kn-tpl-the-noir .nr-disc-spin {
  animation: kn-tpl-the-noir-disc-spin 9s linear infinite;
}

.kn-tpl-the-noir .nr-leak-drift {
  animation: kn-tpl-the-noir-leak-drift 14s ease-in-out infinite;
}

.kn-tpl-the-noir .nr-silk-float {
  animation: kn-tpl-the-noir-silk-float 11s ease-in-out infinite;
}

.kn-tpl-the-noir .nr-leak-breathe {
  animation: kn-tpl-the-noir-leak-breathe 9s ease-in-out infinite;
}

/* Respect prefers-reduced-motion */
@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-noir .nr-disc-spin,
  .kn-tpl-the-noir .nr-leak-drift,
  .kn-tpl-the-noir .nr-silk-float,
  .kn-tpl-the-noir .nr-leak-breathe {
    animation: none !important;
  }
  .kn-tpl-the-noir .nr-cinema-photo,
  .kn-tpl-the-noir .nr-btn-primary,
  .kn-tpl-the-noir .nr-btn-ghost {
    transition: none !important;
  }
}
`;

export const NOIR_RESPONSIVE_CSS = `
/* Tablet breakpoint (<= 1024px) */
@media (max-width: 1024px) {
  .kn-tpl-the-noir .nr-cover-stage,
  .kn-tpl-the-noir .nr-cover-stage-editorial {
    grid-template-columns: minmax(0, 1fr) minmax(0, 310px);
    gap: 2rem;
  }
  .kn-tpl-the-noir .nr-couple-editorial-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .kn-tpl-the-noir .nr-couple-center-divider {
    display: none;
  }
  .kn-tpl-the-noir .nr-couple-card-offset {
    margin-top: 2rem;
  }
  .kn-tpl-the-noir .nr-act-row {
    grid-template-columns: 88px minmax(0, 1fr);
    gap: 0.75rem 1.5rem;
  }
  .kn-tpl-the-noir .nr-act-desc {
    grid-column: 2;
  }
  .kn-tpl-the-noir .nr-gallery-lead {
    grid-column: span 7;
  }
  .kn-tpl-the-noir .nr-gallery-side {
    grid-column: span 5;
  }
}

.kn-tpl-the-noir[data-inv-viewport="tablet"] .nr-couple-editorial-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.kn-tpl-the-noir[data-inv-viewport="tablet"] .nr-couple-center-divider {
  display: none;
}
.kn-tpl-the-noir[data-inv-viewport="tablet"] .nr-couple-card-offset {
  margin-top: 2rem;
}
.kn-tpl-the-noir[data-inv-viewport="tablet"] .nr-act-row {
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 0.75rem 1.5rem;
}
.kn-tpl-the-noir[data-inv-viewport="tablet"] .nr-act-desc {
  grid-column: 2;
}
.kn-tpl-the-noir[data-inv-viewport="tablet"] .nr-gallery-lead {
  grid-column: span 7;
}
.kn-tpl-the-noir[data-inv-viewport="tablet"] .nr-gallery-side {
  grid-column: span 5;
}

/* Mobile breakpoint (<= 640px) — explicitly reset tablet grid overrides */
@media (max-width: 640px) {
  .kn-tpl-the-noir .nr-cover-stage,
  .kn-tpl-the-noir .nr-cover-stage-editorial {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.15rem;
    padding-top: 0.75rem;
    padding-bottom: 0.75rem;
  }
  .kn-tpl-the-noir .nr-cover-stage-media {
    order: -1;
    max-width: min(230px, 64vw);
    justify-self: center;
  }
  .kn-tpl-the-noir .nr-cover-stage-text {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .kn-tpl-the-noir .nr-cover-stage-text .nr-film-rule-left {
    margin-left: auto;
    margin-right: auto;
    background: linear-gradient(90deg, transparent 0%, var(--nr-accent-line) 50%, transparent 100%);
  }
  .kn-tpl-the-noir .nr-cover-stage-text > div {
    align-items: center;
  }
  .kn-tpl-the-noir .nr-couple-editorial-grid,
  .kn-tpl-the-noir .nr-couple-sbs-grid,
  .kn-tpl-the-noir .nr-events-grid,
  .kn-tpl-the-noir .nr-events-grid-single {
    grid-template-columns: minmax(0, 1fr);
  }
  .kn-tpl-the-noir .nr-couple-card-offset {
    margin-top: 0;
  }
  .kn-tpl-the-noir .nr-couple-center-divider {
    display: none;
  }
  .kn-tpl-the-noir .nr-act-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
  }
  .kn-tpl-the-noir .nr-act-desc {
    grid-column: auto;
    grid-row: auto;
  }
  .kn-tpl-the-noir .nr-gallery-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .kn-tpl-the-noir .nr-gallery-lead,
  .kn-tpl-the-noir .nr-gallery-side,
  .kn-tpl-the-noir .nr-gallery-half,
  .kn-tpl-the-noir .nr-gallery-third {
    grid-column: auto;
    grid-row: auto;
  }
  .kn-tpl-the-noir .nr-countdown-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .kn-tpl-the-noir .nr-countdown-cell:nth-child(2n) {
    border-right: 0;
  }
  .kn-tpl-the-noir .nr-countdown-cell:nth-child(-n+2) {
    border-bottom: 1px solid var(--nr-rule-soft);
  }
  .kn-tpl-the-noir .nr-cover-scrim-editorial {
    background: linear-gradient(
      to bottom,
      rgba(9, 7, 10, 0.56) 0%,
      rgba(9, 7, 10, 0.16) 28%,
      rgba(9, 7, 10, 0.24) 52%,
      rgba(9, 7, 10, 0.88) 80%,
      rgba(9, 7, 10, 0.96) 100%
    );
  }
}

.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-cover-stage,
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-cover-stage-editorial {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.15rem;
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-cover-stage-media {
  order: -1;
  max-width: min(230px, 64vw);
  justify-self: center;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-cover-stage-text {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-cover-stage-text > div {
  align-items: center;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-couple-editorial-grid,
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-couple-sbs-grid,
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-events-grid,
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-events-grid-single {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-couple-card-offset {
  margin-top: 0;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-couple-center-divider {
  display: none;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-act-row {
  grid-template-columns: minmax(0, 1fr);
  gap: 0.6rem;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-act-desc {
  grid-column: auto;
  grid-row: auto;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-gallery-grid {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-gallery-lead,
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-gallery-side,
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-gallery-half,
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-gallery-third {
  grid-column: auto;
  grid-row: auto;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-countdown-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-countdown-cell:nth-child(2n) {
  border-right: 0;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-countdown-cell:nth-child(-n+2) {
  border-bottom: 1px solid var(--nr-rule-soft);
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-edge-orn {
  display: none !important;
}
.kn-tpl-the-noir[data-inv-viewport="mobile"] .nr-cover-title {
  font-size: 2.1rem;
  line-height: 0.98;
}
`;
