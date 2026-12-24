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
  tagline: "Bersih & modern kontemporer",
  description:
    "Sistem desain arsitektural kontemporer dengan Plus Jakarta Sans yang tegas, komposisi grid modular seragam, spasi lapang, dan garis potong bersih tanpa ornamen.",
  typography: {
    displayFontName: "Plus Jakarta Sans",
    displayFontStack: "var(--font-jakarta), system-ui, sans-serif",
    namesFontStack: "var(--font-jakarta), system-ui, sans-serif",
    bodyFontName: "DM Sans",
    bodyFontStack: "var(--font-dm-sans), system-ui, sans-serif",
    accentFontStack: "var(--font-jakarta), system-ui, sans-serif",
    headingTracking: "-0.035em",
    headingWeight: 600,
    namesLineHeight: "1.08",
    bodyLineHeight: "1.65",
    eyebrowTracking: "0.18em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4rem, 8.5vw, 6.5rem)",
    sectionYTablet: "4rem",
    sectionYMobile: "3rem",
    contentMax: "74rem",
    proseMax: "40rem",
    gutter: "clamp(1.25rem, 3.5vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "ivory",
    radiusFrame: "2px",
    radiusCard: "4px",
    radiusButton: "4px",
    borderHairline: "1px solid var(--border)",
    surfaceTint: "none",
    shadowCard: "none",
  },
  motion: {
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
    durationBase: "0.45s",
    durationFast: "0.22s",
    personality: "crisp",
  },
  decoration: {
    motif: "architectural-grid",
    buttonStyle: "sharp-outline",
    dividerStyle: "crisp-rule",
    imageTreatment: "contrast(1.04) saturate(0.95)",
  },
  layout: {
    coupleVariant: "modern",
    galleryVariant: "modern",
    eventsVariant: "modern",
    closingVariant: "modern",
  },
  capabilities: {
    identitySummary:
      "Grid arsitektural Swiss tanpa ornamen berlebihan, spasi lapang, penomoran [01] presisi, dan tipografi Plus Jakarta Sans bersih.",
    coverLayouts: [
      { value: "asymmetric", label: "Grid Swiss Asimetris" },
      { value: "centered", label: "Kolom Tengah Arsitektural" },
      { value: "editorial", label: "Poster Tipografi Monolit" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Matriks Garis Dua Kolom" },
      { value: "portrait", label: "Bingkai Presisi Kontemporer" },
      { value: "editorial", label: "Split Kontras Modern" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Sel Grid Jadwal Presisi" },
      { value: "timeline", label: "Daftar Kronologis Bersih" },
      { value: "minimal", label: "Baris Tabular Ringkas" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Indeks Kronik Modern" },
      { value: "stacked", label: "Kartu Matriks Tiga Kolom" },
      { value: "alternating", label: "Grid Asimetris Bergantian" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Grid Kotak Arsitektural" },
      { value: "masonry", label: "Komposisi Modular Bersih" },
      { value: "carousel", label: "Lintasan Geser Minimalis" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Grid Arsitektural",
      flourish: "Indeks Bernomor [01]",
      monogram: "Penanda Inisial Bracket [N/D]",
    },
  },
};
