export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

const EXT_BY_MIME: Record<AllowedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Inspects leading file magic bytes so spoofed MIME types or HTML/SVG payloads
 * cannot bypass upload validation.
 */
export function detectImageMimeFromBytes(
  bytes: Uint8Array
): AllowedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: "RIFF" + 4 bytes + "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function extensionForImageMime(mime: AllowedImageMime): string {
  return EXT_BY_MIME[mime];
}

export const CURATED_STUDIO_MEDIA = [
  { id: "preset-opening", label: "Sampul Klasik", url: "/images/opening.jpg" },
  { id: "preset-bride", label: "Potret Mempelai Wanita", url: "/images/bride.jpg" },
  { id: "preset-groom", label: "Potret Mempelai Pria", url: "/images/groom.jpg" },
  { id: "preset-g0", label: "Editorial Studio 0", url: "/images/gallery-0.jpg" },
  { id: "preset-g1", label: "Editorial Studio 1", url: "/images/gallery-1.jpg" },
  { id: "preset-g2", label: "Editorial Studio 2", url: "/images/gallery-2.jpg" },
  { id: "preset-g3", label: "Editorial Studio 3", url: "/images/gallery-3.jpg" },
  { id: "preset-g4", label: "Editorial Studio 4", url: "/images/gallery-4.jpg" },
  { id: "preset-g5", label: "Editorial Studio 5", url: "/images/gallery-5.jpg" },
] as const;
