export type PhotoboothQualityMode = "low" | "balanced" | "high";

export type PhotoboothRenderMode = "editor" | "preview" | "published";

export type PhotoboothFacingMode = "user" | "environment";

export type PhotoboothFilterId =
  | "original"
  | "soft-wedding"
  | "warm-film"
  | "cool-editorial"
  | "black-white"
  | "vintage-fade"
  | "rose-blush"
  | "golden-hour";

export type PhotoboothFrameId =
  | "clean-minimal"
  | "classic-monogram"
  | "botanical-floral"
  | "editorial-magazine"
  | "romantic-terracotta"
  | "heritage-ornamental";

export type PhotoboothLayoutId = "single" | "photostrip" | "duo" | "collage";

export type PhotoboothOrnamentStyle =
  | "minimal"
  | "monogram"
  | "botanical"
  | "editorial"
  | "terracotta"
  | "heritage";

export type PhotoboothErrorCode =
  | "permission-denied"
  | "camera-unavailable"
  | "camera-busy"
  | "insecure-context"
  | "unsupported"
  | "capture-error"
  | "export-error"
  | "unknown";

export interface PhotoboothErrorInfo {
  code: PhotoboothErrorCode;
  title: string;
  description: string;
  hint?: string;
  canRetry: boolean;
  canUploadFallback: boolean;
}

export type PhotoboothStatus =
  | { state: "idle" }
  | { state: "permission-requesting" }
  | { state: "camera-ready" }
  | { state: "simulated-ready" }
  | { state: "countdown"; secondsLeft: number; slotIndex: number; totalSlots: number }
  | { state: "capturing"; slotIndex: number; totalSlots: number }
  | { state: "between-shots"; completedCount: number; nextSlotIndex: number; totalSlots: number }
  | { state: "processing" }
  | { state: "result" }
  | { state: "error"; error: PhotoboothErrorInfo };

export interface FilterExportParameters {
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
  hueRotate: number;
  blur: number;
  /** Optional RGBA color wash rendered softly over the image on Canvas export & preview. */
  overlayColor?: string;
  /** Optional radial vignette strength (0..0.45). */
  vignette?: number;
  /** Optional subtle matte lift for faded film looks (0..0.14). */
  fadeAlpha?: number;
}

export interface PhotoboothFilterPreset {
  id: PhotoboothFilterId;
  label: string;
  shortLabel: string;
  description: string;
  parameters: FilterExportParameters;
  /** CSS filter string derived from parameters for live preview & swatch thumbnails. */
  previewFilter: string;
  /** Lightweight CSS gradient swatch used in filter picker cards (avoids extra video streams). */
  swatchGradient: string;
}

export interface PhotoboothFramePreset {
  id: PhotoboothFrameId;
  label: string;
  description: string;
  ornamentStyle: PhotoboothOrnamentStyle;
  /** Optional fixed dark/light polarity override, otherwise follows template theme. */
  surfacePolarity: "theme" | "ivory" | "noir";
  /** Relative frame border thickness (fraction of canvas width). */
  borderRatio: number;
  /** Whether frame displays a monogram emblem or editorial masthead. */
  showMonogram: boolean;
  showCornerOrnaments: boolean;
  showHeaderMeta: boolean;
}

export interface LayoutSlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PhotoboothLayoutPreset {
  id: PhotoboothLayoutId;
  label: string;
  shortLabel: string;
  description: string;
  slotCount: number;
  canvasWidth: number;
  canvasHeight: number;
  paddingX: number;
  paddingTop: number;
  paddingBottom: number;
  gapX: number;
  gapY: number;
  columns: number;
  rows: number;
  slots: LayoutSlotRect[];
  /** Aspect ratio of a single photo slot (width / height). */
  slotAspect: number;
}

export type PhotoboothCompositionId =
  | "sage-herbarium"
  | "gold-atelier-frame"
  | "ivory-gallery-mat"
  | "terracotta-sun-arch"
  | "navy-maritime-crest"
  | "burgundy-crest-velvet"
  | "signature-estate"
  | "heritage-kawung-gold"
  | "magazine-cover-issue"
  | "garden-conservatory"
  | "riviera-postcard"
  | "letter-wax-seal"
  | "atelier-proof-sheet"
  | "noir-cinema-frame"
  | "celebration-confetti-arch";

export type PhotoboothThemeResolutionSource =
  | "exact-version"
  | "default-version"
  | "legacy-v1"
  | "fallback";

export interface PhotoboothThemeTokens {
  templateId: string;
  templateVersion: string;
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
  compositionId?: PhotoboothCompositionId;
  mastheadLabel?: string;
  compositionSummary?: string;
  resolutionSource?: PhotoboothThemeResolutionSource;
}

export interface PhotoboothMetadata {
  coupleNames: string;
  displayDate: string;
  invitationSlug: string;
  guestName?: string;
  metaTitle?: string;
  watermarkLabel: string;
}

export interface CapturedSlot {
  slotIndex: number;
  /** High-res data URL or blob URL kept only in session memory (never persisted to localStorage). */
  previewUrl: string;
  width: number;
  height: number;
  mirrored: boolean;
  filterId: PhotoboothFilterId;
  source: "camera" | "upload" | "simulation";
  capturedAt: number;
}

export interface ComposedPhotoboothResult {
  blob: Blob;
  objectUrl: string;
  width: number;
  height: number;
  mimeType: "image/png" | "image/jpeg";
  layoutId: PhotoboothLayoutId;
  frameId: PhotoboothFrameId;
  filterId: PhotoboothFilterId;
  filename: string;
  createdAt: number;
}

export interface PhotoboothStudioProps {
  onClose: () => void;
  guestName?: string;
  coupleNames?: string;
  displayDate?: string;
  metaTitle?: string;
  invitationSlug?: string;
  invitationId?: string;
  templateId?: string;
  templateVersion?: string;
  renderMode?: PhotoboothRenderMode;
}
