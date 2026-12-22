import "server-only";

import type { AuthContext } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import {
  isApprovedResellerTenantType,
  requireApprovedResellerWorkspace,
} from "@/src/server/reseller-auth";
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
  workspaceStatus: "active" | "suspended";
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

function mapCreditRpcError(
  err: { message?: string; code?: string } | null | undefined,
  fallback: string,
  costIdr?: number,
  tier?: ResellerPublishTier
): { status: number; error: string } {
  const msg = err?.message ?? "";
  if (msg.includes("INSUFFICIENT_CREDIT")) {
    return {
      status: 402,
      error: costIdr
        ? `Saldo kredit tersedia tidak cukup. Dibutuhkan Rp${costIdr.toLocaleString("id-ID")} untuk paket ${tier === "premium" ? "Premium" : "Basic"}.`
        : "Saldo kredit tersedia tidak cukup.",
    };
  }
  if (msg.includes("RESELLER_NOT_APPROVED")) {
    return {
      status: 403,
      error: "Fitur kredit reseller hanya tersedia untuk akun yang telah disetujui admin.",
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
  if (isMissingRelationError(err)) {
    return { status: 503, error: "Skema kredit reseller belum siap. Jalankan migrasi 030 dan 033." };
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

async function grantResellerEntitlementIdempotent(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  input: {
    workspaceId: string;
    invitationId: string;
    tier: ResellerPublishTier;
    features: Record<string, unknown>;
    grantedBy: string;
    sourceRef: string;
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const packageCode = `reseller-${input.tier}`;
  const payload = {
    workspace_id: input.workspaceId,
    invitation_id: input.invitationId,
    source_type: "override" as const,
    source_ref: input.sourceRef,
    package_code: packageCode,
    features: input.features,
    expires_at: null,
    is_active: true,
    granted_by: input.grantedBy,
  };

  const upsertRes = await db
    .from("entitlements")
    .upsert(payload, { onConflict: "source_ref" });

  if (!upsertRes.error) {
    return { ok: true };
  }

  // Handle legacy partial unique index (`WHERE source_ref IS NOT NULL`) returning 42P10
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

  // Fallback for databases where migration 033 has not yet added `source_ref`
  const { data: existing, error: exErr } = await db
    .from("entitlements")
    .select("id")
    .eq("workspace_id", input.workspaceId)
    .eq("invitation_id", input.invitationId)
    .eq("source_type", "override")
    .eq("package_code", packageCode)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (exErr) {
    return { ok: false, error: exErr.message || "Gagal memeriksa entitlement." };
  }
  if (existing) {
    return { ok: true };
  }

  const fallbackInsert = await db.from("entitlements").insert({
    workspace_id: input.workspaceId,
    invitation_id: input.invitationId,
    source_type: "override",
    package_code: packageCode,
    features: input.features,
    expires_at: null,
    is_active: true,
    granted_by: input.grantedBy,
  });

  if (fallbackInsert.error) {
    return { ok: false, error: fallbackInsert.error.message || "Gagal membuat entitlement." };
  }
  return { ok: true };
}

export async function getResellerCreditSnapshot(
  auth: AuthContext,
  workspaceId: string,
  limit = 40
): Promise<CreditResult<ResellerCreditSnapshot>> {
  const access = await requireApprovedResellerWorkspace(auth, workspaceId, {
    allowedRoles: ["owner", "editor", "viewer"],
    requireActive: false,
  });
  if (!access.ok) return access;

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
        workspaceStatus: access.data.status,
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
      workspaceStatus: access.data.status,
      balanceIdr,
      reservedIdr,
      availableIdr: Math.max(0, balanceIdr - reservedIdr),
      tiers: RESELLER_CREDIT_TIERS,
      ledger: (ledRes.data ?? []).map((r) => mapLedgerRow(r as Record<string, unknown>)),
    },
  };
}

/**
 * Credits an approved & active reseller workspace via the atomic `reseller_credit_topup` RPC.
 * Caller MUST already be verified as a platform admin.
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

  const { data: ws, error: wsErr } = await db
    .from("workspaces")
    .select("id, tenant_type, status")
    .eq("id", input.workspaceId)
    .maybeSingle();

  if (wsErr || !ws) {
    return { ok: false, status: 404, error: "Workspace reseller tidak ditemukan." };
  }
  if (!isApprovedResellerTenantType(String(ws.tenant_type ?? "personal"))) {
    return { ok: false, status: 403, error: "Top-up kredit hanya berlaku untuk akun reseller yang sudah disetujui." };
  }
  if (ws.status === "suspended") {
    return { ok: false, status: 403, error: "Tidak dapat menambahkan kredit ke akun reseller yang sedang ditangguhkan." };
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
    const mapped = mapCreditRpcError(error, "Gagal menambahkan kredit reseller.");
    return { ok: false, status: mapped.status, error: mapped.error };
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
 * Atomically reserves prepaid credit, publishes the invitation, finalizes credit
 * consumption, and idempotently grants the scoped `basic` or `premium` entitlement.
 *
 * Guarantees:
 * - Blocks personal accounts (`tenant_type !== 'reseller' | 'whitelabel'`)
 * - Blocks suspended reseller accounts (`workspaces.status === 'suspended'`)
 * - Safe against repeated requests with the same `clientRequestId` (no double deduction)
 * - Blocks double-charging an already published invitation
 * - Releases reserved credit immediately if publication fails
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
    duplicate?: boolean;
  }>
> {
  const access = await requireApprovedResellerWorkspace(auth, input.workspaceId, {
    allowedRoles: ["owner", "editor"],
    requireActive: true,
  });
  if (!access.ok) return access;

  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Konfigurasi service role server belum tersedia." };
  }

  const { data: inv, error: invErr } = await db
    .from("invitations")
    .select("id, workspace_id, slug, status, draft_revision_id, published_at, expires_at, grace_ends_at")
    .eq("id", input.invitationId)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();

  if (invErr || !inv || !inv.draft_revision_id) {
    return { ok: false, status: 404, error: "Draft undangan tidak ditemukan di workspace ini." };
  }
  if (inv.status === "suspended") {
    return { ok: false, status: 403, error: "Undangan ini sedang ditangguhkan oleh admin platform." };
  }

  const fallbackPkg = DEFAULT_PACKAGES.find((p) => p.code === input.tier);
  const { data: pkgRow } = await db
    .from("packages")
    .select("entitlements")
    .eq("code", input.tier)
    .maybeSingle();

  const tierFeatures = {
    ...((pkgRow?.entitlements ?? fallbackPkg?.entitlements ?? { canPublish: true }) as Record<string, unknown>),
    // Custom domain & reseller white-label remain deferred
    customDomain: false,
  };
  const targetEntitlements = mergeEntitlements([{ isActive: true, features: tierFeatures }]);

  const costIdr = getResellerPublishCostIdr(input.tier);
  const reserveKey = buildResellerCreditIdempotencyKey("reserve", input.invitationId, input.clientRequestId);
  const consumeKey = buildResellerCreditIdempotencyKey("consume", input.invitationId, input.clientRequestId);
  const releaseKey = buildResellerCreditIdempotencyKey("release", input.invitationId, input.clientRequestId);
  const entitlementSourceRef = `reseller-credit:${input.invitationId}:${input.clientRequestId}`;

  // 1) Fast idempotency check: if this exact clientRequestId was already consumed,
  //    ensure entitlement exists and return without reserving or deducting again.
  const { data: existingConsume } = await db
    .from("reseller_credit_ledger")
    .select("workspace_id, reference_id, balance_after_idr, reserved_after_idr")
    .eq("idempotency_key", consumeKey)
    .maybeSingle();

  if (existingConsume) {
    if (String(existingConsume.workspace_id) !== input.workspaceId || String(existingConsume.reference_id) !== input.invitationId) {
      return { ok: false, status: 409, error: "Kunci permintaan sudah digunakan untuk undangan lain." };
    }
    const entRes = await grantResellerEntitlementIdempotent(db, {
      workspaceId: input.workspaceId,
      invitationId: input.invitationId,
      tier: input.tier,
      features: tierFeatures,
      grantedBy: auth.user.id,
      sourceRef: entitlementSourceRef,
    });
    if (!entRes.ok) {
      return { ok: false, status: 500, error: "Publikasi sudah tercatat, namun gagal memastikan hak akses. Hubungi admin." };
    }
    const { data: walletRow } = await db
      .from("reseller_credit_accounts")
      .select("balance_idr, reserved_idr")
      .eq("workspace_id", input.workspaceId)
      .maybeSingle();
    const bal = Number(walletRow?.balance_idr ?? existingConsume.balance_after_idr ?? 0);
    const resv = Number(walletRow?.reserved_idr ?? existingConsume.reserved_after_idr ?? 0);
    return {
      ok: true,
      data: {
        slug: String(inv.slug),
        publishedAt: String(inv.published_at ?? new Date().toISOString()),
        expiresAt: inv.expires_at ? String(inv.expires_at) : null,
        graceEndsAt: inv.grace_ends_at ? String(inv.grace_ends_at) : null,
        tier: input.tier,
        costIdr,
        balanceIdr: bal,
        availableIdr: Math.max(0, bal - resv),
        duplicate: true,
      },
    };
  }

  // 2) Prevent accidental double charge on an already published invitation
  if (inv.status === "published") {
    return {
      ok: false,
      status: 409,
      error: "Undangan ini sudah diterbitkan. Perubahan konten tetap dapat disimpan tanpa memotong kredit lagi.",
    };
  }

  // 3) Validate draft template/features match the chosen reseller tier BEFORE reserving credit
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

  // 4) Reserve prepaid credit atomically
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
    const mapped = mapCreditRpcError(
      reserveRes.error,
      "Gagal mereservasi kredit reseller.",
      costIdr,
      input.tier
    );
    return { ok: false, status: mapped.status, error: mapped.error };
  }

  // 5) Publish draft; on failure immediately release reservation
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

  // 6) Finalize consumption atomically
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
    const mapped = mapCreditRpcError(
      consumeRes.error,
      "Undangan terbit namun gagal memfinalisasi ledger kredit. Hubungi admin."
    );
    return { ok: false, status: mapped.status, error: mapped.error };
  }

  // 7) Grant scoped entitlement idempotently and fail loudly if it fails
  const entRes = await grantResellerEntitlementIdempotent(db, {
    workspaceId: input.workspaceId,
    invitationId: input.invitationId,
    tier: input.tier,
    features: tierFeatures,
    grantedBy: auth.user.id,
    sourceRef: entitlementSourceRef,
  });

  if (!entRes.ok) {
    await db
      .from("audit_logs")
      .insert({
        actor_user_id: auth.user.id,
        workspace_id: input.workspaceId,
        invitation_id: input.invitationId,
        action: "reseller_credit.entitlement_error",
        target_type: "invitation",
        target_id: input.invitationId,
        diff: { tier: input.tier, sourceRef: entitlementSourceRef, error: entRes.error },
      })
      .then(() => undefined, () => undefined);
    return {
      ok: false,
      status: 500,
      error: "Kredit terpotong dan undangan terbit, namun gagal mengaktifkan hak akses paket. Hubungi admin.",
    };
  }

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
      duplicate: wallet?.duplicate ?? false,
    },
  };
}
