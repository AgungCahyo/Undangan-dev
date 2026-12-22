import type { SupabaseClient } from "@supabase/supabase-js";

export type WorkspaceTenantType = "personal" | "reseller" | "whitelabel";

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
