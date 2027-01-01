import "server-only";

import { randomBytes } from "node:crypto";
import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import {
  isApprovedResellerTenantType,
  requireApprovedResellerWorkspace,
  requireResellerOrderWorkspaceAccess,
} from "@/src/server/reseller-auth";
import { validateInvitationDocument } from "@/src/modules/invitations/schema";
import { evaluatePublicationReadiness } from "@/src/modules/invitations/readiness";
import {
  RESELLER_PHOTO_ADDON_CODES,
  RESELLER_PUBLISH_POINT_COST,
  RESELLER_REACTIVATION_POINT_COST,
  RESELLER_STANDARD_ENTITLEMENTS,
  buildResellerPointIdempotencyKey,
  checkResellerAddonPurchaseConflict,
  computeResellerPublicationWindow,
  deriveResellerInvitationLifecycle,
  isResellerAddonCode,
  validatePointPackageInput,
  validateResellerPointCount,
  type ResellerAddonCode,
  type ResellerAddonConfigRow,
  type ResellerPointEntryType,
  type ResellerPointOrderStatus,
} from "./point-helpers";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import {
  createMidtransSnapTransaction,
  fetchMidtransTransactionStatus,
  getMidtransConfig,
  isValidMidtransRedirectUrl,
} from "@/src/modules/billing/midtrans";
import {
  parseIncomingWebhookEvent,
  verifyMidtransSignature,
  type BillingWebhookEvent,
} from "@/src/modules/billing/webhook";

const inFlightAddonPurchases = new Set<string>();

export interface ResellerPointLedgerEntry {
  id: string;
  entryType: ResellerPointEntryType;
  points: number;
  balanceAfterPoints: number;
  reservedAfterPoints: number;
  referenceType: string;
  referenceId: string;
  idempotencyKey: string;
  note: string;
  createdAt: string;
}

export interface ResellerPointPackageRow {
  id: string;
  code: string;
  name: string;
  description: string;
  points: number;
  priceIdr: number;
  compareAtPriceIdr?: number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResellerPointOrderRow {
  id: string;
  orderCode: string;
  workspaceId: string;
  workspaceName?: string;
  packageId: string | null;
  packageCode: string;
  packageName: string;
  pointsAmount: number;
  priceIdr: number;
  status: ResellerPointOrderStatus;
  paymentMethod: string;
  paymentProvider?: string;
  paymentRef?: string | null;
  snapToken?: string | null;
  snapRedirectUrl?: string | null;
  paymentNote: string;
  paidAt?: string | null;
  pointsGrantedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResellerPointSnapshot {
  schemaReady: boolean;
  workspaceId: string;
  workspaceStatus: "active" | "suspended";
  walletUnit?: "PTS" | "IDR" | "KALAPOIN";
  balancePoints: number;
  reservedPoints: number;
  availablePoints: number;
  legacyCreditBalanceIdr: number;
  packages: ResellerPointPackageRow[];
  orders: ResellerPointOrderRow[];
  ledger: ResellerPointLedgerEntry[];
}

export type PointResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

function mapPointLedgerRow(row: Record<string, unknown>): ResellerPointLedgerEntry {
  return {
    id: String(row.id),
    entryType: String(row.entry_type) as ResellerPointEntryType,
    points: Number(row.points ?? 0),
    balanceAfterPoints: Number(row.balance_after_points ?? 0),
    reservedAfterPoints: Number(row.reserved_after_points ?? 0),
    referenceType: String(row.reference_type ?? ""),
    referenceId: String(row.reference_id ?? ""),
    idempotencyKey: String(row.idempotency_key ?? ""),
    note: String(row.note ?? ""),
    createdAt: String(row.created_at ?? ""),
  };
}

function mapPointPackageRow(row: Record<string, unknown>): ResellerPointPackageRow {
  return {
    id: String(row.id),
    code: String(row.code),
    name: String(row.name),
    description: String(row.description ?? ""),
    points: Number(row.points ?? 0),
    priceIdr: Number(row.price_idr ?? 0),
    compareAtPriceIdr:
      typeof row.compare_at_price_idr === "number" && Number.isFinite(row.compare_at_price_idr)
        ? Number(row.compare_at_price_idr)
        : row.compare_at_price_idr === null
          ? null
          : undefined,
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 10),
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function mapPointOrderRow(
  row: Record<string, unknown>,
  workspaceName?: string
): ResellerPointOrderRow {
  return {
    id: String(row.id),
    orderCode: String(row.order_code),
    workspaceId: String(row.workspace_id),
    ...(workspaceName ? { workspaceName } : {}),
    packageId: row.package_id ? String(row.package_id) : null,
    packageCode: String(row.package_code),
    packageName: String(row.package_name),
    pointsAmount: Number(row.points_amount ?? 0),
    priceIdr: Number(row.price_idr ?? 0),
    status: String(row.status) as ResellerPointOrderStatus,
    paymentMethod: String(row.payment_method ?? "manual_transfer"),
    paymentProvider: row.payment_provider ? String(row.payment_provider) : "manual",
    paymentRef: row.payment_ref ? String(row.payment_ref) : null,
    snapToken: row.snap_token ? String(row.snap_token) : null,
    snapRedirectUrl: row.snap_redirect_url ? String(row.snap_redirect_url) : null,
    paymentNote: String(row.payment_note ?? ""),
    paidAt: row.paid_at ? String(row.paid_at) : null,
    pointsGrantedAt: row.points_granted_at ? String(row.points_granted_at) : null,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function parsePointRpcRow(data: unknown): {
  ledgerId: string;
  balancePoints: number;
  reservedPoints: number;
  availablePoints: number;
  duplicate: boolean;
} | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  return {
    ledgerId: String(r.ledger_id ?? ""),
    balancePoints: Number(r.balance_points ?? 0),
    reservedPoints: Number(r.reserved_points ?? 0),
    availablePoints: Number(r.available_points ?? 0),
    duplicate: Boolean(r.duplicate),
  };
}

function isMissingColumnError(
  err: { code?: string; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  return err.code === "42703" || /column .* does not exist/i.test(err.message ?? "");
}

function mapPointRpcError(
  err: { message?: string; code?: string; details?: string; hint?: string } | null | undefined,
  fallback: string
): { status: number; error: string } {
  const msg = err?.message ?? "";
  const code = err?.code ?? "";
  if (err) {
    console.error("[reseller-points] RPC failed", {
      code,
      message: msg,
      details: err.details,
      hint: err.hint,
    });
  }
  if (msg.includes("INSUFFICIENT_RESELLER_POINTS")) {
    return {
      status: 402,
      error: "KalaPoin tidak mencukupi. Silakan top-up KalaPoin untuk menerbitkan atau mengaktifkan add-on.",
    };
  }
  if (msg.includes("INVALID_POINT_RESERVATION_STATE")) {
    return { status: 409, error: "Status reservasi KalaPoin tidak valid." };
  }
  if (msg.includes("RESELLER_NOT_APPROVED")) {
    return {
      status: 403,
      error:
        "Fitur KalaPoin hanya tersedia untuk akun reseller aktif. Aktifkan dengan memilih paket top-up KalaPoin.",
    };
  }
  if (msg.includes("WORKSPACE_SUSPENDED")) {
    return {
      status: 403,
      error: "Akun reseller sedang ditangguhkan oleh admin.",
    };
  }
  if (msg.includes("IDEMPOTENCY_KEY_CONFLICT")) {
    return {
      status: 409,
      error: "Kunci permintaan sudah digunakan untuk akun lain.",
    };
  }
  if (msg.includes("WORKSPACE_NOT_FOUND")) {
    return { status: 404, error: "Workspace reseller tidak ditemukan." };
  }
  if (code === "42702" || /ambiguous/i.test(msg)) {
    return {
      status: 500,
      error:
        "Fungsi saldo poin perlu diperbarui di database. Jalankan migrasi 040_fix_reseller_point_rpcs.sql di Supabase SQL Editor.",
    };
  }
  if (code === "42883" || /could not find the function/i.test(msg)) {
    return {
      status: 503,
      error:
        "Fungsi saldo poin belum tersedia di database. Jalankan migrasi 035 & 040 di Supabase SQL Editor.",
    };
  }
  if (code === "42501" || /permission denied/i.test(msg)) {
    return {
      status: 500,
      error:
        "Server tidak memiliki izin menjalankan fungsi saldo poin. Jalankan ulang GRANT di migrasi 040.",
    };
  }
  if (isMissingRelationError(err)) {
    return { status: 503, error: "Skema poin reseller belum siap. Jalankan migrasi 035 terlebih dahulu." };
  }
  return { status: 500, error: fallback };
}

function isMissingSourceRefColumn(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "42703" || /source_ref/i.test(err.message ?? "");
}

function isOnConflictTargetError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "42P10" || /no unique or exclusion constraint/i.test(err.message ?? "");
}

async function grantResellerStandardEntitlementIdempotent(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  input: {
    workspaceId: string;
    invitationId: string;
    expiresAtIso: string;
    grantedBy: string;
    sourceRef: string;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const packageCode = "reseller-point";

  // Deactivate ONLY stale publication grants (`package_code = 'reseller-point'`)
  // so per-invitation add-ons (`reseller-addon-*`) and legacy grants stay intact on reactivation.
  await db
    .from("entitlements")
    .update({ is_active: false })
    .eq("workspace_id", input.workspaceId)
    .eq("invitation_id", input.invitationId)
    .eq("source_type", "override")
    .eq("package_code", packageCode)
    .eq("is_active", true)
    .neq("source_ref", input.sourceRef)
    .then(() => undefined, () => undefined);

  const payload = {
    workspace_id: input.workspaceId,
    invitation_id: input.invitationId,
    source_type: "override" as const,
    source_ref: input.sourceRef,
    package_code: packageCode,
    features: RESELLER_STANDARD_ENTITLEMENTS as unknown as Record<string, unknown>,
    expires_at: input.expiresAtIso,
    is_active: true,
    granted_by: input.grantedBy,
  };

  const upsertRes = await db
    .from("entitlements")
    .upsert(payload, { onConflict: "source_ref" });

  if (!upsertRes.error) {
    return { ok: true };
  }

  if (isOnConflictTargetError(upsertRes.error) && !isMissingSourceRefColumn(upsertRes.error)) {
    const { data: existingByRef, error: refSelErr } = await db
      .from("entitlements")
      .select("id")
      .eq("source_ref", input.sourceRef)
      .limit(1)
      .maybeSingle();

    if (refSelErr) {
      return { ok: false, error: refSelErr.message || "Gagal memeriksa entitlement reseller." };
    }
    if (existingByRef?.id) {
      const { error: refUpdErr } = await db
        .from("entitlements")
        .update(payload)
        .eq("id", existingByRef.id);
      if (refUpdErr) {
        return { ok: false, error: refUpdErr.message || "Gagal memperbarui entitlement reseller." };
      }
      return { ok: true };
    }
    const { error: refInsErr } = await db.from("entitlements").insert(payload);
    if (refInsErr) {
      return { ok: false, error: refInsErr.message || "Gagal membuat entitlement reseller." };
    }
    return { ok: true };
  }

  if (!isMissingSourceRefColumn(upsertRes.error)) {
    return { ok: false, error: upsertRes.error.message || "Gagal menyimpan entitlement." };
  }

  const fallbackInsert = await db.from("entitlements").insert({
    workspace_id: input.workspaceId,
    invitation_id: input.invitationId,
    source_type: "override",
    package_code: packageCode,
    features: RESELLER_STANDARD_ENTITLEMENTS as unknown as Record<string, unknown>,
    expires_at: input.expiresAtIso,
    is_active: true,
    granted_by: input.grantedBy,
  });

  if (fallbackInsert.error) {
    return { ok: false, error: fallbackInsert.error.message || "Gagal membuat entitlement." };
  }
  return { ok: true };
}

export async function getResellerPointSnapshot(
  auth: AuthContext,
  workspaceId: string,
  limit = 40
): Promise<PointResult<ResellerPointSnapshot>> {
  const access = await requireApprovedResellerWorkspace(auth, workspaceId, {
    allowedRoles: ["owner", "editor", "viewer"],
    requireActive: false,
  });
  if (!access.ok) return access;

  const [accResInitial, ledRes, pkgRes, ordRes, legacyAccRes] = await Promise.all([
    auth.supabase
      .from("reseller_point_accounts")
      .select("balance_points, reserved_points, wallet_unit")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    auth.supabase
      .from("reseller_point_ledger")
      .select(
        "id, entry_type, points, balance_after_points, reserved_after_points, reference_type, reference_id, idempotency_key, note, created_at"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(limit),
    auth.supabase
      .from("reseller_point_packages")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("points", { ascending: true }),
    auth.supabase
      .from("reseller_point_orders")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(30),
    auth.supabase
      .from("reseller_credit_accounts")
      .select("balance_idr, reserved_idr")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
  ]);

  let balancePoints = 0;
  let reservedPoints = 0;
  let walletUnit: "PTS" | "IDR" | "KALAPOIN" = "KALAPOIN";
  let accMissing = isMissingRelationError(accResInitial.error);

  if (accResInitial.error && (accResInitial.error.code === "42703" || /wallet_unit/i.test(accResInitial.error.message ?? ""))) {
    const accFallback = await auth.supabase
      .from("reseller_point_accounts")
      .select("balance_points, reserved_points")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    accMissing = isMissingRelationError(accFallback.error);
    balancePoints = Number(accFallback.data?.balance_points ?? 0);
    reservedPoints = Number(accFallback.data?.reserved_points ?? 0);
    // Column wallet_unit does not exist yet — migration 055 has not been applied.
    walletUnit = balancePoints > 0 || reservedPoints > 0 ? "PTS" : "KALAPOIN";
  } else if (!accResInitial.error && accResInitial.data) {
    balancePoints = Number(accResInitial.data.balance_points ?? 0);
    reservedPoints = Number(accResInitial.data.reserved_points ?? 0);
    const rawUnit = String((accResInitial.data as Record<string, unknown>).wallet_unit ?? "KALAPOIN");
    walletUnit = rawUnit === "PTS" ? "PTS" : rawUnit === "IDR" ? "IDR" : "KALAPOIN";
  }

  if (
    accMissing ||
    isMissingRelationError(ledRes.error) ||
    isMissingRelationError(pkgRes.error) ||
    isMissingRelationError(ordRes.error)
  ) {
    return {
      ok: true,
      data: {
        schemaReady: false,
        workspaceId,
        workspaceStatus: access.data.status,
        walletUnit: "KALAPOIN",
        balancePoints: 0,
        reservedPoints: 0,
        availablePoints: 0,
        legacyCreditBalanceIdr: Number(legacyAccRes.data?.balance_idr ?? 0),
        packages: [],
        orders: [],
        ledger: [],
      },
    };
  }

  return {
    ok: true,
    data: {
      schemaReady: true,
      workspaceId,
      workspaceStatus: access.data.status,
      walletUnit,
      balancePoints,
      reservedPoints,
      availablePoints: Math.max(0, balancePoints - reservedPoints),
      legacyCreditBalanceIdr: Number(legacyAccRes.data?.balance_idr ?? 0),
      packages: (pkgRes.data ?? []).map((r) => mapPointPackageRow(r as Record<string, unknown>)),
      orders: (ordRes.data ?? []).map((r) => mapPointOrderRow(r as Record<string, unknown>)),
      ledger: (ledRes.data ?? []).map((r) => mapPointLedgerRow(r as Record<string, unknown>)),
    },
  };
}

export interface ResellerActivationSnapshot {
  schemaReady: boolean;
  workspaceId: string;
  hasActiveReseller: boolean;
  hasSuspendedReseller: boolean;
  resellerWorkspaceId: string | null;
  packages: ResellerPointPackageRow[];
  orders: ResellerPointOrderRow[];
}

/**
 * Loads active point packages and the user's own pending/recent activation orders
 * for the self-service `/business/onboarding` activation page.
 * Does NOT grant reseller access or points.
 */
export async function getResellerActivationSnapshot(
  auth: AuthContext,
  personalWorkspaceId: string
): Promise<PointResult<ResellerActivationSnapshot>> {
  const access = await requireResellerOrderWorkspaceAccess(auth, personalWorkspaceId, {
    allowedRoles: ["owner", "editor", "viewer"],
    requireActive: false,
  });
  if (!access.ok) return access;

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const [memRes, pkgRes, ordRes] = await Promise.all([
    db
      .from("workspace_members")
      .select("workspace_id, role")
      .eq("user_id", auth.user.id),
    db
      .from("reseller_point_packages")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("points", { ascending: true }),
    db
      .from("reseller_point_orders")
      .select("*")
      .eq("workspace_id", personalWorkspaceId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (isMissingRelationError(pkgRes.error) || isMissingRelationError(ordRes.error)) {
    return {
      ok: true,
      data: {
        schemaReady: false,
        workspaceId: personalWorkspaceId,
        hasActiveReseller: false,
        hasSuspendedReseller: false,
        resellerWorkspaceId: null,
        packages: [],
        orders: [],
      },
    };
  }

  const memberWsIds = (memRes.data ?? []).map((m) => String(m.workspace_id)).filter(Boolean);
  let activeResellerWsId: string | null = null;
  let hasSuspendedReseller = false;

  if (memberWsIds.length > 0) {
    const { data: wsRows } = await db
      .from("workspaces")
      .select("id, tenant_type, status")
      .in("id", memberWsIds);
    for (const row of wsRows ?? []) {
      const tenant = String(row.tenant_type ?? "personal");
      if (isApprovedResellerTenantType(tenant)) {
        if (row.status === "suspended") {
          hasSuspendedReseller = true;
          if (!activeResellerWsId) activeResellerWsId = String(row.id);
        } else {
          activeResellerWsId = String(row.id);
          hasSuspendedReseller = false;
          break;
        }
      }
    }
  }

  return {
    ok: true,
    data: {
      schemaReady: true,
      workspaceId: personalWorkspaceId,
      hasActiveReseller: Boolean(activeResellerWsId && !hasSuspendedReseller),
      hasSuspendedReseller,
      resellerWorkspaceId: activeResellerWsId,
      packages: (pkgRes.data ?? []).map((r) => mapPointPackageRow(r as Record<string, unknown>)),
      orders: (ordRes.data ?? []).map((r) => mapPointOrderRow(r as Record<string, unknown>)),
    },
  };
}

interface ResolvedResellerTarget {
  targetWorkspaceId: string;
  originalWorkspaceId: string;
  activatedReseller: boolean;
  createdResellerWorkspace: boolean;
  alreadyGranted: boolean;
}

function buildDeterministicResellerSlug(ownerUserId: string): string {
  const clean = ownerUserId.replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase() || "partner";
  return `rs-${clean}`;
}

function buildResellerWorkspaceName(sourceName: string): string {
  const trimmed = sourceName.trim();
  if (!trimmed) return "Studio Reseller";
  if (/\breseller\b/i.test(trimmed)) return trimmed.slice(0, 120);
  const suffix = " (Reseller)";
  return `${trimmed.slice(0, 120 - suffix.length)}${suffix}`;
}

/**
 * Resolves the active reseller workspace that should receive points for a verified
 * paid point order.
 * - If the order's workspace is already reseller/whitelabel: validates it is NOT suspended.
 * - If the order's workspace is personal: atomically finds or creates a dedicated
 *   reseller workspace for the owner (keeping the Personal workspace untouched).
 *   Refuses to activate if the personal workspace or an existing reseller workspace is suspended.
 */
async function resolveOrCreateResellerWorkspaceForOrder(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  order: Record<string, unknown>,
  grantIdemKey: string
): Promise<PointResult<ResolvedResellerTarget>> {
  const originalWorkspaceId = String(order.workspace_id);

  // 1) If points were already granted for this order, reuse that exact ledger workspace.
  const { data: existingLed } = await db
    .from("reseller_point_ledger")
    .select("workspace_id")
    .eq("idempotency_key", grantIdemKey)
    .maybeSingle();

  if (existingLed?.workspace_id) {
    const ledWsId = String(existingLed.workspace_id);
    return {
      ok: true,
      data: {
        targetWorkspaceId: ledWsId,
        originalWorkspaceId,
        activatedReseller: ledWsId !== originalWorkspaceId,
        createdResellerWorkspace: false,
        alreadyGranted: true,
      },
    };
  }

  // 2) Inspect the order's source workspace.
  const { data: sourceWs, error: sourceWsErr } = await db
    .from("workspaces")
    .select("id, owner_id, name, slug, tenant_type, status")
    .eq("id", originalWorkspaceId)
    .maybeSingle();

  if (sourceWsErr || !sourceWs) {
    return { ok: false, status: 404, error: "Workspace pesanan tidak ditemukan." };
  }

  const sourceTenant = String(sourceWs.tenant_type ?? "personal");
  if (isApprovedResellerTenantType(sourceTenant)) {
    if (sourceWs.status === "suspended") {
      return {
        ok: false,
        status: 403,
        error: "Akun reseller sedang ditangguhkan oleh admin.",
      };
    }
    return {
      ok: true,
      data: {
        targetWorkspaceId: originalWorkspaceId,
        originalWorkspaceId,
        activatedReseller: false,
        createdResellerWorkspace: false,
        alreadyGranted: false,
      },
    };
  }

  // 3) Personal workspace -> self-service reseller activation after verified payment.
  if (sourceWs.status === "suspended") {
    return {
      ok: false,
      status: 403,
      error: "Akun sedang ditangguhkan dan tidak dapat mengaktifkan akses reseller.",
    };
  }

  let ownerUserId = String(order.created_by ?? sourceWs.owner_id ?? "").trim();
  if (!ownerUserId) {
    const { data: ownerMember } = await db
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", originalWorkspaceId)
      .eq("role", "owner")
      .limit(1)
      .maybeSingle();
    ownerUserId = String(ownerMember?.user_id ?? "").trim();
  }
  if (!ownerUserId) {
    return {
      ok: false,
      status: 500,
      error: "Pemilik workspace tidak ditemukan untuk aktivasi reseller.",
    };
  }

  // 4) Reuse existing reseller/whitelabel workspace for this owner if one already exists.
  const { data: ownedResellers } = await db
    .from("workspaces")
    .select("id, owner_id, tenant_type, status")
    .eq("owner_id", ownerUserId)
    .in("tenant_type", ["reseller", "whitelabel"])
    .order("created_at", { ascending: true });

  const existingOwned = (ownedResellers ?? [])[0];
  if (existingOwned?.id) {
    if (existingOwned.status === "suspended") {
      return {
        ok: false,
        status: 403,
        error: "Akun reseller Anda sedang ditangguhkan oleh admin.",
      };
    }
    const existingId = String(existingOwned.id);
    await db
      .from("workspace_members")
      .upsert(
        { workspace_id: existingId, user_id: ownerUserId, role: "owner" },
        { onConflict: "workspace_id,user_id", ignoreDuplicates: true }
      )
      .then(() => undefined, () => undefined);
    return {
      ok: true,
      data: {
        targetWorkspaceId: existingId,
        originalWorkspaceId,
        activatedReseller: true,
        createdResellerWorkspace: false,
        alreadyGranted: false,
      },
    };
  }

  // Also check if owner holds an existing reseller workspace via workspace_members.
  const { data: memberRows } = await db
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", ownerUserId)
    .eq("role", "owner");
  const candidateIds = (memberRows ?? [])
    .map((m) => String(m.workspace_id))
    .filter((id) => id && id !== originalWorkspaceId);

  if (candidateIds.length > 0) {
    const { data: memberWsRows } = await db
      .from("workspaces")
      .select("id, tenant_type, status")
      .in("id", candidateIds)
      .in("tenant_type", ["reseller", "whitelabel"]);
    const foundMemberReseller = (memberWsRows ?? [])[0];
    if (foundMemberReseller?.id) {
      if (foundMemberReseller.status === "suspended") {
        return {
          ok: false,
          status: 403,
          error: "Akun reseller Anda sedang ditangguhkan oleh admin.",
        };
      }
      return {
        ok: true,
        data: {
          targetWorkspaceId: String(foundMemberReseller.id),
          originalWorkspaceId,
          activatedReseller: true,
          createdResellerWorkspace: false,
          alreadyGranted: false,
        },
      };
    }
  }

  // 5) Create a brand-new dedicated reseller workspace with a deterministic unique slug
  //    so concurrent verified webhooks cannot create duplicate reseller workspaces.
  const deterministicSlug = buildDeterministicResellerSlug(ownerUserId);
  const resellerName = buildResellerWorkspaceName(String(sourceWs.name ?? "Studio Reseller"));

  const { data: createdWs, error: createWsErr } = await db
    .from("workspaces")
    .insert({
      owner_id: ownerUserId,
      name: resellerName,
      slug: deterministicSlug,
      tenant_type: "reseller",
      status: "active",
    })
    .select("id, owner_id, tenant_type, status")
    .single();

  let targetWorkspaceId = "";
  let createdResellerWorkspace = false;

  if (createWsErr || !createdWs) {
    if (createWsErr?.code === "23505") {
      // Concurrent webhook race won creating the deterministic slug — re-read and verify ownership.
      const { data: racedWs } = await db
        .from("workspaces")
        .select("id, owner_id, tenant_type, status")
        .eq("slug", deterministicSlug)
        .maybeSingle();
      if (
        racedWs?.id &&
        String(racedWs.owner_id) === ownerUserId &&
        isApprovedResellerTenantType(String(racedWs.tenant_type ?? ""))
      ) {
        if (racedWs.status === "suspended") {
          return {
            ok: false,
            status: 403,
            error: "Akun reseller Anda sedang ditangguhkan oleh admin.",
          };
        }
        targetWorkspaceId = String(racedWs.id);
      }
    }
    if (!targetWorkspaceId) {
      return {
        ok: false,
        status: 500,
        error: "Gagal membuat workspace reseller setelah pembayaran terverifikasi.",
      };
    }
  } else {
    targetWorkspaceId = String(createdWs.id);
    createdResellerWorkspace = true;
  }

  const { error: memberErr } = await db.from("workspace_members").upsert(
    {
      workspace_id: targetWorkspaceId,
      user_id: ownerUserId,
      role: "owner",
    },
    { onConflict: "workspace_id,user_id", ignoreDuplicates: true }
  );

  if (memberErr) {
    if (createdResellerWorkspace) {
      await rollbackEmptyCreatedResellerWorkspace(db, targetWorkspaceId);
    }
    return {
      ok: false,
      status: 500,
      error: "Gagal menetapkan akses pemilik pada workspace reseller.",
    };
  }

  return {
    ok: true,
    data: {
      targetWorkspaceId,
      originalWorkspaceId,
      activatedReseller: true,
      createdResellerWorkspace,
      alreadyGranted: false,
    },
  };
}

/**
 * Cleans up a newly created empty reseller workspace if point granting fails immediately
 * after creation, so users are never left with an active reseller account missing paid points.
 */
async function rollbackEmptyCreatedResellerWorkspace(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  workspaceId: string
): Promise<void> {
  try {
    await db.from("workspaces").delete().eq("id", workspaceId);
  } catch {
    // Best-effort cleanup; webhook retry remains idempotent via deterministic slug & ledger key.
  }
}

export async function createResellerPointOrder(
  auth: AuthContext,
  input: {
    workspaceId: string;
    packageId: string;
    clientRequestId: string;
    paymentNote?: string;
  }
): Promise<PointResult<{ order: ResellerPointOrderRow; duplicate: boolean }>> {
  const access = await requireResellerOrderWorkspaceAccess(auth, input.workspaceId, {
    allowedRoles: ["owner", "editor"],
    requireActive: true,
  });
  if (!access.ok) return access;

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const idempotencyKey = buildResellerPointIdempotencyKey(
    "order",
    input.workspaceId,
    input.clientRequestId
  );

  const { data: existingOrder, error: exErr } = await db
    .from("reseller_point_orders")
    .select("*")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (exErr && isMissingRelationError(exErr)) {
    return { ok: false, status: 503, error: "Skema poin reseller belum siap. Jalankan migrasi 035." };
  }
  if (existingOrder) {
    if (String(existingOrder.workspace_id) !== input.workspaceId) {
      return { ok: false, status: 409, error: "Kunci permintaan sudah digunakan untuk akun lain." };
    }
    return {
      ok: true,
      data: {
        order: mapPointOrderRow(existingOrder as Record<string, unknown>),
        duplicate: true,
      },
    };
  }

  const { data: pkg, error: pkgErr } = await db
    .from("reseller_point_packages")
    .select("*")
    .eq("id", input.packageId)
    .eq("is_active", true)
    .maybeSingle();

  if (pkgErr || !pkg) {
    return {
      ok: false,
      status: 404,
      error: "Paket poin tidak ditemukan atau belum diaktifkan oleh admin.",
    };
  }

  const now = new Date();
  const datePart = now.toISOString().slice(2, 10).replace(/-/g, "");
  const randPart = randomBytes(3).toString("hex").toUpperCase();
  const orderCode = `PTS-${datePart}-${randPart}`;

  const { data: created, error: insErr } = await db
    .from("reseller_point_orders")
    .insert({
      order_code: orderCode,
      workspace_id: input.workspaceId,
      package_id: String(pkg.id),
      package_code: String(pkg.code),
      package_name: String(pkg.name),
      points_amount: Number(pkg.points),
      price_idr: Number(pkg.price_idr),
      status: "pending",
      payment_method: "manual_transfer",
      payment_note: (input.paymentNote ?? "").trim().slice(0, 500),
      idempotency_key: idempotencyKey,
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (insErr || !created) {
    if (insErr?.code === "23505") {
      const { data: retry } = await db
        .from("reseller_point_orders")
        .select("*")
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();
      if (retry) {
        return {
          ok: true,
          data: {
            order: mapPointOrderRow(retry as Record<string, unknown>),
            duplicate: true,
          },
        };
      }
    }
    return { ok: false, status: 500, error: "Gagal membuat pesanan pembelian poin." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: auth.user.id,
      workspace_id: input.workspaceId,
      action: "reseller_point_order.created",
      target_type: "reseller_point_order",
      target_id: String(created.id),
      diff: {
        orderCode,
        packageCode: String(pkg.code),
        pointsAmount: Number(pkg.points),
        priceIdr: Number(pkg.price_idr),
      },
    })
    .then(() => undefined, () => undefined);

  return {
    ok: true,
    data: {
      order: mapPointOrderRow(created as Record<string, unknown>),
      duplicate: false,
    },
  };
}

export async function listResellerPointAdminData(): Promise<{
  schemaReady: boolean;
  packages: ResellerPointPackageRow[];
  orders: ResellerPointOrderRow[];
  recentLedger: Array<ResellerPointLedgerEntry & { workspaceId: string; workspaceName?: string }>;
}> {
  const db = serviceClient();
  if (!db) {
    return { schemaReady: false, packages: [], orders: [], recentLedger: [] };
  }

  const [pkgRes, ordRes, ledRes, wsRes] = await Promise.all([
    db
      .from("reseller_point_packages")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("points", { ascending: true }),
    db
      .from("reseller_point_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("reseller_point_ledger")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(80),
    db.from("workspaces").select("id, name"),
  ]);

  if (
    isMissingRelationError(pkgRes.error) ||
    isMissingRelationError(ordRes.error) ||
    isMissingRelationError(ledRes.error)
  ) {
    return { schemaReady: false, packages: [], orders: [], recentLedger: [] };
  }

  const wsNames = new Map<string, string>();
  for (const row of wsRes.data ?? []) {
    wsNames.set(String(row.id), String(row.name ?? ""));
  }

  return {
    schemaReady: true,
    packages: (pkgRes.data ?? []).map((r) => mapPointPackageRow(r as Record<string, unknown>)),
    orders: (ordRes.data ?? []).map((r) =>
      mapPointOrderRow(r as Record<string, unknown>, wsNames.get(String(r.workspace_id)))
    ),
    recentLedger: (ledRes.data ?? []).map((r) => ({
      ...mapPointLedgerRow(r as Record<string, unknown>),
      workspaceId: String(r.workspace_id),
      workspaceName: wsNames.get(String(r.workspace_id)),
    })),
  };
}

export async function adminUpsertResellerPointPackage(
  actorUserId: string,
  input: {
    id?: string;
    code: string;
    name: string;
    description?: string;
    points: number;
    priceIdr: number;
    compareAtPriceIdr?: number | null;
    isActive: boolean;
    sortOrder?: number;
  }
): Promise<PointResult<ResellerPointPackageRow>> {
  const errMsg = validatePointPackageInput(input);
  if (errMsg) return { ok: false, status: 400, error: errMsg };

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const now = new Date().toISOString();
  const payload: Record<string, unknown> = {
    code: input.code.trim().toLowerCase(),
    name: input.name.trim(),
    description: (input.description ?? "").trim().slice(0, 300),
    points: input.points,
    price_idr: input.priceIdr,
    is_active: input.isActive,
    sort_order: Math.max(0, Math.min(9999, Math.round(input.sortOrder ?? 10))),
    updated_at: now,
  };
  if (input.compareAtPriceIdr === null) {
    payload.compare_at_price_idr = null;
  } else if (typeof input.compareAtPriceIdr === "number" && Number.isFinite(input.compareAtPriceIdr)) {
    payload.compare_at_price_idr = Math.round(input.compareAtPriceIdr);
  }

  let { data, error } = input.id
    ? await db
        .from("reseller_point_packages")
        .update(payload)
        .eq("id", input.id)
        .select("*")
        .single()
    : await db
        .from("reseller_point_packages")
        .upsert(payload, { onConflict: "code" })
        .select("*")
        .single();

  if (
    error &&
    "compare_at_price_idr" in payload &&
    (error.code === "42703" || /compare_at_price_idr/i.test(error.message ?? ""))
  ) {
    const { compare_at_price_idr: _ignored, ...fallbackPayload } = payload;
    void _ignored;
    ({ data, error } = input.id
      ? await db
          .from("reseller_point_packages")
          .update(fallbackPayload)
          .eq("id", input.id)
          .select("*")
          .single()
      : await db
          .from("reseller_point_packages")
          .upsert(fallbackPayload, { onConflict: "code" })
          .select("*")
          .single());
  }

  if (error || !data) {
    if (isMissingRelationError(error)) {
      return { ok: false, status: 503, error: "Skema poin reseller belum siap. Jalankan migrasi 035." };
    }
    if (error?.code === "23505") {
      return { ok: false, status: 409, error: "Kode paket poin sudah digunakan." };
    }
    return { ok: false, status: 500, error: "Gagal menyimpan paket poin." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: actorUserId,
      action: input.id ? "reseller_point_package.updated" : "reseller_point_package.upserted",
      target_type: "reseller_point_package",
      target_id: String(data.id),
      diff: payload,
    })
    .then(() => undefined, () => undefined);

  return { ok: true, data: mapPointPackageRow(data as Record<string, unknown>) };
}

export async function adminProcessResellerPointOrder(
  actorUserId: string,
  input: {
    orderId: string;
    action: "approve_paid" | "cancel";
    note?: string;
  }
): Promise<
  PointResult<{
    order: ResellerPointOrderRow;
    duplicate: boolean;
    balancePoints?: number;
    availablePoints?: number;
  }>
> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: order, error: ordErr } = await db
    .from("reseller_point_orders")
    .select("*")
    .eq("id", input.orderId)
    .maybeSingle();

  if (ordErr && isMissingRelationError(ordErr)) {
    return { ok: false, status: 503, error: "Skema poin reseller belum siap. Jalankan migrasi 035." };
  }
  if (ordErr || !order) {
    return { ok: false, status: 404, error: "Pesanan pembelian poin tidak ditemukan." };
  }

  const now = new Date().toISOString();

  if (input.action === "cancel") {
    if (order.status === "paid" || order.points_granted_at) {
      return {
        ok: false,
        status: 409,
        error: "Pesanan yang sudah dibayar dan poinnya ditambahkan tidak dapat dibatalkan.",
      };
    }
    if (order.status === "cancelled") {
      return {
        ok: true,
        data: {
          order: mapPointOrderRow(order as Record<string, unknown>),
          duplicate: true,
        },
      };
    }

    const { data: cancelled, error: cancelErr } = await db
      .from("reseller_point_orders")
      .update({
        status: "cancelled",
        payment_note: input.note?.trim() ? input.note.trim().slice(0, 500) : order.payment_note,
        verified_by: actorUserId,
        updated_at: now,
      })
      .eq("id", order.id)
      .eq("status", order.status)
      .select("*")
      .maybeSingle();

    if (cancelErr) {
      return { ok: false, status: 500, error: "Gagal membatalkan pesanan poin." };
    }
    if (!cancelled) {
      return {
        ok: false,
        status: 409,
        error: "Status pesanan baru saja berubah. Muat ulang halaman sebelum membatalkan.",
      };
    }
    return {
      ok: true,
      data: {
        order: mapPointOrderRow(cancelled as Record<string, unknown>),
        duplicate: false,
      },
    };
  }

  if (order.status === "cancelled" || order.status === "expired" || order.status === "refunded") {
    return {
      ok: false,
      status: 409,
      error: `Pesanan berstatus ${String(order.status)} tidak dapat diverifikasi lunas.`,
    };
  }

  const pointsAmount = Number(order.points_amount);
  const grantIdemKey = buildResellerPointIdempotencyKey("purchase", String(order.id));

  // Resolve/create active reseller workspace BEFORE calling `reseller_point_grant`
  // so pending activation orders from Personal accounts activate atomically on verification.
  const targetRes = await resolveOrCreateResellerWorkspaceForOrder(db, order, grantIdemKey);
  if (!targetRes.ok) {
    return targetRes;
  }
  const {
    targetWorkspaceId: workspaceId,
    originalWorkspaceId,
    activatedReseller,
    createdResellerWorkspace,
  } = targetRes.data;

  // Idempotently grant points FIRST via atomic `reseller_point_grant` RPC
  const { data: rpcData, error: rpcErr } = await db.rpc("reseller_point_grant", {
    p_workspace_id: workspaceId,
    p_points: pointsAmount,
    p_entry_type: "purchase",
    p_reference_type: "reseller_point_order",
    p_reference_id: String(order.id),
    p_idempotency_key: grantIdemKey,
    p_note:
      (
        input.note?.trim() ||
        `Pembelian paket ${String(order.package_name)} (${String(order.order_code)})`
      ).slice(0, 500),
    p_actor_user_id: actorUserId,
    p_metadata: {
      orderCode: String(order.order_code),
      packageCode: String(order.package_code),
      priceIdr: Number(order.price_idr),
      ...(activatedReseller ? { originalWorkspaceId, activatedReseller: true } : {}),
    },
  });

  let parsed: ReturnType<typeof parsePointRpcRow> = null;
  if (rpcErr) {
    if (rpcErr.code === "23505" || /idempotency_key/i.test(rpcErr.message ?? "")) {
      const { data: existingLed } = await db
        .from("reseller_point_ledger")
        .select("id, workspace_id, balance_after_points, reserved_after_points")
        .eq("idempotency_key", grantIdemKey)
        .maybeSingle();
      if (existingLed && String(existingLed.workspace_id) === workspaceId) {
        const { data: accNow } = await db
          .from("reseller_point_accounts")
          .select("balance_points, reserved_points")
          .eq("workspace_id", workspaceId)
          .maybeSingle();
        const bal = Number(accNow?.balance_points ?? existingLed.balance_after_points ?? 0);
        const resv = Number(accNow?.reserved_points ?? existingLed.reserved_after_points ?? 0);
        parsed = {
          ledgerId: String(existingLed.id),
          balancePoints: bal,
          reservedPoints: resv,
          availablePoints: Math.max(0, bal - resv),
          duplicate: true,
        };
      }
    }
    if (!parsed) {
      if (createdResellerWorkspace) {
        await rollbackEmptyCreatedResellerWorkspace(db, workspaceId);
      }
      const mapped = mapPointRpcError(rpcErr, "Gagal menambahkan poin dari pesanan.");
      return { ok: false, status: mapped.status, error: mapped.error };
    }
  } else {
    parsed = parsePointRpcRow(rpcData);
  }

  if (!parsed) {
    if (createdResellerWorkspace) {
      await rollbackEmptyCreatedResellerWorkspace(db, workspaceId);
    }
    return { ok: false, status: 500, error: "Respons pemberian poin tidak valid." };
  }

  const wasAlreadyPaid = order.status === "paid" && Boolean(order.points_granted_at);
  const { data: updatedOrder, error: updErr } = await db
    .from("reseller_point_orders")
    .update({
      ...(workspaceId !== originalWorkspaceId ? { workspace_id: workspaceId } : {}),
      status: "paid",
      points_granted_at: order.points_granted_at ?? now,
      verified_by: order.verified_by ?? actorUserId,
      payment_note: input.note?.trim()
        ? input.note.trim().slice(0, 500)
        : order.payment_note,
      updated_at: now,
    })
    .eq("id", order.id)
    .eq("status", order.status)
    .select("*")
    .maybeSingle();

  if (updErr) {
    return {
      ok: false,
      status: 500,
      error: "Poin berhasil ditambahkan, namun status pesanan gagal diperbarui.",
    };
  }

  let finalOrderRow = updatedOrder as Record<string, unknown> | null;
  if (!finalOrderRow) {
    const { data: racedOrder } = await db
      .from("reseller_point_orders")
      .select("*")
      .eq("id", order.id)
      .maybeSingle();
    if (racedOrder && String(racedOrder.status) === "paid") {
      finalOrderRow = racedOrder as Record<string, unknown>;
    } else {
      return {
        ok: false,
        status: 409,
        error: "Status pesanan berubah oleh proses lain saat verifikasi berlangsung.",
      };
    }
  }

  if (!parsed.duplicate && !wasAlreadyPaid) {
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: actorUserId,
        workspace_id: workspaceId,
        action: activatedReseller
          ? "reseller.activated_by_payment"
          : "reseller_point_order.paid_verified",
        target_type: "reseller_point_order",
        target_id: String(order.id),
        diff: {
          orderCode: String(order.order_code),
          pointsAmount,
          balancePoints: parsed.balancePoints,
          ...(activatedReseller
            ? { originalWorkspaceId, resellerWorkspaceId: workspaceId, createdResellerWorkspace }
            : {}),
        },
      })
      .then(() => undefined, () => undefined);
  }

  return {
    ok: true,
    data: {
      order: mapPointOrderRow(finalOrderRow),
      duplicate: parsed.duplicate || wasAlreadyPaid,
      balancePoints: parsed.balancePoints,
      availablePoints: parsed.availablePoints,
    },
  };
}

export async function adminAdjustOrGrantResellerPoints(input: {
  workspaceId: string;
  action: "grant" | "deduct" | "legacy_migration";
  points: number;
  referenceId: string;
  note: string;
  actorUserId: string;
}): Promise<
  PointResult<{
    ledgerId: string;
    balancePoints: number;
    reservedPoints: number;
    availablePoints: number;
    duplicate: boolean;
  }>
> {
  const ptErr = validateResellerPointCount(input.points);
  if (ptErr) return { ok: false, status: 400, error: ptErr };

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: ws } = await db
    .from("workspaces")
    .select("id, tenant_type, status")
    .eq("id", input.workspaceId)
    .maybeSingle();

  if (!ws || !isApprovedResellerTenantType(String(ws.tenant_type ?? "personal"))) {
    return { ok: false, status: 404, error: "Akun reseller yang disetujui tidak ditemukan." };
  }
  if (input.action !== "deduct" && ws.status !== "active") {
    return { ok: false, status: 403, error: "Akun reseller sedang ditangguhkan." };
  }

  if (input.action === "deduct") {
    const idempotencyKey = buildResellerPointIdempotencyKey("adjustment_debit", input.referenceId);
    const { data, error } = await db.rpc("reseller_point_deduct_adjustment", {
      p_workspace_id: input.workspaceId,
      p_points: input.points,
      p_reference_type: "admin_point_adjustment",
      p_reference_id: input.referenceId.trim(),
      p_idempotency_key: idempotencyKey,
      p_note: input.note.trim(),
      p_actor_user_id: input.actorUserId,
      p_metadata: { action: "deduct" },
    });
    if (error) {
      const mapped = mapPointRpcError(error, "Gagal mengurangi poin reseller.");
      return { ok: false, status: mapped.status, error: mapped.error };
    }
    const parsed = parsePointRpcRow(data);
    if (!parsed) return { ok: false, status: 500, error: "Respons penyesuaian poin tidak valid." };

    if (!parsed.duplicate) {
      await db
        .from("audit_logs")
        .insert({
          actor_user_id: input.actorUserId,
          workspace_id: input.workspaceId,
          action: "reseller_point.admin_deducted",
          target_type: "reseller_point_account",
          target_id: input.workspaceId,
          diff: {
            points: input.points,
            referenceId: input.referenceId,
            balancePoints: parsed.balancePoints,
            note: input.note.trim().slice(0, 200),
          },
        })
        .then(() => undefined, () => undefined);
    }

    return { ok: true, data: parsed };
  }

  const entryType =
    input.action === "legacy_migration" ? "legacy_migration" : "admin_grant";
  const idempotencyKey = buildResellerPointIdempotencyKey(
    input.action === "legacy_migration" ? "legacy_migration" : "admin_grant",
    input.referenceId
  );

  const { data, error } = await db.rpc("reseller_point_grant", {
    p_workspace_id: input.workspaceId,
    p_points: input.points,
    p_entry_type: entryType,
    p_reference_type:
      input.action === "legacy_migration" ? "legacy_credit_migration" : "admin_point_grant",
    p_reference_id: input.referenceId.trim(),
    p_idempotency_key: idempotencyKey,
    p_note: input.note.trim(),
    p_actor_user_id: input.actorUserId,
    p_metadata: { action: input.action },
  });

  if (error) {
    const mapped = mapPointRpcError(error, "Gagal menambahkan poin reseller.");
    return { ok: false, status: mapped.status, error: mapped.error };
  }
  const parsed = parsePointRpcRow(data);
  if (!parsed) return { ok: false, status: 500, error: "Respons penambahan poin tidak valid." };

  if (!parsed.duplicate) {
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: input.actorUserId,
        workspace_id: input.workspaceId,
        action:
          input.action === "legacy_migration"
            ? "reseller_point.legacy_migrated"
            : "reseller_point.admin_granted",
        target_type: "reseller_point_account",
        target_id: input.workspaceId,
        diff: { points: input.points, referenceId: input.referenceId, balancePoints: parsed.balancePoints },
      })
      .then(() => undefined, () => undefined);
  }

  return { ok: true, data: parsed };
}

/**
 * Publishes a reseller draft OR reactivates an expired published reseller invitation
 * using exactly 1 prepaid point and grants a 6-month active publication window.
 *
 * - Strictly preserves the SAME invitation row (`id`, `slug`, domains, guest_links,
 *   rsvp_guests, wishes, photobooth_photos, rundown_items). NEVER creates a new invitation.
 * - Rejects edits/re-publishes on an already-active (non-expired) published invitation
 *   so active invitations cannot accidentally double-spend points.
 * - Atomically reserves 1 point via `FOR UPDATE`, publishes/updates snapshot,
 *   consumes 1 point, records `invitation_publication_periods` & `entitlements`,
 *   and releases reservation automatically if any step fails.
 */
export async function publishOrReactivateResellerInvitation(
  auth: AuthContext,
  input: {
    workspaceId: string;
    invitationId: string;
    clientRequestId: string;
  }
): Promise<
  PointResult<{
    mode: "publish" | "reactivate";
    invitationId: string;
    slug: string;
    publishedRevisionId: string;
    publishedAt: string;
    expiresAt: string;
    graceEndsAt: string;
    pointsConsumed: number;
    balancePoints: number;
    availablePoints: number;
    duplicate: boolean;
  }>
> {
  const access = await requireApprovedResellerWorkspace(auth, input.workspaceId, {
    allowedRoles: ["owner", "editor"],
    requireActive: true,
  });
  if (!access.ok) return access;

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: inv, error: invErr } = await db
    .from("invitations")
    .select(
      "id, workspace_id, slug, status, is_legacy_root, draft_revision_id, published_revision_id, published_at, first_published_at, expires_at, grace_ends_at, renewal_count"
    )
    .eq("id", input.invitationId)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();

  if (invErr || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan di workspace Anda." };
  }
  if (inv.is_legacy_root) {
    return { ok: false, status: 400, error: "Undangan utama produksi tidak menggunakan poin reseller." };
  }
  if (inv.status === "archived" || inv.status === "suspended") {
    return {
      ok: false,
      status: 409,
      error: "Undangan yang diarsipkan atau ditangguhkan tidak dapat diterbitkan.",
    };
  }
  if (!inv.draft_revision_id) {
    return { ok: false, status: 400, error: "Draft undangan belum tersedia untuk diterbitkan." };
  }

  const reserveKey = buildResellerPointIdempotencyKey(
    "reserve",
    input.invitationId,
    input.clientRequestId
  );
  const consumeKey = buildResellerPointIdempotencyKey(
    "consume",
    input.invitationId,
    input.clientRequestId
  );
  const releaseKey = buildResellerPointIdempotencyKey(
    "release",
    input.invitationId,
    input.clientRequestId
  );

  // 1) Fast-path idempotency check: if `consume` already succeeded for this clientRequestId,
  //    return the already-published/reactivated receipt without charging again.
  const { data: existingConsume, error: ledCheckErr } = await db
    .from("reseller_point_ledger")
    .select("id, points, metadata, balance_after_points, reserved_after_points")
    .eq("idempotency_key", consumeKey)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();

  if (ledCheckErr && isMissingRelationError(ledCheckErr)) {
    return { ok: false, status: 503, error: "Skema poin reseller belum siap. Jalankan migrasi 035." };
  }

  if (existingConsume) {
    const meta =
      existingConsume.metadata && typeof existingConsume.metadata === "object"
        ? (existingConsume.metadata as Record<string, unknown>)
        : {};
    const savedExpires =
      typeof meta.expiresAt === "string"
        ? meta.expiresAt
        : inv.expires_at
          ? String(inv.expires_at)
          : new Date().toISOString();
    await grantResellerStandardEntitlementIdempotent(db, {
      workspaceId: input.workspaceId,
      invitationId: input.invitationId,
      expiresAtIso: savedExpires,
      grantedBy: auth.user.id,
      sourceRef: consumeKey,
    });

    const { data: accNow } = await db
      .from("reseller_point_accounts")
      .select("balance_points, reserved_points")
      .eq("workspace_id", input.workspaceId)
      .maybeSingle();
    const bal = Number(accNow?.balance_points ?? existingConsume.balance_after_points ?? 0);
    const resv = Number(accNow?.reserved_points ?? existingConsume.reserved_after_points ?? 0);
    const savedMode = meta.mode === "reactivate" ? "reactivate" : "publish";
    const savedCost =
      typeof existingConsume.points === "number" && existingConsume.points > 0
        ? existingConsume.points
        : savedMode === "reactivate"
          ? RESELLER_REACTIVATION_POINT_COST
          : RESELLER_PUBLISH_POINT_COST;

    return {
      ok: true,
      data: {
        mode: savedMode,
        invitationId: String(inv.id),
        slug: String(inv.slug),
        publishedRevisionId: String(inv.published_revision_id ?? inv.draft_revision_id),
        publishedAt: String(inv.published_at ?? new Date().toISOString()),
        expiresAt: savedExpires,
        graceEndsAt: savedExpires,
        pointsConsumed: savedCost,
        balancePoints: bal,
        availablePoints: Math.max(0, bal - resv),
        duplicate: true,
      },
    };
  }

  // 2) Determine mode from lifecycle (only `draft` -> publish OR `expired` -> reactivate)
  const lifecycle = deriveResellerInvitationLifecycle({
    status: String(inv.status),
    isLegacyRoot: Boolean(inv.is_legacy_root),
    expiresAt: inv.expires_at ? String(inv.expires_at) : null,
  });

  if (lifecycle.activationMode === "edit_free") {
    return {
      ok: false,
      status: 409,
      error: lifecycle.expiresAtIso
        ? `Undangan ini masih aktif hingga ${new Date(lifecycle.expiresAtIso).toLocaleDateString("id-ID")}. Perubahan konten & template gratis tanpa memotong poin.`
        : "Undangan ini sudah aktif. Perubahan konten & template gratis tanpa memotong poin.",
    };
  }

  if (lifecycle.activationMode !== "publish" && lifecycle.activationMode !== "reactivate") {
    return { ok: false, status: 409, error: "Undangan tidak dalam status yang dapat diaktifkan." };
  }

  const mode: "publish" | "reactivate" = lifecycle.activationMode;
  const pointCost =
    mode === "reactivate" ? RESELLER_REACTIVATION_POINT_COST : RESELLER_PUBLISH_POINT_COST;

  // 3) Validate draft document BEFORE reserving points
  const { data: draftRev, error: revErr } = await db
    .from("invitation_revisions")
    .select("document")
    .eq("id", inv.draft_revision_id)
    .eq("invitation_id", input.invitationId)
    .maybeSingle();

  if (revErr || !draftRev?.document) {
    return { ok: false, status: 400, error: "Dokumen draft undangan tidak ditemukan." };
  }

  const validated = validateInvitationDocument(draftRev.document);
  if (!validated.ok) {
    return {
      ok: false,
      status: 400,
      error: validated.errors[0] ?? "Dokumen draft tidak valid untuk diterbitkan.",
    };
  }

  const readiness = evaluatePublicationReadiness(validated.document, String(inv.slug ?? ""));
  if (!readiness.ready) {
    const firstMissing = readiness.checks.find((c) => !c.passed);
    return {
      ok: false,
      status: 400,
      error:
        firstMissing?.hint ||
        firstMissing?.label ||
        "Data undangan belum lengkap untuk diterbitkan.",
    };
  }

  // 4) Reserve Rupiah saldo atomically with row lock (`SELECT ... FOR UPDATE`)
  const { data: reserveRes, error: reserveErr } = await db.rpc("reseller_point_reserve", {
    p_workspace_id: input.workspaceId,
    p_points: pointCost,
    p_reference_type: mode === "reactivate" ? "invitation_reactivation" : "invitation_publish",
    p_reference_id: input.invitationId,
    p_idempotency_key: reserveKey,
    p_note:
      mode === "reactivate"
        ? `Reservasi ${pointCost.toLocaleString("id-ID")} KalaPoin aktivasi ulang 6 bulan (${String(inv.slug)})`
        : `Reservasi ${pointCost.toLocaleString("id-ID")} KalaPoin publikasi 6 bulan (${String(inv.slug)})`,
    p_actor_user_id: auth.user.id,
    p_metadata: { slug: String(inv.slug), mode },
  });

  if (reserveErr) {
    const mapped = mapPointRpcError(reserveErr, "Gagal mereservasi poin reseller.");
    return { ok: false, status: mapped.status, error: mapped.error };
  }
  if (!parsePointRpcRow(reserveRes)) {
    return { ok: false, status: 500, error: "Respons reservasi poin tidak valid." };
  }

  const releaseOnFailure = async (reason: string) => {
    await db.rpc("reseller_point_release", {
      p_workspace_id: input.workspaceId,
      p_points: pointCost,
      p_reference_type: mode === "reactivate" ? "invitation_reactivation" : "invitation_publish",
      p_reference_id: input.invitationId,
      p_idempotency_key: releaseKey,
      p_note: `Pengembalian reservasi karena gagal: ${reason.slice(0, 200)}`,
      p_actor_user_id: auth.user.id,
      p_metadata: { slug: String(inv.slug), mode },
    });
  };

  // 5) Snapshot draft into a published revision and update the SAME invitation row (+6 months)
  let pubRevId: string | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: latestRev } = await db
      .from("invitation_revisions")
      .select("revision_number")
      .eq("invitation_id", input.invitationId)
      .order("revision_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextNumber = ((latestRev?.revision_number as number | undefined) ?? 0) + 1;
    const { data: insertedRev, error: pubRevErr } = await db
      .from("invitation_revisions")
      .insert({
        invitation_id: input.invitationId,
        revision_number: nextNumber,
        schema_version: validated.document.schemaVersion,
        document: validated.document,
        kind: "published",
        created_by: auth.user.id,
      })
      .select("id")
      .single();

    if (!pubRevErr && insertedRev?.id) {
      pubRevId = String(insertedRev.id);
      break;
    }
    if (pubRevErr?.code !== "23505") break;
  }

  if (!pubRevId) {
    await releaseOnFailure("Gagal membuat snapshot revisi terbit");
    return { ok: false, status: 500, error: "Gagal menerbitkan snapshot undangan. Poin dikembalikan." };
  }

  const nowDate = new Date();
  const window = computeResellerPublicationWindow(nowDate);
  const currentRenewalCount = Number(inv.renewal_count ?? 0);

  const { error: updInvErr } = await db
    .from("invitations")
    .update({
      status: "published",
      draft_revision_id: pubRevId,
      published_revision_id: pubRevId,
      published_at: window.startsAt,
      first_published_at: inv.first_published_at ?? window.startsAt,
      expires_at: window.endsAt,
      grace_ends_at: window.graceEndsAt,
      renewal_count: mode === "reactivate" ? currentRenewalCount + 1 : currentRenewalCount,
      updated_at: window.startsAt,
    })
    .eq("id", input.invitationId)
    .eq("workspace_id", input.workspaceId);

  if (updInvErr) {
    await releaseOnFailure("Gagal memperbarui masa aktif undangan");
    return {
      ok: false,
      status: 500,
      error: "Gagal memperbarui status publikasi undangan. Poin dikembalikan.",
    };
  }

  // 6) Finalize point consumption (`consume`)
  const { data: consumeRes, error: consumeErr } = await db.rpc("reseller_point_consume", {
    p_workspace_id: input.workspaceId,
    p_points: pointCost,
    p_reference_type: mode === "reactivate" ? "invitation_reactivation" : "invitation_publish",
    p_reference_id: input.invitationId,
    p_idempotency_key: consumeKey,
    p_note:
      mode === "reactivate"
        ? `Aktivasi ulang undangan ${String(inv.slug)} (+6 bulan, ${pointCost.toLocaleString("id-ID")} KalaPoin)`
        : `Publikasi undangan ${String(inv.slug)} (6 bulan, ${pointCost.toLocaleString("id-ID")} KalaPoin)`,
    p_actor_user_id: auth.user.id,
    p_metadata: {
      slug: String(inv.slug),
      mode,
      startsAt: window.startsAt,
      expiresAt: window.endsAt,
      publishedRevisionId: pubRevId,
    },
  });

  if (consumeErr) {
    // Roll back invitation publication state so failed consumption never grants a free publish.
    await db
      .from("invitations")
      .update({
        status: inv.status,
        draft_revision_id: inv.draft_revision_id,
        published_revision_id: inv.published_revision_id,
        published_at: inv.published_at,
        first_published_at: inv.first_published_at,
        expires_at: inv.expires_at,
        grace_ends_at: inv.grace_ends_at,
        renewal_count: currentRenewalCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.invitationId)
      .eq("workspace_id", input.workspaceId)
      .then(() => undefined, () => undefined);
    await releaseOnFailure(consumeErr.message || "Gagal menyelesaikan pemotongan poin");
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: input.workspaceId,
        invitation_id: input.invitationId,
        action: "invitation.reseller_publish_rolled_back",
        target_type: "invitation",
        target_id: input.invitationId,
        diff: { slug: String(inv.slug), mode, error: consumeErr.message ?? "consume_failed" },
      })
      .then(() => undefined, () => undefined);
    return { ok: false, status: 500, error: "Gagal menyelesaikan pemotongan poin. Status undangan telah dikembalikan." };
  }

  const consumed = parsePointRpcRow(consumeRes);
  if (!consumed) {
    return { ok: false, status: 500, error: "Respons konsumsi poin tidak valid." };
  }

  // 7) Record publication period & idempotent full-standard entitlement (6 months)
  const { error: periodInsertErr } = await db
    .from("invitation_publication_periods")
    .insert({
      invitation_id: input.invitationId,
      workspace_id: input.workspaceId,
      period_type: mode === "reactivate" ? "reseller_reactivation" : "reseller_publish",
      source_point_ledger_id: consumed.ledgerId,
      starts_at: window.startsAt,
      ends_at: window.endsAt,
      grace_ends_at: window.graceEndsAt,
      created_by: auth.user.id,
    });
  if (periodInsertErr && periodInsertErr.code !== "23505") {
    console.error("[reseller-points] Failed recording publication period:", periodInsertErr);
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: input.workspaceId,
        invitation_id: input.invitationId,
        action: "invitation.reseller_period_insert_failed",
        target_type: "invitation",
        target_id: input.invitationId,
        diff: { error: periodInsertErr.message, ledgerId: consumed.ledgerId },
      })
      .then(() => undefined, () => undefined);
  }

  const entRes = await grantResellerStandardEntitlementIdempotent(db, {
    workspaceId: input.workspaceId,
    invitationId: input.invitationId,
    expiresAtIso: window.endsAt,
    grantedBy: auth.user.id,
    sourceRef: consumeKey,
  });
  if (!entRes.ok) {
    console.error("[reseller-points] Reseller entitlement upsert failed:", entRes.error);
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: input.workspaceId,
        invitation_id: input.invitationId,
        action: "invitation.reseller_entitlement_grant_failed",
        target_type: "invitation",
        target_id: input.invitationId,
        diff: { error: entRes.error, ledgerId: consumed.ledgerId, consumeKey },
      })
      .then(() => undefined, () => undefined);
    return {
      ok: false,
      status: 500,
      error: "Poin terpotong dan undangan terbit, namun gagal mengaktifkan hak akses. Hubungi admin.",
    };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: auth.user.id,
      workspace_id: input.workspaceId,
      invitation_id: input.invitationId,
      action:
        mode === "reactivate"
          ? "invitation.reseller_point_reactivated"
          : "invitation.reseller_point_published",
      target_type: "invitation",
      target_id: input.invitationId,
      diff: {
        slug: String(inv.slug),
        mode,
        pointsConsumed: pointCost,
        startsAt: window.startsAt,
        expiresAt: window.endsAt,
        balanceAfter: consumed.balancePoints,
      },
    })
    .then(() => undefined, () => undefined);

  return {
    ok: true,
    data: {
      mode,
      invitationId: String(inv.id),
      slug: String(inv.slug),
      publishedRevisionId: pubRevId,
      publishedAt: window.startsAt,
      expiresAt: window.endsAt,
      graceEndsAt: window.graceEndsAt,
      pointsConsumed: pointCost,
      balancePoints: consumed.balancePoints,
      availablePoints: consumed.availablePoints,
      duplicate: consumed.duplicate,
    },
  };
}

const DEFAULT_INACTIVE_RESELLER_ADDONS: readonly ResellerAddonConfigRow[] = [
  {
    code: "photobooth",
    name: "Add-on PhotoBooth",
    description:
      "Aktifkan fitur kamera PhotoBooth tamu untuk satu undangan klien. Tetap aktif saat undangan diaktifkan ulang.",
    features: { photoBooth: true },
    pointCost: 0,
    isActive: false,
    sortOrder: 10,
    updatedAt: "",
  },
  {
    code: "photowall",
    name: "Add-on PhotoWall",
    description:
      "Aktifkan layar Live PhotoWall venue untuk satu undangan klien. Tetap aktif saat undangan diaktifkan ulang.",
    features: { photoWall: true },
    pointCost: 0,
    isActive: false,
    sortOrder: 20,
    updatedAt: "",
  },
  {
    code: "photobooth_bundle",
    name: "Bundel PhotoBooth & PhotoWall",
    description:
      "Aktifkan PhotoBooth dan PhotoWall sekaligus untuk satu undangan klien. Tetap aktif saat undangan diaktifkan ulang.",
    features: { photoBooth: true, photoWall: true },
    pointCost: 0,
    isActive: false,
    sortOrder: 30,
    updatedAt: "",
  },
];

function mapResellerAddonConfigRow(row: Record<string, unknown>): ResellerAddonConfigRow {
  const code = String(row.code ?? "photobooth");
  const rawFeatures =
    row.features && typeof row.features === "object"
      ? (row.features as Record<string, unknown>)
      : {};
  return {
    code: isResellerAddonCode(code) ? code : "photobooth",
    name: String(row.name ?? ""),
    description: String(row.description ?? ""),
    features: {
      ...(rawFeatures.photoBooth === true ? { photoBooth: true } : {}),
      ...(rawFeatures.photoWall === true ? { photoWall: true } : {}),
    },
    pointCost: Number(row.point_cost ?? 0),
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 10),
    updatedAt: String(row.updated_at ?? ""),
  };
}

export async function listResellerAddonConfigs(options?: {
  includeInactive?: boolean;
}): Promise<{ addons: ResellerAddonConfigRow[]; schemaReady: boolean }> {
  const includeInactive = Boolean(options?.includeInactive);
  const fallback = includeInactive
    ? [...DEFAULT_INACTIVE_RESELLER_ADDONS]
    : DEFAULT_INACTIVE_RESELLER_ADDONS.filter((a) => a.isActive);

  const db = serviceClient();
  if (!db) {
    return { addons: fallback, schemaReady: false };
  }

  let query = db
    .from("reseller_addon_configs")
    .select("*")
    .order("sort_order", { ascending: true });
  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error) {
    return { addons: fallback, schemaReady: !isMissingRelationError(error) };
  }
  if (!data || data.length === 0) {
    return { addons: fallback, schemaReady: true };
  }

  return {
    addons: data.map((row) => mapResellerAddonConfigRow(row as Record<string, unknown>)),
    schemaReady: true,
  };
}

export async function adminUpsertResellerAddonConfig(
  actorUserId: string,
  input: {
    code: ResellerAddonCode;
    name?: string;
    description?: string;
    pointCost: number;
    isActive: boolean;
  }
): Promise<PointResult<ResellerAddonConfigRow>> {
  if (!(RESELLER_PHOTO_ADDON_CODES as readonly string[]).includes(input.code)) {
    return { ok: false, status: 400, error: "Kode add-on reseller tidak valid." };
  }
  if (!Number.isInteger(input.pointCost) || input.pointCost < 0 || input.pointCost > 100_000) {
    return { ok: false, status: 400, error: "Biaya add-on harus bilangan bulat 0–100.000 KalaPoin." };
  }
  if (input.isActive && input.pointCost <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Tetapkan tarif > 0 KalaPoin sebelum mengaktifkan add-on reseller.",
    };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const defaultRow = DEFAULT_INACTIVE_RESELLER_ADDONS.find((a) => a.code === input.code)!;
  const now = new Date().toISOString();
  const payload = {
    code: input.code,
    name: input.name?.trim() || defaultRow.name,
    description:
      input.description !== undefined ? input.description.trim().slice(0, 300) : defaultRow.description,
    features: defaultRow.features,
    point_cost: input.pointCost,
    is_active: input.isActive,
    sort_order: defaultRow.sortOrder,
    updated_by: actorUserId,
    updated_at: now,
  };

  const { data, error } = await db
    .from("reseller_addon_configs")
    .upsert(payload, { onConflict: "code" })
    .select("*")
    .single();

  if (error || !data) {
    if (isMissingRelationError(error)) {
      return {
        ok: false,
        status: 503,
        error: "Skema add-on reseller belum tersedia. Jalankan migrasi 036 terlebih dahulu.",
      };
    }
    return { ok: false, status: 500, error: "Gagal menyimpan konfigurasi add-on reseller." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: actorUserId,
      action: "reseller_addon.config_updated",
      target_type: "reseller_addon_config",
      target_id: input.code,
      diff: { pointCost: input.pointCost, isActive: input.isActive },
    })
    .then(() => undefined, () => undefined);

  return { ok: true, data: mapResellerAddonConfigRow(data as Record<string, unknown>) };
}

/**
 * Purchases a PhotoBooth / PhotoWall / Bundle add-on for a SINGLE reseller invitation
 * using the EXISTING `reseller_point_accounts` balance (no separate balance, no Midtrans).
 *
 * - Strictly idempotent per `clientRequestId`.
 * - Atomic reserve -> grant non-expiring invitation-scoped entitlement -> consume (or release on failure).
 * - Reactivating the invitation later preserves this entitlement without charging add-on points again.
 */
export async function purchaseResellerInvitationAddon(
  auth: AuthContext,
  input: {
    workspaceId: string;
    invitationId: string;
    addonCode: ResellerAddonCode;
    clientRequestId: string;
  }
): Promise<
  PointResult<{
    addonCode: ResellerAddonCode;
    invitationId: string;
    pointsConsumed: number;
    balancePoints: number;
    availablePoints: number;
    features: { photoBooth?: boolean; photoWall?: boolean };
    duplicate: boolean;
  }>
> {
  const access = await requireApprovedResellerWorkspace(auth, input.workspaceId, {
    allowedRoles: ["owner", "editor"],
    requireActive: true,
  });
  if (!access.ok) return access;

  if (!isResellerAddonCode(input.addonCode)) {
    return { ok: false, status: 400, error: "Kode add-on reseller tidak valid." };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: inv, error: invErr } = await db
    .from("invitations")
    .select("id, workspace_id, slug, status, is_legacy_root")
    .eq("id", input.invitationId)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();

  if (invErr || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan di workspace Anda." };
  }
  if (inv.is_legacy_root) {
    return { ok: false, status: 400, error: "Undangan utama produksi tidak menggunakan add-on poin reseller." };
  }
  if (inv.status === "archived" || inv.status === "suspended") {
    return {
      ok: false,
      status: 409,
      error: "Add-on tidak dapat dibeli untuk undangan yang diarsipkan atau ditangguhkan.",
    };
  }

  const refId = `${input.invitationId}:${input.addonCode}`;
  const reserveKey = buildResellerPointIdempotencyKey("reserve", refId, input.clientRequestId);
  const consumeKey = buildResellerPointIdempotencyKey("consume", refId, input.clientRequestId);
  const releaseKey = buildResellerPointIdempotencyKey("release", refId, input.clientRequestId);
  const packageCode = `reseller-addon-${input.addonCode}`;

  // 1) Prefer atomic PostgreSQL RPC (`reseller_purchase_addon_atomic`, migration 052)
  //    which executes advisory lock + cross-package conflict check + reserve +
  //    entitlement insert + consume inside ONE transaction across all instances.
  const atomicAddonRes =
    typeof db.rpc === "function"
      ? await db.rpc("reseller_purchase_addon_atomic", {
          p_workspace_id: input.workspaceId,
          p_invitation_id: input.invitationId,
          p_addon_code: input.addonCode,
          p_actor_user_id: auth.user.id,
          p_reserve_key: reserveKey,
          p_consume_key: consumeKey,
        })
      : { data: null, error: { code: "42883", message: "rpc unavailable" } };
  const { data: atomicAddonData, error: atomicAddonErr } = atomicAddonRes;

  if (!atomicAddonErr && atomicAddonData) {
    const row = (Array.isArray(atomicAddonData) ? atomicAddonData[0] : atomicAddonData) as {
      addon_code?: string;
      point_cost?: number;
      features?: { photoBooth?: boolean; photoWall?: boolean };
      balance_points?: number;
      available_points?: number;
      duplicate?: boolean;
    } | null;
    if (row && typeof row.addon_code === "string" && typeof row.point_cost === "number") {
      const pointCostAtomic = row.point_cost;
      const balanceAtomic = Number(row.balance_points ?? 0);
      const availableAtomic = Number(row.available_points ?? 0);
      const duplicateAtomic = Boolean(row.duplicate);
      const featuresAtomic =
        row.features && typeof row.features === "object"
          ? row.features
          : {
              ...(input.addonCode !== "photowall" ? { photoBooth: true } : {}),
              ...(input.addonCode !== "photobooth" ? { photoWall: true } : {}),
            };
      if (!duplicateAtomic) {
        await db
          .from("audit_logs")
          .insert({
            actor_user_id: auth.user.id,
            workspace_id: input.workspaceId,
            invitation_id: input.invitationId,
            action: "invitation.reseller_addon_purchased",
            target_type: "invitation",
            target_id: input.invitationId,
            diff: {
              slug: String(inv.slug),
              addonCode: input.addonCode,
              pointCost: pointCostAtomic,
              balanceAfter: balanceAtomic,
              atomic: true,
            },
          })
          .then(() => undefined, () => undefined);
      }
      return {
        ok: true,
        data: {
          addonCode: input.addonCode,
          invitationId: input.invitationId,
          pointsConsumed: pointCostAtomic,
          balancePoints: balanceAtomic,
          availablePoints: availableAtomic,
          features: featuresAtomic,
          duplicate: duplicateAtomic,
        },
      };
    }
  }

  const isMissingAddonRpc = Boolean(
    atomicAddonErr &&
      (atomicAddonErr.code === "42883" ||
        atomicAddonErr.code === "PGRST202" ||
        /could not find the function/i.test(atomicAddonErr.message ?? ""))
  );

  if (isMissingAddonRpc && atomicAddonErr) {
    if (typeof db.rpc === "function") {
      console.warn("[reseller/reseller_purchase_addon_atomic] RPC unavailable, falling back to reserve-upsert-consume", {
        code: atomicAddonErr.code,
        message: atomicAddonErr.message,
      });
    }
  } else if (atomicAddonErr) {
    const msg = atomicAddonErr.message ?? "";
    if (atomicAddonErr.code === "23505" || /entitlements_active_photo/i.test(msg)) {
      return {
        ok: false,
        status: 409,
        error: "Add-on PhotoBooth atau PhotoWall sudah aktif pada undangan ini.",
      };
    }
    if (msg.includes("ADDON_CONFLICT_PHOTOBOOTH")) {
      return { ok: false, status: 409, error: "Add-on PhotoBooth sudah aktif pada undangan ini." };
    }
    if (msg.includes("ADDON_CONFLICT_PHOTOWALL")) {
      return { ok: false, status: 409, error: "Add-on PhotoWall sudah aktif pada undangan ini." };
    }
    if (msg.includes("ADDON_CONFLICT_BOTH")) {
      return {
        ok: false,
        status: 409,
        error: "Add-on PhotoBooth dan PhotoWall sudah aktif pada undangan ini.",
      };
    }
    if (msg.includes("ADDON_CONFLICT_PARTIAL_BUNDLE_BOOTH")) {
      return {
        ok: false,
        status: 409,
        error:
          "Add-on PhotoBooth sudah aktif pada undangan ini. Pilih add-on PhotoWall satuan agar tidak memotong poin ganda.",
      };
    }
    if (msg.includes("ADDON_CONFLICT_PARTIAL_BUNDLE_WALL")) {
      return {
        ok: false,
        status: 409,
        error:
          "Add-on PhotoWall sudah aktif pada undangan ini. Pilih add-on PhotoBooth satuan agar tidak memotong poin ganda.",
      };
    }
    if (msg.includes("ADDON_NOT_ACTIVE")) {
      return {
        ok: false,
        status: 400,
        error: "Add-on ini belum diaktifkan atau tarif poinnya belum ditetapkan admin.",
      };
    }
    if (msg.includes("INVITATION_UNAVAILABLE")) {
      return {
        ok: false,
        status: 409,
        error: "Add-on tidak dapat dibeli untuk undangan yang diarsipkan atau ditangguhkan.",
      };
    }
    if (msg.includes("LEGACY_ROOT_PROTECTED")) {
      return {
        ok: false,
        status: 400,
        error: "Undangan utama produksi tidak menggunakan add-on poin reseller.",
      };
    }
    if (msg.includes("INVITATION_NOT_FOUND")) {
      return { ok: false, status: 404, error: "Undangan tidak ditemukan di workspace Anda." };
    }
    console.error("[reseller/reseller_purchase_addon_atomic] RPC failed", {
      code: atomicAddonErr.code,
      message: atomicAddonErr.message,
      invitationId: input.invitationId,
      addonCode: input.addonCode,
    });
    const mapped = mapPointRpcError(atomicAddonErr, "Gagal membeli add-on reseller secara atomik.");
    return { ok: false, status: mapped.status, error: mapped.error };
  }

  // Fallback for pre-migration-052 environments (fast-path idempotency + conflict guard
  // + DB unique index rollback via releaseOnFailure).
  const { data: existingConsume, error: ledErr } = await db
    .from("reseller_point_ledger")
    .select("id, points, metadata, balance_after_points, reserved_after_points")
    .eq("idempotency_key", consumeKey)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();

  if (ledErr && isMissingRelationError(ledErr)) {
    return { ok: false, status: 503, error: "Skema poin reseller belum siap. Jalankan migrasi 035." };
  }

  if (existingConsume) {
    const meta =
      existingConsume.metadata && typeof existingConsume.metadata === "object"
        ? (existingConsume.metadata as Record<string, unknown>)
        : {};
    const { data: accNow } = await db
      .from("reseller_point_accounts")
      .select("balance_points, reserved_points")
      .eq("workspace_id", input.workspaceId)
      .maybeSingle();
    const bal = Number(accNow?.balance_points ?? existingConsume.balance_after_points ?? 0);
    const resv = Number(accNow?.reserved_points ?? existingConsume.reserved_after_points ?? 0);
    return {
      ok: true,
      data: {
        addonCode: input.addonCode,
        invitationId: input.invitationId,
        pointsConsumed: Number(meta.pointCost ?? existingConsume.points ?? 0),
        balancePoints: bal,
        availablePoints: Math.max(0, bal - resv),
        features: {
          ...(input.addonCode !== "photowall" ? { photoBooth: true } : {}),
          ...(input.addonCode !== "photobooth" ? { photoWall: true } : {}),
        },
        duplicate: true,
      },
    };
  }

  // 2) Load active admin-configured add-on price
  const { data: addonCfg, error: cfgErr } = await db
    .from("reseller_addon_configs")
    .select("*")
    .eq("code", input.addonCode)
    .maybeSingle();

  if (cfgErr) {
    if (isMissingRelationError(cfgErr)) {
      return {
        ok: false,
        status: 503,
        error: "Skema add-on reseller belum siap. Jalankan migrasi 036 terlebih dahulu.",
      };
    }
    return { ok: false, status: 500, error: "Gagal membaca konfigurasi add-on reseller." };
  }

  if (!addonCfg || !addonCfg.is_active || Number(addonCfg.point_cost ?? 0) <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Add-on ini belum diaktifkan atau tarif poinnya belum ditetapkan admin.",
    };
  }

  const pointCost = Number(addonCfg.point_cost);
  const cfgMapped = mapResellerAddonConfigRow(addonCfg as Record<string, unknown>);

  // 3) Local fast-reject guard (DB advisory lock / unique indexes enforce cross-instance safety)
  const addonLockKey = `${input.workspaceId}:${input.invitationId}`;
  if (inFlightAddonPurchases.has(addonLockKey)) {
    return {
      ok: false,
      status: 409,
      error: "Pembelian add-on untuk undangan ini sedang diproses. Mohon tunggu sebentar.",
    };
  }
  inFlightAddonPurchases.add(addonLockKey);
  try {
  // Guard against duplicate active add-on entitlement on the same invitation
  const currentEnt = await getInvitationEntitlements(db, input.invitationId, input.workspaceId, {
    isLegacyRoot: false,
  });
  const addonConflict = checkResellerAddonPurchaseConflict(
    input.addonCode,
    currentEnt.effective
  );
  if (addonConflict) {
    return { ok: false, status: 409, error: addonConflict };
  }

  // 4) Reserve points atomically
  const { data: reserveRes, error: reserveErr } = await db.rpc("reseller_point_reserve", {
    p_workspace_id: input.workspaceId,
    p_points: pointCost,
    p_reference_type: "invitation_addon",
    p_reference_id: input.invitationId,
    p_idempotency_key: reserveKey,
    p_note: `Reservasi ${pointCost.toLocaleString("id-ID")} KalaPoin untuk ${cfgMapped.name} (${String(inv.slug)})`,
    p_actor_user_id: auth.user.id,
    p_metadata: { slug: String(inv.slug), addonCode: input.addonCode, pointCost },
  });

  if (reserveErr) {
    const mapped = mapPointRpcError(reserveErr, "Gagal mereservasi poin untuk add-on.");
    return { ok: false, status: mapped.status, error: mapped.error };
  }
  if (!parsePointRpcRow(reserveRes)) {
    return { ok: false, status: 500, error: "Respons reservasi poin add-on tidak valid." };
  }

  const releaseOnFailure = async (reason: string) => {
    await db.rpc("reseller_point_release", {
      p_workspace_id: input.workspaceId,
      p_points: pointCost,
      p_reference_type: "invitation_addon",
      p_reference_id: input.invitationId,
      p_idempotency_key: releaseKey,
      p_note: `Pengembalian reservasi add-on karena gagal: ${reason.slice(0, 180)}`,
      p_actor_user_id: auth.user.id,
      p_metadata: { slug: String(inv.slug), addonCode: input.addonCode, pointCost },
    });
  };

  // 5) Grant non-expiring invitation-scoped entitlement (`expires_at: null`, follows invitation lifecycle)
  const entPayload = {
    workspace_id: input.workspaceId,
    invitation_id: input.invitationId,
    source_type: "override" as const,
    source_ref: consumeKey,
    package_code: packageCode,
    features: cfgMapped.features as unknown as Record<string, unknown>,
    expires_at: null,
    is_active: true,
    granted_by: auth.user.id,
  };

  let entErr: { message?: string; code?: string } | null = null;
  const upsertRes = await db.from("entitlements").upsert(entPayload, { onConflict: "source_ref" });
  entErr = upsertRes.error;
  if (entErr && isOnConflictTargetError(entErr) && !isMissingSourceRefColumn(entErr)) {
    const { data: existingByRef } = await db
      .from("entitlements")
      .select("id")
      .eq("source_ref", consumeKey)
      .limit(1)
      .maybeSingle();
    if (existingByRef?.id) {
      entErr = (await db.from("entitlements").update(entPayload).eq("id", existingByRef.id)).error;
    } else {
      entErr = (await db.from("entitlements").insert(entPayload)).error;
    }
  } else if (entErr && isMissingSourceRefColumn(entErr)) {
    entErr = (
      await db.from("entitlements").insert({
        workspace_id: input.workspaceId,
        invitation_id: input.invitationId,
        source_type: "override",
        package_code: packageCode,
        features: cfgMapped.features as unknown as Record<string, unknown>,
        expires_at: null,
        is_active: true,
        granted_by: auth.user.id,
      })
    ).error;
  }

  if (entErr) {
    await releaseOnFailure(entErr.message || "Gagal mengaktifkan entitlement add-on");
    if (entErr.code === "23505") {
      return {
        ok: false,
        status: 409,
        error: "Add-on ini sudah aktif pada undangan ini.",
      };
    }
    return {
      ok: false,
      status: 500,
      error: "Gagal mengaktifkan add-on pada undangan. Poin reservasi telah dikembalikan.",
    };
  }

  // 6) Finalize point consumption
  const { data: consumeRes, error: consumeErr } = await db.rpc("reseller_point_consume", {
    p_workspace_id: input.workspaceId,
    p_points: pointCost,
    p_reference_type: "invitation_addon",
    p_reference_id: input.invitationId,
    p_idempotency_key: consumeKey,
    p_note: `Pembelian ${cfgMapped.name} (${String(inv.slug)}, ${pointCost.toLocaleString("id-ID")} KalaPoin)`,
    p_actor_user_id: auth.user.id,
    p_metadata: {
      slug: String(inv.slug),
      addonCode: input.addonCode,
      pointCost,
      features: cfgMapped.features,
    },
  });

  if (consumeErr) {
    // Deactivate granted entitlement and release reservation if final consumption fails
    await db
      .from("entitlements")
      .update({ is_active: false })
      .eq("source_ref", consumeKey)
      .then(() => undefined, () => undefined);
    await releaseOnFailure(consumeErr.message || "Gagal menyelesaikan pemotongan poin add-on");
    return { ok: false, status: 500, error: "Gagal menyelesaikan pemotongan poin add-on." };
  }

  const consumed = parsePointRpcRow(consumeRes);
  if (!consumed) {
    return { ok: false, status: 500, error: "Respons konsumsi poin add-on tidak valid." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: auth.user.id,
      workspace_id: input.workspaceId,
      invitation_id: input.invitationId,
      action: "invitation.reseller_addon_purchased",
      target_type: "invitation",
      target_id: input.invitationId,
      diff: {
        slug: String(inv.slug),
        addonCode: input.addonCode,
        pointCost,
        balanceAfter: consumed.balancePoints,
      },
    })
    .then(() => undefined, () => undefined);

  return {
    ok: true,
    data: {
      addonCode: input.addonCode,
      invitationId: input.invitationId,
      pointsConsumed: pointCost,
      balancePoints: consumed.balancePoints,
      availablePoints: consumed.availablePoints,
      features: cfgMapped.features,
      duplicate: consumed.duplicate,
    },
  };
  } finally {
    inFlightAddonPurchases.delete(addonLockKey);
  }
}

/**
 * Checks whether an orderCode belongs to Reseller Prepaid Point Orders (`PTS-...`).
 */
export function isResellerPointOrderCode(orderCode: string): boolean {
  return orderCode.trim().toUpperCase().startsWith("PTS-");
}

function mapWebhookStatusToResellerOrderStatus(
  status: BillingWebhookEvent["status"]
): ResellerPointOrderStatus | null {
  switch (status) {
    case "paid":
      return "paid";
    case "pending":
      return "pending";
    case "expired":
      return "expired";
    case "failed":
      return "cancelled";
    case "refunded":
      return "refunded";
    default:
      return null;
  }
}

function canTransitionResellerPointOrder(
  from: ResellerPointOrderStatus,
  to: ResellerPointOrderStatus
): boolean {
  if (from === to) return false;
  const map: Record<ResellerPointOrderStatus, readonly ResellerPointOrderStatus[]> = {
    pending: ["paid", "expired", "cancelled"],
    cancelled: ["paid", "expired"],
    expired: ["paid"],
    paid: ["refunded"],
    refunded: [],
  };
  return map[from]?.includes(to) ?? false;
}

/**
 * Creates or returns a cached Midtrans Snap token for an existing pending reseller
 * point order, strictly verifying workspace membership and non-zero server DB price.
 */
export async function createOrGetResellerPointOrderSnapToken(
  auth: AuthContext,
  input: {
    orderId: string;
    originUrl?: string;
  }
): Promise<
  PointResult<{
    order: ResellerPointOrderRow;
    snapToken: string;
    redirectUrl: string | null;
    environment: "sandbox" | "production";
  }>
> {
  const config = getMidtransConfig();
  if (!config) {
    return {
      ok: false,
      status: 503,
      error: "Pembayaran otomatis Midtrans belum dikonfigurasi di server.",
    };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: order, error: ordErr } = await db
    .from("reseller_point_orders")
    .select("*")
    .eq("id", input.orderId)
    .maybeSingle();

  if (ordErr) {
    if (isMissingRelationError(ordErr)) {
      return { ok: false, status: 503, error: "Skema poin reseller belum siap. Jalankan migrasi 035 & 039." };
    }
    return { ok: false, status: 500, error: "Gagal membaca pesanan poin reseller." };
  }
  if (!order) {
    return { ok: false, status: 404, error: "Pesanan poin tidak ditemukan." };
  }

  const workspaceId = String(order.workspace_id);
  const access = await requireResellerOrderWorkspaceAccess(auth, workspaceId, {
    allowedRoles: ["owner", "editor"],
    requireActive: true,
  });
  if (!access.ok) return access;

  if (order.status === "paid") {
    return { ok: false, status: 409, error: "Pesanan poin ini sudah lunas." };
  }
  if (order.status === "cancelled" || order.status === "expired" || order.status === "refunded") {
    return {
      ok: false,
      status: 409,
      error: `Pesanan berstatus ${String(order.status)} tidak dapat dibayar ulang. Silakan buat pesanan baru.`,
    };
  }

  const priceIdr = Number(order.price_idr ?? 0);
  if (!Number.isFinite(priceIdr) || priceIdr <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Nominal paket poin harus lebih dari Rp0 untuk pembayaran otomatis.",
    };
  }

  const existingToken = typeof order.snap_token === "string" ? order.snap_token.trim() : "";
  const existingRedirect =
    typeof order.snap_redirect_url === "string" && isValidMidtransRedirectUrl(order.snap_redirect_url)
      ? order.snap_redirect_url
      : null;

  let tokenEnvMatches = false;
  if (existingToken && existingRedirect) {
    try {
      const host = new URL(existingRedirect).hostname.toLowerCase();
      const isSandboxUrl = host.includes(".sandbox.");
      tokenEnvMatches = config.environment === "sandbox" ? isSandboxUrl : !isSandboxUrl;
    } catch {
      tokenEnvMatches = false;
    }
  }

  const SNAP_TOKEN_MAX_AGE_MS = 22 * 60 * 60 * 1000;
  if (existingToken && tokenEnvMatches) {
    const tokenCreatedMs = Date.parse(String(order.updated_at ?? order.created_at ?? ""));
    const tokenAgeMs = Number.isNaN(tokenCreatedMs) ? 0 : Date.now() - tokenCreatedMs;
    if (tokenAgeMs < SNAP_TOKEN_MAX_AGE_MS) {
      return {
        ok: true,
        data: {
          order: mapPointOrderRow(order as Record<string, unknown>),
          snapToken: existingToken,
          redirectUrl: existingRedirect,
          environment: config.environment,
        },
      };
    }

    const synced = await syncResellerPointOrderFromMidtrans(auth, String(order.id));
    if (synced.ok && synced.data.order.status === "paid") {
      return {
        ok: false,
        status: 409,
        error: "Pesanan poin ini sudah lunas dan poin telah ditambahkan.",
      };
    }
    return {
      ok: false,
      status: 409,
      error:
        "Sesi pembayaran Midtrans sebelumnya telah kedaluwarsa. Silakan buat pesanan poin baru.",
    };
  }

  const finishPath = isApprovedResellerTenantType(access.data.tenantType)
    ? "/business/dashboard?tab=points"
    : `/business/onboarding?checkOrder=${encodeURIComponent(String(order.id))}`;
  const finishUrl = input.originUrl
    ? `${input.originUrl.replace(/\/+$/, "")}${finishPath}`
    : undefined;

  const snap = await createMidtransSnapTransaction(
    {
      orderCode: String(order.order_code),
      grossAmountIdr: priceIdr,
      packageCode: String(order.package_code),
      packageName: `${String(order.package_name)} (${Number(order.points_amount).toLocaleString("id-ID")} KalaPoin)`,
      customerEmail: auth.user.email ?? undefined,
      finishUrl,
    },
    config
  );

  if (!snap.ok) {
    if (snap.alreadyExists) {
      const synced = await syncResellerPointOrderFromMidtrans(auth, String(order.id));
      if (synced.ok && synced.data.order.status === "paid") {
        return {
          ok: false,
          status: 409,
          error: "Pesanan poin ini sudah lunas di Midtrans dan poin telah ditambahkan.",
        };
      }
    }
    return { ok: false, status: snap.status, error: snap.error };
  }

  const now = new Date().toISOString();
  let updated: Record<string, unknown> | null = null;
  const updRes = await db
    .from("reseller_point_orders")
    .update({
      payment_method: "midtrans_snap",
      payment_provider: "midtrans",
      snap_token: snap.token,
      snap_redirect_url: snap.redirectUrl,
      updated_at: now,
    })
    .eq("id", order.id)
    .select("*")
    .maybeSingle();

  if (updRes.error) {
    if (isMissingColumnError(updRes.error)) {
      console.warn(
        "[reseller-points] Migration 039 columns missing when saving Snap metadata; falling back to core columns.",
        { orderId: order.id, message: updRes.error.message }
      );
      const fallbackUpd = await db
        .from("reseller_point_orders")
        .update({
          payment_method: "midtrans_snap",
          updated_at: now,
        })
        .eq("id", order.id)
        .select("*")
        .maybeSingle();
      if (fallbackUpd.error) {
        console.error("[reseller-points] Fallback Snap metadata save failed:", {
          orderId: order.id,
          code: fallbackUpd.error.code,
          message: fallbackUpd.error.message,
        });
      }
      updated = (fallbackUpd.data as Record<string, unknown> | null) ?? null;
    } else {
      console.error("[reseller-points] Failed saving Snap metadata:", {
        orderId: order.id,
        code: updRes.error.code,
        message: updRes.error.message,
      });
    }
  } else {
    updated = (updRes.data as Record<string, unknown> | null) ?? null;
  }

  return {
    ok: true,
    data: {
      order: mapPointOrderRow((updated ?? order) as Record<string, unknown>),
      snapToken: snap.token,
      redirectUrl: snap.redirectUrl,
      environment: snap.environment,
    },
  };
}

/**
 * Processes a signature-verified webhook event for a reseller point order (`PTS-...`).
 * Enforces strict amount verification, replay protection (`reseller_point_order_events`),
 * one-way lifecycle transitions, and idempotent `reseller_point_grant` (`rp:purchase:<orderId>`).
 */
export async function processVerifiedResellerPointWebhook(
  event: BillingWebhookEvent
): Promise<
  PointResult<{
    order: ResellerPointOrderRow;
    duplicate: boolean;
    pointsGranted: boolean;
    balancePoints?: number;
    availablePoints?: number;
    activatedReseller?: boolean;
    resellerWorkspaceId?: string;
  }>
> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: order, error: ordErr } = await db
    .from("reseller_point_orders")
    .select("*")
    .eq("order_code", event.orderCode)
    .maybeSingle();

  if (ordErr) {
    if (isMissingRelationError(ordErr)) {
      return { ok: false, status: 503, error: "Skema poin reseller belum siap." };
    }
    return { ok: false, status: 500, error: "Gagal membaca pesanan poin reseller." };
  }
  if (!order) {
    return { ok: false, status: 404, error: "Pesanan poin tidak ditemukan." };
  }

  const expectedAmount = Math.round(Number(order.price_idr ?? 0));
  if (event.status === "paid" && expectedAmount > 0) {
    if (typeof event.amountIdr !== "number" || !Number.isFinite(event.amountIdr) || event.amountIdr <= 0) {
      await db
        .from("audit_logs")
        .insert({
          actor_user_id: null,
          workspace_id: String(order.workspace_id),
          action: "reseller_point_order.amount_missing",
          target_type: "reseller_point_order",
          target_id: String(order.id),
          diff: {
            orderCode: String(order.order_code),
            expected: expectedAmount,
            received: event.amountIdr ?? null,
            eventId: event.eventId,
          },
        })
        .then(() => undefined, () => undefined);
      return {
        ok: false,
        status: 400,
        error: "Nominal pembayaran poin tidak valid atau tidak tersedia.",
      };
    }
    if (event.amountIdr < expectedAmount) {
      await db
        .from("audit_logs")
        .insert({
          actor_user_id: null,
          workspace_id: String(order.workspace_id),
          action: "reseller_point_order.amount_mismatch",
          target_type: "reseller_point_order",
          target_id: String(order.id),
          diff: {
            orderCode: String(order.order_code),
            expected: expectedAmount,
            received: event.amountIdr,
            eventId: event.eventId,
          },
        })
        .then(() => undefined, () => undefined);
      return {
        ok: false,
        status: 400,
        error: "Nominal pembayaran kurang dari total pesanan poin.",
      };
    }
    if (event.amountIdr > expectedAmount) {
      await db
        .from("audit_logs")
        .insert({
          actor_user_id: null,
          workspace_id: String(order.workspace_id),
          action: "reseller_point_order.overpayment_detected",
          target_type: "reseller_point_order",
          target_id: String(order.id),
          diff: {
            orderCode: String(order.order_code),
            expected: expectedAmount,
            received: event.amountIdr,
            overpaidBy: event.amountIdr - expectedAmount,
            eventId: event.eventId,
          },
        })
        .then(() => undefined, () => undefined);
    }
  }

  // Record webhook event idempotently (skip gracefully if migration 039 event table not applied yet)
  let isDuplicateEvent = false;
  const { error: evtErr } = await db.from("reseller_point_order_events").insert({
    order_id: order.id,
    event_id: event.eventId,
    provider: event.provider,
    status: event.status,
    amount_idr: event.amountIdr ?? null,
    payload: {
      providerRef: event.providerRef ?? null,
      paymentType: event.paymentType ?? null,
      rawTxStatus: event.rawTxStatus ?? null,
      fraudStatus: event.fraudStatus ?? null,
      statusCode: event.statusCode ?? null,
    },
  });
  if (evtErr) {
    if (evtErr.code === "23505") {
      isDuplicateEvent = true;
    } else if (!isMissingRelationError(evtErr)) {
      return { ok: false, status: 500, error: "Gagal mencatat event pembayaran poin reseller." };
    }
  }

  const currentStatus = String(order.status) as ResellerPointOrderStatus;
  const targetStatus = mapWebhookStatusToResellerOrderStatus(event.status);
  if (!targetStatus) {
    return {
      ok: true,
      data: {
        order: mapPointOrderRow(order as Record<string, unknown>),
        duplicate: isDuplicateEvent,
        pointsGranted: false,
      },
    };
  }

  // Idempotent fulfillment when target is `paid` (even if event arrived twice or admin already granted),
  // while refusing to regress a `refunded` order back to `paid`.
  if (targetStatus === "paid") {
    if (currentStatus === "refunded") {
      return {
        ok: true,
        data: {
          order: mapPointOrderRow(order as Record<string, unknown>),
          duplicate: isDuplicateEvent,
          pointsGranted: false,
        },
      };
    }

    const pointsAmount = Number(order.points_amount);
    const grantIdemKey = buildResellerPointIdempotencyKey("purchase", String(order.id));

    // Resolve or atomically create dedicated reseller workspace BEFORE `reseller_point_grant`
    // so verified payment activates self-service reseller accounts without manual admin approval.
    const targetRes = await resolveOrCreateResellerWorkspaceForOrder(db, order, grantIdemKey);
    if (!targetRes.ok) {
      return targetRes;
    }
    const {
      targetWorkspaceId: workspaceId,
      originalWorkspaceId,
      activatedReseller,
      createdResellerWorkspace,
    } = targetRes.data;

    const grantNote =
      `Pembayaran otomatis Midtrans ${String(order.package_name)} (${String(order.order_code)})`.slice(
        0,
        500
      );

    const { data: rpcData, error: rpcErr } = await db.rpc("reseller_point_grant", {
      p_workspace_id: workspaceId,
      p_points: pointsAmount,
      p_entry_type: "purchase",
      p_reference_type: "reseller_point_order",
      p_reference_id: String(order.id),
      p_idempotency_key: grantIdemKey,
      p_note: grantNote,
      p_actor_user_id: null,
      p_metadata: {
        orderCode: String(order.order_code),
        packageCode: String(order.package_code),
        priceIdr: expectedAmount,
        provider: event.provider,
        providerRef: event.providerRef ?? null,
        ...(activatedReseller ? { originalWorkspaceId, activatedReseller: true } : {}),
      },
    });

    let parsed: ReturnType<typeof parsePointRpcRow> = null;
    if (rpcErr) {
      if (rpcErr.code === "23505" || /idempotency_key/i.test(rpcErr.message ?? "")) {
        // Concurrent webhook + sync race: the winning transaction already committed the ledger entry.
        const { data: existingLed } = await db
          .from("reseller_point_ledger")
          .select("id, workspace_id, balance_after_points, reserved_after_points")
          .eq("idempotency_key", grantIdemKey)
          .maybeSingle();
        if (existingLed && String(existingLed.workspace_id) === workspaceId) {
          const { data: accNow } = await db
            .from("reseller_point_accounts")
            .select("balance_points, reserved_points")
            .eq("workspace_id", workspaceId)
            .maybeSingle();
          const bal = Number(accNow?.balance_points ?? existingLed.balance_after_points ?? 0);
          const resv = Number(accNow?.reserved_points ?? existingLed.reserved_after_points ?? 0);
          parsed = {
            ledgerId: String(existingLed.id),
            balancePoints: bal,
            reservedPoints: resv,
            availablePoints: Math.max(0, bal - resv),
            duplicate: true,
          };
        }
      }

      if (!parsed) {
        if (createdResellerWorkspace) {
          await rollbackEmptyCreatedResellerWorkspace(db, workspaceId);
        }
        const mapped = mapPointRpcError(rpcErr, "Gagal menambahkan poin dari pembayaran otomatis.");
        return { ok: false, status: mapped.status, error: mapped.error };
      }
    } else {
      parsed = parsePointRpcRow(rpcData);
    }

    if (!parsed) {
      if (createdResellerWorkspace) {
        await rollbackEmptyCreatedResellerWorkspace(db, workspaceId);
      }
      return { ok: false, status: 500, error: "Respons pemberian poin otomatis tidak valid." };
    }

    const now = new Date().toISOString();
    let updated: Record<string, unknown> | null = null;
    const updRes = await db
      .from("reseller_point_orders")
      .update({
        ...(workspaceId !== originalWorkspaceId ? { workspace_id: workspaceId } : {}),
        status: "paid",
        payment_provider: event.provider === "midtrans" ? "midtrans" : String(order.payment_provider ?? "manual"),
        payment_ref: event.providerRef ?? order.payment_ref ?? null,
        paid_at: order.paid_at ?? now,
        points_granted_at: order.points_granted_at ?? now,
        updated_at: now,
      })
      .eq("id", order.id)
      .select("*")
      .maybeSingle();

    if (updRes.error) {
      if (isMissingColumnError(updRes.error)) {
        console.warn(
          "[reseller-points] Migration 039 columns missing when marking order paid; falling back to core columns.",
          updRes.error.message
        );
        const fallbackUpd = await db
          .from("reseller_point_orders")
          .update({
            ...(workspaceId !== originalWorkspaceId ? { workspace_id: workspaceId } : {}),
            status: "paid",
            points_granted_at: order.points_granted_at ?? now,
            updated_at: now,
          })
          .eq("id", order.id)
          .select("*")
          .maybeSingle();
        if (fallbackUpd.error) {
          console.error("[reseller-points] Fallback order paid update failed:", fallbackUpd.error);
          return {
            ok: false,
            status: 500,
            error: "Poin sudah ditambahkan, tetapi gagal memperbarui status pesanan. Webhook akan diulang.",
          };
        }
        updated = (fallbackUpd.data as Record<string, unknown> | null) ?? null;
      } else {
        console.error("[reseller-points] Order paid update failed:", updRes.error);
        return {
          ok: false,
          status: 500,
          error: "Poin sudah ditambahkan, tetapi gagal memperbarui status pesanan. Webhook akan diulang.",
        };
      }
    } else {
      updated = (updRes.data as Record<string, unknown> | null) ?? null;
    }

    if (!parsed.duplicate) {
      const isLateSettlement = currentStatus === "cancelled" || currentStatus === "expired";
      await db
        .from("audit_logs")
        .insert({
          actor_user_id: null,
          workspace_id: workspaceId,
          action: activatedReseller
            ? "reseller.activated_by_payment"
            : isLateSettlement
              ? "reseller_point_order.late_settlement_after_close"
              : "reseller_point_order.paid_auto",
          target_type: "reseller_point_order",
          target_id: String(order.id),
          diff: {
            orderCode: String(order.order_code),
            previousStatus: currentStatus,
            pointsAmount,
            provider: event.provider,
            providerRef: event.providerRef ?? null,
            balancePoints: parsed.balancePoints,
            ...(activatedReseller
              ? { originalWorkspaceId, resellerWorkspaceId: workspaceId, createdResellerWorkspace }
              : {}),
          },
        })
        .then(() => undefined, () => undefined);
    }

    return {
      ok: true,
      data: {
        order: mapPointOrderRow((updated ?? order) as Record<string, unknown>),
        duplicate: isDuplicateEvent || parsed.duplicate,
        pointsGranted: !parsed.duplicate,
        balancePoints: parsed.balancePoints,
        availablePoints: parsed.availablePoints,
        ...(activatedReseller
          ? { activatedReseller: true, resellerWorkspaceId: workspaceId }
          : {}),
      },
    };
  }

  // Non-paid transitions obey one-way guards (never downgrade `paid`)
  if (!canTransitionResellerPointOrder(currentStatus, targetStatus)) {
    return {
      ok: true,
      data: {
        order: mapPointOrderRow(order as Record<string, unknown>),
        duplicate: isDuplicateEvent,
        pointsGranted: false,
      },
    };
  }

  const now = new Date().toISOString();
  let updated: Record<string, unknown> | null = null;
  const statusUpdRes = await db
    .from("reseller_point_orders")
    .update({
      status: targetStatus,
      payment_ref: event.providerRef ?? order.payment_ref ?? null,
      updated_at: now,
    })
    .eq("id", order.id)
    .eq("status", currentStatus)
    .select("*")
    .maybeSingle();

  if (statusUpdRes.error) {
    if (isMissingColumnError(statusUpdRes.error)) {
      const fallbackStatusRes = await db
        .from("reseller_point_orders")
        .update({
          status: targetStatus,
          updated_at: now,
        })
        .eq("id", order.id)
        .eq("status", currentStatus)
        .select("*")
        .maybeSingle();
      if (fallbackStatusRes.error) {
        return {
          ok: false,
          status: 500,
          error: "Gagal memperbarui status pesanan poin reseller.",
        };
      }
      updated = (fallbackStatusRes.data as Record<string, unknown> | null) ?? null;
    } else {
      return {
        ok: false,
        status: 500,
        error: "Gagal memperbarui status pesanan poin reseller.",
      };
    }
  } else {
    updated = (statusUpdRes.data as Record<string, unknown> | null) ?? null;
  }

  // Flag paid -> refunded for mandatory manual admin reconciliation (no auto-refund / no auto-clawback).
  if (currentStatus === "paid" && targetStatus === "refunded") {
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: null,
        workspace_id: String(order.workspace_id),
        action: "reseller_point_order.refund_requires_reconciliation",
        target_type: "reseller_point_order",
        target_id: String(order.id),
        diff: {
          orderCode: String(order.order_code),
          pointsAmount: Number(order.points_amount ?? 0),
          priceIdr: expectedAmount,
          provider: event.provider,
          providerRef: event.providerRef ?? null,
          eventId: event.eventId,
          requiresAdminAdjustment: true,
        },
      })
      .then(() => undefined, () => undefined);
  } else if (updated) {
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: null,
        workspace_id: String(order.workspace_id),
        action: `reseller_point_order.webhook_${targetStatus}`,
        target_type: "reseller_point_order",
        target_id: String(order.id),
        diff: {
          orderCode: String(order.order_code),
          from: currentStatus,
          to: targetStatus,
          provider: event.provider,
          providerRef: event.providerRef ?? null,
          eventId: event.eventId,
        },
      })
      .then(() => undefined, () => undefined);
  }

  return {
    ok: true,
    data: {
      order: mapPointOrderRow((updated ?? order) as Record<string, unknown>),
      duplicate: isDuplicateEvent,
      pointsGranted: false,
    },
  };
}

/**
 * Fetches authoritative transaction status directly from Midtrans server API
 * for a reseller point order and applies the verified transition & point grant.
 */
export async function syncResellerPointOrderFromMidtrans(
  auth: AuthContext,
  orderId: string
): Promise<
  PointResult<{
    order: ResellerPointOrderRow;
    pointsGranted: boolean;
    balancePoints?: number;
    availablePoints?: number;
    activatedReseller?: boolean;
    resellerWorkspaceId?: string;
  }>
> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi database server belum tersedia." };
  }

  const { data: order, error: ordErr } = await db
    .from("reseller_point_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (ordErr || !order) {
    return { ok: false, status: 404, error: "Pesanan poin tidak ditemukan." };
  }

  const access = await requireResellerOrderWorkspaceAccess(auth, String(order.workspace_id), {
    allowedRoles: ["owner", "editor", "viewer"],
    requireActive: false,
  });
  if (!access.ok) return access;

  if (order.status === "refunded") {
    return {
      ok: true,
      data: {
        order: mapPointOrderRow(order as Record<string, unknown>),
        pointsGranted: false,
      },
    };
  }

  const config = getMidtransConfig();
  const statusRes = await fetchMidtransTransactionStatus(String(order.order_code), config ?? undefined);
  if (!statusRes.ok) {
    return { ok: false, status: statusRes.status, error: statusRes.error };
  }
  if (!statusRes.found) {
    return {
      ok: true,
      data: {
        order: mapPointOrderRow(order as Record<string, unknown>),
        pointsGranted: false,
      },
    };
  }

  const payload = statusRes.payload;
  if (
    config &&
    typeof payload.signature_key === "string" &&
    typeof payload.status_code === "string" &&
    typeof payload.gross_amount === "string" &&
    typeof payload.order_id === "string"
  ) {
    const validSig = verifyMidtransSignature({
      orderId: payload.order_id,
      statusCode: payload.status_code,
      grossAmount: payload.gross_amount,
      signatureKey: payload.signature_key,
      serverKey: config.serverKey,
    });
    if (!validSig) {
      return {
        ok: false,
        status: 502,
        error: "Tanda tangan status Midtrans tidak valid.",
      };
    }
  }

  const parsed = parseIncomingWebhookEvent(payload);
  if (!parsed.ok) {
    return {
      ok: true,
      data: {
        order: mapPointOrderRow(order as Record<string, unknown>),
        pointsGranted: false,
      },
    };
  }

  if (parsed.event.orderCode !== String(order.order_code)) {
    return { ok: false, status: 502, error: "Kode pesanan dari Midtrans tidak cocok." };
  }

  const processed = await processVerifiedResellerPointWebhook(parsed.event);
  if (!processed.ok) return processed;

  return {
    ok: true,
    data: {
      order: processed.data.order,
      pointsGranted: processed.data.pointsGranted,
      balancePoints: processed.data.balancePoints,
      availablePoints: processed.data.availablePoints,
      activatedReseller: processed.data.activatedReseller,
      resellerWorkspaceId: processed.data.resellerWorkspaceId,
    },
  };
}
