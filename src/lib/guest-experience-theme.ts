import type { CSSProperties } from "react";
import {
  TEMPLATE_DESIGN_SYSTEMS,
  isRegisteredTemplateId,
} from "@/src/templates/registry";
import type { TemplateId } from "@/src/templates/types";

export type GuestPolarity = "light" | "dark";

export type GuestCompositionKind =
  | "atelier-hairline"
  | "herbarium-arch"
  | "minimal-index"
  | "sunlit-arch"
  | "maritime-double"
  | "velvet-crest"
  | "estate-linen"
  | "heritage-ceremonial"
  | "magazine-masthead"
  | "conservatory-arch"
  | "riviera-postcard"
  | "letter-stationery"
  | "proof-crop"
  | "cinema-35mm"
  | "poster-ticket";

export type GuestLyricsVariant =
  | "hairline-tag"
  | "arch-note"
  | "sharp-caption"
  | "soft-ribbon"
  | "maritime-band"
  | "velvet-rule"
  | "stationery-strip"
  | "double-rule-band"
  | "masthead-ticker"
  | "postcard-stamp"
  | "wax-strip"
  | "crop-label"
  | "cinema-subtitle"
  | "poster-sticker";

export type GuestWelcomeVariant =
  | "editorial-framed"
  | "botanical-arch"
  | "minimal-grid"
  | "terracotta-warm"
  | "maritime-card"
  | "royal-velvet"
  | "estate-letter"
  | "heritage-folio"
  | "magazine-lead"
  | "postcard-greeting"
  | "wax-letter"
  | "atelier-plaque"
  | "cinema-credits"
  | "poster-ticket";

export type GuestOrnamentKind =
  | "diamond-rule"
  | "botanical-sprig"
  | "minimal-bar"
  | "wave-dot"
  | "double-corner"
  | "wax-dot"
  | "masthead-bar"
  | "postcard-dash"
  | "crop-marks"
  | "cinema-sprockets"
  | "poster-burst";

export interface GuestExperienceTheme {
  templateId: TemplateId;
  templateVersion: string;
  displayName: string;
  polarity: GuestPolarity;
  compositionKind: GuestCompositionKind;
  lyricsVariant: GuestLyricsVariant;
  welcomeVariant: GuestWelcomeVariant;
  ornamentKind: GuestOrnamentKind;
  eyebrowLabel: string;
  dialogRadius: string;
  controlRadius: string;
  badgeRadius: string;
  borderWidth: string;
  hardShadow: boolean;
  /** Core surface colors safe inside portals that escape [data-inv-scope] */
  bg: string;
  surface: string;
  ink: string;
  inkSoft: string;
  inkMuted: string;
  accent: string;
  accentInk: string;
  border: string;
  /** High-contrast overlay & lightbox tokens */
  overlayBg: string;
  overlayInk: string;
  overlayInkMuted: string;
  overlayControlBg: string;
  overlayControlBorder: string;
  overlayControlHoverBg: string;
  /** Accessible semantic feedback tokens */
  errorColor: string;
  errorBg: string;
  /** Subtle tint suitable for dark OR light row highlights */
  subtleRowTint: string;
  /** Typography stacks scoped to the active template */
  fontDisplay: string;
  fontNames: string;
  fontBody: string;
  /** Ready-to-spread CSS vars for portal roots */
  portalCssVars: CSSProperties;
}

interface GuestThemePreset {
  compositionKind: GuestCompositionKind;
  lyricsVariant: GuestLyricsVariant;
  welcomeVariant: GuestWelcomeVariant;
  ornamentKind: GuestOrnamentKind;
  eyebrowLabel: string;
  polarity: GuestPolarity;
  dialogRadius: string;
  controlRadius: string;
  badgeRadius: string;
  borderWidth: string;
  hardShadow: boolean;
  bg: string;
  surface: string;
  ink: string;
  inkSoft: string;
  inkMuted: string;
  accent: string;
  accentInk: string;
  border: string;
  overlayBg: string;
  overlayInk: string;
  overlayInkMuted: string;
  overlayControlBg: string;
  overlayControlBorder: string;
  overlayControlHoverBg: string;
  errorColor: string;
  errorBg: string;
  subtleRowTint: string;
}

const PRESETS: Record<TemplateId, GuestThemePreset> = {
  "editorial-gold": {
    compositionKind: "atelier-hairline",
    lyricsVariant: "hairline-tag",
    welcomeVariant: "editorial-framed",
    ornamentKind: "diamond-rule",
    eyebrowLabel: "EDISI KURATORIAL",
    polarity: "light",
    dialogRadius: "0px",
    controlRadius: "0px",
    badgeRadius: "0px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#faf8f3",
    surface: "#ffffff",
    ink: "#1f1b17",
    inkSoft: "#574d42",
    inkMuted: "#7d7163",
    accent: "#9e7738",
    accentInk: "#ffffff",
    border: "rgba(158, 119, 56, 0.34)",
    overlayBg: "rgba(248, 244, 236, 0.96)",
    overlayInk: "#1f1b17",
    overlayInkMuted: "#6c5f50",
    overlayControlBg: "rgba(255, 255, 255, 0.9)",
    overlayControlBorder: "rgba(158, 119, 56, 0.42)",
    overlayControlHoverBg: "#ffffff",
    errorColor: "#9c2d23",
    errorBg: "rgba(156, 45, 35, 0.08)",
    subtleRowTint: "rgba(158, 119, 56, 0.11)",
  },
  "botanical-sage": {
    compositionKind: "herbarium-arch",
    lyricsVariant: "arch-note",
    welcomeVariant: "botanical-arch",
    ornamentKind: "botanical-sprig",
    eyebrowLabel: "ARSIP BOTANI",
    polarity: "light",
    dialogRadius: "18px",
    controlRadius: "10px",
    badgeRadius: "9999px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#f4f6f1",
    surface: "#fcfdfb",
    ink: "#223022",
    inkSoft: "#4e604b",
    inkMuted: "#6f806b",
    accent: "#4d6b47",
    accentInk: "#ffffff",
    border: "rgba(77, 107, 71, 0.28)",
    overlayBg: "rgba(238, 242, 233, 0.96)",
    overlayInk: "#223022",
    overlayInkMuted: "#4e604b",
    overlayControlBg: "rgba(252, 253, 251, 0.92)",
    overlayControlBorder: "rgba(77, 107, 71, 0.36)",
    overlayControlHoverBg: "#ffffff",
    errorColor: "#8f3228",
    errorBg: "rgba(143, 50, 40, 0.09)",
    subtleRowTint: "rgba(77, 107, 71, 0.11)",
  },
  "minimal-ivory": {
    compositionKind: "minimal-index",
    lyricsVariant: "sharp-caption",
    welcomeVariant: "minimal-grid",
    ornamentKind: "minimal-bar",
    eyebrowLabel: "INDEKS GALERI",
    polarity: "light",
    dialogRadius: "2px",
    controlRadius: "2px",
    badgeRadius: "2px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#f7f5f1",
    surface: "#ffffff",
    ink: "#191816",
    inkSoft: "#4f4b45",
    inkMuted: "#746f67",
    accent: "#2d2a26",
    accentInk: "#f7f5f1",
    border: "rgba(25, 24, 22, 0.18)",
    overlayBg: "rgba(247, 245, 241, 0.97)",
    overlayInk: "#191816",
    overlayInkMuted: "#5e5a53",
    overlayControlBg: "#ffffff",
    overlayControlBorder: "rgba(25, 24, 22, 0.24)",
    overlayControlHoverBg: "#efece5",
    errorColor: "#9c2620",
    errorBg: "rgba(156, 38, 32, 0.07)",
    subtleRowTint: "rgba(25, 24, 22, 0.06)",
  },
  "rose-terracotta": {
    compositionKind: "sunlit-arch",
    lyricsVariant: "soft-ribbon",
    welcomeVariant: "terracotta-warm",
    ornamentKind: "diamond-rule",
    eyebrowLabel: "KISAH HANGAT",
    polarity: "light",
    dialogRadius: "20px",
    controlRadius: "12px",
    badgeRadius: "9999px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#fbf3ee",
    surface: "#fffaf7",
    ink: "#3b231d",
    inkSoft: "#6b473e",
    inkMuted: "#8d685e",
    accent: "#b25f4d",
    accentInk: "#ffffff",
    border: "rgba(178, 95, 77, 0.28)",
    overlayBg: "rgba(251, 242, 236, 0.96)",
    overlayInk: "#3b231d",
    overlayInkMuted: "#6b473e",
    overlayControlBg: "rgba(255, 250, 247, 0.94)",
    overlayControlBorder: "rgba(178, 95, 77, 0.36)",
    overlayControlHoverBg: "#ffffff",
    errorColor: "#8f241c",
    errorBg: "rgba(143, 36, 28, 0.09)",
    subtleRowTint: "rgba(178, 95, 77, 0.11)",
  },
  "coastal-navy": {
    compositionKind: "maritime-double",
    lyricsVariant: "maritime-band",
    welcomeVariant: "maritime-card",
    ornamentKind: "wave-dot",
    eyebrowLabel: "MALAM PESISIR",
    polarity: "dark",
    dialogRadius: "4px",
    controlRadius: "2px",
    badgeRadius: "2px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#0e1726",
    surface: "#152236",
    ink: "#f3f6fb",
    inkSoft: "#c6d3e5",
    inkMuted: "#8ea2be",
    accent: "#d1b37c",
    accentInk: "#0e1726",
    border: "rgba(209, 179, 124, 0.34)",
    overlayBg: "rgba(10, 17, 28, 0.96)",
    overlayInk: "#f3f6fb",
    overlayInkMuted: "#a9bdd7",
    overlayControlBg: "rgba(21, 34, 54, 0.88)",
    overlayControlBorder: "rgba(209, 179, 124, 0.42)",
    overlayControlHoverBg: "rgba(29, 46, 72, 0.96)",
    errorColor: "#f09992",
    errorBg: "rgba(240, 153, 146, 0.14)",
    subtleRowTint: "rgba(209, 179, 124, 0.14)",
  },
  "classic-burgundy": {
    compositionKind: "velvet-crest",
    lyricsVariant: "velvet-rule",
    welcomeVariant: "royal-velvet",
    ornamentKind: "double-corner",
    eyebrowLabel: "BALAI KEHORMATAN",
    polarity: "dark",
    dialogRadius: "4px",
    controlRadius: "2px",
    badgeRadius: "2px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#260f16",
    surface: "#341620",
    ink: "#faf2ec",
    inkSoft: "#dec6bc",
    inkMuted: "#b99a92",
    accent: "#d4af73",
    accentInk: "#260f16",
    border: "rgba(212, 175, 115, 0.38)",
    overlayBg: "rgba(24, 9, 14, 0.96)",
    overlayInk: "#faf2ec",
    overlayInkMuted: "#d4bab0",
    overlayControlBg: "rgba(52, 22, 32, 0.88)",
    overlayControlBorder: "rgba(212, 175, 115, 0.46)",
    overlayControlHoverBg: "rgba(68, 29, 42, 0.96)",
    errorColor: "#f4a59d",
    errorBg: "rgba(244, 165, 157, 0.14)",
    subtleRowTint: "rgba(212, 175, 115, 0.15)",
  },
  "classic-signature": {
    compositionKind: "estate-linen",
    lyricsVariant: "stationery-strip",
    welcomeVariant: "estate-letter",
    ornamentKind: "wax-dot",
    eyebrowLabel: "EDISI SIGNATURE",
    polarity: "light",
    dialogRadius: "2px",
    controlRadius: "2px",
    badgeRadius: "2px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#f7f1e6",
    surface: "#fdfaf3",
    ink: "#26201a",
    inkSoft: "#5b4f43",
    inkMuted: "#7f7263",
    accent: "#8f6f44",
    accentInk: "#fdfaf3",
    border: "rgba(143, 111, 68, 0.32)",
    overlayBg: "rgba(246, 240, 229, 0.96)",
    overlayInk: "#26201a",
    overlayInkMuted: "#5b4f43",
    overlayControlBg: "rgba(253, 250, 243, 0.92)",
    overlayControlBorder: "rgba(143, 111, 68, 0.4)",
    overlayControlHoverBg: "#ffffff",
    errorColor: "#9c2d23",
    errorBg: "rgba(156, 45, 35, 0.08)",
    subtleRowTint: "rgba(143, 111, 68, 0.11)",
  },
  "the-heritage": {
    compositionKind: "heritage-ceremonial",
    lyricsVariant: "double-rule-band",
    welcomeVariant: "heritage-folio",
    ornamentKind: "double-corner",
    eyebrowLabel: "WARISAN & DOA RESTU",
    polarity: "light",
    dialogRadius: "4px",
    controlRadius: "2px",
    badgeRadius: "2px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#efe6d5",
    surface: "#faf5eb",
    ink: "#2b1f18",
    inkSoft: "#594538",
    inkMuted: "#7d6859",
    accent: "#8a6a3e",
    accentInk: "#faf5eb",
    border: "rgba(138, 106, 62, 0.38)",
    overlayBg: "rgba(238, 228, 209, 0.97)",
    overlayInk: "#2b1f18",
    overlayInkMuted: "#594538",
    overlayControlBg: "rgba(250, 245, 235, 0.92)",
    overlayControlBorder: "rgba(138, 106, 62, 0.46)",
    overlayControlHoverBg: "#fffdf8",
    errorColor: "#8c261d",
    errorBg: "rgba(140, 38, 29, 0.09)",
    subtleRowTint: "rgba(138, 106, 62, 0.13)",
  },
  "the-magazine": {
    compositionKind: "magazine-masthead",
    lyricsVariant: "masthead-ticker",
    welcomeVariant: "magazine-lead",
    ornamentKind: "masthead-bar",
    eyebrowLabel: "EDISI KHUSUS · 01",
    polarity: "light",
    dialogRadius: "0px",
    controlRadius: "0px",
    badgeRadius: "0px",
    borderWidth: "1.5px",
    hardShadow: false,
    bg: "#fcfcfa",
    surface: "#ffffff",
    ink: "#111110",
    inkSoft: "#3e3c37",
    inkMuted: "#66625b",
    accent: "#8f241e",
    accentInk: "#ffffff",
    border: "#111110",
    overlayBg: "rgba(252, 252, 250, 0.98)",
    overlayInk: "#111110",
    overlayInkMuted: "#4b4842",
    overlayControlBg: "#ffffff",
    overlayControlBorder: "#111110",
    overlayControlHoverBg: "#f2f0ea",
    errorColor: "#8f241e",
    errorBg: "rgba(143, 36, 30, 0.08)",
    subtleRowTint: "rgba(143, 36, 30, 0.09)",
  },
  "the-garden": {
    compositionKind: "conservatory-arch",
    lyricsVariant: "arch-note",
    welcomeVariant: "botanical-arch",
    ornamentKind: "botanical-sprig",
    eyebrowLabel: "TAMAN KONSERVATORI",
    polarity: "light",
    dialogRadius: "16px",
    controlRadius: "10px",
    badgeRadius: "9999px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#f5f6f0",
    surface: "#fcfdf9",
    ink: "#233022",
    inkSoft: "#4f604b",
    inkMuted: "#70816a",
    accent: "#55714c",
    accentInk: "#ffffff",
    border: "rgba(85, 113, 76, 0.3)",
    overlayBg: "rgba(241, 244, 236, 0.96)",
    overlayInk: "#233022",
    overlayInkMuted: "#4f604b",
    overlayControlBg: "rgba(252, 253, 249, 0.94)",
    overlayControlBorder: "rgba(85, 113, 76, 0.38)",
    overlayControlHoverBg: "#ffffff",
    errorColor: "#8f3228",
    errorBg: "rgba(143, 50, 40, 0.08)",
    subtleRowTint: "rgba(85, 113, 76, 0.11)",
  },
  "the-riviera": {
    compositionKind: "riviera-postcard",
    lyricsVariant: "postcard-stamp",
    welcomeVariant: "postcard-greeting",
    ornamentKind: "postcard-dash",
    eyebrowLabel: "KARTU POS PESISIR",
    polarity: "light",
    dialogRadius: "6px",
    controlRadius: "4px",
    badgeRadius: "4px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#fbf8f1",
    surface: "#ffffff",
    ink: "#163044",
    inkSoft: "#3d586c",
    inkMuted: "#617c91",
    accent: "#1f5a84",
    accentInk: "#ffffff",
    border: "rgba(31, 90, 132, 0.34)",
    overlayBg: "rgba(248, 245, 236, 0.96)",
    overlayInk: "#163044",
    overlayInkMuted: "#3d586c",
    overlayControlBg: "#fffef9",
    overlayControlBorder: "rgba(31, 90, 132, 0.42)",
    overlayControlHoverBg: "#f0f5f9",
    errorColor: "#a12f24",
    errorBg: "rgba(161, 47, 36, 0.08)",
    subtleRowTint: "rgba(31, 90, 132, 0.09)",
  },
  "the-letter": {
    compositionKind: "letter-stationery",
    lyricsVariant: "wax-strip",
    welcomeVariant: "wax-letter",
    ornamentKind: "wax-dot",
    eyebrowLabel: "SURAT KENANGAN",
    polarity: "light",
    dialogRadius: "6px",
    controlRadius: "4px",
    badgeRadius: "9999px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#f7f1e7",
    surface: "#fffdf9",
    ink: "#2d231b",
    inkSoft: "#5e4e42",
    inkMuted: "#847264",
    accent: "#8c5c42",
    accentInk: "#fffdf9",
    border: "rgba(140, 92, 66, 0.32)",
    overlayBg: "rgba(246, 239, 228, 0.96)",
    overlayInk: "#2d231b",
    overlayInkMuted: "#5e4e42",
    overlayControlBg: "#fffdf9",
    overlayControlBorder: "rgba(140, 92, 66, 0.38)",
    overlayControlHoverBg: "#f5ede2",
    errorColor: "#8e2d24",
    errorBg: "rgba(142, 45, 36, 0.09)",
    subtleRowTint: "rgba(140, 92, 66, 0.11)",
  },
  "the-atelier": {
    compositionKind: "proof-crop",
    lyricsVariant: "crop-label",
    welcomeVariant: "atelier-plaque",
    ornamentKind: "crop-marks",
    eyebrowLabel: "ATELIER · NO. 01",
    polarity: "light",
    dialogRadius: "0px",
    controlRadius: "0px",
    badgeRadius: "0px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#f3f0e8",
    surface: "#fbf9f4",
    ink: "#1c1a17",
    inkSoft: "#514c45",
    inkMuted: "#767067",
    accent: "#8a6d48",
    accentInk: "#fbf9f4",
    border: "rgba(28, 26, 23, 0.24)",
    overlayBg: "rgba(243, 240, 232, 0.97)",
    overlayInk: "#1c1a17",
    overlayInkMuted: "#514c45",
    overlayControlBg: "#fbf9f4",
    overlayControlBorder: "rgba(28, 26, 23, 0.3)",
    overlayControlHoverBg: "#ffffff",
    errorColor: "#9c2d23",
    errorBg: "rgba(156, 45, 35, 0.08)",
    subtleRowTint: "rgba(138, 109, 72, 0.11)",
  },
  "the-noir": {
    compositionKind: "cinema-35mm",
    lyricsVariant: "cinema-subtitle",
    welcomeVariant: "cinema-credits",
    ornamentKind: "cinema-sprockets",
    eyebrowLabel: "NOIR CINÉMA · 35MM",
    polarity: "dark",
    dialogRadius: "0px",
    controlRadius: "0px",
    badgeRadius: "0px",
    borderWidth: "1px",
    hardShadow: false,
    bg: "#09070a",
    surface: "#141116",
    ink: "#f6f2ea",
    inkSoft: "#c9c0b2",
    inkMuted: "#8f8578",
    accent: "#d9b980",
    accentInk: "#09070a",
    border: "rgba(217, 185, 128, 0.34)",
    overlayBg: "rgba(6, 5, 8, 0.97)",
    overlayInk: "#f6f2ea",
    overlayInkMuted: "#b9b0a2",
    overlayControlBg: "rgba(20, 17, 22, 0.9)",
    overlayControlBorder: "rgba(217, 185, 128, 0.42)",
    overlayControlHoverBg: "rgba(32, 27, 36, 0.98)",
    errorColor: "#f39d94",
    errorBg: "rgba(243, 157, 148, 0.14)",
    subtleRowTint: "rgba(217, 185, 128, 0.13)",
  },
  "the-celebration": {
    compositionKind: "poster-ticket",
    lyricsVariant: "poster-sticker",
    welcomeVariant: "poster-ticket",
    ornamentKind: "poster-burst",
    eyebrowLabel: "PESTA & PERAYAAN",
    polarity: "light",
    dialogRadius: "20px",
    controlRadius: "12px",
    badgeRadius: "9999px",
    borderWidth: "2px",
    hardShadow: true,
    bg: "#fff6e0",
    surface: "#fffdf7",
    ink: "#1c1815",
    inkSoft: "#4a4036",
    inkMuted: "#6c5f52",
    accent: "#e03e1a",
    accentInk: "#fffdf7",
    border: "#1c1815",
    overlayBg: "rgba(255, 246, 224, 0.97)",
    overlayInk: "#1c1815",
    overlayInkMuted: "#4a4036",
    overlayControlBg: "#fffdf7",
    overlayControlBorder: "#1c1815",
    overlayControlHoverBg: "#ffe8b6",
    errorColor: "#b8230c",
    errorBg: "rgba(224, 62, 26, 0.12)",
    subtleRowTint: "rgba(224, 62, 26, 0.12)",
  },
};

export function resolveGuestExperienceTheme(input?: {
  templateId?: string | null;
  templateVersion?: string | null;
}): GuestExperienceTheme {
  const rawId = input?.templateId?.trim().toLowerCase() ?? "";
  const templateId: TemplateId = isRegisteredTemplateId(rawId)
    ? rawId
    : "editorial-gold";

  const designSystem = TEMPLATE_DESIGN_SYSTEMS[templateId];
  const preset = PRESETS[templateId] ?? PRESETS["editorial-gold"];

  const fontDisplay = designSystem.typography.displayFontStack;
  const fontNames = designSystem.typography.namesFontStack ?? fontDisplay;
  const fontBody = designSystem.typography.bodyFontStack;

  const portalCssVars = {
    "--ge-bg": preset.bg,
    "--ge-surface": preset.surface,
    "--ge-ink": preset.ink,
    "--ge-ink-soft": preset.inkSoft,
    "--ge-ink-muted": preset.inkMuted,
    "--ge-accent": preset.accent,
    "--ge-accent-ink": preset.accentInk,
    "--ge-border": preset.border,
    "--ge-overlay-bg": preset.overlayBg,
    "--ge-overlay-ink": preset.overlayInk,
    "--ge-overlay-ink-muted": preset.overlayInkMuted,
    "--ge-control-bg": preset.overlayControlBg,
    "--ge-control-border": preset.overlayControlBorder,
    "--ge-control-hover": preset.overlayControlHoverBg,
    "--ge-error": preset.errorColor,
    "--ge-error-bg": preset.errorBg,
    "--ge-row-tint": preset.subtleRowTint,
    "--ge-dialog-radius": preset.dialogRadius,
    "--ge-control-radius": preset.controlRadius,
    "--ge-badge-radius": preset.badgeRadius,
    "--ge-font-display": fontDisplay,
    "--ge-font-names": fontNames,
    "--ge-font-body": fontBody,
    fontFamily: fontBody,
  } as CSSProperties;

  return {
    templateId,
    templateVersion: input?.templateVersion?.trim() || designSystem.version,
    displayName: designSystem.displayName,
    ...preset,
    fontDisplay,
    fontNames,
    fontBody,
    portalCssVars,
  };
}
