import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  pickPersonalWorkspace,
  summarizeWorkspaceContexts,
} from "@/src/server/workspace-tenant";
import { getResellerActivationSnapshot } from "@/src/modules/reseller/points";
import { getMidtransPublicClientConfig } from "@/src/modules/billing/midtrans";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { BusinessOnboardingClient } from "@/src/components/business/BusinessOnboardingClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Aktivasi Reseller — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function BusinessOnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkOrder?: string }>;
}) {
  const sp = await searchParams;
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=%2Fbusiness%2Fonboarding");
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok || wsRes.data.length === 0) {
    redirect("/dashboard");
  }

  const wsContexts = summarizeWorkspaceContexts(wsRes.data);
  if (
    wsContexts.hasReseller &&
    wsContexts.resellerWorkspace &&
    wsContexts.resellerWorkspace.status !== "suspended"
  ) {
    redirect("/business/dashboard");
  }

  const personalWs = pickPersonalWorkspace(wsRes.data) ?? wsRes.data[0]!;
  const activationRes = await getResellerActivationSnapshot(auth, personalWs.id);

  if (activationRes.ok && activationRes.data.hasActiveReseller) {
    redirect("/business/dashboard");
  }

  const snapshot = activationRes.ok
    ? activationRes.data
    : {
        schemaReady: false,
        workspaceId: personalWs.id,
        hasActiveReseller: false,
        hasSuspendedReseller: false,
        resellerWorkspaceId: null,
        packages: [],
        orders: [],
      };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <WorkspaceHeader
        workspaceName={personalWs.name}
        userEmail={auth.user.email ?? undefined}
        tenantType="personal"
        canSwitchWorkspace={wsContexts.hasPersonal && wsContexts.hasReseller}
      />
      <main>
        <BusinessOnboardingClient
          workspaceId={personalWs.id}
          initialSnapshot={snapshot}
          initialCheckOrderId={sp.checkOrder}
          midtransConfig={getMidtransPublicClientConfig()}
          canManage={personalWs.role === "owner"}
        />
      </main>
    </div>
  );
}
