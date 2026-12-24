import type { TemplateDesignSystem } from "../types";

export const roseTerracottaV2Config: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "rose-terracotta",
  version: "2.0.0",
  versionStatus: "active",
  catalogStatus: "active",
  namespace: "kn-tpl-rose-terracotta-v2",
  displayName: "Rose Terracotta",
  archetype: "romantic",
  category: "editorial",
  tagline: "Romansa villa Mediterania & lengkung terakota",
  description:
    "Edisi Romansa Mediterania berarsitektur lengkung batu travertine, sentuhan terakota bakar, ranting zaitun & mawar dusty rose, pita ubin mosaik hangat, serta tipografi EB Garamond dan Lora.",
  typography: {
    displayFontName: "EB Garamond",
    displayFontStack:
      'var(--font-eb-garamond), Georgia, "Times New Roman", serif',
    namesFontStack:
      'var(--font-eb-garamond), Georgia, "Times New Roman", serif',
    bodyFontName: "Lora",
    bodyFontStack: 'var(--font-lora), Georgia, "Times New Roman", serif',
    accentFontStack: 'var(--font-la-belle), var(--font-pinyon), cursive',
    headingTracking: "-0.01em",
    headingWeight: 500,
    namesLineHeight: "1.08",
    bodyLineHeight: "1.74",
    eyebrowTracking: "0.2em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 8.5vw, 6.75rem)",
    sectionYTablet: "4rem",
    sectionYMobile: "3rem",
    contentMax: "70rem",
    proseMax: "40rem",
    gutter: "clamp(1.25rem, 4vw, 2.75rem)",
  },
  appearance: {
    defaultTheme: "terracotta",
    radiusFrame: "6px",
    radiusCard: "4px",
    radiusButton: "4px",
    borderHairline: "1px solid rgba(141, 61, 40, 0.24)",
    surfaceTint:
      "radial-gradient(ellipse at top, rgba(166, 75, 53, 0.08), transparent 64%)",
    shadowCard: "0 18px 42px -28px rgba(74, 29, 20, 0.26)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 0.9, 0.3, 1)",
    durationBase: "0.78s",
    durationFast: "0.32s",
    personality: "tender",
  },
  decoration: {
    motif: "warm-frame",
    buttonStyle: "soft-border",
    dividerStyle: "pressed-sprig",
    imageTreatment: "warm-arch-matte",
  },
  layout: {
    coupleVariant: "romantic",
    galleryVariant: "romantic",
    eventsVariant: "romantic",
    closingVariant: "romantic",
  },
  capabilities: {
    identitySummary:
      "Arsitektur Villa Mediterania berbingkai lengkung batu travertine, ornamen ranting zaitun & mawar berpotongan bersih, pita ubin terakota tipis, dan kartu undangan bergaya kertas kapas.",
    coverLayouts: [
      { value: "asymmetric", label: "Lengkung Loggia Asimetris" },
      { value: "centered", label: "Gerbang Villa Simetris" },
      { value: "editorial", label: "Lembar Halaman Mediterania" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Diptych Lengkung & Mawar" },
      { value: "portrait", label: "Potret Berjenjang Zaitun" },
      { value: "editorial", label: "Profil Halaman Kapas" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Loggia & Medali Tanggal" },
      { value: "timeline", label: "Urutan Prosesi Villa" },
      { value: "minimal", label: "Daftar Jadwal Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Kronik Kiri-Kanan Bergantian" },
      { value: "timeline", label: "Jejak Kisah Berbingkai" },
      { value: "stacked", label: "Catatan Romantis Terpusat" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Kolase Lengkung & Bingkai Mosaik" },
      { value: "masonry", label: "Mosaik Galeri Bertingkat" },
      { value: "carousel", label: "Album Foto Mediterania" },
    ],
    decorativeLabels: {
      cornerFrame: "Ornamen Sudut Terakota & Zaitun",
      flourish: "Pembatas Ranting Zaitun & Mawar",
      monogram: "Medali Monogram Courtyard",
    },
  },
};
