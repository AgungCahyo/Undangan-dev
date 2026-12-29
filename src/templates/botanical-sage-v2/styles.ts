const NS = ".kn-tpl-botanical-sage-v2";

export const botanicalSageV2BaseCss = `
@keyframes kn-tpl-botanical-sage-v2-lift {
  from { opacity: 0.92; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes kn-tpl-botanical-sage-v2-leaf-drift {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(0, -6px, 0) rotate(1.6deg); }
}

@keyframes kn-tpl-botanical-sage-v2-crown-breath {
  0%, 100% { transform: scale(1) translate3d(0, 0, 0); opacity: 0.9; }
  50% { transform: scale(1.035) translate3d(0, -2px, 0); opacity: 1; }
}

@keyframes kn-tpl-botanical-sage-v2-wreath-pulse {
  0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.2; }
  50% { transform: scale(1.04) rotate(2deg); opacity: 0.3; }
}

${NS} .bs2-leaf-drift {
  animation: kn-tpl-botanical-sage-v2-leaf-drift 8.5s ease-in-out infinite;
  will-change: transform;
}

${NS} .bs2-leaf-drift-slow {
  animation: kn-tpl-botanical-sage-v2-leaf-drift 10.5s ease-in-out infinite reverse;
  will-change: transform;
}

${NS} .bs2-crown-breath {
  animation: kn-tpl-botanical-sage-v2-crown-breath 7.5s ease-in-out infinite;
  will-change: transform, opacity;
}

${NS} .bs2-wreath-pulse {
  animation: kn-tpl-botanical-sage-v2-wreath-pulse 11s ease-in-out infinite;
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  ${NS} .bs2-leaf-drift,
  ${NS} .bs2-leaf-drift-slow,
  ${NS} .bs2-crown-breath,
  ${NS} .bs2-wreath-pulse {
    animation: none;
  }
}

${NS} {
  --bs2-cypress: #16291e;
  --bs2-cypress-elev: #20382a;
  --bs2-sage: #486853;
  --bs2-sage-soft: #63826d;
  --bs2-brass: #b79c68;
  --bs2-brass-light: #e2d2ae;
  --bs2-brass-ink: #6a562d;
  --bs2-stone: #f3f6f1;
  --bs2-mist: #e7ede5;
  --bs2-ink: #18261d;
  --bs2-ink-muted: #43574a;
  --bs2-ink-soft: #5c7063;
  --bs2-cypress-text: #f1f5ef;
  --bs2-cypress-muted: #c9d6cb;
  --bs2-rule-dark: rgba(183, 156, 104, 0.38);
  --bs2-rule-light: rgba(36, 61, 45, 0.2);

  --bg-primary: var(--bs2-stone);
  --bg-secondary: var(--bs2-mist);
  --bg-elevated: #fbfcf9;
  --text-primary: var(--bs2-ink);
  --text-secondary: var(--bs2-ink-muted);
  --text-tertiary: var(--bs2-ink-soft);
  --accent: var(--bs2-sage);
  --accent-light: var(--bs2-brass);
  --border: var(--bs2-rule-light);
  --muted: #dce4da;

  --kn-tpl-font-display: var(--font-cormorant), Georgia, "Times New Roman", serif;
  --kn-tpl-font-names: var(--font-cormorant), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-jakarta), system-ui, -apple-system, sans-serif;
  --kn-tpl-font-accent: var(--font-jakarta), system-ui, -apple-system, sans-serif;

  font-family: var(--kn-tpl-font-body);
  font-size: 16px;
  line-height: 1.72;
  color: var(--bs2-ink);
  background-color: var(--bs2-stone);
  overflow-x: clip;
}

${NS} .font-display {
  font-family: var(--kn-tpl-font-display);
}

${NS} .font-body {
  font-family: var(--kn-tpl-font-body);
}

${NS} .bs2-font-accent {
  font-family: var(--kn-tpl-font-accent);
}

${NS} .bs2-surface-cypress {
  background-color: var(--bs2-cypress);
  background-image:
    linear-gradient(180deg, rgba(22, 41, 30, 0.84), rgba(22, 41, 30, 0.92)),
    url("/images/templates/botanical-sage-v2/cypress-silk.jpg");
  background-size: cover, 480px 480px;
  background-position: center, center;
  color: var(--bs2-cypress-text);
}

${NS} [data-kn-template-component="botanical-floating-bar"],
${NS} [data-kn-template-component="botanical-music-widget"] {
  --text-primary: #f1f5ef;
  --foreground: #f1f5ef;
  --text-secondary: #c9d6cb;
  --bg-elevated: #16291e;
  --border: rgba(183, 156, 104, 0.48);
  color: #f1f5ef;
}

${NS} .bs2-surface-stone {
  background-color: var(--bs2-stone);
  background-image:
    linear-gradient(180deg, rgba(243, 246, 241, 0.9), rgba(243, 246, 241, 0.94)),
    url("/images/templates/botanical-sage-v2/limestone-grain.jpg");
  background-size: cover, 520px 520px;
  background-position: center, center;
  color: var(--bs2-ink);
}

${NS} .bs2-surface-mist {
  background-color: var(--bs2-mist);
  background-image:
    linear-gradient(180deg, rgba(231, 237, 229, 0.9), rgba(231, 237, 229, 0.94)),
    url("/images/templates/botanical-sage-v2/limestone-grain.jpg");
  background-size: cover, 520px 520px;
  background-position: center, center;
  color: var(--bs2-ink);
}

${NS} .bs2-pavilion-frame {
  border: 1px solid var(--bs2-rule-dark);
  box-shadow:
    inset 0 0 0 1px rgba(183, 156, 104, 0.14),
    0 24px 64px -32px rgba(9, 19, 13, 0.72);
}

${NS} .bs2-glasshouse-pane {
  border: 1px solid rgba(183, 156, 104, 0.52);
  border-radius: 6px;
  box-shadow:
    inset 0 0 0 5px rgba(22, 41, 30, 0.68),
    inset 0 0 0 6px rgba(183, 156, 104, 0.25),
    0 20px 50px -24px rgba(0, 0, 0, 0.68);
}

${NS} .bs2-plate {
  background-color: rgba(251, 252, 249, 0.94);
  border: 1px solid var(--bs2-rule-light);
  border-radius: 4px;
  box-shadow: 0 16px 40px -28px rgba(22, 41, 30, 0.22);
}

${NS} .bs2-eyebrow {
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  line-height: 1.5;
  text-transform: uppercase;
  color: var(--bs2-brass-ink);
}

${NS} .bs2-eyebrow-dark {
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  line-height: 1.5;
  text-transform: uppercase;
  color: var(--bs2-brass-light);
}

${NS} .bs2-section {
  padding-top: clamp(4.25rem, 8.5vw, 7rem);
  padding-bottom: clamp(4.25rem, 8.5vw, 7rem);
  padding-left: clamp(1.25rem, 4vw, 2.75rem);
  padding-right: clamp(1.25rem, 4vw, 2.75rem);
}

${NS} .bs2-inner {
  width: 100%;
  max-width: 72rem;
  margin-left: auto;
  margin-right: auto;
}

${NS} .bs2-btn-cypress {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  min-height: 46px;
  padding: 0.75rem 2rem;
  background-color: var(--bs2-brass-light);
  color: var(--bs2-cypress);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  border: 1px solid var(--bs2-brass);
  border-radius: 4px;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
  cursor: pointer;
}

${NS} .bs2-btn-cypress:hover {
  background-color: #ecdfb9;
  transform: translateY(-1px);
}

${NS} .bs2-btn-cypress:focus-visible {
  outline: 2px solid var(--bs2-brass-light);
  outline-offset: 3px;
}

${NS} .bs2-btn-stone {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.65rem 1.5rem;
  background-color: var(--bs2-cypress);
  color: var(--bs2-cypress-text);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  border: 1px solid var(--bs2-cypress);
  border-radius: 4px;
  transition: background-color 0.2s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  cursor: pointer;
}

${NS} .bs2-btn-stone:hover {
  background-color: var(--bs2-cypress-elev);
}

${NS} .bs2-btn-stone:focus-visible {
  outline: 2px solid var(--bs2-sage);
  outline-offset: 2px;
}

${NS} .bs2-btn-outline-stone {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.625rem 1.35rem;
  background-color: transparent;
  color: var(--bs2-cypress);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  border: 1px solid rgba(36, 61, 45, 0.32);
  border-radius: 4px;
  transition: background-color 0.2s ease, border-color 0.2s ease;
  cursor: pointer;
}

${NS} .bs2-btn-outline-stone:hover {
  background-color: rgba(72, 104, 83, 0.08);
  border-color: var(--bs2-sage);
}

${NS} .bs2-btn-outline-stone:focus-visible {
  outline: 2px solid var(--bs2-sage);
  outline-offset: 2px;
}

${NS} .bs2-input {
  width: 100%;
  min-height: 44px;
  padding: 0.65rem 0.875rem;
  background-color: #fbfcf9;
  color: var(--bs2-ink);
  border: 1px solid rgba(36, 61, 45, 0.25);
  border-radius: 4px;
  font-family: var(--kn-tpl-font-body);
  font-size: 0.95rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

${NS} .bs2-input:focus {
  outline: none;
  border-color: var(--bs2-sage);
  box-shadow: 0 0 0 2px rgba(72, 104, 83, 0.16);
}

${NS} .bs2-gallery-lead {
  grid-column: span 2 / span 2;
}

${NS} .bs2-heading-balance {
  text-wrap: balance;
}

${NS} .bs2-tabular {
  font-variant-numeric: tabular-nums;
}

${NS} .bs2-image-filter {
  filter: contrast(1.02) saturate(0.96);
}

${NS} .bs2-couple-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2.5rem;
  align-items: start;
}

${NS} .bs2-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2rem;
}
`;

export const botanicalSageV2ResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} .bs2-section {
    padding-top: 4rem;
    padding-bottom: 4rem;
    padding-left: 1.75rem;
    padding-right: 1.75rem;
  }

  ${NS} .bs2-couple-grid,
  ${NS} .bs2-events-grid {
    gap: 1.75rem;
  }
}

@media (max-width: 640px) {
  ${NS} .bs2-section {
    padding-top: 3rem;
    padding-bottom: 3rem;
    padding-left: 1.125rem;
    padding-right: 1.125rem;
  }

  ${NS} .bs2-couple-grid,
  ${NS} .bs2-events-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
  }

  ${NS} .bs2-gallery-lead {
    grid-column: span 1 / span 1;
  }
}

${NS}[data-inv-viewport="tablet"] .bs2-section {
  padding-top: 4rem;
  padding-bottom: 4rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

${NS}[data-inv-viewport="tablet"] .bs2-couple-grid,
${NS}[data-inv-viewport="tablet"] .bs2-events-grid {
  gap: 1.75rem;
}

${NS}[data-inv-viewport="mobile"] .bs2-section {
  padding-top: 3rem;
  padding-bottom: 3rem;
  padding-left: 1.125rem;
  padding-right: 1.125rem;
}

${NS}[data-inv-viewport="mobile"] .bs2-couple-grid,
${NS}[data-inv-viewport="mobile"] .bs2-events-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
}

${NS}[data-inv-viewport="mobile"] .bs2-gallery-lead {
  grid-column: span 1 / span 1;
}

${NS}[data-inv-viewport="mobile"] .bs2-edge-orn {
  display: none !important;
}

${NS}[data-inv-viewport="mobile"] .bs2-cover-grid {
  grid-template-columns: minmax(0, 1fr) !important;
  gap: 0.9rem !important;
}

${NS}[data-inv-viewport="mobile"] .bs2-cover-title {
  font-size: 1.75rem !important;
  line-height: 1.08 !important;
}

${NS}[data-inv-viewport="mobile"] .bs2-quote-wreath {
  width: 12.5rem !important;
}
`;
