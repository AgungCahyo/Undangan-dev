import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { canUseEditLinkScope } from "@/src/modules/reseller/share-token";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import {
  guestDeleteSchema,
  guestLinkCreateItemSchema,
  guestLinkPatchSchema,
} from "@/src/lib/validation/public-inputs";
import {
  createInvitationGuests,
  deleteInvitationGuests,
  listInvitationGuests,
  updateInvitationGuest,
} from "@/src/modules/guests/service";

export const dynamic = "force-dynamic";

const READ_RATE = { bucket: "share-guests-read", limit: 80, windowMs: 10 * 60 * 1000 };
const WRITE_RATE = { bucket: "share-guests-write", limit: 40, windowMs: 10 * 60 * 1000 };

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

const createBatchSchema = z.object({
  guests: z.array(guestLinkCreateItemSchema).min(1).max(500),
  duplicateMode: z.enum(["skip", "allow_duplicate_name"]).optional().default("skip"),
});

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, READ_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "guests_read")) {
    return fail("Tautan ini tidak memiliki izin untuk melihat daftar tamu.", 403);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const includeRsvp = canUseEditLinkScope(resolved.data.scopes, "rsvp_read");
  const result = await listInvitationGuests(db, resolved.data.invitationId, {
    includeRsvp,
    includeMeta: true,
  });
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, { headers: NO_INDEX_HEADERS });
}

export async function POST(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, WRITE_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  const body = await readJson<unknown>(req);
  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data tamu tidak valid.", 400);
  }

  const isBulk = parsed.data.guests.length > 5;
  const hasWrite = canUseEditLinkScope(resolved.data.scopes, "guests_write");
  const hasImport = canUseEditLinkScope(resolved.data.scopes, "guests_import_export");
  if (!hasWrite && !(isBulk && hasImport)) {
    return fail("Tautan ini tidak memiliki izin untuk menambahkan tamu.", 403);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await createInvitationGuests(db, resolved.data.invitationId, parsed.data.guests, {
    duplicateMode: parsed.data.duplicateMode,
  });
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { status: 201, headers: NO_INDEX_HEADERS });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, WRITE_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  const parsed = guestLinkPatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pembaruan tamu tidak valid.", 400);
  }

  const data = parsed.data;
  if (data.attended !== undefined) {
    return fail("Pembaruan check-in acara hanya dapat dilakukan oleh pengelola undangan.", 403);
  }

  const keys = Object.keys(data).filter((k) => k !== "id" && k !== "slug" && data[k as keyof typeof data] !== undefined);
  const onlyShareState = keys.length > 0 && keys.every((k) => k === "share_state");

  if (onlyShareState) {
    if (!canUseEditLinkScope(resolved.data.scopes, "guests_share")) {
      return fail("Tautan ini tidak memiliki izin untuk memperbarui status berbagi.", 403);
    }
  } else if (!canUseEditLinkScope(resolved.data.scopes, "guests_write")) {
    return fail("Tautan ini tidak memiliki izin untuk mengubah profil tamu.", 403);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await updateInvitationGuest(db, resolved.data.invitationId, data);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { headers: NO_INDEX_HEADERS });
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, WRITE_RATE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  if (!canUseEditLinkScope(resolved.data.scopes, "guests_delete")) {
    return fail("Tautan ini tidak memiliki izin untuk menghapus tamu.", 403);
  }

  const parsed = guestDeleteSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Pilih minimal satu tamu.", 400);
  }

  const db = serviceClient();
  if (!db) return fail("Layanan belum dikonfigurasi.", 503);

  const result = await deleteInvitationGuests(db, resolved.data.invitationId, parsed.data);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { headers: NO_INDEX_HEADERS });
}
