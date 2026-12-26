import { getFramePreset } from "../presets/frame-presets";
import { getLayoutPreset } from "../presets/layout-presets";
import type {
  CapturedSlot,
  ComposedPhotoboothResult,
  PhotoboothFilterId,
  PhotoboothFrameId,
  PhotoboothLayoutId,
  PhotoboothMetadata,
  PhotoboothQualityMode,
  PhotoboothThemeTokens,
} from "../types";
import { drawSourceToCanvas } from "./capture";
import { buildPhotoboothFilename } from "./export";
import { paintFrameBackground, paintFrameOverlay } from "./frames";

const MAX_PNG_BYTES_BEFORE_JPEG_FALLBACK = 9_500_000;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("SLOT_IMAGE_LOAD_FAILED"));
    img.src = url;
  });
}

async function waitForFontsWithTimeout(timeoutMs = 1200): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, timeoutMs);
      }),
    ]);
  } catch {
    /* ignore font readiness errors and draw with fallback stack */
  }
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mimeType: "image/png" | "image/jpeg",
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("CANVAS_BLOB_FAILED"));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

export interface ComposePhotoboothOptions {
  slots: readonly CapturedSlot[];
  layoutId: PhotoboothLayoutId;
  frameId: PhotoboothFrameId;
  filterId: PhotoboothFilterId;
  theme: PhotoboothThemeTokens;
  metadata: PhotoboothMetadata;
  quality?: PhotoboothQualityMode;
}

/**
 * Pure reusable Canvas 2D compositor. Accepts captured session slots and renders the
 * final frame-wrapped image matching the selected layout, filter, and template theme.
 */
export async function composePhotoboothResult(
  options: ComposePhotoboothOptions
): Promise<ComposedPhotoboothResult> {
  const { slots, layoutId, frameId, filterId, theme, metadata, quality = "balanced" } = options;
  const layout = getLayoutPreset(layoutId);
  const frame = getFramePreset(frameId);

  if (slots.length === 0) {
    throw new Error("NO_CAPTURED_SLOTS");
  }

  await waitForFontsWithTimeout();

  const scale = quality === "low" ? 0.72 : quality === "high" ? 1 : 0.88;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(layout.canvasWidth * scale);
  canvas.height = Math.round(layout.canvasHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CANVAS_CONTEXT_UNAVAILABLE");

  ctx.save();
  ctx.scale(scale, scale);

  const palette = paintFrameBackground(ctx, layout, frame, theme);

  // Load all captured slot images concurrently (in-memory data URLs resolve fast).
  const loadedImages = await Promise.all(
    layout.slots.map(async (_rect, idx) => {
      const slot = slots[idx] ?? slots[slots.length - 1];
      return {
        slot,
        image: await loadImage(slot.previewUrl),
      };
    })
  );

  // Draw each slot using unified cover-crop + filter parity.
  // Note: slot previewUrl is already mirrored during live capture so we do NOT double-mirror here.
  layout.slots.forEach((rect, idx) => {
    const entry = loadedImages[idx];
    const iw = entry.image.naturalWidth || entry.image.width;
    const ih = entry.image.naturalHeight || entry.image.height;

    drawSourceToCanvas({
      ctx,
      source: entry.image,
      sourceWidth: iw,
      sourceHeight: ih,
      dx: rect.x,
      dy: rect.y,
      dw: rect.width,
      dh: rect.height,
      mirrored: false,
      filterId: entry.slot.source === "simulation" ? "original" : filterId,
    });
  });

  paintFrameOverlay(ctx, layout, frame, theme, metadata, palette);
  ctx.restore();

  let mimeType: "image/png" | "image/jpeg" = "image/png";
  let blob = await canvasToBlobAsync(canvas, "image/png");

  if (blob.size > MAX_PNG_BYTES_BEFORE_JPEG_FALLBACK) {
    const jpegBlob = await canvasToBlobAsync(canvas, "image/jpeg", 0.92);
    if (jpegBlob.size < blob.size) {
      blob = jpegBlob;
      mimeType = "image/jpeg";
    }
  }

  const ext = mimeType === "image/png" ? "png" : "jpg";
  const createdAt = Date.now();
  const filename = buildPhotoboothFilename(metadata.invitationSlug, createdAt, ext);
  const objectUrl = URL.createObjectURL(blob);

  return {
    blob,
    objectUrl,
    width: canvas.width,
    height: canvas.height,
    mimeType,
    layoutId,
    frameId,
    filterId,
    filename,
    createdAt,
  };
}
