import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { sanitizeDashboardReturnPath } from "@/src/modules/billing/midtrans";
import { createOrGetOrderSnapToken } from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

const SNAP_RATE_RULE = {
  bucket: "dashboard-order-snap",
  limit: 30,
  windowMs: 60 * 60 * 1000,
};

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, SNAP_RATE_RULE);
  if (limited) return limited;

  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return fail("ID pesanan tidak valid.", 400);
  }

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const body = (await req.json().catch(() => null)) as { returnPath?: unknown } | null;
  const safeReturnPath =
    sanitizeDashboardReturnPath(
      typeof body?.returnPath === "string" ? body.returnPath : null
    ) ?? "/dashboard/billing";

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  const finishUrl = siteUrl ? `${siteUrl}${safeReturnPath}` : null;

  const result = await createOrGetOrderSnapToken(auth.ctx, id, { finishUrl });
  if (!result.ok) {
    return fail(result.error, result.status);
  }

  return NextResponse.json(
    {
      ok: true,
      order: result.data.order,
      snapToken: result.data.snapToken,
      redirectUrl: result.data.redirectUrl,
      environment: result.data.environment,
      reused: result.data.reused,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
