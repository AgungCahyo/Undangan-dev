import type { TemplateDesignSystem } from "../types";

export const botanicalSageV2Config: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "botanical-sage",
  version: "2.0.0",
  versionStatus: "active",
  catalogStatus: "active",
  namespace: "kn-tpl-botanical-sage-v2",
  displayName: "Botanical Sage",
  archetype: "botanical",
  category: "botanical",
  tagline: "Pavilion kaca botani & batu kapur",
  description:
    "Edisi Pavilion Botanik bergaya konservatori rumah kaca modern: bingkai jendela kaca berlapis garis kuningan halus, kontras batu kapur sage muda dengan pita cemara gelap, diptych mempelai simetris, jadwal pavilion, serta galeri arsitektural.",
  typography: {
    displayFontName: "Cormorant Garamond",
    displayFontStack: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
    bodyFontName: "Plus Jakarta Sans",
    bodyFontStack: 'var(--font-jakarta), system-ui, -apple-system, sans-serif',
    accentFontStack: 'var(--font-jakarta), system-ui, -apple-system, sans-serif',
    headingTracking: "-0.015em",
    headingWeight: 500,
    namesLineHeight: "1.08",
    bodyLineHeight: "1.72",
    eyebrowTracking: "0.2em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 8.5vw, 7rem)",
    sectionYTablet: "4rem",
    sectionYMobile: "3rem",
    contentMax: "72rem",
    proseMax: "42rem",
    gutter: "clamp(1.25rem, 4vw, 2.75rem)",
  },
  appearance: {
    defaultTheme: "sage",
    radiusFrame: "4px",
    radiusCard: "4px",
    radiusButton: "4px",
    borderHairline: "1px solid rgba(36, 61, 45, 0.2)",
    surfaceTint:
      "radial-gradient(ellipse at top, rgba(72, 104, 83, 0.08), transparent 64%)",
    shadowCard: "0 20px 48px -32px rgba(22, 41, 30, 0.22)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    durationBase: "0.78s",
    durationFast: "0.28s",
    personality: "flowing",
  },
  decoration: {
    motif: "leaf-arch",
    buttonStyle: "sharp-outline",
    dividerStyle: "botanical",
    imageTreatment: "contrast(1.02) saturate(0.96)",
  },
  layout: {
    coupleVariant: "botanical",
    galleryVariant: "botanical",
    eventsVariant: "botanical",
    closingVariant: "botanical",
  },
  capabilities: {
    identitySummary:
      "Konservatori Pavilion Botanik dengan gerbang kaca cemara gelap, hamparan batu kapur sage yang tenang, komposisi mempelai arsitektural, dan jadwal pavilion berlapis.",
    coverLayouts: [
      { value: "centered", label: "Atrium Pavilion Tengah" },
      { value: "asymmetric", label: "Jendela Rumah Kaca Asimetris" },
      { value: "editorial", label: "Panorama Konservatori" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Panel Konservatori Berdampingan" },
      { value: "portrait", label: "Potret Berurutan" },
      { value: "editorial", label: "Diptych Taman Berlapis" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Jadwal Pavilion" },
      { value: "timeline", label: "Lini Masa Konservatori" },
      { value: "minimal", label: "Daftar Acara Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Catatan Taman Bergantian" },
      { value: "timeline", label: "Garis Waktu Botani" },
      { value: "stacked", label: "Lembar Kisah Terpusat" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Grid Arsitektur Konservatori" },
      { value: "masonry", label: "Pelat Botani Masonry" },
      { value: "carousel", label: "Album Geser Pavilion" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Kaca Konservatori",
      flourish: "Siluet Ranting & Berlian",
      monogram: "Lambang Inisial Pavilion",
    },
  },
};
