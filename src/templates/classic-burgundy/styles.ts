const NS = ".kn-tpl-classic-burgundy";

export const classicBurgundyBaseCss = `
@keyframes kn-tpl-classic-burgundy-reveal {
  from { opacity: 0; transform: scale(0.985); }
  to { opacity: 1; transform: scale(1); }
}

${NS} {
  --kn-tpl-font-display: var(--font-playfair), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-cormorant), Georgia, "Times New Roman", serif;
  --kn-tpl-font-accent: var(--font-cinzel), Georgia, "Times New Roman", serif;
  --kn-tpl-font-script: var(--font-pinyon), cursive;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);
  --section-y: clamp(4.75rem, 10vw, 7.5rem);
  --content-max: 68rem;
  --prose-max: 40rem;
  font-family: var(--kn-tpl-font-body);
  font-size: 16px;
  background-image: radial-gradient(
    ellipse at top,
    color-mix(in srgb, var(--accent) 8%, transparent),
    transparent 62%
  );
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  letter-spacing: 0.015em;
  text-wrap: balance;
}

${NS} .burgundy-script {
  font-family: var(--kn-tpl-font-script);
  font-weight: 400;
  line-height: 1.15;
}

${NS} .section {
  padding-block: var(--section-y);
}

${NS} .section-inner {
  max-width: var(--content-max);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.65rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--accent);
}

${NS} .section-divider {
  height: 5px;
  border-top: 1px solid color-mix(in srgb, var(--accent) 45%, var(--border));
  border-bottom: 1px solid color-mix(in srgb, var(--accent) 45%, var(--border));
  background: transparent;
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 3px double var(--accent);
  border-radius: 2px;
  padding: 0.65rem 1.75rem;
  color: var(--text-primary);
  background: transparent;
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.68rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  transition: background-color 0.45s cubic-bezier(0.25, 0.46, 0.45, 0.94), color 0.45s;
}

${NS} .btn-editorial:hover:not(:disabled) {
  background-color: var(--accent);
  color: #faf6f0;
}

${NS} .btn-editorial-filled {
  border: 3px double var(--accent);
  background-color: var(--accent);
  color: #faf6f0;
  font-family: var(--kn-tpl-font-accent);
  letter-spacing: 0.24em;
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  background-color: var(--text-primary);
  border-color: var(--text-primary);
  color: var(--bg-primary);
}

${NS} .input-editorial {
  border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
  border-radius: 0;
  padding: 0.85rem 1rem;
  background-color: var(--bg-elevated);
}

${NS} [data-kn-role="luxury-double-frame"] {
  border: 1px solid color-mix(in srgb, var(--accent) 48%, var(--border));
  padding: 6px;
  background: var(--bg-elevated);
  box-shadow: 0 22px 48px -30px rgba(74, 24, 30, 0.35);
  animation: kn-tpl-classic-burgundy-reveal 0.95s cubic-bezier(0.25, 0.46, 0.45, 0.94) both;
}

${NS} [data-kn-role="luxury-double-inner"] {
  border: 1px solid color-mix(in srgb, var(--accent) 32%, var(--border));
}

${NS} [data-kn-role="luxury-crest"] {
  font-family: var(--kn-tpl-font-accent);
  letter-spacing: 0.14em;
  border: 3px double color-mix(in srgb, var(--accent) 70%, transparent);
}
`;

export const classicBurgundyResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.75rem;
  }
  ${NS} [data-kn-role="luxury-couple-grid"] {
    grid-template-columns: 1fr;
    gap: 2.5rem;
    max-width: 28rem;
    margin-inline: auto;
  }
  ${NS} [data-kn-role="luxury-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3.5rem;
  }
  ${NS} [data-kn-role="luxury-gallery-grid"] {
    grid-template-columns: 1fr;
    gap: 1.25rem;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.75rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-cover-stage"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-cover-photo"] {
  margin-bottom: 0;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-cover-copy"],
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-cover-cta"] {
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-couple-grid"] {
  grid-template-columns: 1fr;
  gap: 2.5rem;
  max-width: 28rem;
  margin-inline: auto;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-couple-divider-line"] {
  display: none;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3.5rem;
}
${NS}[data-inv-viewport="mobile"] .section-inner {
  padding-inline: 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-couple-grid"] {
  grid-template-columns: 1fr;
  gap: 2.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-couple-divider-line"] {
  display: none;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-events-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-gallery-grid"] {
  grid-template-columns: 1fr;
  gap: 1.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-cover-stage"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.25rem;
  padding: 2rem 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-cover-photo"] {
  max-width: 225px;
  margin-bottom: 0;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-cover-copy"],
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-cover-cta"] {
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="luxury-cover-title"] {
  font-size: 1.85rem;
  line-height: 1.12;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="luxury-cover-title"] {
  font-size: 2.65rem;
}
`;
