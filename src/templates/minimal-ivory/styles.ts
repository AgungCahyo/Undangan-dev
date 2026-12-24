const NS = ".kn-tpl-minimal-ivory";

export const minimalIvoryBaseCss = `
@keyframes kn-tpl-minimal-ivory-slide {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

${NS} {
  --kn-tpl-font-display: var(--font-jakarta), system-ui, sans-serif;
  --kn-tpl-font-body: var(--font-dm-sans), system-ui, sans-serif;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);
  --section-y: clamp(4rem, 8.5vw, 6.5rem);
  --content-max: 74rem;
  --prose-max: 40rem;
  font-family: var(--kn-tpl-font-body);
  background-image: none;
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  font-weight: 500;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

${NS} .section {
  padding-block: var(--section-y);
  border-bottom: 1px solid var(--border-subtle);
}

${NS} .section-inner {
  max-width: var(--content-max);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-display);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--text-tertiary);
}

${NS} .section-divider {
  height: 1px;
  background: var(--border);
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: 1px solid var(--text-primary);
  border-radius: 4px;
  padding: 0.6rem 1.25rem;
  background-color: transparent;
  color: var(--text-primary);
  font-family: var(--kn-tpl-font-display);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: background-color 0.2s cubic-bezier(0.16, 1, 0.3, 1), color 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

${NS} .btn-editorial:hover:not(:disabled) {
  background-color: var(--text-primary);
  color: var(--bg-primary);
}

${NS} .btn-editorial-filled {
  border-radius: 4px;
  background-color: var(--text-primary);
  color: var(--bg-primary);
  border: 1px solid var(--text-primary);
  font-family: var(--kn-tpl-font-display);
  font-weight: 600;
  letter-spacing: 0.1em;
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  background-color: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

${NS} .input-editorial {
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 0.75rem 0.9rem;
  background-color: var(--bg-elevated);
}

${NS} .input-editorial:focus {
  border-color: var(--text-primary);
}

${NS} [data-kn-role="modern-card"] {
  border-top: 2px solid var(--text-primary);
  padding-top: 1.5rem;
  animation: kn-tpl-minimal-ivory-slide 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
}

${NS} [data-kn-role="modern-event-row"] {
  border-top: 1px solid var(--border);
  padding-block: 2rem;
}

${NS} [data-kn-role="modern-event-row"]:last-child {
  border-bottom: 1px solid var(--border);
}

${NS} [data-kn-role="modern-index"] {
  font-family: var(--kn-tpl-font-display);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
}
`;

export const minimalIvoryResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4rem;
  }
  ${NS} [data-kn-role="modern-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  ${NS} [data-kn-role="minimal-cover-title"] {
    font-size: 2.75rem;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3rem;
  }
  ${NS} .section-inner {
    padding-inline: 1rem;
  }
  ${NS} [data-kn-role="modern-couple-grid"] {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  ${NS} [data-kn-role="modern-event-row"] {
    grid-template-columns: 1fr;
    gap: 1rem;
    padding-block: 1.5rem;
  }
  ${NS} [data-kn-role="modern-story-grid"] {
    grid-template-columns: 1fr;
  }
  ${NS} [data-kn-role="modern-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.625rem;
  }
  ${NS} [data-kn-role="minimal-cover-grid"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.5rem;
  }
  ${NS} [data-kn-role="minimal-cover-photo"] {
    order: 0;
    max-width: 235px;
  }
  ${NS} [data-kn-role="minimal-cover-copy"] {
    align-items: center;
    text-align: center;
  }
  ${NS} [data-kn-role="minimal-cover-title"] {
    font-size: 2rem;
    line-height: 1.08;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="modern-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="modern-event-row"] {
  grid-template-columns: 0.25fr 0.45fr 0.3fr;
  gap: 1.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="minimal-cover-title"] {
  font-size: 2.75rem;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3rem;
}
${NS}[data-inv-viewport="mobile"] .section-inner {
  padding-inline: 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="modern-couple-grid"] {
  grid-template-columns: 1fr;
  gap: 2rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="modern-event-row"] {
  grid-template-columns: 1fr;
  gap: 1rem;
  padding-block: 1.5rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="modern-story-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="modern-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-grid"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-photo"] {
  order: 0;
  max-width: 235px;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-copy"] {
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-title"] {
  font-size: 2rem;
  line-height: 1.08;
}
`;
