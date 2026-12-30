export const RIVIERA_BASE_CSS = `
.kn-tpl-the-riviera {
  /* Sun-drenched Amalfi Coast palette (60% sunlit limestone, 30% coastal sand/hairlines, 10% Tyrrhenian cobalt + terracotta/lemon accents) */
  --rv-limestone: color-mix(in srgb, #fbf7ee 78%, var(--bg-primary, #f5f7fb));
  --rv-sand: color-mix(in srgb, #efe6d5 72%, var(--bg-secondary, #e9eef7));
  --rv-card: color-mix(in srgb, #ffffff 86%, var(--bg-elevated, #ffffff));
  --rv-ink: var(--text-primary, #131f3d);
  --rv-ink-soft: color-mix(in srgb, var(--text-primary, #131f3d) 78%, var(--rv-limestone));
  --rv-muted: color-mix(in srgb, var(--text-primary, #131f3d) 64%, var(--rv-limestone));

  --rv-sea: var(--accent, #26478f);
  --rv-sea-deep: color-mix(in srgb, var(--accent, #26478f) 32%, #08192c);
  --rv-on-sea: #fbf7ee;
  --rv-sky: color-mix(in srgb, var(--accent, #26478f) 18%, #e4eff7);

  --rv-terra: #a84829;
  --rv-lemon: #c79314;
  --rv-olive: #385134;

  --rv-rule: color-mix(in srgb, var(--rv-sea-deep) 24%, var(--rv-limestone));
  --rv-rule-soft: color-mix(in srgb, var(--rv-ink) 12%, var(--rv-limestone));
  --rv-overlay: var(--overlay, #081220);

  --kn-tpl-font-display: var(--font-italiana), Georgia, "Times New Roman", serif;
  --kn-tpl-font-body: var(--font-outfit), system-ui, -apple-system, sans-serif;
  --kn-tpl-font-mono: var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace;

  background-color: var(--rv-limestone);
  color: var(--rv-ink);
  font-family: var(--kn-tpl-font-body);
  font-feature-settings: "kern" 1, "liga" 1;
  text-rendering: optimizeLegibility;
}

.kn-tpl-the-riviera ::selection {
  background-color: var(--rv-sea-deep);
  color: var(--rv-on-sea);
}

.kn-tpl-the-riviera .rv-surface-limestone {
  background-color: var(--rv-limestone);
}

.kn-tpl-the-riviera .rv-surface-sand {
  background-color: var(--rv-sand);
}

.kn-tpl-the-riviera .rv-surface-card {
  background-color: var(--rv-card);
}

.kn-tpl-the-riviera .rv-surface-sea {
  background-color: var(--rv-sea-deep);
  color: var(--rv-on-sea);
}

.kn-tpl-the-riviera .rv-container {
  width: 100%;
  max-width: 1120px;
  margin-left: auto;
  margin-right: auto;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

.kn-tpl-the-riviera .rv-section {
  position: relative;
  overflow-x: clip;
  padding-top: 5.25rem;
  padding-bottom: 5.25rem;
}

.kn-tpl-the-riviera .rv-display {
  font-family: var(--kn-tpl-font-display);
  font-weight: 400;
  letter-spacing: 0.015em;
  text-wrap: balance;
}

.kn-tpl-the-riviera .rv-body {
  font-family: var(--kn-tpl-font-body);
  font-weight: 400;
  line-height: 1.7;
}

.kn-tpl-the-riviera .rv-mono {
  font-family: var(--kn-tpl-font-mono);
  letter-spacing: 0.17em;
  text-transform: uppercase;
}

.kn-tpl-the-riviera .rv-num {
  font-variant-numeric: tabular-nums;
}

/* Signature Amalfi Coast villa arch geometry */
.kn-tpl-the-riviera .rv-arch-frame {
  border-radius: 999px 999px 4px 4px;
  overflow: hidden;
  border: 1px solid var(--rv-rule);
  background-color: var(--rv-card);
}

.kn-tpl-the-riviera .rv-portal-frame {
  border-radius: 1.25rem 1.25rem 0.2rem 0.2rem;
  overflow: hidden;
  border: 1px solid var(--rv-rule);
  background-color: var(--rv-card);
}

/* Italian postage cancellation stamp mat around featured cover cards */
.kn-tpl-the-riviera .rv-stamp-mat {
  position: relative;
  padding: 0.85rem;
  background-color: var(--rv-card);
  border: 1px dashed var(--rv-rule);
  box-shadow: 0 22px 44px -30px rgba(13, 33, 55, 0.28);
}

/* Seamless hand-painted Vietri ceramic majolica frieze band */
.kn-tpl-the-riviera .rv-majolica-strip {
  height: 18px;
  width: 100%;
  background-image: url("/images/templates/riviera-majolica-tile.webp");
  background-repeat: repeat-x;
  background-size: 72px 72px;
  background-position: center;
  border-top: 1px solid var(--rv-rule);
  border-bottom: 1px solid var(--rv-rule);
  opacity: 0.92;
}

.kn-tpl-the-riviera .rv-photo-sunlit {
  filter: saturate(1.03) contrast(1.01) brightness(1.01);
  transition: transform 0.8s cubic-bezier(0.22, 0.92, 0.3, 1);
}

.kn-tpl-the-riviera .rv-photo-hover:hover .rv-photo-sunlit {
  transform: scale(1.03);
}

/* Editorial Mediterranean buttons (square architectural cornering, >=44px touch height) */
.kn-tpl-the-riviera .rv-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-height: 44px;
  padding: 0.72rem 1.85rem;
  border-radius: 0;
  border: 1px solid var(--rv-sea-deep);
  background-color: var(--rv-sea-deep);
  color: var(--rv-on-sea);
  font-family: var(--kn-tpl-font-mono);
  font-size: 11px;
  letter-spacing: 0.19em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 240ms ease, transform 240ms ease, border-color 240ms ease;
}

.kn-tpl-the-riviera .rv-btn-primary:hover:not(:disabled) {
  background-color: var(--rv-terra);
  border-color: var(--rv-terra);
  transform: translateY(-1px);
}

.kn-tpl-the-riviera .rv-btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.kn-tpl-the-riviera .rv-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.68rem 1.4rem;
  border-radius: 0;
  border: 1px solid var(--rv-sea-deep);
  background-color: transparent;
  color: var(--rv-ink);
  font-family: var(--kn-tpl-font-mono);
  font-size: 10.5px;
  letter-spacing: 0.17em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 220ms ease, color 220ms ease;
}

.kn-tpl-the-riviera .rv-btn-outline:hover {
  background-color: var(--rv-sea-deep);
  color: var(--rv-on-sea);
}

/* Cover & section asymmetric layouts */
.kn-tpl-the-riviera .rv-cover-shell {
  padding-top: calc(var(--kn-preview-header-h, 0px) + 1.5rem);
  padding-bottom: 2.25rem;
}

.kn-tpl-the-riviera .rv-cover-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
  gap: clamp(2rem, 4.5vw, 4.5rem);
  align-items: center;
}

.kn-tpl-the-riviera .rv-couple-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: start;
}

.kn-tpl-the-riviera .rv-couple-stagger {
  margin-top: 3.75rem;
}

.kn-tpl-the-riviera .rv-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2rem;
  align-items: stretch;
}

.kn-tpl-the-riviera .rv-gallery-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 1.25rem;
  align-items: start;
}

.kn-tpl-the-riviera .rv-wishes-layout {
  display: grid;
  grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr);
  gap: clamp(2rem, 4vw, 3.5rem);
  align-items: start;
}

/* Compositor-only gentle coastal breeze motion on decorative lemon sprig */
@keyframes kn-tpl-the-riviera-tide {
  0%, 100% {
    transform: translate3d(0, 0, 0) rotate(0deg);
  }
  50% {
    transform: translate3d(0, -4px, 0) rotate(1.1deg);
  }
}

.kn-tpl-the-riviera .rv-ink-blend {
  mix-blend-mode: multiply;
}

@keyframes kn-tpl-the-riviera-blossom {
  0%, 100% {
    transform: translate3d(0, 0, 0) rotate(0deg);
  }
  50% {
    transform: translate3d(-2px, 3px, 0) rotate(-1.6deg);
  }
}

@keyframes kn-tpl-the-riviera-sun {
  0%, 100% {
    transform: translate3d(0, 0, 0) scale(1);
  }
  50% {
    transform: translate3d(0, -3px, 0) scale(1.03);
  }
}

.kn-tpl-the-riviera .rv-tide-sway {
  animation: kn-tpl-the-riviera-tide 8.5s ease-in-out infinite;
  transform-origin: top right;
  will-change: transform;
}

.kn-tpl-the-riviera .rv-blossom-sway {
  animation: kn-tpl-the-riviera-blossom 10s ease-in-out infinite;
  transform-origin: top right;
  will-change: transform;
}

.kn-tpl-the-riviera .rv-sun-drift {
  animation: kn-tpl-the-riviera-sun 9s ease-in-out infinite;
  will-change: transform;
}

@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-riviera .rv-tide-sway,
  .kn-tpl-the-riviera .rv-blossom-sway,
  .kn-tpl-the-riviera .rv-sun-drift,
  .kn-tpl-the-riviera [data-kn-reveal] {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }
}

.kn-tpl-the-riviera[data-inv-render-mode="editor"] .rv-tide-sway,
.kn-tpl-the-riviera[data-inv-render-mode="editor"] .rv-blossom-sway,
.kn-tpl-the-riviera[data-inv-render-mode="editor"] .rv-sun-drift {
  animation: none !important;
  transform: none !important;
}
`;

export const RIVIERA_RESPONSIVE_CSS = `
@media (max-width: 1024px) {
  .kn-tpl-the-riviera .rv-section {
    padding-top: 4.1rem;
    padding-bottom: 4.1rem;
  }
  .kn-tpl-the-riviera .rv-cover-grid {
    gap: 2.25rem;
  }
  .kn-tpl-the-riviera .rv-wishes-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.5rem;
  }
}

.kn-tpl-the-riviera[data-inv-viewport="tablet"] .rv-section {
  padding-top: 4.1rem;
  padding-bottom: 4.1rem;
}

.kn-tpl-the-riviera[data-inv-viewport="tablet"] .rv-cover-grid {
  gap: 2.25rem;
}

.kn-tpl-the-riviera[data-inv-viewport="tablet"] .rv-wishes-layout {
  grid-template-columns: minmax(0, 1fr);
  gap: 2.5rem;
}

@media (max-width: 640px) {
  .kn-tpl-the-riviera .rv-container {
    padding-left: 1.15rem;
    padding-right: 1.15rem;
  }
  .kn-tpl-the-riviera .rv-section {
    padding-top: 3.1rem;
    padding-bottom: 3.1rem;
  }
  .kn-tpl-the-riviera .rv-cover-shell {
    padding-top: calc(var(--kn-preview-header-h, 0px) + 1rem);
    padding-bottom: 1.75rem;
  }
  .kn-tpl-the-riviera .rv-cover-grid,
  .kn-tpl-the-riviera .rv-couple-grid,
  .kn-tpl-the-riviera .rv-events-grid,
  .kn-tpl-the-riviera .rv-wishes-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.75rem;
  }
  .kn-tpl-the-riviera .rv-couple-stagger {
    margin-top: 0;
  }
  .kn-tpl-the-riviera .rv-gallery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }
  .kn-tpl-the-riviera .rv-majolica-strip {
    height: 14px;
    background-size: 56px 56px;
  }
  .kn-tpl-the-riviera .rv-stamp-mat {
    padding: 0.55rem;
  }
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-container {
  padding-left: 1.15rem;
  padding-right: 1.15rem;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-section {
  padding-top: 3.1rem;
  padding-bottom: 3.1rem;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-cover-shell {
  padding-top: calc(var(--kn-preview-header-h, 0px) + 1rem);
  padding-bottom: 1.75rem;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-cover-grid,
.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-couple-grid,
.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-events-grid,
.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-wishes-layout {
  grid-template-columns: minmax(0, 1fr);
  gap: 1.75rem;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-couple-stagger {
  margin-top: 0;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-gallery-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-majolica-strip {
  height: 14px;
  background-size: 56px 56px;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-stamp-mat {
  padding: 0.55rem;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-edge-orn {
  display: none !important;
}

.kn-tpl-the-riviera[data-inv-viewport="mobile"] .rv-cover-title {
  font-size: 2.35rem !important;
  line-height: 1.03 !important;
}
`;
