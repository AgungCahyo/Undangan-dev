import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { wishInputSchema } from "@/src/lib/validation/public-inputs";
import type { WishStatus } from "@/src/types/moderation";

/**
 * Server-side guest wish endpoints.
 * GET  → reads approved wishes scoped to the target invitation.
 * POST → validates input, enforces rate limit, sets `status` & `is_pinned`
 *        server-side, and scopes the row to `invitation_id`.
 */
export const dynamic = "force-dynamic";

const WISH_READ_RULE = {
  bucket: "public-wish-read",
  limit: 60,
  windowMs: 60 * 1000,
};

const WISH_RATE_RULE = {
  bucket: "public-wish",
  limit: 5,
  windowMs: 10 * 60 * 1000,
};

// Matches existing behavior in src/lib/wishes-service.ts; moves decision server-side.
const WISH_APPROVAL_REQUIRED = false;

export async function GET(req: Request) {
  const limited = enforceRateLimit(req, WISH_READ_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("Fitur ucapan belum aktif. Silakan hubungi pengelola undangan.", 503);

  const slug = readInvitationSlugParam(req);
  const scope = await resolveInvitationScope(db, {
    slug: slug || undefined,
    requirePublished: Boolean(slug),
  });
  if (!scope.ok) return fail(scope.error, scope.status);

  let query = db
    .from("wishes")
    .select("id, name, message, created_at, status, is_pinned")
    .eq("status", "approved")
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (scope.invitationId) {
    query = query.eq("invitation_id", scope.invitationId);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching wishes:", error);
    return fail("Gagal memuat ucapan.", 500);
  }

  return NextResponse.json(
    { success: true, wishes: data ?? [] },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, WISH_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("Fitur ucapan belum aktif. Silakan hubungi pengelola undangan.", 500);

  const slugFromQuery = readInvitationSlugParam(req);
  const rawBody = await readJson<unknown>(req);
  const parsed = wishInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data ucapan tidak valid.", 400);
  }

  const rawSlug =
    slugFromQuery ||
    (typeof rawBody === "object" &&
    rawBody !== null &&
    typeof (rawBody as Record<string, unknown>).invitationSlug === "string"
      ? ((rawBody as Record<string, unknown>).invitationSlug as string).trim()
      : "");

  const scope = await resolveInvitationScope(db, {
    slug: rawSlug || undefined,
    requirePublished: Boolean(rawSlug),
  });
  if (!scope.ok) return fail(scope.error, scope.status);

  const status: WishStatus = WISH_APPROVAL_REQUIRED ? "pending" : "approved";
  const insertRow: Record<string, unknown> = {
    name: parsed.data.name,
    message: parsed.data.message,
    status,
    is_pinned: false,
  };
  if (scope.invitationId) insertRow.invitation_id = scope.invitationId;

  const { data, error } = await db
    .from("wishes")
    .insert(insertRow)
    .select("id, name, message, created_at, status, is_pinned");

  if (error) {
    console.error("Error saving wish:", error);
    return fail("Gagal menyimpan ucapan. Silakan coba lagi.", 500);
  }
  if (!data?.length) {
    return fail("Ucapan gagal dimuat kembali.", 500);
  }

  return NextResponse.json({ success: true, data: data[0] }, { status: 201 });
}
