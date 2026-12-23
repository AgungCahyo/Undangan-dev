import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  getWorkspaceTenantType,
  pickPersonalWorkspace,
  summarizeWorkspaceContexts,
} from "@/src/server/workspace-tenant";
import {
  ensurePersonalWorkspaceForUser,
  getDraftDocumentsByInvitationIds,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import {
  getInvitationEntitlements,
  listWorkspaceOrders,
} from "@/src/modules/billing/supabase-billing";
import type { EntitlementsMap } from "@/src/modules/billing/packages-catalog";
import { DashboardClient } from "@/src/components/dashboard/DashboardClient";
import { getTemplateCatalogItem as getStarterTemplate } from "@/src/modules/invitations/starter";
import { getTemplateCatalogItem as getCatalogTemplate } from "@/src/modules/invitations/templates-catalog";
import { buildPublicTemplateSummaries } from "@/src/modules/invitations/template-summaries";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { themes } from "@/src/data/theme";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Undangan Saya — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export interface DashboardInvitationPreview {
  coverImage: string;
  coupleLabel: string;
  templateLabel: string;
  accentColor: string;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; view?: string }>;
}) {
  const { template, view } = await searchParams;
  const matchedTemplate = template ? getStarterTemplate(template) : null;
  const initialView =
    view === "templates" || matchedTemplate
      ? "templates"
      : view === "invitations"
        ? "invitations"
        : undefined;
  const nextPath = matchedTemplate
    ? `/dashboard?template=${encodeURIComponent(matchedTemplate.slug)}`
    : view === "templates"
      ? "/dashboard?view=templates"
      : "/dashboard";

  const templateSummaries = buildPublicTemplateSummaries();

  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok) {
    return (
      <DashboardClient
        userEmail={auth.user.email ?? ""}
        workspaces={[]}
        initialInvitations={[]}
        templates={templateSummaries}
        schemaError={wsRes.error}
      />
    );
  }

  const invRes = await listUserInvitations(auth.supabase);
  if (!invRes.ok) {
    return (
      <DashboardClient
        userEmail={auth.user.email ?? ""}
        workspaces={wsRes.data}
        initialInvitations={[]}
        templates={templateSummaries}
        schemaError={invRes.error}
      />
    );
  }

  const activeWs = pickPersonalWorkspace(wsRes.data);
  const wsContexts = summarizeWorkspaceContexts(wsRes.data);
  const [ordersRes, entEntries, draftDocsByInvId, tenantType] = await Promise.all([
    activeWs
      ? listWorkspaceOrders(auth.supabase, activeWs.id)
      : Promise.resolve({ orders: [], schemaReady: true }),
    Promise.all(
      invRes.data.map(async (inv) => {
        const res = await getInvitationEntitlements(auth.supabase, inv.id, inv.workspaceId, {
          isLegacyRoot: inv.isLegacyRoot,
        });
        return [inv.id, res.effective] as const;
      })
    ),
    getDraftDocumentsByInvitationIds(auth.supabase, invRes.data),
    getWorkspaceTenantType(auth.supabase, activeWs?.id),
  ]);

  const entitlementsByInvitationId: Record<string, EntitlementsMap> =
    Object.fromEntries(entEntries);

  const previewByInvitationId: Record<string, DashboardInvitationPreview> = {};
  for (const inv of invRes.data) {
    const doc = draftDocsByInvId[inv.id];
    const tpl = doc?.template?.id ? getCatalogTemplate(doc.template.id) : null;
    const themeKey = doc?.theme?.name ?? tpl?.theme ?? "gold";
    const themeObj = themes[themeKey] ?? themes.gold;
    const rawCover = doc?.cover?.image || tpl?.previewImage || "";

    previewByInvitationId[inv.id] = {
      coverImage: rawCover ? resolvePreviewImageUrl(rawCover, 640) : "",
      coupleLabel: doc?.couple?.displayPair || inv.title,
      templateLabel: tpl?.label ?? "Desain Undangan",
      accentColor: themeObj.accent,
    };
  }

  return (
    <DashboardClient
      userEmail={auth.user.email ?? ""}
      workspaces={wsRes.data}
      tenantType={tenantType}
      canSwitchWorkspace={wsContexts.hasPersonal && wsContexts.hasReseller}
      templates={templateSummaries}
      initialInvitations={invRes.data}
      entitlementsByInvitationId={entitlementsByInvitationId}
      previewByInvitationId={previewByInvitationId}
      orders={ordersRes.orders}
      initialTemplateKey={matchedTemplate?.key}
      initialView={initialView}
    />
  );
}
