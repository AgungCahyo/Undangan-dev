import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { canUseEditLinkScope } from "@/src/modules/reseller/share-token";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import {
  listInvitationPhotos,
  updateInvitationPhotoModeration,
} from "@/src/modules/invitations/moderation-service";

export const dynamic = "force-dynamic";

const READ_RATE = { bucket: "share-photos-read", limit: 60, windowMs: 10 * 60 * 1000 };
const WRITE_RATE = { bucket: "share-photos-write", limit: 40, windowMs: 10 * 60 * 1000 };

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

const moderatePhotoSchema = z
  .object({
    photoId: z.string().regex(UUID_RE, "ID foto tidak valid."),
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

  if (!canUseEditLinkScope(resolved.data.scopes, "photos_moderate")) {
    return fail("Tautan ini tidak memiliki izin untuk mengelola foto PhotoWall.", 403);
  }
  if (!resolved.data.photoWallEntitled) {
    return fail("Layanan PhotoWall belum aktif untuk undangan ini.", 403);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await listInvitationPhotos(db, resolved.data.invitationId);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, { headers: NO_INDEX_HEADERS });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, WRITE_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "photos_moderate")) {
    return fail("Tautan ini tidak memiliki izin untuk mengubah status foto PhotoWall.", 403);
  }
  if (!resolved.data.photoWallEntitled) {
    return fail("Layanan PhotoWall belum aktif untuk undangan ini.", 403);
  }

  const parsed = moderatePhotoSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan moderasi foto tidak valid.", 400);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await updateInvitationPhotoModeration(
    db,
    resolved.data.invitationId,
    parsed.data.photoId,
    parsed.data.status
  );
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { headers: NO_INDEX_HEADERS });
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Tautan ini tidak diizinkan menghapus foto secara permanen." },
    { status: 405, headers: NO_INDEX_HEADERS }
  );
}
