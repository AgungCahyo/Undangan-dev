import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { getPlatformAdminOverview } from "@/src/modules/billing/supabase-billing";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const overview = await getPlatformAdminOverview();
  if (!overview.ok) {
    return fail(overview.error, overview.status);
  }

  return NextResponse.json(overview.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
