import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import { syncEventBasedShareLinkExpiries } from "@/src/modules/reseller/sync-link-expiry";
import {
  validateInvitationDocument,
  type InvitationDocumentV1,
} from "./schema";
import {
  buildSlugBaseFromCouple,
  buildStarterInvitationDocument,
  deriveInvitationTitle,
  INVITATION_SLUG_RE,
  normalizeInvitationSlug,
  validateInvitationSlug,
  type StarterTemplateKey,
} from "./starter";
import { evaluatePublicationReadiness } from "./readiness";

import {
  getInvitationEntitlements,
} from "@/src/modules/billing/supabase-billing";
import { applyEntitlementsForPublicRender } from "@/src/modules/billing/premium-features";
import type { EntitlementsMap } from "@/src/modules/billing/packages-catalog";
import {
  evaluatePublicationLifecycle,
  isPublicationExpiryEnforced,
} from "@/src/modules/billing/publication-lifecycle";
import {
  deriveResellerInvitationLifecycle,
  resolveResellerEffectiveEntitlements,
} from "@/src/modules/reseller/point-helpers";
import {
  getWorkspaceTenantType,
  type WorkspaceTenantType,
} from "@/src/server/workspace-tenant";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  role: string;
  tenantType?: WorkspaceTenantType;
  status?: "active" | "suspended";
}

export interface DashboardInvitationSummary {
  id: string;
  workspaceId: string;
  slug: string;
  title: string;
  status: "draft" | "published" | "archived" | "suspended";
  isLegacyRoot: boolean;
  primaryEventDate: string | null;
  eventTimezone: string;
  draftRevisionId: string | null;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  expiresAt?: string | null;
  graceEndsAt?: string | null;
  firstPublishedAt?: string | null;
  renewalCount?: number;
  updatedAt: string;
  hasUnpublishedChanges: boolean;
}

export interface RevisionSummary {
  id: string;
  revisionNumber: number;
  kind: "autosave" | "checkpoint" | "published" | "template_fork";
  createdAt: string;
}

export interface DashboardInvitationDetail {
  invitation: DashboardInvitationSummary;
  draftDocument: InvitationDocumentV1;
  publishedDocument: InvitationDocumentV1 | null;
  revisions: RevisionSummary[];
  role: string;
  entitlements: EntitlementsMap;
}

export type RepoMutationResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; details?: string[] };

/**
 * Reads ONLY the published snapshot (`status = 'published'` + `published_revision_id`)
 * for `/i/[slug]`. Uses serviceClient because migration 020 removes direct `anon`
 * SELECT on `invitations`, while strictly guaranteeing drafts never leak publicly.
 * Applies active workspace entitlements non-destructively at render time.
 */
export async function getPublishedInvitationDocumentFromDb(slug: string): Promise<{
  id: string;
  workspaceId: string;
  slug: string;
  document: InvitationDocumentV1;
  photoBoothEntitled: boolean;
  photoWallEntitled: boolean;
} | null> {
  const normalized = slug.trim().toLowerCase();
  if (!INVITATION_SLUG_RE.test(normalized)) return null;

  const db = serviceClient();
  if (!db) return null;

  let { data: inv, error: invErr } = await db
    .from("invitations")
    .select("id, workspace_id, is_legacy_root, slug, status, published_revision_id, expires_at, grace_ends_at")
    .eq("slug", normalized)
    .eq("status", "published")
    .maybeSingle();

  if (isMissingLifecycleColumnError(invErr)) {
    const fallback = await db
      .from("invitations")
      .select("id, workspace_id, is_legacy_root, slug, status, published_revision_id")
      .eq("slug", normalized)
      .eq("status", "published")
      .maybeSingle();
    inv = fallback.data as typeof inv;
    invErr = fallback.error;
  }

  if (invErr) {
    if (!isMissingRelationError(invErr)) {
      console.warn("Failed loading published invitation:", invErr.message);
    }
    return null;
  }

  if (!inv?.published_revision_id) return null;

  const tenantType = await getWorkspaceTenantType(db, String(inv.workspace_id));
  const isResellerTenant =
    (tenantType === "reseller" || tenantType === "whitelabel") && !inv.is_legacy_root;

  if (isResellerTenant) {
    const resellerLifecycle = deriveResellerInvitationLifecycle({
      status: String(inv.status),
      isLegacyRoot: false,
      expiresAt: inv.expires_at ? String(inv.expires_at) : null,
    });
    if (!resellerLifecycle.isPubliclyAccessible) return null;
  } else if (isPublicationExpiryEnforced()) {
    const lifecycle = evaluatePublicationLifecycle({
      status: String(inv.status),
      isLegacyRoot: Boolean(inv.is_legacy_root),
      expiresAt: inv.expires_at ? String(inv.expires_at) : null,
      graceEndsAt: inv.grace_ends_at ? String(inv.grace_ends_at) : null,
    });
    if (!lifecycle.isPubliclyAccessible) return null;
  }

  const { data: rev, error: revErr } = await db
    .from("invitation_revisions")
    .select("document")
    .eq("id", inv.published_revision_id)
    .eq("invitation_id", inv.id)
    .maybeSingle();

  if (revErr || !rev?.document) return null;

  const validated = validateInvitationDocument(rev.document);
  if (!validated.ok) return null;

  const entRes = await getInvitationEntitlements(db, String(inv.id), String(inv.workspace_id), {
    isLegacyRoot: Boolean(inv.is_legacy_root),
  });

  const effectiveEntitlements = isResellerTenant
    ? resolveResellerEffectiveEntitlements(entRes.effective)
    : entRes.effective;

  return {
    id: inv.id as string,
    workspaceId: String(inv.workspace_id),
    slug: inv.slug as string,
    document: applyEntitlementsForPublicRender(validated.document, effectiveEntitlements),
    photoBoothEntitled: Boolean(effectiveEntitlements.photoBooth),
    photoWallEntitled: Boolean(effectiveEntitlements.photoWall),
  };
}

/**
 * Resolves a historical published slug stored in `slug_redirects` (migration 025)
 * to the invitation's current published slug. Returns `null` for drafts, archived
 * invitations, self-loops, or unknown slugs.
 */
export async function getSlugRedirectTargetFromDb(slug: string): Promise<string | null> {
  const normalized = slug.trim().toLowerCase();
  if (!INVITATION_SLUG_RE.test(normalized)) return null;

  const db = serviceClient();
  if (!db) return null;

  const { data: redir, error: redirErr } = await db
    .from("slug_redirects")
    .select("invitation_id")
    .eq("old_slug", normalized)
    .is("domain_id", null)
    .maybeSingle();

  if (redirErr) {
    if (!isMissingRelationError(redirErr)) {
      console.warn("Failed loading slug redirect:", redirErr.message);
    }
    return null;
  }

  if (!redir?.invitation_id) return null;

  const { data: inv, error: invErr } = await db
    .from("invitations")
    .select("slug, status, workspace_id, is_legacy_root, expires_at")
    .eq("id", redir.invitation_id)
    .eq("status", "published")
    .maybeSingle();

  if (invErr || !inv?.slug) return null;

  if (inv.workspace_id && !inv.is_legacy_root) {
    const tenantType = await getWorkspaceTenantType(db, String(inv.workspace_id));
    if (tenantType === "reseller" || tenantType === "whitelabel") {
      const lifecycle = deriveResellerInvitationLifecycle({
        status: String(inv.status),
        isLegacyRoot: false,
        expiresAt: inv.expires_at ? String(inv.expires_at) : null,
      });
      if (!lifecycle.isPubliclyAccessible) return null;
    }
  }

  const targetSlug = String(inv.slug).trim().toLowerCase();
  if (!targetSlug || targetSlug === normalized || !INVITATION_SLUG_RE.test(targetSlug)) {
    return null;
  }

  return targetSlug;
}

/**
 * Ensures the signed-in user has a `profiles` row and at least one personal workspace.
 * Uses `serviceClient()` strictly after `auth.user` has been verified on the server,
 * because migration 020 intentionally disallows direct client INSERT on `profiles`/`workspaces`.
 */
export async function ensurePersonalWorkspaceForUser(
  auth: AuthContext
): Promise<RepoMutationResult<WorkspaceSummary[]>> {
  const { data: existingMembers, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", auth.user.id);

  if (memErr) {
    if (isMissingRelationError(memErr)) {
      return {
        ok: false,
        status: 503,
        error: "Skema multi-tenant (migrasi 016–020) belum aktif di database.",
      };
    }
    return { ok: false, status: 500, error: "Gagal memuat workspace pengguna." };
  }

  if (existingMembers && existingMembers.length > 0) {
    const wsIds = existingMembers.map((m) => m.workspace_id as string);
    const { data: workspaces, error: wsErr } = await auth.supabase
      .from("workspaces")
      .select("id, name, slug, tenant_type, status, created_at")
      .in("id", wsIds)
      .order("created_at", { ascending: true });

    if (wsErr) {
      return { ok: false, status: 500, error: "Gagal memuat detail workspace." };
    }

    const roleById = new Map(existingMembers.map((m) => [m.workspace_id as string, m.role as string]));
    const mapped = (workspaces ?? []).map((ws) => {
      const rawType = String(ws.tenant_type ?? "personal");
      const tenantType: WorkspaceTenantType =
        rawType === "reseller" || rawType === "whitelabel" ? rawType : "personal";
      return {
        id: ws.id as string,
        name: ws.name as string,
        slug: ws.slug as string,
        role: roleById.get(ws.id as string) ?? "viewer",
        tenantType,
        status: (ws.status === "suspended" ? "suspended" : "active") as "active" | "suspended",
      };
    });

    // Deterministic order: personal workspaces first, then reseller/whitelabel.
    mapped.sort((a, b) => {
      const aRank = a.tenantType === "personal" ? 0 : 1;
      const bRank = b.tenantType === "personal" ? 0 : 1;
      return aRank - bRank;
    });

    return {
      ok: true,
      data: mapped,
    };
  }

  const adminDb = serviceClient();
  if (!adminDb) {
    return { ok: false, status: 503, error: "Konfigurasi server database belum lengkap." };
  }

  const emailName = auth.user.email?.split("@")[0]?.trim() || "Pengguna";
  const rawMetaFullName =
    typeof auth.user.user_metadata?.full_name === "string"
      ? auth.user.user_metadata.full_name.trim()
      : "";
  const rawMetaName =
    typeof auth.user.user_metadata?.name === "string"
      ? auth.user.user_metadata.name.trim()
      : "";
  const displayName = (rawMetaFullName || rawMetaName || emailName).slice(0, 100);

  const { data: existingProfile } = await adminDb
    .from("profiles")
    .select("id")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (!existingProfile) {
    const { error: profErr } = await adminDb.from("profiles").upsert(
      {
        id: auth.user.id,
        full_name: displayName,
        platform_role: "user",
      },
      { onConflict: "id", ignoreDuplicates: true }
    );
    if (profErr) {
      return { ok: false, status: 500, error: "Gagal menyiapkan profil pengguna." };
    }
  }

  const slugBase = `ws-${auth.user.id.replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase()}`;

  // Recover cleanly if a previous attempt created the workspace before inserting membership.
  let workspaceRow: { id: string; name: string; slug: string } | null = null;

  const { data: existingWs } = await adminDb
    .from("workspaces")
    .select("id, name, slug, owner_id")
    .or(`owner_id.eq.${auth.user.id},slug.eq.${slugBase}`)
    .limit(1)
    .maybeSingle();

  if (existingWs && existingWs.owner_id === auth.user.id) {
    workspaceRow = {
      id: existingWs.id as string,
      name: existingWs.name as string,
      slug: existingWs.slug as string,
    };
  } else {
    const { data: createdWs, error: createWsErr } = await adminDb
      .from("workspaces")
      .insert({
        owner_id: auth.user.id,
        name: displayName,
        slug: slugBase,
      })
      .select("id, name, slug")
      .single();

    if (createWsErr || !createdWs) {
      // Handle concurrent insert race cleanly by re-reading the owner's workspace.
      if (createWsErr?.code === "23505") {
        const { data: racedWs } = await adminDb
          .from("workspaces")
          .select("id, name, slug")
          .eq("owner_id", auth.user.id)
          .limit(1)
          .maybeSingle();
        if (racedWs) {
          workspaceRow = {
            id: racedWs.id as string,
            name: racedWs.name as string,
            slug: racedWs.slug as string,
          };
        }
      }
      if (!workspaceRow) {
        return { ok: false, status: 500, error: "Gagal membuat workspace awal." };
      }
    } else {
      workspaceRow = {
        id: createdWs.id as string,
        name: createdWs.name as string,
        slug: createdWs.slug as string,
      };
    }
  }

  const { error: memberErr } = await adminDb.from("workspace_members").upsert(
    {
      workspace_id: workspaceRow.id,
      user_id: auth.user.id,
      role: "owner",
    },
    { onConflict: "workspace_id,user_id", ignoreDuplicates: true }
  );

  if (memberErr) {
    return { ok: false, status: 500, error: "Gagal menetapkan keanggotaan workspace." };
  }

  return {
    ok: true,
    data: [
      {
        id: workspaceRow.id,
        name: workspaceRow.name,
        slug: workspaceRow.slug,
        role: "owner",
      },
    ],
  };
}

const INVITATION_SUMMARY_BASE_SELECT =
  "id, workspace_id, slug, title, status, is_legacy_root, primary_event_date, event_timezone, draft_revision_id, published_revision_id, published_at, updated_at";

const INVITATION_SUMMARY_EXTENDED_SELECT =
  "id, workspace_id, slug, title, status, is_legacy_root, primary_event_date, event_timezone, draft_revision_id, published_revision_id, published_at, expires_at, grace_ends_at, first_published_at, renewal_count, updated_at";

function isMissingLifecycleColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    /first_published_at|grace_ends_at|expires_at|renewal_count/.test(error.message ?? "")
  );
}

function mapInvitationRow(row: Record<string, unknown>): DashboardInvitationSummary {
  const draftRev = (row.draft_revision_id as string | null) ?? null;
  const pubRev = (row.published_revision_id as string | null) ?? null;
  return {
    id: row.id as string,
    workspaceId: row.workspace_id as string,
    slug: row.slug as string,
    title: row.title as string,
    status: row.status as DashboardInvitationSummary["status"],
    isLegacyRoot: Boolean(row.is_legacy_root),
    primaryEventDate: (row.primary_event_date as string | null) ?? null,
    eventTimezone: (row.event_timezone as string) || "Asia/Jakarta",
    draftRevisionId: draftRev,
    publishedRevisionId: pubRev,
    publishedAt: (row.published_at as string | null) ?? null,
    expiresAt: (row.expires_at as string | null) ?? null,
    graceEndsAt: (row.grace_ends_at as string | null) ?? null,
    firstPublishedAt: (row.first_published_at as string | null) ?? null,
    renewalCount:
      typeof row.renewal_count === "number" ? Number(row.renewal_count) : undefined,
    updatedAt: row.updated_at as string,
    hasUnpublishedChanges: Boolean(draftRev && pubRev && draftRev !== pubRev),
  };
}

/** Lists invitations visible to the current signed-in user via RLS. */
export async function listUserInvitations(
  supabase: SupabaseClient
): Promise<RepoMutationResult<DashboardInvitationSummary[]>> {
  let { data, error } = await supabase
    .from("invitations")
    .select(INVITATION_SUMMARY_EXTENDED_SELECT)
    .order("updated_at", { ascending: false });

  if (isMissingLifecycleColumnError(error)) {
    const fallback = await supabase
      .from("invitations")
      .select(INVITATION_SUMMARY_BASE_SELECT)
      .order("updated_at", { ascending: false });
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    if (isMissingRelationError(error)) {
      return {
        ok: false,
        status: 503,
        error: "Skema multi-tenant (migrasi 016–020) belum aktif di database.",
      };
    }
    return { ok: false, status: 500, error: "Gagal memuat daftar undangan." };
  }

  return {
    ok: true,
    data: (data ?? []).map((row) => mapInvitationRow(row as Record<string, unknown>)),
  };
}

async function fetchRevisionDocument(
  supabase: SupabaseClient,
  invitationId: string,
  revisionId: string | null
): Promise<InvitationDocumentV1 | null> {
  if (!revisionId) return null;
  const { data, error } = await supabase
    .from("invitation_revisions")
    .select("document")
    .eq("id", revisionId)
    .eq("invitation_id", invitationId)
    .maybeSingle();

  if (error || !data?.document) return null;
  const validated = validateInvitationDocument(data.document);
  return validated.ok ? validated.document : null;
}

export async function getDraftDocumentsByInvitationIds(
  supabase: SupabaseClient,
  invitations: ReadonlyArray<{ id: string; draftRevisionId: string | null }>
): Promise<Record<string, InvitationDocumentV1>> {
  const entries = await Promise.all(
    invitations.map(async (inv) => {
      if (!inv.draftRevisionId) return null;
      const doc = await fetchRevisionDocument(supabase, inv.id, inv.draftRevisionId);
      return doc ? ([inv.id, doc] as const) : null;
    })
  );
  return Object.fromEntries(entries.filter((e): e is readonly [string, InvitationDocumentV1] => e !== null));
}

/** Loads invitation detail, current draft document, published snapshot, and revision list via RLS. */
export async function getUserInvitationDetail(
  auth: AuthContext,
  invitationId: string,
  role: string
): Promise<RepoMutationResult<DashboardInvitationDetail>> {
  let { data: inv, error: invErr } = await auth.supabase
    .from("invitations")
    .select(INVITATION_SUMMARY_EXTENDED_SELECT)
    .eq("id", invitationId)
    .maybeSingle();

  if (isMissingLifecycleColumnError(invErr)) {
    const fallback = await auth.supabase
      .from("invitations")
      .select(INVITATION_SUMMARY_BASE_SELECT)
      .eq("id", invitationId)
      .maybeSingle();
    inv = fallback.data as typeof inv;
    invErr = fallback.error;
  }

  if (invErr || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
  }

  const summary = mapInvitationRow(inv as Record<string, unknown>);

  const { data: revs, error: revsErr } = await auth.supabase
    .from("invitation_revisions")
    .select("id, revision_number, kind, created_at")
    .eq("invitation_id", invitationId)
    .order("revision_number", { ascending: false })
    .limit(25);

  if (revsErr) {
    return { ok: false, status: 500, error: "Gagal memuat riwayat revisi undangan." };
  }

  const draftRevId = summary.draftRevisionId ?? (revs?.[0]?.id as string | undefined) ?? null;
  const [draftDoc, publishedDoc, entRes, tenantType] = await Promise.all([
    fetchRevisionDocument(auth.supabase, invitationId, draftRevId),
    fetchRevisionDocument(auth.supabase, invitationId, summary.publishedRevisionId),
    getInvitationEntitlements(auth.supabase, summary.id, summary.workspaceId, {
      isLegacyRoot: summary.isLegacyRoot,
    }),
    getWorkspaceTenantType(auth.supabase, summary.workspaceId),
  ]);

  if (!draftDoc) {
    return {
      ok: false,
      status: 500,
      error: "Dokumen draft undangan tidak tersedia atau tidak valid.",
    };
  }

  const isResellerTenant =
    (tenantType === "reseller" || tenantType === "whitelabel") && !summary.isLegacyRoot;
  const effectiveEntitlements = isResellerTenant
    ? resolveResellerEffectiveEntitlements(entRes.effective)
    : entRes.effective;

  return {
    ok: true,
    data: {
      invitation: summary,
      draftDocument: draftDoc,
      publishedDocument: publishedDoc,
      revisions: (revs ?? []).map((r) => ({
        id: r.id as string,
        revisionNumber: r.revision_number as number,
        kind: r.kind as RevisionSummary["kind"],
        createdAt: r.created_at as string,
      })),
      role,
      entitlements: effectiveEntitlements,
    },
  };
}

/** Creates a brand-new draft invitation from a starter template in the user's workspace. */
export async function createWorkspaceInvitation(
  auth: AuthContext,
  input: {
    workspaceId: string;
    slug: string;
    title: string;
    starterKey: StarterTemplateKey;
    brideName?: string;
    groomName?: string;
    weddingDate?: string;
  }
): Promise<RepoMutationResult<DashboardInvitationSummary>> {
  const slugCheck = validateInvitationSlug(input.slug);
  if (!slugCheck.ok) {
    return {
      ok: false,
      status: 400,
      error: slugCheck.error,
    };
  }
  const slug = slugCheck.slug;

  const { data: membership } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", input.workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!membership || !["owner", "editor"].includes(membership.role as string)) {
    return { ok: false, status: 403, error: "Anda tidak memiliki izin membuat undangan di workspace ini." };
  }

  // Prefer live versioned template row when migration 021 is applied & seeded;
  // fall back cleanly to built-in curated catalog otherwise.
  let templateId: string | null = null;
  let templateVersionId: string | null = null;
  let baseDocument: InvitationDocumentV1 | undefined;

  const { data: tplRow, error: tplErr } = await auth.supabase
    .from("templates")
    .select("id, active_version_id")
    .eq("slug", input.starterKey)
    .eq("status", "published")
    .maybeSingle();

  if (!tplErr && tplRow?.id && tplRow.active_version_id) {
    const { data: verRow } = await auth.supabase
      .from("template_versions")
      .select("document")
      .eq("id", tplRow.active_version_id)
      .eq("template_id", tplRow.id)
      .maybeSingle();

    const parsedTplDoc = verRow?.document
      ? validateInvitationDocument(verRow.document)
      : null;
    if (parsedTplDoc?.ok) {
      templateId = tplRow.id as string;
      templateVersionId = tplRow.active_version_id as string;
      baseDocument = parsedTplDoc.document;
    }
  }

  const tenantType = await getWorkspaceTenantType(auth.supabase, input.workspaceId);
  const doc = buildStarterInvitationDocument({
    starterKey: input.starterKey,
    title: input.title,
    brideName: input.brideName,
    groomName: input.groomName,
    weddingDate: input.weddingDate,
    baseDocument,
    isPersonal: !isApprovedResellerTenantType(tenantType),
  });

  const { data: inv, error: invErr } = await auth.supabase
    .from("invitations")
    .insert({
      workspace_id: input.workspaceId,
      slug,
      status: "draft",
      is_legacy_root: false,
      title: doc.meta.title,
      event_timezone: doc.wedding.timezone,
      primary_event_date: doc.wedding.date || null,
      template_id: templateId,
      template_version_id: templateVersionId,
    })
    .select(
      "id, workspace_id, slug, title, status, is_legacy_root, primary_event_date, event_timezone, draft_revision_id, published_revision_id, published_at, updated_at"
    )
    .single();

  if (invErr || !inv) {
    if (invErr?.code === "23505") {
      return { ok: false, status: 409, error: `Slug "${slug}" sudah digunakan.` };
    }
    return { ok: false, status: 500, error: "Gagal membuat undangan baru." };
  }

  const { data: rev, error: revErr } = await auth.supabase
    .from("invitation_revisions")
    .insert({
      invitation_id: inv.id,
      revision_number: 1,
      schema_version: doc.schemaVersion,
      document: doc,
      kind: "template_fork",
      created_by: auth.user.id,
    })
    .select("id")
    .single();

  if (revErr || !rev) {
    await auth.supabase.from("invitations").delete().eq("id", inv.id);
    return { ok: false, status: 500, error: "Gagal menyimpan revisi awal undangan." };
  }

  const { data: updatedInv, error: updErr } = await auth.supabase
    .from("invitations")
    .update({ draft_revision_id: rev.id, updated_at: new Date().toISOString() })
    .eq("id", inv.id)
    .select(
      "id, workspace_id, slug, title, status, is_legacy_root, primary_event_date, event_timezone, draft_revision_id, published_revision_id, published_at, updated_at"
    )
    .single();

  if (updErr || !updatedInv) {
    await auth.supabase.from("invitations").delete().eq("id", inv.id);
    return { ok: false, status: 500, error: "Gagal menautkan revisi draft awal." };
  }

  return { ok: true, data: mapInvitationRow(updatedInv as Record<string, unknown>) };
}

/**
 * Creates a draft invitation with server-generated title & slug, relying on the
 * DB unique constraint (`invitations_slug_key` / 23505 -> 409) with bounded retries
 * rather than client-side checks. Never retries non-409 failures.
 */
export async function createWorkspaceInvitationWithAutoSlug(
  auth: AuthContext,
  input: {
    workspaceId: string;
    starterKey: StarterTemplateKey;
    brideName: string;
    groomName: string;
    weddingDate?: string;
  },
  options?: {
    maxAttempts?: number;
    suffixGenerator?: () => string;
    createFn?: typeof createWorkspaceInvitation;
  }
): Promise<RepoMutationResult<DashboardInvitationSummary>> {
  const title = deriveInvitationTitle(input.brideName, input.groomName);
  const baseSlug = buildSlugBaseFromCouple(input.brideName, input.groomName);
  const maxAttempts = Math.max(1, Math.min(options?.maxAttempts ?? 6, 10));
  const suffixGenerator =
    options?.suffixGenerator ?? (() => randomBytes(2).toString("hex"));
  const createFn = options?.createFn ?? createWorkspaceInvitation;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidateSlug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${suffixGenerator().toLowerCase().replace(/[^a-z0-9]/g, "")}`;

    const res = await createFn(auth, {
      workspaceId: input.workspaceId,
      slug: candidateSlug,
      title,
      starterKey: input.starterKey,
      brideName: input.brideName,
      groomName: input.groomName,
      weddingDate: input.weddingDate,
    });

    if (res.ok) return res;
    if (res.status !== 409) return res;
  }

  return {
    ok: false,
    status: 409,
    error: "Maaf, undangan belum berhasil dibuat karena terjadi bentrok data. Silakan coba lagi.",
  };
}

/**
 * Resolves relational `template_id` / `template_version_id` from a document's pinned
 * `template: { id, version }` without ever blocking saves/publishes if the catalog
 * table or migration 046 columns are absent in an environment.
 */
async function resolveTemplateDbVersionIds(
  supabase: AuthContext["supabase"],
  templateRef: InvitationDocumentV1["template"]
): Promise<{ templateId: string; templateVersionId: string | null } | null> {
  const slug = templateRef?.id?.trim().toLowerCase();
  if (!slug) return null;

  const { data: tplRow, error: tplErr } = await supabase
    .from("templates")
    .select("id, active_version_id")
    .eq("slug", slug)
    .maybeSingle();

  if (tplErr || !tplRow?.id) return null;
  const templateId = String(tplRow.id);
  const versionKey = templateRef?.version?.trim();

  if (versionKey) {
    const { data: verRow, error: verErr } = await supabase
      .from("template_versions")
      .select("id")
      .eq("template_id", templateId)
      .eq("version_key", versionKey)
      .maybeSingle();

    if (!verErr && verRow?.id) {
      return { templateId, templateVersionId: String(verRow.id) };
    }
    // If migration 046 `version_key` is absent or unmatched, fall back to keeping existing pin untouched
    // unless `version_key` itself failed due to missing column (42703).
    if (verErr && verErr.code !== "42703") {
      return null;
    }
  }

  return {
    templateId,
    templateVersionId:
      typeof tplRow.active_version_id === "string" && tplRow.active_version_id
        ? tplRow.active_version_id
        : null,
  };
}

/**
 * Saves an immutable draft revision and advances ONLY `draft_revision_id`.
 * Never mutates `published_revision_id` or `status`.
 */
export async function saveInvitationDraft(
  auth: AuthContext,
  invitationId: string,
  rawDocument: unknown,
  options?: { expectedDraftRevisionId?: string; kind?: "autosave" | "checkpoint" }
): Promise<RepoMutationResult<{ draftRevisionId: string; revisionNumber: number; updatedAt: string }>> {
  const validated = validateInvitationDocument(rawDocument);
  if (!validated.ok) {
    return {
      ok: false,
      status: 400,
      error: validated.errors[0] ?? "Dokumen undangan tidak valid.",
      details: validated.errors,
    };
  }

  const { data: inv, error: invErr } = await auth.supabase
    .from("invitations")
    .select("id, workspace_id, draft_revision_id")
    .eq("id", invitationId)
    .maybeSingle();

  if (invErr || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
  }

  if (
    options?.expectedDraftRevisionId &&
    inv.draft_revision_id &&
    inv.draft_revision_id !== options.expectedDraftRevisionId
  ) {
    return {
      ok: false,
      status: 409,
      error: "Perubahan belum berhasil disimpan karena undangan sedang diperbarui. Silakan muat ulang dan coba lagi.",
    };
  }

  const doc = validated.document;
  let createdRev: { id: string; revision_number: number } | null = null;
  let lastRevErr: { code?: string; message?: string } | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: latestRev } = await auth.supabase
      .from("invitation_revisions")
      .select("revision_number")
      .eq("invitation_id", invitationId)
      .order("revision_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextNumber = ((latestRev?.revision_number as number | undefined) ?? 0) + 1;

    const { data: insertedRev, error: revErr } = await auth.supabase
      .from("invitation_revisions")
      .insert({
        invitation_id: invitationId,
        revision_number: nextNumber,
        schema_version: doc.schemaVersion,
        document: doc,
        kind: options?.kind ?? "checkpoint",
        created_by: auth.user.id,
      })
      .select("id, revision_number")
      .single();

    if (!revErr && insertedRev) {
      createdRev = insertedRev as { id: string; revision_number: number };
      lastRevErr = null;
      break;
    }

    lastRevErr = revErr;
    if (revErr?.code !== "23505") break;
  }

  if (lastRevErr || !createdRev) {
    return {
      ok: false,
      status: lastRevErr?.code === "23505" ? 409 : 500,
      error: "Perubahan belum berhasil disimpan. Silakan coba lagi.",
    };
  }

  const now = new Date().toISOString();
  const syncedTemplateIds = await resolveTemplateDbVersionIds(auth.supabase, doc.template);
  const draftUpdatePayload: Record<string, unknown> = {
    draft_revision_id: createdRev.id,
    title: doc.meta.title,
    event_timezone: doc.wedding.timezone,
    primary_event_date: doc.wedding.date || null,
    updated_at: now,
  };
  if (syncedTemplateIds) {
    draftUpdatePayload.template_id = syncedTemplateIds.templateId;
    if (syncedTemplateIds.templateVersionId) {
      draftUpdatePayload.template_version_id = syncedTemplateIds.templateVersionId;
    }
  }

  const { error: updErr } = await auth.supabase
    .from("invitations")
    .update(draftUpdatePayload)
    .eq("id", invitationId);

  if (updErr) {
    return { ok: false, status: 500, error: "Perubahan belum berhasil disimpan. Silakan coba lagi." };
  }

  const adminDb = serviceClient();
  if (adminDb) {
    await syncEventBasedShareLinkExpiries(adminDb, invitationId, doc).catch(() => undefined);
  }

  return {
    ok: true,
    data: {
      draftRevisionId: createdRev.id as string,
      revisionNumber: createdRev.revision_number as number,
      updatedAt: now,
    },
  };
}

/** Reverts draft pointer by creating a new checkpoint revision from a historical revision. */
export async function revertInvitationDraftToRevision(
  auth: AuthContext,
  invitationId: string,
  revisionNumber: number
): Promise<RepoMutationResult<{ draftRevisionId: string; revisionNumber: number; updatedAt: string }>> {
  const { data: target, error } = await auth.supabase
    .from("invitation_revisions")
    .select("document")
    .eq("invitation_id", invitationId)
    .eq("revision_number", revisionNumber)
    .maybeSingle();

  if (error || !target?.document) {
    return { ok: false, status: 404, error: `Versi ${revisionNumber} tidak ditemukan.` };
  }

  return saveInvitationDraft(auth, invitationId, target.document, { kind: "checkpoint" });
}

/**
 * Explicitly promotes the validated current draft into an immutable `"published"` snapshot
 * and updates `status = 'published'` + `published_revision_id`.
 */
export async function publishInvitationDraft(
  auth: AuthContext,
  invitationId: string
): Promise<
  RepoMutationResult<{
    slug: string;
    publishedRevisionId: string;
    publishedAt: string;
    expiresAt: string | null;
    graceEndsAt: string | null;
  }>
> {
  const { data: inv, error: invErr } = await auth.supabase
    .from("invitations")
    .select("id, workspace_id, slug, draft_revision_id, published_at, expires_at, first_published_at, grace_ends_at")
    .eq("id", invitationId)
    .maybeSingle();

  let invRow: Record<string, unknown> | null = inv as Record<string, unknown> | null;
  let hasLifecycleColumns = true;

  if (invErr && (invErr.code === "42703" || /first_published_at|grace_ends_at/.test(invErr.message ?? ""))) {
    hasLifecycleColumns = false;
    const { data: fallbackInv, error: fbErr } = await auth.supabase
      .from("invitations")
      .select("id, workspace_id, slug, draft_revision_id, published_at, expires_at")
      .eq("id", invitationId)
      .maybeSingle();
    if (fbErr || !fallbackInv) {
      return { ok: false, status: 404, error: "Draft undangan belum tersedia untuk dipublikasikan." };
    }
    invRow = fallbackInv as Record<string, unknown>;
  } else if (invErr || !invRow) {
    return { ok: false, status: 404, error: "Draft undangan belum tersedia untuk dipublikasikan." };
  }

  if (!invRow || !invRow.draft_revision_id) {
    return { ok: false, status: 404, error: "Draft undangan belum tersedia untuk dipublikasikan." };
  }

  const draftDoc = await fetchRevisionDocument(
    auth.supabase,
    invitationId,
    String(invRow.draft_revision_id)
  );
  if (!draftDoc) {
    return { ok: false, status: 400, error: "Dokumen draft tidak valid untuk dipublikasikan." };
  }

  const readiness = evaluatePublicationReadiness(draftDoc, String(invRow.slug ?? ""));
  if (!readiness.ready) {
    const firstMissing = readiness.checks.find((c) => !c.passed);
    return {
      ok: false,
      status: 400,
      error:
        firstMissing?.hint ||
        firstMissing?.label ||
        "Data undangan belum lengkap untuk diterbitkan.",
    };
  }

  let pubRev: { id: string; revision_number: number } | null = null;
  let lastPubRevErr: { code?: string; message?: string } | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: latestRev } = await auth.supabase
      .from("invitation_revisions")
      .select("revision_number")
      .eq("invitation_id", invitationId)
      .order("revision_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextNumber = ((latestRev?.revision_number as number | undefined) ?? 0) + 1;
    const { data: insertedRev, error: pubRevErr } = await auth.supabase
      .from("invitation_revisions")
      .insert({
        invitation_id: invitationId,
        revision_number: nextNumber,
        schema_version: draftDoc.schemaVersion,
        document: draftDoc,
        kind: "published",
        created_by: auth.user.id,
      })
      .select("id, revision_number")
      .single();

    if (!pubRevErr && insertedRev) {
      pubRev = insertedRev as { id: string; revision_number: number };
      lastPubRevErr = null;
      break;
    }

    lastPubRevErr = pubRevErr;
    if (pubRevErr?.code !== "23505") break;
  }

  if (lastPubRevErr || !pubRev) {
    return {
      ok: false,
      status: lastPubRevErr?.code === "23505" ? 409 : 500,
      error: "Gagal menerbitkan undangan. Silakan coba lagi.",
    };
  }
  const nextNumber = pubRev.revision_number;

  const nowDate = new Date();
  const now = nowDate.toISOString();

  // OD-03: Start 12-month active window (+30-day grace period) strictly on the FIRST
  // successful publication. Edits, re-publishes, and wedding date changes MUST NOT reset it.
  const isFirstPublish = !invRow.published_at && !invRow.first_published_at;
  const computedExpiresDate = new Date(nowDate);
  computedExpiresDate.setUTCMonth(computedExpiresDate.getUTCMonth() + 12);
  const computedGraceDate = new Date(computedExpiresDate.getTime() + 30 * 24 * 60 * 60 * 1000);

  const nextExpiresAt =
    typeof invRow.expires_at === "string" && invRow.expires_at
      ? invRow.expires_at
      : isFirstPublish
        ? computedExpiresDate.toISOString()
        : null;
  const nextGraceEndsAt =
    typeof invRow.grace_ends_at === "string" && invRow.grace_ends_at
      ? invRow.grace_ends_at
      : isFirstPublish
        ? computedGraceDate.toISOString()
        : null;

  const syncedPubTemplateIds = await resolveTemplateDbVersionIds(auth.supabase, draftDoc.template);
  const updatePayload: Record<string, unknown> = {
    status: "published",
    draft_revision_id: pubRev.id,
    published_revision_id: pubRev.id,
    published_at: now,
    updated_at: now,
  };
  if (syncedPubTemplateIds) {
    updatePayload.template_id = syncedPubTemplateIds.templateId;
    if (syncedPubTemplateIds.templateVersionId) {
      updatePayload.template_version_id = syncedPubTemplateIds.templateVersionId;
    }
  }
  if (isFirstPublish) {
    updatePayload.expires_at = nextExpiresAt;
  }
  if (hasLifecycleColumns && isFirstPublish) {
    updatePayload.first_published_at = now;
    updatePayload.grace_ends_at = nextGraceEndsAt;
  }

  const adminDb = serviceClient();
  const writerDb = adminDb ?? auth.supabase;

  const { error: updErr } = await writerDb
    .from("invitations")
    .update(updatePayload)
    .eq("id", invitationId)
    .eq("workspace_id", String(invRow.workspace_id));

  if (updErr) {
    return { ok: false, status: 500, error: "Gagal memperbarui status publikasi undangan." };
  }

  if (adminDb) {
    await adminDb
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: invRow.workspace_id,
        invitation_id: invitationId,
        action: "invitation.published",
        target_type: "invitation",
        target_id: invitationId,
        diff: {
          slug: String(invRow.slug),
          revision_id: pubRev.id,
          revision_number: nextNumber,
          is_first_publish: isFirstPublish,
          expires_at: nextExpiresAt,
        },
      })
      .then(() => undefined, () => undefined);
  }

  return {
    ok: true,
    data: {
      slug: String(invRow.slug),
      publishedRevisionId: pubRev.id as string,
      publishedAt: now,
      expiresAt: nextExpiresAt,
      graceEndsAt: nextGraceEndsAt,
    },
  };
}

/**
 * Soft-archives an invitation so historical orders, guests, and RSVPs remain intact.
 * Protects the legacy root production invitation from accidental archival.
 */
export async function archiveWorkspaceInvitation(
  auth: AuthContext,
  invitationId: string
): Promise<RepoMutationResult<{ id: string; status: "archived" }>> {
  const { data: inv, error: invErr } = await auth.supabase
    .from("invitations")
    .select("id, workspace_id, slug, status, is_legacy_root")
    .eq("id", invitationId)
    .maybeSingle();

  if (invErr || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
  }

  if (inv.is_legacy_root) {
    return {
      ok: false,
      status: 400,
      error: "Undangan utama produksi tidak dapat diarsipkan.",
    };
  }

  if (inv.status === "archived") {
    return { ok: true, data: { id: invitationId, status: "archived" } };
  }

  const now = new Date().toISOString();
  const { error: updErr } = await auth.supabase
    .from("invitations")
    .update({ status: "archived", updated_at: now })
    .eq("id", invitationId);

  if (updErr) {
    return { ok: false, status: 500, error: "Gagal mengarsipkan undangan." };
  }

  const adminDb = serviceClient();
  if (adminDb) {
    await adminDb
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: inv.workspace_id,
        invitation_id: invitationId,
        action: "invitation.archived",
        target_type: "invitation",
        target_id: invitationId,
        diff: { from: inv.status, slug: inv.slug },
      })
      .then(() => undefined, () => undefined);
  }

  return { ok: true, data: { id: invitationId, status: "archived" } };
}

/**
 * Updates an invitation's slug after reserved-slug & uniqueness validation.
 * Records the old slug in `slug_redirects` when previously published (if migration 025 is applied).
 */
export async function updateInvitationSlug(
  auth: AuthContext,
  invitationId: string,
  nextRawSlug: string
): Promise<RepoMutationResult<{ id: string; slug: string; previousSlug: string }>> {
  const slugCheck = validateInvitationSlug(nextRawSlug);
  if (!slugCheck.ok) {
    return { ok: false, status: 400, error: slugCheck.error };
  }
  const nextSlug = slugCheck.slug;

  const { data: inv, error: invErr } = await auth.supabase
    .from("invitations")
    .select("id, workspace_id, domain_id, slug, status, is_legacy_root")
    .eq("id", invitationId)
    .maybeSingle();

  if (invErr || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
  }

  if (inv.is_legacy_root) {
    return {
      ok: false,
      status: 400,
      error: "Slug undangan utama produksi tidak dapat diubah.",
    };
  }

  const previousSlug = String(inv.slug);
  if (previousSlug === nextSlug) {
    return { ok: true, data: { id: invitationId, slug: nextSlug, previousSlug } };
  }

  const now = new Date().toISOString();
  const { error: updErr } = await auth.supabase
    .from("invitations")
    .update({ slug: nextSlug, updated_at: now })
    .eq("id", invitationId);

  if (updErr) {
    if (updErr.code === "23505") {
      return { ok: false, status: 409, error: `Slug "${nextSlug}" sudah digunakan.` };
    }
    return { ok: false, status: 500, error: "Gagal memperbarui alamat tautan undangan." };
  }

  const adminDb = serviceClient();
  const domainId = (inv.domain_id as string | null) ?? null;
  if (adminDb) {
    // Clear any stale redirect pointing away from the newly reclaimed slug to avoid loops.
    let clearQuery = adminDb.from("slug_redirects").delete().eq("old_slug", nextSlug);
    clearQuery = domainId ? clearQuery.eq("domain_id", domainId) : clearQuery.is("domain_id", null);
    await clearQuery.then(() => undefined, () => undefined);

    if (inv.status === "published") {
      let existingQuery = adminDb
        .from("slug_redirects")
        .select("id")
        .eq("old_slug", previousSlug)
        .limit(1);
      existingQuery = domainId
        ? existingQuery.eq("domain_id", domainId)
        : existingQuery.is("domain_id", null);

      const { data: existingRedir, error: lookupErr } = await existingQuery.maybeSingle();
      if (!lookupErr) {
        if (existingRedir?.id) {
          await adminDb
            .from("slug_redirects")
            .update({ invitation_id: invitationId })
            .eq("id", existingRedir.id)
            .then(() => undefined, () => undefined);
        } else {
          await adminDb
            .from("slug_redirects")
            .insert({
              domain_id: domainId,
              old_slug: previousSlug,
              invitation_id: invitationId,
            })
            .then(() => undefined, () => undefined);
        }
      } else if (!isMissingRelationError(lookupErr)) {
        console.warn("Failed checking slug redirect:", lookupErr.message);
      }
    }
  }

  if (adminDb) {
    await adminDb
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: inv.workspace_id,
        invitation_id: invitationId,
        action: "invitation.slug_updated",
        target_type: "invitation",
        target_id: invitationId,
        diff: { from: previousSlug, to: nextSlug },
      })
      .then(() => undefined, () => undefined);
  }

  return { ok: true, data: { id: invitationId, slug: nextSlug, previousSlug } };
}

/**
 * Restores an archived invitation back to `draft` without auto-publishing it.
 */
export async function restoreArchivedInvitation(
  auth: AuthContext,
  invitationId: string
): Promise<RepoMutationResult<{ id: string; status: "draft" }>> {
  const { data: inv, error: invErr } = await auth.supabase
    .from("invitations")
    .select("id, workspace_id, slug, status")
    .eq("id", invitationId)
    .maybeSingle();

  if (invErr || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
  }

  if (inv.status !== "archived") {
    return {
      ok: false,
      status: 400,
      error: "Hanya undangan yang diarsipkan yang dapat dipulihkan ke draft.",
    };
  }

  const now = new Date().toISOString();
  const { error: updErr } = await auth.supabase
    .from("invitations")
    .update({ status: "draft", updated_at: now })
    .eq("id", invitationId);

  if (updErr) {
    return { ok: false, status: 500, error: "Gagal memulihkan undangan." };
  }

  const adminDb = serviceClient();
  if (adminDb) {
    await adminDb
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: inv.workspace_id,
        invitation_id: invitationId,
        action: "invitation.restored",
        target_type: "invitation",
        target_id: invitationId,
        diff: { from: "archived", to: "draft", slug: inv.slug },
      })
      .then(() => undefined, () => undefined);
  }

  return { ok: true, data: { id: invitationId, status: "draft" } };
}

/**
 * Duplicates an existing invitation's latest draft document into a fresh independent
 * draft invitation inside the same workspace. Never copies guests, RSVPs, orders,
 * or paid entitlements from the source invitation.
 */
export async function duplicateWorkspaceInvitation(
  auth: AuthContext,
  sourceInvitationId: string,
  options?: { slug?: string; title?: string }
): Promise<RepoMutationResult<DashboardInvitationSummary>> {
  const { data: source, error: srcErr } = await auth.supabase
    .from("invitations")
    .select(
      "id, workspace_id, slug, title, event_timezone, primary_event_date, template_id, template_version_id, draft_revision_id"
    )
    .eq("id", sourceInvitationId)
    .maybeSingle();

  if (srcErr || !source || !source.draft_revision_id) {
    return { ok: false, status: 404, error: "Undangan sumber tidak ditemukan." };
  }

  const sourceDoc = await fetchRevisionDocument(
    auth.supabase,
    sourceInvitationId,
    source.draft_revision_id as string
  );
  if (!sourceDoc) {
    return { ok: false, status: 400, error: "Dokumen draft sumber tidak valid untuk diduplikasi." };
  }

  const rand = randomBytes(2).toString("hex");
  const baseSlug = options?.slug?.trim()
    ? normalizeInvitationSlug(options.slug)
    : normalizeInvitationSlug(`${String(source.slug).slice(0, 60)}-copy-${rand}`);
  const slugCheck = validateInvitationSlug(baseSlug);
  if (!slugCheck.ok) {
    return { ok: false, status: 400, error: slugCheck.error };
  }

  const clonedDoc = structuredClone(sourceDoc);
  const nextTitle = (options?.title?.trim() || `${String(source.title)} (Salinan)`).slice(0, 120);
  clonedDoc.meta.title = nextTitle;
  delete clonedDoc.meta.url;

  const { data: createdInv, error: invErr } = await auth.supabase
    .from("invitations")
    .insert({
      workspace_id: source.workspace_id,
      slug: slugCheck.slug,
      status: "draft",
      is_legacy_root: false,
      title: nextTitle,
      event_timezone: clonedDoc.wedding.timezone,
      primary_event_date: clonedDoc.wedding.date || null,
      template_id: source.template_id,
      template_version_id: source.template_version_id,
    })
    .select(
      "id, workspace_id, slug, title, status, is_legacy_root, primary_event_date, event_timezone, draft_revision_id, published_revision_id, published_at, updated_at"
    )
    .single();

  if (invErr || !createdInv) {
    if (invErr?.code === "23505") {
      return { ok: false, status: 409, error: `Slug "${slugCheck.slug}" sudah digunakan.` };
    }
    return { ok: false, status: 500, error: "Gagal menduplikasi undangan." };
  }

  const { data: rev, error: revErr } = await auth.supabase
    .from("invitation_revisions")
    .insert({
      invitation_id: createdInv.id,
      revision_number: 1,
      schema_version: clonedDoc.schemaVersion,
      document: clonedDoc,
      kind: "template_fork",
      created_by: auth.user.id,
    })
    .select("id")
    .single();

  if (revErr || !rev) {
    await auth.supabase.from("invitations").delete().eq("id", createdInv.id);
    return { ok: false, status: 500, error: "Gagal menyimpan revisi awal salinan undangan." };
  }

  const { data: linkedInv, error: linkErr } = await auth.supabase
    .from("invitations")
    .update({ draft_revision_id: rev.id, updated_at: new Date().toISOString() })
    .eq("id", createdInv.id)
    .select(
      "id, workspace_id, slug, title, status, is_legacy_root, primary_event_date, event_timezone, draft_revision_id, published_revision_id, published_at, updated_at"
    )
    .single();

  if (linkErr || !linkedInv) {
    await auth.supabase.from("invitations").delete().eq("id", createdInv.id);
    return { ok: false, status: 500, error: "Gagal menautkan revisi awal salinan undangan." };
  }

  const adminDb = serviceClient();
  if (adminDb) {
    await adminDb
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: source.workspace_id,
        invitation_id: linkedInv.id,
        action: "invitation.duplicated",
        target_type: "invitation",
        target_id: String(linkedInv.id),
        diff: { sourceInvitationId, slug: slugCheck.slug },
      })
      .then(() => undefined, () => undefined);
  }

  return { ok: true, data: mapInvitationRow(linkedInv as Record<string, unknown>) };
}
