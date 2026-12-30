export const ATELIER_BASE_CSS = `
.kn-tpl-the-atelier {
  --at-plaster: color-mix(in srgb, #f5f3ee 88%, var(--bg-primary, #f5f3ee));
  --at-paper: color-mix(in srgb, #ffffff 90%, var(--bg-primary, #ffffff));
  --at-stone: color-mix(in srgb, #e8e4dc 84%, var(--bg-secondary, #e8e4dc));
  --at-ink: color-mix(in srgb, #141413 86%, var(--text-primary, #141413));
  --at-ink-soft: color-mix(in srgb, #3a3936 80%, var(--text-primary, #3a3936));
  --at-muted: color-mix(in srgb, #55534e 84%, var(--text-secondary, #55534e));
  --at-cobalt: color-mix(in srgb, #1638b8 84%, var(--accent, #1638b8));
  --at-cobalt-deep: color-mix(in srgb, #0e2682 88%, var(--accent, #0e2682));
  --at-on-cobalt: #f7f6f2;
  --at-vermilion: #b82c1a;
  --at-rule: color-mix(in srgb, #141413 24%, var(--border, #c8c4bc));
  --at-rule-strong: color-mix(in srgb, #141413 78%, var(--border, #141413));
  --at-rule-soft: color-mix(in srgb, #141413 12%, var(--border, #dad6ce));
  --at-on-dark: #f5f3ee;
  --at-on-dark-muted: #c9c6be;

  --at-font-display: var(--font-syne), "Helvetica Neue", system-ui, sans-serif;
  --at-font-condensed: var(--font-antonio), "Arial Narrow", system-ui, sans-serif;
  --at-font-body: var(--font-bricolage), system-ui, -apple-system, sans-serif;
  --at-font-mono: var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace;

  color: var(--at-ink);
  background-color: var(--at-plaster);
  font-family: var(--at-font-body);
  position: relative;
  overflow-x: clip;
  -webkit-font-smoothing: antialiased;
}

/* Surfaces */
.kn-tpl-the-atelier .at-surface-plaster {
  background-color: var(--at-plaster);
  background-image:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--at-plaster) 82%, transparent),
      color-mix(in srgb, var(--at-plaster) 88%, transparent)
    ),
    url("/images/templates/atelier-paper-grain.webp");
  background-size: 100% 100%, cover;
  background-position: center, center;
  background-repeat: no-repeat, no-repeat;
}

.kn-tpl-the-atelier .at-surface-paper {
  background-color: var(--at-paper);
}

.kn-tpl-the-atelier .at-surface-stone {
  background-color: var(--at-stone);
  background-image:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--at-stone) 84%, transparent),
      color-mix(in srgb, var(--at-stone) 90%, transparent)
    ),
    url("/images/templates/atelier-paper-grain.webp");
  background-size: 100% 100%, cover;
  background-position: center, center;
  background-repeat: no-repeat, no-repeat;
}

.kn-tpl-the-atelier .at-surface-cobalt {
  background-color: var(--at-cobalt);
  color: var(--at-on-cobalt);
}

.kn-tpl-the-atelier .at-surface-ink {
  background-color: #141413;
  color: var(--at-on-dark);
}

/* Typography */
.kn-tpl-the-atelier .at-display {
  font-family: var(--at-font-display);
  letter-spacing: -0.03em;
  text-wrap: balance;
}

.kn-tpl-the-atelier .at-condensed {
  font-family: var(--at-font-condensed);
  letter-spacing: -0.015em;
  text-transform: uppercase;
}

.kn-tpl-the-atelier .at-body {
  font-family: var(--at-font-body);
  line-height: 1.65;
}

.kn-tpl-the-atelier .at-mono {
  font-family: var(--at-font-mono);
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

.kn-tpl-the-atelier .at-num {
  font-variant-numeric: tabular-nums;
}

/* Vertical Exhibition Margin Index */
.kn-tpl-the-atelier .at-vertical-tag {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  font-family: var(--at-font-mono);
  font-size: 0.625rem;
  line-height: 1;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  white-space: nowrap;
}

/* Layout & Section Rhythm */
.kn-tpl-the-atelier .at-container {
  width: 100%;
  max-width: 1180px;
  margin-left: auto;
  margin-right: auto;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

.kn-tpl-the-atelier .at-section {
  padding-top: 5.5rem;
  padding-bottom: 5.5rem;
}

.kn-tpl-the-atelier .at-couple-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
  gap: 3.5rem;
  align-items: start;
}

.kn-tpl-the-atelier .at-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.75rem;
}

.kn-tpl-the-atelier .at-wishes-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 2.5rem;
  align-items: start;
}

.kn-tpl-the-atelier .at-cover-poster {
  display: grid;
  grid-template-columns: 5.75rem minmax(0, 1.06fr) minmax(0, 0.88fr);
  gap: 2rem;
  align-items: stretch;
}

/* Experimental Photographic Crop Masks */
.kn-tpl-the-atelier .at-photo-grade {
  filter: contrast(1.06) saturate(0.92);
}

.kn-tpl-the-atelier .at-mask-arch {
  border-top-left-radius: 999px;
  border-top-right-radius: 999px;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

.kn-tpl-the-atelier .at-mask-chamfer {
  clip-path: polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 0 100%);
}

.kn-tpl-the-atelier .at-mask-sharp {
  border-radius: 0;
}

/* Architectural Buttons (Zero Pills, 44px Min Touch Target) */
.kn-tpl-the-atelier .at-btn-cobalt {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  min-height: 46px;
  padding: 0.72rem 1.75rem;
  background-color: var(--at-cobalt);
  color: var(--at-on-cobalt);
  border: 1px solid var(--at-cobalt);
  border-radius: 0;
  font-family: var(--at-font-mono);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.22s ease, border-color 0.22s ease, transform 0.22s ease;
}

.kn-tpl-the-atelier .at-btn-cobalt:hover:not(:disabled) {
  background-color: #141413;
  border-color: #141413;
}

.kn-tpl-the-atelier .at-btn-cobalt:focus-visible {
  outline: 2px solid #141413;
  outline-offset: 3px;
}

.kn-tpl-the-atelier .at-btn-cobalt:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.kn-tpl-the-atelier .at-btn-ink {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  min-height: 44px;
  padding: 0.68rem 1.5rem;
  background-color: #141413;
  color: var(--at-on-dark);
  border: 1px solid #141413;
  border-radius: 0;
  font-family: var(--at-font-mono);
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.22s ease, border-color 0.22s ease;
}

.kn-tpl-the-atelier .at-btn-ink:hover:not(:disabled) {
  background-color: var(--at-cobalt);
  border-color: var(--at-cobalt);
}

.kn-tpl-the-atelier .at-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.62rem 1.25rem;
  background-color: transparent;
  color: var(--at-ink);
  border: 1px solid var(--at-rule-strong);
  border-radius: 0;
  font-family: var(--at-font-mono);
  font-size: 0.65rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.22s ease, color 0.22s ease, border-color 0.22s ease;
}

.kn-tpl-the-atelier .at-btn-outline:hover:not(:disabled) {
  background-color: #141413;
  color: var(--at-on-dark);
  border-color: #141413;
}

.kn-tpl-the-atelier .at-btn-outline:focus-visible,
.kn-tpl-the-atelier .at-btn-ink:focus-visible {
  outline: 2px solid var(--at-cobalt);
  outline-offset: 2px;
}

/* Reduced motion & hover polish */
@keyframes kn-tpl-the-atelier-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes kn-tpl-the-atelier-float {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(0, -4px, 0) rotate(0.9deg); }
}

.kn-tpl-the-atelier .at-disc-spin {
  animation: kn-tpl-the-atelier-spin 7s linear infinite;
}

.kn-tpl-the-atelier .at-brush-float {
  animation: kn-tpl-the-atelier-float 11s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-atelier *,
  .kn-tpl-the-atelier *::before,
  .kn-tpl-the-atelier *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
`;

export const ATELIER_RESPONSIVE_CSS = `
/* Tablet <= 1024px */
@media (max-width: 1024px) {
  .kn-tpl-the-atelier .at-section {
    padding-top: 4.25rem;
    padding-bottom: 4.25rem;
  }

  .kn-tpl-the-atelier .at-cover-poster {
    grid-template-columns: 4.25rem minmax(0, 1fr);
    gap: 0 1.5rem;
  }

  .kn-tpl-the-atelier .at-cover-poster-spine {
    grid-row: 1 / span 2;
  }

  .kn-tpl-the-atelier .at-cover-poster-media {
    grid-column: 2;
    max-width: 24rem;
    margin-left: auto;
    margin-right: auto;
    width: 100%;
    padding-left: 1.75rem;
  }

  .kn-tpl-the-atelier .at-couple-grid {
    gap: 2.5rem;
  }

  .kn-tpl-the-atelier .at-wishes-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* Mobile <= 640px */
@media (max-width: 640px) {
  .kn-tpl-the-atelier .at-container {
    padding-left: 1.15rem;
    padding-right: 1.15rem;
  }

  .kn-tpl-the-atelier .at-section {
    padding-top: 3.15rem;
    padding-bottom: 3.15rem;
  }

  .kn-tpl-the-atelier .at-cover-poster {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.15rem;
  }

  .kn-tpl-the-atelier .at-cover-poster-spine {
    grid-row: auto;
  }

  .kn-tpl-the-atelier .at-cover-poster-media {
    grid-column: auto;
    padding-left: 1.25rem;
    padding-right: 1.25rem;
  }

  .kn-tpl-the-atelier .at-couple-grid,
  .kn-tpl-the-atelier .at-events-grid,
  .kn-tpl-the-atelier .at-wishes-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.75rem;
  }

  .kn-tpl-the-atelier .at-vertical-tag {
    writing-mode: horizontal-tb;
    transform: none;
  }
}

/* Editor viewport preview parity */
.kn-tpl-the-atelier[data-inv-viewport="tablet"] .at-section {
  padding-top: 4.25rem;
  padding-bottom: 4.25rem;
}

.kn-tpl-the-atelier[data-inv-viewport="tablet"] .at-cover-poster {
  grid-template-columns: 4.25rem minmax(0, 1fr);
  gap: 0 1.5rem;
}

.kn-tpl-the-atelier[data-inv-viewport="tablet"] .at-cover-poster-spine {
  grid-row: 1 / span 2;
}

.kn-tpl-the-atelier[data-inv-viewport="tablet"] .at-cover-poster-media {
  grid-column: 2;
  max-width: 24rem;
  margin-left: auto;
  margin-right: auto;
  width: 100%;
  padding-left: 1.75rem;
}

.kn-tpl-the-atelier[data-inv-viewport="tablet"] .at-wishes-grid {
  grid-template-columns: minmax(0, 1fr);
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-container {
  padding-left: 1.15rem;
  padding-right: 1.15rem;
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-section {
  padding-top: 3.15rem;
  padding-bottom: 3.15rem;
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-cover-poster,
.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-couple-grid,
.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-events-grid,
.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-wishes-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-cover-poster-spine {
  grid-row: auto;
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-cover-poster-media {
  grid-column: auto;
  padding-left: 1.25rem;
  padding-right: 1.25rem;
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-edge-orn {
  display: none !important;
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] [data-kn-role="atelier-cover-title"] {
  font-size: 2.05rem;
  line-height: 0.98;
}

.kn-tpl-the-atelier[data-inv-viewport="mobile"] .at-vertical-tag {
  writing-mode: horizontal-tb;
  transform: none;
}
`;
