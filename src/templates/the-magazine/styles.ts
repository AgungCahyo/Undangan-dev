export const theMagazineBaseCss = `
.kn-tpl-the-magazine {
  --bg-primary: #FCFCFA;
  --bg-secondary: #F3F1EC;
  --bg-elevated: #FFFFFF;
  --background: #FCFCFA;
  --text-primary: #111110;
  --text-secondary: #3E3C37;
  --text-tertiary: #66625B;
  --accent: #8F241E;
  --accent-soft: #B24A42;
  --border: #1A1918;
  --border-subtle: #D6D2C9;
  --muted: #EAE7E0;
  --overlay: #0C0C0B;

  font-family: var(--font-jakarta), system-ui, -apple-system, sans-serif;
  font-size: 14px;
  line-height: 1.65;
  color: var(--text-primary);
  background-color: var(--bg-primary);
  overflow-x: clip;
}

.kn-tpl-the-magazine .mg-display {
  font-family: var(--font-bodoni), Georgia, "Times New Roman", serif;
  letter-spacing: -0.03em;
  font-weight: 500;
}

.kn-tpl-the-magazine .mg-italic {
  font-family: var(--font-bodoni), Georgia, "Times New Roman", serif;
  font-style: italic;
}

.kn-tpl-the-magazine .mg-serif-quote {
  font-family: var(--font-cormorant), Georgia, serif;
}

.kn-tpl-the-magazine .mg-meta {
  font-family: var(--font-jakarta), system-ui, sans-serif;
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}

.kn-tpl-the-magazine .mg-container {
  width: 100%;
  max-width: 80rem;
  margin-left: auto;
  margin-right: auto;
  padding-left: clamp(1.1rem, 3.5vw, 2.75rem);
  padding-right: clamp(1.1rem, 3.5vw, 2.75rem);
}

.kn-tpl-the-magazine .mg-section-pad {
  padding-top: clamp(4rem, 7.5vw, 6.25rem);
  padding-bottom: clamp(4rem, 7.5vw, 6.25rem);
}

.kn-tpl-the-magazine .mg-rule-strong {
  border-color: #1A1918;
}

.kn-tpl-the-magazine .mg-rule-subtle {
  border-color: #D6D2C9;
}

.kn-tpl-the-magazine .mg-photo-editorial {
  filter: contrast(1.04) saturate(0.94);
}

.kn-tpl-the-magazine .mg-btn-ink {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  min-height: 46px;
  padding: 0.75rem 1.75rem;
  background-color: #111110;
  color: #FCFCFA;
  border: 1px solid #111110;
  font-family: var(--font-jakarta), system-ui, sans-serif;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.kn-tpl-the-magazine .mg-btn-ink:hover {
  background-color: #8F241E;
  border-color: #8F241E;
}

.kn-tpl-the-magazine .mg-btn-ink:focus-visible {
  outline: 2px solid #8F241E;
  outline-offset: 2px;
}

.kn-tpl-the-magazine .mg-btn-line {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.6rem 1.25rem;
  background-color: transparent;
  color: #111110;
  border: 1px solid #1A1918;
  font-family: var(--font-jakarta), system-ui, sans-serif;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.kn-tpl-the-magazine .mg-btn-line:hover {
  background-color: #111110;
  color: #FCFCFA;
}

.kn-tpl-the-magazine .mg-btn-line:focus-visible {
  outline: 2px solid #8F241E;
  outline-offset: 2px;
}

.kn-tpl-the-magazine .mg-input {
  width: 100%;
  background: transparent;
  border: 0;
  border-bottom: 1px solid #1A1918;
  padding: 0.7rem 0;
  font-family: var(--font-jakarta), system-ui, sans-serif;
  font-size: 0.875rem;
  color: #111110;
  border-radius: 0;
  transition: border-color 0.2s ease;
}

.kn-tpl-the-magazine .mg-input:focus {
  outline: none;
  border-bottom-color: #8F241E;
}

.kn-tpl-the-magazine .mg-input::placeholder {
  color: #858077;
}

.kn-tpl-the-magazine .mg-cover-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: clamp(1.5rem, 3.5vw, 3.5rem);
  align-items: stretch;
}

.kn-tpl-the-magazine .mg-couple-spread {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 1px minmax(0, 1fr);
  gap: clamp(2rem, 4vw, 3.5rem);
  align-items: start;
}

.kn-tpl-the-magazine .mg-events-broadsheet {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0;
  border-top: 2px solid #111110;
  border-bottom: 1px solid #111110;
}

.kn-tpl-the-magazine .mg-events-broadsheet-single {
  grid-template-columns: minmax(0, 1fr);
}

.kn-tpl-the-magazine .mg-story-chapter {
  display: grid;
  grid-template-columns: minmax(0, 120px) minmax(0, 220px) minmax(0, 1fr);
  gap: clamp(1.25rem, 3vw, 2.75rem);
  align-items: baseline;
}

.kn-tpl-the-magazine .mg-gallery-hero-row {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 0.85fr);
  gap: 1.5rem;
  align-items: stretch;
}

.kn-tpl-the-magazine .mg-gallery-subgrid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
  align-items: start;
}

.kn-tpl-the-magazine .mg-gallery-subgrid-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.kn-tpl-the-magazine .mg-rsvp-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: start;
}

.kn-tpl-the-magazine .mg-letters-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: clamp(2rem, 5vw, 4rem);
  align-items: start;
}

.kn-tpl-the-magazine .mg-countdown-strip {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1.5rem;
  align-items: center;
}

.kn-tpl-the-magazine .mg-countdown-nums {
  display: grid;
  grid-template-columns: repeat(4, minmax(4.25rem, auto));
  gap: clamp(1rem, 2.5vw, 2.5rem);
}

@keyframes kn-tpl-the-magazine-ribbon-sway {
  0%, 100% { transform: rotate(-1deg) translate3d(0, 0, 0); }
  50% { transform: rotate(1.6deg) translate3d(0, 3px, 0); }
}

@keyframes kn-tpl-the-magazine-etching-breathe {
  0%, 100% { transform: scale(1) translate3d(0, 0, 0); opacity: 0.72; }
  50% { transform: scale(1.028) translate3d(0, -3px, 0); opacity: 0.9; }
}

@keyframes kn-tpl-the-magazine-seal-turn {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.kn-tpl-the-magazine .mg-ribbon-sway {
  transform-origin: top center;
  animation: kn-tpl-the-magazine-ribbon-sway 7.8s ease-in-out infinite;
  will-change: transform;
}

.kn-tpl-the-magazine .mg-etching-breathe {
  animation: kn-tpl-the-magazine-etching-breathe 9.2s ease-in-out infinite;
  will-change: transform, opacity;
}

.kn-tpl-the-magazine .mg-seal-turn {
  animation: kn-tpl-the-magazine-seal-turn 42s linear infinite;
  will-change: transform;
}

@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-magazine .mg-btn-ink,
  .kn-tpl-the-magazine .mg-btn-line,
  .kn-tpl-the-magazine .mg-input {
    transition: none;
  }
  .kn-tpl-the-magazine .mg-ribbon-sway,
  .kn-tpl-the-magazine .mg-etching-breathe,
  .kn-tpl-the-magazine .mg-seal-turn {
    animation: none;
  }
}
`;

export const theMagazineResponsiveCss = `
@media (max-width: 1024px) {
  .kn-tpl-the-magazine .mg-section-pad {
    padding-top: 3.5rem;
    padding-bottom: 3.5rem;
  }
  .kn-tpl-the-magazine .mg-story-chapter {
    grid-template-columns: minmax(0, 90px) minmax(0, 1fr);
    gap: 0.75rem 1.75rem;
  }
  .kn-tpl-the-magazine .mg-story-chapter-body {
    grid-column: 2 / -1;
  }
  .kn-tpl-the-magazine .mg-gallery-hero-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .kn-tpl-the-magazine .mg-rsvp-grid,
  .kn-tpl-the-magazine .mg-letters-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.25rem;
  }
  .kn-tpl-the-magazine .mg-countdown-strip {
    grid-template-columns: minmax(0, 1fr);
    text-align: left;
  }
}

@media (max-width: 640px) {
  .kn-tpl-the-magazine .mg-section-pad {
    padding-top: 2.85rem;
    padding-bottom: 2.85rem;
  }
  .kn-tpl-the-magazine .mg-container {
    padding-left: 1rem;
    padding-right: 1rem;
  }
  .kn-tpl-the-magazine .mg-cover-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
  }
  .kn-tpl-the-magazine .mg-couple-spread {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.5rem;
  }
  .kn-tpl-the-magazine .mg-couple-gutter {
    display: none;
  }
  .kn-tpl-the-magazine .mg-events-broadsheet {
    grid-template-columns: minmax(0, 1fr);
  }
  .kn-tpl-the-magazine .mg-story-chapter {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }
  .kn-tpl-the-magazine .mg-story-chapter-body {
    grid-column: auto;
  }
  .kn-tpl-the-magazine .mg-gallery-subgrid,
  .kn-tpl-the-magazine .mg-gallery-subgrid-two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.85rem;
  }
  .kn-tpl-the-magazine .mg-countdown-nums {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.75rem;
  }
  .kn-tpl-the-magazine .mg-btn-ink {
    width: 100%;
  }
}

.kn-tpl-the-magazine[data-inv-viewport="tablet"] .mg-section-pad {
  padding-top: 3.5rem;
  padding-bottom: 3.5rem;
}
.kn-tpl-the-magazine[data-inv-viewport="tablet"] .mg-gallery-hero-row {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-magazine[data-inv-viewport="tablet"] .mg-rsvp-grid,
.kn-tpl-the-magazine[data-inv-viewport="tablet"] .mg-letters-grid {
  grid-template-columns: minmax(0, 1fr);
}

.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-section-pad {
  padding-top: 2.85rem;
  padding-bottom: 2.85rem;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-container {
  padding-left: 1rem;
  padding-right: 1rem;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-cover-grid {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-couple-spread {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-couple-gutter {
  display: none;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-events-broadsheet {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-story-chapter {
  grid-template-columns: minmax(0, 1fr);
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-gallery-subgrid,
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-gallery-subgrid-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-countdown-nums {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-btn-ink {
  width: 100%;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-edge-orn {
  display: none !important;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-closing-row {
  flex-direction: column;
  align-items: flex-start;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-closing-heading {
  font-size: 2.5rem !important;
  line-height: 0.98 !important;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"] .mg-gift-row {
  flex-direction: column;
  align-items: stretch;
}
.kn-tpl-the-magazine[data-inv-viewport="mobile"],
.kn-tpl-the-magazine[data-inv-viewport="mobile"] section {
  overflow-x: hidden;
}
`;
