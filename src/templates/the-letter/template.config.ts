import type { TemplateDesignSystem } from "../types";
import { LETTER_BASE_CSS, LETTER_RESPONSIVE_CSS } from "./styles";

export const theLetterDesignSystem: TemplateDesignSystem = {
  id: "the-letter",
  version: "1.0.0",
  namespace: "kn-tpl-the-letter",
  displayName: "The Letter",
  archetype: "letter",
  category: "classic",
  tagline: "Surat cinta personal bersegel lilin & kenangan intim",
  description:
    "Pengalaman korespondensi romantis ala stationery Prancis: sampul amplop tertutup dengan segel lilin interaktif, perangko & cap pos, bab surat kisah cinta, kolase polaroid bertape, kartu balas RSVP, serta penutup tanda tangan tulisan tangan.",
  typography: {
    displayFontName: "Gilda Display",
    displayFontStack: 'var(--font-gilda), Georgia, "Times New Roman", serif',
    namesFontStack: 'var(--font-gilda), Georgia, "Times New Roman", serif',
    namesLineHeight: "1.08",
    namesPaddingX: "0.02em",
    bodyFontName: "EB Garamond",
    bodyFontStack: 'var(--font-eb-garamond), Georgia, "Times New Roman", serif',
    bodyLineHeight: "1.72",
    accentFontStack: 'var(--font-ibm-mono), ui-monospace, SFMono-Regular, monospace',
    headingTracking: "0.01em",
    headingWeight: 400,
    eyebrowTracking: "0.18em",
    baseScale: "16px",
  },
  spacing: {
    sectionY: "5rem",
    sectionYTablet: "3.9rem",
    sectionYMobile: "3rem",
    contentMax: "1080px",
    proseMax: "40rem",
    gutter: "1.5rem",
  },
  appearance: {
    defaultTheme: "rose-gold",
    radiusFrame: "2px",
    radiusCard: "0px",
    radiusButton: "0px",
    borderHairline: "1px solid var(--lt-rule)",
    surfaceTint: "rgba(109, 38, 51, 0.05)",
    shadowCard: "0 20px 44px -30px rgba(45, 31, 33, 0.28)",
  },
  motion: {
    easing: "cubic-bezier(0.24, 0.9, 0.32, 1)",
    durationBase: "0.78s",
    durationFast: "0.4s",
    personality: "letter",
  },
  decoration: {
    motif: "love-letter",
    buttonStyle: "wax-envelope",
    dividerStyle: "ink-heart",
    imageTreatment: "scrapbook-polaroid-warm",
  },
  capabilities: {
    identitySummary:
      "Desain korespondensi romantis dengan sampul amplop 3D bersegel lilin bordeaux, perangko antik, bab kisah cinta seperti kumpulan surat, scrapbook polaroid bertape, kartu balas RSVP, dan tanda tangan pena La Belle Aurore.",
    coverLayouts: [
      { value: "asymmetric", label: "Amplop Tertutup & Segel Lilin" },
      { value: "centered", label: "Amplop Klasik Tengah" },
      { value: "editorial", label: "Lembar Surat Terbuka" },
    ],
    coupleLayouts: [
      { value: "editorial", label: "Penulis Surat Asimetris" },
      { value: "side-by-side", label: "Dua Potret Sejajar" },
      { value: "portrait", label: "Profil Bertumpuk Intim" },
    ],
    eventsLayouts: [
      { value: "cards", label: "Kartu Undangan Bercap Tanggal" },
      { value: "timeline", label: "Urutan Kronologi Surat" },
      { value: "minimal", label: "Jadwal Ringkas Bersih" },
    ],
    storyLayouts: [
      { value: "alternating", label: "Korespondensi Bergantian" },
      { value: "timeline", label: "Catatan Tanggal di Garis Tinta" },
      { value: "stacked", label: "Himpunan Surat Bertumpuk" },
    ],
    galleryLayouts: [
      { value: "grid", label: "Scrapbook Polaroid Bertape" },
      { value: "masonry", label: "Arsip Foto Asimetris" },
      { value: "carousel", label: "Album Foto Bergeser" },
    ],
    decorativeLabels: {
      cornerFrame: "Perangko & Cap Pos",
      flourish: "Mawar Cat Air & Tinta Pena",
      monogram: "Segel Lilin Monogram Pasangan",
    },
  },
  layout: {
    coupleVariant: "letter",
    galleryVariant: "letter",
    eventsVariant: "letter",
    closingVariant: "letter",
  },
  baseCss: LETTER_BASE_CSS,
  responsiveCss: LETTER_RESPONSIVE_CSS,
};
