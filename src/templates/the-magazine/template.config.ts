import type { TemplateDesignSystem } from "../types";

export const theMagazineConfig: Omit<
  TemplateDesignSystem,
  "baseCss" | "responsiveCss"
> = {
  id: "the-magazine",
  version: "1.0.0",
  namespace: "kn-tpl-the-magazine",
  displayName: "The Magazine",
  archetype: "magazine",
  category: "editorial",
  tagline: "Edisi editorial & tipografi besar",
  description:
    "Terinspirasi majalah mode dan publikasi seni independen: masthead Bodoni Moda berukuran besar, grid asimetris 12 kolom, caption bernomor Fig., spread dua halaman profil mempelai, bab kisah dinamis, dan halaman penutup kolofon hitam pekat.",
  typography: {
    displayFontName: "Bodoni Moda",
    displayFontStack: 'var(--font-bodoni), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-bodoni), Georgia, "Times New Roman", serif',
    namesLineHeight: "0.96",
    namesPaddingX: "0.1rem",
    bodyFontName: "Plus Jakarta Sans",
    bodyFontStack: "var(--font-jakarta), system-ui, -apple-system, sans-serif",
    bodyLineHeight: "1.65",
    accentFontStack: 'var(--font-cormorant), Georgia, serif',
    headingTracking: "-0.03em",
    headingWeight: 500,
    eyebrowTracking: "0.22em",
    baseScale: "14px",
  },
  spacing: {
    sectionY: "clamp(4rem, 7.5vw, 6.25rem)",
    sectionYTablet: "3.75rem",
    sectionYMobile: "2.75rem",
    contentMax: "80rem",
    proseMax: "42rem",
    gutter: "clamp(1rem, 3vw, 2.5rem)",
  },
  appearance: {
    defaultTheme: "ivory",
    radiusFrame: "0px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid #1A1918",
    surfaceTint: "linear-gradient(180deg, #FCFCFA 0%, #F3F1EC 100%)",
    shadowCard: "none",
  },
  motion: {
    easing: "cubic-bezier(0.16, 1, 0.24, 1)",
    durationBase: "0.58s",
    durationFast: "0.3s",
    personality: "magazine",
  },
  decoration: {
    motif: "editorial-masthead",
    buttonStyle: "editorial-index",
    dividerStyle: "masthead-rule",
    imageTreatment: "contrast(1.04) saturate(0.94)",
  },
  layout: {
    coupleVariant: "magazine",
    galleryVariant: "magazine",
    eventsVariant: "magazine",
    closingVariant: "magazine",
  },
  capabilities: {
    identitySummary:
      "Publikasi editorial modern: sampul majalah bermasthead Bodoni Moda, spread dua halaman untuk profil mempelai, jadwal acara bergaya direktori broadsheet, galeri spread asimetris seimbang dengan caption Fig., dan sampul belakang kolofon hitam.",
    coverLayouts: [
      { value: "asymmetric", label: "Sampul Majalah Asimetris (Asli)" },
      { value: "centered", label: "Sampul Penuh Mode" },
      { value: "editorial", label: "Masthead Broadsheet Atas" },
    ],
    coupleLayouts: [
      { value: "side-by-side", label: "Spread Dua Halaman (Asli)" },
      { value: "portrait", label: "Fitur Potret Berurutan" },
      { value: "editorial", label: "Kolom Profil Bersilang" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kolom Broadsheet Dua Sisi (Asli)" },
      { value: "timeline", label: "Indeks Jadwal Vertikal" },
      { value: "minimal", label: "Tabel Direktori Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Bab Editorial Bernomor (Asli)" },
      { value: "timeline", label: "Rel Kronologi Edisi" },
      { value: "stacked", label: "Esai Bertumpuk Lebar" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Spread Majalah 12 Kolom (Asli)" },
      { value: "masonry", label: "Arsip Editorial Masonry" },
      { value: "carousel", label: "Slide Pelat Nomor" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Tepi Publikasi",
      flourish: "Indeks & Nomor Halaman",
      monogram: "Kode Edisi & Inisial",
    },
  },
};
