import { NextResponse } from "next/server";
import { fail, readJson, requireAffected } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { fetchAllRowsPaged } from "@/src/lib/guest-management";
import { UUID_RE } from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

const COLUMNS_WITH_LINK =
  "id, guest_link_id, name, attendance, guest_count, message, event_responses, created_at";
const COLUMNS_BASE =
  "id, name, attendance, guest_count, message, event_responses, created_at";

type RouteContext = { params: Promise<{ id: string }> };

function isMissingGuestLinkId(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "42703" || /guest_link_id/i.test(err.message ?? "");
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const supabase = auth.ctx.supabase;

  let result = await fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
    const res = await supabase
      .from("rsvp_guests")
      .select(COLUMNS_WITH_LINK)
      .eq("invitation_id", id)
      .order("created_at", { ascending: false })
      .range(from, to);
    return { data: (res.data ?? null) as Record<string, unknown>[] | null, error: res.error };
  });

  if (result.error && isMissingGuestLinkId(result.error)) {
    result = await fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
      const res = await supabase
        .from("rsvp_guests")
        .select(COLUMNS_BASE)
        .eq("invitation_id", id)
        .order("created_at", { ascending: false })
        .range(from, to);
      return { data: (res.data ?? null) as Record<string, unknown>[] | null, error: res.error };
    });
  }

  if (result.error) return fail("Gagal memuat data RSVP.", 500);

  const rows = result.data;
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
