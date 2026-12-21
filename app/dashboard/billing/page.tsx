import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import {
  getInvitationEntitlements,
  listActivePackages,
  listWorkspaceOrders,
} from "@/src/modules/billing/supabase-billing";
import type { EntitlementsMap } from "@/src/modules/billing/packages-catalog";
import { isBillingEnforcementEnabled, mergeEntitlements } from "@/src/modules/billing/entitlements";
import { getMidtransPublicClientConfig } from "@/src/modules/billing/midtrans";
import { BillingClient } from "@/src/components/dashboard/billing/BillingClient";

import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Paket & Tagihan — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function DashboardBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ invitation?: string }>;
}) {
  const { invitation: requestedInvitationId } = await searchParams;
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=%2Fdashboard%2Fbilling");
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok || wsRes.data.length === 0) {
    redirect("/dashboard");
  }

  const activeWs = wsRes.data[0]!;
  const [packagesRes, ordersRes, invRes] = await Promise.all([
    listActivePackages(false),
    listWorkspaceOrders(auth.supabase, activeWs.id),
    listUserInvitations(auth.supabase),
  ]);

  const activeInvitations = invRes.ok
    ? invRes.data.filter((inv) => inv.workspaceId === activeWs.id && inv.status !== "archived")
    : [];

  const workspaceInvitations = activeInvitations.map((inv) => ({
    id: inv.id,
    title: inv.title,
    slug: inv.slug,
  }));

  const matchedInitialInvitationId =
    requestedInvitationId && activeInvitations.some((inv) => inv.id === requestedInvitationId)
      ? requestedInvitationId
      : activeInvitations[0]?.id;

  const invEntitlementEntries = await Promise.all(
    activeInvitations.map(async (inv) => {
      const res = await getInvitationEntitlements(auth.supabase, inv.id, activeWs.id, {
        isLegacyRoot: inv.isLegacyRoot,
      });
      return [inv.id, res] as const;
    })
  );
  const entitlementsByInvitationId: Record<string, EntitlementsMap> = Object.fromEntries(
    invEntitlementEntries.map(([id, res]) => [id, res.effective])
  );
  const initialEntitlements =
    (matchedInitialInvitationId && entitlementsByInvitationId[matchedInitialInvitationId]) ||
    mergeEntitlements([]);
  const entitlementsSchemaReady =
    invEntitlementEntries.length === 0 || invEntitlementEntries.every(([, res]) => res.schemaReady);

  return (
    <BillingClient
      workspaceId={activeWs.id}
      workspaceName={activeWs.name}
      userEmail={auth.user.email ?? undefined}
      invitations={workspaceInvitations}
      initialInvitationId={matchedInitialInvitationId}
      schemaReady={entitlementsSchemaReady && ordersRes.schemaReady && packagesRes.fromDatabase}
      enforcementEnabled={isBillingEnforcementEnabled()}
      packages={packagesRes.packages}
      entitlements={initialEntitlements}
      entitlementsByInvitationId={entitlementsByInvitationId}
      initialOrders={ordersRes.orders}
      midtransConfig={getMidtransPublicClientConfig()}
    />
  );
}
