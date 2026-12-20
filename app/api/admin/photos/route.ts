import { NextResponse } from "next/server";
import { guard } from "@/src/server/admin-guard";
import { fail, requireAffected, readJson } from "@/src/server/http";
import { isModerationStatus } from "@/src/types/moderation";
import { PHOTO_COLUMNS } from "@/src/types/photo";
import { resolveInvitationScope } from "@/src/server/invitation-scope";

/**
 * Admin photo moderation, PIN-protected on the SERVER (`src/server/admin-guard.ts`).
 */
export const dynamic = "force-dynamic";

const BUCKET = "photobooth";
const COLUMNS = PHOTO_COLUMNS;

export async function GET(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let query = g.db
    .from("photobooth_photos")
    .select(COLUMNS)
    .order("created_at", { ascending: false });
  if (scope.invitationId) query = query.eq("invitation_id", scope.invitationId);

  const { data, error } = await query;
  if (error) return fail(error.message, 500);
  return NextResponse.json({ photos: data ?? [] });
}

export async function PATCH(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const { id, status } = await readJson<{ id?: string; status?: string }>(req);
  if (!id || !status || !isModerationStatus(status)) return fail("Permintaan tidak valid.", 400);

  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let updQuery = g.db
    .from("photobooth_photos")
    .update({ status })
    .eq("id", id);
  if (scope.invitationId) updQuery = updQuery.eq("invitation_id", scope.invitationId);

  const { data, error } = await updQuery.select("id");
  if (error) return fail(error.message, 500);
  const notFound = requireAffected(data, "Foto tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const { id } = await readJson<{ id?: string }>(req);
  if (!id) return fail("Permintaan tidak valid.", 400);

  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let delQuery = g.db
    .from("photobooth_photos")
    .delete()
    .eq("id", id);
  if (scope.invitationId) delQuery = delQuery.eq("invitation_id", scope.invitationId);

  const { data, error } = await delQuery.select("storage_path");
  if (error) return fail(error.message, 500);
  const notFound = requireAffected(data, "Foto tidak ditemukan.");
  if (notFound) return notFound;

  // Best effort: the row is what controls visibility; remove the file too.
  await g.db.storage.from(BUCKET).remove([data[0].storage_path]);
  return NextResponse.json({ ok: true });
}
