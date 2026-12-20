import { NextResponse } from "next/server";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readGuestSlug } from "@/src/server/guest-access";

/**
 * Returns only the public display personalization fields for a single guest
 * slug. Prevents direct anon table access and strips all sensitive columns
 * (`access_token`, `phone`, `wa_*`, `category`, `side`, `qr_token`).
 */
export const dynamic = "force-dynamic";

const PROFILE_RATE_RULE = {
  bucket: "guest-profile",
  limit: 60,
  windowMs: 60 * 1000,
};

export async function GET(req: Request) {
  const limited = enforceRateLimit(req, PROFILE_RATE_RULE);
  if (limited) return limited;

  const slug = readGuestSlug(req);
  if (!slug) {
    return NextResponse.json({ guest: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const db = serviceClient();
  if (!db) {
    return NextResponse.json({ guest: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const { data, error } = await db
    .from("guest_links")
    .select("name, relation, personal_note, is_featured")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ guest: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  return NextResponse.json(
    { guest: data },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
