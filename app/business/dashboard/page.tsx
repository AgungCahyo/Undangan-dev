import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  ensurePersonalWorkspaceForUser,
  getDraftDocumentsByInvitationIds,
} from "@/src/modules/invitations/supabase-repository";
import { getResellerOverview } from "@/src/modules/reseller/supabase-reseller";
import { getResellerPointSnapshot } from "@/src/modules/reseller/points";
import { getCurrentEpochMs } from "@/src/modules/reseller/format-id";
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
import { getTemplateCatalogItem as getCatalogTemplate } from "@/src/modules/invitations/templates-catalog";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { themes } from "@/src/data/theme";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Dashboard Reseller — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function BusinessDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; template?: string; invitation?: string }>;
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

  const [addonEntries, draftDocsByInvId] = await Promise.all([
    Promise.all(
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
    ),
    getDraftDocumentsByInvitationIds(
      auth.supabase,
      overviewRes.data.invitations.map((inv) => ({
        id: inv.id,
        draftRevisionId: inv.draftRevisionId ?? null,
      }))
    ),
  ]);
  const addonsByInvId = new Map(addonEntries);
  const serverNowMs = getCurrentEpochMs();

  return (
    <BusinessDashboardClient
      initialTab={sp.tab ?? (matchedTemplate ? "create" : undefined)}
      initialInvitationId={sp.invitation}
      initialTemplateKey={matchedTemplate?.key}
      userEmail={auth.user.email ?? undefined}
      canSwitchWorkspace={wsContexts.hasPersonal && wsContexts.hasReseller}
      serverNowMs={serverNowMs}
      initialWorkspace={{
        id: overviewRes.data.workspace.id,
        name: overviewRes.data.workspace.name,
        slug: overviewRes.data.workspace.slug,
        tenantType: overviewRes.data.workspace.tenantType,
        status: overviewRes.data.workspace.status,
        businessProfile: overviewRes.data.workspace.businessProfile,
      }}
      initialInvitations={overviewRes.data.invitations.map((inv) => {
        const doc = draftDocsByInvId[inv.id];
        const tpl = doc?.template?.id ? getCatalogTemplate(doc.template.id) : null;
        const themeKey = doc?.theme?.name ?? tpl?.theme ?? "gold";
        const themeObj = themes[themeKey] ?? themes.gold;
        const rawCover = doc?.cover?.image || "";

        return {
          id: inv.id,
          slug: inv.slug,
          title: inv.title,
          status: inv.status,
          primaryEventDate: inv.primaryEventDate,
          publishedAt: inv.publishedAt,
          expiresAt: inv.expiresAt,
          renewalCount: inv.renewalCount,
          isExpired: inv.isExpired,
          updatedAt: inv.updatedAt ?? null,
          hasUnpublishedChanges: inv.hasUnpublishedChanges ?? false,
          addons: addonsByInvId.get(inv.id) ?? { photoBooth: false, photoWall: false },
          preview: {
            coverImage: rawCover ? resolvePreviewImageUrl(rawCover, 640) : "",
            coupleLabel: doc?.couple?.displayPair || inv.title,
            templateLabel: tpl?.label ?? "Desain Undangan",
            accentColor: themeObj.accent,
            templateId: doc?.template?.id ?? "editorial-gold",
            templateVersion: doc?.template?.version ?? undefined,
          },
        };
      })}
      initialEditLinks={overviewRes.data.editLinks}
      initialPointSnapshot={pointRes.ok ? pointRes.data : null}
      midtransConfig={getMidtransPublicClientConfig()}
    />
  );
}
