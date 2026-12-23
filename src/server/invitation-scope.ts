import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { UUID_RE } from "@/src/lib/validation/public-inputs";

/** Deterministic UUID seeded by migration 018 for the legacy Agung & Ayu invitation. */
export const LEGACY_INVITATION_ID = "00000000-0000-4000-8000-000000000001";
export const LEGACY_WORKSPACE_ID = "00000000-0000-4000-8000-000000000002";

export type InvitationScopeResult =
  | { ok: true; invitationId: string | null }
  | { ok: false; status: number; error: string };

let cachedLegacyId: string | null | undefined;

export function isMissingRelationError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === "42P01" || err.code === "PGRST205") return true;
  const msg = (err.message ?? "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("could not find the table");
}

/**
 * Resolves the target `invitation_id` for public/admin operations.
 * - Explicit `invitationId` or `slug` must exist (and be `published` when `requirePublished` is true).
 * - When omitted, resolves the legacy root invitation (`is_legacy_root = true`).
 * - Returns `invitationId: null` gracefully if migrations 016–018 have not been applied yet,
 *   preserving 100% backward compatibility while enabling safe `NOT NULL` enforcement in 019+.
 */
import { deriveResellerInvitationLifecycle } from "@/src/modules/reseller/point-helpers";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";

async function checkPublicInvitationAccessible(
  db: SupabaseClient,
  row: {
    id: string;
    status: string;
    workspace_id?: string | null;
    is_legacy_root?: boolean | null;
    expires_at?: string | null;
  }
): Promise<boolean> {
  if (row.status !== "published") return false;
  if (!row.workspace_id || row.is_legacy_root) return true;
  const tenantType = await getWorkspaceTenantType(db, String(row.workspace_id));
  if (tenantType !== "reseller" && tenantType !== "whitelabel") {
    return true;
  }
  const lifecycle = deriveResellerInvitationLifecycle({
    status: String(row.status),
    isLegacyRoot: false,
    expiresAt: row.expires_at ? String(row.expires_at) : null,
  });
  return lifecycle.isPubliclyAccessible;
}

export async function resolveInvitationScope(
  db: SupabaseClient,
  options?: {
    invitationId?: unknown;
    slug?: unknown;
    requirePublished?: boolean;
  }
): Promise<InvitationScopeResult> {
  const rawId = typeof options?.invitationId === "string" ? options.invitationId.trim() : "";
  const rawSlug = typeof options?.slug === "string" ? options.slug.trim().toLowerCase() : "";
  const requirePublished = options?.requirePublished ?? false;

  if (rawId) {
    if (!UUID_RE.test(rawId)) {
      return { ok: false, status: 400, error: "ID undangan tidak valid." };
    }
    let query = db
      .from("invitations")
      .select("id, status, workspace_id, is_legacy_root, expires_at")
      .eq("id", rawId);
    if (requirePublished) query = query.eq("status", "published");
    const { data, error } = await query.maybeSingle();
    if (error) {
      if (isMissingRelationError(error)) return { ok: true, invitationId: null };
      return { ok: false, status: 500, error: "Gagal memverifikasi undangan." };
    }
    if (!data) {
      return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
    }
    if (requirePublished) {
      const accessible = await checkPublicInvitationAccessible(db, data);
      if (!accessible) {
        return { ok: false, status: 404, error: "Masa aktif undangan sudah berakhir." };
      }
    }
    return { ok: true, invitationId: data.id as string };
  }

  if (rawSlug) {
    let query = db
      .from("invitations")
      .select("id, status, workspace_id, is_legacy_root, expires_at")
      .eq("slug", rawSlug);
    if (requirePublished) query = query.eq("status", "published");
    const { data, error } = await query.maybeSingle();
    if (error) {
      if (isMissingRelationError(error)) return { ok: true, invitationId: null };
      return { ok: false, status: 500, error: "Gagal memverifikasi undangan." };
    }
    if (!data) {
      return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
    }
    if (requirePublished) {
      const accessible = await checkPublicInvitationAccessible(db, data);
      if (!accessible) {
        return { ok: false, status: 404, error: "Masa aktif undangan sudah berakhir." };
      }
    }
    return { ok: true, invitationId: data.id as string };
  }

  if (cachedLegacyId) {
    return { ok: true, invitationId: cachedLegacyId };
  }

  const { data, error } = await db
    .from("invitations")
    .select("id")
    .eq("is_legacy_root", true)
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) {
      return { ok: true, invitationId: null };
    }
    return { ok: false, status: 500, error: "Gagal memuat konfigurasi undangan." };
  }

  if (data?.id) {
    cachedLegacyId = data.id as string;
    return { ok: true, invitationId: cachedLegacyId };
  }

  // Fallback before 018 has inserted the legacy row: omit invitation_id rather than failing FK.
  return { ok: true, invitationId: null };
}

/** Reads optional `?invitation=` or `?slug=` query parameter safely. */
export function readInvitationSlugParam(req: Request): string {
  const sp = new URL(req.url).searchParams;
  const raw = sp.get("invitation") ?? sp.get("slug") ?? "";
  return raw.trim().slice(0, 100);
}
