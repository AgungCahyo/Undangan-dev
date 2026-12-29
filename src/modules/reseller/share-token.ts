import crypto from "node:crypto";

export {
  ALLOWED_EDIT_LINK_SCOPES,
  PREPARE_EDIT_LINK_SCOPES,
  GUEST_DELEGATED_SCOPES,
  EVENT_MANAGE_DELEGATED_SCOPES,
  COUPLE_MAIN_LINK_SCOPES,
  COMMITTEE_LINK_SCOPES,
  EDIT_LINK_EXPIRY_MODES,
  EDIT_LINK_EVENT_GRACE_DAYS,
  EDIT_LINK_NO_DATE_DAYS,
  EDIT_LINK_SCOPE_LABELS,
  EDIT_LINK_SCOPE_HINTS,
  sanitizeEditLinkScopes,
  sanitizeEditLinkExpiryMode,
  canUseEditLinkScope,
  hasPrepareScope,
  hasAnyGuestScope,
  hasEventManageScope,
  extractLatestEventDateIso,
  computeShareLinkExpiresAt,
  formatEditLinkScopeSummary,
  type EditLinkScope,
  type EditLinkExpiryMode,
} from "./edit-link-scopes";

/** Generates a 256-bit URL-safe CSPRNG share token and its SHA-256 hex digest. */
export function generateEditShareToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString("base64url");
  return { token, tokenHash: hashEditShareToken(token) };
}

/** Hashes a raw share token with SHA-256 so plaintext tokens are never stored in DB. */
export function hashEditShareToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim(), "utf8").digest("hex");
}

/** Validates raw token syntax before touching the database. */
export function isValidEditTokenFormat(rawToken: string): boolean {
  const clean = rawToken.trim();
  return /^[A-Za-z0-9_-]{32,128}$/.test(clean);
}

/** Checks whether a customer-assisted edit link is active (not revoked and not expired). */
export function isShareLinkUsable(
  link: { expiresAt: string; revokedAt: string | null },
  nowMs = Date.now()
): boolean {
  if (link.revokedAt) return false;
  const expiresMs = Date.parse(link.expiresAt);
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs > nowMs;
}

/** Computes reseller gross margin server-side from separated customer price and platform cost. */
export function computeResellerMargin(input: {
  sellPriceIdr: number;
  platformCostIdr: number;
}): { marginIdr: number; marginPercent: number } {
  const sell = Math.max(0, Math.round(input.sellPriceIdr));
  const cost = Math.max(0, Math.round(input.platformCostIdr));
  const marginIdr = sell - cost;
  const marginPercent = sell > 0 ? Math.round((marginIdr / sell) * 1000) / 10 : 0;
  return { marginIdr, marginPercent };
}

export {
  RESELLER_ORDER_STATUSES,
  getAllowedNextResellerOrderStatuses,
  canTransitionResellerOrderStatus,
  type ResellerOrderStatus,
} from "./order-status";

