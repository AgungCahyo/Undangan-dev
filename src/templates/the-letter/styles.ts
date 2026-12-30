export const LETTER_BASE_CSS = `
.kn-tpl-the-letter {
  /* Romantic French correspondence palette:
     60% antique rose-cream linen, 30% blush parchment & sepia hairlines, 10% bordeaux wax seal */
  --lt-cream: color-mix(in srgb, #faf5f0 82%, var(--bg-primary, #f7f3ee));
  --lt-linen: color-mix(in srgb, #f1e6dd 76%, var(--bg-secondary, #ede3da));
  --lt-blush: color-mix(in srgb, #ead8d2 70%, var(--bg-secondary, #efe2dc));
  --lt-card: color-mix(in srgb, #fffdfb 92%, var(--bg-elevated, #ffffff));

  /* High-contrast espresso sepia ink ensuring WCAG AA across all 28 themes */
  --lt-ink: color-mix(in srgb, #2d1f21 76%, var(--text-primary, #2b2022));
  --lt-ink-soft: color-mix(in srgb, #533e41 72%, var(--text-primary, #3f3033));
  --lt-muted: color-mix(in srgb, #665053 74%, var(--lt-ink));

  /* Deep muted bordeaux wax seal harmonized lightly with theme accent, always >= 6:1 vs cream text */
  --lt-wax: color-mix(in srgb, #6d2633 78%, var(--accent, #7d2e3b));
  --lt-wax-deep: color-mix(in srgb, #541c27 80%, var(--accent, #6a2531));
  --lt-on-wax: #faf5f0;
  --lt-rose: color-mix(in srgb, #9e5660 72%, var(--accent, #a8646d));
  --lt-sage: #506152;
  --lt-ink-band: color-mix(in srgb, #3a1d24 82%, var(--accent, #50222d));

  --lt-rule: color-mix(in srgb, var(--lt-ink) 20%, var(--lt-cream));
  --lt-rule-soft: color-mix(in srgb, var(--lt-ink) 11%, var(--lt-cream));

  --kn-tpl-font-display: var(--font-gilda), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-eb-garamond), Georgia, "Times New Roman", serif;
  --kn-tpl-font-script: var(--font-la-belle), cursive;
  --kn-tpl-font-mono: var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace;

  background-color: var(--lt-cream);
  color: var(--lt-ink);
  font-family: var(--kn-tpl-font-body);
  font-feature-settings: "kern" 1, "liga" 1;
  text-rendering: optimizeLegibility;
}

.kn-tpl-the-letter ::selection {
  background-color: var(--lt-wax);
  color: var(--lt-on-wax);
}

.kn-tpl-the-letter .lt-surface-cream {
  background-color: var(--lt-cream);
  background-image:
    radial-gradient(ellipse at 50% 0%, rgba(255, 252, 248, 0.55) 0%, transparent 65%),
    url("/images/templates/letter-linen-texture.webp");
  background-size: 100% 100%, cover;
  background-position: center center, center center;
  background-repeat: no-repeat, no-repeat;
  background-blend-mode: normal, multiply;
}

.kn-tpl-the-letter .lt-surface-linen {
  background-color: var(--lt-linen);
}

.kn-tpl-the-letter .lt-surface-blush {
  background-color: var(--lt-blush);
}

.kn-tpl-the-letter .lt-surface-card {
  background-color: var(--lt-card);
}

.kn-tpl-the-letter .lt-surface-ink {
  background-color: var(--lt-ink-band);
  color: var(--lt-on-wax);
}

.kn-tpl-the-letter .lt-container {
  width: 100%;
  max-width: 1080px;
  margin-left: auto;
  margin-right: auto;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

.kn-tpl-the-letter .lt-section {
  position: relative;
  overflow-x: clip;
  padding-top: 5rem;
  padding-bottom: 5rem;
}

.kn-tpl-the-letter .lt-display {
  font-family: var(--kn-tpl-font-display);
  font-weight: 400;
  letter-spacing: 0.01em;
  text-wrap: balance;
}

.kn-tpl-the-letter .lt-script {
  font-family: var(--kn-tpl-font-script);
  font-weight: 400;
  line-height: 1.25;
}

.kn-tpl-the-letter .lt-body {
  font-family: var(--kn-tpl-font-body);
  font-weight: 400;
  line-height: 1.72;
}

.kn-tpl-the-letter .lt-mono {
  font-family: var(--kn-tpl-font-mono);
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.kn-tpl-the-letter .lt-num {
  font-variant-numeric: tabular-nums;
}

/* Tactile Envelope Geometry (Cover & Opening) */
.kn-tpl-the-letter .lt-envelope-stage {
  perspective: 1150px;
}

.kn-tpl-the-letter .lt-envelope-body {
  position: relative;
  background: linear-gradient(168deg, #fbf6f1 0%, #f1e4d9 100%);
  border: 1px solid color-mix(in srgb, var(--lt-ink) 20%, transparent);
  box-shadow:
    0 30px 62px -34px rgba(45, 31, 33, 0.34),
    0 2px 10px -4px rgba(45, 31, 33, 0.08);
  overflow: visible;
}

.kn-tpl-the-letter .lt-envelope-pocket {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.kn-tpl-the-letter .lt-envelope-pocket::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(to top right, #ece0d5 49.4%, transparent 50.2%) left / 50.5% 100% no-repeat,
              linear-gradient(to top left, #e7d9cd 49.4%, transparent 50.2%) right / 50.5% 100% no-repeat;
  opacity: 0.52;
}

.kn-tpl-the-letter .lt-envelope-flap {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 54%;
  transform-origin: top center;
  transform-style: preserve-3d;
  transition: transform 680ms cubic-bezier(0.24, 0.9, 0.32, 1);
  pointer-events: none;
  z-index: 6;
}

.kn-tpl-the-letter .lt-envelope-flap-inner {
  position: absolute;
  inset: 0;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  background: linear-gradient(180deg, #eadcd1 0%, #f7efe8 100%);
  border-bottom: 1px solid rgba(45, 31, 33, 0.14);
}

.kn-tpl-the-letter .lt-envelope-stage[data-open="true"] .lt-envelope-flap {
  transform: rotateX(166deg);
}

.kn-tpl-the-letter .lt-letter-slip {
  transition: transform 680ms cubic-bezier(0.24, 0.9, 0.32, 1) 120ms, opacity 420ms ease;
}

.kn-tpl-the-letter .lt-envelope-stage[data-open="true"] .lt-letter-slip {
  transform: translate3d(0, -18px, 0);
}

/* Correspondence Buttons (>=44px touch height, crisp stationery proportions) */
.kn-tpl-the-letter .lt-btn-wax {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.7rem 1.75rem;
  border: 1px solid var(--lt-wax-deep);
  background-color: var(--lt-wax-deep);
  color: var(--lt-on-wax);
  font-family: var(--kn-tpl-font-mono);
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 220ms ease, transform 200ms ease;
}

.kn-tpl-the-letter .lt-btn-wax:hover:not(:disabled) {
  background-color: var(--lt-ink);
  border-color: var(--lt-ink);
  transform: translateY(-1px);
}

.kn-tpl-the-letter .lt-btn-wax:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.kn-tpl-the-letter .lt-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.65rem 1.35rem;
  border: 1px solid var(--lt-ink);
  background-color: transparent;
  color: var(--lt-ink);
  font-family: var(--kn-tpl-font-mono);
  font-size: 10.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 200ms ease, color 200ms ease;
}

.kn-tpl-the-letter .lt-btn-outline:hover {
  background-color: var(--lt-wax-deep);
  border-color: var(--lt-wax-deep);
  color: var(--lt-on-wax);
}

/* Soft deckled upper edge exclusively for Love Story letter chapters */
.kn-tpl-the-letter .lt-story-sheet {
  position: relative;
  background-color: var(--lt-card);
  border: 1px solid var(--lt-rule);
  box-shadow: 0 22px 46px -34px rgba(45, 31, 33, 0.28);
}

.kn-tpl-the-letter .lt-story-sheet::before {
  content: "";
  display: block;
  height: 4px;
  width: 100%;
  background: repeating-linear-gradient(
    90deg,
    var(--lt-wax) 0,
    var(--lt-wax) 18px,
    transparent 18px,
    transparent 26px,
    color-mix(in srgb, var(--lt-rose) 55%, transparent) 26px,
    color-mix(in srgb, var(--lt-rose) 55%, transparent) 44px,
    transparent 44px,
    transparent 52px
  );
  opacity: 0.45;
}

/* Scrapbook polaroid tape & subtle tilt for Gallery */
.kn-tpl-the-letter .lt-tape {
  position: absolute;
  top: -10px;
  left: 50%;
  width: 68px;
  height: 20px;
  transform: translateX(-50%) rotate(-1.5deg);
  background: rgba(235, 222, 208, 0.72);
  border-left: 1px dashed rgba(105, 82, 74, 0.25);
  border-right: 1px dashed rgba(105, 82, 74, 0.25);
  pointer-events: none;
  z-index: 4;
}

.kn-tpl-the-letter .lt-polaroid {
  position: relative;
  background-color: #fffdfa;
  padding: 0.72rem 0.72rem 1.25rem;
  border: 1px solid var(--lt-rule-soft);
  box-shadow: 0 18px 36px -24px rgba(45, 31, 33, 0.26);
  transition: transform 320ms cubic-bezier(0.24, 0.9, 0.32, 1), box-shadow 320ms ease;
}

.kn-tpl-the-letter .lt-polaroid:hover {
  transform: rotate(0deg) translateY(-2px) !important;
  box-shadow: 0 24px 44px -26px rgba(45, 31, 33, 0.32);
}

.kn-tpl-the-letter .lt-photo-warm {
  filter: sepia(0.06) contrast(1.01) saturate(0.96);
  transition: transform 0.75s cubic-bezier(0.24, 0.9, 0.32, 1);
}

.kn-tpl-the-letter .lt-polaroid:hover .lt-photo-warm {
  transform: scale(1.025);
}

/* Asymmetric Couple & Grids */
.kn-tpl-the-letter .lt-couple-asym {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(2rem, 5vw, 4.75rem);
  align-items: start;
}

.kn-tpl-the-letter .lt-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.75rem;
  align-items: stretch;
}

.kn-tpl-the-letter .lt-wishes-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.86fr) minmax(0, 1.14fr);
  gap: clamp(2rem, 4vw, 3.5rem);
  align-items: start;
}

.kn-tpl-the-letter .lt-stamp-ink {
  mix-blend-mode: multiply;
}

@keyframes kn-tpl-the-letter-rose {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(0, -3px, 0) rotate(1.1deg); }
}

@keyframes kn-tpl-the-letter-petal {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(3px, -4px, 0) rotate(1.8deg); }
}

.kn-tpl-the-letter .lt-rose-breathe {
  animation: kn-tpl-the-letter-rose 9.5s ease-in-out infinite;
  transform-origin: bottom center;
  will-change: transform;
}

.kn-tpl-the-letter .lt-petal-drift {
  animation: kn-tpl-the-letter-petal 11s ease-in-out infinite;
  will-change: transform;
}

@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-letter .lt-envelope-flap,
  .kn-tpl-the-letter .lt-letter-slip,
  .kn-tpl-the-letter .lt-polaroid,
  .kn-tpl-the-letter .lt-rose-breathe,
  .kn-tpl-the-letter .lt-petal-drift,
  .kn-tpl-the-letter [data-kn-reveal] {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }
}

.kn-tpl-the-letter[data-inv-render-mode="editor"] .lt-envelope-flap,
.kn-tpl-the-letter[data-inv-render-mode="editor"] .lt-letter-slip,
.kn-tpl-the-letter[data-inv-render-mode="editor"] .lt-rose-breathe,
.kn-tpl-the-letter[data-inv-render-mode="editor"] .lt-petal-drift {
  animation: none !important;
  transition: none !important;
}
`;

export const LETTER_RESPONSIVE_CSS = `
@media (max-width: 1024px) {
  .kn-tpl-the-letter .lt-section {
    padding-top: 3.9rem;
    padding-bottom: 3.9rem;
  }
  .kn-tpl-the-letter .lt-wishes-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.25rem;
  }
}

.kn-tpl-the-letter[data-inv-viewport="tablet"] .lt-section {
  padding-top: 3.9rem;
  padding-bottom: 3.9rem;
}

.kn-tpl-the-letter[data-inv-viewport="tablet"] .lt-wishes-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 2.25rem;
}

@media (max-width: 640px) {
  .kn-tpl-the-letter .lt-container {
    padding-left: 1.15rem;
    padding-right: 1.15rem;
  }
  .kn-tpl-the-letter .lt-section {
    padding-top: 3rem;
    padding-bottom: 3rem;
  }
  .kn-tpl-the-letter .lt-couple-asym,
  .kn-tpl-the-letter .lt-events-grid,
  .kn-tpl-the-letter .lt-wishes-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.75rem;
  }
  .kn-tpl-the-letter .lt-polaroid {
    transform: none !important;
    padding: 0.5rem 0.5rem 0.95rem;
  }
}

.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-container {
  padding-left: 1.15rem;
  padding-right: 1.15rem;
}

.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-section {
  padding-top: 3rem;
  padding-bottom: 3rem;
}

.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-couple-asym,
.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-events-grid,
.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-wishes-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.75rem;
}

.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-polaroid {
  transform: none !important;
  padding: 0.5rem 0.5rem 0.95rem;
}

.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-edge-orn {
  display: none !important;
}

.kn-tpl-the-letter[data-inv-viewport="mobile"] .lt-cover-title {
  font-size: 2rem !important;
  line-height: 1.05 !important;
}
`;
