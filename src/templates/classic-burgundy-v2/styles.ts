const NS = ".kn-tpl-classic-burgundy-v2";

export const classicBurgundyV2BaseCss = `
@keyframes kn-tpl-classic-burgundy-v2-part-left {
  from { transform: translateX(0); opacity: 1; }
  to { transform: translateX(-18px); opacity: 0; }
}

@keyframes kn-tpl-classic-burgundy-v2-part-right {
  from { transform: translateX(0); opacity: 1; }
  to { transform: translateX(18px); opacity: 0; }
}

@keyframes kn-tpl-classic-burgundy-v2-melati-sway {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(0, -5px, 0) rotate(1.4deg); }
}

@keyframes kn-tpl-classic-burgundy-v2-crest-gleam {
  0%, 100% { transform: scale(1); filter: brightness(1); }
  50% { transform: scale(1.028); filter: brightness(1.1); }
}

@keyframes kn-tpl-classic-burgundy-v2-seal-breathe {
  0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.92; }
  50% { transform: scale(1.03) rotate(-1.5deg); opacity: 1; }
}

${NS} .bk-melati-sway {
  animation: kn-tpl-classic-burgundy-v2-melati-sway 9s ease-in-out infinite;
  will-change: transform;
}

${NS} .bk-crest-gleam {
  animation: kn-tpl-classic-burgundy-v2-crest-gleam 7.5s ease-in-out infinite;
  will-change: transform, filter;
}

${NS} .bk-seal-breathe {
  animation: kn-tpl-classic-burgundy-v2-seal-breathe 8.5s ease-in-out infinite;
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  ${NS} .bk-melati-sway,
  ${NS} .bk-crest-gleam,
  ${NS} .bk-seal-breathe {
    animation: none;
  }
}

${NS} {
  --bk-burgundy: #260c11;
  --bk-burgundy-elev: #341118;
  --bk-gold: #c8a25a;
  --bk-gold-light: #dfd0ad;
  --bk-gold-ink: #7d5c24;
  --bk-bone: #f6efe4;
  --bk-bone-soft: #ede3d3;
  --bk-ink: #231416;
  --bk-ink-muted: #5a4044;
  --bk-silk-text: #f5ecdf;
  --bk-silk-muted: #d7c5af;
  --bk-rule-dark: rgba(200, 162, 90, 0.34);
  --bk-rule-light: rgba(125, 92, 36, 0.28);

  --bg-primary: var(--bk-bone);
  --bg-secondary: var(--bk-bone-soft);
  --bg-elevated: #fbf7f0;
  --text-primary: var(--bk-ink);
  --text-secondary: var(--bk-ink-muted);
  --text-tertiary: #6e5457;
  --accent: var(--bk-gold-ink);
  --accent-light: var(--bk-gold);
  --border: var(--bk-rule-light);
  --muted: #e6dac6;

  --kn-tpl-font-display: var(--font-playfair), Georgia, "Times New Roman", serif;
  --kn-tpl-font-names: var(--font-playfair), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-source-serif), Georgia, "Times New Roman", serif;
  --kn-tpl-font-accent: var(--font-marcellus), Georgia, "Times New Roman", serif;

  font-family: var(--kn-tpl-font-body);
  font-size: 16px;
  line-height: 1.75;
  color: var(--bk-ink);
  background-color: var(--bk-bone);
  overflow-x: clip;
}

${NS} .font-display {
  font-family: var(--kn-tpl-font-display);
}

${NS} .font-body {
  font-family: var(--kn-tpl-font-body);
}

${NS} .bk-font-accent {
  font-family: var(--kn-tpl-font-accent);
}

${NS} .bk-surface-silk {
  background-color: var(--bk-burgundy);
  background-image:
    linear-gradient(180deg, rgba(38, 12, 17, 0.86), rgba(38, 12, 17, 0.92)),
    url("/images/templates/balai-keraton/silk-burgundy.jpg");
  background-size: cover, 520px 520px;
  background-position: center, center;
  color: var(--bk-silk-text);
}

${NS} [data-kn-template-component="burgundy-floating-bar"],
${NS} [data-kn-template-component="burgundy-music-widget"] {
  --text-primary: #f5ecdf;
  --foreground: #f5ecdf;
  --text-secondary: #dfd0ad;
  --bg-elevated: #260c11;
  --border: rgba(200, 162, 90, 0.45);
  color: #f5ecdf;
}

${NS} .bk-surface-bone {
  position: relative;
  background-color: var(--bk-bone);
  background-image:
    linear-gradient(180deg, rgba(246, 239, 228, 0.92), rgba(246, 239, 228, 0.95)),
    url("/images/templates/balai-keraton/bone-paper.jpg");
  background-size: cover, 520px 520px;
  background-position: center, center;
  color: var(--bk-ink);
}

${NS} .bk-surface-bone-soft {
  position: relative;
  background-color: var(--bk-bone-soft);
  background-image:
    linear-gradient(180deg, rgba(237, 227, 211, 0.9), rgba(237, 227, 211, 0.94)),
    url("/images/templates/balai-keraton/bone-paper.jpg");
  background-size: cover, 520px 520px;
  background-position: center, center;
  color: var(--bk-ink);
}

${NS} .bk-cover-frame {
  border: 1px solid var(--bk-rule-dark);
  box-shadow: inset 0 0 0 1px rgba(200, 162, 90, 0.14);
}

${NS} .bk-arch-door {
  border-radius: 999px 999px 4px 4px;
  border: 1px solid rgba(200, 162, 90, 0.55);
  box-shadow:
    inset 0 0 0 6px rgba(38, 12, 17, 0.72),
    inset 0 0 0 7px rgba(200, 162, 90, 0.28),
    0 24px 60px -28px rgba(0, 0, 0, 0.75);
}

${NS} .bk-eyebrow {
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.75rem;
  letter-spacing: 0.22em;
  line-height: 1.5;
  color: var(--bk-gold-ink);
}

${NS} .bk-eyebrow-dark {
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.75rem;
  letter-spacing: 0.22em;
  line-height: 1.5;
  color: var(--bk-gold);
}

${NS} .bk-section {
  padding-top: clamp(4.25rem, 8.5vw, 7rem);
  padding-bottom: clamp(4.25rem, 8.5vw, 7rem);
  padding-left: clamp(1.25rem, 4vw, 2.75rem);
  padding-right: clamp(1.25rem, 4vw, 2.75rem);
}

${NS} .bk-inner {
  width: 100%;
  max-width: 70rem;
  margin-left: auto;
  margin-right: auto;
}

${NS} .bk-btn-silk {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  min-height: 46px;
  padding: 0.75rem 2rem;
  background-color: var(--bk-gold);
  color: var(--bk-burgundy);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.875rem;
  letter-spacing: 0.14em;
  border: 1px solid var(--bk-gold-light);
  border-radius: 2px;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
  cursor: pointer;
}

${NS} .bk-btn-silk:hover {
  background-color: #d8b56f;
  transform: translateY(-1px);
}

${NS} .bk-btn-silk:focus-visible {
  outline: 2px solid var(--bk-gold-light);
  outline-offset: 3px;
}

${NS} .bk-btn-bone {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.625rem 1.5rem;
  background-color: var(--bk-burgundy);
  color: var(--bk-silk-text);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.8125rem;
  letter-spacing: 0.12em;
  border: 1px solid var(--bk-burgundy);
  border-radius: 2px;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
  cursor: pointer;
}

${NS} .bk-btn-bone:hover {
  background-color: #3c151c;
}

${NS} .bk-btn-bone:focus-visible {
  outline: 2px solid var(--bk-gold-ink);
  outline-offset: 2px;
}

${NS} .bk-btn-outline-bone {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.625rem 1.35rem;
  background-color: transparent;
  color: var(--bk-burgundy);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.8125rem;
  letter-spacing: 0.1em;
  border: 1px solid var(--bk-rule-light);
  border-radius: 2px;
  transition: background-color 0.2s ease, border-color 0.2s ease;
  cursor: pointer;
}

${NS} .bk-btn-outline-bone:hover {
  background-color: rgba(125, 92, 36, 0.08);
  border-color: var(--bk-gold-ink);
}

${NS} .bk-btn-outline-bone:focus-visible {
  outline: 2px solid var(--bk-gold-ink);
  outline-offset: 2px;
}

${NS} .bk-input {
  width: 100%;
  min-height: 44px;
  padding: 0.65rem 0.875rem;
  background-color: #fcf8f2;
  color: var(--bk-ink);
  border: 1px solid var(--bk-rule-light);
  border-radius: 2px;
  font-family: var(--kn-tpl-font-body);
  font-size: 1rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

${NS} .bk-input:focus {
  outline: none;
  border-color: var(--bk-gold-ink);
  box-shadow: 0 0 0 2px rgba(125, 92, 36, 0.16);
}

${NS} .bk-hairline-plate {
  background-color: rgba(251, 247, 240, 0.9);
  border: 1px solid var(--bk-rule-light);
  box-shadow: 0 18px 44px -30px rgba(38, 12, 17, 0.28);
}

${NS} .bk-entering-left {
  animation: kn-tpl-classic-burgundy-v2-part-left 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

${NS} .bk-entering-right {
  animation: kn-tpl-classic-burgundy-v2-part-right 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

${NS} .bk-ledger-row {
  display: grid;
  grid-template-columns: minmax(9.5rem, 0.28fr) minmax(0, 0.72fr);
  gap: 1.5rem 2.5rem;
  padding-top: 2.25rem;
  padding-bottom: 2.25rem;
  border-top: 1px solid var(--bk-rule-light);
}

${NS} .bk-ledger-row:last-child {
  border-bottom: 1px solid var(--bk-rule-light);
}

${NS} .bk-diptych-row {
  display: grid;
  grid-template-columns: minmax(0, 0.44fr) minmax(0, 0.56fr);
  gap: 2.25rem 3.5rem;
  align-items: center;
}

${NS} .bk-diptych-row-reverse {
  grid-template-columns: minmax(0, 0.56fr) minmax(0, 0.44fr);
}

${NS} .bk-tapestry-wide {
  grid-column: span 2 / span 2;
}

${NS} .bk-heading-balance {
  text-wrap: balance;
}

${NS} .bk-tabular {
  font-variant-numeric: tabular-nums;
}

${NS} .bk-image-filter {
  filter: contrast(1.03) saturate(0.95) sepia(0.04);
}
`;

export const classicBurgundyV2ResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} .bk-section {
    padding-top: 4rem;
    padding-bottom: 4rem;
    padding-left: 1.75rem;
    padding-right: 1.75rem;
  }

  ${NS} .bk-diptych-row,
  ${NS} .bk-diptych-row-reverse {
    gap: 1.75rem 2.25rem;
  }
}

@media (max-width: 640px) {
  ${NS} .bk-section {
    padding-top: 3rem;
    padding-bottom: 3rem;
    padding-left: 1.125rem;
    padding-right: 1.125rem;
  }

  ${NS} .bk-ledger-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.875rem;
    padding-top: 1.75rem;
    padding-bottom: 1.75rem;
  }

  ${NS} .bk-diptych-row,
  ${NS} .bk-diptych-row-reverse {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
  }

  ${NS} .bk-tapestry-wide {
    grid-column: span 1 / span 1;
  }
}

${NS}[data-inv-viewport="tablet"] .bk-section {
  padding-top: 4rem;
  padding-bottom: 4rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

${NS}[data-inv-viewport="tablet"] .bk-diptych-row,
${NS}[data-inv-viewport="tablet"] .bk-diptych-row-reverse {
  gap: 1.75rem 2.25rem;
}

${NS}[data-inv-viewport="mobile"] .bk-section {
  padding-top: 3rem;
  padding-bottom: 3rem;
  padding-left: 1.125rem;
  padding-right: 1.125rem;
}

${NS}[data-inv-viewport="mobile"] .bk-ledger-row {
  grid-template-columns: minmax(0, 1fr);
  gap: 0.875rem;
  padding-top: 1.75rem;
  padding-bottom: 1.75rem;
}

${NS}[data-inv-viewport="mobile"] .bk-diptych-row,
${NS}[data-inv-viewport="mobile"] .bk-diptych-row-reverse {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
}

${NS}[data-inv-viewport="mobile"] .bk-tapestry-wide {
  grid-column: span 1 / span 1;
}

${NS}[data-inv-viewport="mobile"] .bk-edge-orn {
  display: none !important;
}

${NS}[data-inv-viewport="mobile"] .bk-cover-grid {
  grid-template-columns: minmax(0, 1fr) !important;
  gap: 1rem !important;
}

${NS}[data-inv-viewport="mobile"] .bk-cover-copy {
  align-items: center !important;
  text-align: center !important;
}

${NS}[data-inv-viewport="mobile"] .bk-cover-title {
  font-size: 1.65rem !important;
  line-height: 1.1 !important;
}

${NS}[data-inv-viewport="mobile"] .bk-cover-guest {
  text-align: center !important;
}

${NS}[data-inv-viewport="mobile"] .bk-cover-crest {
  align-self: center !important;
}

${NS}[data-inv-viewport="mobile"] .bk-cover-rule {
  justify-content: center !important;
  margin-left: auto;
  margin-right: auto;
}

${NS}[data-inv-viewport="mobile"] .bk-cover-arch {
  width: 132px !important;
}
`;
