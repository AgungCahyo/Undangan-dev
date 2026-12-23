import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthContext } from "@/src/server/auth";
import type { BillingWebhookEvent } from "@/src/modules/billing/webhook";

const state = vi.hoisted(() => ({
  orders: new Map<string, Record<string, unknown>>(),
  workspaces: new Map<string, Record<string, unknown>>(),
  workspaceMembers: [] as Array<Record<string, unknown>>,
  events: new Set<string>(),
  ledgerByKey: new Map<string, { ledgerId: string; workspaceId?: string; balancePoints: number; reservedPoints: number }>(),
  balancePoints: 0,
  auditLogs: [] as Array<Record<string, unknown>>,
  rpcCalls: [] as Array<{ fn: string; params: Record<string, unknown> }>,
  nextRpcError: null as null | { code: string; message: string },
  failOrderUpdateColumns: false,
  createdWsSeq: 0,
}));

function makeFakeDb() {
  return {
    from(table: string) {
      if (table === "reseller_point_orders") {
        let filterField = "";
        let filterValue: unknown;
        let secondFilterField = "";
        let secondFilterValue: unknown;
        let updatePayload: Record<string, unknown> | null = null;

        const findOrder = () => {
          for (const row of state.orders.values()) {
            if (row[filterField] === filterValue) {
              if (!secondFilterField || row[secondFilterField] === secondFilterValue) {
                return row;
              }
            }
          }
          return null;
        };

        const chain = {
          select() {
            return chain;
          },
          update(payload: Record<string, unknown>) {
            updatePayload = payload;
            return chain;
          },
          eq(field: string, value: unknown) {
            if (!filterField) {
              filterField = field;
              filterValue = value;
            } else {
              secondFilterField = field;
              secondFilterValue = value;
            }
            return chain;
          },
          async maybeSingle() {
            const match = findOrder();
            if (updatePayload) {
              if (!match) return { data: null, error: null };
              if (
                state.failOrderUpdateColumns &&
                ("payment_provider" in updatePayload || "payment_ref" in updatePayload)
              ) {
                return {
                  data: null,
                  error: { code: "42703", message: 'column "payment_ref" does not exist' },
                };
              }
              const updated = { ...match, ...updatePayload };
              state.orders.set(String(match.id), updated);
              return { data: updated, error: null };
            }
            return { data: match, error: null };
          },
          async single() {
            const match = findOrder();
            if (updatePayload) {
              if (!match) return { data: null, error: { code: "PGRST116", message: "Not found" } };
              const updated = { ...match, ...updatePayload };
              state.orders.set(String(match.id), updated);
              return { data: updated, error: null };
            }
            if (!match) return { data: null, error: { code: "PGRST116", message: "Not found" } };
            return { data: match, error: null };
          },
        };
        return chain;
      }

      if (table === "reseller_point_order_events") {
        return {
          async insert(payload: Record<string, unknown>) {
            const eventId = String(payload.event_id ?? "");
            if (state.events.has(eventId)) {
              return { error: { code: "23505", message: "duplicate key value" } };
            }
            state.events.add(eventId);
            return { error: null };
          },
        };
      }

      if (table === "audit_logs") {
        return {
          insert(payload: Record<string, unknown>) {
            state.auditLogs.push(payload);
            return Promise.resolve({ error: null });
          },
        };
      }

      if (table === "reseller_point_ledger") {
        let keyVal = "";
        const chain = {
          select() {
            return chain;
          },
          eq(field: string, value: unknown) {
            if (field === "idempotency_key") keyVal = String(value);
            return chain;
          },
          async maybeSingle() {
            const hit = state.ledgerByKey.get(keyVal);
            if (!hit) return { data: null, error: null };
            return {
              data: {
                id: hit.ledgerId,
                workspace_id: hit.workspaceId ?? WORKSPACE_ID,
                balance_after_points: hit.balancePoints,
                reserved_after_points: hit.reservedPoints,
              },
              error: null,
            };
          },
        };
        return chain;
      }

      if (table === "reseller_point_accounts") {
        const chain = {
          select() {
            return chain;
          },
          eq() {
            return chain;
          },
          async maybeSingle() {
            return {
              data: {
                balance_points: state.balancePoints,
                reserved_points: 0,
              },
              error: null,
            };
          },
        };
        return chain;
      }

      if (table === "workspaces") {
        let op: "select" | "insert" | "delete" = "select";
        let insertPayload: Record<string, unknown> | null = null;
        const eqFilters: Array<[string, unknown]> = [];
        const inFilters: Array<[string, unknown[]]> = [];

        const filterRows = () =>
          Array.from(state.workspaces.values()).filter((row) => {
            for (const [f, v] of eqFilters) {
              if (row[f] !== v) return false;
            }
            for (const [f, vals] of inFilters) {
              if (!vals.includes(row[f])) return false;
            }
            return true;
          });

        const chain = {
          select() {
            return chain;
          },
          insert(payload: Record<string, unknown>) {
            op = "insert";
            insertPayload = payload;
            return chain;
          },
          delete() {
            op = "delete";
            return chain;
          },
          eq(field: string, value: unknown) {
            eqFilters.push([field, value]);
            if (op === "delete") {
              for (const row of filterRows()) {
                state.workspaces.delete(String(row.id));
              }
              return Promise.resolve({ error: null });
            }
            return chain;
          },
          in(field: string, values: unknown[]) {
            inFilters.push([field, values]);
            return chain;
          },
          order() {
            return Promise.resolve({ data: filterRows(), error: null });
          },
          then<TResult1 = { data: Record<string, unknown>[]; error: null }>(
            onfulfilled?: ((value: { data: Record<string, unknown>[]; error: null }) => TResult1 | PromiseLike<TResult1>) | null
          ) {
            return Promise.resolve({ data: filterRows(), error: null }).then(onfulfilled);
          },
          async maybeSingle() {
            return { data: filterRows()[0] ?? null, error: null };
          },
          async single() {
            if (op === "insert" && insertPayload) {
              for (const existing of state.workspaces.values()) {
                if (existing.slug === insertPayload.slug) {
                  return {
                    data: null,
                    error: { code: "23505", message: "duplicate key value violates unique constraint workspaces_slug_key" },
                  };
                }
              }
              state.createdWsSeq += 1;
              const newRow: Record<string, unknown> = {
                id: `99999999-9999-4999-8999-${String(state.createdWsSeq).padStart(12, "0")}`,
                ...insertPayload,
              };
              state.workspaces.set(String(newRow.id), newRow);
              return { data: newRow, error: null };
            }
            const first = filterRows()[0] ?? null;
            return first
              ? { data: first, error: null }
              : { data: null, error: { code: "PGRST116", message: "Not found" } };
          },
        };
        return chain;
      }

      if (table === "workspace_members") {
        const eqFilters: Array<[string, unknown]> = [];
        const filterMembers = () =>
          state.workspaceMembers.filter((row) =>
            eqFilters.every(([f, v]) => row[f] === v)
          );

        const chain = {
          select() {
            return chain;
          },
          eq(field: string, value: unknown) {
            eqFilters.push([field, value]);
            return chain;
          },
          limit() {
            return chain;
          },
          async maybeSingle() {
            return { data: filterMembers()[0] ?? null, error: null };
          },
          then<TResult1 = { data: Record<string, unknown>[]; error: null }>(
            onfulfilled?: ((value: { data: Record<string, unknown>[]; error: null }) => TResult1 | PromiseLike<TResult1>) | null
          ) {
            return Promise.resolve({ data: filterMembers(), error: null }).then(onfulfilled);
          },
          async upsert(payload: Record<string, unknown>) {
            const exists = state.workspaceMembers.some(
              (m) =>
                m.workspace_id === payload.workspace_id && m.user_id === payload.user_id
            );
            if (!exists) {
              state.workspaceMembers.push({ ...payload });
            }
            return { error: null };
          },
        };
        return chain;
      }

      throw new Error(`Unexpected table: ${table}`);
    },
    async rpc(fn: string, params: Record<string, unknown>) {
      state.rpcCalls.push({ fn, params });
      if (state.nextRpcError) {
        const err = state.nextRpcError;
        state.nextRpcError = null;
        return { data: null, error: err };
      }
      if (fn === "reseller_point_grant") {
        const key = String(params.p_idempotency_key);
        const existing = state.ledgerByKey.get(key);
        if (existing) {
          return {
            data: [
              {
                ledger_id: existing.ledgerId,
                balance_points: existing.balancePoints,
                reserved_points: existing.reservedPoints,
                duplicate: true,
              },
            ],
            error: null,
          };
        }
        const points = Number(params.p_points ?? 0);
        state.balancePoints += points;
        const entry = {
          ledgerId: `led-${state.ledgerByKey.size + 1}`,
          balancePoints: state.balancePoints,
          reservedPoints: 0,
        };
        state.ledgerByKey.set(key, entry);
        return {
          data: [
            {
              ledger_id: entry.ledgerId,
              balance_points: entry.balancePoints,
              reserved_points: entry.reservedPoints,
              duplicate: false,
            },
          ],
          error: null,
        };
      }
      throw new Error(`Unexpected rpc: ${fn}`);
    },
  };
}

vi.mock("server-only", () => ({}));
vi.mock("@/src/server/db", () => ({
  serviceClient: () => makeFakeDb(),
}));

const requireApprovedResellerWorkspaceMock = vi.fn();
vi.mock("@/src/server/reseller-auth", () => ({
  isApprovedResellerTenantType: (t: string) => t === "reseller" || t === "whitelabel",
  requireApprovedResellerWorkspace: (...args: unknown[]) =>
    requireApprovedResellerWorkspaceMock(...args),
  requireResellerOrderWorkspaceAccess: (...args: unknown[]) =>
    requireApprovedResellerWorkspaceMock(...args),
}));

const fetchMidtransTransactionStatusMock = vi.fn();
vi.mock("@/src/modules/billing/midtrans", () => ({
  createMidtransSnapTransaction: vi.fn(),
  fetchMidtransTransactionStatus: (...args: unknown[]) =>
    fetchMidtransTransactionStatusMock(...args),
  getMidtransConfig: vi.fn(),
  isValidMidtransRedirectUrl: (url: string) => url.startsWith("https://app.sandbox.midtrans.com/"),
}));

import {
  createMidtransSnapTransaction,
  getMidtransConfig,
} from "@/src/modules/billing/midtrans";
import {
  adminProcessResellerPointOrder,
  createOrGetResellerPointOrderSnapToken,
  isResellerPointOrderCode,
  processVerifiedResellerPointWebhook,
  syncResellerPointOrderFromMidtrans,
} from "./points";

const ORDER_ID = "11111111-1111-4111-8111-111111111111";
const WORKSPACE_ID = "22222222-2222-4222-8222-222222222222";
const ADMIN_ID = "33333333-3333-4333-8333-333333333333";

function seedOrder(overrides?: Partial<Record<string, unknown>>) {
  const row: Record<string, unknown> = {
    id: ORDER_ID,
    order_code: "PTS-261222-ABC123",
    workspace_id: WORKSPACE_ID,
    package_id: "44444444-4444-4444-8444-444444444444",
    package_code: "poin-10",
    package_name: "Paket 10 Poin",
    points_amount: 10,
    price_idr: 220000,
    status: "pending",
    payment_method: "midtrans_snap",
    payment_provider: "midtrans",
    payment_ref: null,
    snap_token: "snap-tok-1",
    snap_redirect_url: "https://app.sandbox.midtrans.com/snap/v4/redirection/snap-tok-1",
    payment_note: "",
    paid_at: null,
    points_granted_at: null,
    verified_by: null,
    created_at: "2026-12-22T10:00:00.000Z",
    updated_at: "2026-12-22T10:00:00.000Z",
    ...overrides,
  };
  state.orders.set(ORDER_ID, row);
  return row;
}

function makeEvent(overrides?: Partial<BillingWebhookEvent>): BillingWebhookEvent {
  return {
    provider: "midtrans",
    eventId: "mt:PTS-261222-ABC123:settlement:200",
    orderCode: "PTS-261222-ABC123",
    status: "paid",
    amountIdr: 220000,
    providerRef: "tx-mid-001",
    paymentType: "qris",
    rawTxStatus: "settlement",
    fraudStatus: "accept",
    statusCode: "200",
    ...overrides,
  };
}

const dummyAuth = {
  user: { id: "55555555-5555-4555-8555-555555555555", email: "reseller@example.com" },
} as unknown as AuthContext;

beforeEach(() => {
  state.orders.clear();
  state.workspaces.clear();
  state.workspaceMembers.length = 0;
  state.events.clear();
  state.ledgerByKey.clear();
  state.balancePoints = 0;
  state.auditLogs.length = 0;
  state.rpcCalls.length = 0;
  state.nextRpcError = null;
  state.failOrderUpdateColumns = false;
  state.createdWsSeq = 0;
  state.workspaces.set(WORKSPACE_ID, {
    id: WORKSPACE_ID,
    owner_id: "55555555-5555-4555-8555-555555555555",
    name: "Studio Reseller",
    slug: "studio-reseller",
    tenant_type: "reseller",
    status: "active",
  });
  requireApprovedResellerWorkspaceMock.mockReset();
  fetchMidtransTransactionStatusMock.mockReset();
  requireApprovedResellerWorkspaceMock.mockResolvedValue({
    ok: true,
    data: {
      workspaceId: WORKSPACE_ID,
      role: "owner",
      tenantType: "reseller",
      status: "active",
      name: "Studio Reseller",
      slug: "studio-reseller",
    },
  });
});

describe("reseller point orders — automatic Midtrans flow", () => {
  it("dispatches strictly on PTS- prefix and ignores Personal order codes", () => {
    expect(isResellerPointOrderCode("PTS-261222-ABC123")).toBe(true);
    expect(isResellerPointOrderCode("  pts-261222-xyz999 ")).toBe(true);
    expect(isResellerPointOrderCode("INV-261222-ABC123")).toBe(false);
    expect(isResellerPointOrderCode("ORD-261222-ABC123")).toBe(false);
    expect(isResellerPointOrderCode("")).toBe(false);
  });

  it("grants points once on verified paid webhook and deduplicates replay + overlapping admin approval", async () => {
    seedOrder();

    const first = await processVerifiedResellerPointWebhook(makeEvent());
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.pointsGranted).toBe(true);
    expect(first.data.duplicate).toBe(false);
    expect(first.data.order.status).toBe("paid");
    expect(first.data.balancePoints).toBe(10);

    // Same webhook replayed
    const replay = await processVerifiedResellerPointWebhook(makeEvent());
    expect(replay.ok).toBe(true);
    if (!replay.ok) return;
    expect(replay.data.pointsGranted).toBe(false);
    expect(replay.data.duplicate).toBe(true);
    expect(state.balancePoints).toBe(10);

    // Overlapping manual admin verification uses exact same `rp:purchase:<orderId>` key
    const adminRes = await adminProcessResellerPointOrder(ADMIN_ID, {
      orderId: ORDER_ID,
      action: "approve_paid",
    });
    expect(adminRes.ok).toBe(true);
    if (!adminRes.ok) return;
    expect(adminRes.data.duplicate).toBe(true);
    expect(state.balancePoints).toBe(10);

    // All three grant calls share the exact same idempotency key
    const grantKeys = new Set(
      state.rpcCalls
        .filter((c) => c.fn === "reseller_point_grant")
        .map((c) => String(c.params.p_idempotency_key))
    );
    expect(grantKeys).toEqual(new Set([`rp:purchase:${ORDER_ID}`]));
  });

  it("rejects underpayment with 400 and never grants points", async () => {
    seedOrder();
    const res = await processVerifiedResellerPointWebhook(makeEvent({ amountIdr: 200000 }));
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.status).toBe(400);
    expect(state.rpcCalls).toHaveLength(0);
    expect(state.balancePoints).toBe(0);
  });

  it("does not grant points on pending webhook and prevents paid/refunded regressions", async () => {
    seedOrder();
    const pendingRes = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:pending:1", status: "pending", rawTxStatus: "pending" })
    );
    expect(pendingRes.ok).toBe(true);
    if (!pendingRes.ok) return;
    expect(pendingRes.data.pointsGranted).toBe(false);
    expect(pendingRes.data.order.status).toBe("pending");
    expect(state.balancePoints).toBe(0);

    // Mark paid
    const paidRes = await processVerifiedResellerPointWebhook(makeEvent({ eventId: "mt:paid:1" }));
    expect(paidRes.ok).toBe(true);
    expect(state.balancePoints).toBe(10);

    // Attempt downgrade to cancelled/expired
    const cancelRes = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:cancel:1", status: "failed", rawTxStatus: "cancel" })
    );
    expect(cancelRes.ok).toBe(true);
    if (!cancelRes.ok) return;
    expect(cancelRes.data.order.status).toBe("paid");

    const expRes = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:exp:1", status: "expired", rawTxStatus: "expire" })
    );
    expect(expRes.ok).toBe(true);
    if (!expRes.ok) return;
    expect(expRes.data.order.status).toBe("paid");

    // Refunded order must never regress back to paid on delayed webhook
    state.orders.set(ORDER_ID, {
      ...state.orders.get(ORDER_ID)!,
      status: "refunded",
    });
    const replayAfterRefund = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:late-paid:1", status: "paid" })
    );
    expect(replayAfterRefund.ok).toBe(true);
    if (!replayAfterRefund.ok) return;
    expect(replayAfterRefund.data.order.status).toBe("refunded");
    expect(replayAfterRefund.data.pointsGranted).toBe(false);
  });

  it("allows one-way transitions from pending to expired or cancelled", async () => {
    seedOrder();
    const expRes = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:exp:2", status: "expired", rawTxStatus: "expire" })
    );
    expect(expRes.ok).toBe(true);
    if (!expRes.ok) return;
    expect(expRes.data.order.status).toBe("expired");
    expect(expRes.data.pointsGranted).toBe(false);
  });

  it("blocks cross-workspace sync and rejects mismatched Midtrans orderCode", async () => {
    seedOrder();
    requireApprovedResellerWorkspaceMock.mockResolvedValueOnce({
      ok: false,
      status: 403,
      error: "Akses ditolak.",
    });
    const denied = await syncResellerPointOrderFromMidtrans(dummyAuth, ORDER_ID);
    expect(denied.ok).toBe(false);
    if (denied.ok) return;
    expect(denied.status).toBe(403);
    expect(fetchMidtransTransactionStatusMock).not.toHaveBeenCalled();

    fetchMidtransTransactionStatusMock.mockResolvedValueOnce({
      ok: true,
      found: true,
      payload: {
        order_id: "PTS-OTHER-ORDER",
        status_code: "200",
        transaction_status: "settlement",
        gross_amount: "220000.00",
        fraud_status: "accept",
      },
    });
    const mismatch = await syncResellerPointOrderFromMidtrans(dummyAuth, ORDER_ID);
    expect(mismatch.ok).toBe(false);
    if (mismatch.ok) return;
    expect(mismatch.status).toBe(502);
    expect(state.balancePoints).toBe(0);
  });

  it("keeps migration 039 isolated from Personal orders with RLS admin-only event audit", () => {
    const sql = readFileSync("supabase/migrations/039_reseller_point_midtrans_auto.sql", "utf8");
    expect(sql).toContain("alter table public.reseller_point_orders");
    expect(sql).toContain("create table if not exists public.reseller_point_order_events");
    expect(sql).toContain("event_id    text not null unique");
    expect(sql).toContain("public.is_platform_admin()");
    expect(sql).toContain(
      "revoke insert, update, delete on public.reseller_point_order_events from anon, authenticated"
    );
    expect(sql).not.toMatch(/alter\s+table\s+public\.orders\b/i);
  });

  it("maps PostgreSQL 42702 ambiguous column error to a clear migration 040 instruction", async () => {
    seedOrder();
    state.nextRpcError = {
      code: "42702",
      message: 'column reference "balance_points" is ambiguous',
    };
    const res = await processVerifiedResellerPointWebhook(makeEvent());
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.status).toBe(500);
    expect(res.error).toContain("040_fix_reseller_point_rpcs.sql");
  });

  it("recovers idempotently from a concurrent 23505 grant race when ledger row exists", async () => {
    seedOrder();
    state.balancePoints = 10;
    state.ledgerByKey.set(`rp:purchase:${ORDER_ID}`, {
      ledgerId: "led-race-1",
      workspaceId: WORKSPACE_ID,
      balancePoints: 10,
      reservedPoints: 0,
    });
    state.nextRpcError = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "reseller_point_ledger_idempotency_key_key"',
    };

    const res = await processVerifiedResellerPointWebhook(makeEvent({ eventId: "mt:race:1" }));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.order.status).toBe("paid");
    expect(res.data.balancePoints).toBe(10);
    expect(res.data.pointsGranted).toBe(false);
    expect(res.data.duplicate).toBe(true);
  });

  it("falls back cleanly on non-paid webhook when migration 039 columns are missing", async () => {
    seedOrder();
    state.failOrderUpdateColumns = true;

    const expRes = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:exp-fallback:1", status: "expired", rawTxStatus: "expire" })
    );
    expect(expRes.ok).toBe(true);
    if (!expRes.ok) return;
    expect(expRes.data.order.status).toBe("expired");
  });

  it("falls back to core status/points_granted_at update if migration 039 columns are missing and truncates p_note", async () => {
    seedOrder({ package_name: "P".repeat(600) });
    state.failOrderUpdateColumns = true;

    const res = await processVerifiedResellerPointWebhook(makeEvent({ eventId: "mt:fallback:1" }));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.order.status).toBe("paid");
    expect(res.data.pointsGranted).toBe(true);
    const grantCall = state.rpcCalls.find((c) => c.fn === "reseller_point_grant");
    expect(String(grantCall?.params.p_note ?? "").length).toBeLessThanOrEqual(500);
  });

  it("qualifies all UPDATE column references in migration 040 and preserves service_role-only grants", () => {
    const sql = readFileSync("supabase/migrations/040_fix_reseller_point_rpcs.sql", "utf8");
    const executableSql = sql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");
    expect(executableSql).toContain("update public.reseller_point_accounts as acc");
    expect(executableSql).toContain("set balance_points = acc.balance_points + p_points");
    expect(executableSql).toContain("set balance_points = acc.balance_points - p_points");
    expect(executableSql).toContain("set reserved_points = acc.reserved_points + p_points");
    expect(executableSql).toContain("set reserved_points = acc.reserved_points - p_points");
    expect(executableSql).not.toMatch(/set\s+(balance|reserved)_points\s*=\s*(balance|reserved)_points\b/i);
    expect(executableSql).toContain("from public, anon, authenticated");
    expect(executableSql).toContain("to service_role");
  });

  it("rejects paid webhook when amountIdr is missing and logs amount_missing audit", async () => {
    seedOrder();
    const res = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:missing-amt:1", amountIdr: undefined })
    );
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.status).toBe(400);
    expect(state.balancePoints).toBe(0);
    expect(
      state.auditLogs.some((log) => log.action === "reseller_point_order.amount_missing")
    ).toBe(true);
  });

  it("logs high-priority reconciliation alert on paid -> refunded without auto-clawback", async () => {
    seedOrder({ status: "paid", points_granted_at: "2026-01-01T00:00:00.000Z" });
    state.balancePoints = 10;
    const res = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:refund:1", status: "refunded", rawTxStatus: "refund" })
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.order.status).toBe("refunded");
    // No auto-clawback or auto-refund mutation; balance stays intact pending admin review.
    expect(state.balancePoints).toBe(10);
    expect(
      state.auditLogs.some(
        (log) => log.action === "reseller_point_order.refund_requires_reconciliation"
      )
    ).toBe(true);
  });

  it("logs late_settlement_after_close when a cancelled order receives real Midtrans settlement", async () => {
    seedOrder({ status: "cancelled" });
    const res = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:late-cancel:1", status: "paid" })
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.order.status).toBe("paid");
    expect(res.data.pointsGranted).toBe(true);
    expect(
      state.auditLogs.some(
        (log) => log.action === "reseller_point_order.late_settlement_after_close"
      )
    ).toBe(true);
  });

  it("hardens legacy reseller_credit_* RPCs, payment_ref uniqueness, and client grants in migration 041 and init SQL", () => {
    const m041 = readFileSync("supabase/migrations/041_payment_system_hardening.sql", "utf8");
    const exec041 = m041
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");
    expect(exec041).toContain("update public.reseller_credit_accounts as acc");
    expect(exec041).not.toMatch(/set\s+(balance|reserved)_idr\s*=\s*(balance|reserved)_idr\b/i);
    expect(exec041).toContain("reseller_point_orders_payment_ref_uniq");
    expect(exec041).toContain('drop policy if exists "orders_owner_insert_pending" on public.orders');
    expect(exec041).toContain("revoke insert, update, delete on public.reseller_orders from anon, authenticated");

    const initSql = readFileSync("supabase/init_kalanikah_full.sql", "utf8");
    const execInit = initSql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");
    expect(execInit).toContain("reseller_point_order_events");
    expect(execInit).toContain("reseller_point_orders_payment_ref_uniq");
    expect(execInit).toContain("reseller_addon_configs");
    expect(execInit).toContain("'addon-photobooth'");
    expect(execInit).toContain("'addon-photowall'");
    expect(execInit).toContain("'addon-photobooth-bundle'");
    expect(execInit).toContain("'poin-5'");
    expect(execInit).toContain("'poin-50'");
    expect(execInit).not.toMatch(/set\s+(balance|reserved)_idr\s*=\s*(balance|reserved)_idr\b/i);
  });

  it("refuses expired cached Snap token (>22h) and reconciles paid orders on stale or 409 alreadyExists", async () => {
    vi.mocked(getMidtransConfig).mockReturnValue({
      serverKey: "SB-Mid-server-TEST",
      clientKey: "SB-Mid-client-TEST",
      isProduction: false,
      environment: "sandbox",
      snapApiUrl: "https://app.sandbox.midtrans.com/snap/v1/transactions",
      snapScriptUrl: "https://app.sandbox.midtrans.com/snap/snap.js",
      statusApiBaseUrl: "https://api.sandbox.midtrans.com/v2",
    });

    const staleUpdatedAt = new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString();
    seedOrder({
      updated_at: staleUpdatedAt,
      created_at: staleUpdatedAt,
      snap_token: "stale-snap-tok",
    });
    fetchMidtransTransactionStatusMock.mockResolvedValueOnce({
      ok: true,
      found: true,
      payload: {
        order_id: "PTS-261222-ABC123",
        transaction_id: "tx-settled-stale",
        transaction_status: "settlement",
        gross_amount: "220000.00",
        status_code: "200",
      },
    });

    const staleRes = await createOrGetResellerPointOrderSnapToken(dummyAuth, {
      orderId: ORDER_ID,
    });
    expect(staleRes.ok).toBe(false);
    if (!staleRes.ok) expect(staleRes.status).toBe(409);
    expect(state.balancePoints).toBe(10);

    // Also verify 409 alreadyExists reconciles freshly uncached paid orders
    state.orders.clear();
    state.ledgerByKey.clear();
    state.balancePoints = 0;
    seedOrder({ snap_token: null, snap_redirect_url: null });
    vi.mocked(createMidtransSnapTransaction).mockResolvedValueOnce({
      ok: false,
      status: 409,
      alreadyExists: true,
      error: "Sudah ada",
    });
    fetchMidtransTransactionStatusMock.mockResolvedValueOnce({
      ok: true,
      found: true,
      payload: {
        order_id: "PTS-261222-ABC123",
        transaction_id: "tx-409-sync",
        transaction_status: "settlement",
        gross_amount: "220000.00",
        status_code: "200",
      },
    });

    const dupRes = await createOrGetResellerPointOrderSnapToken(dummyAuth, {
      orderId: ORDER_ID,
    });
    expect(dupRes.ok).toBe(false);
    if (!dupRes.ok) expect(dupRes.status).toBe(409);
    expect(state.balancePoints).toBe(10);
  });
});

describe("self-service reseller activation via verified point payment", () => {
  const PERSONAL_WS_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const OWNER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

  function seedPersonalActivationOrder(overrides?: Partial<Record<string, unknown>>) {
    state.workspaces.set(PERSONAL_WS_ID, {
      id: PERSONAL_WS_ID,
      owner_id: OWNER_ID,
      name: "Rina Personal",
      slug: "rina-personal",
      tenant_type: "personal",
      status: "active",
    });
    state.workspaceMembers.push({
      workspace_id: PERSONAL_WS_ID,
      user_id: OWNER_ID,
      role: "owner",
    });
    seedOrder({
      workspace_id: PERSONAL_WS_ID,
      created_by: OWNER_ID,
      points_amount: 5,
      price_idr: 150000,
      ...overrides,
    });
  }

  it("does NOT activate reseller or grant points on pending, expired, or underpaid webhooks", async () => {
    seedPersonalActivationOrder();

    const pendingRes = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:act-pending:1", status: "pending", amountIdr: 150000 })
    );
    expect(pendingRes.ok).toBe(true);
    expect(state.balancePoints).toBe(0);
    expect(Array.from(state.workspaces.values()).filter((w) => w.tenant_type === "reseller")).toHaveLength(1); // default fixture only

    const underpaidRes = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:act-under:1", status: "paid", amountIdr: 100000 })
    );
    expect(underpaidRes.ok).toBe(false);
    if (!underpaidRes.ok) expect(underpaidRes.status).toBe(400);
    expect(state.balancePoints).toBe(0);
    expect(state.workspaces.get(PERSONAL_WS_ID)?.tenant_type).toBe("personal");
    expect(Array.from(state.workspaces.values()).filter((w) => w.owner_id === OWNER_ID && w.tenant_type === "reseller")).toHaveLength(0);
  });

  it("creates a dedicated reseller workspace, keeps Personal untouched, grants points once, and deduplicates replays", async () => {
    seedPersonalActivationOrder();

    const first = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:act-paid:1", status: "paid", amountIdr: 150000 })
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.activatedReseller).toBe(true);
    expect(first.data.pointsGranted).toBe(true);
    expect(first.data.balancePoints).toBe(5);
    expect(first.data.resellerWorkspaceId).toBeTruthy();

    const resellerWsId = first.data.resellerWorkspaceId!;
    expect(resellerWsId).not.toBe(PERSONAL_WS_ID);
    expect(state.workspaces.get(PERSONAL_WS_ID)?.tenant_type).toBe("personal");
    expect(state.workspaces.get(resellerWsId)?.tenant_type).toBe("reseller");
    expect(state.workspaces.get(resellerWsId)?.status).toBe("active");
    expect(state.orders.get(ORDER_ID)?.workspace_id).toBe(resellerWsId);
    expect(
      state.workspaceMembers.some((m) => m.workspace_id === resellerWsId && m.user_id === OWNER_ID && m.role === "owner")
    ).toBe(true);
    expect(state.auditLogs.some((a) => a.action === "reseller.activated_by_payment")).toBe(true);

    // Replay same webhook -> idempotent, zero duplicate credits or workspaces
    const replay = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:act-paid:1", status: "paid", amountIdr: 150000 })
    );
    expect(replay.ok).toBe(true);
    if (!replay.ok) return;
    expect(replay.data.duplicate).toBe(true);
    expect(replay.data.pointsGranted).toBe(false);
    expect(state.balancePoints).toBe(5);
    expect(
      Array.from(state.workspaces.values()).filter((w) => w.owner_id === OWNER_ID && w.tenant_type === "reseller")
    ).toHaveLength(1);

    // Overlapping admin approval also deduplicates cleanly
    const adminRetry = await adminProcessResellerPointOrder(ADMIN_ID, {
      orderId: ORDER_ID,
      action: "approve_paid",
    });
    expect(adminRetry.ok).toBe(true);
    if (!adminRetry.ok) return;
    expect(adminRetry.data.duplicate).toBe(true);
    expect(state.balancePoints).toBe(5);

    // Second package purchase by the now-active reseller adds points to the SAME reseller workspace
    const ORDER_2_ID = "77777777-7777-4777-8777-777777777777";
    state.orders.set(ORDER_2_ID, {
      id: ORDER_2_ID,
      order_code: "PTS-261223-TOPUP2",
      workspace_id: resellerWsId,
      package_id: "44444444-4444-4444-8444-444444444444",
      package_code: "poin-10",
      package_name: "Paket 10 Poin",
      points_amount: 10,
      price_idr: 220000,
      status: "pending",
      payment_method: "midtrans_snap",
      payment_provider: "midtrans",
      payment_ref: null,
      payment_note: "",
      created_at: "2026-12-23T10:00:00.000Z",
      updated_at: "2026-12-23T10:00:00.000Z",
    });
    const topup = await processVerifiedResellerPointWebhook(
      makeEvent({
        eventId: "mt:topup2:1",
        orderCode: "PTS-261223-TOPUP2",
        status: "paid",
        amountIdr: 220000,
      })
    );
    expect(topup.ok).toBe(true);
    if (!topup.ok) return;
    expect(topup.data.pointsGranted).toBe(true);
    expect(topup.data.balancePoints).toBe(15);
    expect(topup.data.activatedReseller).toBeUndefined();
  });

  it("refuses to auto-activate or unsuspend a suspended reseller or personal workspace", async () => {
    seedPersonalActivationOrder();
    // Owner already has a suspended reseller workspace
    const suspendedResellerId = "88888888-8888-4888-8888-888888888888";
    state.workspaces.set(suspendedResellerId, {
      id: suspendedResellerId,
      owner_id: OWNER_ID,
      name: "Suspended Studio",
      slug: "rs-suspended",
      tenant_type: "reseller",
      status: "suspended",
    });

    const res = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:act-susp:1", status: "paid", amountIdr: 150000 })
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(403);
    expect(state.workspaces.get(suspendedResellerId)?.status).toBe("suspended");
    expect(state.balancePoints).toBe(0);
  });

  it("rolls back newly created reseller workspace if point granting fails", async () => {
    seedPersonalActivationOrder();
    state.nextRpcError = { code: "50000", message: "simulated grant failure" };

    const res = await processVerifiedResellerPointWebhook(
      makeEvent({ eventId: "mt:act-rollback:1", status: "paid", amountIdr: 150000 })
    );
    expect(res.ok).toBe(false);
    expect(state.balancePoints).toBe(0);
    expect(
      Array.from(state.workspaces.values()).filter((w) => w.owner_id === OWNER_ID && w.tenant_type === "reseller")
    ).toHaveLength(0);
  });
});
