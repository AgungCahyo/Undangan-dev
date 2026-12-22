import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import {
  getInvitationEntitlements,
  listWorkspaceOrders,
} from "@/src/modules/billing/supabase-billing";
import type { EntitlementsMap } from "@/src/modules/billing/packages-catalog";
import { DashboardClient } from "@/src/components/dashboard/DashboardClient";

import { getTemplateCatalogItem } from "@/src/modules/invitations/starter";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Dashboard — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template } = await searchParams;
  const matchedTemplate = template ? getTemplateCatalogItem(template) : null;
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
  const [ordersRes, entEntries] = await Promise.all([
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
  ]);

  const entitlementsByInvitationId: Record<string, EntitlementsMap> =
    Object.fromEntries(entEntries);

  return (
    <DashboardClient
      userEmail={auth.user.email ?? ""}
      workspaces={wsRes.data}
      initialInvitations={invRes.data}
      entitlementsByInvitationId={entitlementsByInvitationId}
      orders={ordersRes.orders}
      initialTemplateKey={matchedTemplate?.key}
    />
  );
}
