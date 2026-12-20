import { NextResponse } from "next/server";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  normalizeRundownInput,
  normalizeRundownPatch,
  parseRundownId,
} from "@/src/lib/rundown-input";
import { RUNDOWN_COLUMNS } from "@/src/types/rundown";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const MISSING_TABLE_MESSAGE =
  "Tabel rundown belum tersedia. Jalankan migrasi 014 dan 015 di Supabase SQL Editor.";

function dbError(error: { message: string; code?: string }) {
  const missingTable = error.code === "42P01" || error.code === "PGRST205";
  return fail(
    missingTable ? MISSING_TABLE_MESSAGE : "Gagal memproses rundown acara.",
    missingTable ? 503 : 500
  );
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { data, error } = await auth.ctx.supabase
    .from("rundown_items")
    .select(RUNDOWN_COLUMNS)
    .eq("invitation_id", id)
    .order("side", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });

  if (error) return dbError(error);
  return NextResponse.json(
    { items: data ?? [] },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = normalizeRundownInput(await readJson<unknown>(req));
  if (!parsed.ok) return fail(parsed.error, 400);

  const { data: last, error: lastErr } = await auth.ctx.supabase
    .from("rundown_items")
    .select("sort_order")
    .eq("invitation_id", id)
    .order("sort_order", { ascending: false })
    .limit(1);

  if (lastErr) return dbError(lastErr);

  const { data, error } = await auth.ctx.supabase
    .from("rundown_items")
    .insert({
      invitation_id: id,
      ...parsed.value,
      sort_order: (last?.[0]?.sort_order ?? -1) + 1,
    })
    .select(RUNDOWN_COLUMNS)
    .single();

  if (error) return dbError(error);
  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const body = await readJson<Record<string, unknown>>(req);
  const itemId = parseRundownId(body.id);
  const parsed = normalizeRundownPatch(body);
  if (itemId === null || !parsed.ok) {
    return fail(!parsed.ok ? parsed.error : "ID rundown tidak valid.", 400);
  }

  const { data, error } = await auth.ctx.supabase
    .from("rundown_items")
    .update({ ...parsed.value, updated_at: new Date().toISOString() })
    .eq("invitation_id", id)
    .eq("id", itemId)
    .select(RUNDOWN_COLUMNS);

  if (error) return dbError(error);
  const notFound = requireAffected(data, "Item rundown tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ item: data?.[0] ?? null });
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const body = await readJson<{ id?: unknown }>(req);
  const itemId = parseRundownId(body.id);
  if (itemId === null) return fail("ID rundown tidak valid.", 400);

  const { data, error } = await auth.ctx.supabase
    .from("rundown_items")
    .delete()
    .eq("invitation_id", id)
    .eq("id", itemId)
    .select("id");

  if (error) return dbError(error);
  const notFound = requireAffected(data, "Item rundown tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}
