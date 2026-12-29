const NS = ".kn-tpl-classic-signature-v2";

export const classicSignatureV2BaseCss = `
@keyframes kn-tpl-classic-signature-v2-sheen {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

@keyframes kn-tpl-classic-signature-v2-branch-sway {
  0%, 100% { transform: rotate(-1.2deg) translate3d(0, 0, 0); }
  50% { transform: rotate(1.4deg) translate3d(0, -4px, 0); }
}

@keyframes kn-tpl-classic-signature-v2-crest-breath {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.035); }
}

@keyframes kn-tpl-classic-signature-v2-seal-gleam {
  0%, 100% { filter: drop-shadow(0 2px 6px rgba(110, 83, 41, 0.25)); }
  50% { filter: drop-shadow(0 4px 12px rgba(210, 180, 124, 0.55)); }
}

${NS} .cs2-branch-sway {
  animation: kn-tpl-classic-signature-v2-branch-sway 8.8s ease-in-out infinite;
  will-change: transform;
}

${NS} .cs2-crest-breath {
  animation: kn-tpl-classic-signature-v2-crest-breath 9.4s ease-in-out infinite;
  will-change: transform;
}

${NS} .cs2-seal-gleam {
  animation: kn-tpl-classic-signature-v2-seal-gleam 6.6s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  ${NS} .cs2-branch-sway,
  ${NS} .cs2-crest-breath,
  ${NS} .cs2-seal-gleam {
    animation: none;
  }
}

${NS} {
  --cs2-ivory: #f7f1e6;
  --cs2-vellum: #efe6d5;
  --cs2-paper-bright: #fcf8f0;
  --cs2-ink: #151311;
  --cs2-ink-soft: #26221e;
  --cs2-graphite: #4f4840;
  --cs2-graphite-muted: #685f54;
  --cs2-champagne: #d2b47c;
  --cs2-champagne-mid: #9f7e48;
  --cs2-champagne-ink: #6e5329;
  --cs2-rule-light: rgba(110, 83, 41, 0.24);
  --cs2-rule-strong: rgba(21, 19, 17, 0.72);
  --cs2-rule-dark: rgba(210, 180, 124, 0.34);

  --bg-primary: var(--cs2-ivory);
  --bg-secondary: var(--cs2-vellum);
  --bg-elevated: var(--cs2-paper-bright);
  --text-primary: var(--cs2-ink);
  --text-secondary: var(--cs2-graphite);
  --text-tertiary: var(--cs2-graphite-muted);
  --accent: var(--cs2-champagne-ink);
  --accent-light: var(--cs2-champagne);
  --accent-muted: var(--cs2-champagne-mid);
  --border: var(--cs2-rule-light);
  --border-subtle: rgba(110, 83, 41, 0.16);
  --muted: #e5dac5;
  --foreground: var(--cs2-ink);
  --background: var(--cs2-ivory);

  --kn-tpl-font-display: var(--font-bodoni), Georgia, "Times New Roman", serif;
  --kn-tpl-font-names: var(--font-bodoni), var(--font-italiana), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-source-serif), Georgia, "Times New Roman", serif;
  --kn-tpl-font-accent: var(--font-italiana), var(--font-bodoni), Georgia, serif;

  font-family: var(--kn-tpl-font-body);
  font-size: 16px;
  line-height: 1.75;
  color: var(--cs2-ink);
  background-color: var(--cs2-ivory);
  overflow-x: clip;
}

${NS} .font-display {
  font-family: var(--kn-tpl-font-display);
}

${NS} .font-body {
  font-family: var(--kn-tpl-font-body);
}

${NS} .cs2-font-accent {
  font-family: var(--kn-tpl-font-accent);
}

${NS} .cs2-surface-vellum {
  position: relative;
  background-color: var(--cs2-ivory);
  background-image:
    linear-gradient(180deg, rgba(247, 241, 230, 0.9), rgba(247, 241, 230, 0.94)),
    url("/images/templates/classic-signature-v2/cotton-vellum.webp");
  background-size: cover, 460px 460px;
  background-position: center, center;
  color: var(--cs2-ink);
}

${NS} .cs2-surface-vellum-warm {
  position: relative;
  background-color: var(--cs2-vellum);
  background-image:
    linear-gradient(180deg, rgba(239, 230, 213, 0.88), rgba(239, 230, 213, 0.92)),
    url("/images/templates/classic-signature-v2/cotton-vellum.webp");
  background-size: cover, 460px 460px;
  background-position: center, center;
  color: var(--cs2-ink);
}

${NS} .cs2-surface-ink {
  position: relative;
  background-color: var(--cs2-ink);
  background-image: radial-gradient(circle at 22% 18%, rgba(210, 180, 124, 0.08), transparent 58%);
  color: #f6f0e4;
}

${NS} .cs2-section {
  padding-top: clamp(4.25rem, 8.5vw, 7rem);
  padding-bottom: clamp(4.25rem, 8.5vw, 7rem);
  padding-left: clamp(1.25rem, 4vw, 2.75rem);
  padding-right: clamp(1.25rem, 4vw, 2.75rem);
}

${NS} .cs2-inner {
  width: 100%;
  max-width: 72rem;
  margin-left: auto;
  margin-right: auto;
}

${NS} .cs2-eyebrow {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.72rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.26em;
  line-height: 1.5;
  color: var(--cs2-champagne-ink);
}

${NS} .cs2-eyebrow-dark {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.72rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.26em;
  line-height: 1.5;
  color: var(--cs2-champagne);
}

${NS} .cs2-plate-card {
  background-color: rgba(252, 248, 240, 0.92);
  border: 1px solid var(--cs2-rule-light);
  box-shadow:
    inset 0 0 0 4px rgba(247, 241, 230, 0.8),
    inset 0 0 0 5px rgba(110, 83, 41, 0.12),
    0 20px 52px -34px rgba(21, 19, 17, 0.22);
}

${NS} .cs2-input {
  width: 100%;
  min-height: 44px;
  padding: 0.65rem 0.9rem;
  background-color: var(--cs2-paper-bright);
  color: var(--cs2-ink);
  border: 1px solid var(--cs2-rule-light);
  border-radius: 0px;
  font-family: var(--kn-tpl-font-body);
  font-size: 1rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

${NS} .cs2-input:focus {
  outline: none;
  border-color: var(--cs2-ink);
  box-shadow: 0 0 0 2px rgba(21, 19, 17, 0.12);
}

${NS} .cs2-btn-ink {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.65rem 1.55rem;
  background-color: var(--cs2-ink);
  color: var(--cs2-ivory);
  border: 1px solid var(--cs2-ink);
  border-radius: 0px;
  font-family: var(--kn-tpl-font-body);
  font-size: 0.75rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.22em;
  transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
  cursor: pointer;
}

${NS} .cs2-btn-ink:hover:not(:disabled) {
  background-color: #2b2622;
  border-color: var(--cs2-champagne-mid);
}

${NS} .cs2-btn-ink:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

${NS} .cs2-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.625rem 1.45rem;
  background-color: transparent;
  color: var(--cs2-ink);
  border: 1px solid rgba(21, 19, 17, 0.34);
  border-radius: 0px;
  font-family: var(--kn-tpl-font-body);
  font-size: 0.75rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
  cursor: pointer;
}

${NS} .cs2-btn-outline:hover:not(:disabled) {
  background-color: var(--cs2-ink);
  color: var(--cs2-ivory);
  border-color: var(--cs2-ink);
}

${NS} .cs2-cover-shell {
  display: grid;
  grid-template-columns: 3.25rem minmax(0, 1.08fr) minmax(0, 0.92fr);
}

${NS} .cs2-dossier-row {
  display: grid;
  grid-template-columns: minmax(0, 0.45fr) minmax(0, 0.55fr);
  gap: 2.25rem 3.5rem;
  align-items: center;
}

${NS} .cs2-dossier-row-reverse {
  grid-template-columns: minmax(0, 0.55fr) minmax(0, 0.45fr);
}

${NS} .cs2-programme-row {
  display: grid;
  grid-template-columns: minmax(8.5rem, 0.26fr) minmax(0, 0.74fr);
  gap: 1.25rem 2.5rem;
  padding-top: 2rem;
  padding-bottom: 2rem;
  border-top: 1px solid var(--cs2-rule-dark);
}

${NS} .cs2-programme-row:last-child {
  border-bottom: 1px solid var(--cs2-rule-dark);
}

${NS} .cs2-image-filter {
  filter: grayscale(0.22) contrast(1.04) sepia(0.06);
}

${NS} .cs2-tabular {
  font-variant-numeric: tabular-nums;
}

${NS} .cs2-heading-balance {
  text-wrap: balance;
}

${NS} [data-kn-template-component="signature-floating-bar"],
${NS} [data-kn-template-component="signature-music-widget"] {
  --bg-primary: #151311;
  --bg-elevated: #1b1815;
  --text-primary: #f7f1e6;
  --foreground: #f7f1e6;
  --text-secondary: #d2b47c;
  --text-tertiary: #b9ab94;
  --accent: #d2b47c;
  --border: rgba(210, 180, 124, 0.36);
  color: #f7f1e6;
}
`;

export const classicSignatureV2ResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} .cs2-section {
    padding-top: 4rem;
    padding-bottom: 4rem;
    padding-left: 1.75rem;
    padding-right: 1.75rem;
  }

  ${NS} .cs2-cover-shell {
    grid-template-columns: minmax(0, 1fr);
  }

  ${NS} .cs2-dossier-row,
  ${NS} .cs2-dossier-row-reverse {
    gap: 1.75rem 2.25rem;
  }
}

@media (max-width: 640px) {
  ${NS} .cs2-section {
    padding-top: 3rem;
    padding-bottom: 3rem;
    padding-left: 1.125rem;
    padding-right: 1.125rem;
  }

  ${NS} .cs2-dossier-row,
  ${NS} .cs2-dossier-row-reverse {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.35rem;
  }

  ${NS} .cs2-programme-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.85rem;
    padding-top: 1.65rem;
    padding-bottom: 1.65rem;
  }
}

${NS}[data-inv-viewport="tablet"] .cs2-section {
  padding-top: 4rem;
  padding-bottom: 4rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

${NS}[data-inv-viewport="tablet"] .cs2-cover-shell {
  grid-template-columns: minmax(0, 1fr);
}

${NS}[data-inv-viewport="tablet"] .cs2-dossier-row,
${NS}[data-inv-viewport="tablet"] .cs2-dossier-row-reverse {
  gap: 1.75rem 2.25rem;
}

${NS}[data-inv-viewport="mobile"] .cs2-section {
  padding-top: 3rem;
  padding-bottom: 3rem;
  padding-left: 1.125rem;
  padding-right: 1.125rem;
}

${NS}[data-inv-viewport="mobile"] .cs2-cover-shell {
  grid-template-columns: minmax(0, 1fr);
}

${NS}[data-inv-viewport="mobile"] .cs2-dossier-row,
${NS}[data-inv-viewport="mobile"] .cs2-dossier-row-reverse {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.35rem;
}

${NS}[data-inv-viewport="mobile"] .cs2-programme-row {
  grid-template-columns: minmax(0, 1fr);
  gap: 0.85rem;
  padding-top: 1.65rem;
  padding-bottom: 1.65rem;
}

${NS}[data-inv-viewport="mobile"] .cs2-edge-orn,
${NS}[data-inv-viewport="mobile"] .cs2-desktop-only,
${NS}[data-inv-viewport="tablet"] .cs2-desktop-only {
  display: none !important;
}

${NS}[data-inv-viewport="mobile"] .cs2-cover-title {
  font-size: 2.25rem !important;
  line-height: 1.06 !important;
}
`;
