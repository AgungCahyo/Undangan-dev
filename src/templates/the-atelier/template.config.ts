import type { TemplateDesignSystem } from "../types";
import { ATELIER_BASE_CSS, ATELIER_RESPONSIVE_CSS } from "./styles";

export const theAtelierDesignSystem: TemplateDesignSystem = {
  id: "the-atelier",
  version: "1.0.0",
  namespace: "kn-tpl-the-atelier",
  displayName: "The Atelier",
  archetype: "atelier",
  category: "editorial",
  tagline: "Pameran seni kontemporer & tipografi avant-garde",
  description:
    "Undangan pernikahan sebagai karya pameran seni kontemporer: sampul poster galeri dengan tipografi monumental Syne, aksen pigmen International Klein ultramarine, bentuk patung brutalist, potongan foto eksperimental, serta daftar program acara bergaya katalog pameran.",
  typography: {
    displayFontName: "Syne",
    displayFontStack: 'var(--font-syne), "Helvetica Neue", system-ui, sans-serif',
    namesFontStack: 'var(--font-syne), "Helvetica Neue", system-ui, sans-serif',
    namesLineHeight: "0.98",
    namesPaddingX: "0.01em",
    bodyFontName: "Bricolage Grotesque",
    bodyFontStack: 'var(--font-bricolage), system-ui, -apple-system, sans-serif',
    bodyLineHeight: "1.65",
    accentFontStack: 'var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace',
    headingTracking: "-0.03em",
    headingWeight: 700,
    eyebrowTracking: "0.14em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "5.5rem",
    sectionYTablet: "4.25rem",
    sectionYMobile: "3.15rem",
    contentMax: "1180px",
    proseMax: "42rem",
    gutter: "1.75rem",
  },
  appearance: {
    defaultTheme: "ivory",
    radiusFrame: "0px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid var(--at-rule)",
    surfaceTint: "rgba(22, 56, 184, 0.06)",
    shadowCard: "none",
  },
  motion: {
    easing: "cubic-bezier(0.18, 0.96, 0.24, 1)",
    durationBase: "0.64s",
    durationFast: "0.32s",
    personality: "atelier",
  },
  decoration: {
    motif: "contemporary-exhibition",
    buttonStyle: "poster-block",
    dividerStyle: "exhibition-rule",
    imageTreatment: "exhibition-arch-chamfer",
  },
  capabilities: {
    identitySummary:
      "Estetika poster pameran seni kontemporer dengan dinding plester galeri, aksen ultramarine International Klein, tipografi monumental Syne & Antonio condensed, patung plester brutalist, sapuan kuas arang transparan, serta galeri kolase bermask geometris.",
    coverLayouts: [
      { value: "asymmetric", label: "Poster Pameran Ultramarine" },
      { value: "centered", label: "Plakat Galeri Monolitik" },
      { value: "editorial", label: "Katalog Pembuka Asimetris" },
    ],
    coupleLayouts: [
      { value: "editorial", label: "Hamparan Patung & Potret" },
      { value: "side-by-side", label: "Dua Panel Pameran Sejajar" },
      { value: "portrait", label: "Profil Vertikal Arsitektural" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Blok Poster Jadwal Acara" },
      { value: "timeline", label: "Indeks Ruang & Waktu" },
      { value: "minimal", label: "Daftar Katalog Ringkas" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Bab Pameran Bergantian" },
      { value: "timeline", label: "Garis Waktu Kuratorial" },
      { value: "stacked", label: "Arsip Ruang Bertumpuk" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Dinding Kolase Eksperimental" },
      { value: "masonry", label: "Susunan Arsip Asimetris" },
      { value: "carousel", label: "Layar Geser Galeri" },
    ],
    decorativeLabels: {
      cornerFrame: "Kolom Tanggal & Indeks Vertikal",
      flourish: "Sapuan Kuas Arang & Kobalt",
      monogram: "Stempel Katalog Pameran",
    },
  },
  layout: {
    coupleVariant: "atelier",
    galleryVariant: "atelier",
    eventsVariant: "atelier",
    closingVariant: "atelier",
  },
  baseCss: ATELIER_BASE_CSS,
  responsiveCss: ATELIER_RESPONSIVE_CSS,
};
