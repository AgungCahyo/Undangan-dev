import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { BRAND_NAME } from "@/src/config/brand";
import { serviceClient } from "./db";

export type TenantType = "personal" | "reseller" | "whitelabel";
export type TenantStatus = "active" | "suspended";

export interface TenantBranding {
  displayName: string;
  logoUrl?: string;
  accentColor?: string;
  hidePlatformBadge: boolean;
}

export interface TenantContext {
  workspaceId: string;
  name: string;
  slug: string;
  tenantType: TenantType;
  status: TenantStatus;
  defaultDomainHostname: string | null;
  branding: TenantBranding;
}

function parseBranding(raw: unknown, fallbackName: string): TenantBranding {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const logoUrl =
    typeof obj.logoUrl === "string" && /^https?:\/\//i.test(obj.logoUrl.trim())
      ? obj.logoUrl.trim()
      : undefined;
  const accentColor =
    typeof obj.accentColor === "string" && /^#[0-9a-f]{6}$/i.test(obj.accentColor.trim())
      ? obj.accentColor.trim()
      : undefined;
  const displayName =
    typeof obj.displayName === "string" && obj.displayName.trim().length > 0
      ? obj.displayName.trim().slice(0, 80)
      : fallbackName || BRAND_NAME;

  return {
    displayName,
    logoUrl,
    accentColor,
    hidePlatformBadge: obj.hidePlatformBadge === true,
  };
}

/**
 * Resolves tenant profile & branding metadata for a workspace.
 * Falls back cleanly to `personal` defaults if migration 026 has not yet been applied.
 */
export async function resolveTenantContext(
  workspaceId: string,
  client?: SupabaseClient
): Promise<TenantContext | null> {
  const db = client ?? serviceClient();
  if (!db) return null;

  const { data: extRow, error: extErr } = await db
    .from("workspaces")
    .select("id, name, slug, tenant_type, status, branding, default_domain_id")
    .eq("id", workspaceId)
    .maybeSingle();

  if (extErr) {
    // Graceful pre-migration 026 fallback using base columns only.
    const { data: baseRow, error: baseErr } = await db
      .from("workspaces")
      .select("id, name, slug")
      .eq("id", workspaceId)
      .maybeSingle();

    if (baseErr || !baseRow) return null;
    return {
      workspaceId: String(baseRow.id),
      name: String(baseRow.name ?? ""),
      slug: String(baseRow.slug ?? ""),
      tenantType: "personal",
      status: "active",
      defaultDomainHostname: null,
      branding: parseBranding({}, BRAND_NAME),
    };
  }

  if (!extRow) return null;

  let defaultDomainHostname: string | null = null;
  if (extRow.default_domain_id) {
    const { data: domRow } = await db
      .from("domains")
      .select("hostname, status")
      .eq("id", extRow.default_domain_id)
      .maybeSingle();
    if (domRow?.status === "active" && domRow.hostname) {
      defaultDomainHostname = String(domRow.hostname);
    }
  }

  const tenantType: TenantType =
    extRow.tenant_type === "reseller" || extRow.tenant_type === "whitelabel"
      ? extRow.tenant_type
      : "personal";
  const status: TenantStatus = extRow.status === "suspended" ? "suspended" : "active";

  return {
    workspaceId: String(extRow.id),
    name: String(extRow.name ?? ""),
    slug: String(extRow.slug ?? ""),
    tenantType,
    status,
    defaultDomainHostname,
    branding: parseBranding(
      extRow.branding,
      tenantType === "personal" ? BRAND_NAME : String(extRow.name ?? BRAND_NAME)
    ),
  };
}
