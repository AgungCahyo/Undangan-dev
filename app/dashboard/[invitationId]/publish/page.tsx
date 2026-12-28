import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireWorkspaceRole } from "@/src/server/auth";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  ensurePersonalWorkspaceForUser,
  getUserInvitationDetail,
} from "@/src/modules/invitations/supabase-repository";
import { evaluatePublicationReadiness } from "@/src/modules/invitations/readiness";
import {
  listActivePackages,
  listWorkspaceOrders,
} from "@/src/modules/billing/supabase-billing";
import {
  isCustomerVisiblePackage,
  isPersonalPhotoAddonCode,
} from "@/src/modules/billing/packages-catalog";
import { getMidtransPublicClientConfig } from "@/src/modules/billing/midtrans";
import { getTemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";
import { getResellerPointSnapshot } from "@/src/modules/reseller/points";
import { PublishConfirmationClient } from "@/src/components/dashboard/billing/PublishConfirmationClient";
import { ResellerPublishPageClient } from "@/src/components/business/ResellerPublishPageClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Terbitkan Undangan — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function DashboardInvitationPublishPage({
  params,
  searchParams,
}: {
  params: Promise<{ invitationId: string }>;
  searchParams?: Promise<{ addon?: string | string[] }>;
}) {
  const { invitationId } = await params;
  const resolvedSearch = (await searchParams) ?? {};
  const requestedAddon = Array.isArray(resolvedSearch.addon)
    ? resolvedSearch.addon[0]
    : resolvedSearch.addon;
  const normalizedAddon = (requestedAddon ?? "").trim().toLowerCase();
  const requestedPhotoBooth = normalizedAddon === "photobooth";
  const initialWantPhotoBooth =
    requestedPhotoBooth || false;

  if (!UUID_RE.test(invitationId)) {
    notFound();
  }

  const access = await requireWorkspaceRole(invitationId, ["owner", "editor"]);
  if (access.res) {
    if (access.res.status === 401 || access.res.status === 500) {
      redirect(`/login?next=${encodeURIComponent(`/dashboard/${invitationId}/publish`)}`);
    }
    notFound();
  }

  const [detailRes, wsRes, tenantType] = await Promise.all([
    getUserInvitationDetail(access.ctx, invitationId, access.role),
    ensurePersonalWorkspaceForUser(access.ctx),
    getWorkspaceTenantType(access.ctx.supabase, access.workspaceId),
  ]);

  if (!detailRes.ok) {
    notFound();
  }

  const detail = detailRes.data;
  const { invitation, draftDocument, entitlements } = detail;
  const activeWs = wsRes.ok
    ? wsRes.data.find((w) => w.id === access.workspaceId) ?? wsRes.data[0]
    : undefined;

  const readiness = evaluatePublicationReadiness(draftDocument, invitation.slug);
  const tpl = draftDocument.template?.id
    ? getTemplateCatalogItem(draftDocument.template.id)
    : null;
  const rawCover = draftDocument.cover?.image || "";
  const preview = {
    coverImage: rawCover ? resolvePreviewImageUrl(rawCover, 640) : "",
    coupleLabel: draftDocument.couple?.displayPair || invitation.title,
    templateLabel: tpl?.label ?? "Desain Undangan",
  };

  if (isApprovedResellerTenantType(tenantType)) {
    const pointRes = await getResellerPointSnapshot(access.ctx, access.workspaceId, 10);
    return (
      <ResellerPublishPageClient
        workspaceId={access.workspaceId}
        workspaceName={activeWs?.name ?? "Dashboard Reseller"}
        userEmail={access.ctx.user.email ?? undefined}
        tenantType={tenantType as "reseller" | "whitelabel"}
        invitation={{
          id: invitation.id,
          title: invitation.title,
          slug: invitation.slug,
          status: invitation.status,
          publishedAt: invitation.publishedAt,
          expiresAt: invitation.expiresAt ?? null,
          hasUnpublishedChanges: invitation.hasUnpublishedChanges,
        }}
        preview={preview}
        readiness={readiness}
        pointSnapshot={pointRes.ok ? pointRes.data : null}
        highlightPhotoAddons={
          initialWantPhotoBooth || Boolean(draftDocument.features?.photoBooth)
        }
      />
    );
  }

  const [packagesRes, ordersRes] = await Promise.all([
    listActivePackages(false),
    listWorkspaceOrders(access.ctx.supabase, access.workspaceId),
  ]);

  const visiblePackages = packagesRes.packages.filter(isCustomerVisiblePackage);
  const paidPlans = visiblePackages.filter((p) => p.kind === "plan" && p.priceIdr > 0);
  const photoAddons = visiblePackages.filter((p) => isPersonalPhotoAddonCode(p.code));
  const customDomainAddon =
    visiblePackages.find((p) => p.code === "addon-custom-domain") ?? null;

  return (
    <PublishConfirmationClient
      workspaceId={access.workspaceId}
      workspaceName={activeWs?.name ?? "Undangan Saya"}
      userEmail={access.ctx.user.email ?? undefined}
      tenantType={tenantType}
      invitation={{
        id: invitation.id,
        title: invitation.title,
        slug: invitation.slug,
        status: invitation.status,
        isLegacyRoot: invitation.isLegacyRoot,
        publishedAt: invitation.publishedAt,
        expiresAt: invitation.expiresAt ?? null,
        graceEndsAt: invitation.graceEndsAt ?? null,
        hasUnpublishedChanges: invitation.hasUnpublishedChanges,
        renewalCount: invitation.renewalCount ?? 0,
      }}
      preview={preview}
      readiness={readiness}
      initialEntitlements={entitlements}
      initialOrders={ordersRes.orders}
      plans={paidPlans}
      photoAddons={photoAddons}
      customDomainAddon={customDomainAddon}
      midtransConfig={getMidtransPublicClientConfig()}
      initialWantPhotoBooth={
        initialWantPhotoBooth || Boolean(draftDocument.features?.photoBooth)
      }
    />
  );
}
