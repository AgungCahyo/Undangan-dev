import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireWorkspaceRole } from "@/src/server/auth";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { getUserInvitationDetail } from "@/src/modules/invitations/supabase-repository";
import { InvitationWorkspaceClient } from "@/src/components/dashboard/InvitationWorkspaceClient";

import { BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Buat & Kelola Undangan — ${BRAND_NAME}`,
  robots: { index: false, follow: false },
};

export default async function DashboardInvitationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ invitationId: string }>;
  searchParams: Promise<{ tab?: string; step?: string; section?: string }>;
}) {
  const { invitationId } = await params;
  const { tab, step, section } = await searchParams;

  if (!UUID_RE.test(invitationId)) {
    notFound();
  }

  const access = await requireWorkspaceRole(invitationId, [
    "owner",
    "editor",
    "moderator",
    "viewer",
  ]);

  if (access.res) {
    if (access.res.status === 401 || access.res.status === 500) {
      redirect(`/login?next=${encodeURIComponent(`/dashboard/${invitationId}`)}`);
    }
    notFound();
  }

  const [detail, tenantType] = await Promise.all([
    getUserInvitationDetail(access.ctx, invitationId, access.role),
    getWorkspaceTenantType(access.ctx.supabase, access.workspaceId),
  ]);
  if (!detail.ok) {
    notFound();
  }

  return (
    <InvitationWorkspaceClient
      initialDetail={detail.data}
      initialTab={tab}
      initialStep={step}
      initialSection={section}
      tenantType={tenantType}
    />
  );
}
