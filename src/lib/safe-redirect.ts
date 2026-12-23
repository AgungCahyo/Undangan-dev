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
