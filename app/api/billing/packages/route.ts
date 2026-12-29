import { NextResponse } from "next/server";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import { isCustomerVisiblePackage } from "@/src/modules/billing/packages-catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await listActivePackages(false);
  return NextResponse.json(
    {
      packages: result.packages.filter(isCustomerVisiblePackage),
      fromDatabase: result.fromDatabase,
    },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}
