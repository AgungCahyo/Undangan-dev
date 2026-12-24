import type { TemplateDesignSystem } from "../types";
import { CELEBRATION_BASE_CSS, CELEBRATION_RESPONSIVE_CSS } from "./styles";

export const theCelebrationDesignSystem: TemplateDesignSystem = {
  id: "the-celebration",
  version: "1.0.0",
  namespace: "kn-tpl-the-celebration",
  displayName: "The Celebration",
  archetype: "celebration",
  category: "editorial",
  tagline: "Poster pesta kontemporer yang seru, hangat & penuh ekspresi",
  description:
    "Undangan pernikahan bergaya poster pesta & stationery pop kontemporer: kertas buttercream risograph, aksen tangerine coral & marigold, ilustrasi pesta orisinal, tiket acara berporforasi, tipografi ekspresif Unbounded & Chivo, serta board ucapan penuh warna.",
  typography: {
    displayFontName: "Unbounded",
    displayFontStack: 'var(--font-unbounded), system-ui, -apple-system, sans-serif',
    namesFontStack: 'var(--font-unbounded), system-ui, -apple-system, sans-serif',
    namesLineHeight: "1.02",
    namesPaddingX: "0.02em",
    bodyFontName: "Chivo",
    bodyFontStack: 'var(--font-chivo), system-ui, -apple-system, sans-serif',
    bodyLineHeight: "1.65",
    accentFontStack: 'var(--font-space-mono), ui-monospace, SFMono-Regular, monospace',
    headingTracking: "-0.025em",
    headingWeight: 800,
    eyebrowTracking: "0.14em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "5.25rem",
    sectionYTablet: "4.25rem",
    sectionYMobile: "3.25rem",
    contentMax: "1180px",
    proseMax: "46rem",
    gutter: "1.5rem",
  },
  appearance: {
    defaultTheme: "ivory",
    radiusFrame: "22px",
    radiusCard: "18px",
    radiusButton: "12px",
    borderHairline: "2px solid var(--cb-ink)",
    surfaceTint: "rgba(255, 201, 40, 0.16)",
    shadowCard: "5px 5px 0 var(--cb-ink)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 1.16, 0.36, 1)",
    durationBase: "0.56s",
    durationFast: "0.28s",
    personality: "celebration",
  },
  decoration: {
    motif: "party-poster",
    buttonStyle: "ticket-block",
    dividerStyle: "perforated-rule",
    imageTreatment: "pop-risograph-cutout",
  },
  capabilities: {
    identitySummary:
      "Bahasa desain poster pesta & pop stationery dalam palet buttercream risograph, tangerine coral, marigold sunshine, meadow mint, dan tinta espresso dengan tipografi Unbounded + Chivo + Space Mono, bayangan cetak offset tegas, tiket acara berporforasi, dan ilustrasi pesta orisinal.",
    coverLayouts: [
      { value: "asymmetric", label: "Poster Pesta Asimetris" },
      { value: "centered", label: "Tiket Undangan Tengah" },
      { value: "editorial", label: "Kartu Pengumuman Editorial" },
    ],
    coupleLayouts: [
      { value: "editorial", label: "Kartu Potret Offset Playful" },
      { value: "side-by-side", label: "Dua Poster Mempelai Sejajar" },
      { value: "portrait", label: "Potret Stiker Vertikal" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Tiket Festival Berporforasi" },
      { value: "timeline", label: "Lineup Urutan Acara" },
      { value: "minimal", label: "Daftar Jadwal Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Kartu Babak Warna-Warni" },
      { value: "timeline", label: "Garis Waktu Pesta" },
      { value: "stacked", label: "Catatan Ringkas Bertumpuk" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Kolase Poster Campuran" },
      { value: "masonry", label: "Contact Sheet Pesta" },
      { value: "carousel", label: "Strip Film Geser" },
    ],
    decorativeLabels: {
      cornerFrame: "Garis Sobek & Stiker Sudut",
      flourish: "Starburst & Confetti Risograph",
      monogram: "Badge Inisial Pesta",
    },
  },
  layout: {
    coupleVariant: "celebration",
    galleryVariant: "celebration",
    eventsVariant: "celebration",
    closingVariant: "celebration",
  },
  baseCss: CELEBRATION_BASE_CSS,
  responsiveCss: CELEBRATION_RESPONSIVE_CSS,
};
