import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

import { runPaymentReconciliationAudit } from "./reconciliation";

interface Store {
  orders: Array<Record<string, unknown>>;
  entitlements: Array<Record<string, unknown>>;
  reseller_point_orders: Array<Record<string, unknown>>;
  reseller_point_accounts: Array<Record<string, unknown>>;
  reseller_point_ledger: Array<Record<string, unknown>>;
}

function makeFakeDb(store: Store, options?: { missingPointTables?: boolean }): SupabaseClient {
  return {
    from(table: string) {
      const builder = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        then(
          onFulfilled?: (v: { data: unknown; error: unknown }) => unknown,
          onRejected?: (e: unknown) => unknown
        ) {
          if (
            options?.missingPointTables &&
            (table === "reseller_point_orders" ||
              table === "reseller_point_accounts" ||
              table === "reseller_point_ledger")
          ) {
            return Promise.resolve({
              data: null,
              error: { code: "42P01", message: `relation "${table}" does not exist` },
            }).then(onFulfilled, onRejected);
          }

          const rows =
            table === "orders"
              ? store.orders
              : table === "entitlements"
                ? store.entitlements
                : table === "reseller_point_orders"
                  ? store.reseller_point_orders
                  : table === "reseller_point_accounts"
                    ? store.reseller_point_accounts
                    : table === "reseller_point_ledger"
                      ? store.reseller_point_ledger
                      : [];

          return Promise.resolve({ data: rows, error: null }).then(onFulfilled, onRejected);
        },
      };
      return builder;
    },
  } as unknown as SupabaseClient;
}

describe("runPaymentReconciliationAudit (read-only)", () => {
  it("reports zero anomalies when Personal and Reseller ledgers match orders and entitlements", async () => {
    const nowMs = Date.parse("2026-12-22T12:00:00Z");
    const db = makeFakeDb({
      orders: [
        {
          id: "ord-1",
          order_code: "ORD-001",
          workspace_id: "ws-p1",
          invitation_id: "inv-1",
          package_code: "basic",
          final_amount_idr: 49000,
          status: "paid",
          paid_at: "2026-12-22T01:00:00Z",
          created_at: "2026-12-22T00:55:00Z",
        },
        {
          id: "ord-2",
          order_code: "ORD-002",
          workspace_id: "ws-p1",
          invitation_id: "inv-2",
          package_code: "premium",
          final_amount_idr: 89000,
          status: "pending",
          paid_at: null,
          created_at: "2026-12-22T10:00:00Z",
        },
      ],
      entitlements: [
        {
          id: "ent-1",
          workspace_id: "ws-p1",
          invitation_id: "inv-1",
          source_type: "order",
          source_order_id: "ord-1",
          package_code: "basic",
          is_active: true,
        },
      ],
      reseller_point_orders: [
        {
          id: "rpo-1",
          order_code: "PTS-001",
          workspace_id: "ws-r1",
          package_code: "starter-5",
          points_amount: 5,
          price_idr: 150000,
          status: "paid",
          paid_at: "2026-12-22T02:00:00Z",
          points_granted_at: "2026-12-22T02:00:01Z",
          created_at: "2026-12-22T01:55:00Z",
        },
      ],
      reseller_point_accounts: [
        {
          workspace_id: "ws-r1",
          balance_points: 4,
          reserved_points: 0,
          updated_at: "2026-12-22T03:00:00Z",
        },
      ],
      reseller_point_ledger: [
        {
          id: "led-1",
          workspace_id: "ws-r1",
          entry_type: "purchase",
          points: 5,
          reference_type: "reseller_point_order",
          reference_id: "rpo-1",
          idempotency_key: "rp:purchase:rpo-1",
          created_at: "2026-12-22T02:00:01Z",
        },
        {
          id: "led-2",
          workspace_id: "ws-r1",
          entry_type: "reserve",
          points: 1,
          reference_type: "invitation_publish",
          reference_id: "inv-r1",
          idempotency_key: "rp:reserve:inv-r1:1",
          created_at: "2026-12-22T02:59:00Z",
        },
        {
          id: "led-3",
          workspace_id: "ws-r1",
          entry_type: "consume",
          points: 1,
          reference_type: "invitation_publish",
          reference_id: "inv-r1",
          idempotency_key: "rp:consume:inv-r1:1",
          created_at: "2026-12-22T03:00:00Z",
        },
      ],
    });

    const res = await runPaymentReconciliationAudit({ db, nowMs });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.readOnly).toBe(true);
      expect(res.data.summary.totalAnomalies).toBe(0);
    }
  });

  it("detects all 7 anomaly classes accurately without mutating data", async () => {
    const nowMs = Date.parse("2026-12-22T12:00:00Z");
    const db = makeFakeDb({
      orders: [
        {
          id: "ord-paid-no-ent",
          order_code: "ORD-NOENT",
          workspace_id: "ws-p1",
          invitation_id: "inv-1",
          package_code: "basic",
          final_amount_idr: 49000,
          status: "paid",
          paid_at: "2026-12-22T01:00:00Z",
          created_at: "2026-12-22T00:50:00Z",
        },
        {
          id: "ord-pending-unpaid-ent",
          order_code: "ORD-PENDENT",
          workspace_id: "ws-p2",
          invitation_id: "inv-2",
          package_code: "premium",
          final_amount_idr: 89000,
          status: "pending",
          paid_at: null,
          created_at: "2026-12-20T00:00:00Z", // > 24h stale too
        },
      ],
      entitlements: [
        {
          id: "ent-orphan-active",
          workspace_id: "ws-p2",
          invitation_id: "inv-2",
          source_type: "order",
          source_order_id: "ord-pending-unpaid-ent",
          package_code: "premium",
          is_active: true,
        },
      ],
      reseller_point_orders: [
        {
          id: "rpo-paid-nogrant",
          order_code: "PTS-NOGRANT",
          workspace_id: "ws-r1",
          package_code: "starter-5",
          points_amount: 5,
          price_idr: 150000,
          status: "paid",
          paid_at: "2026-12-22T05:00:00Z",
          points_granted_at: null,
          created_at: "2026-12-22T04:55:00Z",
        },
        {
          id: "rpo-refunded-still-ledger",
          order_code: "PTS-REFUND",
          workspace_id: "ws-r2",
          package_code: "starter-5",
          points_amount: 5,
          price_idr: 150000,
          status: "refunded",
          paid_at: "2026-12-20T05:00:00Z",
          points_granted_at: "2026-12-20T05:00:01Z",
          created_at: "2026-12-20T04:55:00Z",
        },
        {
          id: "rpo-stale-pend",
          order_code: "PTS-STALE",
          workspace_id: "ws-r2",
          package_code: "starter-5",
          points_amount: 5,
          price_idr: 150000,
          status: "pending",
          paid_at: null,
          points_granted_at: null,
          created_at: "2026-12-20T01:00:00Z",
        },
      ],
      reseller_point_accounts: [
        {
          workspace_id: "ws-r2",
          balance_points: 10, // Drift! Ledger only has 5
          reserved_points: 2, // Stuck reservation!
          updated_at: "2026-12-22T06:00:00Z",
        },
      ],
      reseller_point_ledger: [
        {
          id: "led-refunded-purchase",
          workspace_id: "ws-r2",
          entry_type: "purchase",
          points: 5,
          reference_type: "reseller_point_order",
          reference_id: "rpo-refunded-still-ledger",
          idempotency_key: "rp:purchase:rpo-refunded-still-ledger",
          created_at: "2026-12-20T05:00:01Z",
        },
      ],
    });

    const res = await runPaymentReconciliationAudit({ db, nowMs });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.summary.paidResellerOrdersMissingGrant).toBe(1);
    expect(res.data.anomalies.paidResellerOrdersMissingGrant[0]?.reason).toBe("both");

    expect(res.data.summary.ledgerPurchasesWithUnpaidOrder).toBe(1);
    expect(res.data.anomalies.ledgerPurchasesWithUnpaidOrder[0]?.orderStatus).toBe("refunded");

    expect(res.data.summary.resellerPointBalanceDrift).toBe(1);
    expect(res.data.anomalies.resellerPointBalanceDrift[0]?.balanceDriftPoints).toBe(5);
    expect(res.data.anomalies.resellerPointBalanceDrift[0]?.reservedDriftPoints).toBe(2);

    expect(res.data.summary.stuckReservedPoints).toBe(1);
    expect(res.data.anomalies.stuckReservedPoints[0]?.reservedPoints).toBe(2);

    expect(res.data.summary.paidPersonalOrdersMissingEntitlement).toBe(1);
    expect(res.data.summary.activeEntitlementsWithUnpaidOrder).toBe(1);
    expect(res.data.summary.stalePendingOrders).toBe(2);
    expect(res.data.summary.totalAnomalies).toBe(8);
  });

  it("degrades cleanly when reseller point tables have not been migrated yet", async () => {
    const db = makeFakeDb(
      {
        orders: [],
        entitlements: [],
        reseller_point_orders: [],
        reseller_point_accounts: [],
        reseller_point_ledger: [],
      },
      { missingPointTables: true }
    );

    const res = await runPaymentReconciliationAudit({ db });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.summary.totalAnomalies).toBe(0);
    }
  });
});
