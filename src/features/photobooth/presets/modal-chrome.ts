import type { PhotoboothCompositionId, PhotoboothThemeTokens } from "../types";

export type ModalCornerOrnament =
  | "none"
  | "double-rule"
  | "diamond-pins"
  | "crop-marks"
  | "heritage-brackets"
  | "dashed-postcard"
  | "arch-top"
  | "cinema-sprockets"
  | "wax-seal-line";

export type ModalSealShape = "circle" | "octagon" | "square" | "arch" | "wax";

export interface PhotoboothModalChrome {
  compositionId: PhotoboothCompositionId;
  dialogBorderRadius: string;
  controlBorderRadius: string;
  backdropColor: string;
  headerBorderStyle: "solid" | "double" | "dashed";
  headerAlignment: "left" | "centered" | "split";
  cornerOrnament: ModalCornerOrnament;
  sealShape: ModalSealShape;
  eyebrowLabel: string;
  ctaLabelStyle: "uppercase" | "title";
  outerFrameRing: boolean;
}

const DEFAULT_CHROME: PhotoboothModalChrome = {
  compositionId: "gold-atelier-frame",
  dialogBorderRadius: "0px",
  controlBorderRadius: "0px",
  backdropColor: "rgba(16, 13, 10, 0.78)",
  headerBorderStyle: "solid",
  headerAlignment: "left",
  cornerOrnament: "diamond-pins",
  sealShape: "octagon",
  eyebrowLabel: "FINE WEDDING EDITION",
  ctaLabelStyle: "uppercase",
  outerFrameRing: true,
};

const CHROME_BY_COMPOSITION: Record<PhotoboothCompositionId, PhotoboothModalChrome> = {
  "sage-herbarium": {
    compositionId: "sage-herbarium",
    dialogBorderRadius: "18px",
    controlBorderRadius: "10px",
    backdropColor: "rgba(13, 18, 12, 0.76)",
    headerBorderStyle: "solid",
    headerAlignment: "centered",
    cornerOrnament: "arch-top",
    sealShape: "arch",
    eyebrowLabel: "BOTANICAL ARCHIVE",
    ctaLabelStyle: "title",
    outerFrameRing: true,
  },
  "gold-atelier-frame": DEFAULT_CHROME,
  "ivory-gallery-mat": {
    compositionId: "ivory-gallery-mat",
    dialogBorderRadius: "2px",
    controlBorderRadius: "2px",
    backdropColor: "rgba(32, 29, 25, 0.64)",
    headerBorderStyle: "solid",
    headerAlignment: "left",
    cornerOrnament: "none",
    sealShape: "square",
    eyebrowLabel: "GALLERY PRINT",
    ctaLabelStyle: "uppercase",
    outerFrameRing: false,
  },
  "terracotta-sun-arch": {
    compositionId: "terracotta-sun-arch",
    dialogBorderRadius: "20px",
    controlBorderRadius: "12px",
    backdropColor: "rgba(24, 15, 13, 0.76)",
    headerBorderStyle: "solid",
    headerAlignment: "centered",
    cornerOrnament: "arch-top",
    sealShape: "circle",
    eyebrowLabel: "SUNLIT CELEBRATION",
    ctaLabelStyle: "title",
    outerFrameRing: true,
  },
  "navy-maritime-crest": {
    compositionId: "navy-maritime-crest",
    dialogBorderRadius: "4px",
    controlBorderRadius: "2px",
    backdropColor: "rgba(10, 17, 26, 0.8)",
    headerBorderStyle: "double",
    headerAlignment: "split",
    cornerOrnament: "double-rule",
    sealShape: "circle",
    eyebrowLabel: "COASTAL SOIRÉE",
    ctaLabelStyle: "uppercase",
    outerFrameRing: true,
  },
  "burgundy-crest-velvet": {
    compositionId: "burgundy-crest-velvet",
    dialogBorderRadius: "4px",
    controlBorderRadius: "2px",
    backdropColor: "rgba(22, 9, 13, 0.82)",
    headerBorderStyle: "double",
    headerAlignment: "centered",
    cornerOrnament: "heritage-brackets",
    sealShape: "octagon",
    eyebrowLabel: "ROYAL KEEPSAKE",
    ctaLabelStyle: "uppercase",
    outerFrameRing: true,
  },
  "signature-estate": {
    compositionId: "signature-estate",
    dialogBorderRadius: "2px",
    controlBorderRadius: "2px",
    backdropColor: "rgba(20, 17, 14, 0.78)",
    headerBorderStyle: "solid",
    headerAlignment: "centered",
    cornerOrnament: "double-rule",
    sealShape: "square",
    eyebrowLabel: "SIGNATURE EDITION",
    ctaLabelStyle: "uppercase",
    outerFrameRing: true,
  },
  "heritage-kawung-gold": {
    compositionId: "heritage-kawung-gold",
    dialogBorderRadius: "4px",
    controlBorderRadius: "2px",
    backdropColor: "rgba(19, 14, 9, 0.82)",
    headerBorderStyle: "double",
    headerAlignment: "centered",
    cornerOrnament: "heritage-brackets",
    sealShape: "octagon",
    eyebrowLabel: "WARISAN & DOA RESTU",
    ctaLabelStyle: "uppercase",
    outerFrameRing: true,
  },
  "magazine-cover-issue": {
    compositionId: "magazine-cover-issue",
    dialogBorderRadius: "0px",
    controlBorderRadius: "0px",
    backdropColor: "rgba(8, 8, 9, 0.86)",
    headerBorderStyle: "solid",
    headerAlignment: "split",
    cornerOrnament: "none",
    sealShape: "square",
    eyebrowLabel: "ISSUE 01  ·  SPECIAL EDITION",
    ctaLabelStyle: "uppercase",
    outerFrameRing: false,
  },
  "garden-conservatory": {
    compositionId: "garden-conservatory",
    dialogBorderRadius: "16px",
    controlBorderRadius: "10px",
    backdropColor: "rgba(14, 20, 13, 0.78)",
    headerBorderStyle: "solid",
    headerAlignment: "centered",
    cornerOrnament: "arch-top",
    sealShape: "arch",
    eyebrowLabel: "CONSERVATORY GARDEN",
    ctaLabelStyle: "title",
    outerFrameRing: true,
  },
  "riviera-postcard": {
    compositionId: "riviera-postcard",
    dialogBorderRadius: "6px",
    controlBorderRadius: "4px",
    backdropColor: "rgba(12, 20, 28, 0.78)",
    headerBorderStyle: "dashed",
    headerAlignment: "split",
    cornerOrnament: "dashed-postcard",
    sealShape: "square",
    eyebrowLabel: "POSTCARD FROM THE RIVIERA",
    ctaLabelStyle: "uppercase",
    outerFrameRing: true,
  },
  "letter-wax-seal": {
    compositionId: "letter-wax-seal",
    dialogBorderRadius: "6px",
    controlBorderRadius: "4px",
    backdropColor: "rgba(42, 34, 26, 0.66)",
    headerBorderStyle: "solid",
    headerAlignment: "centered",
    cornerOrnament: "wax-seal-line",
    sealShape: "wax",
    eyebrowLabel: "A LOVE LETTER",
    ctaLabelStyle: "title",
    outerFrameRing: true,
  },
  "atelier-proof-sheet": {
    compositionId: "atelier-proof-sheet",
    dialogBorderRadius: "0px",
    controlBorderRadius: "0px",
    backdropColor: "rgba(16, 15, 14, 0.84)",
    headerBorderStyle: "solid",
    headerAlignment: "split",
    cornerOrnament: "crop-marks",
    sealShape: "square",
    eyebrowLabel: "ATELIER PROOF  ·  NO. 01",
    ctaLabelStyle: "uppercase",
    outerFrameRing: false,
  },
  "noir-cinema-frame": {
    compositionId: "noir-cinema-frame",
    dialogBorderRadius: "0px",
    controlBorderRadius: "0px",
    backdropColor: "rgba(4, 4, 5, 0.9)",
    headerBorderStyle: "solid",
    headerAlignment: "split",
    cornerOrnament: "cinema-sprockets",
    sealShape: "square",
    eyebrowLabel: "NOIR CINÉMA  ·  35MM",
    ctaLabelStyle: "uppercase",
    outerFrameRing: false,
  },
  "celebration-confetti-arch": {
    compositionId: "celebration-confetti-arch",
    dialogBorderRadius: "20px",
    controlBorderRadius: "12px",
    backdropColor: "rgba(24, 15, 12, 0.78)",
    headerBorderStyle: "solid",
    headerAlignment: "centered",
    cornerOrnament: "arch-top",
    sealShape: "circle",
    eyebrowLabel: "TOAST & CELEBRATION",
    ctaLabelStyle: "title",
    outerFrameRing: true,
  },
};

export function resolvePhotoboothModalChrome(
  theme: PhotoboothThemeTokens
): PhotoboothModalChrome {
  const id = theme.compositionId ?? "gold-atelier-frame";
  const base = CHROME_BY_COMPOSITION[id] ?? DEFAULT_CHROME;
  return {
    ...base,
    eyebrowLabel: theme.mastheadLabel ?? base.eyebrowLabel,
  };
}

export function getSealBorderRadius(shape: ModalSealShape): string {
  switch (shape) {
    case "circle":
    case "wax":
      return "9999px";
    case "arch":
      return "9999px 9999px 6px 6px";
    case "octagon":
      return "8px";
    case "square":
    default:
      return "0px";
  }
}
