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
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import {
  getInvitationEntitlements,
  listActivePackages,
  listWorkspaceOrders,
} from "@/src/modules/billing/supabase-billing";
import {
  isCustomerVisiblePackage,
  type EntitlementsMap,
} from "@/src/modules/billing/packages-catalog";
import { getMidtransPublicClientConfig } from "@/src/modules/billing/midtrans";
import {
  BillingClient,
  type BillingInvitationItem,
} from "@/src/components/dashboard/billing/BillingClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Paket & Pembayaran — ${BRAND_META_SUFFIX}`,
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
    const nextUrl = requestedInvitationId
      ? `/dashboard/billing?invitation=${encodeURIComponent(requestedInvitationId)}`
      : "/dashboard/billing";
    redirect(`/login?next=${encodeURIComponent(nextUrl)}`);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok || wsRes.data.length === 0) {
    redirect("/dashboard");
  }

  const activeWs = pickPersonalWorkspace(wsRes.data);
  if (!activeWs) {
    redirect("/dashboard");
  }
  const wsContexts = summarizeWorkspaceContexts(wsRes.data);
  const [packagesRes, ordersRes, invRes, tenantType] = await Promise.all([
    listActivePackages(false),
    listWorkspaceOrders(auth.supabase, activeWs.id),
    listUserInvitations(auth.supabase),
    getWorkspaceTenantType(auth.supabase, activeWs.id),
  ]);

  const activeInvitations = invRes.ok
    ? invRes.data.filter((inv) => inv.workspaceId === activeWs.id && inv.status !== "archived")
    : [];

  const workspaceInvitations: BillingInvitationItem[] = activeInvitations.map((inv) => ({
    id: inv.id,
    title: inv.title,
    slug: inv.slug,
    status: inv.status,
    isLegacyRoot: inv.isLegacyRoot,
    publishedAt: inv.publishedAt,
    expiresAt: inv.expiresAt ?? null,
    graceEndsAt: inv.graceEndsAt ?? null,
    hasUnpublishedChanges: inv.hasUnpublishedChanges,
    renewalCount: inv.renewalCount ?? 0,
  }));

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
  const entitlementsSchemaReady =
    invEntitlementEntries.length === 0 || invEntitlementEntries.every(([, res]) => res.schemaReady);

  return (
    <BillingClient
      workspaceId={activeWs.id}
      workspaceName={activeWs.name}
      userEmail={auth.user.email ?? undefined}
      tenantType={tenantType}
      canSwitchWorkspace={wsContexts.hasPersonal && wsContexts.hasReseller}
      invitations={workspaceInvitations}
      initialInvitationId={
        requestedInvitationId && activeInvitations.some((i) => i.id === requestedInvitationId)
          ? requestedInvitationId
          : undefined
      }
      schemaReady={entitlementsSchemaReady && ordersRes.schemaReady && packagesRes.fromDatabase}
      packages={packagesRes.packages.filter(isCustomerVisiblePackage)}
      entitlementsByInvitationId={entitlementsByInvitationId}
      initialOrders={ordersRes.orders}
      midtransConfig={getMidtransPublicClientConfig()}
    />
  );
}
