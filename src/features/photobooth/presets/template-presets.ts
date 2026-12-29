import type {
  PhotoboothCompositionId,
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
  compositionId: PhotoboothCompositionId;
  mastheadLabel: string;
  compositionSummary: string;
}

const DEFAULT_SKIN: TemplateSkinSeed = {
  themeName: "Editorial Gold",
  accentColor: "#9E7738",
  accentSoftColor: "rgba(158, 119, 56, 0.14)",
  backgroundColor: "#FAF8F3",
  surfaceColor: "#FFFFFF",
  surfaceElevatedColor: "#F2EDE3",
  textColor: "#1F1B17",
  mutedTextColor: "#6B5F51",
  borderColor: "rgba(158, 119, 56, 0.34)",
  frameBackgroundColor: "#FBF7F0",
  frameInkColor: "#241E18",
  frameMutedColor: "#75695B",
  frameAccentColor: "#9E7738",
  headingFont: "var(--font-bodoni), var(--font-cormorant), Georgia, serif",
  bodyFont: "var(--font-dm-sans), system-ui, -apple-system, sans-serif",
  defaultFrame: "classic-monogram",
  ornamentStyle: "monogram",
  isDarkTheme: false,
  compositionId: "gold-atelier-frame",
  mastheadLabel: "FINE WEDDING EDITION",
  compositionSummary: "Bingkai ganda emas bersudut siku dengan medali monogram oktagonal.",
};

const TEMPLATE_SKIN_MAP: Record<string, TemplateSkinSeed> = {
  "botanical-sage": {
    themeName: "Botanical Sage",
    accentColor: "#4D6B47",
    accentSoftColor: "rgba(77, 107, 71, 0.13)",
    backgroundColor: "#F4F6F1",
    surfaceColor: "#FCFDFB",
    surfaceElevatedColor: "#E9EFE5",
    textColor: "#223022",
    mutedTextColor: "#576853",
    borderColor: "rgba(77, 107, 71, 0.30)",
    frameBackgroundColor: "#F5F6F1",
    frameInkColor: "#253023",
    frameMutedColor: "#61705D",
    frameAccentColor: "#4D6B47",
    headingFont: "var(--font-cormorant), Georgia, serif",
    bodyFont: "var(--font-dm-sans), system-ui, -apple-system, sans-serif",
    defaultFrame: "botanical-floral",
    ornamentStyle: "botanical",
    isDarkTheme: false,
    compositionId: "sage-herbarium",
    mastheadLabel: "BOTANICAL ARCHIVE",
    compositionSummary: "Ranting eukaliptus halus dengan garis lengkung herbarium lembut.",
  },
  "editorial-gold": DEFAULT_SKIN,
  "minimal-ivory": {
    themeName: "Minimal Ivory",
    accentColor: "#8A806F",
    accentSoftColor: "rgba(138, 128, 111, 0.14)",
    backgroundColor: "#FAF8F2",
    surfaceColor: "#FCFBF7",
    surfaceElevatedColor: "#EEE8DC",
    textColor: "#34352E",
    mutedTextColor: "#797265",
    borderColor: "rgba(138, 128, 111, 0.28)",
    frameBackgroundColor: "#FAF8F2",
    frameInkColor: "#34352E",
    frameMutedColor: "#797265",
    frameAccentColor: "#8A806F",
    headingFont: "var(--font-cormorant), Georgia, serif",
    bodyFont: "var(--font-dm-sans), system-ui, -apple-system, sans-serif",
    defaultFrame: "clean-minimal",
    ornamentStyle: "minimal",
    isDarkTheme: false,
    compositionId: "ivory-gallery-mat",
    mastheadLabel: "BOTANICAL ATELIER",
    compositionSummary: "Kertas katun ivory berbingkai lengkung organik halus dengan ranting botani sudut.",
  },
  "rose-terracotta": {
    themeName: "Rose Terracotta",
    accentColor: "#B25F4D",
    accentSoftColor: "rgba(178, 95, 77, 0.14)",
    backgroundColor: "#FBF3EE",
    surfaceColor: "#FFFAF7",
    surfaceElevatedColor: "#F4E5DC",
    textColor: "#3B231D",
    mutedTextColor: "#755147",
    borderColor: "rgba(178, 95, 77, 0.30)",
    frameBackgroundColor: "#FCF5F2",
    frameInkColor: "#3A221E",
    frameMutedColor: "#896159",
    frameAccentColor: "#B25F4D",
    headingFont: "var(--font-marcellus), var(--font-lora), Georgia, serif",
    bodyFont: "var(--font-lora), Georgia, serif",
    defaultFrame: "romantic-terracotta",
    ornamentStyle: "terracotta",
    isDarkTheme: false,
    compositionId: "terracotta-sun-arch",
    mastheadLabel: "SUNLIT CELEBRATION",
    compositionSummary: "Lengkung hangat bernuansa terakota dengan siluet matahari dan cap bulat.",
  },
  "coastal-navy": {
    themeName: "Coastal Navy",
    accentColor: "#C5A572",
    accentSoftColor: "rgba(197, 165, 114, 0.16)",
    backgroundColor: "#091522",
    surfaceColor: "#132B43",
    surfaceElevatedColor: "#1D3B56",
    textColor: "#F3EDE2",
    mutedTextColor: "#B8C2CC",
    borderColor: "rgba(197, 165, 114, 0.36)",
    frameBackgroundColor: "#091522",
    frameInkColor: "#F3EDE2",
    frameMutedColor: "#B8C2CC",
    frameAccentColor: "#C5A572",
    headingFont: "var(--font-cormorant), var(--font-baskerville), Georgia, serif",
    bodyFont: "var(--font-dm-sans), system-ui, sans-serif",
    defaultFrame: "classic-monogram",
    ornamentStyle: "monogram",
    isDarkTheme: true,
    compositionId: "navy-maritime-crest",
    mastheadLabel: "THE MIDNIGHT TIDE",
    compositionSummary: "Kanvas navy malam dengan bingkai emas ganda, mahkota kerang, dan ranting botani sudut.",
  },
  "classic-burgundy": {
    themeName: "Classic Burgundy",
    accentColor: "#D4AF73",
    accentSoftColor: "rgba(212, 175, 115, 0.16)",
    backgroundColor: "#260F16",
    surfaceColor: "#341620",
    surfaceElevatedColor: "#421D29",
    textColor: "#FAF2EC",
    mutedTextColor: "#CFAFAD",
    borderColor: "rgba(212, 175, 115, 0.38)",
    frameBackgroundColor: "#FAF4EE",
    frameInkColor: "#461822",
    frameMutedColor: "#7E4B52",
    frameAccentColor: "#6B1F2D",
    headingFont: 'var(--font-playfair), Georgia, "Times New Roman", serif',
    bodyFont: 'var(--font-source-serif), Georgia, "Times New Roman", serif',
    defaultFrame: "heritage-ornamental",
    ornamentStyle: "heritage",
    isDarkTheme: true,
    compositionId: "burgundy-crest-velvet",
    mastheadLabel: "ROYAL KEEPSAKE",
    compositionSummary: "Ornamen sudut klasik burgundy dengan segel ganda dan sayap garis tipis.",
  },
  "classic-signature": {
    themeName: "Classic Signature",
    accentColor: "#8F6F44",
    accentSoftColor: "rgba(143, 111, 68, 0.13)",
    backgroundColor: "#F7F1E6",
    surfaceColor: "#FDFAF3",
    surfaceElevatedColor: "#ECE3D3",
    textColor: "#26201A",
    mutedTextColor: "#6B5E50",
    borderColor: "rgba(143, 111, 68, 0.32)",
    frameBackgroundColor: "#FAF7F1",
    frameInkColor: "#2B2620",
    frameMutedColor: "#6E655A",
    frameAccentColor: "#8C7452",
    headingFont: 'var(--font-bodoni), var(--font-italiana), Georgia, serif',
    bodyFont: 'var(--font-source-serif), Georgia, "Times New Roman", serif',
    defaultFrame: "classic-monogram",
    ornamentStyle: "monogram",
    isDarkTheme: false,
    compositionId: "signature-estate",
    mastheadLabel: "SIGNATURE EDITION",
    compositionSummary: "Lis kertas korespondensi persegi sudut dengan monogram serif miring.",
  },
  "the-heritage": {
    themeName: "The Heritage",
    accentColor: "#8A6A3E",
    accentSoftColor: "rgba(138, 106, 62, 0.15)",
    backgroundColor: "#EFE6D5",
    surfaceColor: "#FAF5EB",
    surfaceElevatedColor: "#E5D8C1",
    textColor: "#2B1F18",
    mutedTextColor: "#6A5545",
    borderColor: "rgba(138, 106, 62, 0.38)",
    frameBackgroundColor: "#F8F1E5",
    frameInkColor: "#2F2217",
    frameMutedColor: "#786047",
    frameAccentColor: "#8A6A3E",
    headingFont: 'var(--font-cinzel), Georgia, "Times New Roman", serif',
    bodyFont: 'var(--font-baskerville), Georgia, "Times New Roman", serif',
    defaultFrame: "heritage-ornamental",
    ornamentStyle: "heritage",
    isDarkTheme: false,
    compositionId: "heritage-kawung-gold",
    mastheadLabel: "WARISAN & DOA RESTU",
    compositionSummary: "Roset sudut geometris terinspirasi kawung dengan bingkai kuningan ganda.",
  },
  "the-magazine": {
    themeName: "The Magazine",
    accentColor: "#8F241E",
    accentSoftColor: "rgba(143, 36, 30, 0.10)",
    backgroundColor: "#FCFCFA",
    surfaceColor: "#FFFFFF",
    surfaceElevatedColor: "#F2F0EA",
    textColor: "#111110",
    mutedTextColor: "#504D46",
    borderColor: "#111110",
    frameBackgroundColor: "#FCFCFA",
    frameInkColor: "#111110",
    frameMutedColor: "#5B574F",
    frameAccentColor: "#8F241E",
    headingFont: 'var(--font-bodoni), Georgia, "Times New Roman", serif',
    bodyFont: "var(--font-jakarta), system-ui, -apple-system, sans-serif",
    defaultFrame: "editorial-magazine",
    ornamentStyle: "editorial",
    isDarkTheme: false,
    compositionId: "magazine-cover-issue",
    mastheadLabel: "ISSUE 01  ·  SPECIAL EDITION",
    compositionSummary: "Tata letak sampul majalah tegas dengan garis masthead dan blok tanggal.",
  },
  "the-garden": {
    themeName: "The Garden",
    accentColor: "#55714C",
    accentSoftColor: "rgba(85, 113, 76, 0.14)",
    backgroundColor: "#F5F6F0",
    surfaceColor: "#FCFDF9",
    surfaceElevatedColor: "#E8ECE0",
    textColor: "#233022",
    mutedTextColor: "#596B55",
    borderColor: "rgba(85, 113, 76, 0.30)",
    frameBackgroundColor: "#F6F8F2",
    frameInkColor: "#243122",
    frameMutedColor: "#5F725B",
    frameAccentColor: "#55714C",
    headingFont: 'var(--font-fraunces), Georgia, "Times New Roman", serif',
    bodyFont: 'var(--font-source-serif), Georgia, "Times New Roman", serif',
    defaultFrame: "botanical-floral",
    ornamentStyle: "botanical",
    isDarkTheme: false,
    compositionId: "garden-conservatory",
    mastheadLabel: "CONSERVATORY GARDEN",
    compositionSummary: "Rangka lengkung rumah kaca dengan kluster dedaunan dan karangan monogram.",
  },
  "the-riviera": {
    themeName: "The Riviera",
    accentColor: "#1F5A84",
    accentSoftColor: "rgba(31, 90, 132, 0.12)",
    backgroundColor: "#FBF8F1",
    surfaceColor: "#FFFFFF",
    surfaceElevatedColor: "#EDF3F8",
    textColor: "#163044",
    mutedTextColor: "#4F6B80",
    borderColor: "rgba(31, 90, 132, 0.36)",
    frameBackgroundColor: "#F5F8FB",
    frameInkColor: "#163044",
    frameMutedColor: "#556E85",
    frameAccentColor: "#1F5A84",
    headingFont: 'var(--font-playfair), Georgia, "Times New Roman", serif',
    bodyFont: "var(--font-dm-sans), system-ui, -apple-system, sans-serif",
    defaultFrame: "clean-minimal",
    ornamentStyle: "minimal",
    isDarkTheme: false,
    compositionId: "riviera-postcard",
    mastheadLabel: "POSTCARD FROM THE RIVIERA",
    compositionSummary: "Kartu pos pesisir bergaris putus halus lengkap dengan kotak perangko tanggal.",
  },
  "the-letter": {
    themeName: "The Letter",
    accentColor: "#8C5C42",
    accentSoftColor: "rgba(140, 92, 66, 0.14)",
    backgroundColor: "#F7F1E7",
    surfaceColor: "#FFFDF9",
    surfaceElevatedColor: "#ECE3D6",
    textColor: "#2D231B",
    mutedTextColor: "#706053",
    borderColor: "rgba(140, 92, 66, 0.32)",
    frameBackgroundColor: "#FDF8F0",
    frameInkColor: "#2F251C",
    frameMutedColor: "#7B6959",
    frameAccentColor: "#8C5C42",
    headingFont: 'var(--font-gilda), Georgia, "Times New Roman", serif',
    bodyFont: 'var(--font-eb-garamond), Georgia, "Times New Roman", serif',
    defaultFrame: "classic-monogram",
    ornamentStyle: "monogram",
    isDarkTheme: false,
    compositionId: "letter-wax-seal",
    mastheadLabel: "A LOVE LETTER",
    compositionSummary: "Lembar surat linen bernuansa hangat dengan cap lilin dan tanda tangan.",
  },
  "the-atelier": {
    themeName: "The Atelier",
    accentColor: "#8A6D48",
    accentSoftColor: "rgba(138, 109, 72, 0.13)",
    backgroundColor: "#F3F0E8",
    surfaceColor: "#FBF9F4",
    surfaceElevatedColor: "#E8E3D8",
    textColor: "#1C1A17",
    mutedTextColor: "#635D54",
    borderColor: "rgba(28, 26, 23, 0.24)",
    frameBackgroundColor: "#F9F6F0",
    frameInkColor: "#22201D",
    frameMutedColor: "#6F685E",
    frameAccentColor: "#8A6D48",
    headingFont: 'var(--font-syne), "Helvetica Neue", system-ui, sans-serif',
    bodyFont: "var(--font-bricolage), system-ui, -apple-system, sans-serif",
    defaultFrame: "editorial-magazine",
    ornamentStyle: "editorial",
    isDarkTheme: false,
    compositionId: "atelier-proof-sheet",
    mastheadLabel: "ATELIER PROOF  ·  NO. 01",
    compositionSummary: "Lembar bukti studio dengan tanda potong sudut (crop marks) arsitektural.",
  },
  "the-noir": {
    themeName: "The Noir",
    accentColor: "#D9B980",
    accentSoftColor: "rgba(217, 185, 128, 0.14)",
    backgroundColor: "#09070A",
    surfaceColor: "#141116",
    surfaceElevatedColor: "#201B24",
    textColor: "#F6F2EA",
    mutedTextColor: "#A9A094",
    borderColor: "rgba(217, 185, 128, 0.34)",
    frameBackgroundColor: "#111112",
    frameInkColor: "#F5F2EA",
    frameMutedColor: "#A8A296",
    frameAccentColor: "#D9B980",
    headingFont: 'var(--font-instrument-serif), "Cormorant Garamond", Georgia, serif',
    bodyFont: "var(--font-manrope), system-ui, -apple-system, sans-serif",
    defaultFrame: "editorial-magazine",
    ornamentStyle: "editorial",
    isDarkTheme: true,
    compositionId: "noir-cinema-frame",
    mastheadLabel: "NOIR CINÉMA  ·  35MM",
    compositionSummary: "Bingkai obsidian kontras tinggi dengan perforasi film halus di tepi samping.",
  },
  "the-celebration": {
    themeName: "The Celebration",
    accentColor: "#E03E1A",
    accentSoftColor: "rgba(255, 201, 40, 0.34)",
    backgroundColor: "#FFF6E0",
    surfaceColor: "#FFFDF7",
    surfaceElevatedColor: "#FFF1C8",
    textColor: "#1C1815",
    mutedTextColor: "#5A4C3E",
    borderColor: "#1C1815",
    frameBackgroundColor: "#FFFDF7",
    frameInkColor: "#1C1815",
    frameMutedColor: "#5A4C3E",
    frameAccentColor: "#E03E1A",
    headingFont: "var(--font-unbounded), system-ui, -apple-system, sans-serif",
    bodyFont: "var(--font-chivo), system-ui, -apple-system, sans-serif",
    defaultFrame: "romantic-terracotta",
    ornamentStyle: "terracotta",
    isDarkTheme: false,
    compositionId: "celebration-confetti-arch",
    mastheadLabel: "TOAST & CELEBRATION",
    compositionSummary: "Poster pesta pop bernuansa buttercream, coral #E03E1A, marigold, dan garis tegas espresso.",
  },
};

export const REGISTERED_PHOTOBOOTH_TEMPLATE_IDS = Object.keys(
  TEMPLATE_SKIN_MAP
) as readonly string[];

export const DEFAULT_PHOTOBOOTH_TEMPLATE_VERSIONS: Record<string, string> = {
  "botanical-sage": "2.0.0",
  "editorial-gold": "1.0.0",
  "minimal-ivory": "1.0.0",
  "rose-terracotta": "2.0.0",
  "coastal-navy": "1.0.0",
  "classic-burgundy": "2.0.0",
  "classic-signature": "2.0.0",
  "the-heritage": "1.0.0",
  "the-magazine": "1.0.0",
  "the-garden": "1.0.0",
  "the-riviera": "1.0.0",
  "the-letter": "1.0.0",
  "the-atelier": "1.0.0",
  "the-noir": "1.0.0",
  "the-celebration": "1.0.0",
};

const LEGACY_V1_SKIN_OVERRIDES: Record<string, Partial<TemplateSkinSeed>> = {
  "botanical-sage@1.0.0": {
    themeName: "Botanical Sage (v1)",
  },
  "rose-terracotta@1.0.0": {
    themeName: "Rose Terracotta (v1)",
  },
  "classic-burgundy@1.0.0": {
    themeName: "Classic Burgundy (v1)",
  },
  "classic-signature@1.0.0": {
    themeName: "Classic Signature (v1)",
  },
};

export const REGISTERED_PHOTOBOOTH_ARCHIVED_KEYS = Object.keys(
  LEGACY_V1_SKIN_OVERRIDES
) as readonly string[];

function parseTemplateRequest(input: {
  templateId?: string;
  templateVersion?: string;
}): { baseId: string; requestedVersion: string | null } {
  const raw = (input.templateId ?? "editorial-gold").trim().toLowerCase();
  const atIndex = raw.indexOf("@");
  const baseId = (atIndex >= 0 ? raw.slice(0, atIndex) : raw).trim() || "editorial-gold";
  const inlineVersion = atIndex >= 0 ? raw.slice(atIndex + 1).trim() : "";
  const explicitVersion = input.templateVersion?.trim() ?? "";
  const requestedVersion = explicitVersion || inlineVersion || null;
  return { baseId, requestedVersion };
}

export function resolvePhotoboothTheme(input: {
  templateId?: string;
  templateVersion?: string;
}): PhotoboothThemeTokens {
  const { baseId, requestedVersion } = parseTemplateRequest(input);
  const baseSeed = TEMPLATE_SKIN_MAP[baseId];

  if (!baseSeed) {
    return {
      templateId: baseId,
      templateVersion: requestedVersion || "active",
      ...DEFAULT_SKIN,
      resolutionSource: "fallback",
    };
  }

  const defaultVersion = DEFAULT_PHOTOBOOTH_TEMPLATE_VERSIONS[baseId] ?? "1.0.0";

  if (requestedVersion && requestedVersion !== "active") {
    const versionKey = `${baseId}@${requestedVersion}`;
    const legacyOverride = LEGACY_V1_SKIN_OVERRIDES[versionKey];
    if (legacyOverride) {
      return {
        templateId: baseId,
        templateVersion: requestedVersion,
        ...baseSeed,
        ...legacyOverride,
        resolutionSource: "legacy-v1",
      };
    }

    if (requestedVersion === defaultVersion) {
      return {
        templateId: baseId,
        templateVersion: defaultVersion,
        ...baseSeed,
        resolutionSource: "exact-version",
      };
    }
  }

  return {
    templateId: baseId,
    templateVersion: defaultVersion,
    ...baseSeed,
    resolutionSource: "default-version",
  };
}

/**
 * Pure frame synchronization helper: preserves a user's manual frame override
 * while they remain on the same template/version key, and resets cleanly to
 * the new template's defaultFrame whenever templateId or version changes.
 */
export function resolveEffectiveFrameId(input: {
  selection: { templateKey: string; frameId: PhotoboothFrameId };
  currentTemplateKey: string;
  defaultFrame: PhotoboothFrameId;
}): PhotoboothFrameId {
  return input.selection.templateKey === input.currentTemplateKey
    ? input.selection.frameId
    : input.defaultFrame;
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
