import "server-only";

import type { AuthContext } from "./auth";

export type ResellerWorkspaceStatus = "active" | "suspended";
export type WorkspaceTenantType = "personal" | "reseller" | "whitelabel";

export interface ResellerWorkspaceAccess {
  workspaceId: string;
  role: string;
  tenantType: WorkspaceTenantType;
  status: ResellerWorkspaceStatus;
  name: string;
  slug: string;
}

export function isApprovedResellerTenantType(tenantType: string): boolean {
  return tenantType === "reseller" || tenantType === "whitelabel";
}

/**
 * Verifies on the server that the signed-in user belongs to `workspaceId` with
 * an allowed role AND that the workspace is an approved reseller/whitelabel
 * account (optionally requiring `status === 'active'`).
 */
export async function requireApprovedResellerWorkspace(
  auth: AuthContext,
  workspaceId: string,
  options?: {
    allowedRoles?: readonly string[];
    requireActive?: boolean;
  }
): Promise<
  | { ok: true; data: ResellerWorkspaceAccess }
  | { ok: false; status: number; error: string; code?: string }
> {
  const allowedRoles = options?.allowedRoles ?? ["owner", "editor", "viewer"];
  const requireActive = options?.requireActive ?? false;

  const { data: membership, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (memErr || !membership) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      error: "Anda tidak memiliki akses ke workspace ini.",
    };
  }

  const role = String(membership.role);
  if (!allowedRoles.includes(role)) {
    return {
      ok: false,
      status: 403,
      code: "ROLE_FORBIDDEN",
      error: "Peran Anda tidak diizinkan melakukan aksi ini.",
    };
  }

  const { data: ws, error: wsErr } = await auth.supabase
    .from("workspaces")
    .select("id, name, slug, tenant_type, status")
    .eq("id", workspaceId)
    .maybeSingle();

  if (wsErr || !ws) {
    return {
      ok: false,
      status: 404,
      code: "WORKSPACE_NOT_FOUND",
      error: "Workspace tidak ditemukan.",
    };
  }

  const rawType = String(ws.tenant_type ?? "personal");
  const tenantType: WorkspaceTenantType =
    rawType === "reseller" || rawType === "whitelabel" ? rawType : "personal";
  const status: ResellerWorkspaceStatus = ws.status === "suspended" ? "suspended" : "active";

  if (!isApprovedResellerTenantType(tenantType)) {
    return {
      ok: false,
      status: 403,
      code: "RESELLER_NOT_APPROVED",
      error: "Fitur reseller hanya tersedia untuk akun yang telah disetujui admin.",
    };
  }

  if (requireActive && status === "suspended") {
    return {
      ok: false,
      status: 403,
      code: "RESELLER_SUSPENDED",
      error: "Akun reseller Anda sedang ditangguhkan oleh admin.",
    };
  }

  return {
    ok: true,
    data: {
      workspaceId: String(ws.id),
      role,
      tenantType,
      status,
      name: String(ws.name ?? ""),
      slug: String(ws.slug ?? ""),
    },
  };
}
