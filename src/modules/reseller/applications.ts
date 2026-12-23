import "server-only";

import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import {
  isApprovedResellerTenantType,
  requireApprovedResellerWorkspace,
  type ResellerWorkspaceStatus,
  type WorkspaceTenantType,
} from "@/src/server/reseller-auth";

export type ResellerApplicationStatus = "pending" | "approved" | "rejected";

export interface ResellerApplicationRecord {
  id: string;
  workspaceId: string;
  applicantUserId: string;
  businessName: string;
  city: string;
  whatsapp: string;
  email: string;
  description: string;
  status: ResellerApplicationStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  submittedAt: string;
  updatedAt: string;
}

export interface AdminResellerApplicationRow extends ResellerApplicationRecord {
  workspaceName: string;
  workspaceSlug: string;
  accountStatus: ResellerWorkspaceStatus;
  tenantType: WorkspaceTenantType;
}

export interface AdminResellerAccountRow {
  workspaceId: string;
  name: string;
  slug: string;
  tenantType: "reseller" | "whitelabel";
  status: ResellerWorkspaceStatus;
  city: string;
  whatsapp: string;
  email: string;
  description: string;
  balancePoints: number;
  reservedPoints: number;
  availablePoints: number;
  balanceIdr: number;
  reservedIdr: number;
  availableIdr: number;
  invitationCount: number;
  publishedCount: number;
  draftCount: number;
  createdAt: string;
}

export type ApplicationResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

function mapApplication(row: Record<string, unknown>): ResellerApplicationRecord {
  const rawStatus = String(row.status ?? "pending");
  const status: ResellerApplicationStatus =
    rawStatus === "approved" || rawStatus === "rejected" ? rawStatus : "pending";
  return {
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    applicantUserId: String(row.applicant_user_id),
    businessName: String(row.business_name ?? ""),
    city: String(row.city ?? ""),
    whatsapp: String(row.whatsapp ?? ""),
    email: String(row.email ?? ""),
    description: String(row.description ?? ""),
    status,
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    submittedAt: String(row.submitted_at ?? row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? row.created_at ?? ""),
  };
}

/**
 * Fetches the reseller application status and workspace account status for a workspace owner/editor.
 * Application status (`pending` | `approved` | `rejected`) is strictly separated from
 * account status (`active` | `suspended`).
 */
export async function getResellerApplicationForWorkspace(
  auth: AuthContext,
  workspaceId: string
): Promise<
  ApplicationResult<{
    schemaReady: boolean;
    workspace: {
      id: string;
      name: string;
      slug: string;
      tenantType: WorkspaceTenantType;
      status: ResellerWorkspaceStatus;
      businessProfile: Record<string, unknown>;
    };
    application: ResellerApplicationRecord | null;
  }>
> {
  const { data: mem, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (memErr || !mem) {
    return { ok: false, status: 403, error: "Anda tidak memiliki akses ke workspace ini." };
  }

  const { data: ws, error: wsErr } = await auth.supabase
    .from("workspaces")
    .select("id, name, slug, tenant_type, status, business_profile")
    .eq("id", workspaceId)
    .maybeSingle();

  if (wsErr || !ws) {
    return { ok: false, status: 404, error: "Workspace tidak ditemukan." };
  }

  const { data: appRow, error: appErr } = await auth.supabase
    .from("reseller_applications")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  const missingSchema = Boolean(appErr && isMissingRelationError(appErr));
  if (appErr && !missingSchema) {
    return { ok: false, status: 500, error: "Gagal memuat status pengajuan reseller." };
  }

  const rawType = String(ws.tenant_type ?? "personal");
  const tenantType: WorkspaceTenantType =
    rawType === "reseller" || rawType === "whitelabel" ? rawType : "personal";

  return {
    ok: true,
    data: {
      schemaReady: !missingSchema,
      workspace: {
        id: String(ws.id),
        name: String(ws.name ?? ""),
        slug: String(ws.slug ?? ""),
        tenantType,
        status: ws.status === "suspended" ? "suspended" : "active",
        businessProfile:
          ws.business_profile && typeof ws.business_profile === "object"
            ? (ws.business_profile as Record<string, unknown>)
            : {},
      },
      application: appRow ? mapApplication(appRow as Record<string, unknown>) : null,
    },
  };
}

/**
 * Submits (or re-submits after rejection) a reseller application for admin review.
 * NEVER self-activates `workspaces.tenant_type`!
 */
export async function submitResellerApplication(
  auth: AuthContext,
  workspaceId: string,
  input: {
    businessName: string;
    city?: string;
    whatsapp?: string;
    email?: string;
    description?: string;
  }
): Promise<ApplicationResult<{ application: ResellerApplicationRecord }>> {
  const { data: mem, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (memErr || !mem || mem.role !== "owner") {
    return {
      ok: false,
      status: 403,
      error: "Hanya pemilik workspace yang dapat mengajukan pendaftaran reseller.",
    };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: ws, error: wsErr } = await db
    .from("workspaces")
    .select("id, tenant_type, status")
    .eq("id", workspaceId)
    .maybeSingle();

  if (wsErr || !ws) {
    return { ok: false, status: 404, error: "Workspace tidak ditemukan." };
  }
  if (ws.status === "suspended") {
    return {
      ok: false,
      status: 403,
      error: "Akun workspace sedang ditangguhkan dan tidak dapat mengajukan pendaftaran.",
    };
  }
  if (isApprovedResellerTenantType(String(ws.tenant_type ?? "personal"))) {
    return {
      ok: false,
      status: 409,
      error: "Workspace ini sudah terdaftar sebagai akun reseller aktif.",
    };
  }

  const { data: existing, error: exErr } = await db
    .from("reseller_applications")
    .select("id, status")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (exErr && isMissingRelationError(exErr)) {
    return {
      ok: false,
      status: 503,
      error: "Skema pengajuan reseller belum siap. Jalankan migrasi 033 terlebih dahulu.",
    };
  }
  if (exErr) {
    return { ok: false, status: 500, error: "Gagal memeriksa status pengajuan sebelumnya." };
  }

  if (existing?.status === "pending") {
    return {
      ok: false,
      status: 409,
      error: "Pengajuan reseller Anda sedang menunggu peninjauan admin.",
    };
  }
  if (existing?.status === "approved") {
    return {
      ok: false,
      status: 409,
      error: "Pengajuan reseller Anda sudah disetujui sebelumnya.",
    };
  }

  const now = new Date().toISOString();
  const payload = {
    workspace_id: workspaceId,
    applicant_user_id: auth.user.id,
    business_name: input.businessName.trim(),
    city: input.city?.trim() || "",
    whatsapp: input.whatsapp?.trim() || "",
    email: input.email?.trim() || "",
    description: input.description?.trim() || "",
    status: "pending" as const,
    rejection_reason: null,
    reviewed_by: null,
    reviewed_at: null,
    submitted_at: now,
    updated_at: now,
  };

  const { data: saved, error: saveErr } = existing
    ? await db
        .from("reseller_applications")
        .update(payload)
        .eq("id", existing.id)
        .select("*")
        .single()
    : await db.from("reseller_applications").insert(payload).select("*").single();

  if (saveErr || !saved) {
    return { ok: false, status: 500, error: "Gagal menyimpan pengajuan reseller." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: auth.user.id,
      workspace_id: workspaceId,
      action: "reseller_application.submitted",
      target_type: "reseller_application",
      target_id: String(saved.id),
      diff: { businessName: payload.business_name, resubmitted: Boolean(existing) },
    })
    .then(() => undefined, () => undefined);

  return { ok: true, data: { application: mapApplication(saved as Record<string, unknown>) } };
}

/**
 * Updates business profile details for an already approved and active reseller.
 * Never modifies `tenant_type`, `status`, or branding fields.
 */
export async function updateResellerBusinessProfile(
  auth: AuthContext,
  workspaceId: string,
  input: {
    businessName: string;
    city?: string;
    whatsapp?: string;
    email?: string;
    description?: string;
  }
): Promise<ApplicationResult<{ workspaceId: string; businessProfile: Record<string, unknown> }>> {
  const access = await requireApprovedResellerWorkspace(auth, workspaceId, {
    allowedRoles: ["owner"],
    requireActive: true,
  });
  if (!access.ok) return access;

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const businessProfile = {
    displayName: input.businessName.trim(),
    city: input.city?.trim() || "",
    whatsapp: input.whatsapp?.trim() || "",
    email: input.email?.trim() || "",
    description: input.description?.trim() || "",
  };

  const { error } = await db
    .from("workspaces")
    .update({
      name: businessProfile.displayName,
      business_profile: businessProfile,
      updated_at: new Date().toISOString(),
    })
    .eq("id", workspaceId)
    .in("tenant_type", ["reseller", "whitelabel"]);

  if (error) {
    return { ok: false, status: 500, error: "Gagal menyimpan profil reseller." };
  }

  return { ok: true, data: { workspaceId, businessProfile } };
}

/**
 * Lists reseller applications and approved reseller accounts for Platform Admin.
 */
export async function listResellersAndApplicationsForAdmin(): Promise<{
  schemaReady: boolean;
  applications: AdminResellerApplicationRow[];
  resellers: AdminResellerAccountRow[];
}> {
  const db = serviceClient();
  if (!db) {
    return { schemaReady: false, applications: [], resellers: [] };
  }

  const [appRes, wsRes, ptRes, accRes, invRes] = await Promise.all([
    db
      .from("reseller_applications")
      .select("*")
      .order("submitted_at", { ascending: false })
      .limit(200),
    db
      .from("workspaces")
      .select("id, name, slug, tenant_type, status, business_profile, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    db
      .from("reseller_point_accounts")
      .select("workspace_id, balance_points, reserved_points"),
    db
      .from("reseller_credit_accounts")
      .select("workspace_id, balance_idr, reserved_idr"),
    db
      .from("invitations")
      .select("workspace_id, status")
      .neq("status", "archived")
      .limit(2000),
  ]);

  const missingApps = Boolean(appRes.error && isMissingRelationError(appRes.error));
  const wsMap = new Map<string, Record<string, unknown>>();
  for (const row of wsRes.data ?? []) {
    wsMap.set(String(row.id), row as Record<string, unknown>);
  }

  const pointMap = new Map<string, { balancePoints: number; reservedPoints: number }>();
  if (!ptRes.error) {
    for (const row of ptRes.data ?? []) {
      pointMap.set(String(row.workspace_id), {
        balancePoints: Number(row.balance_points ?? 0),
        reservedPoints: Number(row.reserved_points ?? 0),
      });
    }
  }

  const creditMap = new Map<string, { balanceIdr: number; reservedIdr: number }>();
  if (!accRes.error) {
    for (const row of accRes.data ?? []) {
      creditMap.set(String(row.workspace_id), {
        balanceIdr: Number(row.balance_idr ?? 0),
        reservedIdr: Number(row.reserved_idr ?? 0),
      });
    }
  }

  const invStatsMap = new Map<string, { total: number; published: number; draft: number }>();
  if (!invRes.error) {
    for (const row of invRes.data ?? []) {
      const wsId = String(row.workspace_id);
      const curr = invStatsMap.get(wsId) ?? { total: 0, published: 0, draft: 0 };
      curr.total += 1;
      if (row.status === "published") curr.published += 1;
      if (row.status === "draft") curr.draft += 1;
      invStatsMap.set(wsId, curr);
    }
  }

  const applications: AdminResellerApplicationRow[] = missingApps || appRes.error
    ? []
    : (appRes.data ?? []).map((row) => {
        const mapped = mapApplication(row as Record<string, unknown>);
        const ws = wsMap.get(mapped.workspaceId);
        const rawType = String(ws?.tenant_type ?? "personal");
        const tenantType: WorkspaceTenantType =
          rawType === "reseller" || rawType === "whitelabel" ? rawType : "personal";
        return {
          ...mapped,
          workspaceName: String(ws?.name ?? mapped.businessName),
          workspaceSlug: String(ws?.slug ?? ""),
          accountStatus: ws?.status === "suspended" ? "suspended" : "active",
          tenantType,
        };
      });

  const resellers: AdminResellerAccountRow[] = (wsRes.data ?? [])
    .filter((w) => isApprovedResellerTenantType(String(w.tenant_type ?? "personal")))
    .map((w) => {
      const wsId = String(w.id);
      const profile =
        w.business_profile && typeof w.business_profile === "object"
          ? (w.business_profile as Record<string, unknown>)
          : {};
      const pt = pointMap.get(wsId) ?? { balancePoints: 0, reservedPoints: 0 };
      const credit = creditMap.get(wsId) ?? { balanceIdr: 0, reservedIdr: 0 };
      const invStat = invStatsMap.get(wsId) ?? { total: 0, published: 0, draft: 0 };
      return {
        workspaceId: wsId,
        name: String(w.name ?? ""),
        slug: String(w.slug ?? ""),
        tenantType: w.tenant_type === "whitelabel" ? "whitelabel" : "reseller",
        status: w.status === "suspended" ? "suspended" : "active",
        city: String(profile.city ?? ""),
        whatsapp: String(profile.whatsapp ?? ""),
        email: String(profile.email ?? ""),
        description: String(profile.description ?? ""),
        balancePoints: pt.balancePoints,
        reservedPoints: pt.reservedPoints,
        availablePoints: Math.max(0, pt.balancePoints - pt.reservedPoints),
        balanceIdr: credit.balanceIdr,
        reservedIdr: credit.reservedIdr,
        availableIdr: Math.max(0, credit.balanceIdr - credit.reservedIdr),
        invitationCount: invStat.total,
        publishedCount: invStat.published,
        draftCount: invStat.draft,
        createdAt: String(w.created_at ?? ""),
      };
    });

  return { schemaReady: !missingApps, applications, resellers };
}

/**
 * Platform Admin review action for a reseller application (`approve` | `reject`).
 * Strictly updates `reseller_applications.status` to `'approved'` or `'rejected'`.
 */
export async function adminReviewResellerApplication(
  actorUserId: string,
  applicationId: string,
  action: "approve" | "reject",
  rejectionReason?: string
): Promise<ApplicationResult<{ application: ResellerApplicationRecord }>> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: app, error: appErr } = await db
    .from("reseller_applications")
    .select("*")
    .eq("id", applicationId)
    .maybeSingle();

  if (appErr && isMissingRelationError(appErr)) {
    return { ok: false, status: 503, error: "Jalankan migrasi 033 terlebih dahulu." };
  }
  if (appErr || !app) {
    return { ok: false, status: 404, error: "Pengajuan reseller tidak ditemukan." };
  }

  const now = new Date().toISOString();

  if (action === "reject") {
    const cleanReason = rejectionReason?.trim().slice(0, 500) || null;
    const { data: updated, error: updErr } = await db
      .from("reseller_applications")
      .update({
        status: "rejected",
        rejection_reason: cleanReason,
        reviewed_by: actorUserId,
        reviewed_at: now,
        updated_at: now,
      })
      .eq("id", applicationId)
      .select("*")
      .single();

    if (updErr || !updated) {
      return { ok: false, status: 500, error: "Gagal menolak pengajuan reseller." };
    }

    await db
      .from("audit_logs")
      .insert({
        actor_user_id: actorUserId,
        workspace_id: String(app.workspace_id),
        action: "reseller_application.rejected",
        target_type: "reseller_application",
        target_id: applicationId,
        diff: { rejectionReason: cleanReason },
      })
      .then(() => undefined, () => undefined);

    return { ok: true, data: { application: mapApplication(updated as Record<string, unknown>) } };
  }

  // Approve: elevate workspace to reseller (never downgrade whitelabel) and keep account active
  const { data: ws } = await db
    .from("workspaces")
    .select("id, tenant_type")
    .eq("id", app.workspace_id)
    .maybeSingle();

  if (!ws) {
    return { ok: false, status: 404, error: "Workspace pemohon tidak ditemukan." };
  }

  const nextTenantType = ws.tenant_type === "whitelabel" ? "whitelabel" : "reseller";
  const businessProfile = {
    displayName: String(app.business_name ?? "").trim(),
    city: String(app.city ?? "").trim(),
    whatsapp: String(app.whatsapp ?? "").trim(),
    email: String(app.email ?? "").trim(),
    description: String(app.description ?? "").trim(),
  };

  const { error: wsUpdErr } = await db
    .from("workspaces")
    .update({
      name: businessProfile.displayName,
      tenant_type: nextTenantType,
      status: "active",
      business_profile: businessProfile,
      updated_at: now,
    })
    .eq("id", app.workspace_id);

  if (wsUpdErr) {
    return { ok: false, status: 500, error: "Gagal mengaktifkan akun reseller." };
  }

  await db
    .from("reseller_point_accounts")
    .upsert(
      { workspace_id: app.workspace_id, balance_points: 0, reserved_points: 0 },
      { onConflict: "workspace_id", ignoreDuplicates: true }
    )
    .then(() => undefined, () => undefined);

  const { data: updated, error: appUpdErr } = await db
    .from("reseller_applications")
    .update({
      status: "approved",
      rejection_reason: null,
      reviewed_by: actorUserId,
      reviewed_at: now,
      updated_at: now,
    })
    .eq("id", applicationId)
    .select("*")
    .single();

  if (appUpdErr || !updated) {
    return { ok: false, status: 500, error: "Akun aktif namun gagal memperbarui status pengajuan." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: actorUserId,
      workspace_id: String(app.workspace_id),
      action: "reseller_application.approved",
      target_type: "reseller_application",
      target_id: applicationId,
      diff: { tenantType: nextTenantType, businessName: businessProfile.displayName },
    })
    .then(() => undefined, () => undefined);

  return { ok: true, data: { application: mapApplication(updated as Record<string, unknown>) } };
}

/**
 * Platform Admin account status toggle (`active` | `suspended`).
 * Strictly manages `workspaces.status` without altering `reseller_applications.status`.
 */
export async function adminSetResellerAccountStatus(
  actorUserId: string,
  workspaceId: string,
  nextStatus: ResellerWorkspaceStatus,
  reason?: string
): Promise<ApplicationResult<{ workspaceId: string; status: ResellerWorkspaceStatus }>> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: ws, error: wsErr } = await db
    .from("workspaces")
    .select("id, tenant_type, status")
    .eq("id", workspaceId)
    .maybeSingle();

  if (wsErr || !ws) {
    return { ok: false, status: 404, error: "Akun reseller tidak ditemukan." };
  }
  if (!isApprovedResellerTenantType(String(ws.tenant_type ?? "personal"))) {
    return { ok: false, status: 400, error: "Workspace ini bukan akun reseller." };
  }

  const { error: updErr } = await db
    .from("workspaces")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", workspaceId);

  if (updErr) {
    return { ok: false, status: 500, error: "Gagal memperbarui status akun reseller." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: actorUserId,
      workspace_id: workspaceId,
      action: nextStatus === "suspended" ? "reseller.suspended" : "reseller.reactivated",
      target_type: "workspace",
      target_id: workspaceId,
      diff: { previousStatus: ws.status, nextStatus, reason: reason?.trim().slice(0, 300) || null },
    })
    .then(() => undefined, () => undefined);

  return { ok: true, data: { workspaceId, status: nextStatus } };
}
