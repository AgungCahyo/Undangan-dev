import { normalizeGuestNameKey } from "@/src/lib/guest-management";

export function buildBaseGuestSlug(name: string): string {
  const clean = name.replace(/\s+/g, " ").trim();
  return encodeURIComponent(clean || "tamu");
}

export function allocateUniqueGuestSlug(
  name: string,
  existingSlugs: Set<string>,
  preferredSlug?: string
): string {
  const rawBase = (preferredSlug?.trim() || buildBaseGuestSlug(name)).slice(0, 180);
  if (!existingSlugs.has(rawBase)) {
    existingSlugs.add(rawBase);
    return rawBase;
  }

  for (let suffix = 2; suffix < 1000; suffix++) {
    const candidate = `${rawBase}-${suffix}`.slice(0, 200);
    if (!existingSlugs.has(candidate)) {
      existingSlugs.add(candidate);
      return candidate;
    }
  }

  const fallback = `${rawBase}-${Date.now()}`.slice(0, 200);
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
