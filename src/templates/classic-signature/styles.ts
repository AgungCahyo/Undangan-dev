const NS = ".kn-tpl-classic-signature";

export const classicSignatureBaseCss = `
@keyframes kn-tpl-classic-signature-reveal {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

${NS} {
  --kn-tpl-font-display: var(--font-cormorant), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-dm-sans), system-ui, sans-serif;
  --kn-tpl-font-accent: var(--font-pinyon), "Maellen", cursive;
  --kn-tpl-font-names: var(--font-pinyon), "Maellen", cursive;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);
  --section-y: clamp(4rem, 9vw, 6.75rem);
  --content-max: 72rem;
  --prose-max: 42rem;
  font-family: var(--kn-tpl-font-body);
  font-size: 15px;
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  letter-spacing: -0.015em;
  text-wrap: balance;
}

${NS} .sig-script-name {
  font-family: var(--kn-tpl-font-names);
  font-weight: 400;
  line-height: 1.2;
  padding-inline: 0.35em;
  padding-block: 0.08em;
  letter-spacing: 0.01em;
}

${NS} .section {
  padding-block: var(--section-y);
}

${NS} .section-inner {
  width: 100%;
  max-width: var(--content-max);
  margin-inline: auto;
  padding-inline: clamp(1.25rem, 4vw, 2.5rem);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.65rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--text-tertiary);
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--kn-tpl-font-body);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--text-primary);
  border: none;
  border-bottom: 1px solid var(--text-primary);
  border-radius: 0;
  padding: 0 0 0.25rem 0;
  background: transparent;
  transition: color 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}

${NS} .btn-editorial:hover:not(:disabled) {
  color: var(--accent);
  border-color: var(--accent);
}

${NS} .btn-editorial-filled {
  display: block;
  width: 100%;
  padding: 1rem 1.5rem;
  font-family: var(--kn-tpl-font-body);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--text-primary);
  border: 1px solid var(--text-primary);
  border-radius: 0;
  background: transparent;
  transition: background-color 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    color 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  background-color: var(--text-primary);
  color: var(--bg-primary);
}

${NS} .input-editorial {
  width: 100%;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--border);
  border-radius: 0;
  padding-block: 0.875rem;
  font-family: var(--kn-tpl-font-body);
  font-size: 0.9375rem;
  color: var(--text-primary);
  transition: border-color 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}

${NS} .input-editorial:focus {
  outline: none;
  border-color: var(--accent);
}

${NS} [data-kn-role="signature-couple-grid"] {
  animation: kn-tpl-classic-signature-reveal 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
}
`;

export const classicSignatureResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.25rem;
  }
  ${NS} [data-kn-role="signature-couple-grid"] {
    gap: 2.25rem;
  }
  ${NS} [data-kn-role="signature-gallery-grid"]:not([data-kn-count="1"]) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3.25rem;
  }
  ${NS} .section-inner {
    padding-inline: 1rem;
  }
  ${NS} .eyebrow {
    letter-spacing: 0.22em;
  }
  ${NS} [data-kn-role="signature-couple-grid"] {
    grid-template-columns: 1fr;
    gap: 2.25rem;
  }
  ${NS} [data-kn-role="signature-couple-divider"] {
    display: none;
  }
  ${NS} [data-kn-role="signature-gallery-grid"]:not([data-kn-count="1"]) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }
  ${NS} [data-kn-role="signature-cover-title"] {
    font-size: clamp(2.15rem, 10.5vw, 3rem);
    line-height: 1.22;
    padding-inline: 0.25rem;
  }
  ${NS} [data-kn-role="signature-cover-ampersand"] {
    font-size: clamp(1.9rem, 8.5vw, 2.5rem);
  }
  ${NS} [data-kn-role="signature-closing-title"] {
    font-size: clamp(2.25rem, 10vw, 3.1rem);
    line-height: 1.22;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="signature-couple-grid"] {
  gap: 2.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="signature-couple-grid"][data-kn-variant="editorial"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="signature-gallery-grid"]:not([data-kn-count="1"]) {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="signature-gallery-grid"]:not([data-kn-count="1"]) > * {
  grid-column: auto;
  grid-row: auto;
  min-height: 220px;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="signature-gallery-masonry"] {
  columns: 2;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3.25rem;
}
${NS}[data-inv-viewport="mobile"] .section-inner {
  padding-inline: 1rem;
}
${NS}[data-inv-viewport="mobile"] .eyebrow {
  letter-spacing: 0.24em;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-couple-grid"] {
  grid-template-columns: 1fr;
  gap: 2.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-couple-divider"] {
  display: none;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-couple-divider-mobile"] {
  display: flex;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-couple-grid"] article {
  margin-top: 0;
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-couple-editorial-card"] {
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 1.25rem;
  gap: 1.5rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-couple-name"] {
  font-size: 2.15rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-events-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-event-minimal-row"] {
  grid-template-columns: 1fr;
  align-items: start;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-event-day"] {
  font-size: 3.5rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-countdown-value"] {
  font-size: 2.6rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-story-item"] {
  margin-left: 0;
  max-width: 100%;
  text-align: left;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-story-bar"] {
  margin-left: 0;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-gallery-grid"]:not([data-kn-count="1"]) {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-gallery-grid"]:not([data-kn-count="1"]) > * {
  grid-column: auto;
  grid-row: auto;
  min-height: 150px;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-gallery-masonry"] {
  columns: 2;
  gap: 0.75rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-rsvp-row"] {
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-cover-stage"] {
  padding-inline: 1.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-cover-title"] {
  font-size: 2.15rem;
  line-height: 1.04;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-cover-ampersand"] {
  font-size: 2.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="signature-closing-title"] {
  font-size: 2.25rem;
}
`;
