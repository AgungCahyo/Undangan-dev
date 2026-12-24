import type { TemplateDesignSystem } from "../types";

export const theGardenConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "the-garden",
  version: "1.0.0",
  namespace: "kn-tpl-the-garden",
  displayName: "The Garden",
  archetype: "garden",
  category: "botanical",
  tagline: "Herbarium botani & ilustrasi cat air",
  description:
    "Terinspirasi lembaran herbarium dan buku catatan botani abad ke-19: kertas vellum hangat bertekstur serat alami, ilustrasi ranting zaitun & pakis cat air transparan, arsitektur lengkung asimetris, tipografi Fraunces yang lembut, anotasi spesimen IBM Plex Mono, galeri contact sheet, amplop benih, dan cap tinta penutup botani.",
  typography: {
    displayFontName: "Fraunces",
    displayFontStack: 'var(--font-fraunces), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-fraunces), Georgia, "Times New Roman", serif',
    namesLineHeight: "1.04",
    namesPaddingX: "0.08rem",
    bodyFontName: "Source Serif 4",
    bodyFontStack: 'var(--font-source-serif), Georgia, "Times New Roman", serif',
    bodyLineHeight: "1.68",
    accentFontStack: 'var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace',
    headingTracking: "-0.022em",
    headingWeight: 500,
    eyebrowTracking: "0.18em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4.25rem, 8vw, 6.75rem)",
    sectionYTablet: "4rem",
    sectionYMobile: "3rem",
    contentMax: "72rem",
    proseMax: "40rem",
    gutter: "clamp(1.1rem, 3.2vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "forest",
    radiusFrame: "2px",
    radiusCard: "4px",
    radiusButton: "2px",
    borderHairline: "1px solid #C8C1AD",
    surfaceTint: "linear-gradient(180deg, #F6F2E8 0%, #ECE6D8 100%)",
    shadowCard: "none",
  },
  motion: {
    easing: "cubic-bezier(0.24, 0.86, 0.32, 1)",
    durationBase: "0.98s",
    durationFast: "0.5s",
    personality: "garden",
  },
  decoration: {
    motif: "herbarium-specimen",
    buttonStyle: "specimen-tab",
    dividerStyle: "pressed-sprig",
    imageTreatment: "contrast(1.01) saturate(0.95)",
  },
  layout: {
    coupleVariant: "garden",
    galleryVariant: "garden",
    eventsVariant: "garden",
    closingVariant: "garden",
  },
  capabilities: {
    identitySummary:
      "Stationery herbarium botani berilustrasi cat air: sampul spesimen asimetris dengan cabang zaitun transparan, potret mempelai berlapis daun, jurnal perjalanan kebun, jadwal acara rapi beraksen ranting kering, galeri contact sheet beragam rasio, amplop benih tanda kasih, kartu korespondensi RSVP, dan cap tinta penutup.",
    coverLayouts: [
      { value: "asymmetric", label: "Herbarium Asimetris (Asli)" },
      { value: "centered", label: "Pelat Spesimen Tengah" },
      { value: "editorial", label: "Catatan Lapangan Lebar" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Pelat Spesimen Berdampingan (Asli)" },
      { value: "portrait", label: "Lembar Potret Berurutan" },
      { value: "editorial", label: "Profil Bersilang Herbarium" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Buku Itinerari Kebun (Asli)" },
      { value: "timeline", label: "Kronologi Ranting" },
      { value: "minimal", label: "Daftar Ringkas Arsip" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Jurnal Kebun Bergantian (Asli)" },
      { value: "timeline", label: "Rel Catatan Lapangan" },
      { value: "stacked", label: "Lembaran Cerita Bertumpuk" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Contact Sheet Campuran (Asli)" },
      { value: "masonry", label: "Arsip Foto Masonry" },
      { value: "carousel", label: "Geser Pelat Botani" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Tepi Herbarium",
      flourish: "Ilustrasi Ranting & Daun",
      monogram: "Label Indeks & Inisial",
    },
  },
};
