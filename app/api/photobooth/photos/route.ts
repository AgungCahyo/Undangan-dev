import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { PHOTO_COLUMNS } from "@/src/types/photo";

export const dynamic = "force-dynamic";

const READ_RATE_RULE = {
  bucket: "public-photobooth-read",
  limit: 120,
  windowMs: 60 * 1000,
};

/**
 * Public PhotoWall read endpoint: returns ONLY `approved` photos scoped strictly
 * to the requested invitation (`?invitation=<slug>`) or legacy root.
 */
export async function GET(req: Request) {
  const limited = enforceRateLimit(req, READ_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) {
    return NextResponse.json(
      { photos: [], notConfigured: true },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const slug = readInvitationSlugParam(req);
  const scope = await resolveInvitationScope(db, {
    slug: slug || undefined,
    requirePublished: Boolean(slug),
  });
  if (!scope.ok) return fail(scope.error, scope.status);

  let query = db
    .from("photobooth_photos")
    .select(PHOTO_COLUMNS)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(120);

  if (scope.invitationId) {
    query = query.eq("invitation_id", scope.invitationId);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching approved photos:", error);
    return fail("Gagal memuat foto.", 500);
  }

  return NextResponse.json(
    { photos: data ?? [] },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
