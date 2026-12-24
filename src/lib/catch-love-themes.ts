import type { TemplateId } from "@/src/templates/types";

export type CatchLoveSpriteStyle =
  | "heart"
  | "letter"
  | "botanical"
  | "editorial"
  | "seal"
  | "citrus"
  | "star";

export type CatchLoveCatcherStyle =
  | "basket"
  | "envelope"
  | "tray"
  | "pocket"
  | "stampbox";

export type CatchLoveFrameStyle =
  | "corner"
  | "double"
  | "stamp"
  | "sharp"
  | "envelope"
  | "herbarium"
  | "minimal";

export interface CatchLoveThemeConfig {
  id: TemplateId | "default";
  eyebrow: string;
  title: string;
  subtitle: string;
  playHint: string;
  spriteStyle: CatchLoveSpriteStyle;
  catcherStyle: CatchLoveCatcherStyle;
  frameStyle: CatchLoveFrameStyle;
  /** Semantic color tokens (guaranteed crisp contrast on light/dark canvas) */
  canvasBg: string;
  sectionBg: string;
  surfaceTint: string;
  borderColor: string;
  goodColor: string;
  badColor: string;
  timeColor: string;
  catcherColor: string;
  catcherTrim: string;
  inkColor: string;
  inkSoft: string;
  onButtonColor: string;
  buttonBg: string;
  displayFont: string;
  bodyFont: string;
  accentFont: string;
  scriptFont?: string;
  useThemeVars?: boolean;
  canvasRadius: string;
  buttonRadius: string;
}

const DEFAULT_THEME: CatchLoveThemeConfig = {
  id: "default",
  eyebrow: "Mini Game",
  title: "Catch the Love",
  subtitle: "Kumpulkan skor sebanyak mungkin!",
  playHint: "Geser jari atau pakai panah kiri/kanan",
  spriteStyle: "heart",
  catcherStyle: "basket",
  frameStyle: "corner",
  canvasBg: "var(--bg-primary)",
  sectionBg: "var(--bg-secondary)",
  surfaceTint: "var(--accent)",
  borderColor: "var(--border)",
  goodColor: "#c83349",
  badColor: "#231d1a",
  timeColor: "#c79314",
  catcherColor: "var(--accent)",
  catcherTrim: "var(--text-primary)",
  inkColor: "var(--text-primary)",
  inkSoft: "var(--text-secondary)",
  onButtonColor: "var(--bg-primary)",
  buttonBg: "var(--text-primary)",
  displayFont: "var(--font-display, Georgia, serif)",
  bodyFont: "var(--font-body, system-ui, sans-serif)",
  accentFont: "var(--font-body, system-ui, sans-serif)",
  useThemeVars: true,
  canvasRadius: "0px",
  buttonRadius: "0px",
};

export const CATCH_LOVE_THEMES: Record<TemplateId, CatchLoveThemeConfig> = {
  "botanical-sage": {
    ...DEFAULT_THEME,
    id: "botanical-sage",
    eyebrow: "Taman Permainan",
    title: "Catch the Love",
    subtitle: "Tangkap kuntum cinta, hindari ranting duri.",
    spriteStyle: "botanical",
    catcherStyle: "basket",
    frameStyle: "herbarium",
    goodColor: "#a85249",
    badColor: "#263327",
    timeColor: "#b8902c",
    canvasRadius: "12px",
    buttonRadius: "999px",
    displayFont: "var(--kn-tpl-font-display, var(--font-cormorant), Georgia, serif)",
    bodyFont: "var(--kn-tpl-font-body, var(--font-dm-sans), system-ui, sans-serif)",
  },
  "editorial-gold": {
    ...DEFAULT_THEME,
    id: "editorial-gold",
    eyebrow: "Mini Game",
    title: "Catch the Love",
    subtitle: "Kumpulkan kilau kasih sebanyak mungkin.",
    spriteStyle: "seal",
    catcherStyle: "tray",
    frameStyle: "corner",
    goodColor: "#a53848",
    badColor: "#1f1a16",
    timeColor: "#b88928",
    displayFont: "var(--kn-tpl-font-display, var(--font-playfair), Georgia, serif)",
    bodyFont: "var(--kn-tpl-font-body, var(--font-jakarta), system-ui, sans-serif)",
  },
  "minimal-ivory": {
    ...DEFAULT_THEME,
    id: "minimal-ivory",
    eyebrow: "Permainan Ringan",
    title: "Catch the Love",
    subtitle: "Tangkap hati dengan presisi dan tenang.",
    spriteStyle: "heart",
    catcherStyle: "tray",
    frameStyle: "minimal",
    goodColor: "#9c3b3b",
    badColor: "#1f1f1d",
    timeColor: "#9e7c33",
    displayFont: "var(--kn-tpl-font-display, var(--font-dm-sans), system-ui, sans-serif)",
    bodyFont: "var(--kn-tpl-font-body, var(--font-dm-sans), system-ui, sans-serif)",
  },
  "rose-terracotta": {
    ...DEFAULT_THEME,
    id: "rose-terracotta",
    eyebrow: "Momen Bermain",
    title: "Catch the Love",
    subtitle: "Tangkap kelopak hangat, hindari duri gelap.",
    spriteStyle: "heart",
    catcherStyle: "basket",
    frameStyle: "corner",
    goodColor: "#b0484f",
    badColor: "#33221f",
    timeColor: "#c2882f",
    canvasRadius: "8px",
    buttonRadius: "4px",
    displayFont: "var(--kn-tpl-font-display, var(--font-cormorant), Georgia, serif)",
    bodyFont: "var(--kn-tpl-font-body, var(--font-lora), Georgia, serif)",
  },
  "coastal-navy": {
    ...DEFAULT_THEME,
    id: "coastal-navy",
    eyebrow: "Permainan Malam",
    title: "Catch the Love",
    subtitle: "Raih bintang dan hati di bawah langit malam.",
    spriteStyle: "star",
    catcherStyle: "tray",
    frameStyle: "sharp",
    goodColor: "#b83b4d",
    badColor: "#142238",
    timeColor: "#c49635",
    displayFont: "var(--kn-tpl-font-display, var(--font-playfair), Georgia, serif)",
    bodyFont: "var(--kn-tpl-font-body, var(--font-jakarta), system-ui, sans-serif)",
  },
  "classic-burgundy": {
    ...DEFAULT_THEME,
    id: "classic-burgundy",
    eyebrow: "Persembahan Mini",
    title: "Catch the Love",
    subtitle: "Kumpulkan segel merah sebanyak mungkin.",
    spriteStyle: "seal",
    catcherStyle: "tray",
    frameStyle: "double",
    goodColor: "#8f2136",
    badColor: "#1f1215",
    timeColor: "#b88a30",
    displayFont: "var(--kn-tpl-font-display, var(--font-cinzel), Georgia, serif)",
    bodyFont: "var(--kn-tpl-font-body, var(--font-lora), Georgia, serif)",
  },
  "classic-signature": {
    ...DEFAULT_THEME,
    id: "classic-signature",
    eyebrow: "Mini Game",
    title: "Catch the Love",
    subtitle: "Kumpulkan hati merah dan hindari hati hitam.",
    spriteStyle: "seal",
    catcherStyle: "basket",
    frameStyle: "corner",
    goodColor: "#b82d42",
    badColor: "#1f1916",
    timeColor: "#c49129",
    displayFont: "var(--kn-tpl-font-display, var(--font-cormorant), Georgia, serif)",
    bodyFont: "var(--kn-tpl-font-body, var(--font-dm-sans), system-ui, sans-serif)",
    scriptFont: "var(--font-pinyon), cursive",
  },
  "the-heritage": {
    ...DEFAULT_THEME,
    id: "the-heritage",
    eyebrow: "Intermezzo Klasik",
    title: "Catch the Love",
    subtitle: "Tangkap segel mawar tembaga, hindari tinta gelap.",
    spriteStyle: "seal",
    catcherStyle: "envelope",
    frameStyle: "double",
    canvasBg: "#fbf7ef",
    sectionBg: "#f4ede0",
    surfaceTint: "#8e443d",
    borderColor: "#c8b79b",
    goodColor: "#8e443d",
    badColor: "#2d211a",
    timeColor: "#b48836",
    catcherColor: "#6e4d3a",
    catcherTrim: "#2d211a",
    inkColor: "#2d211a",
    inkSoft: "#59483b",
    buttonBg: "#2d211a",
    onButtonColor: "#faf5eb",
    useThemeVars: false,
    displayFont: "var(--font-cinzel), Georgia, serif",
    bodyFont: "var(--font-baskerville), Georgia, serif",
    accentFont: "var(--font-cormorant), Georgia, serif",
    scriptFont: "var(--font-pinyon), cursive",
  },
  "the-magazine": {
    ...DEFAULT_THEME,
    id: "the-magazine",
    eyebrow: "Issue Game · 08",
    title: "Catch the Love",
    subtitle: "Edisi interaktif — kumpulkan markah merah sebanyak mungkin.",
    spriteStyle: "editorial",
    catcherStyle: "pocket",
    frameStyle: "sharp",
    canvasBg: "#ffffff",
    sectionBg: "#f6f5f2",
    surfaceTint: "#c83228",
    borderColor: "#141414",
    goodColor: "#c83228",
    badColor: "#111111",
    timeColor: "#c28c14",
    catcherColor: "#111111",
    catcherTrim: "#c83228",
    inkColor: "#111111",
    inkSoft: "#44423f",
    buttonBg: "#111111",
    onButtonColor: "#ffffff",
    useThemeVars: false,
    displayFont: "var(--font-bodoni), Georgia, serif",
    bodyFont: "var(--font-jakarta), system-ui, sans-serif",
    accentFont: "var(--font-ibm-mono), ui-monospace, monospace",
  },
  "the-garden": {
    ...DEFAULT_THEME,
    id: "the-garden",
    eyebrow: "Catatan Taman",
    title: "Catch the Love",
    subtitle: "Kumpulkan kelopak mawar kering ke dalam kantong herbarium.",
    spriteStyle: "botanical",
    catcherStyle: "pocket",
    frameStyle: "herbarium",
    canvasBg: "#faf6ee",
    sectionBg: "#eff1e8",
    surfaceTint: "#4a6144",
    borderColor: "#b8c2ae",
    goodColor: "#a85258",
    badColor: "#263022",
    timeColor: "#b58b28",
    catcherColor: "#506848",
    catcherTrim: "#283324",
    inkColor: "#263022",
    inkSoft: "#4f5c4a",
    buttonBg: "#2e3f2a",
    onButtonColor: "#faf6ee",
    useThemeVars: false,
    displayFont: "var(--font-fraunces), Georgia, serif",
    bodyFont: "var(--font-source-serif), Georgia, serif",
    accentFont: "var(--font-ibm-mono), ui-monospace, monospace",
    canvasRadius: "10px",
  },
  "the-riviera": {
    ...DEFAULT_THEME,
    id: "the-riviera",
    eyebrow: "Gioco d'Estate",
    title: "Catch the Love",
    subtitle: "Tangkap hati terakota dan koin lemon Sorrento.",
    spriteStyle: "citrus",
    catcherStyle: "stampbox",
    frameStyle: "stamp",
    canvasBg: "#fbf7ee",
    sectionBg: "#efe6d5",
    surfaceTint: "#0e2744",
    borderColor: "#9aa8b8",
    goodColor: "#a84829",
    badColor: "#0e2744",
    timeColor: "#c79314",
    catcherColor: "#0e2744",
    catcherTrim: "#c79314",
    inkColor: "#131f3d",
    inkSoft: "#3d495f",
    buttonBg: "#0e2744",
    onButtonColor: "#fbf7ee",
    useThemeVars: false,
    displayFont: "var(--font-italiana), Georgia, serif",
    bodyFont: "var(--font-outfit), system-ui, sans-serif",
    accentFont: "var(--font-ibm-mono), ui-monospace, monospace",
  },
  "the-letter": {
    ...DEFAULT_THEME,
    id: "the-letter",
    eyebrow: "Selipan Surat · Permainan",
    title: "Catch the Love",
    subtitle: "Kumpulkan surat cinta bersegel ke dalam amplop Anda.",
    spriteStyle: "letter",
    catcherStyle: "envelope",
    frameStyle: "envelope",
    canvasBg: "#faf5f0",
    sectionBg: "#f2e7df",
    surfaceTint: "#7d2e3b",
    borderColor: "#c9b3a7",
    goodColor: "#7d2e3b",
    badColor: "#2d1f21",
    timeColor: "#a87c32",
    catcherColor: "#e6d2c3",
    catcherTrim: "#7d2e3b",
    inkColor: "#2d1f21",
    inkSoft: "#594245",
    buttonBg: "#6a2531",
    onButtonColor: "#faf5f0",
    useThemeVars: false,
    displayFont: "var(--font-gilda), Georgia, serif",
    bodyFont: "var(--font-eb-garamond), Georgia, serif",
    accentFont: "var(--font-ibm-mono), ui-monospace, monospace",
    scriptFont: "var(--font-la-belle), cursive",
  },
  "the-atelier": {
    ...DEFAULT_THEME,
    id: "the-atelier",
    eyebrow: "Instalasi · Ruang Bermain",
    title: "Catch the Love",
    subtitle: "Tangkap pigmen kobalt dan bentuk vermilion di ruang pamer.",
    playHint: "Geser atau gunakan tombol panah",
    spriteStyle: "star",
    catcherStyle: "tray",
    frameStyle: "sharp",
    canvasBg: "#f5f3ee",
    sectionBg: "#e9e6de",
    surfaceTint: "#1638b8",
    borderColor: "#141413",
    goodColor: "#1638b8",
    badColor: "#141413",
    timeColor: "#b82c1a",
    catcherColor: "#141413",
    catcherTrim: "#1638b8",
    inkColor: "#141413",
    inkSoft: "#4e4c47",
    buttonBg: "#1638b8",
    onButtonColor: "#f7f6f2",
    useThemeVars: false,
    displayFont: "var(--font-syne), system-ui, sans-serif",
    bodyFont: "var(--font-bricolage), system-ui, sans-serif",
    accentFont: "var(--font-ibm-mono), ui-monospace, monospace",
  },
  "the-noir": {
    ...DEFAULT_THEME,
    id: "the-noir",
    eyebrow: "Interlude · Reel 04",
    title: "Catch the Love",
    subtitle: "Tangkap kilau cahaya hangat di tengah adegan malam.",
    playHint: "Geser jari atau gunakan panah kiri/kanan",
    spriteStyle: "star",
    catcherStyle: "tray",
    frameStyle: "sharp",
    canvasBg: "#0d0b0e",
    sectionBg: "#151217",
    surfaceTint: "#d47e88",
    borderColor: "#3e3640",
    goodColor: "#d47e88",
    badColor: "#6e6560",
    timeColor: "#e6dcd0",
    catcherColor: "#6e1c27",
    catcherTrim: "#f2ede6",
    inkColor: "#f2ede6",
    inkSoft: "#bfb7ae",
    buttonBg: "#6e1c27",
    onButtonColor: "#f7f2ec",
    useThemeVars: false,
    displayFont: "var(--font-instrument-serif), Georgia, serif",
    bodyFont: "var(--font-manrope), system-ui, sans-serif",
    accentFont: "var(--font-ibm-mono), ui-monospace, monospace",
    canvasRadius: "0px",
    buttonRadius: "0px",
  },
};

export function resolveCatchLoveTheme(templateId?: string | null): CatchLoveThemeConfig {
  if (!templateId) return DEFAULT_THEME;
  const key = templateId.trim().toLowerCase() as TemplateId;
  return CATCH_LOVE_THEMES[key] ?? DEFAULT_THEME;
}
