/**
 * Standalone product identity configuration for the Digital Wedding Invitation platform.
 * Keeps all customer-facing branding decoupled from any external product or studio.
 */
export const BRAND_NAME = "KalaNikah";
export const BRAND_TAGLINE = "Platform Undangan Pernikahan Digital";
export const BRAND_META_SUFFIX = "KalaNikah — Undangan Pernikahan Digital";
export const BRAND_DOMAIN = "kalanikah.online";
export const BRAND_DEFAULT_URL = `https://${BRAND_DOMAIN}`;
export const BRAND_DESCRIPTION =
  "Platform undangan pernikahan digital untuk membuat, menyesuaikan secara visual, mengelola tamu, RSVP, ucapan, dan PhotoBooth dalam satu ruang kerja.";
export const DOMAIN_VERIFICATION_PREFIX = "_kalanikah-verify";

/**
 * Returns the canonical public origin for metadata, sitemaps, robots, and outbound links.
 * Falls back to https://kalanikah.online if NEXT_PUBLIC_SITE_URL is unset or invalid.
 */
export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (!raw) return BRAND_DEFAULT_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // Fall back to canonical production domain when env value is malformed.
  }
  return BRAND_DEFAULT_URL;
}

