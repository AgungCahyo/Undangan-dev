import type { TemplateDesignSystem } from "../types";

export const botanicalSageConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "botanical-sage",
  version: "1.0.0",
  namespace: "kn-tpl-botanical-sage",
  displayName: "Botanical Sage",
  archetype: "botanical",
  category: "botanical",
  tagline: "Alami, intim & tenang",
  description:
    "Sistem desain garden wedding dengan bingkai lengkung organik, tipografi Cormorant & Lora yang lembut, serta ritme spasi yang bernapas.",
  typography: {
    displayFontName: "Cormorant Garamond",
    displayFontStack: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
    namesLineHeight: "1.12",
    bodyFontName: "Lora",
    bodyFontStack: 'var(--font-lora), Georgia, "Times New Roman", serif',
    bodyLineHeight: "1.7",
    accentFontStack: 'var(--font-pinyon), cursive',
    headingTracking: "0.01em",
    headingWeight: 500,
    eyebrowTracking: "0.24em",
    baseScale: "15.5px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 9vw, 6.75rem)",
    sectionYTablet: "4.25rem",
    sectionYMobile: "3.25rem",
    contentMax: "66rem",
    proseMax: "38rem",
    gutter: "clamp(1.25rem, 4vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "sage",
    radiusFrame: "999px 999px 18px 18px",
    radiusCard: "18px",
    radiusButton: "999px",
    borderHairline: "1px solid rgba(107, 128, 104, 0.28)",
    surfaceTint:
      "radial-gradient(circle at 12% 10%, rgba(124, 148, 118, 0.08), transparent 44%), radial-gradient(circle at 88% 85%, rgba(168, 184, 160, 0.1), transparent 42%)",
    shadowCard: "0 14px 36px -22px rgba(42, 54, 40, 0.28)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    durationBase: "0.95s",
    durationFast: "0.45s",
    personality: "flowing",
  },
  decoration: {
    motif: "leaf-arch",
    buttonStyle: "pill-soft",
    dividerStyle: "botanical",
    imageTreatment: "saturate(0.92) contrast(0.98) sepia(0.05)",
  },
  layout: {
    coupleVariant: "botanical",
    galleryVariant: "botanical",
    eventsVariant: "botanical",
    closingVariant: "botanical",
  },
  capabilities: {
    identitySummary:
      "Lengkung kubah herbarium, kartu daun organik lembut, tipografi Cormorant & Lora, serta aksen sulur botani.",
    coverLayouts: [
      { value: "asymmetric", label: "Kubah Herbarium Berbelah" },
      { value: "centered", label: "Lengkung Botani Simetris" },
      { value: "editorial", label: "Tajuk Kebun Naturalis" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Kartu Lengkung Kembar" },
      { value: "portrait", label: "Potret Kubah Herbarium" },
      { value: "editorial", label: "Profil Botani Editorial" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Kubah & Pita Waktu" },
      { value: "timeline", label: "Linimasa Sulur Daun" },
      { value: "minimal", label: "Daftar Kebun Ringkas" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Jejak Botani Vertikal" },
      { value: "stacked", label: "Catatan Bertumpuk Alami" },
      { value: "alternating", label: "Babak Kiri-Kanan Bergantian" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Galeri Lengkung Seragam" },
      { value: "masonry", label: "Mozaik Herbarium" },
      { value: "carousel", label: "Karusel Potret Alami" },
    ],
    decorativeLabels: {
      cornerFrame: "Sulur Sudut Botani",
      flourish: "Ornamen Ranting Daun",
      monogram: "Segel Karangan Daun Pasangan",
    },
  },
};
