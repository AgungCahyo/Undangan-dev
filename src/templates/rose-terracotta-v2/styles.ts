const NS = ".kn-tpl-rose-terracotta-v2";

export const roseTerracottaV2BaseCss = `
@keyframes kn-tpl-rose-terracotta-v2-sway {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(0, -4px, 0) rotate(1.2deg); }
}

@keyframes kn-tpl-rose-terracotta-v2-ranunculus {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(2px, -3px, 0) rotate(-1.4deg); }
}

@keyframes kn-tpl-rose-terracotta-v2-petal-drift {
  0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.2; }
  50% { transform: translate3d(0, -6px, 0) scale(1.03); opacity: 0.3; }
}

@keyframes kn-tpl-rose-terracotta-v2-clay-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.028); }
}

${NS} {
  --rt2-limewash: #fbf5ee;
  --rt2-sand: #f2e6da;
  --rt2-card: #fffcf8;
  --rt2-terracotta: #8d3d28;
  --rt2-terracotta-deep: #5c2419;
  --rt2-terracotta-dark: #4a1d14;
  --rt2-olive: #425437;
  --rt2-rose-dust: #c78b7e;
  --rt2-clay-gold: #b88856;
  --rt2-cream-ink: #fcf6ee;
  --rt2-cream-muted: #f0d7c9;
  --rt2-ink: #2f1d18;
  --rt2-ink-soft: #5b4139;
  --rt2-ink-muted: #75584e;
  --rt2-rule: rgba(141, 61, 40, 0.24);
  --rt2-rule-strong: rgba(92, 36, 25, 0.36);

  --bg-primary: var(--rt2-limewash);
  --bg-secondary: var(--rt2-sand);
  --bg-elevated: var(--rt2-card);
  --text-primary: var(--rt2-ink);
  --text-secondary: var(--rt2-ink-soft);
  --text-tertiary: var(--rt2-ink-muted);
  --accent: var(--rt2-terracotta);
  --accent-muted: var(--rt2-rose-dust);
  --border: var(--rt2-rule);
  --muted: #e6d7c8;

  --kn-tpl-font-display: var(--font-eb-garamond), Georgia, "Times New Roman", serif;
  --kn-tpl-font-names: var(--font-eb-garamond), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-lora), Georgia, "Times New Roman", serif;
  --kn-tpl-font-script: var(--font-la-belle), var(--font-pinyon), cursive;

  font-family: var(--kn-tpl-font-body);
  font-size: 16px;
  line-height: 1.74;
  color: var(--rt2-ink);
  background-color: var(--rt2-limewash);
  overflow-x: clip;
}

${NS} .font-display {
  font-family: var(--kn-tpl-font-display);
}

${NS} .font-body {
  font-family: var(--kn-tpl-font-body);
}

${NS} .rt2-font-script {
  font-family: var(--kn-tpl-font-script);
}

${NS} .rt2-surface-limewash {
  background-color: var(--rt2-limewash);
  background-image:
    linear-gradient(180deg, rgba(251, 245, 238, 0.86), rgba(251, 245, 238, 0.92)),
    url("/images/templates/rose-terracotta-v2/plaster-cream.webp");
  background-size: cover, 480px 480px;
  background-position: center, center;
  color: var(--rt2-ink);
}

${NS} .rt2-surface-sand {
  background-color: var(--rt2-sand);
  background-image:
    linear-gradient(180deg, rgba(242, 230, 218, 0.87), rgba(242, 230, 218, 0.93)),
    url("/images/templates/rose-terracotta-v2/linen-terracotta.webp");
  background-size: cover, 480px 480px;
  background-position: center, center;
  color: var(--rt2-ink);
}

/* Note: deliberately omit position:relative so fixed inset-0 Opening stays full-screen */
${NS} .rt2-surface-terracotta {
  background-color: var(--rt2-terracotta-deep);
  background-image:
    radial-gradient(ellipse at 18% 12%, rgba(199, 139, 126, 0.2), transparent 54%),
    linear-gradient(180deg, #5c2419 0%, #4a1d14 100%);
  color: var(--rt2-cream-ink);
}

${NS} [data-kn-template-component="rose-floating-bar"],
${NS} [data-kn-template-component="rose-music-widget"] {
  --text-primary: #fcf6ee;
  --foreground: #fcf6ee;
  --text-secondary: #f0d7c9;
  --bg-elevated: #4a1d14;
  --border: rgba(240, 215, 201, 0.36);
  color: #fcf6ee;
}

${NS} .rt2-tile-band {
  height: 14px;
  width: 100%;
  background-image: url("/images/templates/rose-terracotta-v2/terracotta-tile.jpg");
  background-repeat: repeat-x;
  background-size: 96px 96px;
  background-position: center;
  border-top: 1px solid var(--rt2-rule);
  border-bottom: 1px solid var(--rt2-rule);
  opacity: 0.9;
}

${NS} .rt2-stationery-card {
  background-color: rgba(255, 252, 248, 0.95);
  border: 1px solid var(--rt2-rule);
  border-radius: 4px;
  box-shadow: 0 18px 42px -28px rgba(74, 29, 20, 0.22);
}

${NS} .rt2-arch-mask {
  border-radius: 999px 999px 6px 6px;
  border: 1px solid var(--rt2-rule-strong);
  background-color: var(--rt2-card);
  padding: 6px;
  box-shadow: 0 22px 46px -28px rgba(74, 29, 20, 0.3);
}

${NS} .rt2-arch-inner {
  border-radius: 999px 999px 4px 4px;
  overflow: hidden;
  border: 1px solid rgba(184, 136, 86, 0.34);
}

${NS} .rt2-scallop-photo {
  clip-path: polygon(
    0% 10%,
    6% 0%,
    94% 0%,
    100% 10%,
    100% 90%,
    94% 100%,
    6% 100%,
    0% 90%
  );
}

${NS} .rt2-eyebrow {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--rt2-terracotta);
}

${NS} .rt2-eyebrow-dark {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--rt2-cream-muted);
}

${NS} .rt2-section {
  padding-top: clamp(4.25rem, 8.5vw, 6.75rem);
  padding-bottom: clamp(4.25rem, 8.5vw, 6.75rem);
  padding-left: clamp(1.25rem, 4vw, 2.75rem);
  padding-right: clamp(1.25rem, 4vw, 2.75rem);
}

${NS} .rt2-inner {
  width: 100%;
  max-width: 70rem;
  margin-left: auto;
  margin-right: auto;
}

${NS} .rt2-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-height: 44px;
  padding: 0.72rem 1.85rem;
  background-color: var(--rt2-terracotta-deep);
  color: var(--rt2-cream-ink);
  font-family: var(--kn-tpl-font-body);
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  border: 1px solid var(--rt2-terracotta-deep);
  border-radius: 4px;
  transition: background-color 0.2s ease, transform 0.2s cubic-bezier(0.22, 0.9, 0.3, 1);
  cursor: pointer;
}

${NS} .rt2-btn-primary:hover:not(:disabled) {
  background-color: var(--rt2-terracotta);
  border-color: var(--rt2-terracotta);
  transform: translateY(-1px);
}

${NS} .rt2-btn-primary:focus-visible {
  outline: 2px solid var(--rt2-olive);
  outline-offset: 2px;
}

${NS} .rt2-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.65rem 1.35rem;
  background-color: transparent;
  color: var(--rt2-terracotta-deep);
  font-family: var(--kn-tpl-font-body);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  border: 1px solid var(--rt2-rule-strong);
  border-radius: 4px;
  transition: background-color 0.2s ease, border-color 0.2s ease;
  cursor: pointer;
}

${NS} .rt2-btn-outline:hover:not(:disabled) {
  background-color: rgba(141, 61, 40, 0.08);
  border-color: var(--rt2-terracotta);
}

${NS} .rt2-btn-outline:focus-visible {
  outline: 2px solid var(--rt2-olive);
  outline-offset: 2px;
}

${NS} .rt2-input {
  width: 100%;
  min-height: 44px;
  padding: 0.65rem 0.9rem;
  background-color: #fffdf9;
  color: var(--rt2-ink);
  border: 1px solid var(--rt2-rule);
  border-radius: 4px;
  font-family: var(--kn-tpl-font-body);
  font-size: 0.95rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

${NS} .rt2-input:focus {
  outline: none;
  border-color: var(--rt2-terracotta);
  box-shadow: 0 0 0 2px rgba(141, 61, 40, 0.16);
}

${NS} .rt2-olive-sway {
  animation: kn-tpl-rose-terracotta-v2-sway 7.5s ease-in-out infinite;
  will-change: transform;
}

${NS} .rt2-ranunculus-sway {
  animation: kn-tpl-rose-terracotta-v2-ranunculus 8.4s ease-in-out infinite;
  will-change: transform;
}

${NS} .rt2-petal-drift {
  animation: kn-tpl-rose-terracotta-v2-petal-drift 9.5s ease-in-out infinite;
  will-change: transform, opacity;
}

${NS} .rt2-clay-breathe {
  animation: kn-tpl-rose-terracotta-v2-clay-breathe 6.8s ease-in-out infinite;
  will-change: transform;
}

${NS} .rt2-heading-balance {
  text-wrap: balance;
}

${NS} .rt2-tabular {
  font-variant-numeric: tabular-nums;
}

${NS} .rt2-couple-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2.5rem;
  align-items: start;
}

${NS} .rt2-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2rem;
}

${NS} .rt2-gallery-lead {
  grid-column: span 2 / span 2;
}

@media (prefers-reduced-motion: reduce) {
  ${NS} .rt2-olive-sway,
  ${NS} .rt2-ranunculus-sway,
  ${NS} .rt2-petal-drift,
  ${NS} .rt2-clay-breathe {
    animation: none !important;
  }
}
`;

export const roseTerracottaV2ResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} .rt2-section {
    padding-top: 4rem;
    padding-bottom: 4rem;
    padding-left: 1.75rem;
    padding-right: 1.75rem;
  }

  ${NS} .rt2-couple-grid,
  ${NS} .rt2-events-grid {
    gap: 1.75rem;
  }
}

@media (max-width: 640px) {
  ${NS} .rt2-section {
    padding-top: 3rem;
    padding-bottom: 3rem;
    padding-left: 1.125rem;
    padding-right: 1.125rem;
  }

  ${NS} .rt2-couple-grid,
  ${NS} .rt2-events-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
  }

  ${NS} .rt2-gallery-lead {
    grid-column: span 1 / span 1;
  }
}

${NS}[data-inv-viewport="tablet"] .rt2-section {
  padding-top: 4rem;
  padding-bottom: 4rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

${NS}[data-inv-viewport="tablet"] .rt2-couple-grid,
${NS}[data-inv-viewport="tablet"] .rt2-events-grid {
  gap: 1.75rem;
}

${NS}[data-inv-viewport="mobile"] .rt2-section {
  padding-top: 3rem;
  padding-bottom: 3rem;
  padding-left: 1.125rem;
  padding-right: 1.125rem;
}

${NS}[data-inv-viewport="mobile"] .rt2-couple-grid,
${NS}[data-inv-viewport="mobile"] .rt2-events-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
}

${NS}[data-inv-viewport="mobile"] .rt2-gallery-lead {
  grid-column: span 1 / span 1;
}

${NS}[data-inv-viewport="mobile"] .rt2-edge-orn {
  display: none !important;
}

${NS}[data-inv-viewport="mobile"] .rt2-quote-petals {
  width: 12.5rem !important;
}

${NS}[data-inv-viewport="mobile"] .rt2-cover-grid {
  grid-template-columns: minmax(0, 1fr) !important;
  gap: 0.75rem !important;
}

${NS}[data-inv-viewport="mobile"] .rt2-cover-arch {
  width: 120px !important;
}

${NS}[data-inv-viewport="mobile"] .rt2-cover-copy {
  align-items: center !important;
  text-align: center !important;
}

${NS}[data-inv-viewport="mobile"] .rt2-cover-title {
  font-size: 1.65rem !important;
  line-height: 1.08 !important;
}
`;
