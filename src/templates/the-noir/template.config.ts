import type { TemplateDesignSystem } from "../types";
import { NOIR_BASE_CSS, NOIR_RESPONSIVE_CSS } from "./styles";

export const theNoirDesignSystem: TemplateDesignSystem = {
  id: "the-noir",
  version: "1.0.0",
  namespace: "kn-tpl-the-noir",
  displayName: "The Noir",
  archetype: "noir",
  category: "editorial",
  tagline: "Sinematik gelap romantis dengan bingkai film 35mm",
  description:
    "Undangan pernikahan bergaya film romantis gelap: latar obsidian dan arang beludru, aksen oxblood burgundy dan perak hangat, pendar cahaya 35mm, tipografi panggung Instrument Serif & Oswald, babak kisah bergaya skrip adegan, serta galeri potongan still film.",
  typography: {
    displayFontName: "Instrument Serif",
    displayFontStack: 'var(--font-instrument-serif), "Cormorant Garamond", Georgia, serif',
    namesFontStack: 'var(--font-instrument-serif), "Cormorant Garamond", Georgia, serif',
    namesLineHeight: "0.98",
    namesPaddingX: "0.02em",
    bodyFontName: "Manrope",
    bodyFontStack: 'var(--font-manrope), system-ui, -apple-system, sans-serif',
    bodyLineHeight: "1.7",
    accentFontStack: 'var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace',
    headingTracking: "-0.015em",
    headingWeight: 400,
    eyebrowTracking: "0.16em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "5.75rem",
    sectionYTablet: "4.5rem",
    sectionYMobile: "3.5rem",
    contentMax: "1180px",
    proseMax: "46rem",
    gutter: "1.75rem",
  },
  appearance: {
    defaultTheme: "charcoal",
    radiusFrame: "0px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid var(--nr-rule)",
    surfaceTint: "rgba(110, 28, 39, 0.14)",
    shadowCard: "none",
  },
  motion: {
    easing: "cubic-bezier(0.22, 0.88, 0.28, 1)",
    durationBase: "0.94s",
    durationFast: "0.46s",
    personality: "noir",
  },
  decoration: {
    motif: "cinema-frame",
    buttonStyle: "credits-block",
    dividerStyle: "film-rule",
    imageTreatment: "35mm-chiaroscuro-grain",
  },
  capabilities: {
    identitySummary:
      "Atmosfer sinematik gelap dalam palet obsidian, velvet charcoal, oxblood burgundy, dan ivory hangat dengan pendar cahaya analog 35mm, grain halus, viewfinder tipis, billing kondensed Oswald, serta struktur babak film ACT I–III.",
    coverLayouts: [
      { value: "asymmetric", label: "Poster Film Full-Bleed" },
      { value: "centered", label: "Title Card Bioskop Tengah" },
      { value: "editorial", label: "Layar Lebar Samping Kiri" },
    ],
    coupleLayouts: [
      { value: "editorial", label: "Plat Pemeran Asimetris" },
      { value: "side-by-side", label: "Dua Frame Sinema Sejajar" },
      { value: "portrait", label: "Potret Vertikal Dramatis" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Pemutaran & Jadwal" },
      { value: "timeline", label: "Urutan Adegan Acara" },
      { value: "minimal", label: "Daftar Program Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Babak ACT I–III Berjeda" },
      { value: "timeline", label: "Garis Waktu Timecode" },
      { value: "stacked", label: "Catatan Sutradara Vertikal" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Dinding Film Still Campuran" },
      { value: "masonry", label: "Arsip Contact Sheet" },
      { value: "carousel", label: "Proyektor Geser Layar Lebar" },
    ],
    decorativeLabels: {
      cornerFrame: "Penanda Viewfinder Halus",
      flourish: "Pendar Cahaya 35mm Oxblood",
      monogram: "Billing Pembuka Film",
    },
  },
  layout: {
    coupleVariant: "noir",
    galleryVariant: "noir",
    eventsVariant: "noir",
    closingVariant: "noir",
  },
  baseCss: NOIR_BASE_CSS,
  responsiveCss: NOIR_RESPONSIVE_CSS,
};
