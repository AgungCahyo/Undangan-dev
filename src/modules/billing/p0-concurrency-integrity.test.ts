import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthContext } from "@/src/server/auth";
import {
  extractPhotoAddonFlags,
  findOverlappingFreshPendingPhotoOrder,
  validateCustomerOrderEligibility,
} from "./customer-status";
import { mergeEntitlements } from "./entitlements";
import { addUtcMonths, needsRenewalInvitationSync } from "./publication-lifecycle";

const mockServiceClient = vi.fn();
const mockRequireApprovedReseller = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/src/server/db", () => ({
  serviceClient: () => mockServiceClient(),
}));
vi.mock("@/src/server/workspace-tenant", () => ({
  getWorkspaceTenantType: async () => "personal",
}));
vi.mock("@/src/server/reseller-auth", () => ({
  isApprovedResellerTenantType: (t: string) => t === "reseller" || t === "whitelabel",
  requireApprovedResellerWorkspace: (...args: unknown[]) => mockRequireApprovedReseller(...args),
  requireResellerOrderWorkspaceAccess: (...args: unknown[]) => mockRequireApprovedReseller(...args),
}));

import { createWorkspaceOrder, grantEntitlementForOrder, processVerifiedBillingWebhook } from "./supabase-billing";
import { purchaseResellerInvitationAddon } from "@/src/modules/reseller/points";

const WS_ID = "11111111-1111-4111-8111-111111111111";
const INV_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";
const ORD_A = "44444444-4444-4444-8444-444444444441";
const ORD_B = "44444444-4444-4444-8444-444444444442";
const PKG_RENEWAL = "55555555-5555-4555-8555-555555555551";
const PKG_BOOTH = "55555555-5555-4555-8555-555555555552";
const PKG_WALL = "55555555-5555-4555-8555-555555555553";
const PKG_BUNDLE = "55555555-5555-4555-8555-555555555554";

/**
 * Simple async mutex simulating PostgreSQL row/advisory locks (`FOR UPDATE` /
 * `pg_advisory_xact_lock`) inside unit/integration tests when local Postgres is unavailable.
 */
function createMutex() {
  let chain = Promise.resolve();
  return async function withLock<T>(fn: () => Promise<T> | T): Promise<T> {
    let release!: () => void;
    const next = new Promise<void>((res) => {
      release = res;
    });
    const prev = chain;
    chain = chain.then(() => next);
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  };
}

function makeQuery(rows: Record<string, unknown>[], opts?: {
  onInsert?: (payload: Record<string, unknown>) => { data?: Record<string, unknown> | null; error?: { code?: string; message?: string } | null };
  onUpdate?: (patch: Record<string, unknown>, matched: Record<string, unknown>[]) => { error?: { code?: string; message?: string } | null } | void;
  tableName?: string;
}) {
  const filters: Array<(r: Record<string, unknown>) => boolean> = [];
  let mode: "select" | "insert" | "upsert" | "update" = "select";
  let payload: Record<string, unknown> = {};
  let wantCount = false;
  let wantHead = false;
  let orderField: string | null = null;
  let orderAsc = true;
  let limitVal: number | null = null;

  const exec = () => {
    if (mode === "insert" || mode === "upsert") {
      if (opts?.onInsert) {
        const res = opts.onInsert(payload);
        if (res.error) return { data: null, error: res.error };
        return { data: res.data ?? payload, error: null };
      }
      rows.push({ ...payload });
      return { data: { ...payload }, error: null };
    }

    let matched = rows.filter((r) => filters.every((f) => f(r)));
    if (orderField) {
      matched = [...matched].sort((a, b) => {
        const av = String(a[orderField!] ?? "");
        const bv = String(b[orderField!] ?? "");
        return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }
    if (limitVal !== null) matched = matched.slice(0, limitVal);

    if (mode === "update") {
      if (opts?.onUpdate) {
        const res = opts.onUpdate(payload, matched);
        if (res?.error) return { data: null, error: res.error };
      }
      const updated = matched.map((r) => Object.assign(r, payload));
      return { data: updated, error: null };
    }

    if (wantCount && wantHead) {
      return { data: null, count: matched.length, error: null };
    }
    return { data: matched, error: null };
  };

  const qb: Record<string, unknown> = {
    select: (_cols?: string, selectOpts?: { count?: string; head?: boolean }) => {
      if (selectOpts?.count) wantCount = true;
      if (selectOpts?.head) wantHead = true;
      return qb;
    },
    insert: (p: Record<string, unknown>) => {
      mode = "insert";
      payload = { ...p };
      return qb;
    },
    upsert: (p: Record<string, unknown>) => {
      mode = "upsert";
      payload = { ...p };
      return qb;
    },
    update: (p: Record<string, unknown>) => {
      mode = "update";
      payload = { ...p };
      return qb;
    },
    eq: (col: string, val: unknown) => {
      filters.push((r) => r[col] === val);
      return qb;
    },
    neq: (col: string, val: unknown) => {
      filters.push((r) => r[col] !== val);
      return qb;
    },
    is: (col: string, val: unknown) => {
      filters.push((r) => (val === null ? r[col] === null || r[col] === undefined : r[col] === val));
      return qb;
    },
    in: (col: string, vals: unknown[]) => {
      filters.push((r) => vals.includes(r[col]));
      return qb;
    },
    order: (col: string, o?: { ascending?: boolean }) => {
      orderField = col;
      orderAsc = o?.ascending !== false;
      return qb;
    },
    limit: (n: number) => {
      limitVal = n;
      return qb;
    },
    maybeSingle: async () => {
      const r = exec();
      if (r.error) return { data: null, error: r.error };
      const arr = Array.isArray(r.data) ? r.data : r.data ? [r.data] : [];
      return { data: arr[0] ?? null, error: null };
    },
    single: async () => {
      const r = exec();
      if (r.error) return { data: null, error: r.error };
      const arr = Array.isArray(r.data) ? r.data : r.data ? [r.data] : [];
      return { data: arr[0] ?? null, error: arr[0] ? null : { message: "not found" } };
    },
    then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
      Promise.resolve(exec()).then(resolve, reject),
  };
  return qb;
}

describe("Sprint P0.2 — Concurrency & Database Integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireApprovedReseller.mockResolvedValue({
      ok: true,
      data: { workspaceId: WS_ID, role: "owner", tenantType: "reseller", status: "active" },
    });
  });

  it("verifies migration 052 static contract: pre-flight conflict checks, partial unique indexes, and keeps migration 041 index", () => {
    const sql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/052_p0_concurrency_integrity.sql"),
      "utf8"
    );
    expect(sql).toContain("MIGRATION_052_CONFLICT");
    expect(sql).toContain("entitlements_active_photobooth_uniq");
    expect(sql).toContain("entitlements_active_photowall_uniq");
    expect(sql).toContain("'addon-photobooth'");
    expect(sql).toContain("'addon-photowall'");
    expect(sql).toContain("'addon-photobooth-bundle'");
    expect(sql).toContain("'reseller-addon-photobooth'");
    expect(sql).toContain("'reseller-addon-photowall'");
    expect(sql).toContain("'reseller-addon-photobooth_bundle'");
    expect(sql).toContain("apply_personal_renewal_atomic");
    expect(sql).toContain("create_personal_order_atomic");
    expect(sql).toContain("reseller_purchase_addon_atomic");
    expect(sql).toContain("for update");
    expect(sql).toContain("pg_advisory_xact_lock");
    expect(sql).not.toMatch(/drop\s+index.*entitlements_active_reseller_addon_uniq/i);
    expect(sql).toContain("to service_role");
    expect(sql).not.toMatch(/BILLING_ENFORCEMENT|PUBLICATION_EXPIRY_ENFORCED/);
  });

  it("prevents lost updates when two different renewal orders run concurrently (atomic RPC simulation)", async () => {
    const withLock = createMutex();
    const initialExpiry = "2028-06-01T00:00:00.000Z";
    const tables: Record<string, Record<string, unknown>[]> = {
      invitations: [
        {
          id: INV_ID,
          workspace_id: WS_ID,
          status: "published",
          expires_at: initialExpiry,
          grace_ends_at: "2028-07-01T00:00:00.000Z",
          archived_at: null,
          renewal_count: 0,
        },
      ],
      orders: [
        {
          id: ORD_A,
          order_code: "ORD-REN-A",
          workspace_id: WS_ID,
          invitation_id: INV_ID,
          package_id: PKG_RENEWAL,
          package_code: "renewal-12m",
          final_amount_idr: 29000,
          status: "pending",
          metadata: {},
        },
        {
          id: ORD_B,
          order_code: "ORD-REN-B",
          workspace_id: WS_ID,
          invitation_id: INV_ID,
          package_id: PKG_RENEWAL,
          package_code: "renewal-12m",
          final_amount_idr: 29000,
          status: "pending",
          metadata: {},
        },
      ],
      packages: [{ id: PKG_RENEWAL, code: "renewal-12m", kind: "addon", billing_cycle: "annual", entitlements: { canPublish: true } }],
      order_events: [],
      entitlements: [],
      invitation_publication_periods: [],
      audit_logs: [],
    };

    const db = {
      from: (t: keyof typeof tables) =>
        makeQuery(tables[t], {
          tableName: t,
          onInsert: (p) => {
            if (t === "order_events") {
              if (tables.order_events.some((e) => e.provider_event_id === p.provider_event_id)) {
                return { error: { code: "23505", message: "duplicate event" } };
              }
            }
            if (t === "entitlements") {
              const dupOrder = tables.entitlements.find((e) => e.source_order_id === p.source_order_id);
              if (dupOrder) {
                Object.assign(dupOrder, p);
                return { data: dupOrder };
              }
            }
            const rec = { id: `row-${tables[t].length + 1}`, ...p };
            tables[t].push(rec);
            return { data: rec };
          },
        }),
      rpc: async (name: string, args: Record<string, unknown>) => {
        if (name !== "apply_personal_renewal_atomic") return { data: null, error: { code: "42883", message: "missing" } };
        return withLock(async () => {
          // Force context switch to emulate two instances hitting DB together.
          await new Promise((r) => setTimeout(r, 5));
          const inv = tables.invitations[0]!;
          const existing = tables.invitation_publication_periods.find((p) => p.source_order_id === args.p_order_id);
          if (existing) {
            return {
              data: [
                {
                  applied: false,
                  duplicate: true,
                  recovered: false,
                  starts_at: existing.starts_at,
                  ends_at: existing.ends_at,
                  grace_ends_at: existing.grace_ends_at,
                  renewal_count: inv.renewal_count,
                },
              ],
              error: null,
            };
          }
          const startsAt = new Date(String(inv.expires_at)).toISOString();
          const endsAt = addUtcMonths(startsAt, Number(args.p_duration_months ?? 12)).toISOString();
          const graceEndsAt = new Date(Date.parse(endsAt) + Number(args.p_grace_days ?? 30) * 86400_000).toISOString();
          tables.invitation_publication_periods.push({
            id: `per-${tables.invitation_publication_periods.length + 1}`,
            invitation_id: INV_ID,
            workspace_id: WS_ID,
            period_type: "renewal",
            source_order_id: args.p_order_id,
            starts_at: startsAt,
            ends_at: endsAt,
            grace_ends_at: graceEndsAt,
          });
          inv.expires_at = endsAt;
          inv.grace_ends_at = graceEndsAt;
          inv.renewal_count = Number(inv.renewal_count) + 1;
          return {
            data: [
              {
                applied: true,
                duplicate: false,
                recovered: false,
                starts_at: startsAt,
                ends_at: endsAt,
                grace_ends_at: graceEndsAt,
                renewal_count: inv.renewal_count,
              },
            ],
            error: null,
          };
        });
      },
    };
    mockServiceClient.mockReturnValue(db);

    const [resA, resB] = await Promise.all([
      processVerifiedBillingWebhook({
        provider: "midtrans",
        eventId: "evt-ren-a-1",
        orderCode: "ORD-REN-A",
        status: "paid",
        amountIdr: 29000,
      }),
      processVerifiedBillingWebhook({
        provider: "midtrans",
        eventId: "evt-ren-b-1",
        orderCode: "ORD-REN-B",
        status: "paid",
        amountIdr: 29000,
      }),
    ]);

    expect(resA.ok).toBe(true);
    expect(resB.ok).toBe(true);
    // Both 12-month renewals must stack: 2028 -> 2029 -> 2030 (zero lost update!)
    expect(tables.invitations[0]!.expires_at).toBe("2030-06-01T00:00:00.000Z");
    expect(tables.invitations[0]!.renewal_count).toBe(2);
    expect(tables.invitation_publication_periods).toHaveLength(2);

    // Repeating webhook for Order A must NOT double-count or regress 2030 back to 2029
    const retryA = await processVerifiedBillingWebhook({
      provider: "midtrans",
      eventId: "evt-ren-a-2",
      orderCode: "ORD-REN-A",
      status: "paid",
      amountIdr: 29000,
    });
    expect(retryA.ok).toBe(true);
    expect(tables.invitations[0]!.expires_at).toBe("2030-06-01T00:00:00.000Z");
    expect(tables.invitations[0]!.renewal_count).toBe(2);
    expect(tables.invitation_publication_periods).toHaveLength(2);
  });

  it("recovers stale invitation after partial renewal failure on webhook retry (pre-052 optimistic-lock fallback)", async () => {
    let failFirstInvUpdate = true;
    const tables: Record<string, Record<string, unknown>[]> = {
      invitations: [
        {
          id: INV_ID,
          workspace_id: WS_ID,
          status: "archived",
          expires_at: "2028-06-01T00:00:00.000Z",
          grace_ends_at: "2028-07-01T00:00:00.000Z",
          archived_at: "2028-07-05T00:00:00.000Z",
          renewal_count: 0,
        },
      ],
      orders: [
        {
          id: ORD_A,
          order_code: "ORD-RETRY-1",
          workspace_id: WS_ID,
          invitation_id: INV_ID,
          package_id: PKG_RENEWAL,
          package_code: "renewal-12m",
          final_amount_idr: 29000,
          status: "pending",
          metadata: {},
        },
      ],
      packages: [{ id: PKG_RENEWAL, code: "renewal-12m", kind: "addon", billing_cycle: "annual", entitlements: { canPublish: true } }],
      order_events: [] as Record<string, unknown>[],
      entitlements: [] as Record<string, unknown>[],
      invitation_publication_periods: [] as Record<string, unknown>[],
      audit_logs: [] as Record<string, unknown>[],
    };

    const db = {
      from: (t: keyof typeof tables) =>
        makeQuery(tables[t], {
          tableName: t,
          onInsert: (p) => {
            if (t === "invitation_publication_periods") {
              if (tables.invitation_publication_periods.some((r) => r.source_order_id === p.source_order_id)) {
                return { error: { code: "23505", message: "inv_pub_periods_source_order_uniq" } };
              }
            }
            if (t === "order_events") {
              if (tables.order_events.some((e) => e.provider_event_id === p.provider_event_id)) {
                return { error: { code: "23505", message: "duplicate event" } };
              }
            }
            const rec = { id: `row-${tables[t].length + 1}`, ...p };
            tables[t].push(rec);
            return { data: rec };
          },
          onUpdate: () => {
            if (t === "invitations" && failFirstInvUpdate) {
              failFirstInvUpdate = false;
              return { error: { code: "57014", message: "simulated timeout" } };
            }
          },
        }),
      rpc: async () => ({ data: null, error: { code: "42883", message: "function does not exist" } }),
    };
    mockServiceClient.mockReturnValue(db);

    // Attempt 1: period row inserted, invitation update fails midway
    const firstAttempt = await processVerifiedBillingWebhook({
      provider: "midtrans",
      eventId: "evt-fail-1",
      orderCode: "ORD-RETRY-1",
      status: "paid",
      amountIdr: 29000,
    });
    expect(firstAttempt.ok).toBe(false);
    expect(tables.invitation_publication_periods).toHaveLength(1);
    expect(tables.invitations[0]!.status).toBe("archived");
    expect(tables.invitations[0]!.expires_at).toBe("2028-06-01T00:00:00.000Z");

    // Attempt 2: webhook retry recovers the missing invitation update without duplicating period or count
    const retryAttempt = await processVerifiedBillingWebhook({
      provider: "midtrans",
      eventId: "evt-fail-2",
      orderCode: "ORD-RETRY-1",
      status: "paid",
      amountIdr: 29000,
    });
    expect(retryAttempt.ok).toBe(true);
    expect(tables.invitation_publication_periods).toHaveLength(1);
    expect(tables.invitations[0]!.status).toBe("published");
    expect(tables.invitations[0]!.expires_at).toBe("2029-06-01T00:00:00.000Z");
    expect(tables.invitations[0]!.renewal_count).toBe(1);
    expect(
      needsRenewalInvitationSync({
        currentStatus: String(tables.invitations[0]!.status),
        currentExpiresAt: String(tables.invitations[0]!.expires_at),
        currentGraceEndsAt: String(tables.invitations[0]!.grace_ends_at),
        periodEndsAt: String(tables.invitation_publication_periods[0]!.ends_at),
        periodGraceEndsAt: String(tables.invitation_publication_periods[0]!.grace_ends_at),
      })
    ).toBe(false);
  });

  it("blocks two concurrent Personal checkouts for overlapping photo add-ons via atomic advisory lock", async () => {
    const withLock = createMutex();
    const tables = {
      packages: [
        { id: PKG_BOOTH, code: "addon-photobooth", name: "Add-on PhotoBooth", kind: "addon", price_idr: 29000, is_active: true, entitlements: { photoBooth: true } },
        { id: PKG_BUNDLE, code: "addon-photobooth-bundle", name: "Bundel PhotoBooth & PhotoWall", kind: "addon", price_idr: 45000, is_active: true, entitlements: { photoBooth: true, photoWall: true } },
      ],
      invitations: [{ id: INV_ID, workspace_id: WS_ID, status: "published", is_legacy_root: false }],
      orders: [] as Record<string, unknown>[],
      entitlements: [] as Record<string, unknown>[],
      audit_logs: [] as Record<string, unknown>[],
    };

    const db = {
      from: (t: keyof typeof tables) => makeQuery(tables[t], { tableName: t }),
      rpc: async (name: string, args: Record<string, unknown>) => {
        if (name !== "create_personal_order_atomic") return { data: null, error: { code: "42883", message: "missing" } };
        return withLock(async () => {
          await new Promise((r) => setTimeout(r, 5));
          const reqFlags = extractPhotoAddonFlags(String(args.p_package_code), (args.p_addon_codes as string[]) ?? []);
          const overlap = findOverlappingFreshPendingPhotoOrder(
            tables.orders.map((o) => ({
              id: String(o.id),
              orderCode: String(o.order_code),
              invitationId: String(o.invitation_id),
              packageCode: String(o.package_code),
              packageName: String(o.package_name),
              finalAmountIdr: Number(o.final_amount_idr),
              status: o.status as "pending",
              createdAt: String(o.created_at),
              paidAt: null,
              bundledAddonCodes: [],
            })),
            reqFlags,
            Date.now()
          );
          if (overlap) {
            return {
              data: null,
              error: { message: `PENDING_OVERLAPPING_PHOTO_ADDON:${overlap.orderCode}` },
            };
          }
          const created = {
            id: `ord-${tables.orders.length + 1}`,
            order_code: args.p_order_code,
            workspace_id: args.p_workspace_id,
            invitation_id: args.p_invitation_id,
            package_id: args.p_package_id,
            package_code: args.p_package_code,
            package_name: args.p_package_name,
            amount_idr: args.p_amount_idr,
            discount_idr: 0,
            final_amount_idr: args.p_amount_idr,
            status: "pending",
            payment_provider: "manual",
            metadata: args.p_metadata,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          tables.orders.push(created);
          return { data: [{ order_row: created, reused: false }], error: null };
        });
      },
    };
    mockServiceClient.mockReturnValue(db);

    const fakeAuth = {
      user: { id: USER_ID, email: "p@example.com" },
      supabase: {
        from: (t: string) =>
          t === "workspace_members"
            ? makeQuery([{ workspace_id: WS_ID, user_id: USER_ID, role: "owner" }])
            : makeQuery(tables[t as keyof typeof tables] ?? []),
      },
    } as unknown as AuthContext;

    const [r1, r2] = await Promise.all([
      createWorkspaceOrder(fakeAuth, { workspaceId: WS_ID, invitationId: INV_ID, packageCode: "addon-photobooth" }),
      createWorkspaceOrder(fakeAuth, { workspaceId: WS_ID, invitationId: INV_ID, packageCode: "addon-photobooth-bundle" }),
    ]);

    const successes = [r1, r2].filter((r) => r.ok);
    const conflicts = [r1, r2].filter((r) => !r.ok && r.status === 409);
    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(1);
    expect(tables.orders).toHaveLength(1);

    // Pure validator must also reject overlapping pending order in pre-052 fallback
    const fallbackCheck = validateCustomerOrderEligibility({
      packageCode: "addon-photowall",
      packageKind: "addon",
      invitationId: INV_ID,
      invitationStatus: "published",
      entitlements: mergeEntitlements([]),
      orders: [
        {
          id: "ord-bundle",
          orderCode: "ORD-BUNDLE-PEND",
          invitationId: INV_ID,
          packageCode: "addon-photobooth-bundle",
          packageName: "Bundel",
          finalAmountIdr: 45000,
          status: "pending",
          createdAt: new Date().toISOString(),
          paidAt: null,
        },
      ],
    });
    expect(fallbackCheck.allowed).toBe(false);
    if (!fallbackCheck.allowed) expect(fallbackCheck.status).toBe(409);
  });

  it("logs conflict and refuses double activation when two paid orders hit partial unique index in grantEntitlementForOrder", async () => {
    const tables: Record<string, Record<string, unknown>[]> = {
      packages: [{ id: PKG_WALL, code: "addon-photowall", kind: "addon", billing_cycle: "one_time", entitlements: { photoWall: true } }],
      entitlements: [],
      audit_logs: [],
    };
    const db = {
      from: (t: string) =>
        makeQuery(tables[t] ?? [], {
          tableName: t,
          onInsert: (p) => {
            if (t === "entitlements") {
              return { error: { code: "23505", message: "duplicate key value violates unique constraint \"entitlements_active_photowall_uniq\"" } };
            }
            const rec = { ...p };
            tables[t]?.push(rec);
            return { data: rec };
          },
        }),
    };
    const res = await grantEntitlementForOrder(
      db as never,
      { id: ORD_B, workspace_id: WS_ID, invitation_id: INV_ID, package_id: PKG_WALL, package_code: "addon-photowall", metadata: {} },
      null
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain("rekonsiliasi");
    expect(tables.audit_logs.some((a) => a.action === "order.duplicate_photo_addon_conflict")).toBe(true);
  });

  it("blocks cross-package concurrent Reseller add-on purchases (photobooth vs photobooth_bundle) and keeps point balance consistent", async () => {
    const withLock = createMutex();
    let balancePoints = 5;
    let reservedPoints = 0;
    const entitlements: Record<string, unknown>[] = [];
    const auditLogs: Record<string, unknown>[] = [];

    const db = {
      from: (t: string) => {
        if (t === "invitations") return makeQuery([{ id: INV_ID, workspace_id: WS_ID, slug: "rina-dimas", status: "published", is_legacy_root: false }]);
        if (t === "audit_logs") return makeQuery(auditLogs);
        return makeQuery([]);
      },
      rpc: async (name: string, args: Record<string, unknown>) => {
        if (name !== "reseller_purchase_addon_atomic") return { data: null, error: { code: "42883", message: "missing" } };
        return withLock(async () => {
          await new Promise((r) => setTimeout(r, 5));
          const hasBooth = entitlements.some((e) => e.is_active && Boolean((e.features as Record<string, unknown>)?.photoBooth));
          const hasWall = entitlements.some((e) => e.is_active && Boolean((e.features as Record<string, unknown>)?.photoWall));
          const code = String(args.p_addon_code);
          const cost = code === "photobooth_bundle" ? 2 : 1;
          const features =
            code === "photobooth"
              ? { photoBooth: true }
              : code === "photowall"
                ? { photoWall: true }
                : { photoBooth: true, photoWall: true };

          if (code === "photobooth" && hasBooth) return { data: null, error: { message: "ADDON_CONFLICT_PHOTOBOOTH" } };
          if (code === "photobooth_bundle" && hasBooth && hasWall) return { data: null, error: { message: "ADDON_CONFLICT_BOTH" } };
          if (code === "photobooth_bundle" && hasBooth) return { data: null, error: { message: "ADDON_CONFLICT_PARTIAL_BUNDLE_BOOTH" } };
          if (code === "photobooth_bundle" && hasWall) return { data: null, error: { message: "ADDON_CONFLICT_PARTIAL_BUNDLE_WALL" } };
          if (balancePoints - reservedPoints < cost) return { data: null, error: { message: "INSUFFICIENT_RESELLER_POINTS" } };

          // Reserve + insert + consume inside ONE atomic transaction
          reservedPoints += cost;
          entitlements.push({
            invitation_id: INV_ID,
            package_code: `reseller-addon-${code}`,
            features,
            is_active: true,
          });
          reservedPoints -= cost;
          balancePoints -= cost;

          return {
            data: [
              {
                addon_code: code,
                point_cost: cost,
                features,
                balance_points: balancePoints,
                reserved_points: reservedPoints,
                available_points: balancePoints - reservedPoints,
                duplicate: false,
              },
            ],
            error: null,
          };
        });
      },
    };
    mockServiceClient.mockReturnValue(db);

    const fakeAuth = {
      user: { id: USER_ID, email: "reseller@example.com" },
      supabase: db,
    } as unknown as AuthContext;

    // Different package_code (`photobooth` vs `photobooth_bundle`) AND different clientRequestId at the exact same time
    const [rBooth, rBundle] = await Promise.all([
      purchaseResellerInvitationAddon(fakeAuth, {
        workspaceId: WS_ID,
        invitationId: INV_ID,
        addonCode: "photobooth",
        clientRequestId: "race-booth-1",
      }),
      purchaseResellerInvitationAddon(fakeAuth, {
        workspaceId: WS_ID,
        invitationId: INV_ID,
        addonCode: "photobooth_bundle",
        clientRequestId: "race-bundle-2",
      }),
    ]);

    const okList = [rBooth, rBundle].filter((r) => r.ok);
    const conflictList = [rBooth, rBundle].filter((r) => !r.ok && r.status === 409);
    expect(okList).toHaveLength(1);
    expect(conflictList).toHaveLength(1);
    expect(entitlements).toHaveLength(1);
    expect(reservedPoints).toBe(0);
    // Point deduction must strictly match the single winner (1 pt for photobooth OR 2 pts for bundle)
    const winner = okList[0]!;
    expect(balancePoints).toBe(winner.ok ? 5 - winner.data.pointsConsumed : -1);
  });

  it("rolls back reserved points and entitlement cleanly when transaction fails mid-flight (simulated DB error)", async () => {
    let balancePoints = 4;
    let reservedPoints = 0;
    const entitlements: Record<string, unknown>[] = [];

    const db = {
      from: (t: string) => {
        if (t === "invitations") return makeQuery([{ id: INV_ID, workspace_id: WS_ID, slug: "rina-dimas", status: "published", is_legacy_root: false }]);
        return makeQuery([]);
      },
      rpc: async (name: string) => {
        if (name !== "reseller_purchase_addon_atomic") return { data: null, error: { code: "42883", message: "missing" } };
        // Simulate transaction rollback when consume fails after reserve + entitlement insert
        const snapBal = balancePoints;
        const snapRes = reservedPoints;
        const snapEntLen = entitlements.length;
        reservedPoints += 1;
        entitlements.push({ invitation_id: INV_ID, package_code: "reseller-addon-photobooth", is_active: true });
        // Mid-flight failure -> rollback
        balancePoints = snapBal;
        reservedPoints = snapRes;
        entitlements.length = snapEntLen;
        return { data: null, error: { code: "50000", message: "SIMULATED_MID_TX_FAILURE" } };
      },
    };
    mockServiceClient.mockReturnValue(db);

    const fakeAuth = { user: { id: USER_ID, email: "r@example.com" }, supabase: db } as unknown as AuthContext;
    const res = await purchaseResellerInvitationAddon(fakeAuth, {
      workspaceId: WS_ID,
      invitationId: INV_ID,
      addonCode: "photobooth",
      clientRequestId: "tx-fail-1",
    });

    expect(res.ok).toBe(false);
    expect(balancePoints).toBe(4);
    expect(reservedPoints).toBe(0);
    expect(entitlements).toHaveLength(0);
  });
});
