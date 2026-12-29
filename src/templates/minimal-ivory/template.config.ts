import type { TemplateDesignSystem } from "../types";

export const minimalIvoryConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "minimal-ivory",
  version: "1.0.0",
  namespace: "kn-tpl-minimal-ivory",
  displayName: "Minimal Ivory",
  archetype: "modern",
  category: "minimal",
  tagline: "Romantic botanical atelier",
  description:
    "Undangan botani romantis bernuansa kertas ivory & linen dengan ilustrasi cosmos, eukaliptus, dan anggrek putih berbayang cahaya jendela lembut serta tipografi Cormorant Garamond.",
  typography: {
    displayFontName: "Cormorant Garamond",
    displayFontStack: 'var(--font-cormorant), var(--font-eb-garamond), Georgia, serif',
    namesFontStack: 'var(--font-cormorant), var(--font-eb-garamond), Georgia, serif',
    bodyFontName: "DM Sans",
    bodyFontStack: "var(--font-dm-sans), system-ui, sans-serif",
    accentFontStack: 'var(--font-cormorant), Georgia, serif',
    headingTracking: "0.01em",
    headingWeight: 400,
    namesLineHeight: "1.1",
    bodyLineHeight: "1.7",
    eyebrowTracking: "0.22em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 8.5vw, 6.75rem)",
    sectionYTablet: "4.25rem",
    sectionYMobile: "3.25rem",
    contentMax: "72rem",
    proseMax: "40rem",
    gutter: "clamp(1.25rem, 3.5vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "ivory",
    radiusFrame: "9999px",
    radiusCard: "4px",
    radiusButton: "9999px",
    borderHairline: "1px solid rgba(138, 128, 111, 0.28)",
    surfaceTint:
      "radial-gradient(ellipse at 18% 12%, rgba(200, 194, 175, 0.22) 0%, transparent 56%)",
    shadowCard: "0 18px 42px -28px rgba(52, 53, 46, 0.24)",
  },
  motion: {
    easing: "cubic-bezier(0.25, 0.85, 0.35, 1)",
    durationBase: "0.85s",
    durationFast: "0.3s",
    personality: "crisp",
  },
  decoration: {
    motif: "architectural-grid",
    buttonStyle: "sharp-outline",
    dividerStyle: "botanical",
    imageTreatment: "brightness(1.01) saturate(0.92)",
  },
  layout: {
    coupleVariant: "modern",
    galleryVariant: "modern",
    eventsVariant: "modern",
    closingVariant: "modern",
  },
  capabilities: {
    identitySummary:
      "Atmosfer kertas kapas ivory & linen yang tenang dengan ilustrasi botani garis halus, bayangan cahaya jendela lembut, dan tipografi serif editorial romantis.",
    coverLayouts: [
      { value: "asymmetric", label: "The Quiet Bloom (Asimetris)" },
      { value: "centered", label: "Bingkai Oval Botani" },
      { value: "editorial", label: "Editorial Atelier Split" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Bingkai Organik Berdampingan" },
      { value: "portrait", label: "Potret Atelier Vertikal" },
      { value: "editorial", label: "Split Linen Romantis" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Kertas Berlapis" },
      { value: "timeline", label: "Linimasa Wildflower" },
      { value: "minimal", label: "Daftar Editorial Bersih" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Tangkai Cerita Kronologis" },
      { value: "stacked", label: "Lembaran Cerita Bertumpuk" },
      { value: "alternating", label: "Kolase Atelier Bergantian" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Galeri Editorial Ivory" },
      { value: "masonry", label: "Kurasi Foto Organik" },
      { value: "carousel", label: "Gulir Atelier Tenang" },
    ],
    decorativeLabels: {
      cornerFrame: "Bingkai Emboss & Ranting Eukaliptus",
      flourish: "Garis Botani & Kuncup Halus",
      monogram: "Inisial Atelier Berserif",
    },
  },
};
