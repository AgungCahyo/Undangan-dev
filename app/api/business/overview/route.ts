import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { getResellerOverview } from "@/src/modules/reseller/supabase-reseller";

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
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const overview = await getResellerOverview(auth.ctx, targetWsId);
  if (!overview.ok) return fail(overview.error, overview.status);

  return NextResponse.json(overview.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
