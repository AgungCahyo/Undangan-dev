import "server-only";

import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import { resolveTenantContext } from "@/src/server/tenant-context";
import {
  validateInvitationDocument,
  type InvitationDocumentV1,
} from "@/src/modules/invitations/schema";
import {
  canTransitionResellerOrderStatus,
  canUseEditLinkScope,
  computeResellerMargin,
  computeShareLinkExpiresAt,
  decryptEditShareToken,
  encryptEditShareToken,
  extractLatestEventDateIso,
  generateEditShareToken,
  hashEditShareToken,
  isShareLinkUsable,
  isValidEditTokenFormat,
  sanitizeEditLinkExpiryMode,
  sanitizeEditLinkScopes,
  type EditLinkExpiryMode,
  type EditLinkScope,
  type ResellerOrderStatus,
} from "./share-token";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";
import { resolveResellerEffectiveEntitlements } from "./point-helpers";
import { normalizeIdPhone } from "@/src/lib/phone";
import {
  isMissingExpiryModeColumnError,
  isMissingSubmittedAtColumnError,
  isMissingTokenCipherColumnError,
  syncEventBasedShareLinkExpiries,
} from "./sync-link-expiry";

export type { ResellerOrderStatus };

export type CustomerPaymentStatus = "unpaid" | "paid" | "refunded";

export interface ResellerCustomerRow {
  id: string;
  workspaceId: string;
  fullName: string;
  partnerName: string | null;
  email: string | null;
  phone: string | null;
  notes: string;
  createdAt: string;
}

export interface ResellerOrderRow {
  id: string;
  workspaceId: string;
  customerId: string;
  invitationId: string | null;
  sellPriceIdr: number;
  platformCostIdr: number;
  marginIdr: number;
  customerPaymentStatus: CustomerPaymentStatus;
  customerPaidAt: string | null;
  orderStatus: ResellerOrderStatus;
  notes: string;
  createdAt: string;
}

export interface InvitationEditLinkSummary {
  id: string;
  invitationId: string;
  label: string;
  scopes: EditLinkScope[];
  expiryMode: EditLinkExpiryMode;
  expiresAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
  submittedAt: string | null;
  createdAt: string;
  active: boolean;
  /** Decrypted share URL path (`/share/edit/<token>`) for owner/editor copy & WhatsApp resend. */
  sharePath?: string | null;
}

export interface ResellerInvitationRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  customerId: string | null;
  primaryEventDate: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  renewalCount: number;
  isExpired: boolean;
  draftRevisionId?: string | null;
  publishedRevisionId?: string | null;
  updatedAt?: string | null;
  hasUnpublishedChanges?: boolean;
}

export interface ResellerOverviewData {
  schemaReady: boolean;
  workspace: {
    id: string;
    name: string;
    slug: string;
    tenantType: "personal" | "reseller" | "whitelabel";
    status: "active" | "suspended";
    businessProfile: Record<string, unknown>;
    branding: Record<string, unknown>;
  };
  stats: {
    totalCustomers: number;
    totalOrders: number;
    pendingPaymentOrders: number;
    activeInvitations: number;
    expiredInvitations: number;
    draftInvitations: number;
    totalRevenueIdr: number;
    totalEstimatedMarginIdr: number;
  };
  customers: ResellerCustomerRow[];
  orders: ResellerOrderRow[];
  invitations: ResellerInvitationRow[];
  editLinks: InvitationEditLinkSummary[];
}

export type ResellerResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

function mapCustomer(row: Record<string, unknown>): ResellerCustomerRow {
  return {
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    fullName: String(row.full_name),
    partnerName: row.partner_name ? String(row.partner_name) : null,
    email: row.email ? String(row.email) : null,
    phone: row.phone ? String(row.phone) : null,
    notes: String(row.notes ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapOrder(row: Record<string, unknown>): ResellerOrderRow {
  const sellPriceIdr = Number(row.sell_price_idr ?? 0);
  const platformCostIdr = Number(row.platform_cost_idr ?? 0);
  const { marginIdr } = computeResellerMargin({ sellPriceIdr, platformCostIdr });
  return {
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    customerId: String(row.customer_id),
    invitationId: row.invitation_id ? String(row.invitation_id) : null,
    sellPriceIdr,
    platformCostIdr,
    marginIdr,
    customerPaymentStatus: (row.customer_payment_status as CustomerPaymentStatus) || "unpaid",
    customerPaidAt: row.customer_paid_at ? String(row.customer_paid_at) : null,
    orderStatus: (row.order_status as ResellerOrderStatus) || "draft_order",
    notes: String(row.notes ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapEditLink(
  row: Record<string, unknown>,
  options?: { includeSharePath?: boolean; fallbackShareToken?: string | null }
): InvitationEditLinkSummary {
  const expiresAt = String(row.expires_at);
  const revokedAt = row.revoked_at ? String(row.revoked_at) : null;
  const rawScopes = Array.isArray(row.scopes) ? row.scopes.map(String) : ["content"];
  const expiryMode = sanitizeEditLinkExpiryMode(row.expiry_mode);
  const active = isShareLinkUsable({ expiresAt, revokedAt });
  let sharePath: string | null = null;
  if (options?.includeSharePath && active) {
    const token =
      options.fallbackShareToken ??
      (typeof row.token_cipher === "string" ? decryptEditShareToken(row.token_cipher) : null);
    if (token) {
      sharePath = `/share/edit/${token}`;
    }
  }
  return {
    id: String(row.id),
    invitationId: String(row.invitation_id),
    label: String(row.label ?? "Tautan Isi Data"),
    scopes: sanitizeEditLinkScopes(rawScopes),
    expiryMode,
    expiresAt,
    revokedAt,
    lastUsedAt: row.last_used_at ? String(row.last_used_at) : null,
    submittedAt: row.client_submitted_at ? String(row.client_submitted_at) : null,
    createdAt: String(row.created_at),
    active,
    ...(options?.includeSharePath ? { sharePath } : {}),
  };
}

async function requireWorkspaceMembership(
  auth: AuthContext,
  workspaceId: string,
  allowedRoles: readonly string[]
): Promise<{ ok: true; role: string } | { ok: false; status: number; error: string }> {
  const { data, error } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error || !data) {
    return { ok: false, status: 403, error: "Anda tidak memiliki akses ke workspace ini." };
  }
  const role = String(data.role);
  if (!allowedRoles.includes(role)) {
    return { ok: false, status: 403, error: "Peran Anda tidak diizinkan melakukan aksi ini." };
  }
  return { ok: true, role };
}

export async function getResellerOverview(
  auth: AuthContext,
  workspaceId: string
): Promise<ResellerResult<ResellerOverviewData>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor", "viewer"]);
  if (!mem.ok) return mem;

  const { data: wsRow, error: wsErr } = await auth.supabase
    .from("workspaces")
    .select("id, name, slug, tenant_type, status, business_profile, branding")
    .eq("id", workspaceId)
    .maybeSingle();

  if (wsErr || !wsRow) {
    return { ok: false, status: 404, error: "Workspace tidak ditemukan." };
  }

  const [custRes, ordRes, invRes, linkRes] = await Promise.all([
    auth.supabase
      .from("customers")
      .select("id, workspace_id, full_name, partner_name, email, phone, notes, created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(100),
    auth.supabase
      .from("reseller_orders")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(100),
    auth.supabase
      .from("invitations")
      .select(
        "id, slug, title, status, customer_id, primary_event_date, published_at, expires_at, renewal_count, draft_revision_id, published_revision_id, updated_at"
      )
      .eq("workspace_id", workspaceId)
      .neq("status", "archived")
      .order("updated_at", { ascending: false })
      .limit(100),
    auth.supabase
      .from("invitation_edit_links")
      .select(
        "id, invitation_id, label, scopes, expiry_mode, expires_at, revoked_at, last_used_at, client_submitted_at, token_cipher, created_at"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  let finalLinkRes: { data: unknown[] | null; error: typeof linkRes.error } = linkRes;
  if (
    isMissingExpiryModeColumnError(linkRes.error) ||
    isMissingSubmittedAtColumnError(linkRes.error) ||
    isMissingTokenCipherColumnError(linkRes.error)
  ) {
    let missingSubmitted = isMissingSubmittedAtColumnError(linkRes.error);
    let missingExpiry = isMissingExpiryModeColumnError(linkRes.error);
    let missingCipher = isMissingTokenCipherColumnError(linkRes.error);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const cols = [
        "id",
        "invitation_id",
        "label",
        "scopes",
        ...(missingExpiry ? [] : ["expiry_mode"]),
        "expires_at",
        "revoked_at",
        "last_used_at",
        ...(missingSubmitted ? [] : ["client_submitted_at"]),
        ...(missingCipher ? [] : ["token_cipher"]),
        "created_at",
      ].join(", ");
      const retry = await auth.supabase
        .from("invitation_edit_links")
        .select(cols)
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false })
        .limit(100);
      finalLinkRes = retry;
      if (!retry.error) break;
      const nextMissingSubmitted = missingSubmitted || isMissingSubmittedAtColumnError(retry.error);
      const nextMissingExpiry = missingExpiry || isMissingExpiryModeColumnError(retry.error);
      const nextMissingCipher = missingCipher || isMissingTokenCipherColumnError(retry.error);
      if (
        nextMissingSubmitted === missingSubmitted &&
        nextMissingExpiry === missingExpiry &&
        nextMissingCipher === missingCipher
      ) {
        break;
      }
      missingSubmitted = nextMissingSubmitted;
      missingExpiry = nextMissingExpiry;
      missingCipher = nextMissingCipher;
    }
  }

  const missingSchema =
    isMissingRelationError(custRes.error) ||
    isMissingRelationError(ordRes.error) ||
    isMissingRelationError(finalLinkRes.error);

  const customers = missingSchema
    ? []
    : (custRes.data ?? []).map((r) => mapCustomer(r as Record<string, unknown>));
  const orders = missingSchema
    ? []
    : (ordRes.data ?? []).map((r) => mapOrder(r as Record<string, unknown>));
  const nowMs = Date.now();
  const invitations: ResellerInvitationRow[] = (invRes.data ?? []).map((r) => {
    const expiresAt = r.expires_at ? String(r.expires_at) : null;
    const expiresMs = expiresAt ? Date.parse(expiresAt) : NaN;
    const isExpired =
      String(r.status) === "published" && !Number.isNaN(expiresMs) && nowMs >= expiresMs;
    const draftRevisionId = r.draft_revision_id ? String(r.draft_revision_id) : null;
    const publishedRevisionId = r.published_revision_id ? String(r.published_revision_id) : null;
    const updatedAt = r.updated_at ? String(r.updated_at) : null;
    const hasUnpublishedChanges = Boolean(
      String(r.status) === "published" &&
        !isExpired &&
        draftRevisionId &&
        publishedRevisionId &&
        draftRevisionId !== publishedRevisionId
    );
    return {
      id: String(r.id),
      slug: String(r.slug),
      title: String(r.title),
      status: String(r.status),
      customerId: r.customer_id ? String(r.customer_id) : null,
      primaryEventDate: r.primary_event_date ? String(r.primary_event_date) : null,
      publishedAt: r.published_at ? String(r.published_at) : null,
      expiresAt,
      renewalCount: Number(r.renewal_count ?? 0),
      isExpired,
      draftRevisionId,
      publishedRevisionId,
      updatedAt,
      hasUnpublishedChanges,
    };
  });
  const canSeeSharePaths = mem.role === "owner" || mem.role === "editor";
  const editLinks = missingSchema
    ? []
    : (finalLinkRes.data ?? []).map((r) =>
        mapEditLink(r as Record<string, unknown>, { includeSharePath: canSeeSharePaths })
      );

  const paidOrders = orders.filter((o) => o.customerPaymentStatus === "paid");
  const totalRevenueIdr = paidOrders.reduce((s, o) => s + o.sellPriceIdr, 0);
  const totalEstimatedMarginIdr = paidOrders.reduce((s, o) => s + o.marginIdr, 0);

  return {
    ok: true,
    data: {
      schemaReady: !missingSchema,
      workspace: {
        id: String(wsRow.id),
        name: String(wsRow.name ?? ""),
        slug: String(wsRow.slug ?? ""),
        tenantType:
          wsRow.tenant_type === "reseller" || wsRow.tenant_type === "whitelabel"
            ? wsRow.tenant_type
            : "personal",
        status: wsRow.status === "suspended" ? "suspended" : "active",
        businessProfile:
          wsRow.business_profile && typeof wsRow.business_profile === "object"
            ? (wsRow.business_profile as Record<string, unknown>)
            : {},
        branding:
          wsRow.branding && typeof wsRow.branding === "object"
            ? (wsRow.branding as Record<string, unknown>)
            : {},
      },
      stats: {
        totalCustomers: customers.length,
        totalOrders: orders.length,
        pendingPaymentOrders: orders.filter(
          (o) => o.customerPaymentStatus === "unpaid" && o.orderStatus !== "cancelled"
        ).length,
        activeInvitations: invitations.filter((i) => i.status === "published" && !i.isExpired).length,
        expiredInvitations: invitations.filter((i) => i.isExpired).length,
        draftInvitations: invitations.filter((i) => i.status === "draft").length,
        totalRevenueIdr,
        totalEstimatedMarginIdr,
      },
      customers,
      orders,
      invitations,
      editLinks,
    },
  };
}

/**
 * Self-activation is disabled. Reseller accounts must be submitted via
 * `submitResellerApplication` and approved by a platform administrator.
 */
export async function activateResellerProfile(
  _auth: AuthContext,
  _workspaceId: string,
  _input: {
    businessName: string;
    city?: string;
    whatsapp?: string;
    email?: string;
    description?: string;
    accentColor?: string;
  }
): Promise<ResellerResult<{ workspaceId: string; tenantType: string }>> {
  void _auth;
  void _workspaceId;
  void _input;
  return {
    ok: false,
    status: 403,
    error: "Aktivasi reseller mandiri dinonaktifkan. Ajukan pendaftaran untuk ditinjau admin.",
  };
}

export async function createResellerCustomer(
  auth: AuthContext,
  workspaceId: string,
  input: {
    fullName: string;
    partnerName?: string;
    email?: string;
    phone?: string;
    notes?: string;
  }
): Promise<ResellerResult<ResellerCustomerRow>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const { data, error } = await auth.supabase
    .from("customers")
    .insert({
      workspace_id: workspaceId,
      full_name: input.fullName.trim(),
      partner_name: input.partnerName?.trim() || null,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      notes: input.notes?.trim() || "",
      created_by: auth.user.id,
    })
    .select("id, workspace_id, full_name, partner_name, email, phone, notes, created_at")
    .single();

  if (error || !data) {
    if (isMissingRelationError(error)) {
      return { ok: false, status: 503, error: "Skema reseller belum aktif. Jalankan migrasi 027." };
    }
    return { ok: false, status: 500, error: "Gagal menambahkan pelanggan." };
  }

  return { ok: true, data: mapCustomer(data as Record<string, unknown>) };
}

export async function updateResellerCustomer(
  auth: AuthContext,
  workspaceId: string,
  customerId: string,
  input: {
    fullName?: string;
    partnerName?: string | null;
    email?: string | null;
    phone?: string | null;
    notes?: string;
  }
): Promise<ResellerResult<ResellerCustomerRow>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof input.fullName === "string") updates.full_name = input.fullName.trim();
  if (input.partnerName !== undefined) updates.partner_name = input.partnerName?.trim() || null;
  if (input.email !== undefined) updates.email = input.email?.trim() || null;
  if (input.phone !== undefined) updates.phone = input.phone?.trim() || null;
  if (typeof input.notes === "string") updates.notes = input.notes.trim();

  const { data, error } = await auth.supabase
    .from("customers")
    .update(updates)
    .eq("id", customerId)
    .eq("workspace_id", workspaceId)
    .select("id, workspace_id, full_name, partner_name, email, phone, notes, created_at")
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) {
      return { ok: false, status: 503, error: "Skema reseller belum aktif. Jalankan migrasi 027." };
    }
    return { ok: false, status: 500, error: "Gagal memperbarui data pelanggan." };
  }
  if (!data) {
    return { ok: false, status: 404, error: "Pelanggan tidak ditemukan di workspace ini." };
  }

  return { ok: true, data: mapCustomer(data as Record<string, unknown>) };
}

export async function deleteResellerCustomer(
  auth: AuthContext,
  workspaceId: string,
  customerId: string
): Promise<ResellerResult<{ id: string; deleted: true }>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const { data, error } = await auth.supabase
    .from("customers")
    .delete()
    .eq("id", customerId)
    .eq("workspace_id", workspaceId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) {
      return { ok: false, status: 503, error: "Skema reseller belum aktif. Jalankan migrasi 027." };
    }
    if (error.code === "23503") {
      return {
        ok: false,
        status: 409,
        error: "Pelanggan tidak dapat dihapus karena masih memiliki riwayat pesanan.",
      };
    }
    return { ok: false, status: 500, error: "Gagal menghapus pelanggan." };
  }
  if (!data) {
    return { ok: false, status: 404, error: "Pelanggan tidak ditemukan di workspace ini." };
  }

  return { ok: true, data: { id: customerId, deleted: true } };
}

export async function createResellerOrder(
  auth: AuthContext,
  workspaceId: string,
  input: {
    customerId: string;
    invitationId?: string | null;
    sellPriceIdr: number;
    platformCostIdr: number;
    notes?: string;
  }
): Promise<ResellerResult<ResellerOrderRow>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const { data: cust } = await auth.supabase
    .from("customers")
    .select("id, workspace_id")
    .eq("id", input.customerId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!cust) {
    return { ok: false, status: 400, error: "Pelanggan tidak ditemukan di workspace ini." };
  }

  if (input.invitationId) {
    const { data: inv } = await auth.supabase
      .from("invitations")
      .select("id, workspace_id")
      .eq("id", input.invitationId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (!inv) {
      return { ok: false, status: 400, error: "Undangan tidak ditemukan di workspace ini." };
    }
  }

  const writerDb = serviceClient() ?? auth.supabase;
  const { data, error } = await writerDb
    .from("reseller_orders")
    .insert({
      workspace_id: workspaceId,
      customer_id: input.customerId,
      invitation_id: input.invitationId ?? null,
      sell_price_idr: Math.max(0, Math.round(input.sellPriceIdr)),
      platform_cost_idr: Math.max(0, Math.round(input.platformCostIdr)),
      customer_payment_status: "unpaid",
      order_status: "draft_order",
      notes: input.notes?.trim() || "",
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (error || !data) {
    if (isMissingRelationError(error)) {
      return { ok: false, status: 503, error: "Skema reseller belum aktif. Jalankan migrasi 027." };
    }
    return { ok: false, status: 500, error: "Gagal mencatat pesanan reseller." };
  }

  if (input.invitationId) {
    await writerDb
      .from("invitations")
      .update({ customer_id: input.customerId, updated_at: new Date().toISOString() })
      .eq("id", input.invitationId)
      .eq("workspace_id", workspaceId);
  }

  return { ok: true, data: mapOrder(data as Record<string, unknown>) };
}

export async function updateResellerOrder(
  auth: AuthContext,
  workspaceId: string,
  orderId: string,
  patch: {
    orderStatus?: ResellerOrderStatus;
    customerPaymentStatus?: CustomerPaymentStatus;
    invitationId?: string | null;
  }
): Promise<ResellerResult<ResellerOrderRow>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const { data: current, error: curErr } = await auth.supabase
    .from("reseller_orders")
    .select("id, customer_id, invitation_id, order_status")
    .eq("id", orderId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (curErr || !current) {
    return { ok: false, status: 404, error: "Pesanan reseller tidak ditemukan." };
  }

  if (patch.orderStatus) {
    const currentStatus = (current.order_status as ResellerOrderStatus) || "draft_order";
    if (!canTransitionResellerOrderStatus(currentStatus, patch.orderStatus)) {
      return {
        ok: false,
        status: 409,
        error: "Perubahan status pengerjaan tidak sesuai alur pesanan.",
      };
    }
  }

  if (patch.invitationId) {
    const { data: inv } = await auth.supabase
      .from("invitations")
      .select("id, workspace_id")
      .eq("id", patch.invitationId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (!inv) {
      return { ok: false, status: 400, error: "Undangan tidak ditemukan di workspace ini." };
    }
  }

  const now = new Date().toISOString();
  const updates: Record<string, unknown> = { updated_at: now };
  if (patch.orderStatus) updates.order_status = patch.orderStatus;
  if (patch.invitationId !== undefined) updates.invitation_id = patch.invitationId;
  if (patch.customerPaymentStatus) {
    updates.customer_payment_status = patch.customerPaymentStatus;
    updates.customer_paid_at = patch.customerPaymentStatus === "paid" ? now : null;
  }

  const writerDb = serviceClient() ?? auth.supabase;
  const { data, error } = await writerDb
    .from("reseller_orders")
    .update(updates)
    .eq("id", orderId)
    .eq("workspace_id", workspaceId)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, status: 404, error: "Pesanan reseller tidak ditemukan." };
  }

  if (patch.invitationId !== undefined && patch.invitationId !== current.invitation_id) {
    if (patch.invitationId) {
      await writerDb
        .from("invitations")
        .update({ customer_id: String(current.customer_id), updated_at: now })
        .eq("id", patch.invitationId)
        .eq("workspace_id", workspaceId);
    }
  }

  return { ok: true, data: mapOrder(data as Record<string, unknown>) };
}

export async function createInvitationEditLink(
  auth: AuthContext,
  workspaceId: string,
  input: {
    invitationId: string;
    label?: string;
    expiryMode?: EditLinkExpiryMode;
    expiresInDays?: number;
    scopes?: readonly string[];
  }
): Promise<ResellerResult<{ link: InvitationEditLinkSummary; shareToken: string }>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const { data: inv } = await auth.supabase
    .from("invitations")
    .select("id, workspace_id, is_legacy_root, draft_revision_id, primary_event_date")
    .eq("id", input.invitationId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!inv) {
    return { ok: false, status: 404, error: "Undangan tidak ditemukan di workspace ini." };
  }
  if (inv.is_legacy_root) {
    return { ok: false, status: 400, error: "Tautan isi data tidak tersedia untuk undangan utama produksi." };
  }

  const expiryMode = sanitizeEditLinkExpiryMode(input.expiryMode);
  const nowIso = new Date().toISOString();
  let latestEventDateIso: string | null =
    typeof inv.primary_event_date === "string" ? inv.primary_event_date : null;

  if (expiryMode === "event_plus_30" && inv.draft_revision_id) {
    const { data: rev } = await auth.supabase
      .from("invitation_revisions")
      .select("document")
      .eq("id", inv.draft_revision_id)
      .eq("invitation_id", inv.id)
      .maybeSingle();
    const docDate = extractLatestEventDateIso(
      rev?.document as
        | {
            wedding?: { date?: string | null };
            sections?: Array<{ type?: string; props?: { items?: Array<{ dateISO?: string | null }> } }>;
          }
        | undefined
    );
    if (docDate) {
      latestEventDateIso = docDate;
    }
  }

  const expiresAt = computeShareLinkExpiresAt({
    expiryMode,
    createdAtIso: nowIso,
    latestEventDateIso,
    expiresInDays: input.expiresInDays,
  });
  const scopes = sanitizeEditLinkScopes(input.scopes ?? ["content"]);
  const { token, tokenHash } = generateEditShareToken();
  const tokenCipher = encryptEditShareToken(token);

  const basePayload = {
    workspace_id: workspaceId,
    invitation_id: input.invitationId,
    token_hash: tokenHash,
    label: (input.label?.trim() || "Tautan Pasangan").slice(0, 120),
    scopes,
    expires_at: expiresAt,
    created_by: auth.user.id,
  };

  let data: Record<string, unknown> | null = null;
  let error: { code?: string; message?: string } | null = null;

  const insertWithModeAndCipher = await auth.supabase
    .from("invitation_edit_links")
    .insert({
      ...basePayload,
      expiry_mode: expiryMode,
      ...(tokenCipher ? { token_cipher: tokenCipher } : {}),
    })
    .select(
      "id, invitation_id, label, scopes, expiry_mode, expires_at, revoked_at, last_used_at, created_at"
    )
    .single();

  if (
    insertWithModeAndCipher.error &&
    isMissingTokenCipherColumnError(insertWithModeAndCipher.error)
  ) {
    const insertWithMode = await auth.supabase
      .from("invitation_edit_links")
      .insert({ ...basePayload, expiry_mode: expiryMode })
      .select(
        "id, invitation_id, label, scopes, expiry_mode, expires_at, revoked_at, last_used_at, created_at"
      )
      .single();
    if (insertWithMode.error && isMissingExpiryModeColumnError(insertWithMode.error)) {
      const fallbackDays = Math.min(90, Math.max(1, Math.round(input.expiresInDays ?? 14)));
      const fallbackExpiresAt = new Date(
        Date.now() + fallbackDays * 24 * 60 * 60 * 1000
      ).toISOString();
      const fallbackInsert = await auth.supabase
        .from("invitation_edit_links")
        .insert({ ...basePayload, expires_at: fallbackExpiresAt })
        .select("id, invitation_id, label, scopes, expires_at, revoked_at, last_used_at, created_at")
        .single();
      data = fallbackInsert.data as Record<string, unknown> | null;
      error = fallbackInsert.error;
    } else {
      data = insertWithMode.data as Record<string, unknown> | null;
      error = insertWithMode.error;
    }
  } else if (
    insertWithModeAndCipher.error &&
    isMissingExpiryModeColumnError(insertWithModeAndCipher.error)
  ) {
    const fallbackDays = Math.min(90, Math.max(1, Math.round(input.expiresInDays ?? 14)));
    const fallbackExpiresAt = new Date(Date.now() + fallbackDays * 24 * 60 * 60 * 1000).toISOString();
    const fallbackInsert = await auth.supabase
      .from("invitation_edit_links")
      .insert({
        ...basePayload,
        expires_at: fallbackExpiresAt,
        ...(tokenCipher ? { token_cipher: tokenCipher } : {}),
      })
      .select("id, invitation_id, label, scopes, expires_at, revoked_at, last_used_at, created_at")
      .single();
    if (fallbackInsert.error && isMissingTokenCipherColumnError(fallbackInsert.error)) {
      const minimalInsert = await auth.supabase
        .from("invitation_edit_links")
        .insert({ ...basePayload, expires_at: fallbackExpiresAt })
        .select("id, invitation_id, label, scopes, expires_at, revoked_at, last_used_at, created_at")
        .single();
      data = minimalInsert.data as Record<string, unknown> | null;
      error = minimalInsert.error;
    } else {
      data = fallbackInsert.data as Record<string, unknown> | null;
      error = fallbackInsert.error;
    }
  } else {
    data = insertWithModeAndCipher.data as Record<string, unknown> | null;
    error = insertWithModeAndCipher.error;
  }

  if (error || !data) {
    if (isMissingRelationError(error)) {
      return { ok: false, status: 503, error: "Skema reseller belum aktif. Jalankan migrasi 027." };
    }
    return { ok: false, status: 500, error: "Gagal membuat tautan isi data." };
  }

  return {
    ok: true,
    data: {
      link: mapEditLink(data, { includeSharePath: true, fallbackShareToken: token }),
      shareToken: token,
    },
  };
}

export async function revokeInvitationEditLink(
  auth: AuthContext,
  workspaceId: string,
  linkId: string
): Promise<ResellerResult<{ id: string; revoked: true }>> {
  const mem = await requireWorkspaceMembership(auth, workspaceId, ["owner", "editor"]);
  if (!mem.ok) return mem;

  const { data, error } = await auth.supabase
    .from("invitation_edit_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", linkId)
    .eq("workspace_id", workspaceId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, status: 404, error: "Tautan isi data tidak ditemukan." };
  }

  return { ok: true, data: { id: linkId, revoked: true } };
}

/**
 * Resolves a customer-assisted edit link token (SHA-256 matched via service role).
 * Returns ONLY the single bound draft invitation document — never exposes guests,
 * billing, orders, or sibling invitations.
 */
export interface ExpiredShareLinkPartner {
  displayName: string;
  whatsapp?: string;
}

async function resolveExpiredPartnerContact(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  workspaceId: string | null | undefined
): Promise<ExpiredShareLinkPartner | undefined> {
  if (!workspaceId) return undefined;
  try {
    const [tenant, { data: wsProfile }] = await Promise.all([
      resolveTenantContext(workspaceId, db),
      db
        .from("workspaces")
        .select("business_profile")
        .eq("id", workspaceId)
        .maybeSingle(),
    ]);
    if (!tenant || tenant.tenantType === "personal") return undefined;
    const bp = wsProfile?.business_profile;
    const rawWa =
      bp && typeof bp === "object" && typeof (bp as Record<string, unknown>).whatsapp === "string"
        ? String((bp as Record<string, unknown>).whatsapp)
        : "";
    const normalizedWa = rawWa ? normalizeIdPhone(rawWa) : null;
    return {
      displayName: tenant.branding.displayName,
      ...(normalizedWa ? { whatsapp: normalizedWa } : {}),
    };
  } catch {
    return undefined;
  }
}

export type ResolveEditTokenResult =
  | {
      ok: true;
      data: {
        linkId: string;
        invitationId: string;
        workspaceId: string;
        invitationStatus: string;
        title: string;
        slug: string;
        expiryMode: EditLinkExpiryMode;
        expiresAt: string;
        submittedAt: string | null;
        lastUsedAt: string | null;
        createdAt: string | null;
        revisionNumber: number;
        scopes: EditLinkScope[];
        photoWallEntitled: boolean;
        photoBoothEntitled: boolean;
        document: InvitationDocumentV1;
        branding: {
          displayName: string;
          logoUrl?: string;
          accentColor?: string;
          partnerWhatsapp?: string;
          hidePlatformBadge: boolean;
          tenantType: "personal" | "reseller" | "whitelabel";
        } | null;
      };
    }
  | {
      ok: false;
      status: number;
      error: string;
      expiredPartner?: ExpiredShareLinkPartner;
    };

export async function resolveInvitationByEditToken(
  rawToken: string
): Promise<ResolveEditTokenResult> {
  if (!isValidEditTokenFormat(rawToken)) {
    return { ok: false, status: 404, error: "Tautan pengisian data tidak valid atau sudah kedaluwarsa." };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Layanan belum dikonfigurasi." };
  }

  const tokenHash = hashEditShareToken(rawToken);
  let link: Record<string, unknown> | null = null;
  let linkErr: { code?: string; message?: string } | null = null;

  const linkWithMode = await db
    .from("invitation_edit_links")
    .select(
      "id, invitation_id, scopes, expiry_mode, expires_at, revoked_at, last_used_at, client_submitted_at, created_at"
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (
    linkWithMode.error &&
    (isMissingExpiryModeColumnError(linkWithMode.error) ||
      isMissingSubmittedAtColumnError(linkWithMode.error))
  ) {
    const missingSubmitted = isMissingSubmittedAtColumnError(linkWithMode.error);
    const missingExpiry = isMissingExpiryModeColumnError(linkWithMode.error);
    const cols = [
      "id",
      "invitation_id",
      "scopes",
      ...(missingExpiry ? [] : ["expiry_mode"]),
      "expires_at",
      "revoked_at",
      "last_used_at",
      ...(missingSubmitted ? [] : ["client_submitted_at"]),
      "created_at",
    ].join(", ");
    const retry = await db
      .from("invitation_edit_links")
      .select(cols)
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (
      retry.error &&
      (isMissingExpiryModeColumnError(retry.error) ||
        isMissingSubmittedAtColumnError(retry.error))
    ) {
      const fallback = await db
        .from("invitation_edit_links")
        .select("id, invitation_id, scopes, expires_at, revoked_at, last_used_at, created_at")
        .eq("token_hash", tokenHash)
        .maybeSingle();
      link = fallback.data as Record<string, unknown> | null;
      linkErr = fallback.error;
    } else {
      link = retry.data as Record<string, unknown> | null;
      linkErr = retry.error;
    }
  } else {
    link = linkWithMode.data as Record<string, unknown> | null;
    linkErr = linkWithMode.error;
  }

  if (linkErr || !link) {
    return { ok: false, status: 404, error: "Tautan pengisian data tidak ditemukan." };
  }

  const expiryMode = sanitizeEditLinkExpiryMode(link.expiry_mode);
  const storedExpiresAt = String(link.expires_at);
  const revokedAt = link.revoked_at ? String(link.revoked_at) : null;
  const createdAt = link.created_at ? String(link.created_at) : null;

  if (revokedAt) {
    return { ok: false, status: 403, error: "Tautan pengisian data sudah kedaluwarsa atau dicabut." };
  }
  if (expiryMode === "fixed" && !isShareLinkUsable({ expiresAt: storedExpiresAt, revokedAt })) {
    const { data: expiredInv } = await db
      .from("invitations")
      .select("workspace_id, status")
      .eq("id", link.invitation_id)
      .maybeSingle();
    const expiredPartner =
      expiredInv && expiredInv.status !== "archived" && expiredInv.status !== "suspended"
        ? await resolveExpiredPartnerContact(db, String(expiredInv.workspace_id))
        : undefined;
    return {
      ok: false,
      status: 403,
      error: "Tautan pengisian data sudah kedaluwarsa.",
      ...(expiredPartner ? { expiredPartner } : {}),
    };
  }

  const { data: inv } = await db
    .from("invitations")
    .select("id, workspace_id, title, slug, status, draft_revision_id, is_legacy_root")
    .eq("id", link.invitation_id)
    .maybeSingle();

  if (!inv || inv.status === "archived" || inv.status === "suspended" || !inv.draft_revision_id) {
    return { ok: false, status: 404, error: "Undangan tidak tersedia untuk disunting." };
  }

  const isLegacyRoot = Boolean(inv.is_legacy_root);
  const [{ data: rev }, tenant, entRes, tenantType] = await Promise.all([
    db
      .from("invitation_revisions")
      .select("document, revision_number")
      .eq("id", inv.draft_revision_id)
      .eq("invitation_id", inv.id)
      .maybeSingle(),
    inv.workspace_id ? resolveTenantContext(String(inv.workspace_id), db) : Promise.resolve(null),
    getInvitationEntitlements(db, String(inv.id), String(inv.workspace_id), { isLegacyRoot }),
    getWorkspaceTenantType(db, String(inv.workspace_id)),
  ]);

  const validated = rev?.document ? validateInvitationDocument(rev.document) : null;
  if (!validated || !validated.ok) {
    return { ok: false, status: 500, error: "Dokumen draft undangan tidak valid." };
  }

  const effectiveExpiresAt =
    expiryMode === "event_plus_30"
      ? computeShareLinkExpiresAt({
          expiryMode: "event_plus_30",
          createdAtIso: createdAt,
          latestEventDateIso: extractLatestEventDateIso(validated.document),
        })
      : storedExpiresAt;

  if (!isShareLinkUsable({ expiresAt: effectiveExpiresAt, revokedAt })) {
    const expiredPartner = await resolveExpiredPartnerContact(db, String(inv.workspace_id));
    return {
      ok: false,
      status: 403,
      error: "Tautan pengisian data sudah kedaluwarsa.",
      ...(expiredPartner ? { expiredPartner } : {}),
    };
  }

  const effectiveEntitlements =
    !isLegacyRoot && isApprovedResellerTenantType(tenantType)
      ? resolveResellerEffectiveEntitlements(entRes.effective)
      : entRes.effective;

  let partnerWhatsapp: string | undefined;
  if (tenant && tenant.tenantType !== "personal" && inv.workspace_id) {
    const { data: wsProfile } = await db
      .from("workspaces")
      .select("business_profile")
      .eq("id", inv.workspace_id)
      .maybeSingle();
    const bp = wsProfile?.business_profile;
    const rawWa =
      bp && typeof bp === "object" && typeof (bp as Record<string, unknown>).whatsapp === "string"
        ? String((bp as Record<string, unknown>).whatsapp)
        : "";
    const normalizedWa = rawWa ? normalizeIdPhone(rawWa) : null;
    if (normalizedWa) {
      partnerWhatsapp = normalizedWa;
    }
  }

  return {
    ok: true,
    data: {
      linkId: String(link.id),
      invitationId: String(inv.id),
      workspaceId: String(inv.workspace_id),
      invitationStatus: String(inv.status),
      title: String(inv.title),
      slug: String(inv.slug),
      expiryMode,
      expiresAt: effectiveExpiresAt,
      submittedAt: link.client_submitted_at ? String(link.client_submitted_at) : null,
      lastUsedAt: link.last_used_at ? String(link.last_used_at) : null,
      createdAt,
      revisionNumber: Number((rev as { revision_number?: number }).revision_number ?? 1),
      scopes: sanitizeEditLinkScopes(Array.isArray(link.scopes) ? link.scopes.map(String) : ["content"]),
      photoWallEntitled: Boolean(effectiveEntitlements.photoWall),
      photoBoothEntitled: Boolean(effectiveEntitlements.photoBooth),
      document: validated.document,
      branding:
        tenant && tenant.tenantType !== "personal"
          ? {
              displayName: tenant.branding.displayName,
              ...(tenant.branding.logoUrl ? { logoUrl: tenant.branding.logoUrl } : {}),
              ...(tenant.branding.accentColor ? { accentColor: tenant.branding.accentColor } : {}),
              ...(partnerWhatsapp ? { partnerWhatsapp } : {}),
              hidePlatformBadge:
                tenant.tenantType === "whitelabel" && tenant.branding.hidePlatformBadge,
              tenantType: tenant.tenantType,
            }
          : null,
    },
  };
}

async function resetShareLinkSubmittedState(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  linkId: string,
  invitationId: string,
  nowIso: string
): Promise<void> {
  // Preserve client_submitted_at so UI can display "Diperbarui setelah diserahkan"
  // by comparing last_used_at > client_submitted_at without requiring a DB migration.
  await db
    .from("invitation_edit_links")
    .update({ last_used_at: nowIso })
    .eq("id", linkId)
    .eq("invitation_id", invitationId)
    .then(() => undefined, () => undefined);
}

/**
 * Records the client's "Selesai & Serahkan" timestamp on the single share link bound
 * to the provided token. Strictly requires content or media scope and scopes the update
 * to both linkId and invitationId so another token cannot mutate this record.
 */
export async function markShareLinkSubmittedViaEditToken(
  rawToken: string
): Promise<ResellerResult<{ submittedAt: string }>> {
  const resolved = await resolveInvitationByEditToken(rawToken);
  if (!resolved.ok) return resolved;

  const canPrepare =
    canUseEditLinkScope(resolved.data.scopes, "content") ||
    canUseEditLinkScope(resolved.data.scopes, "media");
  if (!canPrepare) {
    return {
      ok: false,
      status: 403,
      error: "Tautan ini tidak memiliki izin untuk menyerahkan data undangan.",
    };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Layanan belum dikonfigurasi." };
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await db
    .from("invitation_edit_links")
    .update({ client_submitted_at: now, last_used_at: now })
    .eq("id", resolved.data.linkId)
    .eq("invitation_id", resolved.data.invitationId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (isMissingSubmittedAtColumnError(error)) {
      return {
        ok: false,
        status: 503,
        error: "Status serah terima belum tersedia. Migrasi database 051 belum dijalankan.",
      };
    }
    return { ok: false, status: 500, error: "Gagal mencatat status serah terima data." };
  }

  if (!updated) {
    return { ok: false, status: 404, error: "Tautan pengisian data tidak ditemukan." };
  }

  return { ok: true, data: { submittedAt: now } };
}

/**
 * Applies limited content-only updates from a valid customer-assisted share token
 * to the single bound draft invitation. Never changes status, slug, billing, or published snapshot.
 */
export async function saveContentDraftViaEditToken(
  rawToken: string,
  patch: {
    expectedRevisionNumber?: number;
    brideFullName?: string;
    brideShortName?: string;
    brideParents?: string[];
    groomFullName?: string;
    groomShortName?: string;
    groomParents?: string[];
    weddingDate?: string;
    openingQuote?: string;
    closingMessage?: string;
    events?: Array<{
      id: string;
      title?: string;
      dateISO?: string;
      timeText?: string;
      venue?: string;
      address?: string;
    }>;
  }
): Promise<ResellerResult<{ updatedAt: string; revisionNumber: number; expiresAt: string }>> {
  const resolved = await resolveInvitationByEditToken(rawToken);
  if (!resolved.ok) return resolved;

  if (!canUseEditLinkScope(resolved.data.scopes, "content")) {
    return {
      ok: false,
      status: 403,
      error: "Tautan ini tidak memiliki izin untuk mengubah data undangan.",
    };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Layanan belum dikonfigurasi." };
  }

  const nextDoc = structuredClone(resolved.data.document);
  if (patch.brideFullName?.trim()) {
    nextDoc.couple.bride.fullName = patch.brideFullName.trim().slice(0, 80);
    nextDoc.couple.bride.name = patch.brideFullName.trim().slice(0, 80);
    nextDoc.couple.bride.displayName = patch.brideFullName.trim().slice(0, 80);
  }
  if (patch.brideShortName?.trim()) {
    nextDoc.couple.bride.shortName = patch.brideShortName.trim().slice(0, 40);
    nextDoc.couple.bride.monogramInitial = patch.brideShortName.trim().charAt(0).toUpperCase();
  }
  if (Array.isArray(patch.brideParents)) {
    const cleaned = patch.brideParents
      .map((line) => line.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 2);
    if (cleaned.length > 0) nextDoc.couple.bride.parents = cleaned;
  }
  if (patch.groomFullName?.trim()) {
    nextDoc.couple.groom.fullName = patch.groomFullName.trim().slice(0, 80);
    nextDoc.couple.groom.name = patch.groomFullName.trim().slice(0, 80);
    nextDoc.couple.groom.displayName = patch.groomFullName.trim().slice(0, 80);
  }
  if (patch.groomShortName?.trim()) {
    nextDoc.couple.groom.shortName = patch.groomShortName.trim().slice(0, 40);
    nextDoc.couple.groom.monogramInitial = patch.groomShortName.trim().charAt(0).toUpperCase();
  }
  if (Array.isArray(patch.groomParents)) {
    const cleaned = patch.groomParents
      .map((line) => line.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 2);
    if (cleaned.length > 0) nextDoc.couple.groom.parents = cleaned;
  }
  nextDoc.couple.displayPair = `${nextDoc.couple.bride.shortName} & ${nextDoc.couple.groom.shortName}`;

  if (patch.weddingDate && /^\d{4}-\d{2}-\d{2}$/.test(patch.weddingDate)) {
    nextDoc.wedding.date = patch.weddingDate;
    const parsedDate = new Date(`${patch.weddingDate}T12:00:00+07:00`);
    if (!Number.isNaN(parsedDate.getTime())) {
      nextDoc.wedding.displayDate = parsedDate.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
  }

  const eventPatchById = new Map((patch.events ?? []).map((ev) => [ev.id, ev]));

  nextDoc.sections = nextDoc.sections.map((section) => {
    if (section.type === "quote" && typeof patch.openingQuote === "string" && patch.openingQuote.trim()) {
      return {
        ...section,
        props: {
          ...section.props,
          text: patch.openingQuote.trim().slice(0, 500),
        },
      };
    }
    if (section.type === "closing" && typeof patch.closingMessage === "string" && patch.closingMessage.trim()) {
      return {
        ...section,
        props: {
          ...section.props,
          message: patch.closingMessage.trim().slice(0, 400),
          signatureHeading: nextDoc.couple.displayPair,
        },
      };
    }
    if (section.type === "events" && eventPatchById.size > 0) {
      return {
        ...section,
        props: {
          ...section.props,
          items: section.props.items.map((item) => {
            const evPatch = eventPatchById.get(item.id);
            if (!evPatch) return item;
            const nextDate =
              evPatch.dateISO && /^\d{4}-\d{2}-\d{2}$/.test(evPatch.dateISO)
                ? evPatch.dateISO
                : item.dateISO;
            let nextDayName = item.dayName;
            if (evPatch.dateISO && evPatch.dateISO !== item.dateISO) {
              const parsed = new Date(`${nextDate}T12:00:00+07:00`);
              if (!Number.isNaN(parsed.getTime())) {
                nextDayName = parsed.toLocaleDateString("id-ID", { weekday: "long" });
              }
            }
            const nextTimes =
              typeof evPatch.timeText === "string" && evPatch.timeText.trim()
                ? [
                    {
                      label: item.times[0]?.label || "Pukul",
                      value: evPatch.timeText.trim().slice(0, 60),
                    },
                    ...item.times.slice(1),
                  ]
                : item.times;
            return {
              ...item,
              title: evPatch.title?.trim() ? evPatch.title.trim().slice(0, 120) : item.title,
              dateISO: nextDate,
              dayName: nextDayName,
              times: nextTimes,
              venue: evPatch.venue !== undefined ? evPatch.venue.trim().slice(0, 160) : item.venue,
              address: evPatch.address !== undefined ? evPatch.address.trim().slice(0, 400) : item.address,
            };
          }),
        },
      };
    }
    return section;
  });

  const validated = validateInvitationDocument(nextDoc);
  if (!validated.ok) {
    return { ok: false, status: 400, error: validated.errors[0] ?? "Data tidak valid." };
  }

  let savedRev: { id: string; revision_number: number } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: latestRev } = await db
      .from("invitation_revisions")
      .select("revision_number")
      .eq("invitation_id", resolved.data.invitationId)
      .order("revision_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const latestNumber = (latestRev?.revision_number as number | undefined) ?? 0;
    if (
      typeof patch.expectedRevisionNumber === "number" &&
      latestNumber !== patch.expectedRevisionNumber
    ) {
      return {
        ok: false,
        status: 409,
        error:
          "Data undangan baru saja diperbarui dari perangkat lain. Muat ulang halaman agar perubahan terbaru tidak tertimpa.",
      };
    }

    const nextNumber = latestNumber + 1;
    const { data: inserted, error: insErr } = await db
      .from("invitation_revisions")
      .insert({
        invitation_id: resolved.data.invitationId,
        revision_number: nextNumber,
        schema_version: validated.document.schemaVersion,
        document: validated.document,
        kind: "checkpoint",
        created_by: null,
      })
      .select("id, revision_number")
      .single();

    if (!insErr && inserted) {
      savedRev = inserted as { id: string; revision_number: number };
      break;
    }
    if (insErr?.code !== "23505") break;
  }

  if (!savedRev) {
    return { ok: false, status: 500, error: "Gagal menyimpan data undangan." };
  }

  const now = new Date().toISOString();
  await db
    .from("invitations")
    .update({
      draft_revision_id: savedRev.id,
      primary_event_date: validated.document.wedding.date,
      updated_at: now,
    })
    .eq("id", resolved.data.invitationId);

  await syncEventBasedShareLinkExpiries(db, resolved.data.invitationId, validated.document).catch(
    () => undefined
  );

  await resetShareLinkSubmittedState(db, resolved.data.linkId, resolved.data.invitationId, now).catch(
    () => undefined
  );

  const nextExpiresAt =
    resolved.data.expiryMode === "event_plus_30"
      ? computeShareLinkExpiresAt({
          expiryMode: "event_plus_30",
          createdAtIso: resolved.data.createdAt,
          latestEventDateIso: extractLatestEventDateIso(validated.document),
        })
      : resolved.data.expiresAt;

  return {
    ok: true,
    data: {
      updatedAt: now,
      revisionNumber: savedRev.revision_number,
      expiresAt: nextExpiresAt,
    },
  };
}

export type ShareMediaSlot = "cover" | "bride" | "groom" | "gallery";

const MAX_ASSISTED_GALLERY_ITEMS = 12;

/**
 * Applies an already-validated uploaded image URL to a single draft invitation
 * via a valid customer-assisted share token that explicitly grants the `media` scope.
 */
export async function applyUploadedMediaToDraftViaEditToken(
  rawToken: string,
  input: {
    slot: ShareMediaSlot;
    publicUrl: string;
    altText?: string;
  }
): Promise<ResellerResult<{ updatedAt: string; slot: ShareMediaSlot; publicUrl: string }>> {
  const resolved = await resolveInvitationByEditToken(rawToken);
  if (!resolved.ok) return resolved;

  if (!canUseEditLinkScope(resolved.data.scopes, "media")) {
    return {
      ok: false,
      status: 403,
      error: "Tautan ini hanya mengizinkan pengisian teks, belum termasuk unggah foto.",
    };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Layanan belum dikonfigurasi." };
  }

  const nextDoc = structuredClone(resolved.data.document);
  const alt = input.altText?.trim().slice(0, 120) || "Foto undangan";

  if (input.slot === "cover") {
    nextDoc.cover.image = input.publicUrl;
  } else if (input.slot === "bride") {
    nextDoc.couple.bride.photo = input.publicUrl;
  } else if (input.slot === "groom") {
    nextDoc.couple.groom.photo = input.publicUrl;
  } else if (input.slot === "gallery") {
    const galleryIdx = nextDoc.sections.findIndex((s) => s.type === "gallery");
    if (galleryIdx === -1) {
      return { ok: false, status: 400, error: "Bagian galeri belum tersedia pada desain undangan ini." };
    }
    const sec = nextDoc.sections[galleryIdx];
    if (sec.type === "gallery") {
      if (sec.props.items.length >= MAX_ASSISTED_GALLERY_ITEMS) {
        return {
          ok: false,
          status: 400,
          error: `Maksimal ${MAX_ASSISTED_GALLERY_ITEMS} foto galeri melalui tautan klien.`,
        };
      }
      nextDoc.sections[galleryIdx] = {
        ...sec,
        props: {
          ...sec.props,
          items: [
            ...sec.props.items,
            {
              id: `share-${Date.now()}`,
              src: input.publicUrl,
              alt,
              aspect: "square",
            },
          ],
        },
      };
    }
  }

  const validated = validateInvitationDocument(nextDoc);
  if (!validated.ok) {
    return { ok: false, status: 400, error: validated.errors[0] ?? "Dokumen foto tidak valid." };
  }

  let savedRev: { id: string } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: latestRev } = await db
      .from("invitation_revisions")
      .select("revision_number")
      .eq("invitation_id", resolved.data.invitationId)
      .order("revision_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextNumber = ((latestRev?.revision_number as number | undefined) ?? 0) + 1;
    const { data: inserted, error: insErr } = await db
      .from("invitation_revisions")
      .insert({
        invitation_id: resolved.data.invitationId,
        revision_number: nextNumber,
        schema_version: validated.document.schemaVersion,
        document: validated.document,
        kind: "checkpoint",
        created_by: null,
      })
      .select("id")
      .single();

    if (!insErr && inserted) {
      savedRev = inserted as { id: string };
      break;
    }
    if (insErr?.code !== "23505") break;
  }

  if (!savedRev) {
    return { ok: false, status: 500, error: "Gagal menyimpan foto ke draft undangan." };
  }

  const now = new Date().toISOString();
  const { error: invUpdErr } = await db
    .from("invitations")
    .update({ draft_revision_id: savedRev.id, updated_at: now })
    .eq("id", resolved.data.invitationId);

  if (invUpdErr) {
    console.error("[reseller/applyUploadedMediaToDraftViaEditToken] Failed updating invitations:", {
      invitationId: resolved.data.invitationId,
      code: invUpdErr.code,
      message: invUpdErr.message,
    });
    return { ok: false, status: 500, error: "Gagal menautkan foto ke draft undangan." };
  }

  await resetShareLinkSubmittedState(db, resolved.data.linkId, resolved.data.invitationId, now).catch(
    () => undefined
  );

  return { ok: true, data: { updatedAt: now, slot: input.slot, publicUrl: input.publicUrl } };
}

