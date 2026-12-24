import type { TemplateDesignSystem } from "../types";

export const roseTerracottaConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "rose-terracotta",
  version: "1.0.0",
  namespace: "kn-tpl-rose-terracotta",
  displayName: "Rose Terracotta",
  archetype: "romantic",
  category: "editorial",
  tagline: "Romantis bernuansa hangat",
  description:
    "Sistem desain editorial romantis bernuansa hangat dengan tipografi Marcellus & Lora, bingkai arch terakota lembut, aksen mawar hangat, dan ritme foto artistik.",
  typography: {
    displayFontName: "Marcellus",
    displayFontStack: 'var(--font-marcellus), var(--font-lora), Georgia, serif',
    namesFontStack: 'var(--font-marcellus), var(--font-lora), Georgia, serif',
    bodyFontName: "Lora",
    bodyFontStack: 'var(--font-lora), Georgia, "Times New Roman", serif',
    accentFontStack: '"Molani", var(--font-pinyon), cursive',
    headingTracking: "0.02em",
    headingWeight: 400,
    namesLineHeight: "1.14",
    bodyLineHeight: "1.72",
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
  capabilities: {
    identitySummary:
      "Bingkai linen berjajar romantis, kartu nama bertumpuk lembut, tipografi Playfair Display bernuansa puitis, dan aksen filigri hangat.",
    coverLayouts: [
      { value: "asymmetric", label: "Bingkai Linen Asimetris" },
      { value: "centered", label: "Medali Romantis Simetris" },
      { value: "editorial", label: "Tajuk Surat Cinta Lembut" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Potret Berjenjang & Label Linen" },
      { value: "portrait", label: "Bingkai Filigri Romantis" },
      { value: "editorial", label: "Kolase Mempelai Puitis" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Linen Bersisi Lembut" },
      { value: "timeline", label: "Alur Hari Bahagia" },
      { value: "minimal", label: "Catatan Jadwal Intim" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Babak Kisah Berbingkai" },
      { value: "stacked", label: "Kartu Memori Berlapis" },
      { value: "alternating", label: "Potret & Cerita Bergantian" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Bingkai Kenangan Hangat" },
      { value: "masonry", label: "Kolase 16:10 & Potret" },
      { value: "carousel", label: "Album Geser Lembut" },
    ],
    decorativeLabels: {
      cornerFrame: "Bingkai Filigri Mawar",
      flourish: "Pembatas Berlian Romantis",
      monogram: "Medali Monogram Hangat",
    },
  },
};
