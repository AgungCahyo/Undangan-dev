import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { canUseEditLinkScope } from "@/src/modules/reseller/share-token";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import {
  isShareModerationDecision,
  listInvitationWishes,
  updateInvitationWishModeration,
} from "@/src/modules/invitations/moderation-service";

export const dynamic = "force-dynamic";

const READ_RATE = { bucket: "share-wishes-read", limit: 80, windowMs: 10 * 60 * 1000 };
const WRITE_RATE = { bucket: "share-wishes-write", limit: 40, windowMs: 10 * 60 * 1000 };

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

type RouteContext = { params: Promise<{ token: string }> };

function isValidWishId(value: unknown): value is number | string {
  return (
    (typeof value === "number" && Number.isFinite(value)) ||
    (typeof value === "string" && value.trim().length > 0)
  );
}

export async function GET(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, READ_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "wishes_moderate")) {
    return fail("Tautan ini tidak memiliki izin untuk memoderasi ucapan tamu.", 403);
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
    return fail("Tautan ini tidak memiliki izin untuk memoderasi ucapan tamu.", 403);
  }

  const body = await readJson<{
    wishId?: unknown;
    status?: unknown;
    is_pinned?: unknown;
  }>(req);

  if (body.is_pinned !== undefined) {
    return fail("Penyematan ucapan tidak diizinkan melalui tautan berbagi.", 400);
  }
  if (!isValidWishId(body.wishId)) {
    return fail("ID ucapan tidak valid.", 400);
  }
  if (!isShareModerationDecision(body.status)) {
    return fail("Status moderasi hanya boleh tampil (approved) atau sembunyikan (hidden).", 400);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await updateInvitationWishModeration(
    db,
    resolved.data.invitationId,
    body.wishId,
    body.status
  );
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { headers: NO_INDEX_HEADERS });
}

export async function DELETE() {
  return fail("Penghapusan permanen ucapan tidak diizinkan melalui tautan berbagi.", 405);
}
