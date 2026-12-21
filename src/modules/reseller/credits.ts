import "server-only";

import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import { DEFAULT_PACKAGES } from "@/src/modules/billing/packages-catalog";
import { mergeEntitlements } from "@/src/modules/billing/entitlements";
import { evaluatePremiumPublishConflicts } from "@/src/modules/billing/premium-features";
import { validateInvitationDocument } from "@/src/modules/invitations/schema";
import { publishInvitationDraft } from "@/src/modules/invitations/supabase-repository";
import {
  buildResellerCreditIdempotencyKey,
  getResellerPublishCostIdr,
  RESELLER_CREDIT_TIERS,
  validateResellerTopupAmount,
  type ResellerCreditEntryType,
  type ResellerPublishTier,
} from "./credit-helpers";

export interface ResellerCreditLedgerEntry {
  id: string;
  entryType: ResellerCreditEntryType;
  amountIdr: number;
  balanceAfterIdr: number;
  reservedAfterIdr: number;
  referenceType: string;
  referenceId: string;
  idempotencyKey: string;
  note: string;
  createdAt: string;
}

export interface ResellerCreditSnapshot {
  schemaReady: boolean;
  workspaceId: string;
  balanceIdr: number;
  reservedIdr: number;
  availableIdr: number;
  tiers: typeof RESELLER_CREDIT_TIERS;
  ledger: ResellerCreditLedgerEntry[];
}

export type CreditResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

function mapLedgerRow(row: Record<string, unknown>): ResellerCreditLedgerEntry {
  return {
    id: String(row.id),
    entryType: String(row.entry_type) as ResellerCreditEntryType,
    amountIdr: Number(row.amount_idr ?? 0),
    balanceAfterIdr: Number(row.balance_after_idr ?? 0),
    reservedAfterIdr: Number(row.reserved_after_idr ?? 0),
    referenceType: String(row.reference_type ?? ""),
    referenceId: String(row.reference_id ?? ""),
    idempotencyKey: String(row.idempotency_key ?? ""),
    note: String(row.note ?? ""),
    createdAt: String(row.created_at ?? ""),
  };
}

function parseRpcRow(data: unknown): {
  ledgerId: string;
  balanceIdr: number;
  reservedIdr: number;
  availableIdr: number;
  duplicate: boolean;
} | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  return {
    ledgerId: String(r.ledger_id ?? ""),
    balanceIdr: Number(r.balance_idr ?? 0),
    reservedIdr: Number(r.reserved_idr ?? 0),
    availableIdr: Number(r.available_idr ?? 0),
    duplicate: Boolean(r.duplicate),
  };
}

export async function getResellerCreditSnapshot(
  auth: AuthContext,
  workspaceId: string,
  limit = 40
): Promise<CreditResult<ResellerCreditSnapshot>> {
  const { data: membership } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!membership) {
    return { ok: false, status: 403, error: "Anda tidak memiliki akses ke workspace ini." };
  }

  const [accRes, ledRes] = await Promise.all([
    auth.supabase
      .from("reseller_credit_accounts")
      .select("balance_idr, reserved_idr")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    auth.supabase
      .from("reseller_credit_ledger")
      .select("id, entry_type, amount_idr, balance_after_idr, reserved_after_idr, reference_type, reference_id, idempotency_key, note, created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(Math.max(1, Math.min(100, limit))),
  ]);

  if (accRes.error && isMissingRelationError(accRes.error)) {
    return {
      ok: true,
      data: {
        schemaReady: false,
        workspaceId,
        balanceIdr: 0,
        reservedIdr: 0,
        availableIdr: 0,
        tiers: RESELLER_CREDIT_TIERS,
        ledger: [],
      },
    };
  }
  if (accRes.error || (ledRes.error && !isMissingRelationError(ledRes.error))) {
    return { ok: false, status: 500, error: "Gagal membaca saldo dan riwayat kredit reseller." };
  }

  const balanceIdr = Number(accRes.data?.balance_idr ?? 0);
  const reservedIdr = Number(accRes.data?.reserved_idr ?? 0);

  return {
    ok: true,
    data: {
      schemaReady: true,
      workspaceId,
      balanceIdr,
      reservedIdr,
      availableIdr: Math.max(0, balanceIdr - reservedIdr),
      tiers: RESELLER_CREDIT_TIERS,
      ledger: (ledRes.data ?? []).map((r) => mapLedgerRow(r as Record<string, unknown>)),
    },
  };
}

/**
 * Credits a reseller workspace via the atomic `reseller_credit_topup` Postgres RPC.
 * Caller MUST already be verified as a platform admin or verified payment webhook.
 */
export async function adminTopupResellerCredit(input: {
  workspaceId: string;
  amountIdr: number;
  referenceId: string;
  note: string;
  actorUserId: string;
}): Promise<
  CreditResult<{
    ledgerId: string;
    balanceIdr: number;
    reservedIdr: number;
    availableIdr: number;
    duplicate: boolean;
  }>
> {
  const valid = validateResellerTopupAmount(input.amountIdr);
  if (!valid.ok) return { ok: false, status: 400, error: valid.error };

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi service role server belum tersedia." };
  }

  const idempotencyKey = buildResellerCreditIdempotencyKey("topup", input.referenceId);
  const { data, error } = await db.rpc("reseller_credit_topup", {
    p_workspace_id: input.workspaceId,
    p_amount_idr: valid.amountIdr,
    p_reference_type: "admin_topup",
    p_reference_id: input.referenceId,
    p_idempotency_key: idempotencyKey,
    p_note: input.note.trim().slice(0, 400),
    p_actor_user_id: input.actorUserId,
    p_metadata: { source: "platform_admin" },
  });

  if (error) {
    if (isMissingRelationError(error)) {
      return { ok: false, status: 503, error: "Jalankan migrasi 030 terlebih dahulu." };
    }
    return { ok: false, status: 500, error: "Gagal menambahkan kredit reseller." };
  }

  const parsed = parseRpcRow(data);
  if (!parsed) {
    return { ok: false, status: 500, error: "Respon ledger kredit tidak valid." };
  }

  await db
    .from("audit_logs")
    .insert({
      actor_user_id: input.actorUserId,
      workspace_id: input.workspaceId,
      action: "reseller_credit.topup",
      target_type: "workspace",
      target_id: input.workspaceId,
      diff: { amountIdr: valid.amountIdr, referenceId: input.referenceId, duplicate: parsed.duplicate },
    })
    .then(() => undefined, () => undefined);

  return { ok: true, data: parsed };
}

/**
 * Atomically reserves prepaid credit, publishes the invitation, grants the
 * scoped `basic` or `premium` entitlement, and finalizes consumption.
 * If publication fails, the reservation is immediately released back to available balance.
 */
export async function publishInvitationWithResellerCredit(
  auth: AuthContext,
  input: {
    workspaceId: string;
    invitationId: string;
    tier: ResellerPublishTier;
    clientRequestId: string;
  }
): Promise<
  CreditResult<{
    slug: string;
    publishedAt: string;
    expiresAt: string | null;
    graceEndsAt: string | null;
    tier: ResellerPublishTier;
    costIdr: number;
    balanceIdr: number;
    availableIdr: number;
  }>
> {
  const { data: membership } = await auth.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", input.workspaceId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!membership || !["owner", "editor"].includes(String(membership.role))) {
    return { ok: false, status: 403, error: "Anda tidak memiliki izin menerbitkan undangan di workspace ini." };
  }

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi service role server belum tersedia." };
  }

  const { data: inv } = await db
    .from("invitations")
    .select("id, workspace_id, draft_revision_id")
    .eq("id", input.invitationId)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();

  if (!inv || !inv.draft_revision_id) {
    return { ok: false, status: 404, error: "Draft undangan tidak ditemukan di workspace ini." };
  }

  const fallbackPkg = DEFAULT_PACKAGES.find((p) => p.code === input.tier);
  const { data: pkgRow } = await db
    .from("packages")
    .select("entitlements")
    .eq("code", input.tier)
    .maybeSingle();

  const tierFeatures = (pkgRow?.entitlements ?? fallbackPkg?.entitlements ?? { canPublish: true }) as Record<string, unknown>;
  const targetEntitlements = mergeEntitlements([{ isActive: true, features: tierFeatures }]);

  // Verify draft template/features match the chosen reseller tier BEFORE reserving credit
  const { data: draftRev } = await db
    .from("invitation_revisions")
    .select("document")
    .eq("id", inv.draft_revision_id)
    .eq("invitation_id", input.invitationId)
    .maybeSingle();

  if (draftRev?.document) {
    const validatedDraft = validateInvitationDocument(draftRev.document);
    if (validatedDraft.ok) {
      const conflictEval = evaluatePremiumPublishConflicts(
        validatedDraft.document,
        targetEntitlements
      );
      if (!conflictEval.allowed) {
        return {
          ok: false,
          status: 403,
          error:
            conflictEval.message ??
            "Draft memakai fitur Premium. Pilih paket Premium (Rp45.000) atau nonaktifkan fitur Premium terlebih dahulu.",
        };
      }
    }
  }

  const costIdr = getResellerPublishCostIdr(input.tier);
  const reserveKey = buildResellerCreditIdempotencyKey("reserve", input.invitationId, input.clientRequestId);
  const consumeKey = buildResellerCreditIdempotencyKey("consume", input.invitationId, input.clientRequestId);
  const releaseKey = buildResellerCreditIdempotencyKey("release", input.invitationId, input.clientRequestId);

  const reserveRes = await db.rpc("reseller_credit_reserve", {
    p_workspace_id: input.workspaceId,
    p_amount_idr: costIdr,
    p_reference_type: "invitation_publish",
    p_reference_id: input.invitationId,
    p_idempotency_key: reserveKey,
    p_note: `Reservasi publikasi ${input.tier}`,
    p_actor_user_id: auth.user.id,
    p_metadata: { tier: input.tier, requestId: input.clientRequestId },
  });

  if (reserveRes.error) {
    const msg = reserveRes.error.message ?? "";
    if (msg.includes("INSUFFICIENT_CREDIT")) {
      return {
        ok: false,
        status: 402,
        error: `Saldo kredit tersedia tidak cukup. Dibutuhkan Rp${costIdr.toLocaleString("id-ID")} untuk paket ${input.tier === "premium" ? "Premium" : "Basic"}.`,
      };
    }
    if (isMissingRelationError(reserveRes.error)) {
      return { ok: false, status: 503, error: "Jalankan migrasi 030 terlebih dahulu." };
    }
    return { ok: false, status: 500, error: "Gagal mereservasi kredit reseller." };
  }

  // Attempt publication; on any failure immediately compensate by releasing the reservation.
  const pubRes = await publishInvitationDraft(auth, input.invitationId);
  if (!pubRes.ok) {
    await db.rpc("reseller_credit_release", {
      p_workspace_id: input.workspaceId,
      p_amount_idr: costIdr,
      p_reference_type: "invitation_publish_failed",
      p_reference_id: input.invitationId,
      p_idempotency_key: releaseKey,
      p_note: `Pengembalian kredit karena publikasi gagal: ${pubRes.error.slice(0, 120)}`,
      p_actor_user_id: auth.user.id,
      p_metadata: { tier: input.tier, requestId: input.clientRequestId },
    });
    return { ok: false, status: pubRes.status, error: pubRes.error };
  }

  // Finalize consumption atomically
  const consumeRes = await db.rpc("reseller_credit_consume", {
    p_workspace_id: input.workspaceId,
    p_amount_idr: costIdr,
    p_reference_type: "invitation_publish",
    p_reference_id: input.invitationId,
    p_idempotency_key: consumeKey,
    p_note: `Publikasi ${input.tier} (${pubRes.data.slug})`,
    p_actor_user_id: auth.user.id,
    p_metadata: { tier: input.tier, slug: pubRes.data.slug, requestId: input.clientRequestId },
  });

  if (consumeRes.error) {
    return { ok: false, status: 500, error: "Undangan terbit namun gagal memfinalisasi ledger kredit. Hubungi admin." };
  }

  // Grant scoped entitlement matching the paid tier (customDomain stays false per OD-07)
  await db.from("entitlements").insert({
    workspace_id: input.workspaceId,
    invitation_id: input.invitationId,
    source_type: "override",
    package_code: `reseller-${input.tier}`,
    features: tierFeatures,
    expires_at: null,
    is_active: true,
    granted_by: auth.user.id,
  });

  const wallet = parseRpcRow(consumeRes.data);
  return {
    ok: true,
    data: {
      slug: pubRes.data.slug,
      publishedAt: pubRes.data.publishedAt,
      expiresAt: pubRes.data.expiresAt,
      graceEndsAt: pubRes.data.graceEndsAt,
      tier: input.tier,
      costIdr,
      balanceIdr: wallet?.balanceIdr ?? 0,
      availableIdr: wallet?.availableIdr ?? 0,
    },
  };
}
