import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { syncResellerPointOrderFromMidtrans } from "@/src/modules/reseller/points";

export const dynamic = "force-dynamic";

const SYNC_RATE_RULE = {
  bucket: "reseller-point-sync",
  limit: 60,
  windowMs: 60 * 60 * 1000,
};

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, SYNC_RATE_RULE);
  if (limited) return limited;

  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return fail("ID pesanan poin tidak valid.", 400);
  }

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const result = await syncResellerPointOrderFromMidtrans(auth.ctx, id);
  if (!result.ok) {
    return fail(result.error, result.status);
  }

  return NextResponse.json(
    {
      ok: true,
      order: result.data.order,
      pointsGranted: result.data.pointsGranted,
      balancePoints: result.data.balancePoints,
      availablePoints: result.data.availablePoints,
      activatedReseller: result.data.activatedReseller,
      resellerWorkspaceId: result.data.resellerWorkspaceId,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
