import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { AccountSettingsClient } from "@/src/components/dashboard/AccountSettingsClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Pengaturan Akun — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function DashboardAccountPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect(`/login?next=${encodeURIComponent("/dashboard/account")}`);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  const activeWs = wsRes.ok ? wsRes.data[0] : undefined;

  const { data: profile } = await auth.supabase
    .from("profiles")
    .select("full_name")
    .eq("id", auth.user.id)
    .maybeSingle();

  let tenantType: "personal" | "reseller" | "whitelabel" = "personal";
  if (activeWs) {
    const { data: wsRow } = await auth.supabase
      .from("workspaces")
      .select("tenant_type")
      .eq("id", activeWs.id)
      .maybeSingle();
    const rawType = String(wsRow?.tenant_type ?? "personal");
    if (rawType === "reseller" || rawType === "whitelabel") {
      tenantType = rawType;
    }
  }

  const fallbackName =
    (typeof auth.user.user_metadata?.full_name === "string" &&
      auth.user.user_metadata.full_name.trim()) ||
    auth.user.email?.split("@")[0] ||
    "Pengguna";

  const initialDisplayName =
    (typeof profile?.full_name === "string" && profile.full_name.trim()) || fallbackName;
  const initialPhone =
    typeof auth.user.user_metadata?.phone === "string" ? auth.user.user_metadata.phone : "";

  return (
    <AccountSettingsClient
      initialDisplayName={initialDisplayName}
      userEmail={auth.user.email ?? ""}
      initialPhone={initialPhone}
      workspaceName={activeWs?.name ?? initialDisplayName}
      tenantType={tenantType}
    />
  );
}
