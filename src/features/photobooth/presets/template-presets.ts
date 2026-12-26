import type {
  PhotoboothFrameId,
  PhotoboothMetadata,
  PhotoboothOrnamentStyle,
  PhotoboothThemeTokens,
} from "../types";

interface TemplateSkinSeed {
  themeName: string;
  accentColor: string;
  accentSoftColor: string;
  backgroundColor: string;
  surfaceColor: string;
  surfaceElevatedColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  frameBackgroundColor: string;
  frameInkColor: string;
  frameMutedColor: string;
  frameAccentColor: string;
  headingFont: string;
  bodyFont: string;
  defaultFrame: PhotoboothFrameId;
  ornamentStyle: PhotoboothOrnamentStyle;
  isDarkTheme: boolean;
}

const DEFAULT_SKIN: TemplateSkinSeed = {
  themeName: "Editorial Gold",
  accentColor: "#B68D40",
  accentSoftColor: "rgba(182, 141, 64, 0.14)",
  backgroundColor: "#141210",
  surfaceColor: "#1E1A16",
  surfaceElevatedColor: "#28221D",
  textColor: "#FAF6EE",
  mutedTextColor: "#B8AEA0",
  borderColor: "rgba(212, 180, 120, 0.28)",
  frameBackgroundColor: "#FBF7F0",
  frameInkColor: "#241E18",
  frameMutedColor: "#75695B",
  frameAccentColor: "#A67E35",
  headingFont: "Georgia, 'Cormorant Garamond', 'Times New Roman', serif",
  bodyFont: "system-ui, -apple-system, 'Segoe UI', sans-serif",
  defaultFrame: "classic-monogram",
  ornamentStyle: "monogram",
  isDarkTheme: true,
};

const TEMPLATE_SKIN_MAP: Record<string, TemplateSkinSeed> = {
  "botanical-sage": {
    themeName: "Botanical Sage",
    accentColor: "#5E7358",
    accentSoftColor: "rgba(94, 115, 88, 0.15)",
    backgroundColor: "#161B15",
    surfaceColor: "#1F261D",
    surfaceElevatedColor: "#293326",
    textColor: "#F4F6F1",
    mutedTextColor: "#AEB8AA",
    borderColor: "rgba(143, 166, 134, 0.30)",
    frameBackgroundColor: "#F5F6F1",
    frameInkColor: "#253023",
    frameMutedColor: "#61705D",
    frameAccentColor: "#5E7358",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "botanical-floral",
    ornamentStyle: "botanical",
    isDarkTheme: true,
  },
  "editorial-gold": DEFAULT_SKIN,
  "minimal-ivory": {
    themeName: "Minimal Ivory",
    accentColor: "#4A4640",
    accentSoftColor: "rgba(74, 70, 64, 0.12)",
    backgroundColor: "#F7F5F1",
    surfaceColor: "#FFFFFF",
    surfaceElevatedColor: "#EFECE6",
    textColor: "#1E1C19",
    mutedTextColor: "#68635C",
    borderColor: "rgba(30, 28, 25, 0.14)",
    frameBackgroundColor: "#FFFFFF",
    frameInkColor: "#1D1B18",
    frameMutedColor: "#6F6A62",
    frameAccentColor: "#4A4640",
    headingFont: "Georgia, 'Playfair Display', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "clean-minimal",
    ornamentStyle: "minimal",
    isDarkTheme: false,
  },
  "rose-terracotta": {
    themeName: "Rose Terracotta",
    accentColor: "#B36A5E",
    accentSoftColor: "rgba(179, 106, 94, 0.16)",
    backgroundColor: "#1E1513",
    surfaceColor: "#2A1E1B",
    surfaceElevatedColor: "#362723",
    textColor: "#FCF4F0",
    mutedTextColor: "#C5A8A0",
    borderColor: "rgba(216, 150, 138, 0.30)",
    frameBackgroundColor: "#FCF5F2",
    frameInkColor: "#3A221E",
    frameMutedColor: "#896159",
    frameAccentColor: "#B36A5E",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "romantic-terracotta",
    ornamentStyle: "terracotta",
    isDarkTheme: true,
  },
  "coastal-navy": {
    themeName: "Coastal Navy",
    accentColor: "#8BA6C4",
    accentSoftColor: "rgba(139, 166, 196, 0.16)",
    backgroundColor: "#101824",
    surfaceColor: "#172334",
    surfaceElevatedColor: "#203047",
    textColor: "#F2F6FB",
    mutedTextColor: "#A3B4C7",
    borderColor: "rgba(139, 166, 196, 0.30)",
    frameBackgroundColor: "#F4F7FA",
    frameInkColor: "#15253B",
    frameMutedColor: "#536880",
    frameAccentColor: "#2E4A6F",
    headingFont: "Georgia, 'Playfair Display', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "classic-monogram",
    ornamentStyle: "monogram",
    isDarkTheme: true,
  },
  "classic-burgundy": {
    themeName: "Classic Burgundy",
    accentColor: "#D4AE7E",
    accentSoftColor: "rgba(212, 174, 126, 0.16)",
    backgroundColor: "#1D0E12",
    surfaceColor: "#2A151B",
    surfaceElevatedColor: "#381C24",
    textColor: "#FAF3EE",
    mutedTextColor: "#C8ABA8",
    borderColor: "rgba(212, 174, 126, 0.32)",
    frameBackgroundColor: "#FAF4EE",
    frameInkColor: "#461822",
    frameMutedColor: "#7E4B52",
    frameAccentColor: "#6B1F2D",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "heritage-ornamental",
    ornamentStyle: "heritage",
    isDarkTheme: true,
  },
  "classic-signature": {
    themeName: "Classic Signature",
    accentColor: "#9A8463",
    accentSoftColor: "rgba(154, 132, 99, 0.14)",
    backgroundColor: "#191715",
    surfaceColor: "#24211D",
    surfaceElevatedColor: "#302C27",
    textColor: "#F8F5EF",
    mutedTextColor: "#BDB4A6",
    borderColor: "rgba(196, 176, 145, 0.28)",
    frameBackgroundColor: "#FAF7F1",
    frameInkColor: "#2B2620",
    frameMutedColor: "#6E655A",
    frameAccentColor: "#8C7452",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "classic-monogram",
    ornamentStyle: "monogram",
    isDarkTheme: true,
  },
  "the-heritage": {
    themeName: "The Heritage",
    accentColor: "#C8A464",
    accentSoftColor: "rgba(200, 164, 100, 0.16)",
    backgroundColor: "#1A140F",
    surfaceColor: "#251C15",
    surfaceElevatedColor: "#32261C",
    textColor: "#FAF2E5",
    mutedTextColor: "#C4B198",
    borderColor: "rgba(200, 164, 100, 0.30)",
    frameBackgroundColor: "#F8F1E5",
    frameInkColor: "#2F2217",
    frameMutedColor: "#786047",
    frameAccentColor: "#9E7638",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "heritage-ornamental",
    ornamentStyle: "heritage",
    isDarkTheme: true,
  },
  "the-magazine": {
    themeName: "The Magazine",
    accentColor: "#C8A97E",
    accentSoftColor: "rgba(200, 169, 126, 0.16)",
    backgroundColor: "#0E0E0F",
    surfaceColor: "#18181A",
    surfaceElevatedColor: "#232326",
    textColor: "#F7F7F5",
    mutedTextColor: "#A5A5A8",
    borderColor: "rgba(247, 247, 245, 0.18)",
    frameBackgroundColor: "#121213",
    frameInkColor: "#F5F3EE",
    frameMutedColor: "#ABA69C",
    frameAccentColor: "#C8A97E",
    headingFont: "Georgia, 'Playfair Display', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "editorial-magazine",
    ornamentStyle: "editorial",
    isDarkTheme: true,
  },
  "the-garden": {
    themeName: "The Garden",
    accentColor: "#6B8263",
    accentSoftColor: "rgba(107, 130, 99, 0.15)",
    backgroundColor: "#151B14",
    surfaceColor: "#1F281E",
    surfaceElevatedColor: "#2A3628",
    textColor: "#F3F6F0",
    mutedTextColor: "#B0BCA9",
    borderColor: "rgba(147, 174, 138, 0.28)",
    frameBackgroundColor: "#F6F8F2",
    frameInkColor: "#243122",
    frameMutedColor: "#5F725B",
    frameAccentColor: "#5D7755",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "botanical-floral",
    ornamentStyle: "botanical",
    isDarkTheme: true,
  },
  "the-riviera": {
    themeName: "The Riviera",
    accentColor: "#4F789B",
    accentSoftColor: "rgba(79, 120, 155, 0.15)",
    backgroundColor: "#121B24",
    surfaceColor: "#1A2734",
    surfaceElevatedColor: "#233445",
    textColor: "#F3F7FA",
    mutedTextColor: "#A9B9C8",
    borderColor: "rgba(146, 178, 204, 0.28)",
    frameBackgroundColor: "#F5F8FB",
    frameInkColor: "#1A2D40",
    frameMutedColor: "#556E85",
    frameAccentColor: "#4F789B",
    headingFont: "Georgia, 'Playfair Display', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "clean-minimal",
    ornamentStyle: "minimal",
    isDarkTheme: true,
  },
  "the-letter": {
    themeName: "The Letter",
    accentColor: "#8E6F56",
    accentSoftColor: "rgba(142, 111, 86, 0.15)",
    backgroundColor: "#F6F0E7",
    surfaceColor: "#FFFDF9",
    surfaceElevatedColor: "#ECE3D6",
    textColor: "#27201A",
    mutedTextColor: "#706256",
    borderColor: "rgba(69, 53, 40, 0.18)",
    frameBackgroundColor: "#FDF8F0",
    frameInkColor: "#2F251C",
    frameMutedColor: "#7B6959",
    frameAccentColor: "#8E6F56",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "classic-monogram",
    ornamentStyle: "monogram",
    isDarkTheme: false,
  },
  "the-atelier": {
    themeName: "The Atelier",
    accentColor: "#A68A64",
    accentSoftColor: "rgba(166, 138, 100, 0.15)",
    backgroundColor: "#161514",
    surfaceColor: "#201E1C",
    surfaceElevatedColor: "#2B2825",
    textColor: "#F7F4EE",
    mutedTextColor: "#B6AEA2",
    borderColor: "rgba(196, 174, 142, 0.28)",
    frameBackgroundColor: "#F9F6F0",
    frameInkColor: "#22201D",
    frameMutedColor: "#6F685E",
    frameAccentColor: "#8F7450",
    headingFont: "Georgia, 'Playfair Display', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "editorial-magazine",
    ornamentStyle: "editorial",
    isDarkTheme: true,
  },
  "the-noir": {
    themeName: "The Noir",
    accentColor: "#D6C4A1",
    accentSoftColor: "rgba(214, 196, 161, 0.14)",
    backgroundColor: "#0B0B0C",
    surfaceColor: "#151517",
    surfaceElevatedColor: "#202024",
    textColor: "#F6F5F2",
    mutedTextColor: "#A3A29E",
    borderColor: "rgba(214, 196, 161, 0.26)",
    frameBackgroundColor: "#111112",
    frameInkColor: "#F5F2EA",
    frameMutedColor: "#A8A296",
    frameAccentColor: "#D6C4A1",
    headingFont: "Georgia, 'Playfair Display', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "editorial-magazine",
    ornamentStyle: "editorial",
    isDarkTheme: true,
  },
  "the-celebration": {
    themeName: "The Celebration",
    accentColor: "#C87D64",
    accentSoftColor: "rgba(200, 125, 100, 0.16)",
    backgroundColor: "#1D1412",
    surfaceColor: "#291C19",
    surfaceElevatedColor: "#362521",
    textColor: "#FCF4EE",
    mutedTextColor: "#C6ACA0",
    borderColor: "rgba(220, 152, 124, 0.30)",
    frameBackgroundColor: "#FCF5EF",
    frameInkColor: "#342019",
    frameMutedColor: "#845E50",
    frameAccentColor: "#B86B51",
    headingFont: "Georgia, 'Cormorant Garamond', serif",
    bodyFont: "system-ui, -apple-system, sans-serif",
    defaultFrame: "romantic-terracotta",
    ornamentStyle: "terracotta",
    isDarkTheme: true,
  },
};

export const REGISTERED_PHOTOBOOTH_TEMPLATE_IDS = Object.keys(
  TEMPLATE_SKIN_MAP
) as readonly string[];

export function resolvePhotoboothTheme(input: {
  templateId?: string;
  templateVersion?: string;
}): PhotoboothThemeTokens {
  const normalizedId = (input.templateId ?? "editorial-gold").trim().toLowerCase();
  const baseId = normalizedId.replace(/@.*$/, "");
  const seed = TEMPLATE_SKIN_MAP[baseId] ?? DEFAULT_SKIN;
  return {
    templateId: baseId || "editorial-gold",
    templateVersion: input.templateVersion?.trim() || "active",
    ...seed,
  };
}

export function buildPhotoboothMetadata(input: {
  coupleNames?: string;
  displayDate?: string;
  invitationSlug?: string;
  guestName?: string;
  metaTitle?: string;
}): PhotoboothMetadata {
  return {
    coupleNames: input.coupleNames?.trim() || "KalaNikah Moments",
    displayDate: input.displayDate?.trim() || "",
    invitationSlug: input.invitationSlug?.trim() || "invitation",
    guestName: input.guestName?.trim() || undefined,
    metaTitle: input.metaTitle?.trim() || undefined,
    watermarkLabel: "KalaNikah Photobooth Studio",
  };
}

/**
 * Extracts a concise monogram (e.g. "A & R") from dynamic couple names without
 * ever hardcoding names.
 */
export function extractCoupleMonogram(coupleNames: string): string {
  const cleaned = coupleNames.trim();
  if (!cleaned) return "KN";
  const parts = cleaned
    .split(/\s*(?:&|dan|and|\+)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const a = parts[0].charAt(0).toUpperCase();
    const b = parts[1].charAt(0).toUpperCase();
    if (a && b) return `${a}&${b}`;
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].charAt(0).toUpperCase()}${words[1].charAt(0).toUpperCase()}`;
  }
  return cleaned.slice(0, 2).toUpperCase();
}
