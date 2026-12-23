import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import {
  isPointAdditionEntry,
  isPointDeductionEntry,
  type ResellerPointEntryType,
} from "@/src/modules/reseller/point-helpers";

const MAX_RECONCILIATION_ROWS = 5000;
const STALE_PENDING_HOURS = 24;

export interface PaidResellerOrderMissingGrantItem {
  orderId: string;
  orderCode: string;
  workspaceId: string;
  pointsAmount: number;
  priceIdr: number;
  paidAt: string | null;
  pointsGrantedAt: string | null;
  reason: "missing_granted_at" | "missing_ledger_entry" | "both";
}

export interface LedgerPurchaseWithUnpaidOrderItem {
  ledgerId: string;
  workspaceId: string;
  orderId: string;
  orderCode: string | null;
  orderStatus: string | null;
  points: number;
  createdAt: string;
}

export interface ResellerPointBalanceDriftItem {
  workspaceId: string;
  accountBalancePoints: number;
  ledgerComputedBalancePoints: number;
  balanceDriftPoints: number;
  accountReservedPoints: number;
  ledgerComputedReservedPoints: number;
  reservedDriftPoints: number;
}

export interface StuckReservedPointsItem {
  workspaceId: string;
  balancePoints: number;
  reservedPoints: number;
  availablePoints: number;
  updatedAt: string;
}

export interface PaidPersonalOrderMissingEntitlementItem {
  orderId: string;
  orderCode: string;
  workspaceId: string;
  invitationId: string | null;
  packageCode: string;
  finalAmountIdr: number;
  paidAt: string | null;
}

export interface ActiveEntitlementWithUnpaidOrderItem {
  entitlementId: string;
  workspaceId: string;
  invitationId: string | null;
  packageCode: string;
  sourceOrderId: string | null;
  orderCode: string | null;
  orderStatus: string | null;
}

export interface StalePendingOrderItem {
  scope: "personal" | "reseller_points";
  orderId: string;
  orderCode: string;
  workspaceId: string;
  packageCode: string;
  amountIdr: number;
  createdAt: string;
  ageHours: number;
}

export interface PaymentReconciliationReport {
  generatedAt: string;
  readOnly: true;
  truncatedWarning: boolean;
  summary: {
    totalAnomalies: number;
    paidResellerOrdersMissingGrant: number;
    ledgerPurchasesWithUnpaidOrder: number;
    resellerPointBalanceDrift: number;
    stuckReservedPoints: number;
    paidPersonalOrdersMissingEntitlement: number;
    activeEntitlementsWithUnpaidOrder: number;
    stalePendingOrders: number;
  };
  anomalies: {
    paidResellerOrdersMissingGrant: PaidResellerOrderMissingGrantItem[];
    ledgerPurchasesWithUnpaidOrder: LedgerPurchaseWithUnpaidOrderItem[];
    resellerPointBalanceDrift: ResellerPointBalanceDriftItem[];
    stuckReservedPoints: StuckReservedPointsItem[];
    paidPersonalOrdersMissingEntitlement: PaidPersonalOrderMissingEntitlementItem[];
    activeEntitlementsWithUnpaidOrder: ActiveEntitlementWithUnpaidOrderItem[];
    stalePendingOrders: StalePendingOrderItem[];
  };
}

export type ReconciliationResult =
  | { ok: true; data: PaymentReconciliationReport }
  | { ok: false; status: number; error: string };

interface QueryResult {
  data: Record<string, unknown>[] | null;
  error: { code?: string; message?: string } | null;
}

function asIsoOrNull(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v : null;
}

/**
 * Strictly read-only payment & reseller-point reconciliation audit (`SELECT` only).
 * Compares Personal (`orders`, `entitlements`) and Reseller (`reseller_point_orders`,
 * `reseller_point_accounts`, `reseller_point_ledger`) states to surface drift,
 * missing grants, orphan active entitlements, stuck reservations, and stale pending orders.
 * Never mutates orders, balances, ledger rows, or entitlements.
 */
export async function runPaymentReconciliationAudit(options?: {
  db?: SupabaseClient;
  nowMs?: number;
  staleHours?: number;
}): Promise<ReconciliationResult> {
  const db = options?.db ?? serviceClient();
  if (!db) {
    return {
      ok: false,
      status: 503,
      error: "Layanan database server belum dikonfigurasi.",
    };
  }

  const nowMs = options?.nowMs ?? Date.now();
  const staleHours = options?.staleHours ?? STALE_PENDING_HOURS;
  const staleCutoffMs = nowMs - staleHours * 60 * 60 * 1000;

  const [
    ordersRes,
    entitlementsRes,
    pointOrdersRes,
    pointAccountsRes,
    pointLedgerRes,
  ] = (await Promise.all([
    db
      .from("orders")
      .select("id, order_code, workspace_id, invitation_id, package_code, final_amount_idr, status, paid_at, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_RECONCILIATION_ROWS),
    db
      .from("entitlements")
      .select("id, workspace_id, invitation_id, source_type, source_order_id, package_code, is_active")
      .limit(MAX_RECONCILIATION_ROWS),
    db
      .from("reseller_point_orders")
      .select("id, order_code, workspace_id, package_code, points_amount, price_idr, status, paid_at, points_granted_at, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_RECONCILIATION_ROWS),
    db
      .from("reseller_point_accounts")
      .select("workspace_id, balance_points, reserved_points, updated_at")
      .limit(MAX_RECONCILIATION_ROWS),
    db
      .from("reseller_point_ledger")
      .select("id, workspace_id, entry_type, points, reference_type, reference_id, idempotency_key, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_RECONCILIATION_ROWS),
  ])) as [QueryResult, QueryResult, QueryResult, QueryResult, QueryResult];

  const primaryError = ordersRes.error ?? entitlementsRes.error;
  if (primaryError) {
    if (isMissingRelationError(primaryError)) {
      return {
        ok: false,
        status: 503,
        error: "Skema billing belum tersedia. Jalankan migrasi billing terlebih dahulu.",
      };
    }
    return {
      ok: false,
      status: 500,
      error: "Gagal membaca data pesanan/entitlement untuk rekonsiliasi.",
    };
  }

  const pointSchemaAvailable =
    !pointOrdersRes.error && !pointAccountsRes.error && !pointLedgerRes.error;
  const nonMissingPointErr =
    (pointOrdersRes.error && !isMissingRelationError(pointOrdersRes.error) && pointOrdersRes.error) ||
    (pointAccountsRes.error && !isMissingRelationError(pointAccountsRes.error) && pointAccountsRes.error) ||
    (pointLedgerRes.error && !isMissingRelationError(pointLedgerRes.error) && pointLedgerRes.error);

  if (nonMissingPointErr) {
    return {
      ok: false,
      status: 500,
      error: "Gagal membaca data poin reseller untuk rekonsiliasi.",
    };
  }

  const orders = ordersRes.data ?? [];
  const entitlements = entitlementsRes.data ?? [];
  const pointOrders = pointSchemaAvailable ? (pointOrdersRes.data ?? []) : [];
  const pointAccounts = pointSchemaAvailable ? (pointAccountsRes.data ?? []) : [];
  const pointLedger = pointSchemaAvailable ? (pointLedgerRes.data ?? []) : [];

  const truncatedWarning =
    orders.length >= MAX_RECONCILIATION_ROWS ||
    entitlements.length >= MAX_RECONCILIATION_ROWS ||
    pointOrders.length >= MAX_RECONCILIATION_ROWS ||
    pointAccounts.length >= MAX_RECONCILIATION_ROWS ||
    pointLedger.length >= MAX_RECONCILIATION_ROWS;

  // Build Personal lookups
  const orderById = new Map<string, Record<string, unknown>>();
  for (const row of orders) {
    orderById.set(String(row.id), row);
  }

  const entitlementOrderIds = new Set<string>();
  const activeEntitlementsWithUnpaidOrder: ActiveEntitlementWithUnpaidOrderItem[] = [];

  for (const ent of entitlements) {
    const sourceOrderId = asIsoOrNull(ent.source_order_id);
    if (sourceOrderId) {
      entitlementOrderIds.add(sourceOrderId);
    }
    if (Boolean(ent.is_active) && String(ent.source_type ?? "") === "order") {
      const linkedOrder = sourceOrderId ? orderById.get(sourceOrderId) : undefined;
      const linkedStatus = linkedOrder ? String(linkedOrder.status ?? "") : null;
      if (!sourceOrderId || !linkedOrder || linkedStatus !== "paid") {
        activeEntitlementsWithUnpaidOrder.push({
          entitlementId: String(ent.id),
          workspaceId: String(ent.workspace_id),
          invitationId: asIsoOrNull(ent.invitation_id),
          packageCode: String(ent.package_code ?? ""),
          sourceOrderId,
          orderCode: linkedOrder ? String(linkedOrder.order_code ?? "") : null,
          orderStatus: linkedStatus,
        });
      }
    }
  }

  const paidPersonalOrdersMissingEntitlement: PaidPersonalOrderMissingEntitlementItem[] = [];
  const stalePendingOrders: StalePendingOrderItem[] = [];

  for (const ord of orders) {
    const ordId = String(ord.id);
    const status = String(ord.status ?? "");
    if (status === "paid" && !entitlementOrderIds.has(ordId)) {
      paidPersonalOrdersMissingEntitlement.push({
        orderId: ordId,
        orderCode: String(ord.order_code ?? ""),
        workspaceId: String(ord.workspace_id),
        invitationId: asIsoOrNull(ord.invitation_id),
        packageCode: String(ord.package_code ?? ""),
        finalAmountIdr: Number(ord.final_amount_idr ?? 0),
        paidAt: asIsoOrNull(ord.paid_at),
      });
    } else if (status === "pending") {
      const createdAtStr = String(ord.created_at ?? "");
      const createdMs = Date.parse(createdAtStr);
      if (!Number.isNaN(createdMs) && createdMs <= staleCutoffMs) {
        stalePendingOrders.push({
          scope: "personal",
          orderId: ordId,
          orderCode: String(ord.order_code ?? ""),
          workspaceId: String(ord.workspace_id),
          packageCode: String(ord.package_code ?? ""),
          amountIdr: Number(ord.final_amount_idr ?? 0),
          createdAt: createdAtStr,
          ageHours: Math.max(staleHours, Math.floor((nowMs - createdMs) / (60 * 60 * 1000))),
        });
      }
    }
  }

  // Build Reseller Point lookups
  const pointOrderById = new Map<string, Record<string, unknown>>();
  for (const pOrd of pointOrders) {
    pointOrderById.set(String(pOrd.id), pOrd);
  }

  const purchaseLedgerOrderIds = new Set<string>();
  const ledgerPurchasesWithUnpaidOrder: LedgerPurchaseWithUnpaidOrderItem[] = [];
  const ledgerAggByWorkspace = new Map<string, { balance: number; reserved: number }>();

  for (const led of pointLedger) {
    const wsId = String(led.workspace_id);
    const entryType = String(led.entry_type ?? "") as ResellerPointEntryType;
    const pts = Math.max(0, Math.trunc(Number(led.points ?? 0)));

    const current = ledgerAggByWorkspace.get(wsId) ?? { balance: 0, reserved: 0 };
    if (isPointAdditionEntry(entryType)) {
      current.balance += pts;
    } else if (isPointDeductionEntry(entryType)) {
      current.balance -= pts;
      if (entryType === "consume") {
        current.reserved -= pts;
      }
    } else if (entryType === "reserve") {
      current.reserved += pts;
    } else if (entryType === "release") {
      current.reserved -= pts;
    }
    ledgerAggByWorkspace.set(wsId, current);

    if (entryType === "purchase") {
      const refId = asIsoOrNull(led.reference_id);
      if (refId) {
        purchaseLedgerOrderIds.add(refId);
      }
      const linkedOrder = refId ? pointOrderById.get(refId) : undefined;
      const linkedStatus = linkedOrder ? String(linkedOrder.status ?? "") : null;
      if (!refId || !linkedOrder || linkedStatus !== "paid") {
        ledgerPurchasesWithUnpaidOrder.push({
          ledgerId: String(led.id),
          workspaceId: wsId,
          orderId: refId ?? "",
          orderCode: linkedOrder ? String(linkedOrder.order_code ?? "") : null,
          orderStatus: linkedStatus,
          points: pts,
          createdAt: String(led.created_at ?? ""),
        });
      }
    }
  }

  const paidResellerOrdersMissingGrant: PaidResellerOrderMissingGrantItem[] = [];

  for (const pOrd of pointOrders) {
    const ordId = String(pOrd.id);
    const status = String(pOrd.status ?? "");
    if (status === "paid") {
      const missingGrantedAt = !asIsoOrNull(pOrd.points_granted_at);
      const missingLedger = !purchaseLedgerOrderIds.has(ordId);
      if (missingGrantedAt || missingLedger) {
        paidResellerOrdersMissingGrant.push({
          orderId: ordId,
          orderCode: String(pOrd.order_code ?? ""),
          workspaceId: String(pOrd.workspace_id),
          pointsAmount: Number(pOrd.points_amount ?? 0),
          priceIdr: Number(pOrd.price_idr ?? 0),
          paidAt: asIsoOrNull(pOrd.paid_at),
          pointsGrantedAt: asIsoOrNull(pOrd.points_granted_at),
          reason:
            missingGrantedAt && missingLedger
              ? "both"
              : missingGrantedAt
                ? "missing_granted_at"
                : "missing_ledger_entry",
        });
      }
    } else if (status === "pending") {
      const createdAtStr = String(pOrd.created_at ?? "");
      const createdMs = Date.parse(createdAtStr);
      if (!Number.isNaN(createdMs) && createdMs <= staleCutoffMs) {
        stalePendingOrders.push({
          scope: "reseller_points",
          orderId: ordId,
          orderCode: String(pOrd.order_code ?? ""),
          workspaceId: String(pOrd.workspace_id),
          packageCode: String(pOrd.package_code ?? ""),
          amountIdr: Number(pOrd.price_idr ?? 0),
          createdAt: createdAtStr,
          ageHours: Math.max(staleHours, Math.floor((nowMs - createdMs) / (60 * 60 * 1000))),
        });
      }
    }
  }

  const resellerPointBalanceDrift: ResellerPointBalanceDriftItem[] = [];
  const stuckReservedPoints: StuckReservedPointsItem[] = [];
  const seenAccountWorkspaces = new Set<string>();

  for (const acc of pointAccounts) {
    const wsId = String(acc.workspace_id);
    seenAccountWorkspaces.add(wsId);
    const accountBalance = Number(acc.balance_points ?? 0);
    const accountReserved = Number(acc.reserved_points ?? 0);
    const computed = ledgerAggByWorkspace.get(wsId) ?? { balance: 0, reserved: 0 };

    if (accountBalance !== computed.balance || accountReserved !== computed.reserved) {
      resellerPointBalanceDrift.push({
        workspaceId: wsId,
        accountBalancePoints: accountBalance,
        ledgerComputedBalancePoints: computed.balance,
        balanceDriftPoints: accountBalance - computed.balance,
        accountReservedPoints: accountReserved,
        ledgerComputedReservedPoints: computed.reserved,
        reservedDriftPoints: accountReserved - computed.reserved,
      });
    }

    if (accountReserved > 0) {
      stuckReservedPoints.push({
        workspaceId: wsId,
        balancePoints: accountBalance,
        reservedPoints: accountReserved,
        availablePoints: Math.max(0, accountBalance - accountReserved),
        updatedAt: String(acc.updated_at ?? ""),
      });
    }
  }

  for (const [wsId, computed] of ledgerAggByWorkspace.entries()) {
    if (!seenAccountWorkspaces.has(wsId) && (computed.balance !== 0 || computed.reserved !== 0)) {
      resellerPointBalanceDrift.push({
        workspaceId: wsId,
        accountBalancePoints: 0,
        ledgerComputedBalancePoints: computed.balance,
        balanceDriftPoints: -computed.balance,
        accountReservedPoints: 0,
        ledgerComputedReservedPoints: computed.reserved,
        reservedDriftPoints: -computed.reserved,
      });
    }
  }

  const totalAnomalies =
    paidResellerOrdersMissingGrant.length +
    ledgerPurchasesWithUnpaidOrder.length +
    resellerPointBalanceDrift.length +
    stuckReservedPoints.length +
    paidPersonalOrdersMissingEntitlement.length +
    activeEntitlementsWithUnpaidOrder.length +
    stalePendingOrders.length;

  return {
    ok: true,
    data: {
      generatedAt: new Date(nowMs).toISOString(),
      readOnly: true,
      truncatedWarning,
      summary: {
        totalAnomalies,
        paidResellerOrdersMissingGrant: paidResellerOrdersMissingGrant.length,
        ledgerPurchasesWithUnpaidOrder: ledgerPurchasesWithUnpaidOrder.length,
        resellerPointBalanceDrift: resellerPointBalanceDrift.length,
        stuckReservedPoints: stuckReservedPoints.length,
        paidPersonalOrdersMissingEntitlement: paidPersonalOrdersMissingEntitlement.length,
        activeEntitlementsWithUnpaidOrder: activeEntitlementsWithUnpaidOrder.length,
        stalePendingOrders: stalePendingOrders.length,
      },
      anomalies: {
        paidResellerOrdersMissingGrant,
        ledgerPurchasesWithUnpaidOrder,
        resellerPointBalanceDrift,
        stuckReservedPoints,
        paidPersonalOrdersMissingEntitlement,
        activeEntitlementsWithUnpaidOrder,
        stalePendingOrders,
      },
    },
  };
}
