import type { TemplateDesignSystem } from "../types";

export const classicSignatureConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "classic-signature",
  version: "1.0.0",
  namespace: "kn-tpl-classic-signature",
  displayName: "Classic Signature",
  archetype: "signature",
  category: "classic",
  tagline: "Desain perdana segel lilin",
  description:
    "Tampilan signature romantis & timeless KalaNikah dengan sampul segel lilin interaktif, kaligrafi Pinyon Script pada nama mempelai, heading Cormorant Garamond, dan galeri kolase editorial.",
  typography: {
    displayFontName: "Cormorant Garamond",
    displayFontStack: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-pinyon), "Maellen", cursive',
    namesLineHeight: "1.2",
    namesPaddingX: "0.35rem",
    bodyFontName: "DM Sans",
    bodyFontStack: "var(--font-dm-sans), system-ui, sans-serif",
    bodyLineHeight: "1.68",
    accentFontStack: 'var(--font-pinyon), "Maellen", cursive',
    headingTracking: "-0.02em",
    headingWeight: 500,
    eyebrowTracking: "0.3em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4rem, 10vw, 7rem)",
    sectionYTablet: "4.25rem",
    sectionYMobile: "3.25rem",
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
      "linear-gradient(180deg, transparent 0%, rgba(184, 154, 114, 0.03) 50%, transparent 100%)",
    shadowCard: "0 12px 30px -14px rgba(0, 0, 0, 0.25)",
  },
  motion: {
    easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
    durationBase: "0.8s",
    durationFast: "0.4s",
    personality: "signature",
  },
  decoration: {
    motif: "wax-seal",
    buttonStyle: "hairline-seal",
    dividerStyle: "ornament-hairline",
    imageTreatment: "grayscale(0.15) contrast(1.03)",
  },
  layout: {
    coupleVariant: "signature",
    galleryVariant: "signature",
    eventsVariant: "signature",
    closingVariant: "signature",
  },
  capabilities: {
    identitySummary:
      "Desain signature KalaNikah: sampul foto penuh bersegel lilin interaktif, tata letak mempelai bertingkat dengan inisial bayangan, kisah cinta berornamen belah ketupat, dan galeri kolase 12 kolom.",
    coverLayouts: [
      { value: "asymmetric", label: "Segel Lilin Asimetris (Asli)" },
      { value: "centered", label: "Kaligrafi Terpusat" },
      { value: "editorial", label: "Baris Garis Hairline" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Kolom Bertingkat & Watermark (Asli)" },
      { value: "portrait", label: "Potret Tunggal Berurutan" },
      { value: "editorial", label: "Kartu Horizontal Berbingkai" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Tipografi Tanggal Besar (Asli)" },
      { value: "timeline", label: "Garis Waktu Vertikal" },
      { value: "minimal", label: "Daftar Agenda Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Bergantian Kiri-Kanan Berornamen (Asli)" },
      { value: "timeline", label: "Garis Waktu Kronologis" },
      { value: "stacked", label: "Narasi Terpusat Bertumpuk" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Kolase Editorial 12 Kolom (Asli)" },
      { value: "masonry", label: "Masonry Dinamis" },
      { value: "carousel", label: "Karosel Foto Berurut" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Siku Laci Klasik",
      flourish: "Ornamen Kaligrafi Halus",
      monogram: "Segel Lilin & Inisial Pasangan",
    },
  },
};
