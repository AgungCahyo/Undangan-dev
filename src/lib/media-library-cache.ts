import type { CuratedMusicTrack } from "@/src/modules/invitations/music-library";

export interface CachedMediaAsset {
  id: string;
  storagePath: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  createdAt: string;
  publicUrl: string;
}

export interface CachedMediaPayload {
  assets: CachedMediaAsset[];
  audioAssets: CachedMediaAsset[];
  musicPresets?: CuratedMusicTrack[];
}

interface CacheEntry {
  data: CachedMediaPayload;
  fetchedAt: number;
}

const CACHE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 20;

const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<CachedMediaPayload>>();

function touchLru(key: string, entry: CacheEntry) {
  if (responseCache.has(key)) {
    responseCache.delete(key);
  }
  responseCache.set(key, entry);
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey === undefined) break;
    responseCache.delete(oldestKey);
  }
}

export function getCachedMediaLibrary(invitationId: string): CachedMediaPayload | null {
  const entry = responseCache.get(invitationId);
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > CACHE_TTL_MS) {
    responseCache.delete(invitationId);
    return null;
  }
  touchLru(invitationId, entry);
  return entry.data;
}

/**
 * Fetches an invitation's media library with bounded LRU caching and in-flight
 * deduplication so switching between Foto, Personalisasi, and Media Picker
 * never fires redundant requests.
 */
export async function fetchMediaLibraryCached(
  invitationId: string,
  options?: { force?: boolean }
): Promise<CachedMediaPayload> {
  if (!options?.force) {
    const cached = getCachedMediaLibrary(invitationId);
    if (cached) return cached;
  }

  const existing = inFlightRequests.get(invitationId);
  if (existing && !options?.force) {
    return existing;
  }

  const promise = (async (): Promise<CachedMediaPayload> => {
    const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as {
      assets?: CachedMediaAsset[];
      audioAssets?: CachedMediaAsset[];
      musicPresets?: CuratedMusicTrack[];
      error?: string;
    };
    if (!res.ok) {
      throw new Error(json.error || "Gagal memuat perpustakaan media.");
    }
    const payload: CachedMediaPayload = {
      assets: Array.isArray(json.assets) ? json.assets : [],
      audioAssets: Array.isArray(json.audioAssets) ? json.audioAssets : [],
      musicPresets: Array.isArray(json.musicPresets) ? json.musicPresets : undefined,
    };
    touchLru(invitationId, { data: payload, fetchedAt: Date.now() });
    return payload;
  })();

  inFlightRequests.set(invitationId, promise);
  try {
    return await promise;
  } finally {
    if (inFlightRequests.get(invitationId) === promise) {
      inFlightRequests.delete(invitationId);
    }
  }
}

export function prependCachedImageAsset(invitationId: string, asset: CachedMediaAsset) {
  const entry = responseCache.get(invitationId);
  if (!entry) return;
  touchLru(invitationId, {
    data: {
      ...entry.data,
      assets: [asset, ...entry.data.assets.filter((a) => a.id !== asset.id)],
    },
    fetchedAt: Date.now(),
  });
}

export function prependCachedAudioAsset(invitationId: string, asset: CachedMediaAsset) {
  const entry = responseCache.get(invitationId);
  if (!entry) return;
  touchLru(invitationId, {
    data: {
      ...entry.data,
      audioAssets: [asset, ...entry.data.audioAssets.filter((a) => a.id !== asset.id)],
    },
    fetchedAt: Date.now(),
  });
}

export function removeCachedMediaAsset(invitationId: string, assetId: string) {
  const entry = responseCache.get(invitationId);
  if (!entry) return;
  touchLru(invitationId, {
    data: {
      assets: entry.data.assets.filter((a) => a.id !== assetId),
      audioAssets: entry.data.audioAssets.filter((a) => a.id !== assetId),
    },
    fetchedAt: Date.now(),
  });
}

export function clearMediaLibraryCache() {
  responseCache.clear();
  inFlightRequests.clear();
}
