const NS = ".kn-tpl-editorial-gold";

export const editorialGoldBaseCss = `
@keyframes kn-tpl-editorial-gold-reveal {
  from { opacity: 0; transform: translate3d(0, 10px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}

@keyframes kn-tpl-editorial-gold-crest-float {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -4px, 0); }
}

@keyframes kn-tpl-editorial-gold-breeze-sway {
  0%, 100% { transform: rotate(0deg) translate3d(0, 0, 0); }
  50% { transform: rotate(1.6deg) translate3d(2px, -2px, 0); }
}

@keyframes kn-tpl-editorial-gold-wreath-breath {
  0%, 100% { transform: scale(1); opacity: 0.28; }
  50% { transform: scale(1.03); opacity: 0.38; }
}

@keyframes kn-tpl-editorial-gold-foil-drift {
  0%, 100% { transform: translate3d(0, 0, 0) scale(1.02); opacity: 0.32; }
  50% { transform: translate3d(-10px, -8px, 0) scale(1.06); opacity: 0.52; }
}

@keyframes kn-tpl-editorial-gold-seal-shimmer {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.035); }
}

${NS} {
  --kn-tpl-font-display: var(--font-bodoni), var(--font-cormorant), Georgia, serif;
  --kn-tpl-font-body: var(--font-dm-sans), system-ui, sans-serif;
  --kn-tpl-font-accent: var(--font-bodoni), var(--font-cormorant), Georgia, serif;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);
  --section-y: clamp(4.75rem, 10vw, 8rem);
  --content-max: 74rem;
  --prose-max: 42rem;
  font-family: var(--kn-tpl-font-body);
  background-image: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, var(--accent) 3%, transparent) 48%,
    transparent 100%
  );
}

${NS} h1,
${NS} h2,
${NS} h3 {
  font-family: var(--kn-tpl-font-display);
  letter-spacing: -0.025em;
  text-wrap: balance;
}

${NS} .section {
  padding-block: var(--section-y);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.65rem;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: var(--text-tertiary);
}

${NS} .btn-editorial {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.6875rem;
  letter-spacing: 0.26em;
  text-transform: uppercase;
  border: none;
  border-bottom: 1px solid var(--text-primary);
  border-radius: 0;
  padding: 0 0 0.3rem 0;
  background: transparent;
}

${NS} .btn-editorial:hover:not(:disabled) {
  color: var(--accent);
  border-color: var(--accent);
}

${NS} .btn-editorial-filled {
  border-radius: 0;
  border: 1px solid var(--text-primary);
  letter-spacing: 0.26em;
  text-transform: uppercase;
}

${NS} .input-editorial {
  border-radius: 0;
  border: none;
  border-bottom: 1px solid var(--border);
  background: transparent;
}

${NS} [data-kn-role="editorial-plate"] {
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

${NS} .eg-crest-float {
  animation: kn-tpl-editorial-gold-crest-float 7.5s ease-in-out infinite;
}

${NS} .eg-breeze-sway {
  animation: kn-tpl-editorial-gold-breeze-sway 8.5s ease-in-out infinite;
  transform-origin: left center;
}

${NS} .eg-wreath-breath {
  animation: kn-tpl-editorial-gold-wreath-breath 10s ease-in-out infinite;
}

${NS} .eg-foil-drift {
  animation: kn-tpl-editorial-gold-foil-drift 12s ease-in-out infinite;
}

${NS} .eg-seal-shimmer {
  animation: kn-tpl-editorial-gold-seal-shimmer 4.6s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  ${NS} .eg-crest-float,
  ${NS} .eg-breeze-sway,
  ${NS} .eg-wreath-breath,
  ${NS} .eg-foil-drift,
  ${NS} .eg-seal-shimmer {
    animation: none;
  }
}
`;

export const editorialGoldResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.5rem;
  }
  ${NS} [data-kn-role="editorial-couple-grid"] {
    gap: 2.25rem;
  }
  ${NS} [data-kn-role="editorial-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  ${NS} [data-kn-role="editorial-cover-title"] {
    font-size: 3.1rem;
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
    letter-spacing: 0.24em;
  }
  ${NS} [data-kn-role="editorial-couple-grid"] {
    grid-template-columns: 1fr;
    gap: 2.25rem;
  }
  ${NS} [data-kn-role="editorial-plate"] {
    grid-template-columns: 1fr;
    margin-top: 0;
  }
  ${NS} [data-kn-couple-stagger="true"] {
    margin-top: 0;
  }
  ${NS} [data-kn-role="editorial-event-row"] {
    grid-template-columns: 1fr;
    gap: 1.25rem;
  }
  ${NS} [data-kn-role="editorial-story-row"] {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
  ${NS} [data-kn-role="editorial-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.875rem;
  }
  ${NS} [data-kn-role="editorial-cover-stage"] {
    padding: 2rem 1.125rem;
  }
  ${NS} [data-kn-role="editorial-cover-inner"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.5rem;
    padding-top: 2.5rem;
  }
  ${NS} [data-kn-role="editorial-cover-copy"] {
    text-align: center;
  }
  ${NS} [data-kn-role="editorial-cover-title"] {
    font-size: 2.2rem;
    line-height: 1.08;
  }
  ${NS} [data-kn-role="editorial-cover-cta"] {
    align-items: center;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.5rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="editorial-couple-grid"] {
  gap: 2.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="editorial-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="editorial-cover-title"] {
  font-size: 3.1rem;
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
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-couple-grid"] {
  grid-template-columns: 1fr;
  gap: 2.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-plate"] {
  grid-template-columns: 1fr;
  margin-top: 0;
}
${NS}[data-inv-viewport="mobile"] [data-kn-couple-stagger="true"] {
  margin-top: 0;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-event-row"] {
  grid-template-columns: 1fr;
  gap: 1.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-story-row"] {
  grid-template-columns: 1fr;
  gap: 0.75rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.875rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-cover-stage"] {
  padding: 2rem 1.125rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-cover-inner"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
  padding-top: 2.5rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-cover-copy"] {
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-cover-title"] {
  font-size: 2.2rem;
  line-height: 1.08;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-cover-cta"] {
  align-items: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-wishes-mobile-arrows"] {
  display: flex;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="editorial-wishes-desktop-arrow"] {
  display: none;
}
${NS}[data-inv-viewport="mobile"] .eg-edge-orn {
  display: none !important;
}
${NS}[data-inv-viewport="mobile"] .eg-corner-deco {
  width: 2.5rem !important;
}
${NS}[data-inv-viewport="mobile"] .eg-quote-wreath {
  width: 12.5rem !important;
  height: 12.5rem !important;
}
`;
