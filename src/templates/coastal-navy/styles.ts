const NS = ".kn-tpl-coastal-navy";

export const coastalNavyBaseCss = `
@keyframes kn-tpl-coastal-navy-fade {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes kn-tpl-coastal-navy-waterlight {
  0%, 100% {
    transform: translate3d(-3%, -2%, 0) scale(1);
    opacity: 0.34;
  }
  50% {
    transform: translate3d(3%, 2.5%, 0) scale(1.06);
    opacity: 0.52;
  }
}

@keyframes kn-tpl-coastal-navy-wave-drift {
  0%, 100% {
    transform: translate3d(-1.5%, 0, 0);
  }
  50% {
    transform: translate3d(1.5%, 0, 0);
  }
}

@keyframes kn-tpl-coastal-navy-halo {
  0%, 100% {
    transform: scale(1);
    opacity: 0.28;
  }
  50% {
    transform: scale(1.07);
    opacity: 0.48;
  }
}

@keyframes kn-tpl-coastal-navy-twinkle {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 0.9; }
}

@keyframes kn-tpl-coastal-navy-sway {
  0%, 100% { transform: rotate(-1.2deg); }
  50% { transform: rotate(1.3deg); }
}

${NS} {
  --kn-tpl-font-display: var(--font-cormorant), var(--font-baskerville), Georgia, "Times New Roman", serif;
  --kn-tpl-font-accent: var(--font-cinzel), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-dm-sans), system-ui, sans-serif;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);

  /* Signature Midnight Oceanic Palette — harmonizes softly with user accent overrides */
  --cn-midnight: #091522;
  --cn-deep: #132B43;
  --cn-marine: #294C63;
  --cn-gold: color-mix(in srgb, #C5A572 82%, var(--accent, #C5A572));
  --cn-gold-soft: rgba(197, 165, 114, 0.34);
  --cn-gold-faint: rgba(197, 165, 114, 0.16);
  --cn-pearl: #F3EDE2;
  --cn-pearl-muted: #C9D2DA;
  --cn-pearl-dim: #92A4B5;

  /* Map template root variables so shared UI (buttons, lightbox hints, focus) stays high-contrast on dark oceanic canvas */
  --bg-primary: var(--cn-midnight);
  --bg-secondary: #0D1E30;
  --bg-elevated: rgba(19, 43, 67, 0.78);
  --text-primary: var(--cn-pearl);
  --text-secondary: var(--cn-pearl-muted);
  --text-tertiary: var(--cn-pearl-dim);
  --muted: #16304A;
  --accent: var(--cn-gold);
  --accent-muted: rgba(197, 165, 114, 0.48);
  --border: rgba(197, 165, 114, 0.28);
  --border-subtle: rgba(243, 237, 226, 0.12);

  --section-y: clamp(4.5rem, 9vw, 7rem);
  --content-max: 72rem;
  --prose-max: 42rem;

  color: var(--cn-pearl);
  background-color: var(--cn-midnight);
  font-family: var(--kn-tpl-font-body);
  background-image:
    radial-gradient(ellipse 90% 45% at 50% 0%, rgba(41, 76, 99, 0.28) 0%, transparent 65%),
    radial-gradient(ellipse 75% 40% at 50% 100%, rgba(19, 43, 67, 0.32) 0%, transparent 70%);
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  letter-spacing: 0.02em;
  font-weight: 400;
  text-wrap: balance;
}

${NS} .section {
  position: relative;
  padding-block: var(--section-y);
}

${NS} .section-inner {
  max-width: var(--content-max);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.6875rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--cn-gold);
}

${NS} .section-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--cn-gold-soft), transparent);
  opacity: 0.85;
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid rgba(197, 165, 114, 0.56);
  border-radius: 2px;
  padding: 0.72rem 1.6rem;
  background-color: rgba(19, 43, 67, 0.46);
  color: var(--cn-pearl);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.6875rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  transition:
    background-color 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    color 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

${NS} .btn-editorial:hover:not(:disabled) {
  background-color: var(--cn-gold);
  border-color: var(--cn-gold);
  color: var(--cn-midnight);
}

${NS} .btn-editorial:active:not(:disabled) {
  transform: scale(0.985);
}

${NS} .btn-editorial:focus-visible {
  outline: 2px solid var(--cn-gold);
  outline-offset: 2px;
}

${NS} .btn-editorial-filled {
  display: inline-flex;
  width: auto;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  border-radius: 2px;
  background: linear-gradient(135deg, #D4B886 0%, var(--cn-gold) 52%, #B28E56 100%);
  border: 1px solid rgba(243, 237, 226, 0.4);
  color: var(--cn-midnight);
  font-family: var(--kn-tpl-font-accent);
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  padding: 0.78rem 2.15rem;
  box-shadow: 0 12px 30px -14px rgba(197, 165, 114, 0.45);
  transition:
    filter 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  filter: brightness(1.07);
  box-shadow: 0 14px 36px -12px rgba(197, 165, 114, 0.58);
}

${NS} .btn-editorial-filled:active:not(:disabled) {
  transform: scale(0.985);
}

${NS} .btn-editorial-filled:focus-visible {
  outline: 2px solid var(--cn-pearl);
  outline-offset: 2px;
}

${NS} .btn-editorial-filled:disabled,
${NS} .btn-editorial:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

${NS} .input-editorial {
  border: 1px solid rgba(197, 165, 114, 0.32);
  border-radius: 2px;
  padding: 0.85rem 1rem;
  font-size: 16px;
  color: var(--cn-pearl);
  background: rgba(9, 21, 34, 0.62);
  transition: border-color 0.24s ease, background-color 0.24s ease;
}

${NS} .input-editorial::placeholder {
  color: rgba(201, 210, 218, 0.52);
}

${NS} .input-editorial:focus {
  outline: none;
  border-color: var(--cn-gold);
  background: rgba(19, 43, 67, 0.72);
}

${NS} [data-kn-role="gala-card"] {
  border: 1px solid rgba(197, 165, 114, 0.3);
  border-radius: 2px;
  background: linear-gradient(180deg, rgba(19, 43, 67, 0.72) 0%, rgba(11, 26, 42, 0.86) 100%);
  box-shadow: inset 0 0 0 1px rgba(243, 237, 226, 0.05), 0 18px 46px -26px rgba(3, 8, 15, 0.85);
}

${NS} [data-kn-role="gala-date-band"] {
  background: linear-gradient(180deg, #173452 0%, #0E2236 100%);
  color: var(--cn-gold);
  border-bottom: 1px solid rgba(197, 165, 114, 0.28);
}

${NS} [data-kn-role="gala-closing"] {
  background: radial-gradient(ellipse 95% 75% at 50% 20%, #15314D 0%, #091522 72%);
  color: var(--cn-pearl);
}

${NS} [data-cn-ambient="waterlight"] {
  animation: kn-tpl-coastal-navy-waterlight 16s ease-in-out infinite;
}

${NS} [data-cn-ambient="wave"] {
  animation: kn-tpl-coastal-navy-wave-drift 14s ease-in-out infinite;
}

${NS} [data-cn-ambient="halo"] {
  animation: kn-tpl-coastal-navy-halo 11s ease-in-out infinite;
}

${NS} [data-cn-ambient="twinkle"] {
  animation: kn-tpl-coastal-navy-twinkle 7s ease-in-out infinite;
}

${NS} [data-cn-ambient="sway"] {
  transform-origin: bottom center;
  animation: kn-tpl-coastal-navy-sway 14s ease-in-out infinite;
}

${NS} .cn-paper-grain {
  background-image:
    repeating-linear-gradient(
      0deg,
      rgba(243, 237, 226, 0.018) 0px,
      rgba(243, 237, 226, 0.018) 1px,
      transparent 1px,
      transparent 3px
    ),
    repeating-linear-gradient(
      90deg,
      rgba(197, 165, 114, 0.014) 0px,
      rgba(197, 165, 114, 0.014) 1px,
      transparent 1px,
      transparent 4px
    );
}

${NS} .cn-arch-mask {
  border-top-left-radius: 9999px;
  border-top-right-radius: 9999px;
  border-bottom-left-radius: 4px;
  border-bottom-right-radius: 4px;
}

${NS} .cn-double-border {
  position: relative;
  border: 1px solid rgba(197, 165, 114, 0.36);
  box-shadow: inset 0 0 0 5px rgba(9, 21, 34, 0.5), inset 0 0 0 6px rgba(197, 165, 114, 0.16);
}

${NS} .cn-text-gold {
  color: var(--cn-gold);
}

${NS} .cn-text-pearl {
  color: var(--cn-pearl);
}

${NS} .cn-text-muted {
  color: var(--cn-pearl-muted);
}

${NS} .cn-surface-deep {
  background-color: #0D1E30;
}

@media (prefers-reduced-motion: reduce) {
  ${NS} [data-cn-ambient] {
    animation: none !important;
  }
}
`;

export const coastalNavyResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.5rem;
  }
  ${NS} [data-kn-role="gala-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3.5rem;
  }
  ${NS} [data-kn-role="gala-event-card"] {
    grid-template-columns: 1fr;
  }
  ${NS} [data-kn-role="gala-gallery-grid"] {
    grid-template-columns: 1fr;
  }
}

@media (max-height: 680px) {
  ${NS} [data-kn-role="gala-cover-stage"] {
    gap: 0.5rem;
    padding-top: calc(var(--kn-preview-header-h, 0px) + 0.9rem);
    padding-bottom: calc(1.5rem + env(safe-area-inset-bottom));
  }
  ${NS} [data-kn-role="gala-cover-photo"] {
    max-width: 132px;
  }
  ${NS} [data-kn-role="gala-cover-title"] {
    font-size: 1.75rem;
    line-height: 1.06;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.5rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="gala-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3.5rem;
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
  padding: 1.5rem 1rem 2.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-grid"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-photo"] {
  order: 0;
  max-width: 215px;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-copy"] {
  order: 0;
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] .cn-edge-orn {
  display: none !important;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="gala-cover-title"] {
  font-size: 1.9rem;
  line-height: 1.1;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="gala-cover-stage"] {
  padding-inline: 2rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="gala-cover-title"] {
  font-size: 2.7rem;
}
`;
