import { NextResponse } from "next/server";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

const COLUMNS = "id, name, attendance, guest_count, message, event_responses, created_at";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { data, error } = await auth.ctx.supabase
    .from("rsvp_guests")
    .select(COLUMNS)
    .eq("invitation_id", id)
    .order("created_at", { ascending: false });

  if (error) return fail("Gagal memuat data RSVP.", 500);

  const rows = data ?? [];
  const stats = {
    total: rows.length,
    attending: 0,
    notAttending: 0,
    totalGuests: 0,
  };
  for (const row of rows as Array<{ attendance: string; guest_count: number | null }>) {
    if (row.attendance === "attending") {
      stats.attending++;
      stats.totalGuests += row.guest_count ?? 1;
    } else {
      stats.notAttending++;
    }
  }

  return NextResponse.json(
    { stats, responses: rows },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const { rsvpId } = await readJson<{ rsvpId?: unknown }>(req);
  const validId =
    (typeof rsvpId === "number" && Number.isFinite(rsvpId)) ||
    (typeof rsvpId === "string" && rsvpId.trim().length > 0);
  if (!validId) return fail("ID RSVP tidak valid.", 400);

  const { data, error } = await auth.ctx.supabase
    .from("rsvp_guests")
    .delete()
    .eq("invitation_id", id)
    .eq("id", rsvpId)
    .select("id");

  if (error) return fail("Gagal menghapus entri RSVP.", 500);
  const notFound = requireAffected(data, "Data RSVP tidak ditemukan.");
  if (notFound) return notFound;
  return NextResponse.json({ ok: true });
}
