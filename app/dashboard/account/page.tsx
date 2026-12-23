import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  getWorkspaceTenantType,
  pickPersonalWorkspace,
  pickResellerWorkspace,
  summarizeWorkspaceContexts,
} from "@/src/server/workspace-tenant";
import { AccountSettingsClient } from "@/src/components/dashboard/AccountSettingsClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Pengaturan Akun — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function DashboardAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ ctx?: string }>;
}) {
  const sp = await searchParams;
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect(`/login?next=${encodeURIComponent("/dashboard/account")}`);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  const wsContexts = wsRes.ok
    ? summarizeWorkspaceContexts(wsRes.data)
    : { hasPersonal: false, hasReseller: false };
  const activeWs = wsRes.ok
    ? sp.ctx === "business" && wsContexts.hasReseller
      ? pickResellerWorkspace(wsRes.data) ?? pickPersonalWorkspace(wsRes.data)
      : pickPersonalWorkspace(wsRes.data)
    : undefined;

  const { data: profile } = await auth.supabase
    .from("profiles")
    .select("full_name")
    .eq("id", auth.user.id)
    .maybeSingle();

  const tenantType = await getWorkspaceTenantType(auth.supabase, activeWs?.id);

  const metaFullName =
    typeof auth.user.user_metadata?.full_name === "string"
      ? auth.user.user_metadata.full_name.trim()
      : "";
  const metaName =
    typeof auth.user.user_metadata?.name === "string"
      ? auth.user.user_metadata.name.trim()
      : "";
  const fallbackName = metaFullName || metaName || auth.user.email?.split("@")[0] || "Pengguna";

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
      canSwitchWorkspace={wsContexts.hasPersonal && wsContexts.hasReseller}
    />
  );
}
