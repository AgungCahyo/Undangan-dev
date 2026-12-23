"use client";

import { useMemo } from "react";
import {
  parsePlainOrLrcToStructuredLines,
  serializeStructuredLyricsToLrc,
  validateSyncedLyrics,
  type StructuredLyricLine,
} from "@/src/lib/lrc-parser";
import {
  formatSecondsMmSs,
  MUSIC_CATEGORY_FILTERS,
  type MusicCategoryKey,
} from "@/src/modules/invitations/music-library";
import type {
  AdminMusicTrackRecord,
  MusicLyricsStatus,
  MusicTrackStatus,
} from "@/src/modules/music/music-types";
import {
  MusicLibraryAdminTab,
  type MusicLibraryAdminAdapter,
} from "@/src/components/platform-admin/MusicLibraryAdminTab";

const STORAGE_KEY = "kn_e2e_admin_music_tracks_v1";

function buildDefaultSeed(): AdminMusicTrackRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: "e2e-track-1",
      slug: "you-and-me-e2e",
      title: "You and Me (E2E Studio Track)",
      artist: "Koleksi Kurasi KalaNikah",
      description: "Lagu uji studio sinkronisasi lirik.",
      categories: ["romantic", "modern"],
      categoryLabel: "Romantis · Modern",
      mood: "Romantis",
      language: "Inggris",
      durationSeconds: 192,
      durationLabel: "03:12",
      audioStoragePath: null,
      audioUrl: "/audio/wedding3.mp3",
      audioMimeType: "audio/mpeg",
      audioByteSize: 0,
      coverStoragePath: null,
      coverUrl: null,
      lyricsLrc: "",
      lyricsLines: [],
      lyricsStatus: "none",
      lyricsSourceUrl: null,
      status: "published",
      licenseName: "Lisensi Kurasi KalaNikah",
      licenseCode: "kalanikah-curated-lyrics",
      licenseSummary: "Resmi KalaNikah",
      usageScope: "Undangan KalaNikah",
      sortOrder: 10,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function readStoredTracks(): AdminMusicTrackRecord[] {
  if (typeof window === "undefined") return buildDefaultSeed();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildDefaultSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as AdminMusicTrackRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : buildDefaultSeed();
  } catch {
    return buildDefaultSeed();
  }
}

function writeStoredTracks(tracks: AdminMusicTrackRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
}

export function MusicStudioE2EHarness() {
  const adapter = useMemo<MusicLibraryAdminAdapter>(
    () => ({
      async listTracks() {
        return { tracks: readStoredTracks(), schemaReady: true };
      },
      async createTrack(formData) {
        const tracks = readStoredTracks();
        const title = String(formData.get("title") || "Lagu Baru");
        const artist = String(formData.get("artist") || "Artis");
        const durationSeconds = Number(formData.get("durationSeconds") || 120);
        const status = (String(formData.get("status") || "draft") as MusicTrackStatus);
        const initialLyrics = String(formData.get("initialLyrics") || "");
        const lines = initialLyrics ? parsePlainOrLrcToStructuredLines(initialLyrics) : [];
        const lrc = serializeStructuredLyricsToLrc(lines, { title, artist });
        const now = new Date().toISOString();
        const created: AdminMusicTrackRecord = {
          id: `e2e-track-${Date.now()}`,
          slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          title,
          artist,
          description: String(formData.get("description") || ""),
          categories: ["romantic"],
          categoryLabel: "Romantis",
          mood: String(formData.get("mood") || "Romantis"),
          language: String(formData.get("language") || "Indonesia"),
          durationSeconds,
          durationLabel: formatSecondsMmSs(durationSeconds),
          audioStoragePath: null,
          audioUrl: "/audio/wedding3.mp3",
          audioMimeType: "audio/mpeg",
          audioByteSize: 1024,
          coverStoragePath: null,
          coverUrl: null,
          lyricsLrc: lrc,
          lyricsLines: lines,
          lyricsStatus: lines.length > 0 ? "draft" : "none",
          lyricsSourceUrl: null,
          status,
          licenseName: "Lisensi Kurasi KalaNikah",
          licenseCode: "kalanikah-curated-lyrics",
          licenseSummary: "Resmi KalaNikah",
          usageScope: "Undangan KalaNikah",
          sortOrder: 5,
          usageCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        const next = [created, ...tracks];
        writeStoredTracks(next);
        return created;
      },
      async updateTrack(trackId, payload) {
        const tracks = readStoredTracks();
        const idx = tracks.findIndex((t) => t.id === trackId);
        if (idx < 0) throw new Error("Lagu tidak ditemukan.");
        const cur = tracks[idx]!;
        const next = { ...cur, updatedAt: new Date().toISOString() };

        if (payload instanceof FormData) {
          const title = payload.get("title");
          if (typeof title === "string") next.title = title;
        } else {
          if (typeof payload.title === "string") next.title = payload.title;
          if (typeof payload.artist === "string") next.artist = payload.artist;
          if (typeof payload.status === "string") {
            next.status = payload.status as MusicTrackStatus;
          }
          if (typeof payload.durationSeconds === "number") {
            next.durationSeconds = payload.durationSeconds;
            next.durationLabel = formatSecondsMmSs(payload.durationSeconds);
          }
          if (Array.isArray(payload.lyricsLines)) {
            next.lyricsLines = payload.lyricsLines as StructuredLyricLine[];
            next.lyricsLrc = serializeStructuredLyricsToLrc(next.lyricsLines, {
              title: next.title,
              artist: next.artist,
            });
          }
          if (typeof payload.lyricsStatus === "string") {
            next.lyricsStatus = payload.lyricsStatus as MusicLyricsStatus;
          }
          if (Array.isArray(payload.categories)) {
            const cats = payload.categories.filter(
              (c): c is MusicCategoryKey =>
                typeof c === "string" && MUSIC_CATEGORY_FILTERS.some((f) => f.id === c)
            );
            next.categories = cats.length > 0 ? cats : ["romantic"];
          }
          const check = validateSyncedLyrics(next.lyricsLines, {
            durationSeconds: next.durationSeconds,
            requireAllTimestamps: next.lyricsStatus === "published",
          });
          if (!check.valid) {
            throw new Error(check.errors[0] || "Timestamp lirik tidak valid.");
          }
        }

        tracks[idx] = next;
        writeStoredTracks(tracks);
        return next;
      },
      async deleteTrack(trackId) {
        const tracks = readStoredTracks();
        const target = tracks.find((t) => t.id === trackId);
        if (target && target.usageCount > 0) {
          throw new Error("Lagu sedang digunakan undangan.");
        }
        writeStoredTracks(tracks.filter((t) => t.id !== trackId));
      },
    }),
    []
  );

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
      <header className="border-b border-[var(--border)] pb-4">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">
          Platform Admin · Studio Musik E2E Harness
        </p>
        <h1 className="font-display text-2xl">Music Library &amp; Sync Studio</h1>
      </header>
      <MusicLibraryAdminTab adapter={adapter} />
    </div>
  );
}
