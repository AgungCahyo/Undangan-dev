import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  isApprovedResellerTenantType,
  requireApprovedResellerWorkspace,
} from "@/src/server/reseller-auth";
import { getResellerOverview } from "@/src/modules/reseller/supabase-reseller";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const requested = new URL(req.url).searchParams.get("workspaceId");
  const targetWsId =
    requested && UUID_RE.test(requested)
      ? wsRes.data.find((w) => w.id === requested)?.id
      : (
          wsRes.data.find((w) => isApprovedResellerTenantType(w.tenantType ?? "personal")) ??
          wsRes.data[0]
        )?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const access = await requireApprovedResellerWorkspace(auth.ctx, targetWsId, {
    allowedRoles: ["owner", "editor", "viewer"],
    requireActive: false,
  });
  if (!access.ok) return fail(access.error, access.status);

  const overview = await getResellerOverview(auth.ctx, targetWsId);
  if (!overview.ok) return fail(overview.error, overview.status);

  const addonEntries = await Promise.all(
    overview.data.invitations.map(async (inv) => {
      const ent = await getInvitationEntitlements(auth.ctx.supabase, inv.id, targetWsId, {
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

  return NextResponse.json(
    {
      schemaReady: overview.data.schemaReady,
      workspace: {
        id: overview.data.workspace.id,
        name: overview.data.workspace.name,
        slug: overview.data.workspace.slug,
        tenantType: overview.data.workspace.tenantType,
        status: overview.data.workspace.status,
        businessProfile: overview.data.workspace.businessProfile,
      },
      stats: {
        activeInvitations: overview.data.stats.activeInvitations,
        expiredInvitations: overview.data.stats.expiredInvitations,
        draftInvitations: overview.data.stats.draftInvitations,
        totalInvitations: overview.data.invitations.length,
      },
      invitations: overview.data.invitations.map((inv) => ({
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
      })),
      editLinks: overview.data.editLinks,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
