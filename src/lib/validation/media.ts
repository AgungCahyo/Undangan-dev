export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_ADMIN_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB (within bucket's 15.72 MB limit)
export const MAX_COVER_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_PHOTOBOOTH_BYTES = 2 * 1024 * 1024; // 2 MB per photo
export const MAX_PHOTOBOOTH_PHOTOS = 300;
export const MAX_PHOTOBOOTH_TOTAL_BYTES = 250 * 1024 * 1024; // 250 MB per invitation

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";
export type AllowedAudioMime = "audio/mpeg" | "audio/wav" | "audio/ogg" | "audio/mp4";

const EXT_BY_MIME: Record<AllowedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const AUDIO_EXT_BY_MIME: Record<AllowedAudioMime, string> = {
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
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

/**
 * Inspects leading audio file magic bytes for MP3 (ID3 or MPEG frame sync),
 * WAV (RIFF/WAVE), OGG (OggS), and M4A/MP4 audio (ftyp).
 */
export function detectAudioMimeFromBytes(
  bytes: Uint8Array
): AllowedAudioMime | null {
  if (bytes.length < 12) return null;

  // MP3 with ID3v2 header: "ID3"
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return "audio/mpeg";
  }

  // Raw MPEG ADTS / MP3 frame sync: 11 set bits (0xFF followed by 0xE0..0xFF)
  // Exclude 0xFF 0xD8 (JPEG) by requiring MPEG version != 01 and layer != 00
  if (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0) {
    const versionBits = (bytes[1]! >> 3) & 0x03;
    const layerBits = (bytes[1]! >> 1) & 0x03;
    if (versionBits !== 0x01 && layerBits !== 0x00) {
      return "audio/mpeg";
    }
  }

  // WAV: "RIFF" + 4 bytes + "WAVE"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x41 &&
    bytes[10] === 0x56 &&
    bytes[11] === 0x45
  ) {
    return "audio/wav";
  }

  // OGG: "OggS"
  if (
    bytes[0] === 0x4f &&
    bytes[1] === 0x67 &&
    bytes[2] === 0x67 &&
    bytes[3] === 0x53
  ) {
    return "audio/ogg";
  }

  // MP4/M4A: ISO Base Media File Format "ftyp" at offset 4..7
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(
      bytes[8] ?? 0,
      bytes[9] ?? 0,
      bytes[10] ?? 0,
      bytes[11] ?? 0
    );
    if (["M4A ", "M4B ", "mp42", "mp41", "isom", "iso2"].includes(brand)) {
      return "audio/mp4";
    }
  }

  return null;
}

export function extensionForImageMime(mime: AllowedImageMime): string {
  return EXT_BY_MIME[mime];
}

export function extensionForAudioMime(mime: AllowedAudioMime): string {
  return AUDIO_EXT_BY_MIME[mime];
}

export function isAudioMime(mime: string): boolean {
  return mime.toLowerCase().startsWith("audio/");
}

export const CURATED_STUDIO_MEDIA = [
  { id: "preset-botanical-sage", label: "Botanical Sage — Sampul", url: "/assets/wedding/botanical-sage/cover.webp" },
  { id: "preset-editorial-gold", label: "Editorial Gold — Sampul", url: "/assets/wedding/editorial-gold/cover.webp" },
  { id: "preset-minimal-ivory", label: "Minimal Ivory — Sampul", url: "/assets/wedding/minimal-ivory/cover.webp" },
  { id: "preset-rose-terracotta", label: "Rose Terracotta — Sampul", url: "/assets/wedding/rose-terracotta/cover.webp" },
  { id: "preset-coastal-navy", label: "Coastal Navy — Sampul", url: "/assets/wedding/coastal-navy/cover.webp" },
  { id: "preset-classic-burgundy", label: "Classic Burgundy — Sampul", url: "/assets/wedding/classic-burgundy/cover.webp" },
  { id: "preset-classic-signature", label: "Classic Signature — Sampul", url: "/assets/wedding/classic-signature/cover.webp" },
  { id: "preset-the-heritage", label: "The Heritage — Sampul", url: "/assets/wedding/the-heritage/cover.webp" },
  { id: "preset-the-magazine", label: "The Magazine — Sampul", url: "/assets/wedding/the-magazine/cover.webp" },
  { id: "preset-the-garden", label: "The Garden — Sampul", url: "/assets/wedding/the-garden/cover.webp" },
  { id: "preset-the-riviera", label: "The Riviera — Sampul", url: "/assets/wedding/the-riviera/cover.webp" },
  { id: "preset-the-letter", label: "The Letter — Sampul", url: "/assets/wedding/the-letter/cover.webp" },
  { id: "preset-the-atelier", label: "The Atelier — Sampul", url: "/assets/wedding/the-atelier/cover.webp" },
  { id: "preset-the-noir", label: "The Noir — Sampul", url: "/assets/wedding/the-noir/cover.webp" },
  { id: "preset-the-celebration", label: "The Celebration — Sampul", url: "/assets/wedding/the-celebration/cover.webp" },
] as const;
