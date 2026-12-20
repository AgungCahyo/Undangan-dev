import type { TemplateDesignSystem } from "../types";

export const roseTerracottaConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "rose-terracotta",
  version: "1.0.0",
  namespace: "kn-tpl-rose-terracotta",
  displayName: "Rose Gold",
  archetype: "romantic",
  category: "editorial",
  tagline: "Romantis bernuansa hangat",
  description:
    "Sistem desain editorial romantis dengan tipografi Playfair Display & Lora, bingkai linen berlapis lembut, aksen tembaga mawar hangat, dan ritme foto berpasangan.",
  typography: {
    displayFontName: "Playfair Display",
    displayFontStack: 'var(--font-playfair), Georgia, "Times New Roman", serif',
    bodyFontName: "Lora",
    bodyFontStack: 'var(--font-lora), Georgia, "Times New Roman", serif',
    accentFontStack: '"Molani", cursive',
    headingTracking: "-0.01em",
    headingWeight: 500,
    eyebrowTracking: "0.24em",
    baseScale: "15.5px",
  },
  spacing: {
    sectionY: "clamp(4.5rem, 9.5vw, 7rem)",
    sectionYTablet: "4.5rem",
    sectionYMobile: "3.25rem",
    contentMax: "68rem",
    proseMax: "40rem",
    gutter: "clamp(1.25rem, 4vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "rose-gold",
    radiusFrame: "10px",
    radiusCard: "12px",
    radiusButton: "6px",
    borderHairline: "1px solid rgba(183, 128, 118, 0.34)",
    surfaceTint:
      "linear-gradient(160deg, rgba(209, 163, 152, 0.08) 0%, transparent 55%, rgba(183, 128, 118, 0.07) 100%)",
    shadowCard: "0 16px 40px -24px rgba(108, 60, 52, 0.24)",
  },
  motion: {
    easing: "cubic-bezier(0.24, 0.88, 0.32, 1)",
    durationBase: "0.9s",
    durationFast: "0.42s",
    personality: "tender",
  },
  decoration: {
    motif: "warm-frame",
    buttonStyle: "soft-border",
    dividerStyle: "dots",
    imageTreatment: "sepia(0.08) saturate(1.02) contrast(0.98)",
  },
  layout: {
    coupleVariant: "romantic",
    galleryVariant: "romantic",
    eventsVariant: "romantic",
    closingVariant: "romantic",
  },
};
