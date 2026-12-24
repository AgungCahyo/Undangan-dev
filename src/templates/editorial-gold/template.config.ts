import type { TemplateDesignSystem } from "../types";

export const editorialGoldConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "editorial-gold",
  version: "1.0.0",
  namespace: "kn-tpl-editorial-gold",
  displayName: "Editorial Gold",
  archetype: "editorial",
  category: "editorial",
  tagline: "Klasik hangat & lengkap",
  description:
    "Desain fashion editorial mewah dengan tipografi kontras tinggi Bodoni Moda & DM Sans, garis tipis arsitektural, ruang kosong lapang, dan komposisi lembaran majalah.",
  typography: {
    displayFontName: "Bodoni Moda",
    displayFontStack: 'var(--font-bodoni), var(--font-cormorant), Georgia, serif',
    namesFontStack: 'var(--font-bodoni), var(--font-cormorant), Georgia, serif',
    namesLineHeight: "1.04",
    bodyFontName: "DM Sans",
    bodyFontStack: "var(--font-dm-sans), system-ui, sans-serif",
    bodyLineHeight: "1.65",
    accentFontStack: 'var(--font-bodoni), var(--font-cormorant), Georgia, serif',
    headingTracking: "-0.03em",
    headingWeight: 400,
    eyebrowTracking: "0.36em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4.5rem, 10vw, 7.5rem)",
    sectionYTablet: "4.5rem",
    sectionYMobile: "3.5rem",
    contentMax: "72rem",
    proseMax: "42rem",
    gutter: "clamp(1.25rem, 4vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "gold",
    radiusFrame: "0px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid var(--border)",
    surfaceTint:
      "linear-gradient(180deg, transparent 0%, rgba(184, 154, 114, 0.035) 50%, transparent 100%)",
    shadowCard: "none",
  },
  motion: {
    easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
    durationBase: "0.8s",
    durationFast: "0.4s",
    personality: "editorial",
  },
  decoration: {
    motif: "hairline-museum",
    buttonStyle: "underline-editorial",
    dividerStyle: "gradient-hairline",
    imageTreatment: "grayscale(0.14) contrast(1.03)",
  },
  layout: {
    coupleVariant: "editorial",
    galleryVariant: "editorial",
    eventsVariant: "editorial",
    closingVariant: "editorial",
  },
  capabilities: {
    identitySummary:
      "Komposisi lembaran museum folio, garis tipis hairline presisi, label bernomor FIG. 01, serta tipografi editorial berkaligrafi.",
    coverLayouts: [
      { value: "asymmetric", label: "Folio Museum Asimetris" },
      { value: "centered", label: "Lencana Tengah Editorial" },
      { value: "editorial", label: "Tajuk Lembaran Broadsheet" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Folio Dua Kolom Bernomor" },
      { value: "portrait", label: "Monograf Potret Museum" },
      { value: "editorial", label: "Arsitektur Split Editorial" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kolom Kartu Folio" },
      { value: "timeline", label: "Jadwal Berbaris Hairline" },
      { value: "minimal", label: "Tabel Agenda Tipis" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Kronik Bernomor Vertikal" },
      { value: "stacked", label: "Lembaran Babak Museum" },
      { value: "alternating", label: "Kolase Split Bergantian" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Pelat Pameran Bernomor (FIG.)" },
      { value: "masonry", label: "Kurasi Asimetris Museum" },
      { value: "carousel", label: "Pameran Geser Horisontal" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Siku Museum",
      flourish: "Penanda Folio & Hairline",
      monogram: "Stempel Lilin & Inisial Pasangan",
    },
  },
};
