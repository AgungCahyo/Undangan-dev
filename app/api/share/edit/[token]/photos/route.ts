import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { canUseEditLinkScope } from "@/src/modules/reseller/share-token";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  isShareModerationDecision,
  listInvitationPhotos,
  updateInvitationPhotoModeration,
} from "@/src/modules/invitations/moderation-service";

export const dynamic = "force-dynamic";

const READ_RATE = { bucket: "share-photos-read", limit: 80, windowMs: 10 * 60 * 1000 };
const WRITE_RATE = { bucket: "share-photos-write", limit: 40, windowMs: 10 * 60 * 1000 };

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, READ_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "photos_moderate")) {
    return fail("Tautan ini tidak memiliki izin untuk memoderasi PhotoWall.", 403);
  }
  if (!resolved.data.photoWallEntitled) {
    return fail("Fitur PhotoWall belum aktif pada undangan ini.", 403);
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
    return fail("Tautan ini tidak memiliki izin untuk memoderasi PhotoWall.", 403);
  }
  if (!resolved.data.photoWallEntitled) {
    return fail("Fitur PhotoWall belum aktif pada undangan ini.", 403);
  }

  const body = await readJson<{
    photoId?: unknown;
    status?: unknown;
  }>(req);

  if (typeof body.photoId !== "string" || !UUID_RE.test(body.photoId)) {
    return fail("ID foto tidak valid.", 400);
  }
  if (!isShareModerationDecision(body.status)) {
    return fail("Status moderasi hanya boleh tampil (approved) atau sembunyikan (hidden).", 400);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await updateInvitationPhotoModeration(
    db,
    resolved.data.invitationId,
    body.photoId,
    body.status
  );
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { headers: NO_INDEX_HEADERS });
}

export async function DELETE() {
  return fail("Penghapusan permanen foto tidak diizinkan melalui tautan berbagi.", 405);
}
