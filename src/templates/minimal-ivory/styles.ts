const NS = ".kn-tpl-minimal-ivory";

export const minimalIvoryBaseCss = `
@keyframes kn-tpl-minimal-ivory-slide {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes kn-tpl-minimal-ivory-windowlight {
  0%, 100% {
    transform: translate3d(-2.5%, -1.5%, 0) rotate(-14deg);
    opacity: 0.34;
  }
  50% {
    transform: translate3d(2.5%, 1.5%, 0) rotate(-12deg);
    opacity: 0.5;
  }
}

@keyframes kn-tpl-minimal-ivory-sway {
  0%, 100% {
    transform: rotate(-1.2deg);
  }
  50% {
    transform: rotate(1.4deg);
  }
}

@keyframes kn-tpl-minimal-ivory-leaf-drift {
  0% {
    transform: translate3d(0, -10px, 0) rotate(-8deg);
    opacity: 0;
  }
  18% { opacity: 0.6; }
  82% { opacity: 0.48; }
  100% {
    transform: translate3d(18px, 64px, 0) rotate(24deg);
    opacity: 0;
  }
}

${NS} {
  --kn-tpl-font-display: var(--font-cormorant), var(--font-eb-garamond), Georgia, serif;
  --kn-tpl-font-body: var(--font-dm-sans), system-ui, sans-serif;
  --font-display: var(--kn-tpl-font-display);
  --font-body: var(--kn-tpl-font-body);

  /* Romantic Botanical Atelier Palette — blends softly with user theme accent */
  --mi-ivory: #FAF8F2;
  --mi-linen: #EEE8DC;
  --mi-sage: #C8C2AF;
  --mi-taupe: color-mix(in srgb, #8A806F 76%, var(--accent, #8A806F));
  --mi-ink: #34352E;
  --mi-ink-soft: #59554B;
  --mi-ink-dim: #797265;

  --bg-primary: var(--mi-ivory);
  --bg-secondary: var(--mi-linen);
  --bg-elevated: #FCFBF7;
  --text-primary: var(--mi-ink);
  --text-secondary: var(--mi-ink-soft);
  --text-tertiary: var(--mi-ink-dim);
  --muted: #E8E2D5;
  --accent: var(--mi-taupe);
  --accent-muted: var(--mi-sage);
  --border: rgba(138, 128, 111, 0.28);
  --border-subtle: rgba(138, 128, 111, 0.16);

  --section-y: clamp(4.25rem, 8.5vw, 6.75rem);
  --content-max: 72rem;
  --prose-max: 40rem;

  color: var(--mi-ink);
  background-color: var(--mi-ivory);
  font-family: var(--kn-tpl-font-body);
  background-image:
    radial-gradient(ellipse 80% 45% at 15% 8%, rgba(200, 194, 175, 0.18) 0%, transparent 62%),
    radial-gradient(ellipse 70% 45% at 88% 92%, rgba(238, 232, 220, 0.45) 0%, transparent 65%);
}

${NS} h1,
${NS} h2,
${NS} h3,
${NS} h4 {
  font-family: var(--kn-tpl-font-display);
  font-weight: 400;
  letter-spacing: 0.01em;
  text-wrap: balance;
}

${NS} .section {
  position: relative;
  padding-block: var(--section-y);
  border-bottom: 1px solid rgba(138, 128, 111, 0.14);
}

${NS} .section-inner {
  max-width: var(--content-max);
}

${NS} .eyebrow {
  font-family: var(--kn-tpl-font-body);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--mi-taupe);
}

${NS} .section-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(138, 128, 111, 0.38), transparent);
}

${NS} .btn-editorial {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  border: 1px solid rgba(52, 53, 46, 0.42);
  border-radius: 9999px;
  padding: 0.68rem 1.5rem;
  background-color: rgba(252, 251, 247, 0.72);
  color: var(--mi-ink);
  font-family: var(--kn-tpl-font-body);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  transition:
    background-color 0.28s cubic-bezier(0.25, 0.85, 0.35, 1),
    border-color 0.28s cubic-bezier(0.25, 0.85, 0.35, 1),
    color 0.28s cubic-bezier(0.25, 0.85, 0.35, 1),
    transform 0.2s cubic-bezier(0.25, 0.85, 0.35, 1);
}

${NS} .btn-editorial:hover:not(:disabled) {
  background-color: var(--mi-ink);
  border-color: var(--mi-ink);
  color: var(--mi-ivory);
}

${NS} .btn-editorial:active:not(:disabled) {
  transform: scale(0.985);
}

${NS} .btn-editorial:focus-visible {
  outline: 2px solid var(--mi-taupe);
  outline-offset: 2px;
}

${NS} .btn-editorial-filled {
  display: inline-flex;
  width: auto;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: 9999px;
  background-color: transparent;
  color: var(--mi-ink);
  border: 1px solid var(--mi-ink);
  font-family: var(--kn-tpl-font-body);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  padding: 0.78rem 2.15rem;
  box-shadow: inset 0 0 0 3px var(--mi-ivory), inset 0 0 0 4px rgba(138, 128, 111, 0.28);
  transition:
    background-color 0.3s cubic-bezier(0.25, 0.85, 0.35, 1),
    color 0.3s cubic-bezier(0.25, 0.85, 0.35, 1),
    border-color 0.3s cubic-bezier(0.25, 0.85, 0.35, 1),
    transform 0.2s cubic-bezier(0.25, 0.85, 0.35, 1);
}

${NS} .btn-editorial-filled:hover:not(:disabled) {
  background-color: var(--mi-ink);
  color: var(--mi-ivory);
  border-color: var(--mi-ink);
  box-shadow: none;
}

${NS} .btn-editorial-filled:active:not(:disabled) {
  transform: scale(0.985);
}

${NS} .btn-editorial-filled:focus-visible {
  outline: 2px solid var(--mi-taupe);
  outline-offset: 2px;
}

${NS} .btn-editorial-filled:disabled,
${NS} .btn-editorial:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

${NS} .input-editorial {
  border: 1px solid rgba(138, 128, 111, 0.32);
  border-radius: 4px;
  padding: 0.82rem 1rem;
  font-size: 16px;
  color: var(--mi-ink);
  background-color: #FCFBF7;
  transition: border-color 0.24s ease, background-color 0.24s ease;
}

${NS} .input-editorial::placeholder {
  color: rgba(121, 114, 101, 0.65);
}

${NS} .input-editorial:focus {
  outline: none;
  border-color: var(--mi-ink);
  background-color: #FFFFFF;
}

${NS} .mi-paper-layer {
  background: linear-gradient(180deg, #FCFBF7 0%, #F7F3EA 100%);
  border: 1px solid rgba(138, 128, 111, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.85),
    inset 0 0 0 5px rgba(238, 232, 220, 0.35),
    0 20px 44px -30px rgba(52, 53, 46, 0.28);
}

${NS} .mi-blind-emboss {
  border: 1px solid rgba(138, 128, 111, 0.22);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 1px 0 rgba(255, 255, 255, 0.72),
    0 14px 36px -26px rgba(52, 53, 46, 0.22);
}

${NS} .mi-paper-grain {
  background-image:
    repeating-linear-gradient(
      0deg,
      rgba(138, 128, 111, 0.025) 0px,
      rgba(138, 128, 111, 0.025) 1px,
      transparent 1px,
      transparent 4px
    ),
    radial-gradient(circle at 20% 30%, rgba(200, 194, 175, 0.14), transparent 55%);
}

${NS} .mi-arch-mask {
  border-top-left-radius: 9999px;
  border-top-right-radius: 9999px;
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
}

${NS} .mi-oval-mask {
  border-radius: 9999px;
}

${NS} .mi-deckled-edge {
  mask-image: linear-gradient(180deg, transparent 0%, #000 3%, #000 97%, transparent 100%);
}

${NS} [data-kn-role="modern-card"] {
  border-top: 1px solid rgba(138, 128, 111, 0.34);
  padding-top: 1.5rem;
}

${NS} [data-kn-role="modern-event-row"] {
  border-top: 1px solid rgba(138, 128, 111, 0.24);
  padding-block: 2rem;
}

${NS} [data-kn-role="modern-event-row"]:last-child {
  border-bottom: 1px solid rgba(138, 128, 111, 0.24);
}

${NS} [data-kn-role="modern-index"] {
  font-family: var(--kn-tpl-font-display);
  font-style: italic;
  font-variant-numeric: tabular-nums;
}

${NS} [data-mi-ambient="windowlight"] {
  animation: kn-tpl-minimal-ivory-windowlight 18s ease-in-out infinite;
}

${NS} [data-mi-ambient="sway"] {
  transform-origin: bottom center;
  animation: kn-tpl-minimal-ivory-sway 14s ease-in-out infinite;
}

${NS} [data-mi-ambient="leaf"] {
  animation: kn-tpl-minimal-ivory-leaf-drift 16s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  ${NS} [data-mi-ambient] {
    animation: none !important;
  }
}
`;

export const minimalIvoryResponsiveCss = `
@media (max-width: 1024px) {
  ${NS} {
    --section-y: 4.25rem;
  }
  ${NS} [data-kn-role="modern-gallery-grid"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  ${NS} [data-kn-role="minimal-cover-title"] {
    font-size: 3rem;
  }
}

@media (max-width: 640px) {
  ${NS} {
    --section-y: 3.25rem;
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
    gap: 0.75rem;
  }
  ${NS} [data-kn-role="minimal-cover-grid"] {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.25rem;
  }
  ${NS} [data-kn-role="minimal-cover-photo"] {
    order: 0;
    max-width: 215px;
  }
  ${NS} [data-kn-role="minimal-cover-copy"] {
    align-items: center;
    text-align: center;
  }
  ${NS} [data-kn-role="minimal-cover-title"] {
    font-size: 2.25rem;
    line-height: 1.08;
  }
}

@media (max-height: 680px) {
  ${NS} [data-kn-role="minimal-cover-photo"] {
    max-width: 132px;
  }
  ${NS} [data-kn-role="minimal-cover-title"] {
    font-size: 1.8rem;
    line-height: 1.05;
  }
}

${NS}[data-inv-viewport="tablet"] {
  --section-y: 4.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="modern-gallery-grid"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="modern-event-row"] {
  grid-template-columns: 0.26fr 0.44fr 0.3fr;
  gap: 1.25rem;
}
${NS}[data-inv-viewport="tablet"] [data-kn-role="minimal-cover-title"] {
  font-size: 3rem;
}

${NS}[data-inv-viewport="mobile"] {
  --section-y: 3.25rem;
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
  gap: 0.75rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-grid"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.25rem;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-photo"] {
  order: 0;
  max-width: 215px;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-copy"] {
  align-items: center;
  text-align: center;
}
${NS}[data-inv-viewport="mobile"] .mi-edge-orn {
  display: none !important;
}
${NS}[data-inv-viewport="mobile"] [data-kn-role="minimal-cover-title"] {
  font-size: 2.15rem;
  line-height: 1.08;
}
`;
