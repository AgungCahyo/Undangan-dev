import { normalizeGuestNameKey } from "@/src/lib/guest-management";

export function buildBaseGuestSlug(name: string): string {
  const clean = name.replace(/\s+/g, " ").trim();
  return encodeURIComponent(clean || "tamu");
}

function truncateSafePercentEncoded(value: string, maxLen: number): string {
  if (value.length <= maxLen) return value;
  return value.slice(0, maxLen).replace(/%[0-9a-fA-F]?$/, "");
}

export function allocateUniqueGuestSlug(
  name: string,
  existingSlugs: Set<string>,
  preferredSlug?: string
): string {
  const rawBase = truncateSafePercentEncoded(
    preferredSlug?.trim() || buildBaseGuestSlug(name),
    180
  ) || "tamu";
  if (!existingSlugs.has(rawBase)) {
    existingSlugs.add(rawBase);
    return rawBase;
  }

  for (let suffix = 2; suffix < 1000; suffix++) {
    const tail = `-${suffix}`;
    const candidate = `${truncateSafePercentEncoded(rawBase, 200 - tail.length)}${tail}`;
    if (!existingSlugs.has(candidate)) {
      existingSlugs.add(candidate);
      return candidate;
    }
  }

  const tail = `-${Date.now()}`;
  const fallback = `${truncateSafePercentEncoded(rawBase, 200 - tail.length)}${tail}`;
  existingSlugs.add(fallback);
  return fallback;
}

export function classifyGuestBatchDuplicates(
  incomingNames: readonly string[],
  existingNames: readonly string[]
): {
  existingMatches: string[];
  batchDuplicates: string[];
} {
  const existingKeys = new Set(existingNames.map(normalizeGuestNameKey).filter(Boolean));
  const seenKeys = new Set<string>();
  const existingMatches: string[] = [];
  const batchDuplicates: string[] = [];

  for (const raw of incomingNames) {
    const key = normalizeGuestNameKey(raw);
    if (!key) continue;
    if (existingKeys.has(key)) {
      existingMatches.push(raw.trim());
    }
    if (seenKeys.has(key)) {
      batchDuplicates.push(raw.trim());
    } else {
      seenKeys.add(key);
    }
  }

  return { existingMatches, batchDuplicates };
}
