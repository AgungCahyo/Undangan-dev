import type { TemplateDesignSystem } from "../types";

export const classicSignatureV2Config: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "classic-signature",
  version: "2.0.0",
  versionStatus: "active",
  catalogStatus: "active",
  namespace: "kn-tpl-classic-signature-v2",
  displayName: "Classic Signature",
  archetype: "signature",
  category: "classic",
  tagline: "Seni monogram terukir & kertas katun",
  description:
    "Edisi kedua bergaya rumah mode stationery couture: monogram guilloché terukir dengan GSAP DrawSVG, tipografi Didone berkarakter kontras tinggi, kertas katun hangat gading, tinta hitam pekat, dan lembaran acara terstruktur.",
  typography: {
    displayFontName: "Bodoni Moda",
    displayFontStack: 'var(--font-bodoni), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-bodoni), var(--font-italiana), Georgia, "Times New Roman", serif',
    namesLineHeight: "1.06",
    namesPaddingX: "0.15rem",
    bodyFontName: "Source Serif 4",
    bodyFontStack: 'var(--font-source-serif), Georgia, "Times New Roman", serif',
    bodyLineHeight: "1.75",
    accentFontStack: 'var(--font-italiana), var(--font-bodoni), Georgia, serif',
    headingTracking: "-0.025em",
    headingWeight: 400,
    eyebrowTracking: "0.26em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 8.5vw, 7rem)",
    sectionYTablet: "4.25rem",
    sectionYMobile: "3rem",
    contentMax: "72rem",
    proseMax: "42rem",
    gutter: "clamp(1.25rem, 4vw, 2.75rem)",
  },
  appearance: {
    defaultTheme: "gold",
    radiusFrame: "0px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid rgba(110, 83, 41, 0.28)",
    surfaceTint:
      "linear-gradient(180deg, rgba(247, 241, 230, 0.5) 0%, rgba(239, 230, 213, 0.45) 100%)",
    shadowCard: "0 20px 52px -34px rgba(21, 19, 17, 0.24)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    durationBase: "0.75s",
    durationFast: "0.28s",
    personality: "signature",
  },
  decoration: {
    motif: "engraved-stationery",
    buttonStyle: "stationery-plate",
    dividerStyle: "engraved-flourish",
    imageTreatment: "grayscale(0.22) contrast(1.04) sepia(0.06)",
  },
  layout: {
    coupleVariant: "signature",
    galleryVariant: "signature",
    eventsVariant: "signature",
    closingVariant: "signature",
  },
  capabilities: {
    identitySummary:
      "The Art of Monogram: sampul asimetris editorial dengan rel tinta hitam obsidian, monogram guilloché terukir presisi, pelat potret chamfered, susunan acara lipat formal, serta kartu balasan letterpress.",
    coverLayouts: [
      { value: "asymmetric", label: "Couture Editorial & Rel Tinta (Utama)" },
      { value: "centered", label: "Segel Monogram Terpusat" },
      { value: "editorial", label: "Lembar Plakat Terukir" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Dossier Monogram Berurutan (Utama)" },
      { value: "portrait", label: "Potret Medallion Vertikal" },
      { value: "editorial", label: "Pelat Horizontal Tinta & Gading" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Buku Program Terukir (Utama)" },
      { value: "timeline", label: "Urutan Kronologi Upacara" },
      { value: "minimal", label: "Indeks Agenda Formal" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Babak Tipografi Bergantian (Utama)" },
      { value: "timeline", label: "Garis Waktu Terindeks Bab" },
      { value: "stacked", label: "Narasi Surat Terpusat" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Lookbook Passe-Partout Editorial (Utama)" },
      { value: "masonry", label: "Kolase Pelat Vertikal" },
      { value: "carousel", label: "Karosel Galeri Berbingkai" },
    ],
    decorativeLabels: {
      cornerFrame: "Siku Ukir Tembaga Chamfered",
      flourish: "Garis Finial Copperplate",
      monogram: "Segel Guilloché Inisial Saling Kait",
    },
  },
};
