import { NextResponse } from "next/server";
import { serviceClient } from "@/src/server/db";
import { readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { guestViewSchema } from "@/src/lib/validation/public-inputs";

/**
 * Server-side guest view tracking wrapper around `record_guest_view`.
 * Allows revoking direct anon UPDATE/RPC access on `guest_links`.
 */
export const dynamic = "force-dynamic";

const VIEW_RATE_RULE = {
  bucket: "guest-view",
  limit: 30,
  windowMs: 60 * 1000,
};

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, VIEW_RATE_RULE);
  if (limited) return limited;

  const parsed = guestViewSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const db = serviceClient();
  if (!db) {
    return NextResponse.json({ ok: false }, { status: 204 });
  }

  const { error } = await db.rpc("record_guest_view", { guest_slug: parsed.data.slug });
  if (error) {
    console.warn("record_guest_view failed:", error.message);
  }
  return NextResponse.json({ ok: !error });
}
