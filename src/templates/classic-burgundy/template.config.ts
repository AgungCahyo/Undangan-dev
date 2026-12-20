import type { TemplateDesignSystem } from "../types";

export const classicBurgundyConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "classic-burgundy",
  version: "1.0.0",
  namespace: "kn-tpl-classic-burgundy",
  displayName: "Classic Burgundy",
  archetype: "luxury",
  category: "classic",
  tagline: "Mewah & seremonial adat",
  description:
    "Sistem desain seremonial bergaya heritage dengan bingkai garis ganda kerajaan, tipografi Playfair Display & Cormorant Garamond, serta komposisi simetris berwibawa.",
  typography: {
    displayFontName: "Playfair Display",
    displayFontStack: 'var(--font-playfair), Georgia, "Times New Roman", serif',
    bodyFontName: "Cormorant Garamond",
    bodyFontStack: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
    accentFontStack: 'var(--font-cinzel), Georgia, "Times New Roman", serif',
    headingTracking: "0.015em",
    headingWeight: 500,
    eyebrowTracking: "0.3em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "clamp(4.75rem, 10vw, 7.5rem)",
    sectionYTablet: "4.75rem",
    sectionYMobile: "3.5rem",
    contentMax: "68rem",
    proseMax: "40rem",
    gutter: "clamp(1.25rem, 4vw, 2.75rem)",
  },
  appearance: {
    defaultTheme: "burgundy",
    radiusFrame: "2px",
    radiusCard: "2px",
    radiusButton: "2px",
    borderHairline: "1px solid rgba(114, 47, 55, 0.35)",
    surfaceTint:
      "radial-gradient(ellipse at top, rgba(114, 47, 55, 0.06), transparent 60%)",
    shadowCard: "0 18px 46px -28px rgba(74, 24, 30, 0.32)",
  },
  motion: {
    easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    durationBase: "0.95s",
    durationFast: "0.45s",
    personality: "stately",
  },
  decoration: {
    motif: "royal-double",
    buttonStyle: "double-frame",
    dividerStyle: "double-rule",
    imageTreatment: "contrast(1.04) saturate(0.94) sepia(0.06)",
  },
  layout: {
    coupleVariant: "luxury",
    galleryVariant: "luxury",
    eventsVariant: "luxury",
    closingVariant: "luxury",
  },
};
