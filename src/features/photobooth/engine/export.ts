import { MAX_PHOTOBOOTH_BYTES } from "@/src/lib/validation/media";
import type { ComposedPhotoboothResult } from "../types";

export function sanitizeSlugForFilename(slug: string | undefined): string {
  const cleaned = (slug ?? "invitation")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return cleaned || "invitation";
}

export function formatFilenameTimestamp(timestampMs = Date.now()): string {
  const d = new Date(timestampMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function buildPhotoboothFilename(
  slug: string | undefined,
  timestampMs = Date.now(),
  extension: "png" | "jpg" = "png"
): string {
  return `kalanikah-photobooth-${sanitizeSlugForFilename(slug)}-${formatFilenameTimestamp(timestampMs)}.${extension}`;
}

/**
 * Triggers a clean browser download and revokes temporary Blob URLs after a safe delay
 * so slow mobile browsers finish saving before cleanup.
 */
export function downloadPhotoboothResult(result: ComposedPhotoboothResult): void {
  if (typeof document === "undefined") return;
  const tempUrl = URL.createObjectURL(result.blob);
  const anchor = document.createElement("a");
  anchor.href = tempUrl;
  anchor.download = result.filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(tempUrl);
  }, 5_000);
}

export function canUseNativeShare(result: ComposedPhotoboothResult): boolean {
  if (typeof navigator === "undefined" || typeof File === "undefined") return false;
  if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
    return false;
  }
  try {
    const file = new File([result.blob], result.filename, { type: result.mimeType });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function sharePhotoboothResult(
  result: ComposedPhotoboothResult,
  title: string
): Promise<"shared" | "cancelled" | "unsupported"> {
  if (!canUseNativeShare(result)) return "unsupported";
  try {
    const file = new File([result.blob], result.filename, { type: result.mimeType });
    await navigator.share({ title, files: [file] });
    return "shared";
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return "cancelled";
    }
    return "unsupported";
  }
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}

/**
 * Produces a JPEG Blob within `maxBytes` (default 2 MB) to satisfy the
 * existing `photobooth` Supabase Storage bucket MIME (`image/jpeg`) and
 * `/api/photobooth/submit` size validation without degrading local PNG downloads.
 */
export async function convertResultToUploadJpegBlob(
  result: ComposedPhotoboothResult,
  maxBytes = MAX_PHOTOBOOTH_BYTES
): Promise<Blob> {
  if (
    result.mimeType === "image/jpeg" &&
    result.blob.type === "image/jpeg" &&
    result.blob.size > 0 &&
    result.blob.size <= maxBytes
  ) {
    return result.blob;
  }

  if (typeof document === "undefined") {
    throw new Error("Konversi foto hanya tersedia di browser.");
  }

  const image = new Image();
  image.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Gagal membaca hasil foto untuk diunggah."));
    image.src = result.objectUrl;
  });

  const baseWidth = Math.max(1, result.width || image.naturalWidth || 1);
  const baseHeight = Math.max(1, result.height || image.naturalHeight || 1);
  const scales = [1, 0.85, 0.7];
  const qualities = [0.9, 0.82, 0.74, 0.66, 0.58];

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Perangkat gagal menyiapkan kanvas unggahan.");
  }

  for (const scale of scales) {
    const targetW = Math.max(1, Math.round(baseWidth * scale));
    const targetH = Math.max(1, Math.round(baseHeight * scale));
    canvas.width = targetW;
    canvas.height = targetH;
    // White backing prevents transparent PNG pixels from rendering black in JPEG.
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(image, 0, 0, targetW, targetH);

    for (const quality of qualities) {
      const blob = await canvasToJpegBlob(canvas, quality);
      if (blob && blob.size > 0 && blob.size <= maxBytes) {
        return blob;
      }
    }
  }

  throw new Error("Ukuran foto melebihi batas maksimal 2 MB. Coba pilih bingkai atau filter lain.");
}

