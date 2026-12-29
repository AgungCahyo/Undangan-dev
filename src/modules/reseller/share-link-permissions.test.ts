import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  COMMITTEE_LINK_SCOPES,
  COUPLE_MAIN_LINK_SCOPES,
  canUseEditLinkScope,
  computeShareLinkExpiresAt,
  extractLatestEventDateIso,
  formatEditLinkScopeSummary,
  sanitizeEditLinkExpiryMode,
  sanitizeEditLinkScopes,
} from "./edit-link-scopes";

const {
  mockResolveInvitationByEditToken,
  mockSaveContentDraftViaEditToken,
  mockServiceClient,
} = vi.hoisted(() => ({
  mockResolveInvitationByEditToken: vi.fn(),
  mockSaveContentDraftViaEditToken: vi.fn(),
  mockServiceClient: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/src/server/rate-limit", () => ({
  enforceRateLimit: () => null,
}));

vi.mock("@/src/server/db", () => ({
  serviceClient: mockServiceClient,
}));

vi.mock("@/src/modules/reseller/supabase-reseller", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/src/modules/reseller/supabase-reseller")>();
  return {
    ...actual,
    resolveInvitationByEditToken: mockResolveInvitationByEditToken,
    saveContentDraftViaEditToken: mockSaveContentDraftViaEditToken,
  };
});

import {
  GET as wishesGet,
  PATCH as wishesPatch,
  DELETE as wishesDelete,
} from "@/app/api/share/edit/[token]/wishes/route";
import {
  GET as photosGet,
  PATCH as photosPatch,
  DELETE as photosDelete,
} from "@/app/api/share/edit/[token]/photos/route";

const INV_A = "11111111-1111-4111-8111-111111111111";
const INV_B = "22222222-2222-4222-8222-222222222222";
const PHOTO_ID_A = "33333333-3333-4333-8333-333333333333";
const PHOTO_ID_B = "44444444-4444-4444-8444-444444444444";

function makeScopedMockDb(seed?: {
  wishes?: Array<{ id: number; invitation_id: string; name: string; message: string; created_at: string; status: string; is_pinned: boolean }>;
  photos?: Array<{ id: string; invitation_id: string; created_at: string; guest_name: string; storage_path: string; status: string }>;
}) {
  const wishes = [...(seed?.wishes ?? [])];
  const photos = [...(seed?.photos ?? [])];

  return {
    wishes,
    photos,
    from(table: string) {
      const store = table === "wishes" ? wishes : photos;
      const filters: Array<[string, unknown]> = [];
      let pendingUpdate: Record<string, unknown> | null = null;

      const chain = {
        select() {
          if (pendingUpdate) {
            const matched = store.filter((row) =>
              filters.every(([k, v]) => (row as Record<string, unknown>)[k] === v)
            );
            for (const row of matched) {
              Object.assign(row, pendingUpdate);
            }
            return Promise.resolve({
              data: matched.map((r) => ({ id: r.id })),
              error: null,
            });
          }
          return chain;
        },
        update(patch: Record<string, unknown>) {
          pendingUpdate = patch;
          return chain;
        },
        eq(key: string, value: unknown) {
          filters.push([key, value]);
          return chain;
        },
        order() {
          const matched = store.filter((row) =>
            filters.every(([k, v]) => (row as Record<string, unknown>)[k] === v)
          );
          return Promise.resolve({ data: matched, error: null });
        },
      };
      return chain;
    },
  };
}

function makeResolved(overrides?: Partial<{
  invitationId: string;
  scopes: string[];
  photoWallEntitled: boolean;
  invitationStatus: string;
}>) {
  return {
    ok: true as const,
    data: {
      linkId: "link-1",
      invitationId: overrides?.invitationId ?? INV_A,
      workspaceId: "ws-1",
      invitationStatus: overrides?.invitationStatus ?? "published",
      title: "Rina & Bagas",
      slug: "rina-bagas",
      expiryMode: "event_plus_30" as const,
      expiresAt: "2027-07-12T16:59:59.000Z",
      createdAt: "2027-01-01T00:00:00.000Z",
      revisionNumber: 3,
      scopes: overrides?.scopes ?? ["wishes_moderate", "photos_moderate"],
      photoWallEntitled: overrides?.photoWallEntitled ?? true,
      photoBoothEntitled: false,
      document: {},
      branding: null,
    },
  };
}

const routeCtx = { params: Promise.resolve({ token: "valid_token_string_1234567890123456789012" }) };

describe("edit-link scopes & dynamic event expiry", () => {
  it("extracts the latest event date across wedding.date and events[].dateISO", () => {
    const latest = extractLatestEventDateIso({
      wedding: { date: "2027-05-10" },
      sections: [
        {
          type: "events",
          props: {
            items: [
              { dateISO: "2027-05-10" },
              { dateISO: "2027-05-17" },
              { dateISO: "invalid" },
            ],
          },
        },
      ],
    });
    expect(latest).toBe("2027-05-17");
  });

  it("computes dynamic event_plus_30 expiry and falls back to 14 days without event date", () => {
    const withDate = computeShareLinkExpiresAt({
      expiryMode: "event_plus_30",
      createdAtIso: "2027-01-01T00:00:00.000Z",
      latestEventDateIso: "2027-06-01",
    });
    const expectedEventEnd = Date.parse("2027-06-01T23:59:59.000+07:00");
    expect(Date.parse(withDate)).toBe(expectedEventEnd + 30 * 24 * 60 * 60 * 1000);

    const movedLater = computeShareLinkExpiresAt({
      expiryMode: "event_plus_30",
      createdAtIso: "2027-01-01T00:00:00.000Z",
      latestEventDateIso: "2027-08-01",
    });
    expect(Date.parse(movedLater)).toBeGreaterThan(Date.parse(withDate));

    const noDate = computeShareLinkExpiresAt({
      expiryMode: "event_plus_30",
      createdAtIso: "2027-01-01T00:00:00.000Z",
      latestEventDateIso: null,
    });
    expect(noDate).toBe("2027-01-15T00:00:00.000Z");
  });

  it("preserves legacy fixed expiry_mode without retroactively changing old links", () => {
    expect(sanitizeEditLinkExpiryMode(undefined)).toBe("fixed");
    expect(sanitizeEditLinkExpiryMode("unknown")).toBe("fixed");
    expect(sanitizeEditLinkExpiryMode("event_plus_30")).toBe("event_plus_30");

    const fixed = computeShareLinkExpiresAt({
      expiryMode: "fixed",
      createdAtIso: "2026-01-01T00:00:00.000Z",
      latestEventDateIso: "2027-12-31",
      fixedExpiresAtIso: "2026-01-15T00:00:00.000Z",
    });
    expect(fixed).toBe("2026-01-15T00:00:00.000Z");

    const legacyScopes = sanitizeEditLinkScopes(["content", "media"]);
    expect(canUseEditLinkScope(legacyScopes, "wishes_moderate")).toBe(false);
    expect(canUseEditLinkScope(legacyScopes, "photos_moderate")).toBe(false);
  });

  it("separates Couple Main Link and Committee Link presets cleanly", () => {
    expect(canUseEditLinkScope(COUPLE_MAIN_LINK_SCOPES, "content")).toBe(true);
    expect(canUseEditLinkScope(COUPLE_MAIN_LINK_SCOPES, "wishes_moderate")).toBe(true);
    expect(canUseEditLinkScope(COUPLE_MAIN_LINK_SCOPES, "photos_moderate")).toBe(true);

    expect(canUseEditLinkScope(COMMITTEE_LINK_SCOPES, "content")).toBe(false);
    expect(canUseEditLinkScope(COMMITTEE_LINK_SCOPES, "media")).toBe(false);
    expect(canUseEditLinkScope(COMMITTEE_LINK_SCOPES, "guests_delete")).toBe(false);
    expect(canUseEditLinkScope(COMMITTEE_LINK_SCOPES, "guests_read")).toBe(true);
    expect(canUseEditLinkScope(COMMITTEE_LINK_SCOPES, "wishes_moderate")).toBe(true);
    expect(canUseEditLinkScope(COMMITTEE_LINK_SCOPES, "photos_moderate")).toBe(true);

    expect(formatEditLinkScopeSummary(["wishes_moderate", "photos_moderate"])).toBe(
      "Ucapan · PhotoWall"
    );
  });
});

describe("share moderation API permission enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects wishes GET/PATCH when link lacks wishes_moderate scope", async () => {
    mockResolveInvitationByEditToken.mockResolvedValue(
      makeResolved({ scopes: ["content", "guests_read"] })
    );

    const getRes = await wishesGet(new Request("https://example.test/api/share/edit/t/wishes"), routeCtx);
    expect(getRes.status).toBe(403);

    const patchRes = await wishesPatch(
      new Request("https://example.test/api/share/edit/t/wishes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId: 1, status: "hidden" }),
      }),
      routeCtx
    );
    expect(patchRes.status).toBe(403);
  });

  it("rejects revoked/expired links on wishes and photos endpoints", async () => {
    mockResolveInvitationByEditToken.mockResolvedValue({
      ok: false,
      status: 403,
      error: "Tautan pengisian data sudah kedaluwarsa atau dicabut.",
    });

    const wishesRes = await wishesGet(new Request("https://example.test/api/share/edit/t/wishes"), routeCtx);
    expect(wishesRes.status).toBe(403);

    const photosRes = await photosGet(new Request("https://example.test/api/share/edit/t/photos"), routeCtx);
    expect(photosRes.status).toBe(403);
  });

  it("blocks permanent DELETE and disallows is_pinned / pending on share wishes endpoint", async () => {
    mockResolveInvitationByEditToken.mockResolvedValue(makeResolved());
    const db = makeScopedMockDb();
    mockServiceClient.mockReturnValue(db);

    const delRes = await wishesDelete();
    expect(delRes.status).toBe(405);

    const badPinRes = await wishesPatch(
      new Request("https://example.test/api/share/edit/t/wishes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId: 1, status: "approved", is_pinned: true }),
      }),
      routeCtx
    );
    expect(badPinRes.status).toBe(400);

    const badStatusRes = await wishesPatch(
      new Request("https://example.test/api/share/edit/t/wishes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId: 1, status: "pending" }),
      }),
      routeCtx
    );
    expect(badStatusRes.status).toBe(400);
  });

  it("prevents cross-invitation moderation on wishes and photos", async () => {
    mockResolveInvitationByEditToken.mockResolvedValue(makeResolved({ invitationId: INV_A }));
    const db = makeScopedMockDb({
      wishes: [
        { id: 10, invitation_id: INV_A, name: "A", message: "Hi", created_at: "2027-01-01", status: "pending", is_pinned: false },
        { id: 20, invitation_id: INV_B, name: "B", message: "Other", created_at: "2027-01-01", status: "approved", is_pinned: false },
      ],
      photos: [
        { id: PHOTO_ID_A, invitation_id: INV_A, created_at: "2027-01-01", guest_name: "Tamu A", storage_path: "a.jpg", status: "pending" },
        { id: PHOTO_ID_B, invitation_id: INV_B, created_at: "2027-01-01", guest_name: "Tamu B", storage_path: "b.jpg", status: "approved" },
      ],
    });
    mockServiceClient.mockReturnValue(db);

    const crossWishRes = await wishesPatch(
      new Request("https://example.test/api/share/edit/t/wishes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId: 20, status: "hidden" }),
      }),
      routeCtx
    );
    expect(crossWishRes.status).toBe(404);
    expect(db.wishes.find((w) => w.id === 20)?.status).toBe("approved");

    const ownWishRes = await wishesPatch(
      new Request("https://example.test/api/share/edit/t/wishes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId: 10, status: "approved" }),
      }),
      routeCtx
    );
    expect(ownWishRes.status).toBe(200);
    expect(db.wishes.find((w) => w.id === 10)?.status).toBe("approved");

    const crossPhotoRes = await photosPatch(
      new Request("https://example.test/api/share/edit/t/photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId: PHOTO_ID_B, status: "hidden" }),
      }),
      routeCtx
    );
    expect(crossPhotoRes.status).toBe(404);
    expect(db.photos.find((p) => p.id === PHOTO_ID_B)?.status).toBe("approved");
  });

  it("blocks PhotoWall GET/PATCH when entitlement is inactive or scope is missing, and blocks DELETE", async () => {
    mockResolveInvitationByEditToken.mockResolvedValue(
      makeResolved({ scopes: ["photos_moderate"], photoWallEntitled: false })
    );
    const noAddonGet = await photosGet(new Request("https://example.test/api/share/edit/t/photos"), routeCtx);
    expect(noAddonGet.status).toBe(403);

    const noAddonPatch = await photosPatch(
      new Request("https://example.test/api/share/edit/t/photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId: PHOTO_ID_A, status: "hidden" }),
      }),
      routeCtx
    );
    expect(noAddonPatch.status).toBe(403);

    mockResolveInvitationByEditToken.mockResolvedValue(
      makeResolved({ scopes: ["wishes_moderate"], photoWallEntitled: true })
    );
    const noScopeGet = await photosGet(new Request("https://example.test/api/share/edit/t/photos"), routeCtx);
    expect(noScopeGet.status).toBe(403);

    const delRes = await photosDelete();
    expect(delRes.status).toBe(405);
  });

  it("enforces content scope in saveContentDraftViaEditToken and keeps migration 049 additive", () => {
    const resellerSrc = readFileSync("src/modules/reseller/supabase-reseller.ts", "utf8");
    expect(resellerSrc).toContain('canUseEditLinkScope(resolved.data.scopes, "content")');

    const migSrc = readFileSync(
      "supabase/migrations/049_share_link_event_expiry_and_moderation.sql",
      "utf8"
    );
    expect(migSrc).toContain("'wishes_moderate'");
    expect(migSrc).toContain("'photos_moderate'");
    expect(migSrc).toContain("expiry_mode text NOT NULL DEFAULT 'fixed'");
    expect(migSrc).not.toMatch(/drop\s+table/i);

    const panelSrc = readFileSync("src/components/business/ShareModerationPanels.tsx", "utf8").toLowerCase();
    for (const term of ["rp25.000", "rp45.000", "kredit", "top-up", "biaya platform", "poin", "reseller_point"]) {
      expect(panelSrc).not.toMatch(new RegExp(`\\b${term.replace(/\./g, "\\.")}\\b`, "i"));
    }
  });
});
