import {
  PUBLICATION_DURATION_MONTHS,
  PUBLICATION_GRACE_DAYS,
} from "./packages-catalog";

export type PublicationLifecycleState =
  | "draft"
  | "unbounded"
  | "active"
  | "grace_period"
  | "archive_eligible"
  | "archived"
  | "suspended";

export interface PublicationLifecycleInput {
  status: string;
  isLegacyRoot?: boolean;
  expiresAt?: string | null;
  graceEndsAt?: string | null;
  nowMs?: number;
}

export interface PublicationLifecycleEvaluation {
  state: PublicationLifecycleState;
  isPubliclyAccessible: boolean;
  shouldArchive: boolean;
  daysUntilExpiry: number | null;
  daysRemainingInGrace: number | null;
  graceEndsAtIso: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Safety gate for OD-04 automatic expiration/archival.
 * Defaults to `false` so live invitations are NEVER auto-archived until
 * staging dry-run verification completes.
 */
export function isPublicationExpiryEnforced(): boolean {
  const mode = (process.env.PUBLICATION_EXPIRY_ENFORCED ?? "").trim().toLowerCase();
  return mode === "strict" || mode === "true" || mode === "1";
}

export function addUtcMonths(baseIsoOrDate: string | Date, months: number): Date {
  const date = typeof baseIsoOrDate === "string" ? new Date(baseIsoOrDate) : new Date(baseIsoOrDate.getTime());
  date.setUTCMonth(date.getUTCMonth() + months);
  return date;
}

/**
 * Computes the next 12-month publication window + 30-day grace period for renewals (`OD-04`).
 * If the invitation is still active, extends from `currentExpiresAt`; if already expired
 * or archived, starts from `now`.
 */
export function computeRenewalWindow(
  currentExpiresAt: string | null | undefined,
  nowDate: Date = new Date()
): { startsAt: string; endsAt: string; graceEndsAt: string } {
  const currentMs = currentExpiresAt ? Date.parse(currentExpiresAt) : NaN;
  const startDate =
    !Number.isNaN(currentMs) && currentMs > nowDate.getTime()
      ? new Date(currentMs)
      : new Date(nowDate.getTime());
  const endDate = addUtcMonths(startDate, PUBLICATION_DURATION_MONTHS);
  const graceDate = new Date(endDate.getTime() + PUBLICATION_GRACE_DAYS * DAY_MS);

  return {
    startsAt: startDate.toISOString(),
    endsAt: endDate.toISOString(),
    graceEndsAt: graceDate.toISOString(),
  };
}

/**
 * Determines whether `invitations` still needs to be updated to match a recorded
 * `invitation_publication_periods` renewal row (e.g. when a prior webhook attempt
 * inserted the period row but failed before updating the invitation).
 * Never regresses an invitation that has already moved past this period's expiry.
 */
export function needsRenewalInvitationSync(input: {
  currentStatus: string;
  currentExpiresAt?: string | null;
  currentGraceEndsAt?: string | null;
  periodEndsAt: string;
  periodGraceEndsAt?: string | null;
}): boolean {
  const periodEndsMs = Date.parse(input.periodEndsAt);
  if (Number.isNaN(periodEndsMs)) return false;

  if (input.currentStatus.trim().toLowerCase() === "archived") {
    return true;
  }

  const currentExpiresMs = input.currentExpiresAt ? Date.parse(input.currentExpiresAt) : NaN;
  if (Number.isNaN(currentExpiresMs) || currentExpiresMs < periodEndsMs) {
    return true;
  }

  // Only check grace_ends_at when the invitation is still at this exact renewal boundary
  // (a newer renewal with a later expires_at already superseded this grace window).
  if (input.periodGraceEndsAt && currentExpiresMs === periodEndsMs) {
    const periodGraceMs = Date.parse(input.periodGraceEndsAt);
    const currentGraceMs = input.currentGraceEndsAt ? Date.parse(input.currentGraceEndsAt) : NaN;
    if (!Number.isNaN(periodGraceMs) && (Number.isNaN(currentGraceMs) || currentGraceMs < periodGraceMs)) {
      return true;
    }
  }

  return false;
}

/**
 * Evaluates an invitation's publication lifecycle strictly from timestamps without
 * mutating database state. Safe for dry-run scans, dashboard badges, and tests.
 */
export function evaluatePublicationLifecycle(
  input: PublicationLifecycleInput
): PublicationLifecycleEvaluation {
  const nowMs = input.nowMs ?? Date.now();
  const status = input.status.trim().toLowerCase();

  if (status === "suspended") {
    return {
      state: "suspended",
      isPubliclyAccessible: false,
      shouldArchive: false,
      daysUntilExpiry: null,
      daysRemainingInGrace: null,
      graceEndsAtIso: null,
    };
  }

  if (status === "archived") {
    return {
      state: "archived",
      isPubliclyAccessible: false,
      shouldArchive: false,
      daysUntilExpiry: null,
      daysRemainingInGrace: null,
      graceEndsAtIso: null,
    };
  }

  if (status !== "published") {
    return {
      state: "draft",
      isPubliclyAccessible: false,
      shouldArchive: false,
      daysUntilExpiry: null,
      daysRemainingInGrace: null,
      graceEndsAtIso: null,
    };
  }

  if (input.isLegacyRoot || !input.expiresAt) {
    return {
      state: "unbounded",
      isPubliclyAccessible: true,
      shouldArchive: false,
      daysUntilExpiry: null,
      daysRemainingInGrace: null,
      graceEndsAtIso: null,
    };
  }

  const expiresMs = Date.parse(input.expiresAt);
  if (Number.isNaN(expiresMs)) {
    return {
      state: "unbounded",
      isPubliclyAccessible: true,
      shouldArchive: false,
      daysUntilExpiry: null,
      daysRemainingInGrace: null,
      graceEndsAtIso: null,
    };
  }

  const parsedGraceMs = input.graceEndsAt ? Date.parse(input.graceEndsAt) : NaN;
  const graceMs = Number.isNaN(parsedGraceMs)
    ? expiresMs + PUBLICATION_GRACE_DAYS * DAY_MS
    : parsedGraceMs;
  const graceEndsAtIso = new Date(graceMs).toISOString();

  if (nowMs < expiresMs) {
    return {
      state: "active",
      isPubliclyAccessible: true,
      shouldArchive: false,
      daysUntilExpiry: Math.ceil((expiresMs - nowMs) / DAY_MS),
      daysRemainingInGrace: PUBLICATION_GRACE_DAYS,
      graceEndsAtIso,
    };
  }

  if (nowMs < graceMs) {
    return {
      state: "grace_period",
      isPubliclyAccessible: true,
      shouldArchive: false,
      daysUntilExpiry: 0,
      daysRemainingInGrace: Math.ceil((graceMs - nowMs) / DAY_MS),
      graceEndsAtIso,
    };
  }

  return {
    state: "archive_eligible",
    isPubliclyAccessible: false,
    shouldArchive: true,
    daysUntilExpiry: 0,
    daysRemainingInGrace: 0,
    graceEndsAtIso,
  };
}
