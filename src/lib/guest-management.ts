/**
 * Shared pure helpers for per-invitation guest management:
 *  - Unlimited paged fetching (avoids Supabase PostgREST default 1,000-row truncation)
 *  - Accurate attendance summary merged between guest_links and rsvp_guests
 */

export type GuestRsvpStatus = "attending" | "not_attending" | "unconfirmed";

export interface GuestSummaryInput {
  id?: string | number | null;
  slug: string;
  name: string;
  views?: number;
  view_count?: number;
}

export interface RsvpSummaryInput {
  id: number | string;
  guest_link_id?: string | number | null;
  name: string;
  attendance: string;
  guest_count: number | null;
  message?: string | null;
  created_at: string;
}

export interface GuestRsvpMatch {
  status: GuestRsvpStatus;
  guestCount: number;
  rsvpId: number | string;
  message: string | null;
  respondedAt: string;
}

export interface GuestAttendanceSummary {
  totalGuests: number;
  openedCount: number;
  totalViews: number;
  attending: number;
  notAttending: number;
  unconfirmed: number;
  totalAttendingPeople: number;
  walkInResponses: number;
}

export function normalizeGuestNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Computes per-guest RSVP status and accurate invitation-wide counts.
 * Prefers exact `guest_link_id` match; falls back to case-insensitive name match
 * for historical RSVP rows that predate `guest_link_id`.
 */
export function computeGuestAttendanceSummary(
  guests: GuestSummaryInput[],
  rsvps: RsvpSummaryInput[]
): {
  rsvpBySlug: Record<string, GuestRsvpMatch>;
  summary: GuestAttendanceSummary;
} {
  // Sort newest first so the latest response wins if historical duplicates exist.
  const sortedRsvps = [...rsvps].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const byGuestLinkId = new Map<string, RsvpSummaryInput>();
  const byNameUnlinked = new Map<string, RsvpSummaryInput>();
  const usedRsvpIds = new Set<string>();

  for (const rsvp of sortedRsvps) {
    if (rsvp.guest_link_id !== null && rsvp.guest_link_id !== undefined && String(rsvp.guest_link_id) !== "") {
      const linkKey = String(rsvp.guest_link_id);
      if (!byGuestLinkId.has(linkKey)) {
        byGuestLinkId.set(linkKey, rsvp);
      }
      continue;
    }
    const key = normalizeGuestNameKey(rsvp.name);
    if (key && !byNameUnlinked.has(key)) {
      byNameUnlinked.set(key, rsvp);
    }
  }

  let openedCount = 0;
  let totalViews = 0;
  let attending = 0;
  let notAttending = 0;
  let unconfirmed = 0;
  let totalAttendingPeople = 0;

  const rsvpBySlug: Record<string, GuestRsvpMatch> = {};

  for (const guest of guests) {
    const rawViews = Number(guest.views ?? guest.view_count ?? 0);
    const guestViews = Number.isFinite(rawViews) && rawViews > 0 ? rawViews : 0;
    if (guestViews > 0) openedCount++;
    totalViews += guestViews;

    let match: RsvpSummaryInput | undefined;
    const guestKey =
      guest.id !== null && guest.id !== undefined && String(guest.id) !== ""
        ? String(guest.id)
        : null;
    if (guestKey && byGuestLinkId.has(guestKey)) {
      match = byGuestLinkId.get(guestKey);
    } else {
      const nameKey = normalizeGuestNameKey(guest.name);
      match = nameKey ? byNameUnlinked.get(nameKey) : undefined;
    }

    if (!match) {
      unconfirmed++;
      rsvpBySlug[guest.slug] = {
        status: "unconfirmed",
        guestCount: 0,
        rsvpId: "",
        message: null,
        respondedAt: "",
      };
      continue;
    }

    usedRsvpIds.add(String(match.id));
    if (match.attendance === "attending") {
      const count = Math.max(1, match.guest_count ?? 1);
      attending++;
      totalAttendingPeople += count;
      rsvpBySlug[guest.slug] = {
        status: "attending",
        guestCount: count,
        rsvpId: match.id,
        message: match.message ?? null,
        respondedAt: match.created_at,
      };
    } else {
      notAttending++;
      rsvpBySlug[guest.slug] = {
        status: "not_attending",
        guestCount: 0,
        rsvpId: match.id,
        message: match.message ?? null,
        respondedAt: match.created_at,
      };
    }
  }

  // Count any RSVP rows that came from walk-in visitors not in guest_links.
  const matchedGuestIds = new Set<string>();
  for (const guest of guests) {
    const guestKey =
      guest.id !== null && guest.id !== undefined && String(guest.id) !== ""
        ? String(guest.id)
        : null;
    if (guestKey && byGuestLinkId.has(guestKey)) {
      matchedGuestIds.add(guestKey);
    }
  }
  let walkInResponses = 0;
  for (const rsvp of sortedRsvps) {
    if (usedRsvpIds.has(String(rsvp.id))) continue;
    if (
      rsvp.guest_link_id !== null &&
      rsvp.guest_link_id !== undefined &&
      matchedGuestIds.has(String(rsvp.guest_link_id))
    ) {
      continue;
    }
    walkInResponses++;
  }

  return {
    rsvpBySlug,
    summary: {
      totalGuests: guests.length,
      openedCount,
      totalViews,
      attending,
      notAttending,
      unconfirmed,
      totalAttendingPeople,
      walkInResponses,
    },
  };
}

/**
 * Fetches all rows using range pagination so invitations with >1,000 guests
 * or RSVPs never suffer silent truncation from PostgREST's default max_rows cap.
 */
export async function fetchAllRowsPaged<T>(
  fetchPage: (from: number, to: number) => Promise<{ data: T[] | null; error: { message?: string; code?: string } | null }>,
  options?: { pageSize?: number; maxPages?: number }
): Promise<{ data: T[]; error: { message?: string; code?: string } | null }> {
  const pageSize = options?.pageSize ?? 1000;
  const maxPages = options?.maxPages ?? 50; // Safety ceiling: up to 50,000 rows per request.
  const all: T[] = [];

  for (let page = 0; page < maxPages; page++) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await fetchPage(from, to);
    if (error) {
      return { data: [], error };
    }
    const batch = data ?? [];
    all.push(...batch);
    if (batch.length < pageSize) {
      break;
    }
  }

  return { data: all, error: null };
}
