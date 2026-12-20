import {
  isRundownSide,
  RUNDOWN_LIMITS,
  type RundownItemInput,
  type RundownSide,
} from "@/src/types/rundown";

type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const text = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const TIME_PATTERN = /^([01]?\d|2[0-3])[.:]([0-5]\d)$/;

const normalizedTime = (value: string, separator: ":" | "."): string => {
  const match = value.trim().match(TIME_PATTERN);
  return match ? `${match[1].padStart(2, "0")}${separator}${match[2]}` : "";
};

/** Split a stored label like "08.00 - 09.00" into native time-input values. */
export function parseRundownTime(value: string): { start: string; end: string } {
  const parts = value.split(/\s*(?:-|–|—)\s*/).map((part) => part.trim()).filter(Boolean);
  return {
    start: normalizedTime(parts[0] ?? "", ":"),
    end: normalizedTime(parts[1] ?? "", ":"),
  };
}

/** Build the stored label "08.00 - 09.00" from two native time-input values. */
export function formatRundownTime(start: string, end: string): string {
  const from = normalizedTime(start, ".");
  const to = normalizedTime(end, ".");
  return from ? (to ? `${from} - ${to}` : from) : "";
}

export function isRundownTimeRange(value: string): boolean {
  const { start, end } = parseRundownTime(value);
  return Boolean(start && end);
}

function readFields(
  raw: unknown,
  partial: boolean
): ValidationResult<Partial<RundownItemInput>> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Data rundown tidak valid." };
  }
  const input = raw as Record<string, unknown>;
  const fields: Partial<RundownItemInput> = {};

  if (!partial || "side" in input) {
    if (!isRundownSide(input.side)) {
      return { ok: false, error: "Pilih sesi rundown (pria / wanita)." };
    }
    fields.side = input.side;
  }

  for (const key of ["time_label", "title", "note"] as const) {
    if (!(key in input) && partial) continue;
    fields[key] = text(
      input[key],
      key === "time_label"
        ? RUNDOWN_LIMITS.timeLabel
        : key === "title"
          ? RUNDOWN_LIMITS.title
          : RUNDOWN_LIMITS.note
    );
  }

  if (!partial || "time_label" in fields) {
    if (!fields.time_label) return { ok: false, error: "Jam wajib diisi." };
    if (!isRundownTimeRange(fields.time_label)) {
      return { ok: false, error: "Jam harus berupa rentang, mis. 08.00 - 09.00." };
    }
  }
  if (!partial || "title" in fields) {
    if (!fields.title) return { ok: false, error: "Kegiatan wajib diisi." };
  }
  if (Object.keys(fields).length === 0) {
    return { ok: false, error: "Tidak ada perubahan yang disimpan." };
  }
  return { ok: true, value: fields };
}

/** Validate a new agenda item. Shared by the admin form and the API route. */
export function normalizeRundownInput(raw: unknown): ValidationResult<RundownItemInput> {
  const result = readFields(raw, false);
  if (!result.ok) return result;
  const value = result.value;
  return {
    ok: true,
    value: {
      side: value.side as RundownSide,
      time_label: value.time_label ?? "",
      title: value.title ?? "",
      note: value.note ?? "",
    },
  };
}

/** Validate an edit: only the fields that are present get updated. */
export function normalizeRundownPatch(raw: unknown): ValidationResult<Partial<RundownItemInput>> {
  return readFields(raw, true);
}

export function parseRundownId(raw: unknown): number | null {
  return typeof raw === "number" && Number.isSafeInteger(raw) && raw > 0 ? raw : null;
}

/** Validate the complete ordered id list used by the reorder endpoint (one session). */
export function parseRundownOrder(raw: unknown): ValidationResult<number[]> {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 200) {
    return { ok: false, error: "Urutan rundown tidak valid." };
  }
  const ids: number[] = [];
  for (const value of raw) {
    const id = parseRundownId(value);
    if (id === null || ids.includes(id)) {
      return { ok: false, error: "Urutan rundown tidak valid." };
    }
    ids.push(id);
  }
  return { ok: true, value: ids };
}
