import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  ensurePersonalWorkspaceForUser,
  getDraftDocumentsByInvitationIds,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import { evaluatePublicationReadiness } from "@/src/modules/invitations/readiness";
import {
  getInvitationEntitlements,
  listActivePackages,
  listWorkspaceOrders,
} from "@/src/modules/billing/supabase-billing";
import {
  isCustomerVisiblePackage,
  type EntitlementsMap,
} from "@/src/modules/billing/packages-catalog";
import { isBillingEnforcementEnabled, mergeEntitlements } from "@/src/modules/billing/entitlements";
import { evaluatePremiumPublishConflicts } from "@/src/modules/billing/premium-features";
import { getMidtransPublicClientConfig } from "@/src/modules/billing/midtrans";
import {
  BillingClient,
  type BillingInvitationItem,
  type BillingInvitationReadinessSummary,
} from "@/src/components/dashboard/billing/BillingClient";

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
    const nextUrl = requestedInvitationId
      ? `/dashboard/billing?invitation=${encodeURIComponent(requestedInvitationId)}`
      : "/dashboard/billing";
    redirect(`/login?next=${encodeURIComponent(nextUrl)}`);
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

  const matchedInitialInvitationId =
    requestedInvitationId && activeInvitations.some((inv) => inv.id === requestedInvitationId)
      ? requestedInvitationId
      : activeInvitations[0]?.id;

  const [invEntitlementEntries, draftDocsByInvId] = await Promise.all([
    Promise.all(
      activeInvitations.map(async (inv) => {
        const res = await getInvitationEntitlements(auth.supabase, inv.id, activeWs.id, {
          isLegacyRoot: inv.isLegacyRoot,
        });
        return [inv.id, res] as const;
      })
    ),
    getDraftDocumentsByInvitationIds(auth.supabase, activeInvitations),
  ]);

  const entitlementsByInvitationId: Record<string, EntitlementsMap> = Object.fromEntries(
    invEntitlementEntries.map(([id, res]) => [id, res.effective])
  );
  const initialEntitlements =
    (matchedInitialInvitationId && entitlementsByInvitationId[matchedInitialInvitationId]) ||
    mergeEntitlements([]);
  const entitlementsSchemaReady =
    invEntitlementEntries.length === 0 || invEntitlementEntries.every(([, res]) => res.schemaReady);

  const readinessByInvitationId: Record<string, BillingInvitationReadinessSummary> = {};
  for (const inv of activeInvitations) {
    const draftDoc = draftDocsByInvId[inv.id];
    const ent = entitlementsByInvitationId[inv.id] ?? mergeEntitlements([]);
    if (!draftDoc) continue;
    const readiness = evaluatePublicationReadiness(draftDoc, inv.slug);
    const premiumEval = evaluatePremiumPublishConflicts(draftDoc, ent);
    readinessByInvitationId[inv.id] = {
      ready: readiness.ready,
      missingCount: readiness.missingCount,
      missingLabels: readiness.checks.filter((c) => !c.passed).map((c) => c.label),
      premiumConflictLabels: premiumEval.conflicts.map((c) => c.label),
      hasPremiumTemplateConflict: premiumEval.conflicts.some(
        (c) => c.featureKey === "premiumTemplate"
      ),
    };
  }

  return (
    <BillingClient
      workspaceId={activeWs.id}
      workspaceName={activeWs.name}
      userEmail={auth.user.email ?? undefined}
      invitations={workspaceInvitations}
      initialInvitationId={matchedInitialInvitationId}
      schemaReady={entitlementsSchemaReady && ordersRes.schemaReady && packagesRes.fromDatabase}
      enforcementEnabled={isBillingEnforcementEnabled()}
      packages={packagesRes.packages.filter(isCustomerVisiblePackage)}
      entitlements={initialEntitlements}
      entitlementsByInvitationId={entitlementsByInvitationId}
      readinessByInvitationId={readinessByInvitationId}
      initialOrders={ordersRes.orders}
      midtransConfig={getMidtransPublicClientConfig()}
    />
  );
}
