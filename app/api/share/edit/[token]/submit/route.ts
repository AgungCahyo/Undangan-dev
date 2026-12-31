import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { markShareLinkSubmittedViaEditToken } from "@/src/modules/reseller/supabase-reseller";

export const dynamic = "force-dynamic";

const SUBMIT_RATE_RULE = {
  bucket: "share-edit-submit",
  limit: 15,
  windowMs: 10 * 60 * 1000,
};

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

type RouteContext = { params: Promise<{ token: string }> };

export async function POST(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, SUBMIT_RATE_RULE);
  if (limited) return limited;

  const { token } = await params;
  const submitted = await markShareLinkSubmittedViaEditToken(token);
  if (!submitted.ok) return fail(submitted.error, submitted.status);

  return NextResponse.json({ ok: true, ...submitted.data }, { headers: NO_INDEX_HEADERS });
}
