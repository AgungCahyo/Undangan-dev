import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { canUseEditLinkScope } from "@/src/modules/reseller/share-token";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import {
  listInvitationWishes,
  updateInvitationWishModeration,
} from "@/src/modules/invitations/moderation-service";

export const dynamic = "force-dynamic";

const READ_RATE = { bucket: "share-wishes-read", limit: 60, windowMs: 10 * 60 * 1000 };
const WRITE_RATE = { bucket: "share-wishes-write", limit: 40, windowMs: 10 * 60 * 1000 };

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

const moderateWishSchema = z
  .object({
    wishId: z.union([
      z.number().finite(),
      z.string().trim().min(1).max(120),
    ]),
    status: z.enum(["approved", "hidden"], {
      error: "Status moderasi hanya boleh 'approved' atau 'hidden'.",
    }),
  })
  .strict();

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, READ_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "wishes_moderate")) {
    return fail("Tautan ini tidak memiliki izin untuk mengelola ucapan tamu.", 403);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await listInvitationWishes(db, resolved.data.invitationId);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, { headers: NO_INDEX_HEADERS });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, WRITE_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "wishes_moderate")) {
    return fail("Tautan ini tidak memiliki izin untuk mengubah status ucapan tamu.", 403);
  }

  const parsed = moderateWishSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan moderasi ucapan tidak valid.", 400);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await updateInvitationWishModeration(
    db,
    resolved.data.invitationId,
    parsed.data.wishId,
    parsed.data.status
  );
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { headers: NO_INDEX_HEADERS });
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Tautan ini tidak diizinkan menghapus ucapan secara permanen." },
    { status: 405, headers: NO_INDEX_HEADERS }
  );
}
