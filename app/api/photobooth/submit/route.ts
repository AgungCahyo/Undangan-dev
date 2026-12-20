import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { PHOTO_AUTO_APPROVE_KEY, readBoolSetting } from "@/src/server/app-settings";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { validatePhotoSubmissionPath } from "@/src/lib/validation/public-inputs";
import { PHOTO_COLUMNS } from "@/src/types/photo";

/**
 * Guest photo registration. Verifies the uploaded file actually exists in
 * Supabase Storage before recording metadata, enforces strict path rules
 * (supporting both legacy `{uuid}.jpg` and tenant-prefixed paths), and always
 * determines moderation status on the server.
 */
export const dynamic = "force-dynamic";

const BUCKET = "photobooth";
const COLUMNS = PHOTO_COLUMNS;
const SUBMIT_RATE_RULE = {
  bucket: "photobooth-submit",
  limit: 10,
  windowMs: 10 * 60 * 1000,
};

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, SUBMIT_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("SUPABASE_SERVICE_ROLE_KEY belum diset di server.", 500);

  const body = await readJson<{
    id?: unknown;
    guest_name?: unknown;
    storage_path?: unknown;
    invitationSlug?: unknown;
  }>(req);

  const pathCheck = validatePhotoSubmissionPath(body.id, body.storage_path);
  if (!pathCheck.ok) {
    return fail(pathCheck.error, 400);
  }

  const guest_name =
    typeof body.guest_name === "string"
      ? body.guest_name.replace(/\s+/g, " ").trim().slice(0, 60) || "Tamu"
      : "Tamu";

  // Verify the file actually exists in Storage before registering a DB row.
  const folder =
    pathCheck.kind === "tenant" ? `invitations/${pathCheck.invitationId}/photos` : "";
  const fileName = `${pathCheck.id}.jpg`;
  const { data: listed, error: listErr } = await db.storage
    .from(BUCKET)
    .list(folder, { search: fileName, limit: 1 });
  const fileExists = !listErr && Boolean(listed?.some((item) => item.name === fileName));
  if (!fileExists) {
    return fail("File foto belum ditemukan di penyimpanan.", 400);
  }

  // Admin can switch on auto-approve; any read problem falls back to manual review.
  const autoApprove = (await readBoolSetting(db, PHOTO_AUTO_APPROVE_KEY)).value;

  const rawSlug =
    readInvitationSlugParam(req) ||
    (typeof body.invitationSlug === "string" ? body.invitationSlug.trim() : "");

  const insertRow: Record<string, unknown> = {
    id: pathCheck.id,
    guest_name,
    storage_path: pathCheck.storagePath,
    consent: true,
    status: autoApprove ? "approved" : "pending",
  };
  if (pathCheck.kind === "tenant") {
    insertRow.invitation_id = pathCheck.invitationId;
  } else {
    const scope = await resolveInvitationScope(db, {
      slug: rawSlug || undefined,
      requirePublished: Boolean(rawSlug),
    });
    if (!scope.ok) return fail(scope.error, scope.status);
    if (scope.invitationId) insertRow.invitation_id = scope.invitationId;
  }

  const { data, error } = await db
    .from("photobooth_photos")
    .insert(insertRow)
    .select(COLUMNS);

  if (error) {
    if (error.code === "23505") {
      return fail("Foto sudah terdaftar.", 409);
    }
    return fail("Foto gagal dicatat. Silakan coba lagi.", 500);
  }
  if (!data?.length) return fail("Foto gagal dicatat. Silakan coba lagi.", 500);
  return NextResponse.json({ photo: data[0] });
}
