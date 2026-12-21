const NS = ".kn-tpl-botanical-sage";

export const botanicalSageBaseCss = `
@keyframes kn-tpl-botanical-sage-breathe {
  0%, 100% { opacity: 0.72; transform: translateY(0); }
  50% { opacity: 1; transform: translateY(-2px); }
}

${NS} {
  --kn-tpl-font-display: var(--font-cormorant), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-lora), Georgia, "Times New Roman", serif;
  --kn-tpl-font-accent: "SymphonieCalligraphy", cursive;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);
  --section-y: clamp(4.25rem, 9vw, 6.75rem);
  --content-max: 66rem;
  --prose-max: 38rem;
  --kn-radius-arch: 999px 999px 18px 18px;
  --kn-radius-card: 18px;
  --kn-radius-pill: 999px;
  font-family: var(--kn-tpl-font-body);
  background-image:
    radial-gradient(circle at 10% 8%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 40%),
    radial-gradient(circle at 90% 88%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 44%);
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  letter-spacing: 0.01em;
  font-weight: 500;
}

${NS} .section {
  padding-block: var(--section-y);
  position: relative;
}

${NS} .section-inner {
  max-width: var(--content-max);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-body);
  letter-spacing: 0.24em;
  font-style: italic;
  text-transform: none;
  font-size: 0.78rem;
  color: var(--accent);
}

${NS} .section-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent-muted) 25%, var(--accent) 50%, var(--accent-muted) 75%, transparent);
  opacity: 0.7;
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid var(--accent);
  border-radius: var(--kn-radius-pill);
  padding: 0.625rem 1.5rem;
  background-color: transparent;
  color: var(--text-primary);
  font-family: var(--kn-tpl-font-body);
  font-size: 0.78rem;
  font-style: italic;
  letter-spacing: 0.08em;
  text-transform: none;
  transition: background-color 0.45s cubic-bezier(0.22, 1, 0.36, 1), color 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

${NS} .btn-editorial:hover:not(:disabled) {
  background-color: var(--accent);
  color: #ffffff;
  border-color: var(--accent);
}

${NS} .btn-editorial-filled {
  border-radius: var(--kn-radius-pill);
  border: 1px solid var(--accent);
  background-color: var(--accent);
  color: #ffffff;
  font-family: var(--kn-tpl-font-body);
  font-style: italic;
  letter-spacing: 0.08em;
  text-transform: none;
  font-size: 0.82rem;
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  background-color: var(--text-primary);
  border-color: var(--text-primary);
  color: var(--bg-primary);
}

${NS} .input-editorial {
  border: 1px solid color-mix(in srgb, var(--accent) 32%, var(--border));
  border-radius: 14px;
  padding: 0.8rem 1.1rem;
  background-color: color-mix(in srgb, var(--bg-elevated) 85%, transparent);
}

${NS} .input-editorial:focus {
  border-color: var(--accent);
}

${NS} [data-kn-role="botanical-arch"] {
  border-radius: var(--kn-radius-arch);
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--accent) 38%, transparent);
  padding: 8px;
  background: var(--bg-elevated);
  box-shadow: 0 18px 40px -26px rgba(42, 54, 40, 0.34);
}

${NS} [data-kn-role="botanical-arch-inner"] {
  border-radius: 999px 999px 12px 12px;
  overflow: hidden;
}

${NS} [data-kn-role="botanical-card"] {
  border-radius: var(--kn-radius-card);
  border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--border));
  background: color-mix(in srgb, var(--bg-elevated) 92%, var(--bg-primary));
  box-shadow: 0 14px 36px -24px rgba(42, 54, 40, 0.25);
}

${NS} [data-kn-role="botanical-leaf-dot"] {
  animation: kn-tpl-botanical-sage-breathe 5.5s ease-in-out infinite;
}

${NS} [data-kn-role="botanical-photo"] {
  border-radius: 16px;
  transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1);
}

${NS} [data-kn-role="botanical-photo"][data-kn-hero="true"] {
  border-radius: 999px 999px 16px 16px;
}

${NS} [data-kn-role="botanical-photo"]:hover img {
  transform: scale(1.035);
}
`;

export const botanicalSageResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.25rem;
  }
  ${NS} [data-kn-role="botanical-couple-grid"] {
    gap: 2.25rem;
  }
  ${NS} [data-kn-role="botanical-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
  ${NS} [data-kn-role="botanical-photo"][data-kn-hero="true"] {
    grid-column: span 2 / span 2;
  }
  ${NS} [data-kn-role="botanical-cover-title"] {
    font-size: 2.75rem;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3.25rem;
  }
  ${NS} .section-inner {
    padding-inline: 1rem;
  }
  ${NS} [data-kn-role="botanical-couple-grid"] {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  ${NS} [data-kn-role="botanical-arch"] {
    max-width: 240px;
    margin-inline: auto;
  }
  ${NS} [data-kn-role="botanical-card"] {
    padding: 1.5rem 1.125rem;
  }
  ${NS} [data-kn-role="botanical-event-grid"] {
    grid-template-columns: 1fr;
  }
  ${NS} [data-kn-role="botanical-story-grid"] {
    grid-template-columns: 1fr;
  }
  ${NS} [data-kn-role="botanical-countdown-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  ${NS} [data-kn-role="botanical-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }
  ${NS} [data-kn-role="botanical-photo"][data-kn-hero="true"] {
    grid-column: span 2 / span 2;
  }
  ${NS} [data-kn-role="botanical-cover-stage"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.25rem;
    padding: 1.5rem 1.125rem;
  }
  ${NS} [data-kn-role="botanical-cover-photo"] {
    max-width: 220px;
  }
  ${NS} [data-kn-role="botanical-cover-copy"] {
    align-items: center;
    text-align: center;
  }
  ${NS} [data-kn-role="botanical-cover-title"] {
    font-size: 2rem;
    line-height: 1.1;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="botanical-couple-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="botanical-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="botanical-photo"][data-kn-hero="true"] {
  grid-column: span 2 / span 2;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="botanical-cover-title"] {
  font-size: 2.75rem;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3.25rem;
}
${NS}[data-inv-viewport="mobile"] .section-inner {
  padding-inline: 1rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-couple-grid"] {
  grid-template-columns: 1fr;
  gap: 2rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-arch"] {
  max-width: 240px;
  margin-inline: auto;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-card"] {
  padding: 1.5rem 1.125rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-event-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-story-grid"] {
  grid-template-columns: 1fr;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-countdown-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-photo"][data-kn-hero="true"] {
  grid-column: span 2 / span 2;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-cover-stage"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.25rem;
  padding: 1.5rem 1.125rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-cover-photo"] {
  max-width: 220px;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-cover-copy"] {
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="botanical-cover-title"] {
  font-size: 2rem;
  line-height: 1.1;
}
`;
