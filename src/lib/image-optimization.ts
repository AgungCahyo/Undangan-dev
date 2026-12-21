/**
 * Allowed Next.js image optimization widths matching common device/thumbnail sizes
 * in next.config defaults (deviceSizes + imageSizes).
 */
export type PreviewImageWidth = 256 | 384 | 640 | 750 | 828 | 1080 | 1200;

function isConfiguredSupabaseStorageUrl(parsed: URL): boolean {
  if (parsed.protocol !== "https:") return false;
  if (!parsed.pathname.startsWith("/storage/v1/object/public/")) return false;
  if (parsed.hostname.endsWith(".supabase.co")) return true;
  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (configured) {
    try {
      return parsed.hostname === new URL(configured).hostname;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Resolves a lightweight resized preview URL via Next.js Image Optimization for
 * thumbnails, template cards, photo editor canvases, and media pickers.
 *
 * Always preserves the canonical original URL in document state; this helper is
 * strictly for display performance so 30MP source photos are not decoded raw on
 * the main thread for small UI boxes.
 */
export function resolvePreviewImageUrl(
  src?: string | null,
  width: PreviewImageWidth = 640,
  quality: 75 = 75
): string {
  if (!src) return "";
  const trimmed = src.trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/_next/image")
  ) {
    return trimmed;
  }

  // Local bundled photos under /images/** match next.config localPatterns
  if (trimmed.startsWith("/images/")) {
    return `/_next/image?url=${encodeURIComponent(trimmed)}&w=${width}&q=${quality}`;
  }

  // Configured Supabase public storage URLs match next.config remotePatterns
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (isConfiguredSupabaseStorageUrl(parsed)) {
        return `/_next/image?url=${encodeURIComponent(trimmed)}&w=${width}&q=${quality}`;
      }
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}
