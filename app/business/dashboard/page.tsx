import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { getResellerOverview } from "@/src/modules/reseller/supabase-reseller";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { BusinessDashboardClient } from "@/src/components/business/BusinessDashboardClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Dashboard Reseller — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function BusinessDashboardPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=%2Fbusiness%2Fdashboard");
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok || wsRes.data.length === 0) {
    redirect("/dashboard");
  }

  const activeWs = wsRes.data[0]!;
  const overviewRes = await getResellerOverview(auth, activeWs.id);

  if (!overviewRes.ok) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <WorkspaceHeader
        active="business"
        workspaceName={activeWs.name}
        userEmail={auth.user.email ?? undefined}
        tenantType={overviewRes.data.workspace.tenantType}
      />
      <main>
        <BusinessDashboardClient initialData={overviewRes.data} />
      </main>
    </div>
  );
}
