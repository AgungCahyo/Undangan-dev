import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  isApprovedResellerTenantType,
  requireApprovedResellerWorkspace,
} from "@/src/server/reseller-auth";
import { getResellerCreditSnapshot } from "@/src/modules/reseller/credits";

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

  const snap = await getResellerCreditSnapshot(auth.ctx, targetWsId);
  if (!snap.ok) return fail(snap.error, snap.status);

  return NextResponse.json(snap.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
