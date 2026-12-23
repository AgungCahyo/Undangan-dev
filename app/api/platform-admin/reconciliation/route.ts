import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { runPaymentReconciliationAudit } from "@/src/modules/billing/reconciliation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const result = await runPaymentReconciliationAudit();
  if (!result.ok) {
    return fail(result.error, result.status);
  }

  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
