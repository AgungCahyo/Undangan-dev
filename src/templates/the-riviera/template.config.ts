import type { TemplateDesignSystem } from "../types";
import { RIVIERA_BASE_CSS, RIVIERA_RESPONSIVE_CSS } from "./styles";

export const theRivieraDesignSystem: TemplateDesignSystem = {
  id: "the-riviera",
  version: "1.0.0",
  namespace: "kn-tpl-the-riviera",
  displayName: "The Riviera",
  archetype: "riviera",
  category: "editorial",
  tagline: "Musim panas pesisir Amalfi, cerah & penuh kisah",
  description:
    "Editorial pernikahan destinasi pesisir Mediterania: sampul kartu pos Amalfi berbingkai cap prangko, ilustrasi cabang lemon Sorrento, ubin keramik majolica, tipografi Italiana, itinerari perjalanan, serta penutup panorama tebing pesisir.",
  typography: {
    displayFontName: "Italiana",
    displayFontStack: 'var(--font-italiana), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-italiana), Georgia, "Times New Roman", serif',
    namesLineHeight: "1.02",
    namesPaddingX: "0.02em",
    bodyFontName: "Outfit",
    bodyFontStack: 'var(--font-outfit), system-ui, -apple-system, sans-serif',
    bodyLineHeight: "1.7",
    accentFontStack: 'var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace',
    headingTracking: "0.01em",
    headingWeight: 400,
    eyebrowTracking: "0.2em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "5.25rem",
    sectionYTablet: "4.1rem",
    sectionYMobile: "3.1rem",
    contentMax: "1120px",
    proseMax: "41rem",
    gutter: "1.5rem",
  },
  appearance: {
    defaultTheme: "sapphire",
    radiusFrame: "2px",
    radiusCard: "2px",
    radiusButton: "0px",
    borderHairline: "1px solid var(--rv-rule)",
    surfaceTint: "rgba(22, 78, 120, 0.04)",
    shadowCard: "0 18px 40px -28px rgba(19, 31, 61, 0.22)",
  },
  motion: {
    easing: "cubic-bezier(0.22, 0.92, 0.3, 1)",
    durationBase: "0.86s",
    durationFast: "0.44s",
    personality: "riviera",
  },
  decoration: {
    motif: "amalfi-postcard",
    buttonStyle: "riviera-stamp",
    dividerStyle: "majolica-wave",
    imageTreatment: "arch-coastal-plate",
  },
  capabilities: {
    identitySummary:
      "Desain destinasi Amalfi Coast bermaterai kartu pos, ubin majolica Vietri, cabang lemon Sorrento, lengkung arsitektur tebing laut, dan tipografi editorial Italiana.",
    coverLayouts: [
      { value: "asymmetric", label: "Poster Destinasi & Lengkung Amalfi" },
      { value: "centered", label: "Kartu Pos Simetris Cap Prangko" },
      { value: "editorial", label: "Spread Pesisir Lebar" },
    ],
    coupleLayouts: [
      { value: "editorial", label: "Potret Teras Villa Asimetris" },
      { value: "side-by-side", label: "Dua Kolom Sejajar Klasik" },
      { value: "portrait", label: "Profil Bertumpuk Editorial" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Itinerari Perjalanan Bergambar" },
      { value: "timeline", label: "Urutan Kronologi Pesisir" },
      { value: "minimal", label: "Jadwal Ringkas Bersih" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Bab Kartu Pos Perjalanan" },
      { value: "timeline", label: "Catatan Waktu Pesisir" },
      { value: "stacked", label: "Esai Bergambar Bertumpuk" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Spread Kolase Mediterania" },
      { value: "masonry", label: "Mosaik Tinggi Dinamis" },
      { value: "carousel", label: "Karosel Foto Panorama" },
    ],
    decorativeLabels: {
      cornerFrame: "Ornamen Sudut Pesisir & Cap Pos",
      flourish: "Ilustrasi Cabang Lemon & Ombak",
      monogram: "Monogram Cap Prangko Pasangan",
    },
  },
  layout: {
    coupleVariant: "riviera",
    galleryVariant: "riviera",
    eventsVariant: "riviera",
    closingVariant: "riviera",
  },
  baseCss: RIVIERA_BASE_CSS,
  responsiveCss: RIVIERA_RESPONSIVE_CSS,
};
