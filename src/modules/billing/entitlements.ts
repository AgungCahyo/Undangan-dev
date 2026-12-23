import {
  FREE_DRAFT_ENTITLEMENTS,
  FULL_LEGACY_ENTITLEMENTS,
  PHOTOBOOTH_DEFAULT_MAX_MB,
  PHOTOBOOTH_DEFAULT_MAX_PHOTOS,
  partialEntitlementsSchema,
  type EntitlementsMap,
  type OrderStatus,
  type PartialEntitlementsMap,
} from "./packages-catalog";

const ALLOWED_ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  pending: ["paid", "failed", "expired"],
  failed: ["paid", "expired"],
  expired: ["paid"],
  paid: ["refunded"],
  refunded: [],
};

/** Enforces one-way order lifecycle transitions so settled/refunded orders cannot regress. */
export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface EntitlementRecordInput {
  isActive: boolean;
  expiresAt?: string | null;
  features: unknown;
}

export type BooleanEntitlementKey = {
  [K in keyof EntitlementsMap]-?: Exclude<EntitlementsMap[K], undefined> extends boolean ? K : never;
}[keyof EntitlementsMap];

export interface EntitlementDecision {
  allowed: boolean;
  reason?: string;
}

/**
 * When `BILLING_ENFORCEMENT=strict`, unentitled workspaces are blocked from
 * publishing or exceeding plan limits. Defaults to `false` (advisory mode)
 * until a live payment gateway and migration 022 are active.
 */
export function isBillingEnforcementEnabled(): boolean {
  const mode = (process.env.BILLING_ENFORCEMENT ?? "").trim().toLowerCase();
  return mode === "strict" || mode === "true" || mode === "1";
}

export function mergeEntitlements(
  records: readonly EntitlementRecordInput[],
  options?: { isLegacyRoot?: boolean; nowMs?: number }
): EntitlementsMap {
  if (options?.isLegacyRoot) {
    return { ...FULL_LEGACY_ENTITLEMENTS };
  }

  const nowMs = options?.nowMs ?? Date.now();
  const effective: EntitlementsMap = { ...FREE_DRAFT_ENTITLEMENTS };

  for (const record of records) {
    if (!record.isActive) continue;
    if (record.expiresAt) {
      const exp = Date.parse(record.expiresAt);
      if (!Number.isNaN(exp) && exp <= nowMs) continue;
    }

    const parsed = partialEntitlementsSchema.safeParse(record.features);
    if (!parsed.success) continue;
    const f: PartialEntitlementsMap = parsed.data;

    if (typeof f.maxInvitations === "number") {
      effective.maxInvitations = Math.max(effective.maxInvitations, f.maxInvitations);
    }
    if (f.maxGuests === null) {
      effective.maxGuests = null;
    } else if (typeof f.maxGuests === "number" && effective.maxGuests !== null) {
      effective.maxGuests = Math.max(effective.maxGuests, f.maxGuests);
    }
    if (typeof f.maxStorageMb === "number") {
      effective.maxStorageMb = Math.max(effective.maxStorageMb, f.maxStorageMb);
    }
    if (typeof f.maxPhotoBoothPhotos === "number") {
      effective.maxPhotoBoothPhotos = Math.max(
        effective.maxPhotoBoothPhotos ?? 0,
        f.maxPhotoBoothPhotos
      );
    }
    if (typeof f.maxPhotoBoothMb === "number") {
      effective.maxPhotoBoothMb = Math.max(
        effective.maxPhotoBoothMb ?? 0,
        f.maxPhotoBoothMb
      );
    }
    if (f.canPublish) effective.canPublish = true;
    if (f.photoBooth) effective.photoBooth = true;
    if (f.photoWall) effective.photoWall = true;
    if (f.whatsappBlast) effective.whatsappBlast = true;
    if (f.removeBranding) effective.removeBranding = true;
    if (f.premiumTemplates) effective.premiumTemplates = true;
    if (f.customDomain) effective.customDomain = true;
    if (f.backgroundMusic) effective.backgroundMusic = true;
    if (f.syncedLyrics) effective.syncedLyrics = true;
    if (f.miniGame) effective.miniGame = true;
  }

  // Standard features are never gated by legacy Basic/Premium entitlement flags.
  effective.backgroundMusic = true;
  effective.premiumTemplates = true;
  effective.syncedLyrics = true;
  effective.miniGame = true;

  // Fallback for legacy PhotoBooth entitlement rows granted before explicit quota keys.
  if (effective.photoBooth) {
    if ((effective.maxPhotoBoothPhotos ?? 0) <= 0) {
      effective.maxPhotoBoothPhotos = PHOTOBOOTH_DEFAULT_MAX_PHOTOS;
    }
    if ((effective.maxPhotoBoothMb ?? 0) <= 0) {
      effective.maxPhotoBoothMb = PHOTOBOOTH_DEFAULT_MAX_MB;
    }
  }

  return effective;
}

export function checkCanPublish(
  entitlements: EntitlementsMap,
  enforced = isBillingEnforcementEnabled()
): EntitlementDecision {
  if (!enforced || entitlements.canPublish) return { allowed: true };
  return {
    allowed: false,
    reason:
      "Undangan ini masih berupa draft. Aktifkan Paket Personal untuk menerbitkan undangan ini.",
  };
}

/**
 * @deprecated Legacy workspace-level invitation limit helper retained for backward compatibility.
 * Personal accounts can create unlimited free draft invitations.
 */
export function checkCanCreateInvitation(
  entitlements: EntitlementsMap,
  currentInvitationCount: number,
  enforced = isBillingEnforcementEnabled()
): EntitlementDecision {
  if (!enforced || currentInvitationCount < entitlements.maxInvitations) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: `Batas undangan tercapai (${entitlements.maxInvitations}).`,
  };
}

/**
 * @deprecated Legacy guest quota helper retained for backward compatibility.
 * Active Personal & Reseller packages do not enforce guest count caps.
 */
export function checkCanAddGuests(
  entitlements: EntitlementsMap,
  currentGuestCount: number,
  addingCount = 1,
  enforced = isBillingEnforcementEnabled()
): EntitlementDecision {
  if (
    !enforced ||
    entitlements.maxGuests === null ||
    entitlements.maxGuests === undefined ||
    currentGuestCount + addingCount <= entitlements.maxGuests
  ) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: `Kuota tamu terlampaui (maksimal ${entitlements.maxGuests} tamu untuk paket aktif).`,
  };
}

/**
 * @deprecated Legacy generic feature-gate helper retained for backward compatibility.
 * Use per-invitation publish conflict evaluation or add-on entitlement checks instead.
 */
export function checkCanUseFeature(
  entitlements: EntitlementsMap,
  feature: BooleanEntitlementKey,
  label: string,
  enforced = isBillingEnforcementEnabled()
): EntitlementDecision {
  if (!enforced || entitlements[feature]) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: `Fitur ${label} belum termasuk dalam paket publikasi undangan ini.`,
  };
}
