import { describe, expect, it } from "vitest";
import {
  computeGuestAttendanceSummary,
  fetchAllRowsPaged,
} from "./guest-management";
import { guestLinkPatchSchema, guestViewSchema } from "./validation/public-inputs";
import { invitation } from "@/src/data/invitation";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import { BRAND_NAME, DOMAIN_VERIFICATION_PREFIX } from "@/src/config/brand";
import { DEFAULT_PACKAGES } from "@/src/modules/billing/packages-catalog";

describe("guest management summary & deduplication", () => {
  it("computes total, attending, not attending, unconfirmed, and walk-in counts accurately", () => {
    const guests = [
      { id: "g1", slug: "budi", name: "Budi Santoso", views: 3 },
      { id: "g2", slug: "siti", name: "Siti Rahma", views: 1 },
      { id: "g3", slug: "andi", name: "Andi Wijaya", views: 0 },
      { id: "g4", slug: "dewi", name: "Dewi Lestari", views: 2 },
    ];

    const rsvps = [
      // Linked guest with updated repeat submission (latest should win!)
      {
        id: 1,
        guest_link_id: "g1",
        name: "Budi Santoso",
        attendance: "not_attending",
        guest_count: null,
        created_at: "2027-01-01T10:00:00Z",
      },
      {
        id: 2,
        guest_link_id: "g1",
        name: "Budi Santoso",
        attendance: "attending",
        guest_count: 3,
        message: "Hadir sekeluarga",
        created_at: "2027-01-02T10:00:00Z",
      },
      // Historical row without guest_link_id matched by case-insensitive name
      {
        id: 3,
        guest_link_id: null,
        name: "  siti   rahma ",
        attendance: "not_attending",
        guest_count: null,
        created_at: "2027-01-02T12:00:00Z",
      },
      // Walk-in RSVP not in guest_links
      {
        id: 4,
        guest_link_id: null,
        name: "Tamu Walk-in",
        attendance: "attending",
        guest_count: 2,
        created_at: "2027-01-03T08:00:00Z",
      },
    ];

    const { rsvpBySlug, summary } = computeGuestAttendanceSummary(guests, rsvps);

    expect(rsvpBySlug.budi.status).toBe("attending");
    expect(rsvpBySlug.budi.guestCount).toBe(3);
    expect(rsvpBySlug.siti.status).toBe("not_attending");
    expect(rsvpBySlug.andi.status).toBe("unconfirmed");
    expect(rsvpBySlug.dewi.status).toBe("unconfirmed");

    expect(summary).toEqual({
      totalGuests: 4,
      openedCount: 3,
      totalViews: 6,
      attending: 1,
      notAttending: 1,
      unconfirmed: 2,
      totalAttendingPeople: 3,
      walkInResponses: 1,
    });
  });

  it("never cross-matches a linked RSVP onto a different guest with the same name", () => {
    const guests = [
      { id: "g-a", slug: "budi-a", name: "Budi", views: 1 },
      { id: "g-b", slug: "budi-b", name: "Budi", views: 0 },
    ];
    const rsvps = [
      {
        id: 10,
        guest_link_id: "g-a",
        name: "Budi",
        attendance: "attending",
        guest_count: 2,
        created_at: "2027-02-01T10:00:00Z",
      },
    ];

    const { rsvpBySlug, summary } = computeGuestAttendanceSummary(guests, rsvps);
    expect(rsvpBySlug["budi-a"].status).toBe("attending");
    expect(rsvpBySlug["budi-b"].status).toBe("unconfirmed");
    expect(summary.attending).toBe(1);
    expect(summary.unconfirmed).toBe(1);
  });

  it("matches numeric bigint guest_links.id against string or number guest_link_id", () => {
    const guests = [
      { id: 42, slug: "rina", name: "Rina", views: 2 },
      { id: 43, slug: "doni", name: "Doni", views: 0 },
    ];
    const rsvps = [
      {
        id: 100,
        guest_link_id: "42",
        name: "Rina",
        attendance: "attending",
        guest_count: 2,
        created_at: "2027-02-02T10:00:00Z",
      },
    ];

    const { rsvpBySlug, summary } = computeGuestAttendanceSummary(guests, rsvps);
    expect(rsvpBySlug.rina.status).toBe("attending");
    expect(rsvpBySlug.doni.status).toBe("unconfirmed");
    expect(summary.attending).toBe(1);
    expect(summary.walkInResponses).toBe(0);
  });

  it("handles canonical view_count and dual views/view_count guest rows without NaN", () => {
    const guests = [
      { id: 1, slug: "tamu-1", name: "Tamu Satu", view_count: 4 },
      { id: 2, slug: "tamu-2", name: "Tamu Dua", views: 2, view_count: 2 },
      { id: 3, slug: "tamu-3", name: "Tamu Tiga" },
    ];
    const { summary } = computeGuestAttendanceSummary(guests, []);
    expect(summary.openedCount).toBe(2);
    expect(summary.totalViews).toBe(6);
    expect(Number.isNaN(summary.totalViews)).toBe(false);
  });

  it("fetches beyond 1,000 rows without truncation via range pagination", async () => {
    const total = 2450;
    const dataset = Array.from({ length: total }, (_, idx) => ({ id: idx + 1 }));

    const result = await fetchAllRowsPaged(
      async (from, to) => ({
        data: dataset.slice(from, to + 1),
        error: null,
      }),
      { pageSize: 1000 }
    );

    expect(result.error).toBeNull();
    expect(result.data.length).toBe(total);
  });

  it("keeps Basic and Premium guest limits unlimited", () => {
    const byCode = (code: string) => DEFAULT_PACKAGES.find((p) => p.code === code);
    expect(byCode("basic")?.entitlements.maxGuests).toBeNull();
    expect(byCode("premium")?.entitlements.maxGuests).toBeNull();
    expect(byCode("free-draft")?.entitlements.maxGuests).toBeNull();
  });

  it("validates editable guest name and scoped view tracking payloads", () => {
    expect(
      guestLinkPatchSchema.safeParse({ slug: "budi", name: "  Budi   Santoso  " }).data?.name
    ).toBe("Budi Santoso");
    expect(guestLinkPatchSchema.safeParse({ slug: "budi", name: "   " }).success).toBe(false);

    expect(
      guestViewSchema.safeParse({
        slug: "budi",
        invitationSlug: "nadia-dimas",
        accessToken: "abc123def456",
      }).success
    ).toBe(true);
  });
});

describe("legacy clean break identity checks", () => {
  it("contains zero personal domains, bank numbers, or phone numbers in active demo data", () => {
    const serialized = JSON.stringify({ invitation, templates: TEMPLATE_CATALOG.map((t) => t.document) });
    for (const forbidden of [
      "agungcahyo",
      "ayutika",
      "8365756798",
      "001818205984",
      "628156906607",
      "0857-0056-6814",
      "Ngembal Kulon",
      "Pracimantoro",
      "chyprsty",
      "_cahyatika_",
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
    expect(BRAND_NAME).toBe("KalaNikah");
    expect(DOMAIN_VERIFICATION_PREFIX).toBe("_kalanikah-verify");
  });
});
