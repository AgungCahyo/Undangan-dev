import type { TemplateDesignSystem } from "../types";

export const theHeritageConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "the-heritage",
  version: "1.0.0",
  namespace: "kn-tpl-the-heritage",
  displayName: "The Heritage",
  archetype: "heritage",
  category: "classic",
  tagline: "Surat undangan ukiran klasik",
  description:
    "Komposisi stationery pernikahan klasik di atas kertas katun hangat dengan ukiran botanikal tembaga, sudut scrollwork simetris, monogram rangkaian daun salam, tipografi Cinzel & Libre Baskerville, serta kaligrafi Pinyon Script.",
  typography: {
    displayFontName: "Cinzel",
    displayFontStack: 'var(--font-cinzel), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-pinyon), "Maellen", cursive',
    namesLineHeight: "1.22",
    namesPaddingX: "0.4rem",
    bodyFontName: "Libre Baskerville",
    bodyFontStack: 'var(--font-baskerville), Georgia, "Times New Roman", serif',
    bodyLineHeight: "1.78",
    accentFontStack: 'var(--font-cormorant), Georgia, serif',
    headingTracking: "0.08em",
    headingWeight: 500,
    eyebrowTracking: "0.28em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 8vw, 6.75rem)",
    sectionYTablet: "4rem",
    sectionYMobile: "3rem",
    contentMax: "68rem",
    proseMax: "40rem",
    gutter: "clamp(1.25rem, 4vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "ivory",
    radiusFrame: "0px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid #C8B79B",
    surfaceTint: "linear-gradient(180deg, #F6F0E4 0%, #EFE6D5 100%)",
    shadowCard: "0 18px 40px -24px rgba(45, 33, 26, 0.22)",
  },
  motion: {
    easing: "cubic-bezier(0.28, 0.85, 0.34, 1)",
    durationBase: "0.96s",
    durationFast: "0.56s",
    personality: "heritage",
  },
  decoration: {
    motif: "engraved-stationery",
    buttonStyle: "stationery-plate",
    dividerStyle: "engraved-flourish",
    imageTreatment: "sepia(0.12) contrast(1.03) saturate(0.92)",
  },
  layout: {
    coupleVariant: "heritage",
    galleryVariant: "heritage",
    eventsVariant: "heritage",
    closingVariant: "heritage",
  },
  capabilities: {
    identitySummary:
      "Stationery pernikahan klasik bermotif ukiran tembaga: sampul pelat cetak murni tanpa foto penuh, sudut acanthus scrollwork, monogram rangkaian daun salam, potret cameo oval, kartu balas RSVP formal, dan album foto passe-partout.",
    coverLayouts: [
      { value: "asymmetric", label: "Pelat Cetak Ukiran (Asli)" },
      { value: "centered", label: "Monogram Kaligrafi Tengah" },
      { value: "editorial", label: "Pelat dengan Cameo Mini" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Cameo Oval Berdampingan (Asli)" },
      { value: "portrait", label: "Potret Berurutan Klasik" },
      { value: "editorial", label: "Dossier Surat Bersanding" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Ledger Acara Seremonial (Asli)" },
      { value: "timeline", label: "Urutan Folio Vertikal" },
      { value: "minimal", label: "Daftar Undangan Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Folio Korespondensi Bergantian (Asli)" },
      { value: "timeline", label: "Kronologi Lembar Surat" },
      { value: "stacked", label: "Babak Stationery Bertumpuk" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Album Mat Passe-Partout (Asli)" },
      { value: "masonry", label: "Kolase Pelat Arsip" },
      { value: "carousel", label: "Lembar Album Bergeser" },
    ],
    decorativeLabels: {
      cornerFrame: "Sudut Ukiran Acanthus",
      flourish: "Rangkaian Mawar Ukiran",
      monogram: "Karangan Daun Salam & Inisial",
    },
  },
};
