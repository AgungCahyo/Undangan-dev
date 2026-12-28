const ID_LOCALE = "id-ID";

const shortDateFormatter = new Intl.DateTimeFormat(ID_LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const longDateFormatter = new Intl.DateTimeFormat(ID_LOCALE, {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDateTimeFormatter = new Intl.DateTimeFormat(ID_LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function parseValidDate(input?: string | number | Date | null): Date | null {
  if (input === null || input === undefined || input === "") return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatIdDateShort(input?: string | number | Date | null): string {
  const d = parseValidDate(input);
  if (!d) return "—";
  return shortDateFormatter.format(d);
}

export function formatIdDateLong(input?: string | number | Date | null): string {
  const d = parseValidDate(input);
  if (!d) return "—";
  return longDateFormatter.format(d);
}

export function formatIdDateTimeShort(input?: string | number | Date | null): string {
  const d = parseValidDate(input);
  if (!d) return "—";
  return shortDateTimeFormatter.format(d).replace(/\./g, ":");
}

export function formatRelativeId(
  input?: string | number | Date | null,
  referenceNowMs?: number
): string {
  const d = parseValidDate(input);
  if (!d) return "—";
  const now = referenceNowMs ?? Date.now();
  const diffSec = Math.round((now - d.getTime()) / 1000);
  if (diffSec < 0) return formatIdDateShort(d);
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return "Kemarin";
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return formatIdDateShort(d);
}

export function getCurrentEpochMs(): number {
  return Date.now();
}
