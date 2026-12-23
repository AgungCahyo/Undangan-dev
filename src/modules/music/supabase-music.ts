import "server-only";

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "@/src/server/db";
import { isMissingRelationError } from "@/src/server/invitation-scope";
import {
  CURATED_MUSIC_LIBRARY,
  formatSecondsMmSs,
  MUSIC_CATEGORY_FILTERS,
  type CuratedMusicTrack,
  type MusicCategoryKey,
} from "@/src/modules/invitations/music-library";
import {
  parsePlainOrLrcToStructuredLines,
  serializeStructuredLyricsToLrc,
  validateSyncedLyrics,
  type StructuredLyricLine,
} from "@/src/lib/lrc-parser";
import {
  detectAudioMimeFromBytes,
  detectImageMimeFromBytes,
  extensionForAudioMime,
  extensionForImageMime,
  MAX_ADMIN_AUDIO_BYTES,
  MAX_COVER_BYTES,
} from "@/src/lib/validation/media";
import type {
  AdminMusicTrackRecord,
  MusicLyricsStatus,
  MusicTrackStatus,
} from "./music-types";

const BUCKET = "invitation-media";

const ALLOWED_CATEGORY_KEYS = new Set<MusicCategoryKey>(
  MUSIC_CATEGORY_FILTERS.filter((c) => c.id !== "all").map((c) => c.id)
);

const CATEGORY_LABEL_MAP = new Map<MusicCategoryKey, string>(
  MUSIC_CATEGORY_FILTERS.map((c) => [c.id, c.label])
);

export type MusicRepoResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; usageCount?: number };

interface MusicTrackRow {
  id: string;
  slug: string;
  title: string;
  artist: string;
  description: string | null;
  categories: string[] | null;
  category_label: string | null;
  mood: string | null;
  language: string | null;
  duration_seconds: number | string | null;
  audio_storage_path: string | null;
  audio_url: string;
  audio_mime_type: string | null;
  audio_byte_size: number | string | null;
  cover_storage_path: string | null;
  cover_url: string | null;
  lyrics_lrc: string | null;
  lyrics_lines: unknown;
  lyrics_status: string | null;
  lyrics_source_url: string | null;
  status: string | null;
  license_name: string | null;
  license_code: string | null;
  license_summary: string | null;
  usage_scope: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
}

function publicStorageUrl(storagePath: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return "";
  return `${base}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

export function sanitizeCategories(
  raw: readonly string[] | undefined,
  hasPublishedLyrics: boolean
): MusicCategoryKey[] {
  const next: MusicCategoryKey[] = [];
  for (const item of raw ?? []) {
    const key = item.trim().toLowerCase() as MusicCategoryKey;
    if (key === "all" || key === "with-lyrics") continue;
    if (ALLOWED_CATEGORY_KEYS.has(key) && !next.includes(key)) {
      next.push(key);
    }
  }
  if (next.length === 0) {
    next.push("romantic");
  }
  if (hasPublishedLyrics && !next.includes("with-lyrics")) {
    next.push("with-lyrics");
  }
  return next;
}

export function buildCategoryLabel(categories: readonly MusicCategoryKey[]): string {
  const visible = categories.filter((c) => c !== "all" && c !== "with-lyrics");
  if (visible.length === 0) return "Musik Undangan";
  return visible
    .slice(0, 2)
    .map((c) => CATEGORY_LABEL_MAP.get(c) ?? c)
    .join(" · ");
}

function slugifyTrackTitle(title: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56);
  const suffix = randomUUID().slice(0, 6);
  return `${clean || "musik"}-${suffix}`;
}

function parseLyricsLinesColumn(raw: unknown, fallbackLrc: string): StructuredLyricLine[] {
  if (Array.isArray(raw) && raw.length > 0) {
    const normalized: StructuredLyricLine[] = [];
    for (let i = 0; i < raw.length; i++) {
      const entry = raw[i] as Record<string, unknown> | null;
      if (!entry || typeof entry !== "object") continue;
      const text = typeof entry.text === "string" ? entry.text.trim() : "";
      if (!text) continue;
      const timeRaw = entry.timeSec;
      const timeSec =
        typeof timeRaw === "number" && Number.isFinite(timeRaw) && timeRaw >= 0
          ? Number(timeRaw.toFixed(2))
          : null;
      normalized.push({
        id:
          typeof entry.id === "string" && entry.id.trim()
            ? entry.id.trim()
            : `line-${i + 1}`,
        text,
        timeSec,
      });
    }
    if (normalized.length > 0) return normalized;
  }
  if (fallbackLrc.trim()) {
    return parsePlainOrLrcToStructuredLines(fallbackLrc);
  }
  return [];
}

function mapRowToAdminRecord(
  row: MusicTrackRow,
  usageCount: number
): AdminMusicTrackRecord {
  const lyricsStatus = (
    row.lyrics_status === "draft" || row.lyrics_status === "published"
      ? row.lyrics_status
      : "none"
  ) as MusicLyricsStatus;
  const status = (
    row.status === "published" || row.status === "inactive" ? row.status : "draft"
  ) as MusicTrackStatus;
  const durationSeconds = Math.max(0, Number(row.duration_seconds ?? 0));
  const lyricsLrc = row.lyrics_lrc ?? "";
  const categories = sanitizeCategories(row.categories ?? [], lyricsStatus === "published");
  const categoryLabel =
    row.category_label?.trim() || buildCategoryLabel(categories);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    artist: row.artist,
    description: row.description ?? "",
    categories,
    categoryLabel,
    mood: row.mood?.trim() || categoryLabel,
    language: row.language?.trim() || "Indonesia",
    durationSeconds,
    durationLabel: formatSecondsMmSs(durationSeconds),
    audioStoragePath: row.audio_storage_path,
    audioUrl: row.audio_url,
    audioMimeType: row.audio_mime_type ?? "audio/mpeg",
    audioByteSize: Math.max(0, Number(row.audio_byte_size ?? 0)),
    coverStoragePath: row.cover_storage_path,
    coverUrl: row.cover_url,
    lyricsLrc,
    lyricsLines: parseLyricsLinesColumn(row.lyrics_lines, lyricsLrc),
    lyricsStatus,
    lyricsSourceUrl: row.lyrics_source_url,
    status,
    licenseName:
      row.license_name?.trim() ||
      (lyricsStatus === "published"
        ? "Lisensi Kurasi KalaNikah (Musik & Lirik Tersinkron)"
        : "Lisensi Kurasi KalaNikah"),
    licenseCode:
      row.license_code === "kalanikah-builtin-standard"
        ? "kalanikah-builtin-standard"
        : "kalanikah-curated-lyrics",
    licenseSummary:
      row.license_summary?.trim() ||
      "Disediakan resmi pada koleksi musik KalaNikah untuk penggunaan undangan digital.",
    usageScope:
      row.usage_scope?.trim() ||
      "Berlaku untuk pratinjau dan undangan pribadi maupun reseller di KalaNikah.",
    sortOrder: Number(row.sort_order ?? 0),
    usageCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAdminRecordToCuratedTrack(
  rec: AdminMusicTrackRecord
): CuratedMusicTrack {
  const hasSyncedLyrics =
    rec.lyricsStatus === "published" &&
    (Boolean(rec.lyricsLrc.trim()) || Boolean(rec.lyricsSourceUrl?.trim()));
  const lyricsUrl = hasSyncedLyrics
    ? rec.lyricsSourceUrl?.trim() || `/api/music-library/${rec.id}/lyrics`
    : undefined;

  return {
    id: rec.id,
    slug: rec.slug,
    title: rec.title,
    artist: rec.artist,
    description: rec.description || undefined,
    categoryLabel: rec.categoryLabel,
    categories: rec.categories,
    mood: rec.mood,
    language: rec.language,
    durationSeconds: rec.durationSeconds,
    durationLabel: rec.durationLabel,
    src: rec.audioUrl,
    coverUrl: rec.coverUrl,
    hasSyncedLyrics,
    lyricsStatus: rec.lyricsStatus,
    defaultLyricsSrc: lyricsUrl,
    lyricsNote: hasSyncedLyrics
      ? "Dilengkapi lirik tersinkron otomatis"
      : rec.description || "Musik latar koleksi KalaNikah",
    status: rec.status,
    licenseName: rec.licenseName,
    licenseCode: rec.licenseCode,
    licenseSummary: rec.licenseSummary,
    usageScope: rec.usageScope,
  };
}

function readCuratedFallbackLyrics(lyricsSrc?: string): string {
  if (lyricsSrc === "/lyrics/wedding3.lrc") {
    try {
      const filePath = path.join(process.cwd(), "public", "lyrics", "wedding3.lrc");
      return fs.readFileSync(filePath, "utf8");
    } catch {
      return "";
    }
  }
  return "";
}

function buildFallbackAdminTracks(): AdminMusicTrackRecord[] {
  const now = new Date().toISOString();
  return CURATED_MUSIC_LIBRARY.map((t, index) => {
    const durationSeconds = t.id === "kalanikah-you-and-me" ? 192 : t.id === "kalanikah-serenade-klasik" ? 212 : 208;
    const lyricsLrc = readCuratedFallbackLyrics(t.defaultLyricsSrc);
    return {
      id: t.id,
      slug: t.id,
      title: t.title,
      artist: t.artist,
      description: t.lyricsNote,
      categories: [...t.categories],
      categoryLabel: t.categoryLabel,
      mood: t.mood,
      language: t.hasSyncedLyrics ? "Inggris" : "Instrumental",
      durationSeconds,
      durationLabel: t.durationLabel,
      audioStoragePath: null,
      audioUrl: t.src,
      audioMimeType: "audio/mpeg",
      audioByteSize: 0,
      coverStoragePath: null,
      coverUrl: null,
      lyricsLrc,
      lyricsLines: lyricsLrc ? parsePlainOrLrcToStructuredLines(lyricsLrc) : [],
      lyricsStatus: t.hasSyncedLyrics ? "published" : "none",
      lyricsSourceUrl: t.defaultLyricsSrc ?? null,
      status: "published",
      licenseName: t.licenseName,
      licenseCode: t.licenseCode,
      licenseSummary: t.licenseSummary,
      usageScope: t.usageScope,
      sortOrder: (index + 1) * 10,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    };
  });
}

async function computeTrackUsageCounts(
  db: SupabaseClient
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const { data: invRows, error } = await db
    .from("invitations")
    .select("id, draft_document")
    .limit(2000);
  if (error || !invRows) return counts;

  for (const inv of invRows) {
    const doc = inv.draft_document as {
      audio?: { libraryTrackId?: string; src?: string };
    } | null;
    const trackId = doc?.audio?.libraryTrackId?.trim();
    const src = doc?.audio?.src?.trim();
    if (trackId) {
      counts.set(`id:${trackId}`, (counts.get(`id:${trackId}`) ?? 0) + 1);
    }
    if (src) {
      counts.set(`src:${src}`, (counts.get(`src:${src}`) ?? 0) + 1);
    }
  }
  return counts;
}

function resolveUsageForRow(
  row: MusicTrackRow,
  usageMap: Map<string, number>
): number {
  const byId = usageMap.get(`id:${row.id}`) ?? 0;
  const bySlug = usageMap.get(`id:${row.slug}`) ?? 0;
  const bySrc = usageMap.get(`src:${row.audio_url}`) ?? 0;
  return Math.max(byId, bySlug, bySrc);
}

/**
 * Lists published library tracks for the invitation editor & public API.
 * Falls back safely to CURATED_MUSIC_LIBRARY when DB or migration 042 is unavailable.
 */
export async function listPublishedMusicLibraryTracks(): Promise<CuratedMusicTrack[]> {
  const db = serviceClient();
  if (!db) return [...CURATED_MUSIC_LIBRARY];

  const { data, error } = await db
    .from("music_tracks")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingRelationError(error)) {
      return [...CURATED_MUSIC_LIBRARY];
    }
    return [...CURATED_MUSIC_LIBRARY];
  }

  if (!data || data.length === 0) {
    return [...CURATED_MUSIC_LIBRARY];
  }

  return (data as MusicTrackRow[]).map((row) =>
    mapAdminRecordToCuratedTrack(mapRowToAdminRecord(row, 0))
  );
}

/**
 * Serves LRC text publicly ONLY for tracks where status = 'published' and lyrics_status = 'published'.
 */
export async function getPublishedTrackLyricsLrc(
  idOrSlug: string
): Promise<{ lrc: string; title: string } | null> {
  const trimmed = idOrSlug.trim();
  if (!trimmed) return null;

  const db = serviceClient();
  if (db) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed);
    const query = db
      .from("music_tracks")
      .select("id, slug, title, lyrics_lrc, lyrics_status, lyrics_source_url, status")
      .eq(isUuid ? "id" : "slug", trimmed)
      .maybeSingle();

    const { data, error } = await query;
    if (!error && data) {
      if (data.status !== "published" || data.lyrics_status !== "published") {
        return null;
      }
      const lrc =
        (data.lyrics_lrc as string | null)?.trim() ||
        readCuratedFallbackLyrics((data.lyrics_source_url as string | null) ?? undefined);
      if (!lrc) return null;
      return { lrc, title: data.title as string };
    }

    if (error && !isMissingRelationError(error)) {
      return null;
    }
  }

  // Fallback for unmigrated/demo environments
  const fallback = CURATED_MUSIC_LIBRARY.find(
    (t) => (t.id === trimmed || t.slug === trimmed) && t.hasSyncedLyrics
  );
  if (!fallback) return null;
  const lrc = readCuratedFallbackLyrics(fallback.defaultLyricsSrc);
  return lrc ? { lrc, title: fallback.title } : null;
}

export async function listAdminMusicTracks(): Promise<{
  tracks: AdminMusicTrackRecord[];
  schemaReady: boolean;
}> {
  const db = serviceClient();
  if (!db) {
    return { tracks: buildFallbackAdminTracks(), schemaReady: false };
  }

  const [{ data, error }, usageMap] = await Promise.all([
    db
      .from("music_tracks")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    computeTrackUsageCounts(db),
  ]);

  if (error) {
    if (isMissingRelationError(error)) {
      return { tracks: buildFallbackAdminTracks(), schemaReady: false };
    }
    throw new Error("Gagal memuat perpustakaan musik admin.");
  }

  const rows = (data ?? []) as MusicTrackRow[];
  return {
    tracks: rows.map((row) =>
      mapRowToAdminRecord(row, resolveUsageForRow(row, usageMap))
    ),
    schemaReady: true,
  };
}

export async function getAdminMusicTrackById(
  id: string
): Promise<MusicRepoResult<AdminMusicTrackRecord>> {
  const db = serviceClient();
  if (!db) {
    const found = buildFallbackAdminTracks().find((t) => t.id === id || t.slug === id);
    if (!found) return { ok: false, status: 404, error: "Lagu tidak ditemukan." };
    return { ok: true, data: found };
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const [{ data, error }, usageMap] = await Promise.all([
    db
      .from("music_tracks")
      .select("*")
      .eq(isUuid ? "id" : "slug", id)
      .maybeSingle(),
    computeTrackUsageCounts(db),
  ]);

  if (error) {
    if (isMissingRelationError(error)) {
      return {
        ok: false,
        status: 503,
        error: "Skema Music Library (migrasi 042) belum dijalankan pada database.",
      };
    }
    return { ok: false, status: 500, error: "Gagal mengambil detail lagu." };
  }

  if (!data) {
    return { ok: false, status: 404, error: "Lagu tidak ditemukan." };
  }

  const row = data as MusicTrackRow;
  return {
    ok: true,
    data: mapRowToAdminRecord(row, resolveUsageForRow(row, usageMap)),
  };
}

export async function recordAdminMusicAudit(
  actorId: string,
  action: string,
  targetId: string,
  details: Record<string, unknown>
) {
  const db = serviceClient();
  if (!db) return;
  await db
    .from("audit_logs")
    .insert({
      actor_id: actorId,
      action,
      target_type: "music_track",
      target_id: targetId,
      details,
    })
    .then(
      () => undefined,
      () => undefined
    );
}

export interface CreateAdminMusicTrackInput {
  actorId: string;
  title: string;
  artist: string;
  description?: string;
  categories?: string[];
  mood?: string;
  language?: string;
  durationSeconds?: number;
  status?: MusicTrackStatus;
  audioBuffer: Buffer;
  coverBuffer?: Buffer | null;
  initialLyricsRaw?: string;
}

export async function createAdminMusicTrack(
  input: CreateAdminMusicTrackInput
): Promise<MusicRepoResult<AdminMusicTrackRecord>> {
  const db = serviceClient();
  if (!db) {
    return {
      ok: false,
      status: 503,
      error: "Database server belum terkonfigurasi.",
    };
  }

  const title = input.title.replace(/\s+/g, " ").trim();
  const artist = input.artist.replace(/\s+/g, " ").trim();
  if (!title || title.length > 120) {
    return { ok: false, status: 400, error: "Judul lagu wajib diisi (maks. 120 karakter)." };
  }
  if (!artist || artist.length > 120) {
    return { ok: false, status: 400, error: "Nama artis wajib diisi (maks. 120 karakter)." };
  }

  if (input.audioBuffer.length <= 0 || input.audioBuffer.length > MAX_ADMIN_AUDIO_BYTES) {
    return {
      ok: false,
      status: 400,
      error: "Ukuran file audio harus di antara 1 byte hingga 15 MB.",
    };
  }

  const audioMime = detectAudioMimeFromBytes(input.audioBuffer);
  if (!audioMime) {
    return {
      ok: false,
      status: 400,
      error:
        "Format berkas audio ditolak. Gunakan file asli berformat MP3, M4A, WAV, atau OGG.",
    };
  }

  let coverMime: ReturnType<typeof detectImageMimeFromBytes> = null;
  if (input.coverBuffer && input.coverBuffer.length > 0) {
    if (input.coverBuffer.length > MAX_COVER_BYTES) {
      return { ok: false, status: 400, error: "Ukuran gambar cover maksimal 2 MB." };
    }
    coverMime = detectImageMimeFromBytes(input.coverBuffer);
    if (!coverMime) {
      return {
        ok: false,
        status: 400,
        error: "Format gambar cover harus berupa JPEG, PNG, atau WEBP yang valid.",
      };
    }
  }

  const trackId = randomUUID();
  const audioExt = extensionForAudioMime(audioMime);
  const audioStoragePath = `library/tracks/${trackId}/audio-${Date.now()}.${audioExt}`;

  const { error: audioUpErr } = await db.storage
    .from(BUCKET)
    .upload(audioStoragePath, input.audioBuffer, {
      contentType: audioMime,
      upsert: false,
      cacheControl: "31536000",
    });

  if (audioUpErr) {
    const msg = audioUpErr.message?.toLowerCase() ?? "";
    if (msg.includes("bucket") && msg.includes("not found")) {
      return {
        ok: false,
        status: 503,
        error: "Bucket 'invitation-media' belum aktif. Jalankan migrasi 021, 024, dan 042.",
      };
    }
    return { ok: false, status: 500, error: "Gagal mengunggah audio ke storage." };
  }

  let coverStoragePath: string | null = null;
  let coverUrl: string | null = null;
  if (input.coverBuffer && coverMime) {
    const coverExt = extensionForImageMime(coverMime);
    const pathCandidate = `library/tracks/${trackId}/cover-${Date.now()}.${coverExt}`;
    const { error: coverUpErr } = await db.storage
      .from(BUCKET)
      .upload(pathCandidate, input.coverBuffer, {
        contentType: coverMime,
        upsert: false,
        cacheControl: "31536000",
      });
    if (coverUpErr) {
      await db.storage.from(BUCKET).remove([audioStoragePath]).catch(() => undefined);
      return { ok: false, status: 500, error: "Gagal mengunggah cover lagu ke storage." };
    }
    coverStoragePath = pathCandidate;
    coverUrl = publicStorageUrl(pathCandidate);
  }

  const parsedInitialLines = input.initialLyricsRaw?.trim()
    ? parsePlainOrLrcToStructuredLines(input.initialLyricsRaw)
    : [];
  const initialLrc = serializeStructuredLyricsToLrc(parsedInitialLines, { title, artist });
  const initialLyricsStatus: MusicLyricsStatus =
    parsedInitialLines.length > 0 ? "draft" : "none";

  const categories = sanitizeCategories(input.categories, false);
  const categoryLabel = buildCategoryLabel(categories);
  const status: MusicTrackStatus =
    input.status === "published" || input.status === "inactive" ? input.status : "draft";
  const durationSeconds =
    typeof input.durationSeconds === "number" &&
    Number.isFinite(input.durationSeconds) &&
    input.durationSeconds >= 0
      ? Number(input.durationSeconds.toFixed(2))
      : 0;

  const { data: inserted, error: insertErr } = await db
    .from("music_tracks")
    .insert({
      id: trackId,
      slug: slugifyTrackTitle(title),
      title,
      artist,
      description: (input.description ?? "").trim().slice(0, 600),
      categories,
      category_label: categoryLabel,
      mood: (input.mood ?? "").trim().slice(0, 120) || categoryLabel,
      language: (input.language ?? "").trim().slice(0, 60) || "Indonesia",
      duration_seconds: durationSeconds,
      audio_storage_path: audioStoragePath,
      audio_url: publicStorageUrl(audioStoragePath),
      audio_mime_type: audioMime,
      audio_byte_size: input.audioBuffer.length,
      cover_storage_path: coverStoragePath,
      cover_url: coverUrl,
      lyrics_lrc: initialLrc,
      lyrics_lines: parsedInitialLines,
      lyrics_status: initialLyricsStatus,
      lyrics_source_url: null,
      status,
      created_by: input.actorId,
      updated_by: input.actorId,
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    const pathsToClean = [audioStoragePath, ...(coverStoragePath ? [coverStoragePath] : [])];
    await db.storage.from(BUCKET).remove(pathsToClean).catch(() => undefined);
    if (isMissingRelationError(insertErr)) {
      return {
        ok: false,
        status: 503,
        error: "Tabel music_tracks belum tersedia. Jalankan migrasi 042 terlebih dahulu.",
      };
    }
    return { ok: false, status: 500, error: "Gagal menyimpan metadata lagu baru." };
  }

  await recordAdminMusicAudit(input.actorId, "music.track_created", trackId, {
    title,
    artist,
    status,
    mimeType: audioMime,
    byteSize: input.audioBuffer.length,
  });

  return {
    ok: true,
    data: mapRowToAdminRecord(inserted as MusicTrackRow, 0),
  };
}

export interface UpdateAdminMusicTrackInput {
  actorId: string;
  title?: string;
  artist?: string;
  description?: string;
  categories?: string[];
  mood?: string;
  language?: string;
  durationSeconds?: number;
  status?: MusicTrackStatus;
  lyricsLines?: StructuredLyricLine[];
  lyricsLrc?: string;
  lyricsStatus?: MusicLyricsStatus;
  audioBuffer?: Buffer | null;
  coverBuffer?: Buffer | null;
  removeCover?: boolean;
}

export async function updateAdminMusicTrack(
  id: string,
  input: UpdateAdminMusicTrackInput
): Promise<MusicRepoResult<AdminMusicTrackRecord>> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Database server belum terkonfigurasi." };
  }

  const existingRes = await getAdminMusicTrackById(id);
  if (!existingRes.ok) return existingRes;
  const existing = existingRes.data;

  const patch: Record<string, unknown> = {
    updated_by: input.actorId,
    updated_at: new Date().toISOString(),
  };

  const nextTitle =
    input.title !== undefined ? input.title.replace(/\s+/g, " ").trim() : existing.title;
  const nextArtist =
    input.artist !== undefined ? input.artist.replace(/\s+/g, " ").trim() : existing.artist;

  if (!nextTitle || nextTitle.length > 120) {
    return { ok: false, status: 400, error: "Judul lagu harus antara 1 hingga 120 karakter." };
  }
  if (!nextArtist || nextArtist.length > 120) {
    return { ok: false, status: 400, error: "Nama artis harus antara 1 hingga 120 karakter." };
  }

  if (input.title !== undefined) patch.title = nextTitle;
  if (input.artist !== undefined) patch.artist = nextArtist;
  if (input.description !== undefined) {
    patch.description = input.description.trim().slice(0, 600);
  }
  if (input.mood !== undefined) {
    patch.mood = input.mood.trim().slice(0, 120);
  }
  if (input.language !== undefined) {
    patch.language = input.language.trim().slice(0, 60) || "Indonesia";
  }

  const nextDurationSeconds =
    input.durationSeconds !== undefined &&
    Number.isFinite(input.durationSeconds) &&
    input.durationSeconds >= 0
      ? Number(input.durationSeconds.toFixed(2))
      : existing.durationSeconds;

  if (input.durationSeconds !== undefined) {
    patch.duration_seconds = nextDurationSeconds;
  }

  if (input.status !== undefined) {
    if (!["draft", "published", "inactive"].includes(input.status)) {
      return { ok: false, status: 400, error: "Status lagu tidak valid." };
    }
    patch.status = input.status;
  }

  // Optional audio file replacement (NEVER clears existing lyrics!)
  let oldAudioPathToRemove: string | null = null;
  if (input.audioBuffer && input.audioBuffer.length > 0) {
    if (input.audioBuffer.length > MAX_ADMIN_AUDIO_BYTES) {
      return { ok: false, status: 400, error: "Ukuran file audio maksimal 15 MB." };
    }
    const audioMime = detectAudioMimeFromBytes(input.audioBuffer);
    if (!audioMime) {
      return {
        ok: false,
        status: 400,
        error: "Format file audio tidak valid. Gunakan MP3, M4A, WAV, atau OGG asli.",
      };
    }
    const audioExt = extensionForAudioMime(audioMime);
    const newAudioPath = `library/tracks/${existing.id}/audio-${Date.now()}.${audioExt}`;
    const { error: upErr } = await db.storage
      .from(BUCKET)
      .upload(newAudioPath, input.audioBuffer, {
        contentType: audioMime,
        upsert: false,
        cacheControl: "31536000",
      });
    if (upErr) {
      return { ok: false, status: 500, error: "Gagal mengunggah audio pengganti." };
    }
    oldAudioPathToRemove = existing.audioStoragePath;
    patch.audio_storage_path = newAudioPath;
    patch.audio_url = publicStorageUrl(newAudioPath);
    patch.audio_mime_type = audioMime;
    patch.audio_byte_size = input.audioBuffer.length;
  }

  // Optional cover replacement or removal
  let oldCoverPathToRemove: string | null = null;
  if (input.coverBuffer && input.coverBuffer.length > 0) {
    if (input.coverBuffer.length > MAX_COVER_BYTES) {
      return { ok: false, status: 400, error: "Ukuran gambar cover maksimal 2 MB." };
    }
    const coverMime = detectImageMimeFromBytes(input.coverBuffer);
    if (!coverMime) {
      return {
        ok: false,
        status: 400,
        error: "Format gambar cover harus berupa JPEG, PNG, atau WEBP.",
      };
    }
    const coverExt = extensionForImageMime(coverMime);
    const newCoverPath = `library/tracks/${existing.id}/cover-${Date.now()}.${coverExt}`;
    const { error: coverErr } = await db.storage
      .from(BUCKET)
      .upload(newCoverPath, input.coverBuffer, {
        contentType: coverMime,
        upsert: false,
        cacheControl: "31536000",
      });
    if (coverErr) {
      return { ok: false, status: 500, error: "Gagal mengunggah gambar cover baru." };
    }
    oldCoverPathToRemove = existing.coverStoragePath;
    patch.cover_storage_path = newCoverPath;
    patch.cover_url = publicStorageUrl(newCoverPath);
  } else if (input.removeCover) {
    oldCoverPathToRemove = existing.coverStoragePath;
    patch.cover_storage_path = null;
    patch.cover_url = null;
  }

  // Lyrics / Sync updates
  let nextLyricsStatus: MusicLyricsStatus = existing.lyricsStatus;
  let nextLines = existing.lyricsLines;
  let nextLrc = existing.lyricsLrc;

  if (input.lyricsLines !== undefined) {
    nextLines = input.lyricsLines
      .map((l, idx) => ({
        id: l.id?.trim() || `line-${idx + 1}`,
        text: (l.text ?? "").trim(),
        timeSec:
          typeof l.timeSec === "number" && Number.isFinite(l.timeSec)
            ? Number(l.timeSec.toFixed(2))
            : null,
      }))
      .filter((l) => l.text.length > 0);
    nextLrc = serializeStructuredLyricsToLrc(nextLines, {
      title: nextTitle,
      artist: nextArtist,
    });
    patch.lyrics_lines = nextLines;
    patch.lyrics_lrc = nextLrc;
    patch.lyrics_source_url = `/api/music-library/${existing.id}/lyrics`;
  } else if (input.lyricsLrc !== undefined) {
    nextLines = parsePlainOrLrcToStructuredLines(input.lyricsLrc);
    nextLrc = serializeStructuredLyricsToLrc(nextLines, {
      title: nextTitle,
      artist: nextArtist,
    });
    patch.lyrics_lines = nextLines;
    patch.lyrics_lrc = nextLrc;
    patch.lyrics_source_url = `/api/music-library/${existing.id}/lyrics`;
  }

  if (input.lyricsStatus !== undefined) {
    if (!["none", "draft", "published"].includes(input.lyricsStatus)) {
      return { ok: false, status: 400, error: "Status lirik tidak valid." };
    }
    nextLyricsStatus = input.lyricsStatus;
    patch.lyrics_status = nextLyricsStatus;
  } else if (input.lyricsLines !== undefined || input.lyricsLrc !== undefined) {
    nextLyricsStatus =
      nextLines.length === 0
        ? "none"
        : existing.lyricsStatus === "published"
          ? "published"
          : "draft";
    patch.lyrics_status = nextLyricsStatus;
  }

  // Validate timestamps strictly whenever lyrics exist or are being published
  const shouldRequireAll = nextLyricsStatus === "published";
  if (
    input.lyricsLines !== undefined ||
    input.lyricsLrc !== undefined ||
    shouldRequireAll
  ) {
    const validation = validateSyncedLyrics(nextLines, {
      durationSeconds: nextDurationSeconds,
      requireAllTimestamps: shouldRequireAll,
    });
    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        error: validation.errors[0] ?? "Data sinkronisasi lirik belum valid.",
      };
    }
  }

  if (input.categories !== undefined || input.lyricsStatus !== undefined || input.lyricsLines !== undefined) {
    const nextCats = sanitizeCategories(
      input.categories ?? existing.categories,
      nextLyricsStatus === "published"
    );
    patch.categories = nextCats;
    patch.category_label = buildCategoryLabel(nextCats);
  }

  const { data: updated, error: updErr } = await db
    .from("music_tracks")
    .update(patch)
    .eq("id", existing.id)
    .select("*")
    .single();

  if (updErr || !updated) {
    return { ok: false, status: 500, error: "Gagal memperbarui data lagu." };
  }

  const pathsToDelete = [
    ...(oldAudioPathToRemove && oldAudioPathToRemove.startsWith("library/") ? [oldAudioPathToRemove] : []),
    ...(oldCoverPathToRemove && oldCoverPathToRemove.startsWith("library/") ? [oldCoverPathToRemove] : []),
  ];
  if (pathsToDelete.length > 0) {
    await db.storage.from(BUCKET).remove(pathsToDelete).catch(() => undefined);
  }

  await recordAdminMusicAudit(input.actorId, "music.track_updated", existing.id, {
    title: nextTitle,
    status: patch.status ?? existing.status,
    lyricsStatus: nextLyricsStatus,
    replacedAudio: Boolean(oldAudioPathToRemove || (input.audioBuffer && input.audioBuffer.length > 0)),
  });

  return {
    ok: true,
    data: mapRowToAdminRecord(updated as MusicTrackRow, existing.usageCount),
  };
}

export async function deleteAdminMusicTrack(
  actorId: string,
  id: string
): Promise<MusicRepoResult<{ deletedId: string }>> {
  const db = serviceClient();
  if (!db) {
    return { ok: false, status: 503, error: "Database server belum terkonfigurasi." };
  }

  const existingRes = await getAdminMusicTrackById(id);
  if (!existingRes.ok) return existingRes;
  const existing = existingRes.data;

  // Dependency guard: do not break published or draft invitations using this track
  if (existing.usageCount > 0) {
    return {
      ok: false,
      status: 409,
      usageCount: existing.usageCount,
      error: `Lagu "${existing.title}" sedang dipakai oleh ${existing.usageCount} undangan. Nonaktifkan lagu agar undangan yang aktif tetap dapat diputar.`,
    };
  }

  const { error: delErr } = await db
    .from("music_tracks")
    .delete()
    .eq("id", existing.id);

  if (delErr) {
    return { ok: false, status: 500, error: "Gagal menghapus lagu dari database." };
  }

  const pathsToDelete = [
    ...(existing.audioStoragePath?.startsWith("library/") ? [existing.audioStoragePath] : []),
    ...(existing.coverStoragePath?.startsWith("library/") ? [existing.coverStoragePath] : []),
  ];
  if (pathsToDelete.length > 0) {
    await db.storage.from(BUCKET).remove(pathsToDelete).catch(() => undefined);
  }

  await recordAdminMusicAudit(actorId, "music.track_deleted", existing.id, {
    title: existing.title,
    slug: existing.slug,
  });

  return { ok: true, data: { deletedId: existing.id } };
}
