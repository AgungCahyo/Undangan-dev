import type { TemplateDesignSystem } from "../types";

export const classicBurgundyV2Config: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "classic-burgundy",
  version: "2.0.0",
  versionStatus: "active",
  catalogStatus: "active",
  namespace: "kn-tpl-classic-burgundy-v2",
  displayName: "Balai Keraton",
  archetype: "luxury",
  category: "classic",
  tagline: "Pendopo burgundy & sogan emas",
  description:
    "Edisi seremonial Nusantara terinspirasi aula pendopo keraton: gapura gunungan simetris, perpaduan sutra burgundy gelap dan kertas tulang hangat, diptych mempelai vertikal, serta buku besar rangkaian acara.",
  typography: {
    displayFontName: "Playfair Display",
    displayFontStack: 'var(--font-playfair), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-playfair), Georgia, "Times New Roman", serif',
    bodyFontName: "Source Serif 4",
    bodyFontStack: 'var(--font-source-serif), Georgia, "Times New Roman", serif',
    accentFontStack: 'var(--font-marcellus), Georgia, "Times New Roman", serif',
    headingTracking: "0.01em",
    headingWeight: 500,
    namesLineHeight: "1.12",
    bodyLineHeight: "1.75",
    eyebrowTracking: "0.22em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "clamp(4.5rem, 9vw, 7.25rem)",
    sectionYTablet: "4.5rem",
    sectionYMobile: "3.25rem",
    contentMax: "72rem",
    proseMax: "42rem",
    gutter: "clamp(1.25rem, 4vw, 2.75rem)",
  },
  appearance: {
    defaultTheme: "burgundy",
    radiusFrame: "2px",
    radiusCard: "2px",
    radiusButton: "2px",
    borderHairline: "1px solid rgba(143, 107, 46, 0.34)",
    surfaceTint:
      "radial-gradient(ellipse at top, rgba(200, 162, 90, 0.08), transparent 62%)",
    shadowCard: "0 20px 50px -32px rgba(38, 12, 17, 0.34)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    durationBase: "0.78s",
    durationFast: "0.28s",
    personality: "stately",
  },
  decoration: {
    motif: "royal-double",
    buttonStyle: "double-frame",
    dividerStyle: "double-rule",
    imageTreatment: "contrast(1.03) saturate(0.95) sepia(0.05)",
  },
  layout: {
    coupleVariant: "luxury",
    galleryVariant: "luxury",
    eventsVariant: "luxury",
    closingVariant: "luxury",
  },
  capabilities: {
    identitySummary:
      "Arsitektur Balai Keraton dengan gerbang gunungan simetris, pita sutra burgundy gelap bergantian kertas tulang hangat, diptych mempelai kiri-kanan, dan daftar prosesi horizontal.",
    coverLayouts: [
      { value: "centered", label: "Gerbang Pendopo Simetris" },
      { value: "asymmetric", label: "Aula Gapura & Maklumat" },
      { value: "editorial", label: "Lembar Agung Keraton" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Diptych Vertikal Kiri-Kanan" },
      { value: "portrait", label: "Bingkai Pusaka Berurutan" },
      { value: "editorial", label: "Kolom Honorifik Simetris" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Buku Besar Prosesi Horizontal" },
      { value: "timeline", label: "Lini Masa Upacara Bertingkat" },
      { value: "minimal", label: "Jadwal Agung Ringkas" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Kronik Berpenanda Kawung" },
      { value: "stacked", label: "Catatan Perjalanan Tengah" },
      { value: "alternating", label: "Babak Bergantian Kiri-Kanan" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Tapestri Museum Bergantian" },
      { value: "masonry", label: "Pelat Arsip Vertikal" },
      { value: "carousel", label: "Album Prosesi Geser" },
    ],
    decorativeLabels: {
      cornerFrame: "Ornamen Sudut Kawung",
      flourish: "Garis Sogan Gunungan",
      monogram: "Lambang Inisial Keraton",
    },
  },
};
