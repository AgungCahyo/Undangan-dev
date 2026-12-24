import type { TemplateDesignSystem } from "../types";

export const coastalNavyConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "coastal-navy",
  version: "1.0.0",
  namespace: "kn-tpl-coastal-navy",
  displayName: "Coastal Navy",
  archetype: "gala",
  category: "classic",
  tagline: "Formal malam & elegan",
  description:
    "Sistem desain resepsi formal dengan tipografi Libre Baskerville yang berwibawa, aksen Cinzel terstruktur, kontras navy-ivory tegas, dan tata letak jadwal presisi.",
  typography: {
    displayFontName: "Libre Baskerville",
    displayFontStack: 'var(--font-baskerville), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-baskerville), Georgia, "Times New Roman", serif',
    bodyFontName: "DM Sans",
    bodyFontStack: "var(--font-dm-sans), system-ui, sans-serif",
    accentFontStack: 'var(--font-cinzel), Georgia, "Times New Roman", serif',
    headingTracking: "0.015em",
    headingWeight: 400,
    namesLineHeight: "1.18",
    bodyLineHeight: "1.68",
    eyebrowTracking: "0.28em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 9vw, 6.75rem)",
    sectionYTablet: "4.25rem",
    sectionYMobile: "3.25rem",
    contentMax: "70rem",
    proseMax: "42rem",
    gutter: "clamp(1.25rem, 4vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "navy",
    radiusFrame: "0px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid var(--border)",
    surfaceTint:
      "linear-gradient(180deg, rgba(28, 49, 78, 0.05) 0%, transparent 18%, transparent 82%, rgba(28, 49, 78, 0.05) 100%)",
    shadowCard: "none",
  },
  motion: {
    easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
    durationBase: "0.65s",
    durationFast: "0.3s",
    personality: "poised",
  },
  decoration: {
    motif: "gala-rule",
    buttonStyle: "gala-bar",
    dividerStyle: "accent-bar",
    imageTreatment: "contrast(1.06) saturate(0.88)",
  },
  layout: {
    coupleVariant: "gala",
    galleryVariant: "gala",
    eventsVariant: "gala",
    closingVariant: "gala",
  },
  capabilities: {
    identitySummary:
      "Komposisi gala formal dengan header blok navy kontras tinggi, kalender pita tanggal ikonik, dan tipografi Cinzel berwibawa.",
    coverLayouts: [
      { value: "asymmetric", label: "Kartu Gala & Pita Navy" },
      { value: "centered", label: "Sertifikat Undangan Formal" },
      { value: "editorial", label: "Tajuk Resepsi Pesisir" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Pelat Pasangan Header Navy" },
      { value: "portrait", label: "Bingkai Potret Gala" },
      { value: "editorial", label: "Kolom Resepsi Berwibawa" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Ledger Acara & Blok Tanggal Navy" },
      { value: "timeline", label: "Protokol Susunan Acara" },
      { value: "minimal", label: "Jadwal Resmi Ringkas" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Kronik Gala Bernomor" },
      { value: "stacked", label: "Kartu Babak Resmi" },
      { value: "alternating", label: "Lajur Resepsi Bergantian" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Pelat Foto Formal" },
      { value: "masonry", label: "Kurasi Gala Kontras Tinggi" },
      { value: "carousel", label: "Gulir Pameran Malam" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Siku Resepsi Gala",
      flourish: "Pita Horison & Lencana Navy",
      monogram: "Emblem Resmi Pasangan",
    },
  },
};
