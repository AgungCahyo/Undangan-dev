import { NextResponse } from "next/server";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { isModerationStatus } from "@/src/types/moderation";
import { UUID_RE } from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

const COLUMNS = "id, name, message, created_at, status, is_pinned";

const validId = (value: unknown): value is number | string =>
  (typeof value === "number" && Number.isFinite(value)) ||
  (typeof value === "string" && value.trim().length > 0);

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { data, error } = await auth.ctx.supabase
    .from("wishes")
    .select(COLUMNS)
    .eq("invitation_id", id)
    .order("created_at", { ascending: false });

  if (error) return fail("Gagal memuat ucapan.", 500);
  return NextResponse.json(
    { wishes: data ?? [] },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator"]);
  if (auth.res || !auth.ctx) return auth.res;

  const body = await readJson<{
    wishId?: unknown;
    status?: unknown;
    is_pinned?: unknown;
  }>(req);

  const update: { status?: string; is_pinned?: boolean } = {};
  if (body.status !== undefined) {
    if (!isModerationStatus(body.status)) return fail("Status tidak valid.", 400);
    update.status = body.status;
  }
  if (body.is_pinned !== undefined) {
    if (typeof body.is_pinned !== "boolean") return fail("Nilai pin tidak valid.", 400);
    update.is_pinned = body.is_pinned;
  }
  if (!validId(body.wishId) || Object.keys(update).length === 0) {
    return fail("Permintaan tidak valid.", 400);
  }

  const { data, error } = await auth.ctx.supabase
    .from("wishes")
    .update(update)
    .eq("invitation_id", id)
    .eq("id", body.wishId)
    .select("id");

  if (error) return fail("Gagal memperbarui ucapan.", 500);
  const notFound = requireAffected(data, "Ucapan tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { wishId } = await readJson<{ wishId?: unknown }>(req);
  if (!validId(wishId)) return fail("Permintaan tidak valid.", 400);

  const { data, error } = await auth.ctx.supabase
    .from("wishes")
    .delete()
    .eq("invitation_id", id)
    .eq("id", wishId)
    .select("id");

  if (error) return fail("Gagal menghapus ucapan.", 500);
  const notFound = requireAffected(data, "Ucapan tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}
