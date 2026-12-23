import { invitation } from "@/src/data/invitation";

export interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  isUnset?: boolean;
}

function getZonedTimestamp(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  return Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  );
}

export function isValidIsoDate(dateISO?: string | null): dateISO is string {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO.trim())) return false;
  const [year, month, day] = dateISO.trim().split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  return (
    !Number.isNaN(target.getTime()) &&
    target.getUTCFullYear() === year &&
    target.getUTCMonth() === month - 1 &&
    target.getUTCDate() === day
  );
}

export function getWeddingTargetTimestamp(
  dateISO = invitation.wedding.date,
  timeZone = invitation.wedding.timezone
): number {
  if (!isValidIsoDate(dateISO)) return Number.NaN;
  const [year, month, day] = dateISO.trim().split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  const tzOffset = getZonedTimestamp(target, timeZone) - target.getTime();
  return target.getTime() + tzOffset;
}

export function calculateTimeRemaining(
  dateISO = invitation.wedding.date,
  timeZone = invitation.wedding.timezone
): TimeRemaining {
  if (!isValidIsoDate(dateISO)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false, isUnset: true };
  }

  try {
    const now = getZonedTimestamp(new Date(), timeZone);
    const target = getWeddingTargetTimestamp(dateISO, timeZone);
    if (!Number.isFinite(target)) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false, isUnset: true };
    }
    const difference = target - now;

    if (difference <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true, isUnset: false };
    }

    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((difference / (1000 * 60)) % 60),
      seconds: Math.floor((difference / 1000) % 60),
      isPast: false,
      isUnset: false,
    };
  } catch {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false, isUnset: true };
  }
}
