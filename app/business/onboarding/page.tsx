import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { getResellerApplicationForWorkspace } from "@/src/modules/reseller/applications";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { BusinessOnboardingClient } from "@/src/components/business/BusinessOnboardingClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Pengajuan Reseller — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function BusinessOnboardingPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=%2Fbusiness%2Fonboarding");
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok || wsRes.data.length === 0) {
    redirect("/dashboard");
  }

  const activeWs = wsRes.data.find((w) => w.role === "owner") ?? wsRes.data[0]!;
  const appRes = await getResellerApplicationForWorkspace(auth, activeWs.id);

  if (!appRes.ok) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <WorkspaceHeader
        active={appRes.data.workspace.tenantType !== "personal" ? "business" : undefined}
        workspaceName={activeWs.name}
        userEmail={auth.user.email ?? undefined}
        tenantType={appRes.data.workspace.tenantType}
      />
      <main>
        <BusinessOnboardingClient
          workspaceId={activeWs.id}
          schemaReady={appRes.data.schemaReady}
          tenantType={appRes.data.workspace.tenantType}
          accountStatus={appRes.data.workspace.status}
          initialApplication={appRes.data.application}
          initialBusinessName={String(
            appRes.data.application?.businessName ??
              appRes.data.workspace.businessProfile.displayName ??
              activeWs.name ??
              ""
          )}
          initialCity={String(
            appRes.data.application?.city ?? appRes.data.workspace.businessProfile.city ?? ""
          )}
          initialWhatsapp={String(
            appRes.data.application?.whatsapp ?? appRes.data.workspace.businessProfile.whatsapp ?? ""
          )}
          initialEmail={String(
            appRes.data.application?.email ??
              appRes.data.workspace.businessProfile.email ??
              auth.user.email ??
              ""
          )}
          initialDescription={String(
            appRes.data.application?.description ??
              appRes.data.workspace.businessProfile.description ??
              ""
          )}
          canManage={activeWs.role === "owner"}
        />
      </main>
    </div>
  );
}
