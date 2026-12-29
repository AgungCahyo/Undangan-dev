export const theHeritageBaseCss = `
@keyframes kn-tpl-the-heritage-crest-breath {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.022); }
}

@keyframes kn-tpl-the-heritage-spray-sway {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(0, -3px, 0) rotate(1deg); }
}

@keyframes kn-tpl-the-heritage-seal-gleam {
  0%, 100% { transform: scale(1); opacity: 0.94; }
  50% { transform: scale(1.03); opacity: 1; }
}

.kn-tpl-the-heritage {
  --bg-primary: #F4EDE0;
  --bg-secondary: #ECE2CF;
  --bg-elevated: #FAF5EB;
  --background: #F4EDE0;
  --text-primary: #2B1F18;
  --text-secondary: #534135;
  --text-tertiary: #756051;
  --accent: #6A2E2B;
  --accent-brass: #8A6A3E;
  --accent-soft: #9E7E50;
  --border: #C5B293;
  --border-subtle: #DDD0B9;
  --muted: #E6DAC4;
  --overlay: #1F1611;

  font-family: var(--font-baskerville), Georgia, "Times New Roman", serif;
  font-size: 15px;
  line-height: 1.78;
  color: var(--text-primary);
  background-color: var(--bg-primary);
  background-image:
    radial-gradient(ellipse at 50% 0%, rgba(255, 250, 240, 0.72), transparent 62%),
    url("/images/templates/the-heritage/cotton-paper.webp");
  background-repeat: repeat;
  background-size: auto, 640px auto;
  overflow-x: clip;
}

.kn-tpl-the-heritage .hr-paper-surface {
  background-color: var(--bg-elevated);
  background-image: url("/images/templates/the-heritage/cotton-paper.webp");
  background-size: 540px auto;
  background-repeat: repeat;
}

.kn-tpl-the-heritage .hr-ink-display {
  font-family: var(--font-cinzel), Georgia, "Times New Roman", serif;
  letter-spacing: 0.08em;
  font-weight: 500;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.kn-tpl-the-heritage .hr-script {
  font-family: var(--font-pinyon), "Maellen", cursive;
  font-weight: 400;
  line-height: 1.18;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.kn-tpl-the-heritage .hr-italic-serif {
  font-family: var(--font-cormorant), Georgia, serif;
  font-style: italic;
}

.kn-tpl-the-heritage .hr-eyebrow {
  font-family: var(--font-cinzel), Georgia, serif;
  font-size: 0.6875rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--text-tertiary);
}

.kn-tpl-the-heritage .hr-engraving {
  pointer-events: none;
  user-select: none;
}

.kn-tpl-the-heritage .hr-plate {
  position: relative;
  border: 1px solid #B79F7A;
  box-shadow:
    inset 0 0 0 6px var(--bg-elevated),
    inset 0 0 0 7px #D4C4A8,
    0 22px 48px -28px rgba(43, 31, 24, 0.34);
}

.kn-tpl-the-heritage .hr-plate-subtle {
  position: relative;
  border: 1px solid #C5B293;
  box-shadow:
    inset 0 0 0 5px var(--bg-elevated),
    inset 0 0 0 6px #DDD0B9,
    0 14px 32px -22px rgba(43, 31, 24, 0.22);
}

.kn-tpl-the-heritage .hr-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  min-height: 46px;
  padding: 0.75rem 2rem;
  background-color: color-mix(in srgb, var(--accent) 68%, #221610);
  color: #FAF5EB;
  border: 1px solid color-mix(in srgb, var(--accent) 64%, #221610);
  box-shadow: inset 0 0 0 3px #FAF5EB33;
  font-family: var(--font-cinzel), Georgia, serif;
  font-size: 0.72rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.28s ease, transform 0.28s ease, box-shadow 0.28s ease;
}

.kn-tpl-the-heritage .hr-btn-primary:hover {
  background-color: color-mix(in srgb, var(--accent) 56%, #180F0A);
  box-shadow: inset 0 0 0 3px #FAF5EB55;
}

.kn-tpl-the-heritage .hr-btn-primary:focus-visible {
  outline: 2px solid var(--accent-brass);
  outline-offset: 3px;
}

.kn-tpl-the-heritage .hr-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.65rem 1.5rem;
  background-color: transparent;
  color: var(--text-primary);
  border: 1px solid #9E8560;
  font-family: var(--font-cinzel), Georgia, serif;
  font-size: 0.6875rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease;
}

.kn-tpl-the-heritage .hr-btn-outline:hover {
  background-color: var(--text-primary);
  color: var(--bg-elevated);
  border-color: var(--text-primary);
}

.kn-tpl-the-heritage .hr-btn-outline:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.kn-tpl-the-heritage .hr-ledger-input {
  width: 100%;
  background: transparent;
  border: 0;
  border-bottom: 1px solid #B79F7A;
  padding: 0.65rem 0.25rem;
  font-family: var(--font-baskerville), Georgia, serif;
  font-size: 0.875rem;
  color: var(--text-primary);
  transition: border-color 0.25s ease;
  border-radius: 0;
}

.kn-tpl-the-heritage .hr-ledger-input:focus {
  outline: none;
  border-bottom-color: var(--accent);
}

.kn-tpl-the-heritage .hr-ledger-input::placeholder {
  color: #8A7564;
  font-style: italic;
}

.kn-tpl-the-heritage .hr-dotted-leader {
  flex: 1;
  border-bottom: 1px dotted #B79F7A;
  transform: translateY(-4px);
  min-width: 1.5rem;
}

.kn-tpl-the-heritage .hr-cameo {
  border-radius: 50% / 50%;
  border: 1px solid #9E8560;
  padding: 7px;
  background-color: var(--bg-elevated);
  box-shadow:
    inset 0 0 0 1px #DDD0B9,
    0 18px 34px -22px rgba(43, 31, 24, 0.28);
}

.kn-tpl-the-heritage .hr-cameo-inner {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 50% / 50%;
  background-color: var(--muted);
}

.kn-tpl-the-heritage .hr-photo-mat {
  background-color: #FBF7EF;
  border: 1px solid #C8B79B;
  padding: 12px 12px 16px;
  box-shadow:
    inset 0 0 0 1px #EFE6D5,
    0 12px 26px -18px rgba(43, 31, 24, 0.28);
}

.kn-tpl-the-heritage .hr-photo-tone {
  filter: sepia(0.11) contrast(1.03) saturate(0.92);
}

.kn-tpl-the-heritage .hr-section-pad {
  padding-top: clamp(4rem, 8vw, 6.5rem);
  padding-bottom: clamp(4rem, 8vw, 6.5rem);
}

.kn-tpl-the-heritage .hr-container {
  width: 100%;
  max-width: 68rem;
  margin-left: auto;
  margin-right: auto;
  padding-left: clamp(1.1rem, 4vw, 2.5rem);
  padding-right: clamp(1.1rem, 4vw, 2.5rem);
}

.kn-tpl-the-heritage .hr-corner-ornament {
  position: absolute;
  width: clamp(58px, 11vw, 116px);
  height: clamp(58px, 11vw, 116px);
  opacity: 0.78;
}

.kn-tpl-the-heritage .hr-corner-tl {
  top: 12px;
  left: 12px;
}

.kn-tpl-the-heritage .hr-corner-tr {
  top: 12px;
  right: 12px;
  transform: scaleX(-1);
}

.kn-tpl-the-heritage .hr-corner-bl {
  bottom: 12px;
  left: 12px;
  transform: scaleY(-1);
}

.kn-tpl-the-heritage .hr-corner-br {
  bottom: 12px;
  right: 12px;
  transform: scale(-1, -1);
}

.kn-tpl-the-heritage .hr-cover-plate {
  min-height: min(690px, calc(100svh - 3rem));
}

.kn-tpl-the-heritage .hr-couple-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: clamp(1.5rem, 4vw, 3rem);
  align-items: center;
}

.kn-tpl-the-heritage .hr-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2rem;
}

.kn-tpl-the-heritage .hr-events-grid-single {
  grid-template-columns: minmax(0, 38rem);
  justify-content: center;
}

.kn-tpl-the-heritage .hr-gallery-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.75rem;
  align-items: start;
}

.kn-tpl-the-heritage .hr-guestbook-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: clamp(2rem, 5vw, 3.5rem);
  align-items: start;
}

.kn-tpl-the-heritage .hr-countdown-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.kn-tpl-the-heritage .hr-crest-breath {
  animation: kn-tpl-the-heritage-crest-breath 7.6s ease-in-out infinite;
  will-change: transform;
}

.kn-tpl-the-heritage .hr-spray-sway {
  animation: kn-tpl-the-heritage-spray-sway 8.2s ease-in-out infinite;
  will-change: transform;
}

.kn-tpl-the-heritage .hr-seal-gleam {
  animation: kn-tpl-the-heritage-seal-gleam 6.4s ease-in-out infinite;
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-heritage .hr-btn-primary,
  .kn-tpl-the-heritage .hr-btn-outline,
  .kn-tpl-the-heritage .hr-ledger-input {
    transition: none;
  }
  .kn-tpl-the-heritage .hr-crest-breath,
  .kn-tpl-the-heritage .hr-spray-sway,
  .kn-tpl-the-heritage .hr-seal-gleam {
    animation: none !important;
  }
}
`;

export const theHeritageResponsiveCss = `
@media (max-width: 1024px) {
  .kn-tpl-the-heritage .hr-section-pad {
    padding-top: 3.75rem;
    padding-bottom: 3.75rem;
  }
  .kn-tpl-the-heritage .hr-gallery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.35rem;
  }
  .kn-tpl-the-heritage .hr-guestbook-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.25rem;
  }
}

@media (max-width: 640px) {
  .kn-tpl-the-heritage .hr-section-pad {
    padding-top: 3rem;
    padding-bottom: 3rem;
  }
  .kn-tpl-the-heritage .hr-container {
    padding-left: 1rem;
    padding-right: 1rem;
  }
  .kn-tpl-the-heritage .hr-cover-plate {
    min-height: auto;
    padding: 3.75rem 1.35rem;
  }
  .kn-tpl-the-heritage .hr-corner-ornament {
    width: 48px;
    height: 48px;
    opacity: 0.68;
  }
  .kn-tpl-the-heritage .hr-corner-tl { top: 9px; left: 9px; }
  .kn-tpl-the-heritage .hr-corner-tr { top: 9px; right: 9px; }
  .kn-tpl-the-heritage .hr-corner-bl { bottom: 9px; left: 9px; }
  .kn-tpl-the-heritage .hr-corner-br { bottom: 9px; right: 9px; }
  .kn-tpl-the-heritage .hr-couple-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.25rem;
  }
  .kn-tpl-the-heritage .hr-events-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
  }
  .kn-tpl-the-heritage .hr-gallery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.85rem;
  }
  .kn-tpl-the-heritage .hr-photo-mat {
    padding: 8px 8px 12px;
  }
  .kn-tpl-the-heritage .hr-countdown-row {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.5rem;
  }
  .kn-tpl-the-heritage .hr-btn-primary {
    width: 100%;
    padding: 0.75rem 1rem;
    letter-spacing: 0.16em;
  }
}

.kn-tpl-the-heritage[data-inv-viewport="tablet"] .hr-section-pad {
  padding-top: 3.75rem;
  padding-bottom: 3.75rem;
}
.kn-tpl-the-heritage[data-inv-viewport="tablet"] .hr-gallery-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.kn-tpl-the-heritage[data-inv-viewport="tablet"] .hr-guestbook-grid {
  grid-template-columns: minmax(0, 1fr);
}

.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-section-pad {
  padding-top: 3rem;
  padding-bottom: 3rem;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-container {
  padding-left: 1rem;
  padding-right: 1rem;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-cover-plate {
  min-height: auto;
  padding: 3.75rem 1.35rem;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-corner-ornament {
  width: 48px;
  height: 48px;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-couple-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 2.25rem;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-events-grid {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-gallery-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-photo-mat {
  padding: 8px 8px 12px;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-btn-primary {
  width: 100%;
  padding: 0.75rem 1rem;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"] .hr-edge-orn {
  display: none !important;
}
.kn-tpl-the-heritage[data-inv-viewport="mobile"],
.kn-tpl-the-heritage[data-inv-viewport="mobile"] section {
  overflow-x: hidden;
}
`;
