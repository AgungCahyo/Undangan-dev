import { normalizeAndValidateCustomDomain } from "@/src/modules/billing/custom-domain";
import type { TemplateCatalogItem, StarterTemplateKey } from "@/src/modules/invitations/templates-catalog";

export type DomainKind = "platform" | "reseller" | "white_label" | "custom";
export type DomainStatus = "pending_verification" | "active" | "disabled";
export type DomainSslStatus = "pending" | "active" | "failed";

export interface TenantTemplateSettingRow {
  templateKey: StarterTemplateKey;
  isEnabled: boolean;
  displayOrder: number;
  customLabel: string | null;
  customPriceIdr: number | null;
}

export interface PartnerCatalogItem {
  key: StarterTemplateKey;
  slug: StarterTemplateKey;
  label: string;
  tagline: string;
  description: string;
  category: TemplateCatalogItem["category"];
  tier: TemplateCatalogItem["tier"];
  previewImage: string;
  highlights: readonly string[];
  customPriceIdr: number | null;
  isEnabled: boolean;
  displayOrder: number;
}

export const DOMAIN_KIND_LABELS: Record<DomainKind, string> = {
  platform: "Platform",
  reseller: "Domain Reseller",
  white_label: "White-Label",
  custom: "Domain Undangan",
};

export const DOMAIN_STATUS_LABELS: Record<DomainStatus, string> = {
  pending_verification: "Menunggu Verifikasi DNS",
  active: "Aktif",
  disabled: "Nonaktif",
};

export const DOMAIN_TXT_PREFIX_VALUE = "kalanikah-verify=";

/** Extracts a safe, lowercase hostname from a Host or X-Forwarded-Host header (strips port). */
export function extractNormalizedHostname(rawHeader: string | null | undefined): string | null {
  if (!rawHeader) return null;
  const firstHop = rawHeader.split(",")[0]?.trim() ?? "";
  if (!firstHop) return null;
  const withoutPort = firstHop.startsWith("[")
    ? firstHop
    : firstHop.replace(/:\d+$/, "");
  const cleaned = withoutPort.toLowerCase().replace(/\.$/, "");
  const validated = normalizeAndValidateCustomDomain(cleaned);
  return validated.ok ? validated.domain : null;
}

/** Builds the expected DNS TXT record value for domain ownership verification. */
export function buildDnsTxtVerificationValue(token: string): string {
  return `${DOMAIN_TXT_PREFIX_VALUE}${token.trim()}`;
}

/** Checks DNS TXT response arrays (chunked string arrays from dns.resolveTxt) against expected token. */
export function matchesDnsTxtVerificationRecord(
  records: ReadonlyArray<ReadonlyArray<string>>,
  expectedToken: string
): boolean {
  const token = expectedToken.trim();
  if (token.length < 16) return false;
  const expected = buildDnsTxtVerificationValue(token);
  return records.some((chunks) => chunks.join("").trim() === expected);
}

/** Validates an optional brand logo URL (blocks javascript:, data:, and relative traversal). */
export function isSafeBrandingLogoUrl(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/** Validates a strict 6-digit hex accent color. */
export function isValidHexColor(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return true;
  return /^#[0-9a-f]{6}$/i.test(raw.trim());
}

/**
 * Applies partner template settings over the global TEMPLATE_CATALOG without mutating it.
 * When `includeDisabled` is false (default for public storefronts), disabled templates are omitted.
 */
export function applyPartnerTemplateSettings(
  catalog: readonly TemplateCatalogItem[],
  settings: readonly TenantTemplateSettingRow[],
  options?: { includeDisabled?: boolean }
): PartnerCatalogItem[] {
  const byKey = new Map(settings.map((s) => [s.templateKey, s]));
  const merged = catalog.map((item, idx) => {
    const override = byKey.get(item.key);
    return {
      key: item.key,
      slug: item.slug,
      label: override?.customLabel?.trim() || item.label,
      tagline: item.tagline,
      description: item.description,
      category: item.category,
      tier: item.tier,
      previewImage: item.previewImage,
      highlights: item.highlights,
      customPriceIdr: override?.customPriceIdr ?? null,
      isEnabled: override ? override.isEnabled : true,
      displayOrder: override ? override.displayOrder : idx,
    };
  });

  const filtered = options?.includeDisabled
    ? merged
    : merged.filter((item) => item.isEnabled);

  return filtered.sort((a, b) => a.displayOrder - b.displayOrder);
}

/** Determines whether a normalized hostname belongs to the platform itself (not a partner domain). */
export function isPlatformHostname(hostname: string, extraPlatformHosts: readonly string[] = []): boolean {
  const lower = hostname.trim().toLowerCase();
  const defaults = new Set([
    "kalanikah.online",
    "www.kalanikah.online",
    "kalanikah.id",
    "www.kalanikah.id",
    ...extraPlatformHosts.map((h) => h.trim().toLowerCase()).filter(Boolean),
  ]);
  if (defaults.has(lower)) return true;
  if (lower.endsWith(".run.app") || lower.endsWith(".vercel.app")) return true;
  return false;
}

/**
 * Extracts a Supabase Storage object path ONLY if the URL points to this workspace's
 * own managed branding prefix (`tenants/<workspaceId>/branding/<filename>`).
 * Returns null for external URLs or paths belonging to any other workspace.
 */
export function extractManagedBrandingPath(
  logoUrl: string | null | undefined,
  workspaceId: string
): string | null {
  if (!logoUrl || !workspaceId) return null;
  const marker = `/storage/v1/object/public/invitation-media/`;
  const idx = logoUrl.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = logoUrl.slice(idx + marker.length).split("?")[0] ?? "";
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }

  const expectedPrefix = `tenants/${workspaceId}/branding/`;
  if (!decoded.startsWith(expectedPrefix)) return null;
  const filename = decoded.slice(expectedPrefix.length);
  if (!filename || filename.includes("/") || filename.includes("..")) return null;
  return decoded;
}

