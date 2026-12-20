import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export interface InvitationAnalyticsPayload {
  guests: {
    total: number;
    opened: number;
    totalViews: number;
    openRatePct: number;
    byCategory: Array<{ label: string; count: number }>;
    bySide: { groom: number; bride: number; unspecified: number };
  };
  rsvp: {
    total: number;
    attending: number;
    notAttending: number;
    totalPax: number;
  };
  wishes: {
    total: number;
    approved: number;
    hidden: number;
    pinned: number;
  };
  photos: {
    total: number;
    approved: number;
    hidden: number;
  };
  rundown: {
    total: number;
    available: boolean;
  };
}

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const sb = auth.ctx.supabase;

  const [guestsRes, rsvpRes, wishesRes, photosRes, rundownRes] = await Promise.all([
    sb
      .from("guest_links")
      .select("views, category, side")
      .eq("invitation_id", id),
    sb
      .from("rsvp")
      .select("attendance, guest_count")
      .eq("invitation_id", id),
    sb
      .from("wishes")
      .select("status, is_pinned")
      .eq("invitation_id", id),
    sb
      .from("photos")
      .select("status")
      .eq("invitation_id", id),
    sb
      .from("rundown_items")
      .select("id", { count: "exact", head: true })
      .eq("invitation_id", id),
  ]);

  if (guestsRes.error) {
    return fail("Gagal memuat analitik tamu.", 500);
  }

  const guestsRows = guestsRes.data ?? [];
  const categoryMap = new Map<string, number>();
  let opened = 0;
  let totalViews = 0;
  const bySide = { groom: 0, bride: 0, unspecified: 0 };

  for (const row of guestsRows) {
    const v = Number(row.views ?? 0);
    if (v > 0) opened += 1;
    totalViews += v;

    const cat = typeof row.category === "string" && row.category.trim() ? row.category.trim() : "Umum";
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);

    if (row.side === "groom") bySide.groom += 1;
    else if (row.side === "bride") bySide.bride += 1;
    else bySide.unspecified += 1;
  }

  const byCategory = Array.from(categoryMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const rsvpRows = rsvpRes.error ? [] : (rsvpRes.data ?? []);
  let attending = 0;
  let notAttending = 0;
  let totalPax = 0;
  for (const row of rsvpRows) {
    if (row.attendance === "attending") {
      attending += 1;
      totalPax += Math.max(1, Number(row.guest_count ?? 1));
    } else {
      notAttending += 1;
    }
  }

  const wishRows = wishesRes.error ? [] : (wishesRes.data ?? []);
  let approvedWishes = 0;
  let hiddenWishes = 0;
  let pinnedWishes = 0;
  for (const row of wishRows) {
    if (row.status === "hidden") hiddenWishes += 1;
    else approvedWishes += 1;
    if (row.is_pinned) pinnedWishes += 1;
  }

  const photoRows = photosRes.error ? [] : (photosRes.data ?? []);
  let approvedPhotos = 0;
  let hiddenPhotos = 0;
  for (const row of photoRows) {
    if (row.status === "approved") approvedPhotos += 1;
    else hiddenPhotos += 1;
  }

  const payload: InvitationAnalyticsPayload = {
    guests: {
      total: guestsRows.length,
      opened,
      totalViews,
      openRatePct: guestsRows.length > 0 ? Math.round((opened / guestsRows.length) * 100) : 0,
      byCategory,
      bySide,
    },
    rsvp: {
      total: rsvpRows.length,
      attending,
      notAttending,
      totalPax,
    },
    wishes: {
      total: wishRows.length,
      approved: approvedWishes,
      hidden: hiddenWishes,
      pinned: pinnedWishes,
    },
    photos: {
      total: photoRows.length,
      approved: approvedPhotos,
      hidden: hiddenPhotos,
    },
    rundown: {
      total: rundownRes.error ? 0 : (rundownRes.count ?? 0),
      available: !rundownRes.error,
    },
  };

  return NextResponse.json(payload, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
