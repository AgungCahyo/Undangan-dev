import "server-only";

import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import {
  DEFAULT_PACKAGES,
  PUBLICATION_DURATION_MONTHS,
  PUBLICATION_GRACE_DAYS,
  isPersonalPhotoAddonCode,
  partialEntitlementsSchema,
  type BillingCycle,
  type EntitlementsMap,
  type OrderStatus,
  type PackageCatalogItem,
  type PackageKind,
  type PartialEntitlementsMap,
  type PaymentProvider,
} from "./packages-catalog";
import { canTransitionOrderStatus, mergeEntitlements } from "./entitlements";
import { validateCustomerOrderEligibility } from "./customer-status";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";
import {
  computeRenewalWindow,
  evaluatePublicationLifecycle,
  needsRenewalInvitationSync,
} from "./publication-lifecycle";
import {
  parseIncomingWebhookEvent,
  verifyMidtransSignature,
  type BillingWebhookEvent,
} from "./webhook";
import {
  createMidtransSnapTransaction,
  fetchMidtransTransactionStatus,
  getMidtransConfig,
  isValidMidtransRedirectUrl,
  type MidtransEnvironment,
} from "./midtrans";

export interface OrderRecord {
  id: string;
  orderCode: string;
  workspaceId: string;
  invitationId: string | null;
  packageId: string;
  packageCode: string;
  packageName: string;
  amountIdr: number;
  discountIdr: number;
  finalAmountIdr: number;
  status: OrderStatus;
  paymentProvider: PaymentProvider;
  providerRef: string | null;
  paymentNote: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  snapToken?: string | null;
  snapRedirectUrl?: string | null;
  paymentEnvironment?: MidtransEnvironment | null;
  bundledAddonCodes?: string[];
}

export interface EntitlementRowSummary {
  id: string;
  workspaceId: string;
  invitationId: string | null;
  sourceType: "order" | "override" | "legacy";
  packageCode: string;
  features: PartialEntitlementsMap;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AuditLogSummary {
  id: number;
  actorUserId: string | null;
  workspaceId: string | null;
  invitationId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  diff: Record<string, unknown>;
  createdAt: string;
}

export interface PlatformInvitationRow {
  id: string;
  workspaceId: string;
  slug: string;
  title: string;
  status: "draft" | "published" | "archived" | "suspended";
  isLegacyRoot: boolean;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  updatedAt: string;
}

export interface PlatformWorkspaceRow {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  invitationCount: number;
}

export interface PlatformCustomerRow {
  id: string;
  fullName: string | null;
  role: string;
  createdAt: string;
}

export interface PlatformAdminOverview {
  schemaReady: boolean;
  stats: {
    totalInvitations: number;
    publishedInvitations: number;
    totalOrders: number;
    paidRevenueIdr: number;
    pendingOrders: number;
  };
  packages: PackageCatalogItem[];
  orders: OrderRecord[];
  invitations: PlatformInvitationRow[];
  workspaces: PlatformWorkspaceRow[];
  customers: PlatformCustomerRow[];
  entitlements: EntitlementRowSummary[];
  auditLogs: AuditLogSummary[];
}

export type BillingResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

function mapPackageRow(row: Record<string, unknown>): PackageCatalogItem {
  const code = String(row.code);
  const parsedEnt = partialEntitlementsSchema.safeParse(row.entitlements);
  const rawEnt = parsedEnt.success ? parsedEnt.data : {};
  const isActivePersonalPlan = code === "free-draft" || code === "basic" || code === "premium";
  return {
    id: String(row.id),
    code,
    name: String(row.name),
    tagline: String(row.tagline ?? ""),
    kind: (row.kind === "addon" ? "addon" : "plan") as PackageKind,
    priceIdr: Number(row.price_idr ?? 0),
    compareAtPriceIdr:
      typeof row.compare_at_price_idr === "number" && Number.isFinite(row.compare_at_price_idr)
        ? Number(row.compare_at_price_idr)
        : row.compare_at_price_idr === null
          ? null
          : undefined,
    billingCycle: (row.billing_cycle === "annual" ? "annual" : "one_time") as BillingCycle,
    entitlements: isActivePersonalPlan
      ? {
          ...rawEnt,
          backgroundMusic: true,
          premiumTemplates: true,
          syncedLyrics: true,
          miniGame: true,
        }
      : rawEnt,
    isActive: Boolean(row.is_active),
    isFeatured: Boolean(row.is_featured),
    sortOrder: Number(row.sort_order ?? 0),
    priceVersion:
      typeof row.price_version === "number" ? Number(row.price_version) : undefined,
  };
}

function extractMidtransMetadata(metadata: unknown): {
  snapToken: string | null;
  snapRedirectUrl: string | null;
  paymentEnvironment: MidtransEnvironment | null;
  createdAt: string | null;
} {
  if (!metadata || typeof metadata !== "object") {
    return { snapToken: null, snapRedirectUrl: null, paymentEnvironment: null, createdAt: null };
  }
  const midtrans = (metadata as Record<string, unknown>).midtrans;
  if (!midtrans || typeof midtrans !== "object") {
    return { snapToken: null, snapRedirectUrl: null, paymentEnvironment: null, createdAt: null };
  }
  const m = midtrans as Record<string, unknown>;
  const rawRedirect = typeof m.redirectUrl === "string" ? m.redirectUrl : null;
  const safeRedirect =
    rawRedirect && isValidMidtransRedirectUrl(rawRedirect) ? rawRedirect : null;
  const env =
    m.environment === "production" || m.environment === "sandbox" ? m.environment : null;
  return {
    snapToken: typeof m.snapToken === "string" && m.snapToken ? m.snapToken : null,
    snapRedirectUrl: safeRedirect,
    paymentEnvironment: env,
    createdAt: typeof m.createdAt === "string" && m.createdAt ? m.createdAt : null,
  };
}

function extractBundledAddonCodes(metadata: unknown): string[] {
  if (!metadata || typeof metadata !== "object") return [];
  const raw = (metadata as Record<string, unknown>).bundledAddons;
  if (!Array.isArray(raw)) return [];
  const codes: string[] = [];
  for (const item of raw) {
    if (item && typeof item === "object" && typeof (item as Record<string, unknown>).packageCode === "string") {
      codes.push(String((item as Record<string, unknown>).packageCode));
    }
  }
  return [...new Set(codes)].sort();
}

function mapOrderRow(row: Record<string, unknown>): OrderRecord {
  const snapMeta = extractMidtransMetadata(row.metadata);
  const bundledAddonCodes = extractBundledAddonCodes(row.metadata);
  return {
    id: String(row.id),
    orderCode: String(row.order_code),
    workspaceId: String(row.workspace_id),
    invitationId: row.invitation_id ? String(row.invitation_id) : null,
    packageId: String(row.package_id),
    packageCode: String(row.package_code),
    packageName: String(row.package_name),
    amountIdr: Number(row.amount_idr ?? 0),
    discountIdr: Number(row.discount_idr ?? 0),
    finalAmountIdr: Number(row.final_amount_idr ?? 0),
    status: (String(row.status) as OrderStatus) || "pending",
    paymentProvider: (String(row.payment_provider) as PaymentProvider) || "manual",
    providerRef: row.provider_ref ? String(row.provider_ref) : null,
    paymentNote: row.payment_note ? String(row.payment_note) : null,
    paidAt: row.paid_at ? String(row.paid_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    snapToken: snapMeta.snapToken,
    snapRedirectUrl: snapMeta.snapRedirectUrl,
    paymentEnvironment: snapMeta.paymentEnvironment,
    ...(bundledAddonCodes.length > 0 ? { bundledAddonCodes } : {}),
  };
}

function mapEntitlementRow(row: Record<string, unknown>): EntitlementRowSummary {
  const parsed = partialEntitlementsSchema.safeParse(row.features);
  return {
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    invitationId: row.invitation_id ? String(row.invitation_id) : null,
    sourceType: (row.source_type === "override" || row.source_type === "legacy"
      ? row.source_type
      : "order") as "order" | "override" | "legacy",
    packageCode: String(row.package_code),
    features: parsed.success ? parsed.data : {},
    expiresAt: row.expires_at ? String(row.expires_at) : null,
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  };
}

function generateOrderCode(): string {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${stamp}-${rand}`;
}

async function appendAuditLog(
  db: SupabaseClient,
  entry: {
    actorUserId: string | null;
    workspaceId?: string | null;
    invitationId?: string | null;
    action: string;
    targetType: string;
    targetId: string;
    diff?: Record<string, unknown>;
  }
) {
  await db
    .from("audit_logs")
    .insert({
      actor_user_id: entry.actorUserId,
      workspace_id: entry.workspaceId ?? null,
      invitation_id: entry.invitationId ?? null,
      action: entry.action,
      target_type: entry.targetType,
      target_id: entry.targetId,
      diff: entry.diff ?? {},
    })
    .then(() => undefined, () => undefined);
}

export async function listActivePackages(includeInactive = false): Promise<{
  packages: PackageCatalogItem[];
  fromDatabase: boolean;
}> {
  const fallbackPackages = includeInactive
    ? [...DEFAULT_PACKAGES]
    : DEFAULT_PACKAGES.filter((p) => p.isActive);

  const db = serviceClient();
  if (!db) {
    return { packages: fallbackPackages, fromDatabase: false };
  }

  let query = db.from("packages").select("*").order("sort_order", { ascending: true });
  if (!includeInactive) {
    query = query.eq("is_active", true);
  }
  const { data, error } = await query;

  if (error) {
    if (!isMissingRelationError(error)) {
      console.warn("Failed loading packages:", error.message);
    }
    return { packages: fallbackPackages, fromDatabase: false };
  }

  if (!data || data.length === 0) {
    return { packages: fallbackPackages, fromDatabase: true };
  }

  return {
    packages: data.map((row) => mapPackageRow(row as Record<string, unknown>)),
    fromDatabase: true,
  };
}

/**
 * @deprecated Prefer {@link getInvitationEntitlements} so paid grants remain strictly
 * scoped to each invitation rather than leaking across sibling invitations in a workspace.
 */
export async function getWorkspaceEntitlements(
  supabase: SupabaseClient,
  workspaceId: string,
  options?: { isLegacyRoot?: boolean }
): Promise<{
  effective: EntitlementsMap;
  grants: EntitlementRowSummary[];
  schemaReady: boolean;
}> {
  if (options?.isLegacyRoot) {
    return {
      effective: mergeEntitlements([], { isLegacyRoot: true }),
      grants: [],
      schemaReady: true,
    };
  }

  const { data, error } = await supabase
    .from("entitlements")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      effective: mergeEntitlements([]),
      grants: [],
      schemaReady: !isMissingRelationError(error),
    };
  }

  const grants = (data ?? []).map((row) => mapEntitlementRow(row as Record<string, unknown>));
  return {
    effective: mergeEntitlements(
      grants.map((g) => ({
        isActive: g.isActive,
        expiresAt: g.expiresAt,
        features: g.features,
      }))
    ),
    grants,
    schemaReady: true,
  };
}

/**
 * Resolves entitlements strictly for a single invitation so paid grants on one
 * invitation cannot leak to sibling invitations inside the same workspace.
 */
export async function getInvitationEntitlements(
  supabase: SupabaseClient,
  invitationId: string,
  workspaceId: string,
  options?: { isLegacyRoot?: boolean }
): Promise<{
  effective: EntitlementsMap;
  grants: EntitlementRowSummary[];
  schemaReady: boolean;
}> {
  if (options?.isLegacyRoot) {
    return {
      effective: mergeEntitlements([], { isLegacyRoot: true }),
      grants: [],
      schemaReady: true,
    };
  }

  const { data, error } = await supabase
    .from("entitlements")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("invitation_id", invitationId)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      effective: mergeEntitlements([]),
      grants: [],
      schemaReady: !isMissingRelationError(error),
    };
  }

  const grants = (data ?? []).map((row) => mapEntitlementRow(row as Record<string, unknown>));
  return {
    effective: mergeEntitlements(
      grants.map((g) => ({
        isActive: g.isActive,
        expiresAt: g.expiresAt,
        features: g.features,
      }))
    ),
    grants,
    schemaReady: true,
  };
}

export async function listWorkspaceOrders(
  supabase: SupabaseClient,
  workspaceId: string
): Promise<{ orders: OrderRecord[]; schemaReady: boolean }> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return { orders: [], schemaReady: !isMissingRelationError(error) };
  }

  return {
    orders: (data ?? []).map((row) => mapOrderRow(row as Record<string, unknown>)),
    schemaReady: true,
  };
}

const SNAP_TOKEN_MAX_AGE_MS = 22 * 60 * 60 * 1000;
const inFlightOrderCreations = new Map<string, Promise<unknown>>();

export async function createWorkspaceOrder(
  auth: AuthContext,
  input: {
    workspaceId: string;
    packageCode: string;
    addonPackageCodes?: readonly string[];
    invitationId?: string | null;
    paymentNote?: string;
  }
): Promise<BillingResult<{ order: OrderRecord; reused: boolean }>> {
  const normalizedAddons = [...new Set((input.addonPackageCodes ?? []).map((c) => c.trim()).filter(Boolean))].sort();
  const lockKey = `${input.workspaceId}:${input.invitationId ?? "none"}:${input.packageCode}:${normalizedAddons.join(",")}`;
  const prev = inFlightOrderCreations.get(lockKey);
  if (prev) {
    await prev.catch(() => undefined);
  }
  let releaseLock!: () => void;
  const currentLock = new Promise<void>((resolve) => {
    releaseLock = resolve;
  });
  inFlightOrderCreations.set(lockKey, currentLock);
  try {
    return await createWorkspaceOrderInternal(auth, {
      ...input,
      addonPackageCodes: normalizedAddons,
    });
  } finally {
    if (inFlightOrderCreations.get(lockKey) === currentLock) {
      inFlightOrderCreations.delete(lockKey);
    }
    releaseLock();
  }
}

async function createWorkspaceOrderInternal(
  auth: AuthContext,
  input: {
    workspaceId: string;
    packageCode: string;
    addonPackageCodes?: readonly string[];
    invitationId?: string | null;
    paymentNote?: string;
  }
): Promise<BillingResult<{ order: OrderRecord; reused: boolean }>> {
  const { data: membership, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", input.workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (memErr || !membership || !["owner", "editor"].includes(String(membership.role))) {
    return { ok: false, status: 403, error: "Anda tidak memiliki izin membuat pesanan di workspace ini." };
  }

  const tenantType = await getWorkspaceTenantType(auth.supabase, input.workspaceId);
  if (isApprovedResellerTenantType(tenantType)) {
    return {
      ok: false,
      status: 403,
      error:
        "Akun reseller tidak menggunakan checkout Personal. Gunakan saldo poin reseller untuk publikasi dan add-on.",
    };
  }

  if (input.packageCode === "addon-photobooth-wall") {
    return {
      ok: false,
      status: 400,
      error:
        "Add-on lama ini sudah diarsipkan. Gunakan add-on PhotoBooth, PhotoWall, atau Bundel terbaru.",
    };
  }
  if (input.packageCode === "standard") {
    return {
      ok: false,
      status: 400,
      error: "Paket Standard sudah digantikan oleh Paket Personal.",
    };
  }
  if (input.packageCode === "premium") {
    return {
      ok: false,
      status: 400,
      error:
        "Paket Premium sudah diarsipkan dan tidak tersedia untuk pembelian baru. Publikasi baru menggunakan Paket Personal.",
    };
  }
  if (input.packageCode === "addon-custom-domain") {
    return {
      ok: false,
      status: 400,
      error:
        "Add-on Custom Domain personal sudah tidak dijual dan tidak tersedia untuk pembelian baru.",
    };
  }

  const addonCodes = [...new Set((input.addonPackageCodes ?? []).map((c) => c.trim()).filter(Boolean))].sort();
  if (addonCodes.length > 0) {
    if (input.packageCode !== "basic") {
      return {
        ok: false,
        status: 400,
        error: "Add-on gabungan hanya dapat dipilih bersamaan dengan Paket Personal.",
      };
    }
    if (addonCodes.some((c) => !isPersonalPhotoAddonCode(c))) {
      return {
        ok: false,
        status: 400,
        error: "Pilihan add-on gabungan tidak valid.",
      };
    }
    if (
      addonCodes.includes("addon-photobooth-bundle") &&
      (addonCodes.includes("addon-photobooth") || addonCodes.includes("addon-photowall"))
    ) {
      return {
        ok: false,
        status: 400,
        error:
          "Bundel PhotoBooth & PhotoWall tidak perlu digabung dengan add-on PhotoBooth atau PhotoWall satuan.",
      };
    }
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Layanan database billing belum dikonfigurasi." };
  }

  const { data: pkg, error: pkgErr } = await db
    .from("packages")
    .select("*")
    .eq("code", input.packageCode)
    .eq("is_active", true)
    .maybeSingle();

  if (pkgErr) {
    if (isMissingRelationError(pkgErr)) {
      return {
        ok: false,
        status: 503,
        error: "Skema billing belum tersedia. Jalankan migrasi 022 terlebih dahulu.",
      };
    }
    return { ok: false, status: 500, error: "Gagal membaca katalog paket." };
  }

  if (!pkg) {
    return { ok: false, status: 404, error: "Paket tidak ditemukan atau sedang tidak aktif." };
  }

  const basePriceIdr = Number(pkg.price_idr ?? 0);
  if (basePriceIdr <= 0) {
    return { ok: false, status: 400, error: "Paket gratis tidak memerlukan pesanan pembayaran." };
  }

  const bundledAddons: Array<{
    packageId: string;
    packageCode: string;
    packageName: string;
    priceIdr: number;
    entitlements: Record<string, unknown>;
  }> = [];

  if (addonCodes.length > 0) {
    const { data: addonRows, error: addonErr } = await db
      .from("packages")
      .select("*")
      .in("code", addonCodes)
      .eq("is_active", true);

    if (addonErr) {
      return { ok: false, status: 500, error: "Gagal membaca katalog add-on." };
    }
    const foundByCode = new Map(
      (addonRows ?? []).map((row) => [String(row.code), row as Record<string, unknown>])
    );
    for (const code of addonCodes) {
      const row = foundByCode.get(code);
      if (!row || Number(row.price_idr ?? 0) <= 0) {
        return {
          ok: false,
          status: 404,
          error: `Add-on ${code} tidak ditemukan atau sedang tidak aktif.`,
        };
      }
      bundledAddons.push({
        packageId: String(row.id),
        packageCode: String(row.code),
        packageName: String(row.name),
        priceIdr: Number(row.price_idr ?? 0),
        entitlements:
          row.entitlements && typeof row.entitlements === "object"
            ? (row.entitlements as Record<string, unknown>)
            : {},
      });
    }
  }

  const addonsTotalIdr = bundledAddons.reduce((sum, a) => sum + a.priceIdr, 0);
  const totalAmountIdr = basePriceIdr + addonsTotalIdr;
  const combinedPackageName =
    bundledAddons.length > 0
      ? `${String(pkg.name)} + ${bundledAddons.map((a) => a.packageName).join(" & ")}`
      : String(pkg.name);

  if (!input.invitationId) {
    return {
      ok: false,
      status: 400,
      error: "Pilih undangan yang akan diaktifkan untuk pesanan paket berbayar ini.",
    };
  }

  const { data: inv } = await db
    .from("invitations")
    .select("id, workspace_id, status, is_legacy_root")
    .eq("id", input.invitationId)
    .maybeSingle();
  if (!inv || inv.workspace_id !== input.workspaceId) {
    return { ok: false, status: 400, error: "Undangan tidak sesuai dengan akun aktif." };
  }

  const [{ data: existingOrderRows }, entRes] = await Promise.all([
    db
      .from("orders")
      .select("*")
      .eq("workspace_id", input.workspaceId)
      .eq("invitation_id", input.invitationId)
      .order("created_at", { ascending: false })
      .limit(30),
    getInvitationEntitlements(db, input.invitationId, input.workspaceId, {
      isLegacyRoot: Boolean(inv.is_legacy_root),
    }),
  ]);

  const mappedExistingOrders = (existingOrderRows ?? []).map((row) =>
    mapOrderRow(row as Record<string, unknown>)
  );

  const eligibility = validateCustomerOrderEligibility({
    packageCode: String(pkg.code),
    packageKind: pkg.kind === "addon" ? "addon" : "plan",
    addonPackageCodes: addonCodes,
    invitationId: input.invitationId,
    invitationStatus: (String(inv.status) as "draft" | "published" | "archived" | "suspended") || "draft",
    isLegacyRoot: Boolean(inv.is_legacy_root),
    entitlements: entRes.effective,
    orders: mappedExistingOrders,
  });

  if (!eligibility.allowed) {
    return { ok: false, status: eligibility.status, error: eligibility.error };
  }

  if (eligibility.reusePendingOrder) {
    const reusedOrder = mappedExistingOrders.find(
      (o) => o.id === eligibility.reusePendingOrder!.id
    );
    if (reusedOrder) {
      return { ok: true, data: { order: reusedOrder, reused: true } };
    }
  }

  const orderCode = generateOrderCode();
  const orderMetadata =
    bundledAddons.length > 0
      ? {
          bundledAddons: bundledAddons.map((a) => ({
            packageId: a.packageId,
            packageCode: a.packageCode,
            packageName: a.packageName,
            priceIdr: a.priceIdr,
            entitlements: a.entitlements,
          })),
        }
      : {};

  // Prefer atomic PostgreSQL RPC (`create_personal_order_atomic`, migration 052)
  // which acquires a transaction-scoped advisory lock per invitation across instances.
  const atomicRes =
    typeof db.rpc === "function"
      ? await db.rpc("create_personal_order_atomic", {
          p_order_code: orderCode,
          p_workspace_id: input.workspaceId,
          p_invitation_id: input.invitationId,
          p_package_id: pkg.id,
          p_package_code: pkg.code,
          p_package_kind: pkg.kind === "addon" ? "addon" : "plan",
          p_package_name: combinedPackageName,
          p_amount_idr: totalAmountIdr,
          p_payment_note: input.paymentNote?.trim().slice(0, 300) || null,
          p_metadata: orderMetadata,
          p_created_by: auth.user.id,
          p_addon_codes: addonCodes,
          p_reuse_window_hr: 20,
        })
      : { data: null, error: { code: "42883", message: "rpc unavailable" } };
  const { data: atomicData, error: atomicErr } = atomicRes;

  if (!atomicErr && atomicData) {
    const row = (Array.isArray(atomicData) ? atomicData[0] : atomicData) as {
      order_row?: Record<string, unknown>;
      reused?: boolean;
    } | null;
    if (row?.order_row && typeof row.order_row === "object") {
      const mapped = mapOrderRow(row.order_row);
      const reused = Boolean(row.reused);
      if (!reused) {
        await appendAuditLog(db, {
          actorUserId: auth.user.id,
          workspaceId: input.workspaceId,
          invitationId: input.invitationId ?? null,
          action: "order.created",
          targetType: "order",
          targetId: mapped.id,
          diff: {
            orderCode: mapped.orderCode,
            packageCode: pkg.code,
            bundledAddonCodes: addonCodes,
            finalAmountIdr: totalAmountIdr,
          },
        });
      }
      return { ok: true, data: { order: mapped, reused } };
    }
  }

  if (atomicErr && isMissingRpcError(atomicErr)) {
    if (typeof db.rpc === "function") {
      console.warn("[billing/create_personal_order_atomic] RPC unavailable, falling back to non-atomic insert", {
        code: atomicErr.code,
        message: atomicErr.message,
      });
    }
  } else if (atomicErr) {
    const mappedErr = mapPersonalOrderRpcError(atomicErr);
    if (mappedErr) return { ok: false, status: mappedErr.status, error: mappedErr.error };
    console.error("[billing/create_personal_order_atomic] RPC failed", {
      code: atomicErr.code,
      message: atomicErr.message,
      invitationId: input.invitationId,
      packageCode: pkg.code,
    });
    return { ok: false, status: 500, error: "Gagal membuat pesanan pembayaran." };
  }

  // Fallback for pre-migration-052 environments (uses shared validation + pending overlap guard).
  const { data: created, error: insErr } = await db
    .from("orders")
    .insert({
      order_code: orderCode,
      workspace_id: input.workspaceId,
      invitation_id: input.invitationId ?? null,
      package_id: pkg.id,
      package_code: pkg.code,
      package_name: combinedPackageName,
      amount_idr: totalAmountIdr,
      discount_idr: 0,
      final_amount_idr: totalAmountIdr,
      status: "pending",
      payment_provider: "manual",
      payment_note: input.paymentNote?.trim().slice(0, 300) || null,
      metadata: orderMetadata,
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (insErr || !created) {
    return { ok: false, status: 500, error: "Gagal membuat pesanan pembayaran." };
  }

  await appendAuditLog(db, {
    actorUserId: auth.user.id,
    workspaceId: input.workspaceId,
    invitationId: input.invitationId ?? null,
    action: "order.created",
    targetType: "order",
    targetId: String(created.id),
    diff: {
      orderCode,
      packageCode: pkg.code,
      bundledAddonCodes: addonCodes,
      finalAmountIdr: totalAmountIdr,
    },
  });

  return {
    ok: true,
    data: { order: mapOrderRow(created as Record<string, unknown>), reused: false },
  };
}

function isMissingRpcError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === "42883" ||
    err.code === "PGRST202" ||
    /could not find the function/i.test(err.message ?? "")
  );
}

function mapPersonalOrderRpcError(
  err: { message?: string } | null | undefined
): { status: number; error: string } | null {
  const msg = err?.message ?? "";
  if (msg.includes("INVITATION_WORKSPACE_MISMATCH")) {
    return { status: 400, error: "Undangan tidak sesuai dengan akun aktif." };
  }
  if (msg.includes("INVITATION_ARCHIVED")) {
    return {
      status: 400,
      error:
        "Undangan yang diarsipkan tidak dapat dibuatkan pesanan baru. Buka kembali undangan dari arsip terlebih dahulu.",
    };
  }
  if (msg.includes("INVITATION_SUSPENDED")) {
    return {
      status: 400,
      error: "Undangan ini sedang ditangguhkan sehingga tidak dapat dibuatkan pesanan baru.",
    };
  }
  if (msg.includes("ALREADY_HAS_PREMIUM")) {
    return { status: 409, error: "Undangan ini sudah menggunakan paket Premium aktif." };
  }
  if (msg.includes("ALREADY_HAS_BASIC")) {
    return { status: 409, error: "Undangan ini sudah memiliki Paket Personal aktif." };
  }
  if (msg.includes("RENEWAL_NOT_ELIGIBLE")) {
    return {
      status: 400,
      error:
        "Perpanjangan masa aktif hanya tersedia untuk undangan yang sudah diterbitkan atau memiliki paket aktif.",
    };
  }
  if (msg.includes("ALREADY_HAS_BOTH_PHOTO_ADDONS")) {
    return { status: 409, error: "Fitur PhotoBooth dan PhotoWall sudah aktif untuk undangan ini." };
  }
  if (msg.includes("PARTIAL_BUNDLE_PHOTOBOOTH")) {
    return {
      status: 409,
      error:
        "Fitur PhotoBooth sudah aktif pada undangan ini. Pilih add-on PhotoWall satuan agar tidak membayar ganda.",
    };
  }
  if (msg.includes("PARTIAL_BUNDLE_PHOTOWALL")) {
    return {
      status: 409,
      error:
        "Fitur PhotoWall sudah aktif pada undangan ini. Pilih add-on PhotoBooth satuan agar tidak membayar ganda.",
    };
  }
  if (msg.includes("ALREADY_HAS_PHOTOBOOTH")) {
    return { status: 409, error: "Fitur PhotoBooth sudah aktif untuk undangan ini." };
  }
  if (msg.includes("ALREADY_HAS_PHOTOWALL")) {
    return { status: 409, error: "Fitur PhotoWall sudah aktif untuk undangan ini." };
  }
  const overlapMatch = msg.match(/PENDING_OVERLAPPING_PHOTO_ADDON:([A-Za-z0-9_-]+)/);
  if (overlapMatch) {
    return {
      status: 409,
      error: `Masih ada pesanan add-on foto yang menunggu pembayaran (${overlapMatch[1]}). Selesaikan atau tunggu kedaluwarsa sebelum membuat pesanan baru.`,
    };
  }
  return null;
}

function mergeRawEntitlementFeatures(
  base: Record<string, unknown>,
  extras: readonly Record<string, unknown>[]
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base };
  for (const extra of extras) {
    for (const [k, v] of Object.entries(extra)) {
      if (typeof v === "boolean") {
        result[k] = Boolean(result[k]) || v;
      } else if (typeof v === "number") {
        const prev = typeof result[k] === "number" ? Number(result[k]) : 0;
        result[k] = Math.max(prev, v);
      } else if (v === null && result[k] === undefined) {
        result[k] = null;
      }
    }
  }
  return result;
}

export async function grantEntitlementForOrder(
  db: SupabaseClient,
  order: Record<string, unknown>,
  actorUserId: string | null
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: pkg } = await db
    .from("packages")
    .select("kind, entitlements, billing_cycle")
    .eq("id", order.package_id)
    .maybeSingle();

  const meta =
    order.metadata && typeof order.metadata === "object"
      ? (order.metadata as Record<string, unknown>)
      : {};
  const bundledRaw = Array.isArray(meta.bundledAddons) ? meta.bundledAddons : [];
  const bundledFeatures = bundledRaw
    .map((item) =>
      item && typeof item === "object" && (item as Record<string, unknown>).entitlements
        ? ((item as Record<string, unknown>).entitlements as Record<string, unknown>)
        : null
    )
    .filter((f): f is Record<string, unknown> => f !== null);

  const baseFeatures =
    pkg?.entitlements && typeof pkg.entitlements === "object"
      ? (pkg.entitlements as Record<string, unknown>)
      : {};
  const combinedFeatures = mergeRawEntitlementFeatures(baseFeatures, bundledFeatures);

  // OD-03: Publication plans (`kind === 'plan'`) start their 12-month clock at FIRST
  // successful publication (not at payment time). Annual add-ons (e.g. custom domain)
  // still carry a 365-day expiry from payment.
  const isAnnualAddon = pkg?.kind === "addon" && pkg?.billing_cycle === "annual";
  const expiresAt = isAnnualAddon
    ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const payload = {
    workspace_id: order.workspace_id,
    invitation_id: order.invitation_id ?? null,
    source_type: "order",
    source_order_id: order.id,
    package_code: order.package_code,
    features: combinedFeatures,
    expires_at: expiresAt,
    is_active: true,
    granted_by: actorUserId,
    updated_at: new Date().toISOString(),
  };

  const { error: upsertErr } = await db
    .from("entitlements")
    .upsert(payload, { onConflict: "source_order_id" });

  if (!upsertErr) {
    if (combinedFeatures.photoBooth === true && order.invitation_id) {
      await enablePhotoBoothFeatureAfterPurchase(db, String(order.invitation_id));
    }
    return { ok: true };
  }

  // Legacy partial unique index (`WHERE source_order_id IS NOT NULL`) cannot match
  // PostgREST ON CONFLICT (42P10). Degrade cleanly to select + update/insert.
  const isConflictTargetErr =
    upsertErr.code === "42P10" ||
    /no unique or exclusion constraint/i.test(upsertErr.message ?? "");

  if (!isConflictTargetErr) {
    if (upsertErr.code === "23505" && /entitlements_active_photo(booth|wall)_uniq/i.test(upsertErr.message ?? "")) {
      await appendAuditLog(db, {
        actorUserId,
        workspaceId: String(order.workspace_id),
        invitationId: order.invitation_id ? String(order.invitation_id) : null,
        action: "order.duplicate_photo_addon_conflict",
        targetType: "order",
        targetId: String(order.id),
        diff: { packageCode: order.package_code, message: upsertErr.message },
      });
      return {
        ok: false,
        error: "Add-on PhotoBooth atau PhotoWall sudah aktif oleh pesanan lain. Perlu rekonsiliasi/refund manual.",
      };
    }
    console.error("[billing/grantEntitlementForOrder] upsert failed:", {
      orderId: order.id,
      code: upsertErr.code,
      message: upsertErr.message,
    });
    return { ok: false, error: upsertErr.message || "Gagal menyimpan entitlement pesanan." };
  }

  const { data: existing, error: selErr } = await db
    .from("entitlements")
    .select("id")
    .eq("source_order_id", order.id)
    .limit(1)
    .maybeSingle();

  if (selErr) {
    return { ok: false, error: selErr.message || "Gagal memeriksa entitlement pesanan." };
  }

  if (existing?.id) {
    const { error: updErr } = await db
      .from("entitlements")
      .update(payload)
      .eq("id", existing.id);
    if (updErr) {
      return { ok: false, error: updErr.message || "Gagal memperbarui entitlement pesanan." };
    }
    if (combinedFeatures.photoBooth === true && order.invitation_id) {
      await enablePhotoBoothFeatureAfterPurchase(db, String(order.invitation_id));
    }
    return { ok: true };
  }

  const { error: insErr } = await db.from("entitlements").insert(payload);
  if (insErr) {
    if (insErr.code === "23505" && /entitlements_active_photo(booth|wall)_uniq/i.test(insErr.message ?? "")) {
      await appendAuditLog(db, {
        actorUserId,
        workspaceId: String(order.workspace_id),
        invitationId: order.invitation_id ? String(order.invitation_id) : null,
        action: "order.duplicate_photo_addon_conflict",
        targetType: "order",
        targetId: String(order.id),
        diff: { packageCode: order.package_code, message: insErr.message },
      });
      return {
        ok: false,
        error: "Add-on PhotoBooth atau PhotoWall sudah aktif oleh pesanan lain. Perlu rekonsiliasi/refund manual.",
      };
    }
    return { ok: false, error: insErr.message || "Gagal membuat entitlement pesanan." };
  }
  if (combinedFeatures.photoBooth === true && order.invitation_id) {
    await enablePhotoBoothFeatureAfterPurchase(db, String(order.invitation_id));
  }
  return { ok: true };
}

export async function enablePhotoBoothFeatureAfterPurchase(
  db: SupabaseClient,
  invitationId: string
): Promise<void> {
  try {
    const { data: inv, error: invErr } = await db
      .from("invitations")
      .select("draft_revision_id, published_revision_id")
      .eq("id", invitationId)
      .maybeSingle();
    if (invErr || !inv) return;

    const revIds = [
      inv.draft_revision_id as string | null | undefined,
      inv.published_revision_id as string | null | undefined,
    ].filter((id): id is string => Boolean(id));
    const uniqueRevIds = [...new Set(revIds)];

    for (const revId of uniqueRevIds) {
      const { data: rev, error: revErr } = await db
        .from("invitation_revisions")
        .select("id, document")
        .eq("id", revId)
        .maybeSingle();
      if (revErr || !rev?.document || typeof rev.document !== "object") continue;
      const doc = rev.document as Record<string, unknown>;
      const prevFeatures =
        doc.features && typeof doc.features === "object"
          ? (doc.features as Record<string, unknown>)
          : {};
      if (prevFeatures.photoBooth === true) continue;
      await db
        .from("invitation_revisions")
        .update({
          document: {
            ...doc,
            features: {
              ...prevFeatures,
              photoBooth: true,
            },
          },
        })
        .eq("id", revId);
    }
  } catch {
    // Non-fatal: entitlement is already granted; user can also toggle PhotoBooth in Lihat → Ubah lagu & fitur.
  }
}

export async function createOrGetOrderSnapToken(
  auth: AuthContext,
  orderId: string,
  options?: { finishUrl?: string | null }
): Promise<
  BillingResult<{
    order: OrderRecord;
    snapToken: string;
    redirectUrl: string;
    environment: MidtransEnvironment;
    reused: boolean;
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
    return { ok: false, status: 503, error: "Layanan database billing belum dikonfigurasi." };
  }

  const { data: order, error: orderErr } = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (orderErr) {
    if (isMissingRelationError(orderErr)) {
      return { ok: false, status: 503, error: "Skema billing belum tersedia." };
    }
    return { ok: false, status: 500, error: "Gagal membaca data pesanan." };
  }
  if (!order) {
    return { ok: false, status: 404, error: "Pesanan tidak ditemukan." };
  }

  const { data: membership, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", String(order.workspace_id))
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (memErr || !membership || !["owner", "editor"].includes(String(membership.role))) {
    return {
      ok: false,
      status: 403,
      error: "Anda tidak memiliki izin membayar pesanan di workspace ini.",
    };
  }

  const tenantType = await getWorkspaceTenantType(auth.supabase, String(order.workspace_id));
  if (isApprovedResellerTenantType(tenantType)) {
    return {
      ok: false,
      status: 403,
      error:
        "Akun reseller tidak menggunakan checkout Midtrans Personal. Gunakan saldo poin reseller.",
    };
  }

  const currentStatus = String(order.status) as OrderStatus;
  if (currentStatus !== "pending") {
    return {
      ok: false,
      status: 409,
      error: `Pesanan ini berstatus "${currentStatus}" dan tidak dapat dibayar ulang.`,
    };
  }

  const existingSnap = extractMidtransMetadata(order.metadata);
  if (
    existingSnap.snapToken &&
    existingSnap.snapRedirectUrl &&
    existingSnap.paymentEnvironment === config.environment &&
    isValidMidtransRedirectUrl(existingSnap.snapRedirectUrl, config.environment)
  ) {
    const tokenCreatedMs = existingSnap.createdAt
      ? Date.parse(existingSnap.createdAt)
      : Date.parse(String(order.updated_at ?? order.created_at ?? ""));
    const tokenAgeMs = Number.isNaN(tokenCreatedMs) ? 0 : Date.now() - tokenCreatedMs;
    if (tokenAgeMs < SNAP_TOKEN_MAX_AGE_MS) {
      return {
        ok: true,
        data: {
          order: mapOrderRow(order as Record<string, unknown>),
          snapToken: existingSnap.snapToken,
          redirectUrl: existingSnap.snapRedirectUrl,
          environment: config.environment,
          reused: true,
        },
      };
    }

    const synced = await syncOrderMidtransStatus(auth, orderId);
    if (synced.ok && synced.data.order.status === "paid") {
      return {
        ok: false,
        status: 409,
        error: "Pesanan ini sudah berhasil dibayar.",
      };
    }
    return {
      ok: false,
      status: 409,
      error:
        "Sesi pembayaran Midtrans untuk pesanan ini sudah kedaluwarsa. Silakan buat pesanan baru.",
    };
  }

  const amountIdr = Number(order.final_amount_idr ?? 0);
  if (amountIdr <= 0) {
    return { ok: false, status: 400, error: "Pesanan gratis tidak memerlukan pembayaran Midtrans." };
  }

  const snapRes = await createMidtransSnapTransaction(
    {
      orderCode: String(order.order_code),
      grossAmountIdr: amountIdr,
      packageCode: String(order.package_code),
      packageName: String(order.package_name),
      customerEmail: auth.user.email ?? null,
      customerName:
        typeof auth.user.user_metadata?.full_name === "string"
          ? auth.user.user_metadata.full_name
          : null,
      finishUrl: options?.finishUrl ?? null,
    },
    config
  );

  if (!snapRes.ok) {
    if (snapRes.alreadyExists) {
      const synced = await syncOrderMidtransStatus(auth, orderId);
      if (synced.ok && synced.data.order.status === "paid") {
        return {
          ok: false,
          status: 409,
          error: "Pesanan ini sudah lunas di Midtrans dan statusnya telah diperbarui.",
        };
      }
    }
    return { ok: false, status: snapRes.status, error: snapRes.error };
  }

  const existingMeta =
    order.metadata && typeof order.metadata === "object"
      ? (order.metadata as Record<string, unknown>)
      : {};
  const nowIso = new Date().toISOString();
  const nextMeta = {
    ...existingMeta,
    midtrans: {
      snapToken: snapRes.token,
      redirectUrl: snapRes.redirectUrl,
      environment: snapRes.environment,
      createdAt: nowIso,
    },
  };

  const { data: updated, error: updErr } = await db
    .from("orders")
    .update({
      payment_provider: "midtrans",
      metadata: nextMeta,
      updated_at: nowIso,
    })
    .eq("id", order.id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (updErr) {
    return { ok: false, status: 500, error: "Gagal menyimpan sesi pembayaran Midtrans." };
  }

  await appendAuditLog(db, {
    actorUserId: auth.user.id,
    workspaceId: String(order.workspace_id),
    invitationId: order.invitation_id ? String(order.invitation_id) : null,
    action: "order.snap_created",
    targetType: "order",
    targetId: String(order.id),
    diff: {
      orderCode: String(order.order_code),
      environment: snapRes.environment,
      amountIdr,
    },
  });

  const finalOrderRow = (updated ?? {
    ...order,
    payment_provider: "midtrans",
    metadata: nextMeta,
    updated_at: nowIso,
  }) as Record<string, unknown>;

  return {
    ok: true,
    data: {
      order: mapOrderRow(finalOrderRow),
      snapToken: snapRes.token,
      redirectUrl: snapRes.redirectUrl,
      environment: snapRes.environment,
      reused: false,
    },
  };
}

export async function syncOrderMidtransStatus(
  auth: AuthContext,
  orderId: string
): Promise<
  BillingResult<{
    order: OrderRecord;
    synced: boolean;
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
    return { ok: false, status: 503, error: "Layanan database billing belum dikonfigurasi." };
  }

  const { data: order, error: orderErr } = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (orderErr) {
    if (isMissingRelationError(orderErr)) {
      return { ok: false, status: 503, error: "Skema billing belum tersedia." };
    }
    return { ok: false, status: 500, error: "Gagal membaca data pesanan." };
  }
  if (!order) {
    return { ok: false, status: 404, error: "Pesanan tidak ditemukan." };
  }

  const { data: membership, error: memErr } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", String(order.workspace_id))
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (memErr || !membership || !["owner", "editor"].includes(String(membership.role))) {
    return {
      ok: false,
      status: 403,
      error: "Anda tidak memiliki izin memeriksa pesanan di workspace ini.",
    };
  }

  const currentStatus = String(order.status) as OrderStatus;
  if (currentStatus !== "pending" && currentStatus !== "paid") {
    return {
      ok: true,
      data: {
        order: mapOrderRow(order as Record<string, unknown>),
        synced: false,
      },
    };
  }

  const statusRes = await fetchMidtransTransactionStatus(String(order.order_code), config);
  if (!statusRes.ok) {
    return { ok: false, status: statusRes.status, error: statusRes.error };
  }
  if (!statusRes.found) {
    return {
      ok: true,
      data: {
        order: mapOrderRow(order as Record<string, unknown>),
        synced: false,
      },
    };
  }

  const payload = statusRes.payload;
  if (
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
        order: mapOrderRow(order as Record<string, unknown>),
        synced: false,
      },
    };
  }

  const applyRes = await processVerifiedBillingWebhook(parsed.event);
  if (!applyRes.ok) {
    return { ok: false, status: applyRes.status, error: applyRes.error };
  }

  const { data: refreshed } = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  return {
    ok: true,
    data: {
      order: mapOrderRow((refreshed ?? order) as Record<string, unknown>),
      synced: true,
    },
  };
}

export async function processVerifiedBillingWebhook(
  event: BillingWebhookEvent
): Promise<BillingResult<{ orderCode: string; status: string; duplicate: boolean }>> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Database server belum dikonfigurasi." };
  }

  const { data: order, error: orderErr } = await db
    .from("orders")
    .select("*")
    .eq("order_code", event.orderCode)
    .maybeSingle();

  if (orderErr) {
    if (isMissingRelationError(orderErr)) {
      return { ok: false, status: 503, error: "Skema billing belum tersedia." };
    }
    return { ok: false, status: 500, error: "Gagal mencari pesanan." };
  }
  if (!order) {
    return { ok: false, status: 404, error: "Pesanan tidak ditemukan." };
  }

  const currentStatus = String(order.status) as OrderStatus;
  const eventPayload = {
    orderCode: event.orderCode,
    status: event.status,
    providerRef: event.providerRef ?? null,
    amountIdr: event.amountIdr ?? null,
    fraudStatus: event.fraudStatus ?? null,
    paymentType: event.paymentType ?? null,
    statusCode: event.statusCode ?? null,
    rawTxStatus: event.rawTxStatus ?? null,
  };

  // Acknowledge non-destructive pending notifications (including credit card capture/challenge)
  // without regressing paid orders or granting entitlements prematurely.
  if (event.status === "pending") {
    const { error: evErr } = await db.from("order_events").insert({
      order_id: order.id,
      provider: event.provider,
      provider_event_id: event.eventId,
      event_type: event.rawTxStatus ? `pending:${event.rawTxStatus}` : "pending",
      payload: eventPayload,
    });
    if (evErr) {
      if (evErr.code === "23505") {
        return {
          ok: true,
          data: { orderCode: event.orderCode, status: currentStatus, duplicate: true },
        };
      }
      return { ok: false, status: 500, error: "Gagal mencatat event pembayaran." };
    }

    if (currentStatus === "pending" && event.providerRef && !order.provider_ref) {
      await db
        .from("orders")
        .update({
          payment_provider: event.provider,
          provider_ref: event.providerRef,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .eq("status", "pending");
    }

    await appendAuditLog(db, {
      actorUserId: null,
      workspaceId: String(order.workspace_id),
      invitationId: order.invitation_id ? String(order.invitation_id) : null,
      action: "order.webhook_pending",
      targetType: "order",
      targetId: String(order.id),
      diff: {
        eventId: event.eventId,
        provider: event.provider,
        fraudStatus: event.fraudStatus ?? null,
        rawTxStatus: event.rawTxStatus ?? null,
      },
    });

    return {
      ok: true,
      data: { orderCode: event.orderCode, status: currentStatus, duplicate: false },
    };
  }

  // Record partial_refund for manual finance review without blindly revoking full entitlements.
  if (event.status === "partial_refund") {
    const { error: evErr } = await db.from("order_events").insert({
      order_id: order.id,
      provider: event.provider,
      provider_event_id: event.eventId,
      event_type: "partial_refund",
      payload: eventPayload,
    });
    if (evErr) {
      if (evErr.code === "23505") {
        return {
          ok: true,
          data: { orderCode: event.orderCode, status: currentStatus, duplicate: true },
        };
      }
      return { ok: false, status: 500, error: "Gagal mencatat event pembayaran." };
    }

    await appendAuditLog(db, {
      actorUserId: null,
      workspaceId: String(order.workspace_id),
      invitationId: order.invitation_id ? String(order.invitation_id) : null,
      action: "order.partial_refund_detected",
      targetType: "order",
      targetId: String(order.id),
      diff: {
        eventId: event.eventId,
        provider: event.provider,
        amountIdr: event.amountIdr ?? null,
      },
    });

    return {
      ok: true,
      data: { orderCode: event.orderCode, status: currentStatus, duplicate: false },
    };
  }

  if (event.status === "paid") {
    if (typeof event.amountIdr !== "number" || !Number.isFinite(event.amountIdr) || event.amountIdr <= 0) {
      await appendAuditLog(db, {
        actorUserId: null,
        workspaceId: String(order.workspace_id),
        invitationId: order.invitation_id ? String(order.invitation_id) : null,
        action: "order.amount_missing",
        targetType: "order",
        targetId: String(order.id),
        diff: { expected: Number(order.final_amount_idr ?? 0), received: event.amountIdr ?? null, eventId: event.eventId },
      });
      return { ok: false, status: 400, error: "Nominal pembayaran tidak valid atau tidak tersedia." };
    }
    const expectedAmount = Number(order.final_amount_idr ?? 0);
    if (event.amountIdr < expectedAmount) {
      await appendAuditLog(db, {
        actorUserId: null,
        workspaceId: String(order.workspace_id),
        invitationId: order.invitation_id ? String(order.invitation_id) : null,
        action: "order.amount_mismatch",
        targetType: "order",
        targetId: String(order.id),
        diff: { expected: expectedAmount, received: event.amountIdr, eventId: event.eventId },
      });
      return { ok: false, status: 400, error: "Nominal pembayaran tidak sesuai tagihan." };
    }
    if (event.amountIdr > expectedAmount) {
      await appendAuditLog(db, {
        actorUserId: null,
        workspaceId: String(order.workspace_id),
        invitationId: order.invitation_id ? String(order.invitation_id) : null,
        action: "order.overpayment_detected",
        targetType: "order",
        targetId: String(order.id),
        diff: {
          expected: expectedAmount,
          received: event.amountIdr,
          overpaidBy: event.amountIdr - expectedAmount,
          eventId: event.eventId,
        },
      });
    }
  }

  if (currentStatus !== event.status && !canTransitionOrderStatus(currentStatus, event.status)) {
    await appendAuditLog(db, {
      actorUserId: null,
      workspaceId: String(order.workspace_id),
      invitationId: order.invitation_id ? String(order.invitation_id) : null,
      action: "order.invalid_transition",
      targetType: "order",
      targetId: String(order.id),
      diff: { from: currentStatus, to: event.status, eventId: event.eventId },
    });
    return {
      ok: false,
      status: 409,
      error: `Status pesanan "${currentStatus}" tidak dapat diubah menjadi "${event.status}".`,
    };
  }

  let isDuplicateEvent = false;
  const { error: evErr } = await db.from("order_events").insert({
    order_id: order.id,
    provider: event.provider,
    provider_event_id: event.eventId,
    event_type: event.status,
    payload: eventPayload,
  });

  if (evErr) {
    if (evErr.code === "23505") {
      isDuplicateEvent = true;
    } else {
      return { ok: false, status: 500, error: "Gagal mencatat event pembayaran." };
    }
  }

  // Allow duplicate webhook retries to complete stuck status transitions or repair missing entitlements.
  if (currentStatus === event.status) {
    if (event.status === "paid") {
      const repairGrant = await grantEntitlementForOrder(db, order as Record<string, unknown>, null);
      if (!repairGrant.ok) {
        await appendAuditLog(db, {
          actorUserId: null,
          workspaceId: String(order.workspace_id),
          invitationId: order.invitation_id ? String(order.invitation_id) : null,
          action: "order.entitlement_grant_failed",
          targetType: "order",
          targetId: String(order.id),
          diff: { error: repairGrant.error, eventId: event.eventId, retry: true },
        });
        return {
          ok: false,
          status: 500,
          error: "Gagal mengaktifkan hak akses pesanan. Sistem akan mencoba ulang.",
        };
      }
      if (String(order.package_code) === "renewal-12m" && order.invitation_id) {
        const renewRes = await applyRenewalForPaidOrder(db, order as Record<string, unknown>, null);
        if (!renewRes.ok) {
          return {
            ok: false,
            status: 500,
            error: renewRes.error ?? "Gagal menerapkan perpanjangan masa aktif.",
          };
        }
      }
    }
    return {
      ok: true,
      data: { orderCode: event.orderCode, status: currentStatus, duplicate: true },
    };
  }

  const nowIso = new Date().toISOString();
  const { data: updatedOrder, error: updOrderErr } = await db
    .from("orders")
    .update({
      status: event.status,
      payment_provider: event.provider,
      provider_ref: event.providerRef ?? order.provider_ref ?? null,
      paid_at: event.status === "paid" ? order.paid_at ?? nowIso : order.paid_at,
      updated_at: nowIso,
    })
    .eq("id", order.id)
    .eq("status", currentStatus)
    .select("id")
    .maybeSingle();

  if (updOrderErr) {
    return { ok: false, status: 500, error: "Gagal memperbarui status pesanan." };
  }
  if (!updatedOrder) {
    // Another concurrent worker updated the order; if target is `paid`, still ensure entitlement exists.
    if (event.status === "paid") {
      const repairGrant = await grantEntitlementForOrder(db, order as Record<string, unknown>, null);
      if (!repairGrant.ok) {
        return {
          ok: false,
          status: 500,
          error: "Gagal memastikan hak akses pesanan yang sudah dibayar.",
        };
      }
      if (String(order.package_code) === "renewal-12m" && order.invitation_id) {
        const renewRes = await applyRenewalForPaidOrder(db, order as Record<string, unknown>, null);
        if (!renewRes.ok) {
          return {
            ok: false,
            status: 500,
            error: renewRes.error ?? "Gagal menerapkan perpanjangan masa aktif.",
          };
        }
      }
    }
    return {
      ok: true,
      data: { orderCode: event.orderCode, status: event.status, duplicate: true },
    };
  }

  if (event.status === "paid") {
    const entGrant = await grantEntitlementForOrder(db, order as Record<string, unknown>, null);
    if (!entGrant.ok) {
      await appendAuditLog(db, {
        actorUserId: null,
        workspaceId: String(order.workspace_id),
        invitationId: order.invitation_id ? String(order.invitation_id) : null,
        action: "order.entitlement_grant_failed",
        targetType: "order",
        targetId: String(order.id),
        diff: { error: entGrant.error, eventId: event.eventId },
      });
      return {
        ok: false,
        status: 500,
        error: "Pembayaran tercatat tetapi aktivasi hak akses gagal. Silakan coba ulang webhook.",
      };
    }
    if (String(order.package_code) === "renewal-12m" && order.invitation_id) {
      const renewRes = await applyRenewalForPaidOrder(db, order as Record<string, unknown>, null);
      if (!renewRes.ok) {
        await appendAuditLog(db, {
          actorUserId: null,
          workspaceId: String(order.workspace_id),
          invitationId: order.invitation_id ? String(order.invitation_id) : null,
          action: "order.renewal_apply_failed",
          targetType: "order",
          targetId: String(order.id),
          diff: { error: renewRes.error ?? "unknown", eventId: event.eventId },
        });
        return {
          ok: false,
          status: 500,
          error: renewRes.error ?? "Gagal menerapkan perpanjangan masa aktif.",
        };
      }
    }
  } else if (event.status === "refunded") {
    await db
      .from("entitlements")
      .update({ is_active: false, updated_at: nowIso })
      .eq("source_order_id", order.id);
  }

  await appendAuditLog(db, {
    actorUserId: null,
    workspaceId: String(order.workspace_id),
    invitationId: order.invitation_id ? String(order.invitation_id) : null,
    action: `order.webhook_${event.status}`,
    targetType: "order",
    targetId: String(order.id),
    diff: { eventId: event.eventId, provider: event.provider, retriedEvent: isDuplicateEvent },
  });

  return {
    ok: true,
    data: { orderCode: event.orderCode, status: event.status, duplicate: isDuplicateEvent },
  };
}

export async function getPlatformAdminOverview(): Promise<BillingResult<PlatformAdminOverview>> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi service role server belum tersedia." };
  }

  const pkgRes = await listActivePackages(true);
  const { data: invData, error: invErr } = await db
    .from("invitations")
    .select("id, workspace_id, slug, title, status, is_legacy_root, custom_domain, updated_at")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (invErr && !isMissingRelationError(invErr)) {
    return { ok: false, status: 500, error: "Gagal memuat daftar undangan." };
  }

  const { data: ordersData, error: ordErr } = await db
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  const billingReady = !ordErr || !isMissingRelationError(ordErr);

  const [wsRes, profRes, entRes, logsRes, orderStatsRes] = await Promise.all([
    db
      .from("workspaces")
      .select("id, name, slug, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("profiles")
      .select("id, full_name, platform_role, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("entitlements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("audit_logs")
      .select("id, actor_user_id, workspace_id, invitation_id, action, target_type, target_id, diff, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    billingReady
      ? db.from("orders").select("status, final_amount_idr").limit(5000)
      : Promise.resolve({ data: null, error: null }),
  ]);

  const invitations: PlatformInvitationRow[] = (invData ?? []).map((row) => ({
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    slug: String(row.slug),
    title: String(row.title),
    status: row.status as PlatformInvitationRow["status"],
    isLegacyRoot: Boolean(row.is_legacy_root),
    customDomain: row.custom_domain ? String(row.custom_domain) : null,
    customDomainVerifiedAt: null,
    updatedAt: String(row.updated_at),
  }));

  const invCountByWorkspace = new Map<string, number>();
  for (const inv of invitations) {
    invCountByWorkspace.set(inv.workspaceId, (invCountByWorkspace.get(inv.workspaceId) ?? 0) + 1);
  }

  const workspaces: PlatformWorkspaceRow[] = wsRes.error
    ? []
    : (wsRes.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name ?? ""),
        slug: String(row.slug ?? ""),
        createdAt: String(row.created_at),
        invitationCount: invCountByWorkspace.get(String(row.id)) ?? 0,
      }));

  const customers: PlatformCustomerRow[] = profRes.error
    ? []
    : (profRes.data ?? []).map((row) => ({
        id: String(row.id),
        fullName: row.full_name ? String(row.full_name) : null,
        role: row.platform_role ? String(row.platform_role) : "user",
        createdAt: String(row.created_at),
      }));

  const entitlements: EntitlementRowSummary[] =
    entRes.error || isMissingRelationError(entRes.error)
      ? []
      : (entRes.data ?? []).map((row) => mapEntitlementRow(row as Record<string, unknown>));

  const orders: OrderRecord[] = billingReady
    ? (ordersData ?? []).map((row) => mapOrderRow(row as Record<string, unknown>))
    : [];

  const auditLogs: AuditLogSummary[] = (logsRes.data ?? []).map((row) => ({
    id: Number(row.id),
    actorUserId: row.actor_user_id ? String(row.actor_user_id) : null,
    workspaceId: row.workspace_id ? String(row.workspace_id) : null,
    invitationId: row.invitation_id ? String(row.invitation_id) : null,
    action: String(row.action),
    targetType: String(row.target_type),
    targetId: String(row.target_id),
    diff: (row.diff && typeof row.diff === "object" ? row.diff : {}) as Record<string, unknown>,
    createdAt: String(row.created_at),
  }));

  const allOrderStats =
    billingReady && !orderStatsRes.error && Array.isArray(orderStatsRes.data)
      ? orderStatsRes.data
      : (ordersData ?? []);

  const paidRevenueIdr = allOrderStats
    .filter((o) => String(o.status) === "paid")
    .reduce((sum, o) => sum + Number(o.final_amount_idr ?? 0), 0);

  return {
    ok: true,
    data: {
      schemaReady: billingReady && pkgRes.fromDatabase,
      stats: {
        totalInvitations: invitations.length,
        publishedInvitations: invitations.filter((i) => i.status === "published").length,
        totalOrders: allOrderStats.length,
        paidRevenueIdr,
        pendingOrders: allOrderStats.filter((o) => String(o.status) === "pending").length,
      },
      packages: pkgRes.packages,
      orders,
      invitations,
      workspaces,
      customers,
      entitlements,
      auditLogs,
    },
  };
}

export async function platformAdminTransitionOrder(
  actorUserId: string,
  orderId: string,
  action: "mark_paid" | "mark_refunded" | "mark_expired",
  note?: string
): Promise<BillingResult<OrderRecord>> {
  const db = serviceClient();
  if (!db) return { ok: false, status: 503, error: "Database server belum dikonfigurasi." };

  const { data: order, error } = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (error || !order) {
    return { ok: false, status: 404, error: "Pesanan tidak ditemukan." };
  }

  const currentStatus = String(order.status) as OrderStatus;
  const nextStatus: OrderStatus =
    action === "mark_paid" ? "paid" : action === "mark_refunded" ? "refunded" : "expired";
  const isPaidRepair = currentStatus === "paid" && nextStatus === "paid";
  if (!isPaidRepair && !canTransitionOrderStatus(currentStatus, nextStatus)) {
    return {
      ok: false,
      status: 409,
      error: `Status pesanan "${currentStatus}" tidak dapat diubah menjadi "${nextStatus}".`,
    };
  }
  const nowIso = new Date().toISOString();

  const { data: updated, error: updErr } = isPaidRepair
    ? { data: order, error: null }
    : await db
        .from("orders")
        .update({
          status: nextStatus,
          paid_at: nextStatus === "paid" ? order.paid_at ?? nowIso : order.paid_at,
          verified_by: actorUserId,
          payment_note: note?.trim().slice(0, 300) || order.payment_note || null,
          updated_at: nowIso,
        })
        .eq("id", orderId)
        .select("*")
        .single();

  if (updErr || !updated) {
    return { ok: false, status: 500, error: "Gagal memperbarui status pesanan." };
  }

  if (nextStatus === "paid") {
    const entGrant = await grantEntitlementForOrder(db, updated as Record<string, unknown>, actorUserId);
    if (!entGrant.ok) {
      await appendAuditLog(db, {
        actorUserId,
        workspaceId: String(updated.workspace_id),
        invitationId: updated.invitation_id ? String(updated.invitation_id) : null,
        action: "platform_admin.entitlement_grant_failed",
        targetType: "order",
        targetId: orderId,
        diff: { error: entGrant.error, repair: isPaidRepair },
      });
      return {
        ok: false,
        status: 500,
        error: "Status pesanan diubah menjadi lunas, tetapi gagal mengaktifkan hak akses paket.",
      };
    }
    if (String(updated.package_code) === "renewal-12m" && updated.invitation_id) {
      const renewRes = await applyRenewalForPaidOrder(db, updated as Record<string, unknown>, actorUserId);
      if (!renewRes.ok) {
        return {
          ok: false,
          status: 500,
          error: renewRes.error ?? "Gagal menerapkan perpanjangan masa aktif.",
        };
      }
    }
  } else if (nextStatus === "refunded") {
    await db
      .from("entitlements")
      .update({ is_active: false, updated_at: nowIso })
      .eq("source_order_id", orderId);
  }

  await appendAuditLog(db, {
    actorUserId,
    workspaceId: String(updated.workspace_id),
    invitationId: updated.invitation_id ? String(updated.invitation_id) : null,
    action: `platform_admin.order_${nextStatus}`,
    targetType: "order",
    targetId: orderId,
    diff: { from: order.status, to: nextStatus, note: note ?? null },
  });

  return { ok: true, data: mapOrderRow(updated as Record<string, unknown>) };
}

export async function platformAdminUpdatePackage(
  actorUserId: string,
  code: string,
  patch: {
    name?: string;
    priceIdr?: number;
    compareAtPriceIdr?: number | null;
    isActive?: boolean;
    tagline?: string;
  }
): Promise<BillingResult<PackageCatalogItem>> {
  const db = serviceClient();
  if (!db) return { ok: false, status: 503, error: "Database server belum dikonfigurasi." };

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof patch.name === "string") updates.name = patch.name.trim();
  if (typeof patch.tagline === "string") updates.tagline = patch.tagline.trim();
  if (typeof patch.priceIdr === "number") updates.price_idr = Math.round(patch.priceIdr);
  if (patch.compareAtPriceIdr === null) {
    updates.compare_at_price_idr = null;
  } else if (typeof patch.compareAtPriceIdr === "number" && Number.isFinite(patch.compareAtPriceIdr)) {
    updates.compare_at_price_idr = Math.round(patch.compareAtPriceIdr);
  }
  if (typeof patch.isActive === "boolean") updates.is_active = patch.isActive;

  let { data: updated, error } = await db
    .from("packages")
    .update(updates)
    .eq("code", code)
    .select("*")
    .single();

  if (
    error &&
    "compare_at_price_idr" in updates &&
    (error.code === "42703" || /compare_at_price_idr/i.test(error.message ?? ""))
  ) {
    const { compare_at_price_idr: _ignored, ...fallbackUpdates } = updates;
    void _ignored;
    ({ data: updated, error } = await db
      .from("packages")
      .update(fallbackUpdates)
      .eq("code", code)
      .select("*")
      .single());
  }

  if (error || !updated) {
    return { ok: false, status: 404, error: "Paket tidak ditemukan atau skema belum siap." };
  }

  await appendAuditLog(db, {
    actorUserId,
    action: "platform_admin.package_updated",
    targetType: "package",
    targetId: code,
    diff: updates,
  });

  return { ok: true, data: mapPackageRow(updated as Record<string, unknown>) };
}

export async function platformAdminManageInvitation(
  actorUserId: string,
  invitationId: string,
  action: "suspend" | "restore_draft" | "grant_premium"
): Promise<BillingResult<{ id: string; status: string }>> {
  const db = serviceClient();
  if (!db) return { ok: false, status: 503, error: "Database server belum dikonfigurasi." };

  const { data: inv, error } = await db
    .from("invitations")
    .select("id, workspace_id, status, is_legacy_root")
    .eq("id", invitationId)
    .maybeSingle();

  if (error || !inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan." };
  }

  if (inv.is_legacy_root && action === "suspend") {
    return { ok: false, status: 400, error: "Undangan utama produksi tidak dapat ditangguhkan." };
  }

  if (action === "grant_premium") {
    const { data: premPkg } = await db
      .from("packages")
      .select("code, entitlements")
      .eq("code", "premium")
      .maybeSingle();

    const { error: entInsErr } = await db.from("entitlements").insert({
      workspace_id: inv.workspace_id,
      invitation_id: inv.id,
      source_type: "override",
      package_code: premPkg?.code ?? "premium",
      features: premPkg?.entitlements ?? {
        maxInvitations: 1,
        maxGuests: null,
        maxStorageMb: 1000,
        canPublish: true,
        photoBooth: false,
        photoWall: false,
        whatsappBlast: false,
        removeBranding: true,
        premiumTemplates: true,
        customDomain: false,
        backgroundMusic: true,
        syncedLyrics: true,
        miniGame: true,
      },
      is_active: true,
      granted_by: actorUserId,
    });

    if (entInsErr) {
      return { ok: false, status: 500, error: "Gagal memberikan akses Premium untuk undangan ini." };
    }

    await appendAuditLog(db, {
      actorUserId,
      workspaceId: String(inv.workspace_id),
      invitationId,
      action: "platform_admin.entitlement_override",
      targetType: "invitation",
      targetId: invitationId,
      diff: { packageCode: "premium" },
    });

    return { ok: true, data: { id: invitationId, status: String(inv.status) } };
  }

  const nextStatus = action === "suspend" ? "suspended" : "draft";
  const { error: updErr } = await db
    .from("invitations")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", invitationId);

  if (updErr) {
    return { ok: false, status: 500, error: "Gagal memperbarui status undangan." };
  }

  await appendAuditLog(db, {
    actorUserId,
    workspaceId: String(inv.workspace_id),
    invitationId,
    action: `platform_admin.invitation_${nextStatus}`,
    targetType: "invitation",
    targetId: invitationId,
    diff: { from: inv.status, to: nextStatus },
  });

  return { ok: true, data: { id: invitationId, status: nextStatus } };
}

async function applyRenewalForPaidOrder(
  db: SupabaseClient,
  order: Record<string, unknown>,
  actorUserId: string | null
): Promise<{ ok: boolean; error?: string }> {
  const invitationId = order.invitation_id ? String(order.invitation_id) : null;
  const workspaceId = String(order.workspace_id);
  const orderId = String(order.id);
  if (!invitationId) return { ok: true };

  // Prefer atomic PostgreSQL RPC (`apply_personal_renewal_atomic`, migration 052)
  // which takes a `FOR UPDATE` row lock on `invitations` to eliminate lost updates.
  const atomicRenewRes =
    typeof db.rpc === "function"
      ? await db.rpc("apply_personal_renewal_atomic", {
          p_invitation_id: invitationId,
          p_workspace_id: workspaceId,
          p_order_id: orderId,
          p_actor_user_id: actorUserId,
          p_duration_months: PUBLICATION_DURATION_MONTHS,
          p_grace_days: PUBLICATION_GRACE_DAYS,
        })
      : { data: null, error: { code: "42883", message: "rpc unavailable" } };
  const { data: rpcData, error: rpcErr } = atomicRenewRes;

  if (!rpcErr && rpcData) {
    const row = (Array.isArray(rpcData) ? rpcData[0] : rpcData) as {
      applied?: boolean;
      duplicate?: boolean;
      recovered?: boolean;
      starts_at?: string;
      ends_at?: string;
      grace_ends_at?: string;
      renewal_count?: number;
    } | null;

    if (row && typeof row.applied === "boolean") {
      if (row.applied) {
        await appendAuditLog(db, {
          actorUserId,
          workspaceId,
          invitationId,
          action: row.recovered ? "invitation.renewal_sync_recovered" : "invitation.renewed",
          targetType: "invitation",
          targetId: invitationId,
          diff: {
            orderId,
            startsAt: row.starts_at ?? null,
            endsAt: row.ends_at ?? null,
            graceEndsAt: row.grace_ends_at ?? null,
            renewalCount: Number(row.renewal_count ?? 0),
            atomic: true,
            ...(row.recovered ? { recoveredFromPeriod: true } : {}),
          },
        });
      }
      return { ok: true };
    }
  }

  if (rpcErr && isMissingRpcError(rpcErr)) {
    if (typeof db.rpc === "function") {
      console.warn("[billing/apply_personal_renewal_atomic] RPC unavailable, falling back to optimistic retry loop", {
        code: rpcErr.code,
        message: rpcErr.message,
      });
    }
  } else if (rpcErr) {
    console.error("[billing/apply_personal_renewal_atomic] RPC failed", {
      code: rpcErr.code,
      message: rpcErr.message,
      orderId,
      invitationId,
    });
    return { ok: false, error: "Gagal menerapkan perpanjangan masa aktif secara atomik." };
  }

  // Fallback for pre-migration-052 environments: retry loop with optimistic concurrency lock
  // on `invitations.expires_at` so concurrent renewals never overwrite each other silently.
  const MAX_OPTIMISTIC_ATTEMPTS = 3;
  for (let attempt = 1; attempt <= MAX_OPTIMISTIC_ATTEMPTS; attempt++) {
    const { data: inv, error: invErr } = await db
      .from("invitations")
      .select("id, workspace_id, status, expires_at, grace_ends_at, renewal_count")
      .eq("id", invitationId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (invErr) {
      return { ok: false, error: "Gagal membaca data undangan untuk perpanjangan." };
    }
    if (!inv) {
      return { ok: false, error: "Undangan untuk perpanjangan tidak ditemukan." };
    }

    const originalExpiresAt = inv.expires_at ? String(inv.expires_at) : null;
    let window = computeRenewalWindow(originalExpiresAt, new Date());
    let isRetryRecovery = false;

    // Idempotency guard via unique index `inv_pub_periods_source_order_uniq`
    const { error: periodErr } = await db.from("invitation_publication_periods").insert({
      invitation_id: invitationId,
      workspace_id: workspaceId,
      period_type: "renewal",
      source_order_id: orderId,
      starts_at: window.startsAt,
      ends_at: window.endsAt,
      grace_ends_at: window.graceEndsAt,
      created_by: actorUserId,
    });

    if (periodErr && periodErr.code === "23505") {
      const { data: existingPeriod, error: existingErr } = await db
        .from("invitation_publication_periods")
        .select("starts_at, ends_at, grace_ends_at")
        .eq("source_order_id", orderId)
        .eq("invitation_id", invitationId)
        .maybeSingle();

      if (existingErr || !existingPeriod?.ends_at) {
        return {
          ok: false,
          error: "Gagal memverifikasi periode perpanjangan yang sudah tercatat.",
        };
      }

      const periodEndsAt = String(existingPeriod.ends_at);
      const periodGraceEndsAt = existingPeriod.grace_ends_at
        ? String(existingPeriod.grace_ends_at)
        : null;

      if (
        !needsRenewalInvitationSync({
          currentStatus: String(inv.status),
          currentExpiresAt: originalExpiresAt,
          currentGraceEndsAt: inv.grace_ends_at ? String(inv.grace_ends_at) : null,
          periodEndsAt,
          periodGraceEndsAt,
        })
      ) {
        return { ok: true };
      }

      isRetryRecovery = true;
      window = {
        startsAt: existingPeriod.starts_at ? String(existingPeriod.starts_at) : window.startsAt,
        endsAt: periodEndsAt,
        graceEndsAt: periodGraceEndsAt ?? window.graceEndsAt,
      };
    } else if (periodErr) {
      return { ok: false, error: "Gagal mencatat periode perpanjangan publikasi." };
    }

    const nextStatus = inv.status === "archived" ? "published" : String(inv.status);
    let nextRenewalCount = Number(inv.renewal_count ?? 0) + 1;
    if (isRetryRecovery) {
      const { count: renewalPeriodCount } = await db
        .from("invitation_publication_periods")
        .select("id", { count: "exact", head: true })
        .eq("invitation_id", invitationId)
        .eq("period_type", "renewal");
      nextRenewalCount = Math.max(Number(inv.renewal_count ?? 0), Number(renewalPeriodCount ?? 1), 1);
    }

    // Optimistic lock: only update if `expires_at` still equals what we read.
    let updateQuery = db
      .from("invitations")
      .update({
        status: nextStatus,
        expires_at: window.endsAt,
        grace_ends_at: window.graceEndsAt,
        archived_at: null,
        renewal_count: nextRenewalCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", invitationId)
      .eq("workspace_id", workspaceId);

    updateQuery = originalExpiresAt
      ? updateQuery.eq("expires_at", originalExpiresAt)
      : updateQuery.is("expires_at", null);

    const { data: updatedInv, error: updInvErr } = await updateQuery
      .select("id")
      .maybeSingle();

    if (updInvErr) {
      return { ok: false, error: "Gagal memperbarui masa aktif undangan setelah perpanjangan." };
    }

    if (!updatedInv) {
      // Another concurrent renewal changed `expires_at` — re-read and reconcile on next loop.
      if (attempt < MAX_OPTIMISTIC_ATTEMPTS) continue;
      return {
        ok: false,
        error: "Masa aktif sedang diperbarui proses lain. Silakan coba ulang webhook.",
      };
    }

    await appendAuditLog(db, {
      actorUserId,
      workspaceId,
      invitationId,
      action: isRetryRecovery ? "invitation.renewal_sync_recovered" : "invitation.renewed",
      targetType: "invitation",
      targetId: invitationId,
      diff: {
        orderId,
        startsAt: window.startsAt,
        endsAt: window.endsAt,
        graceEndsAt: window.graceEndsAt,
        renewalCount: nextRenewalCount,
        ...(isRetryRecovery ? { recoveredFromPeriod: true } : {}),
      },
    });

    return { ok: true };
  }

  return { ok: false, error: "Gagal menyelesaikan pembaruan masa aktif karena konflik konkuren." };
}

export interface LifecycleScanItem {
  id: string;
  slug: string;
  workspaceId: string;
  state: string;
  expiresAt: string | null;
  graceEndsAt: string | null;
  archived: boolean;
}

/**
 * Dry-run-by-default scan for OD-04 lifecycle transitions (grace period & archive).
 * Strictly skips `is_legacy_root` invitations and never deletes invitation data.
 */
export async function runPublicationLifecycleScan(options: {
  dryRun?: boolean;
  actorUserId?: string | null;
}): Promise<
  BillingResult<{
    dryRun: boolean;
    scanned: number;
    graceCount: number;
    archiveEligibleCount: number;
    archivedCount: number;
    items: LifecycleScanItem[];
  }>
> {
  const dryRun = options.dryRun !== false;
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi service role server belum tersedia." };
  }

  const { data, error } = await db
    .from("invitations")
    .select("id, slug, workspace_id, status, is_legacy_root, expires_at, grace_ends_at")
    .eq("status", "published")
    .not("expires_at", "is", null)
    .limit(500);

  if (error) {
    return { ok: false, status: 500, error: "Gagal memindai masa aktif undangan." };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const items: LifecycleScanItem[] = [];
  let graceCount = 0;
  let archiveEligibleCount = 0;
  let archivedCount = 0;

  for (const row of data ?? []) {
    const evalRes = evaluatePublicationLifecycle({
      status: String(row.status),
      isLegacyRoot: Boolean(row.is_legacy_root),
      expiresAt: row.expires_at ? String(row.expires_at) : null,
      graceEndsAt: row.grace_ends_at ? String(row.grace_ends_at) : null,
      nowMs,
    });

    if (evalRes.state === "grace_period") {
      graceCount += 1;
      items.push({
        id: String(row.id),
        slug: String(row.slug),
        workspaceId: String(row.workspace_id),
        state: evalRes.state,
        expiresAt: row.expires_at ? String(row.expires_at) : null,
        graceEndsAt: evalRes.graceEndsAtIso,
        archived: false,
      });
    } else if (evalRes.shouldArchive && !row.is_legacy_root) {
      archiveEligibleCount += 1;
      let archived = false;
      if (!dryRun) {
        const { error: archErr } = await db
          .from("invitations")
          .update({
            status: "archived",
            archived_at: nowIso,
            updated_at: nowIso,
          })
          .eq("id", row.id)
          .eq("status", "published");
        if (!archErr) {
          archived = true;
          archivedCount += 1;
          await appendAuditLog(db, {
            actorUserId: options.actorUserId ?? null,
            workspaceId: String(row.workspace_id),
            invitationId: String(row.id),
            action: "invitation.auto_archived",
            targetType: "invitation",
            targetId: String(row.id),
            diff: { expiresAt: row.expires_at, graceEndsAt: evalRes.graceEndsAtIso },
          });
        }
      }
      items.push({
        id: String(row.id),
        slug: String(row.slug),
        workspaceId: String(row.workspace_id),
        state: evalRes.state,
        expiresAt: row.expires_at ? String(row.expires_at) : null,
        graceEndsAt: evalRes.graceEndsAtIso,
        archived,
      });
    }
  }

  return {
    ok: true,
    data: {
      dryRun,
      scanned: (data ?? []).length,
      graceCount,
      archiveEligibleCount,
      archivedCount,
      items,
    },
  };
}
