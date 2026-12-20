import { NextResponse } from "next/server";
import { guard } from "@/src/server/admin-guard";
import { fail, readJson, requireAffected } from "@/src/server/http";
import {
  normalizeRundownInput,
  normalizeRundownPatch,
  parseRundownId,
  parseRundownOrder,
} from "@/src/lib/rundown-input";
import { RUNDOWN_COLUMNS } from "@/src/types/rundown";
import { resolveInvitationScope } from "@/src/server/invitation-scope";

/**
 * Admin CRUD for the event rundown. PIN-protected on the SERVER; the
 * service-role client bypasses RLS, so every write validates its input and
 * checks that a row was really affected.
 */
export const dynamic = "force-dynamic";

const MISSING_TABLE_MESSAGE =
  "Tabel rundown belum ada. Jalankan migrasi 014 dan 015 di Supabase SQL Editor.";

function dbError(error: { message: string; code?: string }) {
  const missingTable = error.code === "42P01" || error.code === "PGRST205";
  return fail(missingTable ? MISSING_TABLE_MESSAGE : error.message, missingTable ? 503 : 500);
}

export async function GET(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  // "groom" > "bride" alphabetically, so descending puts Sesi Pria first.
  let query = g.db
    .from("rundown_items")
    .select(RUNDOWN_COLUMNS)
    .order("side", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });
  if (scope.invitationId) query = query.eq("invitation_id", scope.invitationId);

  const { data, error } = await query;
  if (error) return dbError(error);
  return NextResponse.json({ items: data ?? [] });
}

export async function POST(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  const parsed = normalizeRundownInput(await readJson<unknown>(req));
  if (!parsed.ok) return fail(parsed.error, 400);

  let lastQuery = g.db
    .from("rundown_items")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  if (scope.invitationId) lastQuery = lastQuery.eq("invitation_id", scope.invitationId);
  const { data: last, error: lastError } = await lastQuery;
  if (lastError) return dbError(lastError);

  const insertRow: Record<string, unknown> = {
    ...parsed.value,
    sort_order: (last?.[0]?.sort_order ?? -1) + 1,
  };
  if (scope.invitationId) insertRow.invitation_id = scope.invitationId;

  const { data, error } = await g.db
    .from("rundown_items")
    .insert(insertRow)
    .select(RUNDOWN_COLUMNS)
    .single();
  if (error) return dbError(error);
  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;

  const body = await readJson<Record<string, unknown>>(req);
  const id = parseRundownId(body.id);
  const parsed = normalizeRundownPatch(body);
  if (id === null || !parsed.ok) {
    return fail(!parsed.ok ? parsed.error : "Permintaan tidak valid.", 400);
  }

  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  let updQuery = g.db
    .from("rundown_items")
    .update({ ...parsed.value, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (scope.invitationId) updQuery = updQuery.eq("invitation_id", scope.invitationId);

  const { data, error } = await updQuery.select("id");
  if (error) return dbError(error);
  const notFound = requireAffected(data, "Item rundown tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}

export async function PUT(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  const body = await readJson<{ ids?: unknown }>(req);
  const parsed = parseRundownOrder(body.ids);
  if (!parsed.ok) return fail(parsed.error, 400);
  const ids = parsed.value;

  let existQuery = g.db
    .from("rundown_items")
    .select("id, side")
    .in("id", ids);
  if (scope.invitationId) existQuery = existQuery.eq("invitation_id", scope.invitationId);
  const { data: existing, error: existingError } = await existQuery;
  if (existingError) return dbError(existingError);
  if (existing?.length !== ids.length) {
    return fail("Daftar rundown berubah. Muat ulang halaman sebelum mengurutkan.", 409);
  }
  if (new Set(existing.map((row) => row.side)).size !== 1) {
    return fail("Urutan hanya bisa diubah di dalam satu sesi.", 400);
  }

  const results = await Promise.all(
    ids.map((rowId, index) => {
      let q = g.db!
        .from("rundown_items")
        .update({ sort_order: index, updated_at: new Date().toISOString() })
        .eq("id", rowId);
      if (scope.invitationId) q = q.eq("invitation_id", scope.invitationId);
      return q.select("id");
    })
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) return dbError(failed.error);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await guard(req);
  if (!g.db) return g.res!;
  const scope = await resolveInvitationScope(g.db);
  if (!scope.ok) return fail(scope.error, scope.status);

  const { id } = await readJson<{ id?: unknown }>(req);
  const parsedId = parseRundownId(id);
  if (parsedId === null) return fail("Permintaan tidak valid.", 400);

  let delQuery = g.db
    .from("rundown_items")
    .delete()
    .eq("id", parsedId);
  if (scope.invitationId) delQuery = delQuery.eq("invitation_id", scope.invitationId);

  const { data, error } = await delQuery.select("id");
  if (error) return dbError(error);
  const notFound = requireAffected(data, "Item rundown tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}
