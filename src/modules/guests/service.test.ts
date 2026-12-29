import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

import {
  createInvitationGuests,
  listInvitationGuests,
  updateInvitationGuest,
} from "./service";

function makeGuestMockDb(options?: {
  existingRows?: Array<{ id: number; slug: string; name: string; category?: string; category_key?: string | null }>;
  onInsert?: (rows: Array<Record<string, unknown>>, attempt: number) => {
    data: Array<{ id: number; slug: string; name: string }> | null;
    error: { code?: string; message?: string; details?: string } | null;
  };
  onUpdate?: (body: Record<string, unknown>, attempt: number) => {
    data: Array<{ id: number }> | null;
    error: { code?: string; message?: string } | null;
  };
  onSelectCols?: (cols: string) => {
    data: Array<Record<string, unknown>> | null;
    error: { code?: string; message?: string } | null;
  };
}) {
  let insertAttempt = 0;
  let updateAttempt = 0;
  const insertPayloads: Array<Array<Record<string, unknown>>> = [];
  const updatePayloads: Array<Record<string, unknown>> = [];

  const db = {
    from(table: string) {
      if (table === "guest_links") {
        return {
          select(cols: string) {
            return {
              eq() {
                return {
                  range: async () => ({
                    data: options?.existingRows ?? [],
                    error: null,
                  }),
                  order() {
                    return {
                      range: async () =>
                        options?.onSelectCols
                          ? options.onSelectCols(cols)
                          : { data: options?.existingRows ?? [], error: null },
                    };
                  },
                };
              },
            };
          },
          insert(rows: Array<Record<string, unknown>>) {
            insertAttempt++;
            insertPayloads.push(rows);
            const result = options?.onInsert
              ? options.onInsert(rows, insertAttempt)
              : {
                  data: rows.map((r, i) => ({
                    id: i + 1,
                    slug: String(r.slug),
                    name: String(r.name),
                  })),
                  error: null,
                };
            return {
              select: async () => result,
            };
          },
          update(body: Record<string, unknown>) {
            updateAttempt++;
            updatePayloads.push(body);
            const chain = {
              eq() {
                return chain;
              },
              select: async () =>
                options?.onUpdate
                  ? options.onUpdate(body, updateAttempt)
                  : { data: [{ id: 1 }], error: null },
            };
            return chain;
          },
        };
      }
      if (table === "rsvp_guests") {
        return {
          select() {
            return {
              eq() {
                return {
                  order() {
                    return {
                      range: async () => ({ data: [], error: null }),
                    };
                  },
                };
              },
            };
          },
        };
      }
      throw new Error(`Unexpected table ${table}`);
    },
  } as unknown as SupabaseClient;

  return { db, insertPayloads, updatePayloads };
}

describe("guests/service createInvitationGuests & schema resilience", () => {
  const invitationId = "11111111-1111-4111-8111-111111111111";

  it("writes constraint-safe legacy category='kudus' and category_key=null when adding guest by name only", async () => {
    const { db, insertPayloads } = makeGuestMockDb();

    const res = await createInvitationGuests(db, invitationId, [{ name: "Budi Santoso" }]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.created).toBe(1);
    expect(insertPayloads).toHaveLength(1);
    expect(insertPayloads[0][0]).toMatchObject({
      invitation_id: invitationId,
      name: "Budi Santoso",
      slug: "Budi%20Santoso",
      category: "kudus",
      category_key: null,
    });
  });

  it("stores custom group labels (e.g. VIP) in category_key without violating legacy guest_links_category_check", async () => {
    const { db, insertPayloads } = makeGuestMockDb();

    const res = await createInvitationGuests(db, invitationId, [
      { name: "Siti Rahma", category: "VIP" },
    ]);
    expect(res.ok).toBe(true);
    expect(insertPayloads[0][0]).toMatchObject({
      category: "kudus",
      category_key: "VIP",
    });
  });

  it("falls back cleanly when migration 047 columns and category_key column are missing", async () => {
    const { db, insertPayloads } = makeGuestMockDb({
      onInsert: (_rows, attempt) => {
        if (attempt === 1) {
          return {
            data: null,
            error: {
              code: "PGRST204",
              message: "Could not find the 'share_state' column of 'guest_links' in the schema cache",
            },
          };
        }
        if (attempt === 2) {
          return {
            data: null,
            error: {
              code: "42703",
              message: 'column "category_key" of relation "guest_links" does not exist',
            },
          };
        }
        return {
          data: [{ id: 10, slug: "Budi%20Santoso", name: "Budi Santoso" }],
          error: null,
        };
      },
    });

    const res = await createInvitationGuests(db, invitationId, [
      { name: "Budi Santoso", category: "Keluarga", phone: "081234567890" },
    ]);
    expect(res.ok).toBe(true);
    expect(insertPayloads).toHaveLength(3);
    expect(insertPayloads[1][0]).not.toHaveProperty("share_state");
    expect(insertPayloads[2][0]).not.toHaveProperty("category_key");
    expect(insertPayloads[2][0]).toHaveProperty("category", "kudus");
  });

  it("retries with disambiguated slug when a 23505 slug collision occurs", async () => {
    const { db, insertPayloads } = makeGuestMockDb({
      onInsert: (rows, attempt) => {
        if (attempt === 1) {
          return {
            data: null,
            error: {
              code: "23505",
              message: 'duplicate key value violates unique constraint "guest_links_slug_key"',
            },
          };
        }
        return {
          data: [{ id: 11, slug: String(rows[0].slug), name: "Budi" }],
          error: null,
        };
      },
    });

    const res = await createInvitationGuests(db, invitationId, [{ name: "Budi" }]);
    expect(res.ok).toBe(true);
    expect(insertPayloads).toHaveLength(2);
    expect(String(insertPayloads[1][0].slug)).toMatch(/^Budi-[0-9a-f]{4}$/);
  });

  it("returns resolved group labels in listInvitationGuests without surfacing synthetic 'kudus' default", async () => {
    const { db } = makeGuestMockDb({
      onSelectCols: () => ({
        data: [
          {
            id: 1,
            slug: "Budi",
            name: "Budi",
            category: "kudus",
            category_key: null,
            view_count: 0,
            share_state: "not_shared",
          },
          {
            id: 2,
            slug: "Siti",
            name: "Siti",
            category: "kudus",
            category_key: "Sahabat Kuliah",
            view_count: 2,
            share_state: "copied",
          },
        ],
        error: null,
      }),
    });

    const res = await listInvitationGuests(db, invitationId, {
      includeMeta: false,
      includeRsvp: false,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.links[0].category).toBeNull();
    expect(res.data.links[1].category).toBe("Sahabat Kuliah");
  });

  it("keeps updateInvitationGuest category constraint-safe", async () => {
    const { db, updatePayloads } = makeGuestMockDb();

    const res = await updateInvitationGuest(db, invitationId, {
      id: 1,
      slug: "Budi",
      category: "Keluarga Besar",
    });
    expect(res.ok).toBe(true);
    expect(updatePayloads[0]).toMatchObject({
      category: "kudus",
      category_key: "Keluarga Besar",
    });
  });
});
