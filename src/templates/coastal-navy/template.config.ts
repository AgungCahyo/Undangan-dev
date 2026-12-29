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
  tagline: "Cinematic oceanic elegance",
  description:
    "Pengalaman pernikahan malam di tepi laut dengan kedalaman midnight navy, bingkai lengkung ganda emas antik, ornamen kerang & kompas engraving, serta tipografi editorial Cormorant & Cinzel.",
  typography: {
    displayFontName: "Cormorant Garamond",
    displayFontStack: 'var(--font-cormorant), var(--font-baskerville), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-cormorant), var(--font-baskerville), Georgia, "Times New Roman", serif',
    bodyFontName: "DM Sans",
    bodyFontStack: "var(--font-dm-sans), system-ui, sans-serif",
    accentFontStack: 'var(--font-cinzel), Georgia, "Times New Roman", serif',
    headingTracking: "0.02em",
    headingWeight: 400,
    namesLineHeight: "1.08",
    bodyLineHeight: "1.7",
    eyebrowTracking: "0.28em",
    baseScale: "15px",
  },
  spacing: {
    sectionY: "clamp(4.5rem, 9vw, 7rem)",
    sectionYTablet: "4.5rem",
    sectionYMobile: "3.5rem",
    contentMax: "72rem",
    proseMax: "42rem",
    gutter: "clamp(1.25rem, 4vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "navy",
    radiusFrame: "9999px",
    radiusCard: "2px",
    radiusButton: "2px",
    borderHairline: "1px solid rgba(197, 165, 114, 0.32)",
    surfaceTint:
      "radial-gradient(ellipse at 50% 0%, rgba(41, 76, 99, 0.35) 0%, transparent 65%)",
    shadowCard: "0 20px 50px -24px rgba(4, 10, 18, 0.72)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    durationBase: "0.85s",
    durationFast: "0.32s",
    personality: "poised",
  },
  decoration: {
    motif: "gala-rule",
    buttonStyle: "gala-bar",
    dividerStyle: "accent-bar",
    imageTreatment: "contrast(1.06) saturate(0.9) brightness(0.96)",
  },
  layout: {
    coupleVariant: "gala",
    galleryVariant: "gala",
    eventsVariant: "gala",
    closingVariant: "gala",
  },
  capabilities: {
    identitySummary:
      "Cinematic oceanic midnight-navy dengan bingkai double-arch emas antik, ornamen kerang, ombak engraving, kompas, rasi bintang, dan koreografi gerak tenang seperti pasang malam.",
    coverLayouts: [
      { value: "centered", label: "The Midnight Tide (Arch Tengah)" },
      { value: "editorial", label: "Oceanic Split (Potret & Narasi)" },
      { value: "asymmetric", label: "Bingkai Pesisir Asimetris" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Arsitektur Arch Berdampingan" },
      { value: "portrait", label: "Bingkai Potret Vertikal" },
      { value: "editorial", label: "Kolom Editorial Laut Malam" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Berbingkai Emas & Kerang" },
      { value: "timeline", label: "Linimasa Horison Malam" },
      { value: "minimal", label: "Jadwal Editorial Ringkas" },
    ],
    storyLayouts: [
      { value: "timeline", label: "Alur Ombak Kronologis" },
      { value: "stacked", label: "Babak Perjalanan Vertikal" },
      { value: "alternating", label: "Lajur Pasang Bergantian" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Pelat Galeri Berbingkai Emas" },
      { value: "masonry", label: "Kurasi Editorial Malam" },
      { value: "carousel", label: "Pameran Geser Oceanic" },
    ],
    decorativeLabels: {
      cornerFrame: "Bingkai Double-Arch & Corner Flourish",
      flourish: "Ombak Engraving & Aksen Mutiara",
      monogram: "Mahkota Kerang & Monogram Emas",
    },
  },
};
