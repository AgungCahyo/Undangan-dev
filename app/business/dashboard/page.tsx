import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { getResellerOverview } from "@/src/modules/reseller/supabase-reseller";
import { getResellerPointSnapshot } from "@/src/modules/reseller/points";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { BusinessDashboardClient } from "@/src/components/business/BusinessDashboardClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";
import {
  pickResellerWorkspace,
  summarizeWorkspaceContexts,
} from "@/src/server/workspace-tenant";
import { getMidtransPublicClientConfig } from "@/src/modules/billing/midtrans";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import { getTemplateCatalogItem } from "@/src/modules/invitations/starter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Dashboard Reseller — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function BusinessDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; template?: string }>;
}) {
  const sp = await searchParams;
  const matchedTemplate = sp.template ? getTemplateCatalogItem(sp.template) : null;
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=%2Fbusiness%2Fdashboard");
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok || wsRes.data.length === 0) {
    redirect("/dashboard");
  }

  const activeWs = pickResellerWorkspace(wsRes.data) ?? wsRes.data[0]!;
  const wsContexts = summarizeWorkspaceContexts(wsRes.data);
  const [overviewRes, pointRes] = await Promise.all([
    getResellerOverview(auth, activeWs.id),
    getResellerPointSnapshot(auth, activeWs.id),
  ]);

  if (!overviewRes.ok) {
    redirect("/dashboard");
  }

  // Strictly block personal accounts from accessing the reseller dashboard.
  if (!isApprovedResellerTenantType(overviewRes.data.workspace.tenantType)) {
    redirect("/business/onboarding");
  }

  const addonEntries = await Promise.all(
    overviewRes.data.invitations.map(async (inv) => {
      const ent = await getInvitationEntitlements(auth.supabase, inv.id, activeWs.id, {
        isLegacyRoot: false,
      });
      return [
        inv.id,
        {
          photoBooth: Boolean(ent.effective.photoBooth),
          photoWall: Boolean(ent.effective.photoWall),
        },
      ] as const;
    })
  );
  const addonsByInvId = new Map(addonEntries);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <WorkspaceHeader
        active="business"
        workspaceName={activeWs.name}
        userEmail={auth.user.email ?? undefined}
        tenantType={overviewRes.data.workspace.tenantType}
        canSwitchWorkspace={wsContexts.hasPersonal && wsContexts.hasReseller}
      />
      <main>
        <BusinessDashboardClient
          initialTab={sp.tab ?? (matchedTemplate ? "create" : undefined)}
          initialTemplateKey={matchedTemplate?.key}
          initialWorkspace={{
            id: overviewRes.data.workspace.id,
            name: overviewRes.data.workspace.name,
            slug: overviewRes.data.workspace.slug,
            tenantType: overviewRes.data.workspace.tenantType,
            status: overviewRes.data.workspace.status,
            businessProfile: overviewRes.data.workspace.businessProfile,
          }}
          initialInvitations={overviewRes.data.invitations.map((inv) => ({
            id: inv.id,
            slug: inv.slug,
            title: inv.title,
            status: inv.status,
            primaryEventDate: inv.primaryEventDate,
            publishedAt: inv.publishedAt,
            expiresAt: inv.expiresAt,
            renewalCount: inv.renewalCount,
            isExpired: inv.isExpired,
            addons: addonsByInvId.get(inv.id) ?? { photoBooth: false, photoWall: false },
          }))}
          initialEditLinks={overviewRes.data.editLinks}
          initialPointSnapshot={pointRes.ok ? pointRes.data : null}
          midtransConfig={getMidtransPublicClientConfig()}
        />
      </main>
    </div>
  );
}
