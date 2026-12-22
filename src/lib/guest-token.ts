/**
 * Invitation link format: /<encoded-name>~<token>
 *
 *   slug  = the encoded guest name — kept as the display name and as the
 *           stats/personalisation key in guest_links (unchanged, so existing
 *           data and tracking keep working);
 *   token = 16 random hex chars (guest_links.access_token), the secret that
 *           actually identifies the guest for event visibility.
 *
 * A bare /<encoded-name> link (legacy, guessable) still opens the invitation
 * but is never treated as an identity for restricted events.
 * Client-safe: pure string handling.
 */
const SEGMENT_RE = /^(.+)(?:~|%7e)([0-9a-f]{16})$/i;

export function splitGuestSegment(raw: string): { slug: string; token: string | null } {
  const m = SEGMENT_RE.exec(raw);
  return m ? { slug: m[1], token: m[2].toLowerCase() } : { slug: raw, token: null };
}

export function buildGuestSegment(slug: string, token?: string | null): string {
  return token ? `${slug}~${token}` : slug;
}

/**
 * Returns unique slug variants (raw, decoded, re-encoded) so DB lookups against
 * `guest_links.slug` match regardless of whether Next.js/URLSearchParams decoded `%20`.
 */
export function buildGuestSlugCandidates(rawSlug: string): string[] {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    decoded = rawSlug;
  }
  const trimmedDecoded = decoded.trim();
  return Array.from(
    new Set(
      [
        rawSlug,
        trimmedDecoded,
        trimmedDecoded ? encodeURIComponent(trimmedDecoded) : "",
      ].filter(Boolean)
    )
  );
}

