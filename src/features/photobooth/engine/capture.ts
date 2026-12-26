import type { PhotoboothFilterId, PhotoboothThemeTokens } from "../types";
import { applyFilterPostEffects, applySoftwareFilterFallback, beginCanvasFilter, endCanvasFilter } from "./filters";
import { getFilterPreset } from "../presets/filter-presets";

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Pure object-fit: cover crop calculator so Canvas capture & export always match
 * what the user sees inside the live preview frame without stretching.
 */
export function computeCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  targetAspect: number
): CoverCropRect {
  if (sourceWidth <= 0 || sourceHeight <= 0 || targetAspect <= 0) {
    return { sx: 0, sy: 0, sw: Math.max(1, sourceWidth), sh: Math.max(1, sourceHeight) };
  }
  const sourceAspect = sourceWidth / sourceHeight;
  if (sourceAspect > targetAspect) {
    const sw = Math.round(sourceHeight * targetAspect);
    return {
      sx: Math.round((sourceWidth - sw) / 2),
      sy: 0,
      sw,
      sh: sourceHeight,
    };
  }
  const sh = Math.round(sourceWidth / targetAspect);
  return {
    sx: 0,
    sy: Math.round((sourceHeight - sh) / 2),
    sw: sourceWidth,
    sh,
  };
}

/**
 * Draws a video frame or image onto a target rectangle using cover crop, optional
 * horizontal mirroring (for front camera), and filter parity.
 */
export function drawSourceToCanvas(options: {
  ctx: CanvasRenderingContext2D;
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  mirrored: boolean;
  filterId: PhotoboothFilterId;
}): void {
  const { ctx, source, sourceWidth, sourceHeight, dx, dy, dw, dh, mirrored, filterId } = options;
  const crop = computeCoverCrop(sourceWidth, sourceHeight, dw / dh);

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  const { preset, supported } = beginCanvasFilter(ctx, filterId);

  if (mirrored) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, dw, dh);
  } else {
    ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
  }

  endCanvasFilter(ctx);
  ctx.restore();

  if (!supported && preset.id !== "original") {
    applySoftwareFilterFallback(ctx, preset, dx, dy, dw, dh);
  }

  applyFilterPostEffects(ctx, preset, dx, dy, dw, dh);
}

/**
 * Captures a single high-quality still frame from a live HTMLVideoElement into a
 * session-memory data URL (JPEG 0.92 for fast in-memory slot storage before final PNG compose).
 */
export function captureVideoFrame(options: {
  video: HTMLVideoElement;
  targetAspect: number;
  maxWidth: number;
  mirrored: boolean;
}): { dataUrl: string; width: number; height: number } {
  const { video, targetAspect, maxWidth, mirrored } = options;
  if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
    throw new Error("CAMERA_FRAME_NOT_READY");
  }

  const crop = computeCoverCrop(video.videoWidth, video.videoHeight, targetAspect);
  const width = Math.min(maxWidth, Math.max(480, crop.sw));
  const height = Math.round(width / targetAspect);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CANVAS_CONTEXT_UNAVAILABLE");

  // Store un-filtered raw mirrored shot so switching filters or frames on result never degrades quality.
  drawSourceToCanvas({
    ctx,
    source: video,
    sourceWidth: video.videoWidth,
    sourceHeight: video.videoHeight,
    dx: 0,
    dy: 0,
    dw: width,
    dh: height,
    mirrored,
    filterId: "original",
  });

  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.92),
    width,
    height,
  };
}

/**
 * Normalizes an uploaded gallery image into an in-memory slot frame with cover crop.
 */
export function captureImageFileFrame(options: {
  image: HTMLImageElement;
  targetAspect: number;
  maxWidth: number;
}): { dataUrl: string; width: number; height: number } {
  const { image, targetAspect, maxWidth } = options;
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  if (iw <= 0 || ih <= 0) throw new Error("IMAGE_INVALID_DIMENSIONS");

  const crop = computeCoverCrop(iw, ih, targetAspect);
  const width = Math.min(maxWidth, Math.max(480, crop.sw));
  const height = Math.round(width / targetAspect);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CANVAS_CONTEXT_UNAVAILABLE");

  drawSourceToCanvas({
    ctx,
    source: image,
    sourceWidth: iw,
    sourceHeight: ih,
    dx: 0,
    dy: 0,
    dw: width,
    dh: height,
    mirrored: false,
    filterId: "original",
  });

  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.92),
    width,
    height,
  };
}

/**
 * Generates an explicit Editor-mode simulation portrait card so editors can safely
 * test frames, filters, and layouts without requesting real camera permissions.
 */
export function createSimulatedFrame(options: {
  slotIndex: number;
  totalSlots: number;
  targetAspect: number;
  theme: PhotoboothThemeTokens;
  filterId: PhotoboothFilterId;
}): { dataUrl: string; width: number; height: number } {
  const { slotIndex, totalSlots, targetAspect, theme, filterId } = options;
  const width = 900;
  const height = Math.round(width / targetAspect);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CANVAS_CONTEXT_UNAVAILABLE");

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, theme.surfaceElevatedColor);
  gradient.addColorStop(0.55, theme.backgroundColor);
  gradient.addColorStop(1, theme.accentColor);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative studio silhouette ring (clearly labeled simulation).
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.42, Math.min(width, height) * 0.16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(width / 2, height * 0.78, Math.min(width, height) * 0.3, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.restore();

  // Apply chosen filter overlay so live preview reflects filter switches in editor mode too.
  applyFilterPostEffects(ctx, getFilterPreset(filterId), 0, 0, width, height);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.font = `600 ${Math.round(width * 0.042)}px ${theme.headingFont}`;
  ctx.fillText(`SIMULASI FOTO ${slotIndex + 1} / ${totalSlots}`, width / 2, height * 0.42);
  ctx.font = `500 ${Math.round(width * 0.024)}px ${theme.bodyFont}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fillText("MODE PRATINJAU EDITOR (TANPA KAMERA)", width / 2, height * 0.49);
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.9),
    width,
    height,
  };
}
