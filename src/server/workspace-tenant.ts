import type { SupabaseClient } from "@supabase/supabase-js";
import type { WorkspaceSummary } from "@/src/modules/invitations/supabase-repository";

export type WorkspaceTenantType = "personal" | "reseller" | "whitelabel";

export interface WorkspaceContextSummary {
  hasPersonal: boolean;
  hasReseller: boolean;
  personalWorkspace?: WorkspaceSummary;
  resellerWorkspace?: WorkspaceSummary;
}

/**
 * Reads workspace tenant_type for navigation context in Server Components.
 * Defaults safely to "personal" if unavailable. Does not grant authorization.
 */
export async function getWorkspaceTenantType(
  supabase: SupabaseClient,
  workspaceId?: string | null
): Promise<WorkspaceTenantType> {
  if (!workspaceId) return "personal";
  try {
    const { data } = await supabase
      .from("workspaces")
      .select("tenant_type")
      .eq("id", workspaceId)
      .maybeSingle();
    const raw = String(data?.tenant_type ?? "personal");
    if (raw === "reseller" || raw === "whitelabel") {
      return raw;
    }
    return "personal";
  } catch {
    return "personal";
  }
}

export function isResellerWorkspace(ws?: Pick<WorkspaceSummary, "tenantType"> | null): boolean {
  return ws?.tenantType === "reseller" || ws?.tenantType === "whitelabel";
}

/**
 * Selects the deterministic Personal workspace when a user belongs to multiple workspaces.
 * Falls back to the first owned/available workspace only if no personal workspace exists.
 */
export function pickPersonalWorkspace(workspaces: readonly WorkspaceSummary[]): WorkspaceSummary | undefined {
  if (workspaces.length === 0) return undefined;
  return (
    workspaces.find((w) => !isResellerWorkspace(w) && w.role === "owner") ??
    workspaces.find((w) => !isResellerWorkspace(w)) ??
    workspaces.find((w) => w.role === "owner") ??
    workspaces[0]
  );
}

/**
 * Selects the deterministic approved Reseller/Whitelabel workspace if present.
 */
export function pickResellerWorkspace(workspaces: readonly WorkspaceSummary[]): WorkspaceSummary | undefined {
  return (
    workspaces.find((w) => isResellerWorkspace(w) && w.role === "owner") ??
    workspaces.find((w) => isResellerWorkspace(w))
  );
}

/**
 * Summarizes whether a user holds both Personal and Reseller workspace contexts
 * so navigation can offer an explicit context switch without mixing business models.
 */
export function summarizeWorkspaceContexts(
  workspaces: readonly WorkspaceSummary[]
): WorkspaceContextSummary {
  const personalWorkspace = workspaces.find((w) => !isResellerWorkspace(w));
  const resellerWorkspace = workspaces.find((w) => isResellerWorkspace(w));
  return {
    hasPersonal: Boolean(personalWorkspace),
    hasReseller: Boolean(resellerWorkspace),
    personalWorkspace,
    resellerWorkspace,
  };
}
