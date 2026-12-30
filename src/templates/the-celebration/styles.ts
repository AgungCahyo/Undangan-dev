export const CELEBRATION_BASE_CSS = `
.kn-tpl-the-celebration {
  --cb-cream: #fff7e8;
  --cb-paper: #fffdf7;
  --cb-apricot: #fdebd1;
  --cb-notch-bg: var(--cb-cream);
  --cb-ink: #1c1815;
  --cb-ink-soft: #4e433a;
  --cb-ink-muted: #65594e;
  --cb-coral: #e03e1a;
  --cb-coral-deep: #be3112;
  --cb-marigold: #ffc928;
  --cb-mint: #1b7a5c;
  --cb-berry: #b8296b;
  --cb-shadow: 5px 5px 0 var(--cb-ink);
  --cb-shadow-sm: 3px 3px 0 var(--cb-ink);
  --cb-shadow-lg: 7px 7px 0 var(--cb-ink);

  --bg-primary: var(--cb-cream);
  --bg-secondary: var(--cb-apricot);
  --surface-card: var(--cb-paper);
  --text-primary: var(--cb-ink);
  --text-secondary: var(--cb-ink-soft);
  --text-muted: var(--cb-ink-muted);
  --border: var(--cb-ink);
  --accent: var(--cb-coral);
  --accent-rgb: 224, 62, 26;

  position: relative;
  background-color: var(--cb-cream);
  background-image: url("/images/templates/celebration-paper-grain.webp");
  background-size: 520px auto;
  background-repeat: repeat;
  color: var(--cb-ink);
  font-family: var(--font-chivo), system-ui, -apple-system, sans-serif;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  overflow-x: clip;
}

.kn-tpl-the-celebration ::selection {
  background-color: var(--cb-marigold);
  color: var(--cb-ink);
}

.kn-tpl-the-celebration .cb-display {
  font-family: var(--font-unbounded), system-ui, -apple-system, sans-serif;
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.04;
  text-wrap: balance;
}

.kn-tpl-the-celebration .cb-body {
  font-family: var(--font-chivo), system-ui, -apple-system, sans-serif;
  line-height: 1.68;
}

.kn-tpl-the-celebration .cb-mono {
  font-family: var(--font-space-mono), ui-monospace, SFMono-Regular, monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.kn-tpl-the-celebration .cb-num {
  font-variant-numeric: tabular-nums;
}

.kn-tpl-the-celebration .cb-container {
  width: 100%;
  max-width: 1180px;
  margin-left: auto;
  margin-right: auto;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
}

.kn-tpl-the-celebration .cb-section {
  position: relative;
  padding-top: 5.25rem;
  padding-bottom: 5.25rem;
  border-top: 2px solid var(--cb-ink);
}

.kn-tpl-the-celebration .cb-surface-cream {
  background-color: rgba(255, 247, 232, 0.86);
}

.kn-tpl-the-celebration .cb-surface-apricot {
  background-color: var(--cb-apricot);
  --cb-notch-bg: var(--cb-apricot);
}

.kn-tpl-the-celebration .cb-surface-paper {
  background-color: var(--cb-paper);
  --cb-notch-bg: var(--cb-paper);
}

.kn-tpl-the-celebration .cb-surface-marigold {
  background-color: var(--cb-marigold);
  color: var(--cb-ink);
}

.kn-tpl-the-celebration .cb-surface-coral {
  background-color: var(--cb-coral);
  color: var(--cb-paper);
}

.kn-tpl-the-celebration .cb-surface-ink {
  background-color: var(--cb-ink);
  color: var(--cb-cream);
}

/* Tactile risograph print-card grammar */
.kn-tpl-the-celebration .cb-card {
  background-color: var(--cb-paper);
  border: 2px solid var(--cb-ink);
  border-radius: 18px;
  box-shadow: var(--cb-shadow);
  transition: transform 0.22s cubic-bezier(0.22, 1.16, 0.36, 1), box-shadow 0.22s ease;
}

.kn-tpl-the-celebration .cb-card-interactive:hover {
  transform: translate(-2px, -2px);
  box-shadow: 7px 7px 0 var(--cb-ink);
}

.kn-tpl-the-celebration .cb-card-interactive:active {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 var(--cb-ink);
}

/* Ticket block button */
.kn-tpl-the-celebration .cb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-height: 46px;
  padding: 0.75rem 1.45rem;
  border: 2px solid var(--cb-ink);
  border-radius: 12px;
  font-family: var(--font-space-mono), ui-monospace, monospace;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: var(--cb-shadow-sm);
  cursor: pointer;
  text-decoration: none;
  transition: transform 0.2s cubic-bezier(0.22, 1.16, 0.36, 1), box-shadow 0.2s ease, background-color 0.2s ease;
}

.kn-tpl-the-celebration .cb-btn:hover {
  transform: translate(-1.5px, -1.5px);
  box-shadow: 5px 5px 0 var(--cb-ink);
}

.kn-tpl-the-celebration .cb-btn:active {
  transform: translate(2px, 2px);
  box-shadow: 1px 1px 0 var(--cb-ink);
}

.kn-tpl-the-celebration .cb-btn:focus-visible {
  outline: 3px solid var(--cb-marigold);
  outline-offset: 2px;
}

.kn-tpl-the-celebration .cb-btn-coral {
  background-color: var(--cb-coral);
  color: var(--cb-paper);
}

.kn-tpl-the-celebration .cb-btn-coral:hover {
  background-color: var(--cb-coral-deep);
}

.kn-tpl-the-celebration .cb-btn-marigold {
  background-color: var(--cb-marigold);
  color: var(--cb-ink);
}

.kn-tpl-the-celebration .cb-btn-mint {
  background-color: var(--cb-mint);
  color: var(--cb-paper);
}

.kn-tpl-the-celebration .cb-btn-paper {
  background-color: var(--cb-paper);
  color: var(--cb-ink);
}

.kn-tpl-the-celebration .cb-btn-ink {
  background-color: var(--cb-ink);
  color: var(--cb-cream);
  box-shadow: 3px 3px 0 var(--cb-coral);
}

.kn-tpl-the-celebration .cb-btn-ink:hover {
  box-shadow: 5px 5px 0 var(--cb-marigold);
}

/* Perforated festival ticket card */
.kn-tpl-the-celebration .cb-ticket {
  position: relative;
  display: flex;
  flex-direction: column;
  background-color: var(--cb-paper);
  border: 2px solid var(--cb-ink);
  border-radius: 20px;
  box-shadow: var(--cb-shadow);
  overflow: hidden;
}

.kn-tpl-the-celebration .cb-ticket-perf {
  position: relative;
  border-top: 2px dashed rgba(28, 24, 21, 0.38);
  margin: 0 1.25rem;
}

.kn-tpl-the-celebration .cb-ticket-perf::before,
.kn-tpl-the-celebration .cb-ticket-perf::after {
  content: "";
  position: absolute;
  top: -11px;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background-color: var(--cb-notch-bg);
  border: 2px solid var(--cb-ink);
}

.kn-tpl-the-celebration .cb-ticket-perf::before {
  left: calc(-1.25rem - 11px);
}

.kn-tpl-the-celebration .cb-ticket-perf::after {
  right: calc(-1.25rem - 11px);
}

/* Expressive marquee ribbon */
.kn-tpl-the-celebration .cb-ribbon-wrap {
  width: 100%;
  overflow: hidden;
  border-top: 2px solid var(--cb-ink);
  border-bottom: 2px solid var(--cb-ink);
  background-color: var(--cb-marigold);
  color: var(--cb-ink);
  padding: 0.7rem 0;
}

.kn-tpl-the-celebration .cb-ribbon-track {
  display: flex;
  width: max-content;
  align-items: center;
  gap: 2.25rem;
  animation: kn-tpl-the-celebration-marquee 26s linear infinite;
}

.kn-tpl-the-celebration .cb-ribbon-wrap:hover .cb-ribbon-track {
  animation-play-state: paused;
}

@keyframes kn-tpl-the-celebration-marquee {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-50%, 0, 0);
  }
}

@keyframes kn-tpl-the-celebration-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes kn-tpl-the-celebration-float {
  0%, 100% {
    transform: translateY(0px) rotate(-2deg);
  }
  50% {
    transform: translateY(-7px) rotate(2deg);
  }
}

.kn-tpl-the-celebration .cb-spin-slow {
  animation: kn-tpl-the-celebration-spin 22s linear infinite;
}

.kn-tpl-the-celebration .cb-float-gentle {
  animation: kn-tpl-the-celebration-float 5.2s ease-in-out infinite;
}

/* Cover stage */
.kn-tpl-the-celebration .cb-cover {
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-top: calc(var(--kn-preview-header-h, 0px) + 1.5rem);
  padding-bottom: 1.75rem;
  background-color: var(--cb-cream);
  background-image: url("/images/templates/celebration-paper-grain.webp");
  background-size: 520px auto;
  overflow-x: clip;
}

.kn-tpl-the-celebration .cb-cover-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 2.5rem;
  align-items: center;
}

.kn-tpl-the-celebration .cb-cover-frame {
  position: relative;
  border: 2px solid var(--cb-ink);
  border-radius: 26px 26px 8px 26px;
  background-color: var(--cb-marigold);
  box-shadow: var(--cb-shadow-lg);
  overflow: hidden;
  aspect-ratio: 4 / 5;
}

/* Couple grid */
.kn-tpl-the-celebration .cb-couple-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2.5rem;
  align-items: start;
}

.kn-tpl-the-celebration .cb-couple-editorial .cb-couple-card-b {
  margin-top: 3.25rem;
}

.kn-tpl-the-celebration .cb-portrait-frame {
  position: relative;
  aspect-ratio: 4 / 5;
  border: 2px solid var(--cb-ink);
  border-radius: 24px;
  overflow: hidden;
  background-color: var(--cb-apricot);
}

/* Events grid */
.kn-tpl-the-celebration .cb-events-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.75rem;
  align-items: stretch;
}

/* Gallery grid */
.kn-tpl-the-celebration .cb-gallery-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 1.25rem;
}

.kn-tpl-the-celebration .cb-gallery-item {
  position: relative;
  overflow: hidden;
  border: 2px solid var(--cb-ink);
  border-radius: 18px;
  background-color: var(--cb-apricot);
  box-shadow: var(--cb-shadow-sm);
  cursor: pointer;
  transition: transform 0.24s cubic-bezier(0.22, 1.16, 0.36, 1), box-shadow 0.24s ease;
}

.kn-tpl-the-celebration .cb-gallery-item:hover {
  transform: translate(-2px, -3px);
  box-shadow: var(--cb-shadow);
}

.kn-tpl-the-celebration .cb-gallery-masonry {
  columns: 3 240px;
  column-gap: 1.25rem;
}

.kn-tpl-the-celebration .cb-gallery-masonry .cb-gallery-item {
  break-inside: avoid;
  margin-bottom: 1.25rem;
  width: 100%;
  display: block;
}

/* Form controls */
.kn-tpl-the-celebration .cb-input {
  width: 100%;
  min-height: 46px;
  padding: 0.75rem 1rem;
  background-color: var(--cb-paper);
  color: var(--cb-ink);
  border: 2px solid var(--cb-ink);
  border-radius: 12px;
  font-family: var(--font-chivo), system-ui, sans-serif;
  font-size: 0.95rem;
  transition: box-shadow 0.18s ease, border-color 0.18s ease;
}

.kn-tpl-the-celebration .cb-input:focus {
  outline: none;
  box-shadow: 4px 4px 0 var(--cb-marigold);
}

.kn-tpl-the-celebration .cb-input::placeholder {
  color: var(--cb-ink-muted);
}

/* Floating bar & music widget */
.kn-tpl-the-celebration .cb-floating-shell {
  position: fixed;
  left: 50%;
  bottom: max(0.85rem, env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.5rem;
  background-color: var(--cb-paper);
  border: 2px solid var(--cb-ink);
  border-radius: 16px;
  box-shadow: 4px 4px 0 var(--cb-ink);
  max-width: calc(100vw - 1.5rem);
}

.kn-tpl-the-celebration .cb-nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-width: 44px;
  min-height: 44px;
  padding: 0 0.75rem;
  border-radius: 10px;
  font-family: var(--font-space-mono), ui-monospace, monospace;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--cb-ink);
  background: transparent;
  border: 2px solid transparent;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.18s ease, border-color 0.18s ease;
}

.kn-tpl-the-celebration .cb-nav-btn:hover {
  background-color: var(--cb-marigold);
  border-color: var(--cb-ink);
}

.kn-tpl-the-celebration .cb-music-fab {
  position: fixed;
  right: 1rem;
  bottom: calc(max(0.85rem, env(safe-area-inset-bottom, 0px)) + 4.2rem);
  z-index: 40;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 999px;
  background-color: var(--cb-coral);
  color: var(--cb-paper);
  border: 2px solid var(--cb-ink);
  box-shadow: 3px 3px 0 var(--cb-ink);
  cursor: pointer;
}

.kn-tpl-the-celebration .cb-spot-img {
  width: 100%;
  height: auto;
  object-fit: contain;
  user-select: none;
  pointer-events: none;
}

.kn-tpl-the-celebration .cb-word-safe {
  overflow-wrap: anywhere;
  word-break: break-word;
}

@keyframes kn-tpl-the-celebration-confetti {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50% { transform: translate3d(0, -6px, 0) rotate(2deg); }
}

@keyframes kn-tpl-the-celebration-bow {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(-3deg); }
  50% { transform: translate3d(0, -4px, 0) rotate(2deg); }
}

.kn-tpl-the-celebration .cb-confetti-float {
  animation: kn-tpl-the-celebration-confetti 7.5s ease-in-out infinite;
  will-change: transform;
}

.kn-tpl-the-celebration .cb-bow-sway {
  animation: kn-tpl-the-celebration-bow 6.2s ease-in-out infinite;
  transform-origin: top center;
  will-change: transform;
}

@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-celebration .cb-ribbon-track,
  .kn-tpl-the-celebration .cb-spin-slow,
  .kn-tpl-the-celebration .cb-float-gentle,
  .kn-tpl-the-celebration .cb-confetti-float,
  .kn-tpl-the-celebration .cb-bow-sway {
    animation: none !important;
  }
  .kn-tpl-the-celebration .cb-card,
  .kn-tpl-the-celebration .cb-btn,
  .kn-tpl-the-celebration .cb-gallery-item {
    transition: none !important;
  }
}

.kn-tpl-the-celebration[data-inv-render-mode="editor"] .cb-confetti-float,
.kn-tpl-the-celebration[data-inv-render-mode="editor"] .cb-bow-sway,
.kn-tpl-the-celebration[data-inv-render-mode="editor"] .cb-spin-slow,
.kn-tpl-the-celebration[data-inv-render-mode="editor"] .cb-float-gentle {
  animation: none !important;
}
`;

export const CELEBRATION_RESPONSIVE_CSS = `
@media (max-width: 1024px) {
  .kn-tpl-the-celebration .cb-section {
    padding-top: 4.25rem;
    padding-bottom: 4.25rem;
  }
  .kn-tpl-the-celebration .cb-cover-grid {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  .kn-tpl-the-celebration .cb-cover-frame {
    max-width: 420px;
    width: 100%;
    margin-left: auto;
    margin-right: auto;
    aspect-ratio: 4 / 4.2;
  }
  .kn-tpl-the-celebration .cb-gallery-masonry {
    columns: 2 200px;
  }
}

@media (max-width: 640px) {
  .kn-tpl-the-celebration .cb-container {
    padding-left: 1rem;
    padding-right: 1rem;
  }
  .kn-tpl-the-celebration .cb-section {
    padding-top: 3.25rem;
    padding-bottom: 3.25rem;
  }
  .kn-tpl-the-celebration .cb-cover {
    padding-top: calc(var(--kn-preview-header-h, 0px) + 1rem);
    padding-bottom: 1.5rem;
  }
  .kn-tpl-the-celebration .cb-cover-grid {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
  .kn-tpl-the-celebration .cb-cover-frame {
    max-width: 320px;
    aspect-ratio: 4 / 3.8;
    border-radius: 20px 20px 6px 20px;
    box-shadow: 4px 4px 0 var(--cb-ink);
  }
  .kn-tpl-the-celebration .cb-couple-grid {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  .kn-tpl-the-celebration .cb-couple-editorial .cb-couple-card-b {
    margin-top: 0;
  }
  .kn-tpl-the-celebration .cb-events-grid {
    grid-template-columns: 1fr;
    gap: 1.35rem;
  }
  .kn-tpl-the-celebration .cb-gallery-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }
  .kn-tpl-the-celebration .cb-gallery-masonry {
    columns: 2 135px;
    column-gap: 0.75rem;
  }
  .kn-tpl-the-celebration .cb-gallery-masonry .cb-gallery-item {
    margin-bottom: 0.75rem;
  }
  .kn-tpl-the-celebration .cb-card {
    border-radius: 16px;
    box-shadow: 4px 4px 0 var(--cb-ink);
  }
  .kn-tpl-the-celebration .cb-nav-label {
    display: none;
  }
  .kn-tpl-the-celebration .cb-nav-btn {
    padding: 0 0.55rem;
  }
  .kn-tpl-the-celebration .cb-floating-shell {
    gap: 0.15rem;
    padding: 0.35rem;
  }
  .kn-tpl-the-celebration .cb-music-fab {
    right: 0.75rem;
    bottom: calc(max(0.85rem, env(safe-area-inset-bottom, 0px)) + 4.35rem);
  }
}

.kn-tpl-the-celebration[data-inv-viewport="tablet"] .cb-section {
  padding-top: 4.25rem;
  padding-bottom: 4.25rem;
}
.kn-tpl-the-celebration[data-inv-viewport="tablet"] .cb-cover-grid {
  grid-template-columns: 1fr;
  gap: 2rem;
}
.kn-tpl-the-celebration[data-inv-viewport="tablet"] .cb-cover-frame {
  max-width: 420px;
  margin-left: auto;
  margin-right: auto;
  aspect-ratio: 4 / 4.2;
}
.kn-tpl-the-celebration[data-inv-viewport="tablet"] .cb-gallery-masonry {
  columns: 2 200px;
}

.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-container {
  padding-left: 1rem;
  padding-right: 1rem;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-section {
  padding-top: 3.25rem;
  padding-bottom: 3.25rem;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-cover-grid {
  grid-template-columns: 1fr;
  gap: 1.5rem;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-cover-frame {
  max-width: 300px;
  margin-left: auto;
  margin-right: auto;
  aspect-ratio: 4 / 3.7;
  box-shadow: 4px 4px 0 var(--cb-ink);
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-couple-grid {
  grid-template-columns: 1fr;
  gap: 2rem;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-couple-editorial .cb-couple-card-b {
  margin-top: 0;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-events-grid {
  grid-template-columns: 1fr;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-gallery-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-gallery-masonry {
  columns: 2 135px;
  column-gap: 0.75rem;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-nav-label {
  display: none;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-nav-btn {
  padding: 0 0.5rem;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-edge-orn {
  display: none !important;
}
.kn-tpl-the-celebration[data-inv-viewport="mobile"] .cb-cover-title {
  font-size: 2.2rem !important;
  line-height: 1.02 !important;
}
`;
