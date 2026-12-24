const NS = ".kn-tpl-coastal-navy";

export const coastalNavyBaseCss = `
@keyframes kn-tpl-coastal-navy-fade {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

${NS} {
  --kn-tpl-font-display: var(--font-baskerville), Georgia, "Times New Roman", serif;
  --kn-tpl-font-accent: var(--font-cinzel), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-dm-sans), system-ui, sans-serif;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);
  --section-y: clamp(4.25rem, 9vw, 6.75rem);
  --content-max: 70rem;
  --prose-max: 42rem;
  font-family: var(--kn-tpl-font-body);
  background-image: linear-gradient(
    180deg,
    color-mix(in srgb, var(--accent) 6%, transparent) 0%,
    transparent 16%,
    transparent 84%,
    color-mix(in srgb, var(--accent) 6%, transparent) 100%
  );
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  letter-spacing: 0.015em;
  font-weight: 400;
  text-wrap: balance;
}

${NS} .section {
  padding-block: var(--section-y);
}

${NS} .section-inner {
  max-width: var(--content-max);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.64rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--accent);
}

${NS} .section-divider {
  height: 1px;
  background: var(--text-primary);
  opacity: 0.16;
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid var(--text-primary);
  border-radius: 0;
  padding: 0.68rem 1.5rem;
  background-color: var(--text-primary);
  color: var(--bg-primary);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.66rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  transition: background-color 0.3s cubic-bezier(0.2, 0.7, 0.2, 1), color 0.3s;
}

${NS} .btn-editorial:hover:not(:disabled) {
  background-color: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

${NS} .btn-editorial-filled {
  border-radius: 0;
  background-color: var(--text-primary);
  border: 1px solid var(--text-primary);
  color: var(--bg-primary);
  font-family: var(--kn-tpl-font-display);
  letter-spacing: 0.22em;
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  background-color: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

${NS} .input-editorial {
  border: 1px solid var(--border);
  border-radius: 0;
  padding: 0.8rem 1rem;
  background: var(--bg-elevated);
}

${NS} [data-kn-role="gala-card"] {
  border: 1px solid color-mix(in srgb, var(--text-primary) 28%, var(--border));
  background: var(--bg-elevated);
  animation: kn-tpl-coastal-navy-fade 0.65s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}

${NS} [data-kn-role="gala-date-band"] {
  background-color: var(--text-primary);
  color: var(--bg-primary);
}

${NS} [data-kn-role="gala-closing"] {
  background-color: var(--text-primary);
  color: var(--bg-primary);
}
`;

export const coastalNavyResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.25rem;
  }
  ${NS} [data-kn-role="gala-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3.25rem;
  }
  ${NS} [data-kn-role="gala-event-card"] {
    grid-template-columns: 1fr;
  }
  ${NS} [data-kn-role="gala-gallery-grid"] {
    grid-template-columns: 1fr;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="gala-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3.25rem;
}
${NS}[data-inv-viewport="mobile"] .section-inner {
  padding-inline: 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-couple-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-event-card"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-story-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-gallery-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-stage"] {
  padding: 1.75rem 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-grid"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-photo"] {
  order: 0;
  max-width: 225px;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-copy"] {
  order: 0;
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-title"] {
  font-size: 1.7rem;
  line-height: 1.15;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="gala-cover-stage"] {
  padding-inline: 2rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="gala-cover-title"] {
  font-size: 2.35rem;
}
`;
