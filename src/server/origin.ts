/**
 * Lightweight same-origin check for cookie-authenticated POST/PATCH/DELETE endpoints.
 * Compares the request `Origin` header (when present) against `X-Forwarded-Host` or `Host`.
 */
export function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;

  const expectedHost = (
    req.headers.get("x-forwarded-host")?.split(",")[0] ??
    req.headers.get("host") ??
    ""
  )
    .trim()
    .toLowerCase();

  if (!expectedHost) return true;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}
