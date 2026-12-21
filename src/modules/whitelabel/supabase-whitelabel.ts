import "server-only";

import crypto from "node:crypto";
import { resolveTxt } from "node:dns/promises";
import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import { resolveTenantContext, type TenantContext } from "@/src/server/tenant-context";
import {
  buildDomainVerificationRecordName,
  normalizeAndValidateCustomDomain,
} from "@/src/modules/billing/custom-domain";
import {
  TEMPLATE_CATALOG,
  TEMPLATE_KEYS,
  type StarterTemplateKey,
} from "@/src/modules/invitations/templates-catalog";
import {
  applyPartnerTemplateSettings,
  buildDnsTxtVerificationValue,
  extractNormalizedHostname,
  isPlatformHostname,
  isSafeBrandingLogoUrl,
  isValidHexColor,
  matchesDnsTxtVerificationRecord,
  type DomainKind,
  type DomainSslStatus,
  type DomainStatus,
  type PartnerCatalogItem,
  type TenantTemplateSettingRow,
} from "./domain-helpers";

export interface WorkspaceDomainRow {
  id: string;
  hostname: string;
  kind: Exclude<DomainKind, "platform">;
  workspaceId: string;
  isPrimary: boolean;
  status: DomainStatus;
  sslStatus: DomainSslStatus;
  verificationRecordName: string;
  verificationRecordValue: string | null;
  verifiedAt: string | null;
  lastCheckedAt: string | null;
  failureReason: string | null;
  createdAt: string;
}

export interface WorkspaceWhiteLabelData {
  schemaReady: boolean;
  workspaceId: string;
  tenantType: "personal" | "reseller" | "whitelabel";
  branding: {
    displayName: string;
    logoUrl: string;
    accentColor: string;
    hidePlatformBadge: boolean;
  };
  domains: WorkspaceDomainRow[];
  templateSettings: TenantTemplateSettingRow[];
  catalogPreview: PartnerCatalogItem[];
}

export interface ActiveDomainResolution {
  domainId: string;
  hostname: string;
  kind: DomainKind;
  workspaceId: string | null;
  tenant: TenantContext | null;
  catalog: PartnerCatalogItem[];
}

export type WhiteLabelResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

const ALLOWED_TEMPLATE_KEYS = new Set<string>(TEMPLATE_KEYS);

function isMissingColumnOrRelation(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (isMissingRelationError(err)) return true;
  if (err.code === "42703") return true;
  const msg = (err.message ?? "").toLowerCase();
  return msg.includes("does not exist") && (msg.includes("verification_token") || msg.includes("ssl_status"));
}

function mapDomainRow(row: Record<string, unknown>): WorkspaceDomainRow {
  const hostname = String(row.hostname ?? "");
  const token = row.verification_token ? String(row.verification_token) : null;
  const kindRaw = String(row.kind ?? "white_label");
  const kind: Exclude<DomainKind, "platform"> =
    kindRaw === "reseller" || kindRaw === "custom" ? kindRaw : "white_label";
  const statusRaw = String(row.status ?? "pending_verification");
  const status: DomainStatus =
    statusRaw === "active" || statusRaw === "disabled" ? statusRaw : "pending_verification";
  const sslRaw = String(row.ssl_status ?? "pending");
  const sslStatus: DomainSslStatus =
    sslRaw === "active" || sslRaw === "failed" ? sslRaw : "pending";

  return {
    id: String(row.id),
    hostname,
    kind,
    workspaceId: String(row.workspace_id ?? ""),
    isPrimary: row.is_primary === true,
    status,
    sslStatus,
    verificationRecordName: buildDomainVerificationRecordName(hostname),
    verificationRecordValue: token ? buildDnsTxtVerificationValue(token) : null,
    verifiedAt: row.verified_at ? String(row.verified_at) : null,
    lastCheckedAt: row.last_checked_at ? String(row.last_checked_at) : null,
    failureReason: row.failure_reason ? String(row.failure_reason) : null,
    createdAt: String(row.created_at ?? ""),
  };
}

function mapTemplateSetting(row: Record<string, unknown>): TenantTemplateSettingRow | null {
  const key = String(row.template_key ?? "");
  if (!ALLOWED_TEMPLATE_KEYS.has(key)) return null;
  return {
    templateKey: key as StarterTemplateKey,
    isEnabled: row.is_enabled !== false,
    displayOrder: Number(row.display_order ?? 0),
    customLabel: row.custom_label ? String(row.custom_label) : null,
    customPriceIdr:
      row.custom_price_idr === null || row.custom_price_idr === undefined
        ? null
        : Number(row.custom_price_idr),
  };
}

async function requireMembership(
  auth: AuthContext,
  workspaceId: string,
  allowedRoles: readonly string[]
): Promise<{ ok: true; role: string } | { ok: false; status: number; error: string }> {
  const { data, error } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error || !data) {
    return { ok: false, status: 403, error: "Anda tidak memiliki akses ke workspace ini." };
  }
  const role = String(data.role);
  if (!allowedRoles.includes(role)) {
    return { ok: false, status: 403, error: "Hanya pemilik akun bisnis yang dapat mengubah pengaturan ini." };
  }
  return { ok: true, role };
}

export async function getWorkspaceWhiteLabelData(
  auth: AuthContext,
  workspaceId: string
): Promise<WhiteLabelResult<WorkspaceWhiteLabelData>> {
  const mem = await requireMembership(auth, workspaceId, ["owner", "editor", "viewer"]);
  if (!mem.ok) return mem;

  const { data: wsRow, error: wsErr } = await auth.supabase
    .from("workspaces")
    .select("id, name, tenant_type, branding")
    .eq("id", workspaceId)
    .maybeSingle();

  if (wsErr || !wsRow) {
    return { ok: false, status: 404, error: "Workspace tidak ditemukan." };
  }

  const rawBranding =
    wsRow.branding && typeof wsRow.branding === "object"
      ? (wsRow.branding as Record<string, unknown>)
      : {};

  const tenantType =
    wsRow.tenant_type === "reseller" || wsRow.tenant_type === "whitelabel"
      ? wsRow.tenant_type
      : "personal";

  const [domRes, tplRes] = await Promise.all([
    auth.supabase
      .from("domains")
      .select(
        "id, hostname, kind, workspace_id, is_primary, status, ssl_status, verification_token, verified_at, last_checked_at, failure_reason, created_at"
      )
      .eq("workspace_id", workspaceId)
      .neq("kind", "platform")
      .order("created_at", { ascending: false }),
    auth.supabase
      .from("tenant_template_settings")
      .select("template_key, is_enabled, display_order, custom_label, custom_price_idr")
      .eq("workspace_id", workspaceId)
      .order("display_order", { ascending: true }),
  ]);

  const missingSchema =
    isMissingColumnOrRelation(domRes.error) || isMissingColumnOrRelation(tplRes.error);

  const domains = missingSchema
    ? []
    : (domRes.data ?? []).map((r) => mapDomainRow(r as Record<string, unknown>));

  const templateSettings = missingSchema
    ? []
    : (tplRes.data ?? [])
        .map((r) => mapTemplateSetting(r as Record<string, unknown>))
        .filter((x): x is TenantTemplateSettingRow => Boolean(x));

  return {
    ok: true,
    data: {
      schemaReady: !missingSchema,
      workspaceId,
      tenantType,
      branding: {
        displayName: String(rawBranding.displayName ?? wsRow.name ?? ""),
        logoUrl: typeof rawBranding.logoUrl === "string" ? rawBranding.logoUrl : "",
        accentColor: typeof rawBranding.accentColor === "string" ? rawBranding.accentColor : "",
        hidePlatformBadge: rawBranding.hidePlatformBadge === true,
      },
      domains,
      templateSettings,
      catalogPreview: applyPartnerTemplateSettings(TEMPLATE_CATALOG, templateSettings, {
        includeDisabled: true,
      }),
    },
  };
}

export async function registerWorkspaceDomain(
  auth: AuthContext,
  workspaceId: string,
  input: { hostname: string; kind: Exclude<DomainKind, "platform"> }
): Promise<WhiteLabelResult<WorkspaceDomainRow>> {
  const mem = await requireMembership(auth, workspaceId, ["owner"]);
  if (!mem.ok) return mem;

  const validated = normalizeAndValidateCustomDomain(input.hostname);
  if (!validated.ok) {
    return { ok: false, status: 400, error: validated.error };
  }
  if (isPlatformHostname(validated.domain)) {
    return { ok: false, status: 400, error: "Domain platform utama tidak dapat didaftarkan sebagai domain kustom." };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: ws } = await db
    .from("workspaces")
    .select("id, tenant_type, status")
    .eq("id", workspaceId)
    .maybeSingle();

  if (!ws || ws.status === "suspended") {
    return { ok: false, status: 403, error: "Workspace tidak aktif atau tidak ditemukan." };
  }
  if (ws.tenant_type === "personal") {
    return {
      ok: false,
      status: 403,
      error: "Aktifkan profil bisnis terlebih dahulu sebelum mendaftarkan domain kustom.",
    };
  }

  const { data: existing } = await db
    .from("domains")
    .select("id, workspace_id")
    .eq("hostname", validated.domain)
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      status: 409,
      error:
        existing.workspace_id === workspaceId
          ? "Domain ini sudah terdaftar di akun Anda."
          : "Domain ini sudah digunakan oleh akun lain.",
    };
  }

  const verificationToken = crypto.randomBytes(24).toString("hex");
  const { data, error } = await db
    .from("domains")
    .insert({
      hostname: validated.domain,
      kind: input.kind,
      workspace_id: workspaceId,
      is_primary: false,
      status: "pending_verification",
      ssl_status: "pending",
      verification_token: verificationToken,
      failure_reason: null,
    })
    .select(
      "id, hostname, kind, workspace_id, is_primary, status, ssl_status, verification_token, verified_at, last_checked_at, failure_reason, created_at"
    )
    .single();

  if (error || !data) {
    if (isMissingColumnOrRelation(error)) {
      return { ok: false, status: 503, error: "Skema domain white-label belum aktif. Jalankan migrasi 028." };
    }
    if (error?.code === "23505") {
      return { ok: false, status: 409, error: "Domain ini sudah terdaftar." };
    }
    return { ok: false, status: 500, error: "Gagal mendaftarkan domain kustom." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: auth.user.id,
      workspace_id: workspaceId,
      action: "domain.registered",
      target_type: "domain",
      target_id: String(data.id),
      diff: { hostname: validated.domain, kind: input.kind },
    })
    .then(() => undefined, () => undefined);

  return { ok: true, data: mapDomainRow(data as Record<string, unknown>) };
}

export async function verifyWorkspaceDomainDns(
  auth: AuthContext,
  workspaceId: string,
  domainId: string
): Promise<WhiteLabelResult<WorkspaceDomainRow>> {
  const mem = await requireMembership(auth, workspaceId, ["owner"]);
  if (!mem.ok) return mem;

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: dom, error: domErr } = await db
    .from("domains")
    .select("id, hostname, kind, workspace_id, status, verification_token")
    .eq("id", domainId)
    .eq("workspace_id", workspaceId)
    .neq("kind", "platform")
    .maybeSingle();

  if (domErr || !dom) {
    if (isMissingColumnOrRelation(domErr)) {
      return { ok: false, status: 503, error: "Skema domain white-label belum aktif. Jalankan migrasi 028." };
    }
    return { ok: false, status: 404, error: "Domain tidak ditemukan di workspace ini." };
  }

  const hostname = String(dom.hostname);
  const token = dom.verification_token ? String(dom.verification_token) : "";
  if (token.length < 16) {
    return { ok: false, status: 400, error: "Token verifikasi domain tidak tersedia." };
  }

  const recordName = buildDomainVerificationRecordName(hostname);
  const checkedAt = new Date().toISOString();
  let matched = false;
  let failureReason: string | null = null;

  try {
    const records = await resolveTxt(recordName);
    matched = matchesDnsTxtVerificationRecord(records, token);
    if (!matched) {
      failureReason = `Record TXT ditemukan di ${recordName}, tetapi nilainya belum cocok.`;
    }
  } catch (err) {
    const code = (err as { code?: string })?.code ?? "";
    if (code === "ENOTFOUND" || code === "ENODATA") {
      failureReason = `Record TXT belum terdeteksi di ${recordName}. Tunggu propagasi DNS lalu coba lagi.`;
    } else {
      failureReason = `Gagal memeriksa DNS saat ini. Silakan coba beberapa menit lagi.`;
    }
  }

  const updates = matched
    ? {
        status: "active" as const,
        verified_at: checkedAt,
        last_checked_at: checkedAt,
        failure_reason: null,
        updated_at: checkedAt,
      }
    : {
        last_checked_at: checkedAt,
        failure_reason: failureReason,
        updated_at: checkedAt,
      };

  const { data: updated, error: updErr } = await db
    .from("domains")
    .update(updates)
    .eq("id", domainId)
    .eq("workspace_id", workspaceId)
    .select(
      "id, hostname, kind, workspace_id, is_primary, status, ssl_status, verification_token, verified_at, last_checked_at, failure_reason, created_at"
    )
    .single();

  if (updErr || !updated) {
    return { ok: false, status: 500, error: "Gagal menyimpan hasil verifikasi DNS." };
  }

  if (matched) {
    await db
      .from("workspaces")
      .update({ default_domain_id: domainId, updated_at: checkedAt })
      .eq("id", workspaceId)
      .is("default_domain_id", null)
      .then(() => undefined, () => undefined);

    await db
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: workspaceId,
        action: "domain.verified",
        target_type: "domain",
        target_id: domainId,
        diff: { hostname },
      })
      .then(() => undefined, () => undefined);
  }

  return { ok: true, data: mapDomainRow(updated as Record<string, unknown>) };
}

export async function deleteWorkspaceDomain(
  auth: AuthContext,
  workspaceId: string,
  domainId: string
): Promise<WhiteLabelResult<{ id: string; deleted: true }>> {
  const mem = await requireMembership(auth, workspaceId, ["owner"]);
  if (!mem.ok) return mem;

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  await db
    .from("workspaces")
    .update({ default_domain_id: null, updated_at: new Date().toISOString() })
    .eq("id", workspaceId)
    .eq("default_domain_id", domainId);

  const { data, error } = await db
    .from("domains")
    .delete()
    .eq("id", domainId)
    .eq("workspace_id", workspaceId)
    .neq("kind", "platform")
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, status: 404, error: "Domain tidak ditemukan di workspace ini." };
  }

  return { ok: true, data: { id: domainId, deleted: true } };
}

export async function updateWorkspaceBranding(
  auth: AuthContext,
  workspaceId: string,
  input: {
    displayName: string;
    logoUrl?: string;
    accentColor?: string;
    hidePlatformBadge?: boolean;
  }
): Promise<WhiteLabelResult<{ displayName: string; logoUrl: string; accentColor: string; hidePlatformBadge: boolean }>> {
  const mem = await requireMembership(auth, workspaceId, ["owner"]);
  if (!mem.ok) return mem;

  const logoUrl = input.logoUrl?.trim() ?? "";
  const accentColor = input.accentColor?.trim() ?? "";
  if (!isSafeBrandingLogoUrl(logoUrl)) {
    return { ok: false, status: 400, error: "URL logo harus menggunakan http:// atau https://." };
  }
  if (!isValidHexColor(accentColor)) {
    return { ok: false, status: 400, error: "Warna aksen harus berformat hex #RRGGBB." };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: ws } = await db
    .from("workspaces")
    .select("id, tenant_type, status")
    .eq("id", workspaceId)
    .maybeSingle();

  if (!ws || ws.status === "suspended") {
    return { ok: false, status: 403, error: "Workspace tidak aktif." };
  }

  const hidePlatformBadge =
    ws.tenant_type === "whitelabel" ? Boolean(input.hidePlatformBadge) : false;

  const branding = {
    displayName: input.displayName.trim().slice(0, 80),
    ...(logoUrl ? { logoUrl } : {}),
    ...(accentColor ? { accentColor } : {}),
    hidePlatformBadge,
  };

  const { error } = await db
    .from("workspaces")
    .update({ branding, updated_at: new Date().toISOString() })
    .eq("id", workspaceId);

  if (error) {
    return { ok: false, status: 500, error: "Gagal menyimpan identitas merek." };
  }

  return {
    ok: true,
    data: {
      displayName: branding.displayName,
      logoUrl,
      accentColor,
      hidePlatformBadge,
    },
  };
}

export async function saveTenantTemplateSettings(
  auth: AuthContext,
  workspaceId: string,
  items: readonly TenantTemplateSettingRow[]
): Promise<WhiteLabelResult<TenantTemplateSettingRow[]>> {
  const mem = await requireMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const now = new Date().toISOString();
  const payload = items
    .filter((it) => ALLOWED_TEMPLATE_KEYS.has(it.templateKey))
    .map((it, idx) => ({
      workspace_id: workspaceId,
      template_key: it.templateKey,
      is_enabled: Boolean(it.isEnabled),
      display_order: Math.max(0, Math.min(1000, Math.round(it.displayOrder ?? idx))),
      custom_label: it.customLabel?.trim().slice(0, 80) || null,
      custom_price_idr:
        typeof it.customPriceIdr === "number" && Number.isFinite(it.customPriceIdr)
          ? Math.max(0, Math.round(it.customPriceIdr))
          : null,
      updated_at: now,
    }));

  if (payload.length === 0) {
    return { ok: false, status: 400, error: "Tidak ada pengaturan desain valid untuk disimpan." };
  }

  const { error } = await auth.supabase
    .from("tenant_template_settings")
    .upsert(payload, { onConflict: "workspace_id,template_key" });

  if (error) {
    if (isMissingColumnOrRelation(error)) {
      return { ok: false, status: 503, error: "Skema katalog white-label belum aktif. Jalankan migrasi 028." };
    }
    return { ok: false, status: 500, error: "Gagal menyimpan pengaturan katalog desain." };
  }

  const saved = payload.map((p) => ({
    templateKey: p.template_key as StarterTemplateKey,
    isEnabled: p.is_enabled,
    displayOrder: p.display_order,
    customLabel: p.custom_label,
    customPriceIdr: p.custom_price_idr,
  }));

  return { ok: true, data: saved };
}

/**
 * Resolves an incoming Host / X-Forwarded-Host header to an active tenant domain.
 * Unknown, pending, or disabled domains always return `null` so tenants never leak across domains.
 */
export async function resolveActiveDomainByHostname(
  rawHostHeader: string | null | undefined
): Promise<ActiveDomainResolution | null> {
  const hostname = extractNormalizedHostname(rawHostHeader);
  if (!hostname || isPlatformHostname(hostname)) return null;

  const db = serviceClient();
  if (!db) return null;

  const { data: dom, error } = await db
    .from("domains")
    .select("id, hostname, kind, workspace_id, status")
    .eq("hostname", hostname)
    .eq("status", "active")
    .maybeSingle();

  if (error || !dom) return null;

  const kindRaw = String(dom.kind ?? "white_label");
  const kind: DomainKind =
    kindRaw === "platform" || kindRaw === "reseller" || kindRaw === "custom"
      ? kindRaw
      : "white_label";
  const workspaceId = dom.workspace_id ? String(dom.workspace_id) : null;
  if (!workspaceId) {
    return {
      domainId: String(dom.id),
      hostname,
      kind,
      workspaceId: null,
      tenant: null,
      catalog: applyPartnerTemplateSettings(TEMPLATE_CATALOG, []),
    };
  }

  const tenant = await resolveTenantContext(workspaceId, db);
  if (!tenant || tenant.status === "suspended") return null;

  const { data: settingRows } = await db
    .from("tenant_template_settings")
    .select("template_key, is_enabled, display_order, custom_label, custom_price_idr")
    .eq("workspace_id", workspaceId)
    .order("display_order", { ascending: true });

  const settings = (settingRows ?? [])
    .map((r) => mapTemplateSetting(r as Record<string, unknown>))
    .filter((x): x is TenantTemplateSettingRow => Boolean(x));

  return {
    domainId: String(dom.id),
    hostname,
    kind,
    workspaceId,
    tenant,
    catalog: applyPartnerTemplateSettings(TEMPLATE_CATALOG, settings),
  };
}
