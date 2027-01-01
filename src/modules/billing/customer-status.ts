import type { StatusTone } from "@/src/components/ui/primitives";
import type { EntitlementsMap } from "./packages-catalog";
import { evaluatePublicationLifecycle } from "./publication-lifecycle";

export type CustomerInvitationStatusKey =
  | "free_draft"
  | "pending_payment"
  | "paid_ready"
  | "active"
  | "expiring_soon"
  | "expired"
  | "archived"
  | "suspended";

export type CustomerPackageTier = "free" | "basic" | "premium";

export interface CustomerStatusOrderInput {
  id: string;
  orderCode: string;
  invitationId: string | null;
  packageCode: string;
  packageName: string;
  finalAmountIdr: number;
  status: "pending" | "paid" | "expired" | "failed" | "refunded";
  createdAt: string;
  paidAt: string | null;
  bundledAddonCodes?: string[];
}

export interface CustomerStatusInvitationInput {
  id: string;
  status: "draft" | "published" | "archived" | "suspended";
  isLegacyRoot?: boolean;
  publishedAt?: string | null;
  expiresAt?: string | null;
  graceEndsAt?: string | null;
  hasUnpublishedChanges?: boolean;
  renewalCount?: number;
}

export interface CustomerInvitationSummary {
  statusKey: CustomerInvitationStatusKey;
  statusLabel: string;
  tone: StatusTone;
  packageTier: CustomerPackageTier;
  packageLabel: string;
  hasPaidPlan: boolean;
  hasCustomDomainAddon: boolean;
  hasPhotoBoothAddon: boolean;
  hasPhotoWallAddon: boolean;
  expiresAt: string | null;
  daysUntilExpiry: number | null;
  validitySummary: string;
  nextActionHint: string;
  pendingOrder: CustomerStatusOrderInput | null;
  pendingPlanOrder: CustomerStatusOrderInput | null;
  paidPlanOrder: CustomerStatusOrderInput | null;
  latestFailedOrExpiredOrder: CustomerStatusOrderInput | null;
}

const PLAN_CODES = new Set(["basic", "premium", "standard"]);

export function formatIndonesianDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function deriveCustomerInvitationStatus(input: {
  invitation: CustomerStatusInvitationInput;
  entitlements?: EntitlementsMap | null;
  orders?: readonly CustomerStatusOrderInput[];
  nowMs?: number;
}): CustomerInvitationSummary {
  const { invitation, entitlements, orders = [], nowMs = Date.now() } = input;

  const invOrders = orders
    .filter((o) => o.invitationId === invitation.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const pendingOrder = invOrders.find((o) => o.status === "pending") ?? null;
  const pendingPlanOrder =
    invOrders.find((o) => o.status === "pending" && PLAN_CODES.has(o.packageCode)) ?? null;
  const paidPlanOrders = invOrders.filter(
    (o) => o.status === "paid" && PLAN_CODES.has(o.packageCode)
  );
  const paidPlanOrder =
    paidPlanOrders.find((o) => o.packageCode === "premium") ?? paidPlanOrders[0] ?? null;

  const isPremiumByEnt = Boolean(entitlements?.removeBranding);
  const isBasicByEnt = Boolean(entitlements?.canPublish);

  let packageTier: CustomerPackageTier = "free";
  if (isPremiumByEnt || paidPlanOrder?.packageCode === "premium") {
    packageTier = "premium";
  } else if (isBasicByEnt || paidPlanOrder !== null || invitation.isLegacyRoot) {
    packageTier = "basic";
  }

  const packageLabel =
    packageTier === "premium"
      ? "Premium"
      : packageTier === "basic"
        ? "Personal"
        : "Draft Gratis";

  const hasPaidPlan = packageTier !== "free";
  const hasCustomDomainAddon = Boolean(
    entitlements?.customDomain ||
      invOrders.some((o) => o.status === "paid" && o.packageCode === "addon-custom-domain")
  );
  const hasPhotoBoothAddon = Boolean(entitlements?.photoBooth || invitation.isLegacyRoot);
  const hasPhotoWallAddon = Boolean(entitlements?.photoWall || invitation.isLegacyRoot);

  const latestFailedOrExpiredOrder =
    !hasPaidPlan && !pendingPlanOrder
      ? (invOrders.find((o) => o.status === "failed" || o.status === "expired") ?? null)
      : null;

  if (invitation.status === "archived") {
    return {
      statusKey: "archived",
      statusLabel: "Diarsipkan",
      tone: "neutral",
      packageTier,
      packageLabel,
      hasPaidPlan,
      hasCustomDomainAddon,
      hasPhotoBoothAddon,
      hasPhotoWallAddon,
      expiresAt: invitation.expiresAt ?? null,
      daysUntilExpiry: null,
      validitySummary: "Tersimpan aman di arsip",
      nextActionHint: "Buka kembali kapan saja jika ingin melanjutkan",
      pendingOrder,
      pendingPlanOrder,
      paidPlanOrder,
      latestFailedOrExpiredOrder,
    };
  }

  if (invitation.status === "suspended") {
    return {
      statusKey: "suspended",
      statusLabel: "Ditangguhkan",
      tone: "error",
      packageTier,
      packageLabel,
      hasPaidPlan,
      hasCustomDomainAddon,
      hasPhotoBoothAddon,
      hasPhotoWallAddon,
      expiresAt: invitation.expiresAt ?? null,
      daysUntilExpiry: null,
      validitySummary: "Publikasi ditangguhkan sementara",
      nextActionHint: "Hubungi dukungan untuk bantuan lebih lanjut",
      pendingOrder,
      pendingPlanOrder,
      paidPlanOrder,
      latestFailedOrExpiredOrder,
    };
  }

  if (invitation.status === "published") {
    const lifecycle = evaluatePublicationLifecycle({
      status: invitation.status,
      isLegacyRoot: invitation.isLegacyRoot,
      expiresAt: invitation.expiresAt,
      graceEndsAt: invitation.graceEndsAt,
      nowMs,
    });

    const formattedExpiry = formatIndonesianDate(invitation.expiresAt);

    if (
      lifecycle.state === "grace_period" ||
      lifecycle.state === "archive_eligible"
    ) {
      return {
        statusKey: "expired",
        statusLabel: "Kedaluwarsa",
        tone: "error",
        packageTier,
        packageLabel,
        hasPaidPlan,
        hasCustomDomainAddon,
        hasPhotoBoothAddon,
        hasPhotoWallAddon,
        expiresAt: invitation.expiresAt ?? null,
        daysUntilExpiry: 0,
        validitySummary: formattedExpiry
          ? `Masa aktif berakhir pada ${formattedExpiry}`
          : "Masa aktif telah berakhir",
        nextActionHint: "Perpanjang 12 bulan (Rp29.000) agar undangan tetap dapat diakses",
        pendingOrder,
        pendingPlanOrder,
        paidPlanOrder,
        latestFailedOrExpiredOrder,
      };
    }

    if (
      lifecycle.state === "active" &&
      lifecycle.daysUntilExpiry !== null &&
      lifecycle.daysUntilExpiry <= 30
    ) {
      return {
        statusKey: "expiring_soon",
        statusLabel: "Akan Berakhir",
        tone: "warning",
        packageTier,
        packageLabel,
        hasPaidPlan,
        hasCustomDomainAddon,
        hasPhotoBoothAddon,
        hasPhotoWallAddon,
        expiresAt: invitation.expiresAt ?? null,
        daysUntilExpiry: lifecycle.daysUntilExpiry,
        validitySummary: formattedExpiry
          ? `Aktif s.d. ${formattedExpiry} (${lifecycle.daysUntilExpiry} hari lagi)`
          : `${lifecycle.daysUntilExpiry} hari tersisa`,
        nextActionHint: "Segera perpanjang masa aktif sebelum berakhir",
        pendingOrder,
        pendingPlanOrder,
        paidPlanOrder,
        latestFailedOrExpiredOrder,
      };
    }

    return {
      statusKey: "active",
      statusLabel: "Aktif",
      tone: "success",
      packageTier,
      packageLabel,
      hasPaidPlan,
      hasCustomDomainAddon,
      hasPhotoBoothAddon,
      hasPhotoWallAddon,
      expiresAt: invitation.expiresAt ?? null,
      daysUntilExpiry: lifecycle.daysUntilExpiry,
      validitySummary: formattedExpiry
        ? `Aktif s.d. ${formattedExpiry}${
            lifecycle.daysUntilExpiry !== null ? ` (${lifecycle.daysUntilExpiry} hari lagi)` : ""
          }`
        : "Aktif · Bebas diedit selama masa aktif",
      nextActionHint: invitation.hasUnpublishedChanges
        ? "Ada perubahan baru yang siap ditayangkan"
        : "Bagikan tautan undangan ke tamu & pantau RSVP",
      pendingOrder,
      pendingPlanOrder,
      paidPlanOrder,
      latestFailedOrExpiredOrder,
    };
  }

  // Status is draft
  if (hasPaidPlan) {
    return {
      statusKey: "paid_ready",
      statusLabel: "Pembayaran Berhasil — Siap Diterbitkan",
      tone: "success",
      packageTier,
      packageLabel,
      hasPaidPlan: true,
      hasCustomDomainAddon,
      hasPhotoBoothAddon,
      hasPhotoWallAddon,
      expiresAt: invitation.expiresAt ?? null,
      daysUntilExpiry: null,
      validitySummary: "12 bulan dimulai saat undangan diterbitkan",
      nextActionHint: "Klik Terbitkan Undangan agar link dapat dibuka tamu",
      pendingOrder,
      pendingPlanOrder,
      paidPlanOrder,
      latestFailedOrExpiredOrder,
    };
  }

  if (pendingPlanOrder) {
    return {
      statusKey: "pending_payment",
      statusLabel: "Menunggu Pembayaran",
      tone: "warning",
      packageTier: "free",
      packageLabel: "Draft Gratis",
      hasPaidPlan: false,
      hasCustomDomainAddon,
      hasPhotoBoothAddon,
      hasPhotoWallAddon,
      expiresAt: invitation.expiresAt ?? null,
      daysUntilExpiry: null,
      validitySummary: "Masa aktif berjalan setelah pembayaran lunas & diterbitkan",
      nextActionHint: `Selesaikan pembayaran ${pendingPlanOrder.packageName} (${pendingPlanOrder.orderCode})`,
      pendingOrder,
      pendingPlanOrder,
      paidPlanOrder,
      latestFailedOrExpiredOrder,
    };
  }

  return {
    statusKey: "free_draft",
    statusLabel: "Draft Gratis",
    tone: "neutral",
    packageTier: "free",
    packageLabel: "Draft Gratis",
    hasPaidPlan: false,
    hasCustomDomainAddon,
    hasPhotoBoothAddon,
    hasPhotoWallAddon,
    expiresAt: invitation.expiresAt ?? null,
    daysUntilExpiry: null,
    validitySummary: "Susun & edit draft gratis tanpa batas waktu",
    nextActionHint: "Lengkapi data & desain, lalu pilih paket saat siap menerbitkan",
    pendingOrder,
    pendingPlanOrder,
    paidPlanOrder,
    latestFailedOrExpiredOrder,
  };
}

export type OrderEligibilityResult =
  | {
      allowed: true;
      reusePendingOrder?: CustomerStatusOrderInput;
      isUpgradeFromBasic?: boolean;
    }
  | {
      allowed: false;
      status: 400 | 409;
      error: string;
    };

const RETIRED_CUSTOMER_PACKAGES: Record<string, string> = {
  standard: "Paket Standard sudah tidak tersedia untuk pembelian baru.",
  premium:
    "Paket Premium sudah diarsipkan dan tidak tersedia untuk pembelian baru. Publikasi baru menggunakan Paket Personal.",
  "addon-photobooth-wall":
    "Paket bundel lama ini sudah digantikan. PhotoBooth, PhotoWall, dan bundel terbarunya tersedia sebagai add-on terpisah untuk undangan Anda.",
};

const FRESH_PENDING_REUSE_MS = 20 * 60 * 60 * 1000;

/**
 * Extracts effective PhotoBooth / PhotoWall entitlement flags requested by a
 * Personal standalone or combined checkout.
 */
export function extractPhotoAddonFlags(
  packageCode: string,
  addonPackageCodes: readonly string[] = []
): { photoBooth: boolean; photoWall: boolean } {
  const codes = new Set([packageCode.trim(), ...addonPackageCodes.map((c) => c.trim())]);
  const hasBundle = codes.has("addon-photobooth-bundle");
  return {
    photoBooth: hasBundle || codes.has("addon-photobooth"),
    photoWall: hasBundle || codes.has("addon-photowall"),
  };
}

/**
 * Finds a different fresh pending order whose photo add-on coverage overlaps the
 * requested flags (e.g. pending `addon-photobooth` vs requested `addon-photobooth-bundle`).
 */
export function findOverlappingFreshPendingPhotoOrder(
  orders: readonly CustomerStatusOrderInput[],
  requested: { photoBooth: boolean; photoWall: boolean },
  nowMs: number,
  reuseWindowMs = FRESH_PENDING_REUSE_MS
): CustomerStatusOrderInput | null {
  if (!requested.photoBooth && !requested.photoWall) return null;
  for (const order of orders) {
    if (order.status !== "pending") continue;
    const createdMs = Date.parse(order.createdAt);
    if (!Number.isNaN(createdMs) && nowMs - createdMs >= reuseWindowMs) continue;
    const orderFlags = extractPhotoAddonFlags(order.packageCode, order.bundledAddonCodes ?? []);
    if ((requested.photoBooth && orderFlags.photoBooth) || (requested.photoWall && orderFlags.photoWall)) {
      return order;
    }
  }
  return null;
}

function normalizeAddonSignature(codes?: readonly string[]): string {
  if (!codes || codes.length === 0) return "";
  return [...new Set(codes.map((c) => c.trim()).filter(Boolean))].sort().join(",");
}

export function validateCustomerOrderEligibility(input: {
  packageCode: string;
  packageKind: "plan" | "addon";
  addonPackageCodes?: readonly string[];
  invitationId: string;
  invitationStatus: "draft" | "published" | "archived" | "suspended";
  isLegacyRoot?: boolean;
  entitlements?: EntitlementsMap | null;
  orders?: readonly CustomerStatusOrderInput[];
  nowMs?: number;
}): OrderEligibilityResult {
  const {
    packageCode,
    packageKind,
    addonPackageCodes = [],
    invitationId,
    invitationStatus,
    isLegacyRoot,
    entitlements,
    orders = [],
    nowMs = Date.now(),
  } = input;

  if (packageCode in RETIRED_CUSTOMER_PACKAGES) {
    return {
      allowed: false,
      status: 400,
      error: RETIRED_CUSTOMER_PACKAGES[packageCode]!,
    };
  }

  if (invitationStatus === "archived") {
    return {
      allowed: false,
      status: 400,
      error:
        "Undangan yang diarsipkan tidak dapat dibuatkan pesanan baru. Buka kembali undangan dari arsip terlebih dahulu.",
    };
  }

  if (invitationStatus === "suspended") {
    return {
      allowed: false,
      status: 400,
      error: "Undangan ini sedang ditangguhkan sehingga tidak dapat dibuatkan pesanan baru.",
    };
  }

  const normalizedAddons = [...new Set(addonPackageCodes.map((c) => c.trim()).filter(Boolean))];
  if (
    normalizedAddons.includes("addon-photobooth-bundle") &&
    (normalizedAddons.includes("addon-photobooth") || normalizedAddons.includes("addon-photowall"))
  ) {
    return {
      allowed: false,
      status: 400,
      error:
        "Bundel PhotoBooth & PhotoWall tidak perlu digabung dengan add-on PhotoBooth atau PhotoWall satuan.",
    };
  }

  const invOrders = orders
    .filter((o) => o.invitationId === invitationId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const requestedAddonSig = normalizeAddonSignature(normalizedAddons);
  const reusablePending = invOrders.find((o) => {
    if (o.status !== "pending" || o.packageCode !== packageCode) return false;
    if (normalizeAddonSignature(o.bundledAddonCodes) !== requestedAddonSig) return false;
    const createdMs = Date.parse(o.createdAt);
    return Number.isNaN(createdMs) || nowMs - createdMs < FRESH_PENDING_REUSE_MS;
  });
  if (reusablePending) {
    return { allowed: true, reusePendingOrder: reusablePending };
  }

  const hasPaidPremium =
    Boolean(entitlements?.removeBranding) ||
    invOrders.some((o) => o.status === "paid" && o.packageCode === "premium");

  const hasPaidBasic = Boolean(
    entitlements?.canPublish ||
      isLegacyRoot ||
      invOrders.some(
        (o) =>
          o.status === "paid" &&
          (o.packageCode === "basic" || o.packageCode === "standard")
      )
  );

  if (packageKind === "plan") {
    if (hasPaidPremium) {
      return {
        allowed: false,
        status: 409,
        error: "Undangan ini sudah menggunakan paket Premium aktif.",
      };
    }

    if (hasPaidBasic && packageCode === "basic") {
      return {
        allowed: false,
        status: 409,
        error: "Undangan ini sudah memiliki Paket Personal aktif.",
      };
    }

    if (normalizedAddons.length > 0 && isLegacyRoot) {
      return {
        allowed: false,
        status: 409,
        error: "Fitur PhotoBooth dan PhotoWall sudah aktif untuk undangan ini.",
      };
    }
    if (normalizedAddons.includes("addon-photobooth") && entitlements?.photoBooth) {
      return {
        allowed: false,
        status: 409,
        error: "Fitur PhotoBooth sudah aktif untuk undangan ini.",
      };
    }
    if (normalizedAddons.includes("addon-photowall") && entitlements?.photoWall) {
      return {
        allowed: false,
        status: 409,
        error: "Fitur PhotoWall sudah aktif untuk undangan ini.",
      };
    }
    if (normalizedAddons.includes("addon-photobooth-bundle")) {
      if (entitlements?.photoBooth && entitlements?.photoWall) {
        return {
          allowed: false,
          status: 409,
          error: "Fitur PhotoBooth dan PhotoWall sudah aktif untuk undangan ini.",
        };
      }
      if (entitlements?.photoBooth) {
        return {
          allowed: false,
          status: 409,
          error:
            "Fitur PhotoBooth sudah aktif pada undangan ini. Pilih add-on PhotoWall satuan agar tidak membayar ganda.",
        };
      }
      if (entitlements?.photoWall) {
        return {
          allowed: false,
          status: 409,
          error:
            "Fitur PhotoWall sudah aktif pada undangan ini. Pilih add-on PhotoBooth satuan agar tidak membayar ganda.",
        };
      }
    }

    const requestedCombinedPhoto = extractPhotoAddonFlags(packageCode, normalizedAddons);
    if (requestedCombinedPhoto.photoBooth || requestedCombinedPhoto.photoWall) {
      const overlap = findOverlappingFreshPendingPhotoOrder(invOrders, requestedCombinedPhoto, nowMs);
      if (overlap) {
        return {
          allowed: false,
          status: 409,
          error: `Masih ada pesanan add-on foto yang menunggu pembayaran (${overlap.orderCode}). Selesaikan atau tunggu kedaluwarsa sebelum membuat pesanan baru.`,
        };
      }
    }

    return { allowed: true };
  }

  if (packageCode === "renewal-12m") {
    if (invitationStatus !== "published" && !hasPaidBasic && !hasPaidPremium) {
      return {
        allowed: false,
        status: 400,
        error:
          "Perpanjangan masa aktif hanya tersedia untuk undangan yang sudah diterbitkan atau memiliki paket aktif.",
      };
    }
    return { allowed: true };
  }

  if (packageCode === "addon-custom-domain") {
    const hasCustomDomain = Boolean(
      entitlements?.customDomain ||
        invOrders.some((o) => {
          if (o.status !== "paid" || o.packageCode !== "addon-custom-domain") return false;
          const paidMs = Date.parse(o.paidAt ?? o.createdAt);
          return !Number.isNaN(paidMs) && nowMs - paidMs < 365 * 24 * 60 * 60 * 1000;
        })
    );
    if (hasCustomDomain) {
      return {
        allowed: false,
        status: 409,
        error: "Add-on Custom Domain sudah aktif untuk undangan ini.",
      };
    }
    return { allowed: true };
  }

  if (packageCode === "addon-photobooth") {
    if (Boolean(entitlements?.photoBooth || isLegacyRoot)) {
      return {
        allowed: false,
        status: 409,
        error: "Fitur PhotoBooth sudah aktif untuk undangan ini.",
      };
    }
    const overlap = findOverlappingFreshPendingPhotoOrder(
      invOrders,
      { photoBooth: true, photoWall: false },
      nowMs
    );
    if (overlap) {
      return {
        allowed: false,
        status: 409,
        error: `Masih ada pesanan add-on foto yang menunggu pembayaran (${overlap.orderCode}). Selesaikan atau tunggu kedaluwarsa sebelum membuat pesanan baru.`,
      };
    }
    return { allowed: true };
  }

  if (packageCode === "addon-photowall") {
    if (Boolean(entitlements?.photoWall || isLegacyRoot)) {
      return {
        allowed: false,
        status: 409,
        error: "Fitur PhotoWall sudah aktif untuk undangan ini.",
      };
    }
    const overlap = findOverlappingFreshPendingPhotoOrder(
      invOrders,
      { photoBooth: false, photoWall: true },
      nowMs
    );
    if (overlap) {
      return {
        allowed: false,
        status: 409,
        error: `Masih ada pesanan add-on foto yang menunggu pembayaran (${overlap.orderCode}). Selesaikan atau tunggu kedaluwarsa sebelum membuat pesanan baru.`,
      };
    }
    return { allowed: true };
  }

  if (packageCode === "addon-photobooth-bundle") {
    const hasBoth = Boolean(
      isLegacyRoot || (entitlements?.photoBooth && entitlements?.photoWall)
    );
    if (hasBoth) {
      return {
        allowed: false,
        status: 409,
        error: "Fitur PhotoBooth dan PhotoWall sudah aktif untuk undangan ini.",
      };
    }
    if (entitlements?.photoBooth) {
      return {
        allowed: false,
        status: 409,
        error:
          "Fitur PhotoBooth sudah aktif pada undangan ini. Pilih add-on PhotoWall satuan agar tidak membayar ganda.",
      };
    }
    if (entitlements?.photoWall) {
      return {
        allowed: false,
        status: 409,
        error:
          "Fitur PhotoWall sudah aktif pada undangan ini. Pilih add-on PhotoBooth satuan agar tidak membayar ganda.",
      };
    }
    const overlap = findOverlappingFreshPendingPhotoOrder(
      invOrders,
      { photoBooth: true, photoWall: true },
      nowMs
    );
    if (overlap) {
      return {
        allowed: false,
        status: 409,
        error: `Masih ada pesanan add-on foto yang menunggu pembayaran (${overlap.orderCode}). Selesaikan atau tunggu kedaluwarsa sebelum membuat pesanan baru.`,
      };
    }
    return { allowed: true };
  }

  const requestedPhotoFlags = extractPhotoAddonFlags(packageCode, normalizedAddons);
  if (requestedPhotoFlags.photoBooth || requestedPhotoFlags.photoWall) {
    const overlap = findOverlappingFreshPendingPhotoOrder(invOrders, requestedPhotoFlags, nowMs);
    if (overlap) {
      return {
        allowed: false,
        status: 409,
        error: `Masih ada pesanan add-on foto yang menunggu pembayaran (${overlap.orderCode}). Selesaikan atau tunggu kedaluwarsa sebelum membuat pesanan baru.`,
      };
    }
  }

  return { allowed: true };
}

