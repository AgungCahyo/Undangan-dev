import type { AudioPlayerPosition, AudioPlayerStyle } from "./schema";

export type MusicCategoryKey =
  | "all"
  | "romantic"
  | "classic"
  | "instrumental"
  | "modern"
  | "traditional"
  | "with-lyrics";

export interface MusicCategoryFilterOption {
  id: MusicCategoryKey;
  label: string;
}

export const MUSIC_CATEGORY_FILTERS: readonly MusicCategoryFilterOption[] = [
  { id: "all", label: "Semua" },
  { id: "romantic", label: "Romantis" },
  { id: "classic", label: "Klasik" },
  { id: "instrumental", label: "Instrumental" },
  { id: "modern", label: "Modern" },
  { id: "traditional", label: "Tradisional" },
  { id: "with-lyrics", label: "Lirik Premium" },
];

export type MusicPlayerPresetId = "minimal" | "vinyl" | "editorial-card" | "bottom-bar";

export interface CuratedMusicTrack {
  id: string;
  slug?: string;
  title: string;
  artist: string;
  description?: string;
  categoryLabel: string;
  categories: readonly MusicCategoryKey[];
  mood: string;
  language?: string;
  durationSeconds?: number;
  durationLabel: string;
  src: string;
  coverUrl?: string | null;
  hasSyncedLyrics: boolean;
  lyricsStatus?: "none" | "draft" | "published";
  defaultLyricsSrc?: string;
  lyricsNote: string;
  status?: "draft" | "published" | "inactive";
  licenseName: string;
  licenseCode: "kalanikah-builtin-standard" | "kalanikah-curated-lyrics";
  licenseSummary: string;
  usageScope: string;
}

export const DEFAULT_AUDIO_CONFIG = {
  volume: 0.75,
  startAtSec: 0,
  loop: true,
  autoplayOnOpen: true,
  playerPosition: "floating-bar" as AudioPlayerPosition,
  playerStyle: "minimal" as AudioPlayerStyle,
};

/**
 * Curated built-in audio + pre-synced lyrics catalog bundled inside `/public/audio/*` & `/public/lyrics/*`.
 * Users choose directly from this curated list without needing manual lyric timing.
 */
export const CURATED_MUSIC_LIBRARY: readonly CuratedMusicTrack[] = [
  {
    id: "kalanikah-you-and-me",
    title: "You and Me (Acoustic Ballad)",
    artist: "Koleksi Kurasi KalaNikah",
    categoryLabel: "Romantis · Modern",
    categories: ["romantic", "modern", "with-lyrics"],
    mood: "Romantis · Vokal Akustik",
    durationLabel: "03:12",
    src: "/audio/wedding3.mp3",
    hasSyncedLyrics: true,
    defaultLyricsSrc: "/lyrics/wedding3.lrc",
    lyricsNote: "Dilengkapi lirik otomatis yang selaras dengan lagu",
    licenseName: "Lisensi Kurasi Bawaan (Musik & Lirik Tersinkron)",
    licenseCode: "kalanikah-curated-lyrics",
    licenseSummary:
      "Dilengkapi lirik tersinkron otomatis yang telah disiapkan KalaNikah untuk tampilan lirik undangan.",
    usageScope:
      "Disediakan khusus untuk pratinjau dan undangan pribadi di KalaNikah tanpa hak distribusi ulang.",
  },
  {
    id: "kalanikah-serenade-klasik",
    title: "Serenade Klasik",
    artist: "Koleksi Kurasi KalaNikah",
    categoryLabel: "Klasik · Instrumental",
    categories: ["classic", "instrumental", "romantic"],
    mood: "Hangat · Piano & Strings",
    durationLabel: "03:32",
    src: "/audio/wedding.mp3",
    hasSyncedLyrics: false,
    lyricsNote: "Instrumental lembut tanpa vokal",
    licenseName: "Lisensi Bawaan KalaNikah (Non-Komersial Undangan)",
    licenseCode: "kalanikah-builtin-standard",
    licenseSummary:
      "Tersertakan gratis untuk pemakaian musik latar undangan digital di platform KalaNikah.",
    usageScope:
      "Lisensi non-eksklusif berlaku selama undangan aktif di KalaNikah tanpa hak redistribusi ulang.",
  },
  {
    id: "kalanikah-senandung-akustik",
    title: "Senandung Akustik",
    artist: "Koleksi Kurasi KalaNikah",
    categoryLabel: "Romantis · Instrumental",
    categories: ["romantic", "instrumental", "modern"],
    mood: "Intim · Gitar Akustik Lembut",
    durationLabel: "03:28",
    src: "/audio/wedding2.mp3",
    hasSyncedLyrics: false,
    lyricsNote: "Instrumental lembut tanpa vokal",
    licenseName: "Lisensi Bawaan KalaNikah (Non-Komersial Undangan)",
    licenseCode: "kalanikah-builtin-standard",
    licenseSummary:
      "Tersertakan gratis untuk pemakaian musik latar undangan digital di platform KalaNikah.",
    usageScope:
      "Lisensi non-eksklusif berlaku selama undangan aktif di KalaNikah tanpa hak redistribusi ulang.",
  },
];

export const CUSTOM_AUDIO_RIGHTS_NOTICE =
  "Dengan mengunggah berkas audio sendiri, Anda menyatakan memiliki izin atau lisensi sah untuk memutar audio tersebut pada undangan digital Anda.";

export function findMusicLibraryTrackById(
  id: string | undefined,
  tracks: readonly CuratedMusicTrack[] = CURATED_MUSIC_LIBRARY
): CuratedMusicTrack | undefined {
  if (!id) return undefined;
  return tracks.find((t) => t.id === id || t.slug === id);
}

export function findMusicLibraryTrackBySrc(
  src: string | undefined,
  tracks: readonly CuratedMusicTrack[] = CURATED_MUSIC_LIBRARY
): CuratedMusicTrack | undefined {
  if (!src) return undefined;
  return tracks.find((t) => t.src === src);
}

export function filterMusicTracks(
  tracks: readonly CuratedMusicTrack[],
  filter: MusicCategoryKey
): CuratedMusicTrack[] {
  if (filter === "all") {
    return [...tracks];
  }
  if (filter === "with-lyrics") {
    return tracks.filter((t) => t.hasSyncedLyrics);
  }
  return tracks.filter((t) => t.categories.includes(filter));
}

export function filterCuratedMusicTracks(filter: MusicCategoryKey): CuratedMusicTrack[] {
  return filterMusicTracks(CURATED_MUSIC_LIBRARY, filter);
}

export function resolvePlayerPreset(audio?: {
  playerStyle?: AudioPlayerStyle;
  playerPosition?: AudioPlayerPosition;
}): MusicPlayerPresetId {
  const style = audio?.playerStyle ?? "minimal";
  const pos = audio?.playerPosition ?? "floating-bar";
  if (style === "hidden" || pos === "floating-bar") {
    return "bottom-bar";
  }
  return style;
}

export function applyPlayerPresetToAudio<
  T extends {
    playerStyle?: AudioPlayerStyle;
    playerPosition?: AudioPlayerPosition;
  },
>(
  audio: T,
  preset: MusicPlayerPresetId
): T & {
  playerStyle: AudioPlayerStyle;
  playerPosition: AudioPlayerPosition;
} {
  if (preset === "bottom-bar") {
    return {
      ...audio,
      playerStyle: "hidden",
      playerPosition: "floating-bar",
    };
  }

  const currentPos = audio.playerPosition ?? "floating-bar";
  const nextPosition: AudioPlayerPosition =
    currentPos === "floating-bar" ? "bottom-right" : currentPos;

  return {
    ...audio,
    playerStyle: preset,
    playerPosition: nextPosition,
  };
}

export function formatSecondsMmSs(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
