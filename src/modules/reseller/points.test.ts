import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthContext } from "@/src/server/auth";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import {
  RESELLER_ADDON_COMPARE_AT_KALAPOIN,
  RESELLER_KALAPOIN_VALUE_IDR,
  RESELLER_LEGACY_POINT_VALUE_KALAPOIN,
  RESELLER_PUBLICATION_MONTHS,
  RESELLER_PUBLISH_POINT_COST,
  RESELLER_REACTIVATION_POINT_COST,
  RESELLER_STANDARD_ENTITLEMENTS,
  buildResellerPointIdempotencyKey,
  checkResellerAddonPurchaseConflict,
  computeResellerPublicationWindow,
  deriveResellerInvitationLifecycle,
  formatPoints,
  getResellerTopupBonus,
  validatePointPackageInput,
  validateResellerPointCount,
} from "./point-helpers";

const mockServiceClient = vi.fn();
const mockRequireApprovedReseller = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/src/server/db", () => ({
  serviceClient: () => mockServiceClient(),
}));
vi.mock("@/src/server/reseller-auth", () => ({
  isApprovedResellerTenantType: (t: string) => t === "reseller" || t === "whitelabel",
  requireApprovedResellerWorkspace: (...args: unknown[]) => mockRequireApprovedReseller(...args),
  requireResellerOrderWorkspaceAccess: (...args: unknown[]) => mockRequireApprovedReseller(...args),
}));

import {
  adminProcessResellerPointOrder,
  createResellerPointOrder,
  publishOrReactivateResellerInvitation,
} from "./points";

const WS_ID = "11111111-1111-4111-8111-111111111111";
const INV_ID = "22222222-2222-4222-8222-222222222222";
const PKG_ID = "33333333-3333-4333-8333-333333333333";
const ORD_ID = "44444444-4444-4444-8444-444444444444";
const USER_ID = "55555555-5555-4555-8555-555555555555";
const REV_ID = "66666666-6666-4666-8666-666666666666";

const fakeAuth = {
  user: { id: USER_ID, email: "reseller@example.test" },
  supabase: {},
} as unknown as AuthContext;

interface QueryResult {
  data: unknown;
  error: { code?: string; message?: string } | null;
}

function createFakeDb(config: {
  tables?: Record<string, Record<string, unknown>[]>;
  rpc?: (name: string, args: Record<string, unknown>) => QueryResult | Promise<QueryResult>;
  insertFailTables?: Record<string, { code?: string; message?: string }>;
  onUpdate?: (table: string, payload: Record<string, unknown>, filters: Record<string, unknown>) => void;
}) {
  const tables: Record<string, Record<string, unknown>[]> = {};
  for (const [k, rows] of Object.entries(config.tables ?? {})) {
    tables[k] = rows.map((r) => ({ ...r }));
  }

  function makeBuilder(table: string) {
    let op: "select" | "insert" | "update" | "upsert" = "select";
    let payload: Record<string, unknown> | null = null;
    const eqFilters: Record<string, unknown> = {};
    const neqFilters: Record<string, unknown> = {};
    let mode: "many" | "single" | "maybeSingle" = "many";

    const matches = (row: Record<string, unknown>) => {
      for (const [k, v] of Object.entries(eqFilters)) {
        if (row[k] !== v) return false;
      }
      for (const [k, v] of Object.entries(neqFilters)) {
        if (row[k] === v) return false;
      }
      return true;
    };

    const execute = (): QueryResult => {
      const rows = (tables[table] ??= []);
      if (op === "insert") {
        if (config.insertFailTables?.[table]) {
          return { data: null, error: config.insertFailTables[table]! };
        }
        const newRow = {
          id: `${table}-${rows.length + 1}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...(payload ?? {}),
        };
        rows.push(newRow);
        return { data: mode === "many" ? [newRow] : newRow, error: null };
      }
      if (op === "upsert") {
        const idx = payload?.source_ref
          ? rows.findIndex((r) => r.source_ref === payload!.source_ref)
          : -1;
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], ...(payload ?? {}) };
          return { data: mode === "many" ? [rows[idx]] : rows[idx], error: null };
        }
        const newRow = { id: `${table}-${rows.length + 1}`, ...(payload ?? {}) };
        rows.push(newRow);
        return { data: mode === "many" ? [newRow] : newRow, error: null };
      }
      if (op === "update") {
        config.onUpdate?.(table, payload ?? {}, eqFilters);
        const updated: Record<string, unknown>[] = [];
        for (let i = 0; i < rows.length; i++) {
          if (matches(rows[i]!)) {
            rows[i] = { ...rows[i]!, ...(payload ?? {}) };
            updated.push(rows[i]!);
          }
        }
        if (mode === "single") {
          return updated[0]
            ? { data: updated[0], error: null }
            : { data: null, error: { code: "PGRST116", message: "Not found" } };
        }
        if (mode === "maybeSingle") {
          return { data: updated[0] ?? null, error: null };
        }
        return { data: updated, error: null };
      }

      const found = rows.filter(matches);
      if (mode === "single") {
        return found[0]
          ? { data: found[0], error: null }
          : { data: null, error: { code: "PGRST116", message: "Not found" } };
      }
      if (mode === "maybeSingle") {
        return { data: found[0] ?? null, error: null };
      }
      return { data: found, error: null };
    };

    const builder: Record<string, unknown> = {
      select: () => builder,
      insert: (p: Record<string, unknown>) => {
        op = "insert";
        payload = p;
        return builder;
      },
      update: (p: Record<string, unknown>) => {
        op = "update";
        payload = p;
        return builder;
      },
      upsert: (p: Record<string, unknown>) => {
        op = "upsert";
        payload = p;
        return builder;
      },
      eq: (col: string, val: unknown) => {
        eqFilters[col] = val;
        return builder;
      },
      neq: (col: string, val: unknown) => {
        neqFilters[col] = val;
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      single: () => {
        mode = "single";
        return Promise.resolve(execute());
      },
      maybeSingle: () => {
        mode = "maybeSingle";
        return Promise.resolve(execute());
      },
      then: (resolve: (v: QueryResult) => unknown, reject?: (e: unknown) => unknown) =>
        Promise.resolve(execute()).then(resolve, reject),
    };
    return builder;
  }

  return {
    tables,
    from: (table: string) => makeBuilder(table),
    rpc: (name: string, args: Record<string, unknown>) =>
      Promise.resolve(
        config.rpc
          ? config.rpc(name, args)
          : { data: null, error: { message: `Unhandled rpc: ${name}` } }
      ),
  };
}

describe("reseller point helpers", () => {
  it("defines 25 KalaPoin publish / 19 KalaPoin reactivation = 6 months policy with standard features included and infra separated", () => {
    expect(RESELLER_PUBLISH_POINT_COST).toBe(25);
    expect(RESELLER_REACTIVATION_POINT_COST).toBe(19);
    expect(RESELLER_KALAPOIN_VALUE_IDR).toBe(1_000);
    expect(RESELLER_LEGACY_POINT_VALUE_KALAPOIN).toBe(25);
    expect(RESELLER_ADDON_COMPARE_AT_KALAPOIN.photobooth_bundle).toBe(48);
    expect(RESELLER_PUBLICATION_MONTHS).toBe(6);

    expect(RESELLER_STANDARD_ENTITLEMENTS.canPublish).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.maxGuests).toBeNull();
    expect(RESELLER_STANDARD_ENTITLEMENTS.premiumTemplates).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.backgroundMusic).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.syncedLyrics).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.miniGame).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.photoBooth).toBe(false);
    expect(RESELLER_STANDARD_ENTITLEMENTS.photoWall).toBe(false);
    expect(RESELLER_STANDARD_ENTITLEMENTS.removeBranding).toBe(false);
    expect(RESELLER_STANDARD_ENTITLEMENTS.customDomain).toBe(false);
  });

  it("computes exact 6-month publication windows with ZERO post-expiry grace", () => {
    const start = new Date("2026-01-15T10:00:00.000Z");
    const win = computeResellerPublicationWindow(start);
    expect(win.startsAt).toBe("2026-01-15T10:00:00.000Z");
    expect(win.endsAt).toBe("2026-07-15T10:00:00.000Z");
    expect(win.graceEndsAt).toBe(win.endsAt);
  });

  it("derives draft -> active -> expiring_soon -> expired (free edit, 1 pt reactivate) -> suspended/archived lifecycles", () => {
    const now = Date.parse("2026-06-01T00:00:00.000Z");

    const draft = deriveResellerInvitationLifecycle({ status: "draft", nowMs: now });
    expect(draft.state).toBe("draft");
    expect(draft.isPubliclyAccessible).toBe(false);
    expect(draft.canEditFree).toBe(true);
    expect(draft.requiresPointToActivate).toBe(true);
    expect(draft.activationMode).toBe("publish");

    const active = deriveResellerInvitationLifecycle({
      status: "published",
      expiresAt: "2026-09-01T00:00:00.000Z",
      nowMs: now,
    });
    expect(active.state).toBe("active");
    expect(active.isPubliclyAccessible).toBe(true);
    expect(active.canEditFree).toBe(true);
    expect(active.requiresPointToActivate).toBe(false);
    expect(active.activationMode).toBe("edit_free");

    const soon = deriveResellerInvitationLifecycle({
      status: "published",
      expiresAt: "2026-06-10T00:00:00.000Z",
      nowMs: now,
    });
    expect(soon.state).toBe("expiring_soon");
    expect(soon.isPubliclyAccessible).toBe(true);
    expect(soon.daysUntilExpiry).toBe(9);

    const expired = deriveResellerInvitationLifecycle({
      status: "published",
      expiresAt: "2026-06-01T00:00:00.000Z",
      nowMs: now,
    });
    expect(expired.state).toBe("expired");
    expect(expired.isPubliclyAccessible).toBe(false);
    expect(expired.canEditFree).toBe(true);
    expect(expired.requiresPointToActivate).toBe(true);
    expect(expired.isExpired).toBe(true);
    expect(expired.activationMode).toBe("reactivate");

    const suspended = deriveResellerInvitationLifecycle({ status: "suspended", nowMs: now });
    expect(suspended.isPubliclyAccessible).toBe(false);
    expect(suspended.canEditFree).toBe(false);
    expect(suspended.activationMode).toBe("blocked");

    const archived = deriveResellerInvitationLifecycle({ status: "archived", nowMs: now });
    expect(archived.isPubliclyAccessible).toBe(false);
    expect(archived.activationMode).toBe("blocked");
  });

  it("validates integer KalaPoin amounts, package inputs, bonus math, and deterministic sanitized idempotency keys", () => {
    expect(validateResellerPointCount(1)).toBeNull();
    expect(validateResellerPointCount(25)).toBeNull();
    expect(validateResellerPointCount(1_250)).toBeNull();
    expect(validateResellerPointCount(0)).not.toBeNull();
    expect(validateResellerPointCount(-3)).not.toBeNull();
    expect(validateResellerPointCount(1.5)).not.toBeNull();
    expect(validateResellerPointCount(100_001)).not.toBeNull();

    expect(
      validatePointPackageInput({
        code: "kalapoin-500",
        name: "KalaPoin Studio",
        points: 600,
        priceIdr: 500_000,
      })
    ).toBeNull();
    expect(
      validatePointPackageInput({
        code: "BAD CODE!",
        name: "Paket",
        points: 100,
        priceIdr: 100_000,
      })
    ).not.toBeNull();

    expect(buildResellerPointIdempotencyKey("consume", INV_ID, "req_1")).toBe(
      `rp:consume:${INV_ID}:req_1`
    );
    expect(buildResellerPointIdempotencyKey("purchase", "ref/../../x")).toBe(
      "rp:purchase:ref_______x"
    );
    expect(formatPoints(0)).toBe("0 KalaPoin");
    expect(formatPoints(25)).toBe("25 KalaPoin");

    expect(getResellerTopupBonus(100_000, 100)).toEqual({
      baseKalaPoin: 100,
      bonusKalaPoin: 0,
      discountPercent: 0,
      effectiveCostPerPublishIdr: 25_000,
      publishCount: 4,
    });
    expect(getResellerTopupBonus(250_000, 285)).toEqual({
      baseKalaPoin: 250,
      bonusKalaPoin: 35,
      discountPercent: 12,
      effectiveCostPerPublishIdr: 21_930,
      publishCount: 11,
    });
    expect(getResellerTopupBonus(500_000, 600)).toEqual({
      baseKalaPoin: 500,
      bonusKalaPoin: 100,
      discountPercent: 17,
      effectiveCostPerPublishIdr: 20_833,
      publishCount: 24,
    });
    expect(getResellerTopupBonus(1_000_000, 1_250)).toEqual({
      baseKalaPoin: 1_000,
      bonusKalaPoin: 250,
      discountPercent: 20,
      effectiveCostPerPublishIdr: 20_000,
      publishCount: 50,
    });
  });

  it("defines additive and idempotent migration 055 converting legacy points & interim IDR wallets to KalaPoin", () => {
    const sql = readFileSync(
      "supabase/migrations/055_reseller_rupiah_wallet_conversion.sql",
      "utf8"
    );
    expect(sql).toContain("wallet_unit");
    expect(sql).toContain("'KALAPOIN'");
    expect(sql).toContain("a.wallet_unit in ('PTS', 'IDR')");
    expect(sql).toContain("* 25");
    expect(sql).toContain("1000.0");
    expect(sql).toContain("kalapoin_v1:");
    expect(sql).toContain("kalapoin-100");
    expect(sql).toContain("kalapoin-250");
    expect(sql).toContain("kalapoin-500");
    expect(sql).toContain("kalapoin-1000");
    expect(sql).toContain("29");
    expect(sql).toContain("19");
    expect(sql).toContain("39");
    expect(sql).not.toMatch(/drop\s+table\s+(if\s+exists\s+)?public\.reseller_point_/i);
  });
});

describe("reseller point workflows (mocked Supabase)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireApprovedReseller.mockResolvedValue({
      ok: true,
      data: { role: "owner", tenantType: "reseller", status: "active" },
    });
  });

  it("creates point orders idempotently for the same clientRequestId", async () => {
    const db = createFakeDb({
      tables: {
        reseller_point_packages: [
          {
            id: PKG_ID,
            code: "bundle-a",
            name: "Bundle A",
            description: "Admin-configured",
            points: 10,
            price_idr: 0,
            is_active: true,
            sort_order: 10,
          },
        ],
        reseller_point_orders: [],
        audit_logs: [],
      },
    });
    mockServiceClient.mockReturnValue(db);

    const first = await createResellerPointOrder(fakeAuth, {
      workspaceId: WS_ID,
      packageId: PKG_ID,
      clientRequestId: "client-req-1",
    });
    const second = await createResellerPointOrder(fakeAuth, {
      workspaceId: WS_ID,
      packageId: PKG_ID,
      clientRequestId: "client-req-1",
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.data.duplicate).toBe(false);
      expect(second.data.duplicate).toBe(true);
      expect(second.data.order.id).toBe(first.data.order.id);
    }
    expect(db.tables.reseller_point_orders?.length).toBe(1);
  });

  it("verifies paid orders idempotently without double-granting points", async () => {
    let balance = 0;
    const seenKeys = new Set<string>();
    const db = createFakeDb({
      tables: {
        workspaces: [
          {
            id: WS_ID,
            owner_id: USER_ID,
            name: "Studio Reseller",
            slug: "studio-reseller",
            tenant_type: "reseller",
            status: "active",
          },
        ],
        reseller_point_orders: [
          {
            id: ORD_ID,
            order_code: "PTS-261222-AABBCC",
            workspace_id: WS_ID,
            package_id: PKG_ID,
            package_code: "bundle-a",
            package_name: "Bundle A",
            points_amount: 5,
            price_idr: 0,
            status: "pending",
            payment_method: "manual_transfer",
            payment_note: "",
            points_granted_at: null,
            verified_by: null,
          },
        ],
        audit_logs: [],
      },
      rpc: (name, args) => {
        if (name !== "reseller_point_grant") {
          return { data: null, error: { message: `unexpected ${name}` } };
        }
        const key = String(args.p_idempotency_key);
        const dup = seenKeys.has(key);
        if (!dup) {
          seenKeys.add(key);
          balance += Number(args.p_points);
        }
        return {
          data: {
            ledger_id: "led-1",
            balance_points: balance,
            reserved_points: 0,
            available_points: balance,
            duplicate: dup,
          },
          error: null,
        };
      },
    });
    mockServiceClient.mockReturnValue(db);

    const first = await adminProcessResellerPointOrder(USER_ID, {
      orderId: ORD_ID,
      action: "approve_paid",
    });
    const retry = await adminProcessResellerPointOrder(USER_ID, {
      orderId: ORD_ID,
      action: "approve_paid",
    });

    expect(first.ok).toBe(true);
    expect(retry.ok).toBe(true);
    expect(balance).toBe(5);
    if (first.ok && retry.ok) {
      expect(first.data.duplicate).toBe(false);
      expect(retry.data.duplicate).toBe(true);
    }
  });

  it("publishes a draft using 25 KalaPoin wallet balance, grants 6 months (0 grace) + standard entitlements", async () => {
    const rpcCalls: string[] = [];
    let balance = 100;
    let reserved = 0;
    const db = createFakeDb({
      tables: {
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "rina-dimas",
            status: "draft",
            is_legacy_root: false,
            draft_revision_id: REV_ID,
            published_revision_id: null,
            published_at: null,
            first_published_at: null,
            expires_at: null,
            grace_ends_at: null,
            renewal_count: 0,
          },
        ],
        invitation_revisions: [
          {
            id: REV_ID,
            invitation_id: INV_ID,
            revision_number: 1,
            document: structuredClone(nadiaDimasDocument),
            kind: "checkpoint",
          },
        ],
        reseller_point_ledger: [],
        invitation_publication_periods: [],
        entitlements: [],
        audit_logs: [],
      },
      rpc: (name, args) => {
        rpcCalls.push(name);
        const pts = Number(args.p_points);
        if (name === "reseller_point_reserve") {
          reserved += pts;
        } else if (name === "reseller_point_consume") {
          reserved -= pts;
          balance -= pts;
        }
        return {
          data: {
            ledger_id: `led-${rpcCalls.length}`,
            balance_points: balance,
            reserved_points: reserved,
            available_points: balance - reserved,
            duplicate: false,
          },
          error: null,
        };
      },
    });
    mockServiceClient.mockReturnValue(db);

    const res = await publishOrReactivateResellerInvitation(fakeAuth, {
      workspaceId: WS_ID,
      invitationId: INV_ID,
      clientRequestId: "pub-req-1",
    });

    expect(res.ok).toBe(true);
    expect(rpcCalls).toEqual(["reseller_point_reserve", "reseller_point_consume"]);
    if (res.ok) {
      expect(res.data.mode).toBe("publish");
      expect(res.data.pointsConsumed).toBe(25);
      expect(res.data.balancePoints).toBe(75);
      expect(res.data.graceEndsAt).toBe(res.data.expiresAt);
    }
    const updatedInv = db.tables.invitations![0]!;
    expect(updatedInv.id).toBe(INV_ID);
    expect(updatedInv.slug).toBe("rina-dimas");
    expect(updatedInv.status).toBe("published");
    expect(updatedInv.renewal_count).toBe(0);
    expect(db.tables.entitlements!.length).toBe(1);
  });

  it("returns 402 when reseller has 0 points without modifying invitation", async () => {
    const db = createFakeDb({
      tables: {
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "rina-dimas",
            status: "draft",
            is_legacy_root: false,
            draft_revision_id: REV_ID,
            published_revision_id: null,
            renewal_count: 0,
          },
        ],
        invitation_revisions: [
          {
            id: REV_ID,
            invitation_id: INV_ID,
            revision_number: 1,
            document: structuredClone(nadiaDimasDocument),
            kind: "checkpoint",
          },
        ],
        reseller_point_ledger: [],
      },
      rpc: () => ({
        data: null,
        error: { message: "INSUFFICIENT_RESELLER_POINTS" },
      }),
    });
    mockServiceClient.mockReturnValue(db);

    const res = await publishOrReactivateResellerInvitation(fakeAuth, {
      workspaceId: WS_ID,
      invitationId: INV_ID,
      clientRequestId: "pub-zero-1",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(402);
    expect(db.tables.invitations![0]!.status).toBe("draft");
  });

  it("releases reserved point if snapshot revision insert fails", async () => {
    const rpcCalls: string[] = [];
    const db = createFakeDb({
      tables: {
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "rina-dimas",
            status: "draft",
            is_legacy_root: false,
            draft_revision_id: REV_ID,
            published_revision_id: null,
            renewal_count: 0,
          },
        ],
        invitation_revisions: [
          {
            id: REV_ID,
            invitation_id: INV_ID,
            revision_number: 1,
            document: structuredClone(nadiaDimasDocument),
            kind: "checkpoint",
          },
        ],
        reseller_point_ledger: [],
      },
      insertFailTables: {
        invitation_revisions: { message: "db write error" },
      },
      rpc: (name) => {
        rpcCalls.push(name);
        return {
          data: {
            ledger_id: "led-1",
            balance_points: 1,
            reserved_points: 0,
            available_points: 1,
            duplicate: false,
          },
          error: null,
        };
      },
    });
    mockServiceClient.mockReturnValue(db);

    const res = await publishOrReactivateResellerInvitation(fakeAuth, {
      workspaceId: WS_ID,
      invitationId: INV_ID,
      clientRequestId: "pub-fail-1",
    });

    expect(res.ok).toBe(false);
    expect(rpcCalls).toEqual(["reseller_point_reserve", "reseller_point_release"]);
  });

  it("reactivates an expired invitation on the exact same ID/slug and increments renewal_count", async () => {
    const rpcCalls: string[] = [];
    const db = createFakeDb({
      tables: {
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "rina-dimas",
            status: "published",
            is_legacy_root: false,
            draft_revision_id: REV_ID,
            published_revision_id: REV_ID,
            published_at: "2025-01-01T00:00:00.000Z",
            first_published_at: "2025-01-01T00:00:00.000Z",
            expires_at: "2025-07-01T00:00:00.000Z",
            grace_ends_at: "2025-07-01T00:00:00.000Z",
            renewal_count: 1,
          },
        ],
        invitation_revisions: [
          {
            id: REV_ID,
            invitation_id: INV_ID,
            revision_number: 1,
            document: structuredClone(nadiaDimasDocument),
            kind: "published",
          },
        ],
        reseller_point_ledger: [],
        invitation_publication_periods: [],
        entitlements: [],
        audit_logs: [],
      },
      rpc: (name) => {
        rpcCalls.push(name);
        return {
          data: {
            ledger_id: `led-${rpcCalls.length}`,
            balance_points: 4,
            reserved_points: 0,
            available_points: 4,
            duplicate: false,
          },
          error: null,
        };
      },
    });
    mockServiceClient.mockReturnValue(db);

    const res = await publishOrReactivateResellerInvitation(fakeAuth, {
      workspaceId: WS_ID,
      invitationId: INV_ID,
      clientRequestId: "reactivate-1",
    });

    expect(res.ok).toBe(true);
    expect(rpcCalls).toEqual(["reseller_point_reserve", "reseller_point_consume"]);
    if (res.ok) {
      expect(res.data.mode).toBe("reactivate");
      expect(res.data.invitationId).toBe(INV_ID);
      expect(res.data.slug).toBe("rina-dimas");
    }
    expect(db.tables.invitations!.length).toBe(1);
    expect(db.tables.invitations![0]!.renewal_count).toBe(2);
    expect(db.tables.invitations![0]!.first_published_at).toBe("2025-01-01T00:00:00.000Z");
  });

  it("blocks double-spending points on an already active published invitation", async () => {
    const rpcSpy = vi.fn();
    const db = createFakeDb({
      tables: {
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "rina-dimas",
            status: "published",
            is_legacy_root: false,
            draft_revision_id: REV_ID,
            published_revision_id: REV_ID,
            expires_at: "2099-01-01T00:00:00.000Z",
            grace_ends_at: "2099-01-01T00:00:00.000Z",
            renewal_count: 0,
          },
        ],
        reseller_point_ledger: [],
      },
      rpc: rpcSpy,
    });
    mockServiceClient.mockReturnValue(db);

    const res = await publishOrReactivateResellerInvitation(fakeAuth, {
      workspaceId: WS_ID,
      invitationId: INV_ID,
      clientRequestId: "active-double-spend",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(409);
    expect(rpcSpy).not.toHaveBeenCalled();
  });

  it("returns duplicate receipt without re-charging on retried clientRequestId", async () => {
    const consumeKey = buildResellerPointIdempotencyKey("consume", INV_ID, "retry-key");
    const rpcSpy = vi.fn();
    const db = createFakeDb({
      tables: {
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "rina-dimas",
            status: "published",
            is_legacy_root: false,
            draft_revision_id: REV_ID,
            published_revision_id: REV_ID,
            published_at: "2026-12-22T00:00:00.000Z",
            expires_at: "2027-06-22T00:00:00.000Z",
            grace_ends_at: "2027-06-22T00:00:00.000Z",
            renewal_count: 0,
          },
        ],
        reseller_point_ledger: [
          {
            id: "led-existing",
            workspace_id: WS_ID,
            idempotency_key: consumeKey,
            balance_after_points: 3,
            reserved_after_points: 0,
            metadata: {
              mode: "publish",
              expiresAt: "2027-06-22T00:00:00.000Z",
            },
          },
        ],
        reseller_point_accounts: [
          {
            workspace_id: WS_ID,
            balance_points: 3,
            reserved_points: 0,
          },
        ],
        entitlements: [],
      },
      rpc: rpcSpy,
    });
    mockServiceClient.mockReturnValue(db);

    const res = await publishOrReactivateResellerInvitation(fakeAuth, {
      workspaceId: WS_ID,
      invitationId: INV_ID,
      clientRequestId: "retry-key",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.duplicate).toBe(true);
      expect(res.data.balancePoints).toBe(3);
      expect(res.data.availablePoints).toBe(3);
    }
    expect(rpcSpy).not.toHaveBeenCalled();
  });

  it("blocks duplicate and partial-bundle reseller add-on purchases to prevent double point deductions", () => {
    expect(checkResellerAddonPurchaseConflict("photobooth_bundle", {})).toBeNull();
    expect(
      checkResellerAddonPurchaseConflict("photobooth", { photoBooth: true })
    ).toContain("PhotoBooth sudah aktif");
    expect(
      checkResellerAddonPurchaseConflict("photowall", { photoWall: true })
    ).toContain("PhotoWall sudah aktif");
    expect(
      checkResellerAddonPurchaseConflict("photobooth_bundle", {
        photoBooth: true,
        photoWall: true,
      })
    ).toContain("PhotoBooth dan PhotoWall sudah aktif");
    expect(
      checkResellerAddonPurchaseConflict("photobooth_bundle", { photoBooth: true })
    ).toContain("PhotoWall satuan");
    expect(
      checkResellerAddonPurchaseConflict("photobooth_bundle", { photoWall: true })
    ).toContain("PhotoBooth satuan");
  });
});
