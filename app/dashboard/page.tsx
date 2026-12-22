import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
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
  searchParams: Promise<{ template?: string }>;
}) {
  const { template } = await searchParams;
  const matchedTemplate = template ? getStarterTemplate(template) : null;
  const nextPath = matchedTemplate
    ? `/dashboard?template=${encodeURIComponent(matchedTemplate.slug)}`
    : "/dashboard";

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
        schemaError={invRes.error}
      />
    );
  }

  const activeWs = wsRes.data[0];
  const [ordersRes, entEntries, draftDocsByInvId] = await Promise.all([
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
      initialInvitations={invRes.data}
      entitlementsByInvitationId={entitlementsByInvitationId}
      previewByInvitationId={previewByInvitationId}
      orders={ordersRes.orders}
      initialTemplateKey={matchedTemplate?.key}
    />
  );
}
