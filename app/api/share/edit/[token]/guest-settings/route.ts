import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { canUseEditLinkScope } from "@/src/modules/reseller/share-token";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import {
  getInvitationGuestSettings,
  updateInvitationGuestSettings,
} from "@/src/modules/guests/service";
import { invitationGuestSettingsPatchSchema } from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

const READ_RATE = { bucket: "share-settings-read", limit: 60, windowMs: 10 * 60 * 1000 };
const WRITE_RATE = { bucket: "share-settings-write", limit: 30, windowMs: 10 * 60 * 1000 };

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

  const canRead =
    canUseEditLinkScope(resolved.data.scopes, "guests_read") ||
    canUseEditLinkScope(resolved.data.scopes, "guests_share") ||
    canUseEditLinkScope(resolved.data.scopes, "message_edit");
  if (!canRead) {
    return fail("Tautan ini tidak memiliki izin untuk melihat pengaturan pesan.", 403);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await getInvitationGuestSettings(db, resolved.data.invitationId);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, { headers: NO_INDEX_HEADERS });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, WRITE_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "message_edit")) {
    return fail("Tautan ini tidak memiliki izin untuk mengubah pesan undangan.", 403);
  }

  const parsed = invitationGuestSettingsPatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Pengaturan tidak valid.", 400);
  }

  if (parsed.data.rsvpSettings !== undefined) {
    return fail("Perubahan aturan RSVP hanya dapat dilakukan oleh pengelola undangan.", 403);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await updateInvitationGuestSettings(db, resolved.data.invitationId, {
    messageTemplate: parsed.data.messageTemplate,
  });
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, { headers: NO_INDEX_HEADERS });
}
