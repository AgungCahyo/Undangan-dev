export const theGardenBaseCss = `
.kn-tpl-the-garden {
  --gd-paper: color-mix(in srgb, var(--bg-primary, #f3efe4) 68%, #f3efe4);
  --gd-paper-alt: color-mix(in srgb, var(--bg-secondary, #eae4d6) 66%, #e7e1d2);
  --gd-card: color-mix(in srgb, var(--bg-elevated, #fbf9f3) 84%, #fbf9f3);
  --gd-ink: color-mix(in srgb, var(--text-primary, #1e2d24) 78%, #15211a);
  --gd-ink-soft: color-mix(in srgb, var(--text-secondary, #34453a) 68%, #223027);
  --gd-muted: color-mix(in srgb, var(--text-secondary, #415247) 52%, #2f3f35);
  --gd-accent: color-mix(in srgb, var(--accent, #254132) 38%, #1d3528);
  --gd-accent-decor: color-mix(in srgb, var(--accent, #4e6b56) 76%, #455c4a);
  --gd-on-accent: #fbf9f3;
  --gd-rule: color-mix(in srgb, var(--border, #c8c1ad) 62%, #b5ad97);
  --gd-rule-soft: color-mix(in srgb, var(--border-subtle, #ddd7c6) 68%, #ccc5b0);
  --gd-error: #8c2323;
  --gd-ochre: #6a5628;
  background-color: var(--gd-paper);
  color: var(--gd-ink);
  font-family: var(--font-source-serif), Georgia, "Times New Roman", serif;
  font-size: 15px;
  line-height: 1.68;
  overflow-x: clip;
}

.kn-tpl-the-garden .gd-paper-surface {
  background-color: var(--gd-paper);
  background-image:
    linear-gradient(
      rgba(243, 239, 228, 0.48),
      rgba(243, 239, 228, 0.48)
    ),
    url("/images/templates/garden-herbarium-paper.webp");
  background-size: 640px auto;
  background-repeat: repeat;
}

.kn-tpl-the-garden .gd-paper-alt {
  background-color: var(--gd-paper-alt);
  background-image:
    linear-gradient(
      rgba(232, 226, 211, 0.62),
      rgba(232, 226, 211, 0.62)
    ),
    url("/images/templates/garden-herbarium-paper.webp");
  background-size: 640px auto;
  background-repeat: repeat;
}

.kn-tpl-the-garden .gd-container {
  width: 100%;
  max-width: 72rem;
  margin-left: auto;
  margin-right: auto;
  padding-left: clamp(1.1rem, 3.2vw, 2.5rem);
  padding-right: clamp(1.1rem, 3.2vw, 2.5rem);
}

.kn-tpl-the-garden .gd-section-pad {
  padding-top: clamp(4.25rem, 8vw, 6.75rem);
  padding-bottom: clamp(4.25rem, 8vw, 6.75rem);
}

.kn-tpl-the-garden .gd-display {
  font-family: var(--font-fraunces), Georgia, "Times New Roman", serif;
  font-weight: 500;
  letter-spacing: -0.022em;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.kn-tpl-the-garden .gd-display-italic {
  font-family: var(--font-fraunces), Georgia, "Times New Roman", serif;
  font-style: italic;
  font-weight: 400;
}

.kn-tpl-the-garden .gd-body {
  font-family: var(--font-source-serif), Georgia, "Times New Roman", serif;
  line-height: 1.68;
}

.kn-tpl-the-garden .gd-mono {
  font-family: var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}

.kn-tpl-the-garden .gd-specimen-card {
  background-color: var(--gd-card);
  border: 1px solid var(--gd-rule);
}

.kn-tpl-the-garden .gd-seed-envelope {
  background-color: var(--gd-card);
  border: 1px solid var(--gd-rule);
  outline: 1px dashed var(--gd-accent-decor);
  outline-offset: -8px;
}

.kn-tpl-the-garden .gd-arch-organic {
  border-radius: 56% 44% 3% 3% / 38% 36% 3% 3%;
  overflow: hidden;
  border: 1px solid var(--gd-rule);
  background-color: var(--gd-paper-alt);
}

.kn-tpl-the-garden .gd-arch-bevel {
  border-radius: 6px 52px 6px 6px;
  overflow: hidden;
  border: 1px solid var(--gd-rule);
  background-color: var(--gd-paper-alt);
}

.kn-tpl-the-garden .gd-photo-botanical {
  filter: contrast(1.01) saturate(0.95);
}

.kn-tpl-the-garden .gd-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.72rem 1.65rem;
  background-color: var(--gd-accent);
  color: var(--gd-on-accent);
  border: 1px solid var(--gd-accent);
  border-radius: 2px;
  font-family: var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: transform 0.2s cubic-bezier(0.24, 0.86, 0.32, 1), opacity 0.2s ease;
}

.kn-tpl-the-garden .gd-btn-primary:hover:not(:disabled) {
  opacity: 0.92;
  transform: translateY(-1px);
}

.kn-tpl-the-garden .gd-btn-primary:focus-visible {
  outline: 2px solid var(--gd-ink);
  outline-offset: 2px;
}

.kn-tpl-the-garden .gd-btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.kn-tpl-the-garden .gd-btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.68rem 1.45rem;
  background-color: transparent;
  color: var(--gd-ink);
  border: 1px solid var(--gd-accent);
  border-radius: 2px;
  font-family: var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.kn-tpl-the-garden .gd-btn-outline:hover:not(:disabled) {
  background-color: var(--gd-accent);
  color: var(--gd-on-accent);
}

.kn-tpl-the-garden .gd-btn-outline:focus-visible {
  outline: 2px solid var(--gd-ink);
  outline-offset: 2px;
}

.kn-tpl-the-garden .gd-field-input {
  width: 100%;
  min-height: 44px;
  padding: 0.65rem 0.2rem;
  background-color: transparent;
  border: none;
  border-bottom: 1px solid var(--gd-rule);
  border-radius: 0;
  color: var(--gd-ink);
  font-family: var(--font-source-serif), Georgia, serif;
  font-size: 15px;
  transition: border-color 0.2s ease;
}

.kn-tpl-the-garden .gd-field-input::placeholder {
  color: var(--gd-muted);
  opacity: 0.85;
}

.kn-tpl-the-garden .gd-field-input:focus {
  outline: none;
  border-bottom-color: var(--gd-accent);
}

.kn-tpl-the-garden .gd-field-input:focus-visible {
  outline: 2px solid var(--gd-accent);
  outline-offset: 3px;
}

.kn-tpl-the-garden .gd-cover-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: center;
}

.kn-tpl-the-garden .gd-couple-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: clamp(1.75rem, 4vw, 3.25rem);
  align-items: start;
}

.kn-tpl-the-garden .gd-events-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(1.5rem, 3.2vw, 2.5rem);
}

.kn-tpl-the-garden .gd-events-grid-single {
  grid-template-columns: minmax(0, 1fr);
  max-width: 42rem;
  margin-left: auto;
  margin-right: auto;
}

.kn-tpl-the-garden .gd-contact-sheet {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 1.5rem;
  align-items: start;
}

.kn-tpl-the-garden .gd-contact-sheet-single {
  display: flex;
  justify-content: center;
}

.kn-tpl-the-garden .gd-guestbook-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(1.75rem, 4vw, 3rem);
  align-items: start;
}

.kn-tpl-the-garden .gd-countdown-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1.5rem 2.5rem;
  align-items: center;
}

@keyframes kn-tpl-the-garden-breeze {
  0%, 100% { transform: rotate(-0.9deg) translateY(0px); }
  50% { transform: rotate(1.1deg) translateY(-3px); }
}

@keyframes kn-tpl-the-garden-petal {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(-1deg); }
  50% { transform: translate3d(3px, -5px, 0) rotate(1.4deg); }
}

.kn-tpl-the-garden .gd-ink-blend {
  mix-blend-mode: multiply;
}

.kn-tpl-the-garden .gd-breeze-sway {
  transform-origin: 50% 94%;
  animation: kn-tpl-the-garden-breeze 9.5s ease-in-out infinite;
}

.kn-tpl-the-garden .gd-petal-float {
  transform-origin: 50% 50%;
  animation: kn-tpl-the-garden-petal 11s ease-in-out infinite;
}

.kn-tpl-the-garden .gd-cover-shell {
  padding-top: calc(var(--kn-preview-header-h, 0px) + 1.5rem);
  padding-bottom: max(1.75rem, env(safe-area-inset-bottom));
}

@media (prefers-reduced-motion: reduce) {
  .kn-tpl-the-garden .gd-breeze-sway,
  .kn-tpl-the-garden .gd-petal-float {
    animation: none;
    transform: none;
  }
}
`;

export const theGardenResponsiveCss = `
@media (max-width: 1024px) {
  .kn-tpl-the-garden .gd-cover-grid {
    gap: 2.5rem;
  }
  .kn-tpl-the-garden .gd-section-pad {
    padding-top: 4rem;
    padding-bottom: 4rem;
  }
}

@media (max-width: 768px) {
  .kn-tpl-the-garden .gd-cover-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  .kn-tpl-the-garden .gd-couple-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.75rem;
  }
  .kn-tpl-the-garden .gd-couple-divider {
    display: none;
  }
  .kn-tpl-the-garden .gd-events-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .kn-tpl-the-garden .gd-contact-sheet {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
  .kn-tpl-the-garden .gd-guestbook-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .kn-tpl-the-garden .gd-countdown-grid {
    grid-template-columns: minmax(0, 1fr);
    text-align: center;
  }
}

@media (max-width: 640px) {
  .kn-tpl-the-garden .gd-section-pad {
    padding-top: 3rem;
    padding-bottom: 3rem;
  }
  .kn-tpl-the-garden .gd-cover-shell {
    padding-top: calc(var(--kn-preview-header-h, 0px) + 1rem);
    padding-bottom: max(1.25rem, env(safe-area-inset-bottom));
  }
}

.kn-tpl-the-garden[data-inv-viewport="tablet"] .gd-cover-grid {
  gap: 2.25rem;
}

.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-cover-grid,
.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-couple-grid,
.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-events-grid,
.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-guestbook-grid,
.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-countdown-grid {
  grid-template-columns: minmax(0, 1fr);
}

.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-couple-divider {
  display: none;
}

.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-contact-sheet {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-edge-orn {
  display: none !important;
}

.kn-tpl-the-garden[data-inv-viewport="mobile"] .gd-cover-title {
  font-size: clamp(1.85rem, 6.2vw, 2.25rem) !important;
}
`;
