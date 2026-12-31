const AUTH_LOOP_PREFIXES = [
  "/login",
  "/register",
  "/auth/callback",
  "/forgot-password",
  "/api/",
];

/**
 * Validates that a post-auth redirect target stays strictly relative to the app origin.
 * Prevents open redirects (`https://...`, `//evil.com`, backslash & control-char bypasses).
 */
export function safeRedirectPath(raw: unknown, fallback = "/dashboard"): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (/[\r\n\t]/.test(trimmed)) return fallback;
  // Block encoded double-slash or backslash bypasses right after root slash.
  if (/^\/(%2f|%5c)/i.test(trimmed)) return fallback;
  return trimmed;
}

/**
 * Validates post-auth redirect destinations while preventing redirect loops back into
 * auth endpoints (`/login`, `/register`, `/auth/callback`, `/forgot-password`, `/api/*`).
 */
export function safeAuthNextPath(raw: unknown, fallback = "/dashboard"): string {
  const candidate = safeRedirectPath(raw, fallback);
  const pathOnly = candidate.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (
    AUTH_LOOP_PREFIXES.some((prefix) =>
      prefix.endsWith("/")
        ? pathOnly.startsWith(prefix)
        : pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)
    )
  ) {
    return fallback;
  }
  return candidate;
}

/**
 * Extracts a template query param when the post-auth path targets `/onboarding` or `/dashboard`.
 * Returns null for any other path or when no template param is present.
 */
export function extractAuthTemplateParam(path: string): string | null {
  try {
    const parsed = new URL(path, "http://localhost");
    if (parsed.pathname !== "/onboarding" && parsed.pathname !== "/dashboard") {
      return null;
    }
    const tpl = parsed.searchParams.get("template")?.trim();
    return tpl ? tpl : null;
  } catch {
    return null;
  }
}

/**
 * Resolves post-auth destination when `?template=` is involved:
 * - New users (`hasInvitations === false`) always go to `/onboarding?template=...`
 * - Returning users (`hasInvitations === true`) always go to `/dashboard?template=...`
 * Leaves unrelated paths untouched.
 */
export function resolvePostAuthTemplateDestination(
  path: string,
  hasInvitations: boolean
): string {
  const template = extractAuthTemplateParam(path);
  if (!template) return path;
  const target = hasInvitations ? "/dashboard" : "/onboarding";
  return `${target}?template=${encodeURIComponent(template)}`;
}

