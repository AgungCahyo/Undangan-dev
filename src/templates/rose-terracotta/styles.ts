const NS = ".kn-tpl-rose-terracotta";

export const roseTerracottaBaseCss = `
@keyframes kn-tpl-rose-terracotta-float {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}

${NS} {
  --kn-tpl-font-display: var(--font-marcellus), var(--font-lora), Georgia, serif;
  --kn-tpl-font-body: var(--font-lora), Georgia, "Times New Roman", serif;
  --kn-tpl-font-accent: "Molani", var(--font-pinyon), cursive;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);
  --section-y: clamp(4.5rem, 9.5vw, 7rem);
  --content-max: 68rem;
  --prose-max: 40rem;
  font-family: var(--kn-tpl-font-body);
  background-image: linear-gradient(
    160deg,
    color-mix(in srgb, var(--accent) 8%, transparent) 0%,
    transparent 45%,
    color-mix(in srgb, var(--accent) 6%, transparent) 100%
  );
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  letter-spacing: 0.02em;
  text-wrap: balance;
}

${NS} .section {
  padding-block: var(--section-y);
}

${NS} .section-inner {
  max-width: var(--content-max);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.72rem;
  font-style: italic;
  letter-spacing: 0.2em;
  text-transform: none;
  color: var(--accent);
}

${NS} .section-divider {
  height: 1px;
  background: radial-gradient(circle, var(--accent) 0%, var(--accent-muted) 25%, transparent 72%);
  opacity: 0.65;
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  border: 1px solid color-mix(in srgb, var(--accent) 65%, var(--border));
  border-radius: 6px;
  padding: 0.65rem 1.4rem;
  color: var(--text-primary);
  font-family: var(--kn-tpl-font-body);
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: none;
  background-color: color-mix(in srgb, var(--bg-elevated) 75%, transparent);
  transition: background-color 0.4s cubic-bezier(0.24, 0.88, 0.32, 1), color 0.4s cubic-bezier(0.24, 0.88, 0.32, 1), border-color 0.4s;
}

${NS} .btn-editorial:hover:not(:disabled) {
  background-color: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

${NS} .btn-editorial-filled {
  border-radius: 6px;
  border: 1px solid var(--accent);
  background-color: var(--accent);
  color: #ffffff;
  letter-spacing: 0.12em;
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  background-color: var(--text-primary);
  border-color: var(--text-primary);
  color: var(--bg-primary);
}

${NS} .input-editorial {
  border: none;
  border-bottom: 1px solid color-mix(in srgb, var(--accent) 45%, var(--border));
  background: transparent;
}

${NS} [data-kn-role="romantic-frame"] {
  border-radius: 10px;
  background: var(--bg-elevated);
  padding: 10px;
  box-shadow: 0 20px 44px -26px rgba(96, 56, 48, 0.28);
  border: 1px solid color-mix(in srgb, var(--accent) 26%, var(--border));
  animation: kn-tpl-rose-terracotta-float 0.85s cubic-bezier(0.24, 0.88, 0.32, 1) both;
}

${NS} [data-kn-role="romantic-offset-panel"] {
  border-radius: 12px;
  background: color-mix(in srgb, var(--bg-elevated) 88%, var(--bg-secondary));
  border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
}

${NS} [data-kn-role="romantic-photo"] {
  border-radius: 10px;
  overflow: hidden;
  padding: 6px;
  background: var(--bg-elevated);
  border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
}
`;

export const roseTerracottaResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.5rem;
  }
  ${NS} [data-kn-role="romantic-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;
  }
  ${NS} [data-kn-role="romantic-photo"][data-kn-hero="true"] {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3.25rem;
  }
  ${NS} [data-kn-role="romantic-couple-stagger"] {
    margin-top: 0;
  }
  ${NS} [data-kn-role="romantic-gallery-grid"] {
    grid-template-columns: 1fr;
    gap: 1.25rem;
  }
  ${NS} [data-kn-role="romantic-photo"] {
    grid-column: auto;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.5rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="romantic-cover-stage"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="romantic-cover-copy"],
${NS}[data-inv-viewport="tablet"] [data-kn-role="romantic-cover-cta"] {
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="romantic-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="romantic-photo"][data-kn-hero="true"] {
  grid-column: 1 / -1;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3.25rem;
}
${NS}[data-inv-viewport="mobile"] .section-inner {
  padding-inline: 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-couple-grid"] {
  grid-template-columns: 1fr;
  gap: 2rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-couple-stagger"] {
  margin-top: 0;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-events-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-story-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-gallery-grid"] {
  grid-template-columns: 1fr;
  gap: 1.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-photo"] {
  grid-column: auto !important;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-cover-stage"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
  padding: 2rem 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-cover-copy"] {
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-cover-title"] {
  font-size: 1.95rem;
  line-height: 1.12;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="romantic-cover-cta"] {
  align-items: center;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="romantic-cover-title"] {
  font-size: 2.7rem;
}
`;
