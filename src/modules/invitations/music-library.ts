export interface CuratedMusicTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  durationLabel: string;
  src: string;
  hasSyncedLyrics: boolean;
  defaultLyricsSrc?: string;
  lyricsNote: string;
  licenseName: string;
  licenseCode: "kalanikah-builtin-standard" | "kalanikah-curated-lyrics";
  licenseSummary: string;
  usageScope: string;
}

/**
 * Curated built-in audio + pre-synced lyrics catalog bundled inside `/public/audio/*` & `/public/lyrics/*`.
 * Users choose directly from this curated list without needing manual lyric timing.
 */
export const CURATED_MUSIC_LIBRARY: readonly CuratedMusicTrack[] = [
  {
    id: "kalanikah-you-and-me",
    title: "You and Me (Acoustic Ballad)",
    artist: "Koleksi Kurasi KalaNikah",
    mood: "Romantis · Vokal & Lirik Tersinkron",
    durationLabel: "03:12",
    src: "/audio/wedding3.mp3",
    hasSyncedLyrics: true,
    defaultLyricsSrc: "/lyrics/wedding3.lrc",
    lyricsNote: "Lirik tersinkron siap pakai · Disediakan oleh KalaNikah",
    licenseName: "Lisensi Kurasi Bawaan (Musik & Lirik Tersinkron)",
    licenseCode: "kalanikah-curated-lyrics",
    licenseSummary:
      "Dilengkapi lirik tersinkron otomatis (.lrc) yang telah disiapkan KalaNikah untuk tampilan Lyrics Rail.",
    usageScope:
      "Disediakan khusus untuk pratinjau dan undangan pribadi di KalaNikah tanpa hak distribusi ulang. Untuk siaran publik atau rekaman pribadi, gunakan audio milik Anda sendiri.",
  },
  {
    id: "kalanikah-serenade-klasik",
    title: "Serenade Klasik",
    artist: "Koleksi Kurasi KalaNikah",
    mood: "Hangat · Piano & Strings",
    durationLabel: "03:32",
    src: "/audio/wedding.mp3",
    hasSyncedLyrics: false,
    lyricsNote: "Instrumental lembut (tanpa lirik)",
    licenseName: "Lisensi Bawaan KalaNikah (Non-Komersial Undangan)",
    licenseCode: "kalanikah-builtin-standard",
    licenseSummary:
      "Tersertakan untuk pemakaian latar undangan digital di platform KalaNikah.",
    usageScope:
      "Lisensi non-eksklusif berlaku selama undangan aktif di KalaNikah. Tidak diperbolehkan untuk unduh ulang, redistribusi terpisah, atau penggunaan iklan/komersial di luar undangan.",
  },
  {
    id: "kalanikah-senandung-akustik",
    title: "Senandung Akustik",
    artist: "Koleksi Kurasi KalaNikah",
    mood: "Intim · Akustik Lembut",
    durationLabel: "03:28",
    src: "/audio/wedding2.mp3",
    hasSyncedLyrics: false,
    lyricsNote: "Instrumental lembut (tanpa lirik)",
    licenseName: "Lisensi Bawaan KalaNikah (Non-Komersial Undangan)",
    licenseCode: "kalanikah-builtin-standard",
    licenseSummary:
      "Tersertakan untuk pemakaian latar undangan digital di platform KalaNikah.",
    usageScope:
      "Lisensi non-eksklusif berlaku selama undangan aktif di KalaNikah. Tidak diperbolehkan untuk unduh ulang, redistribusi terpisah, atau penggunaan iklan/komersial di luar undangan.",
  },
];

export const CUSTOM_AUDIO_RIGHTS_NOTICE =
  "Dengan mengunggah berkas audio sendiri, Anda menyatakan memiliki hak cipta, izin tertulis, atau lisensi yang sah untuk memutar audio tersebut pada undangan digital Anda. KalaNikah berhak menonaktifkan berkas audio apabila terdapat klaim pelanggaran hak cipta.";

export function findMusicLibraryTrackById(id: string | undefined): CuratedMusicTrack | undefined {
  if (!id) return undefined;
  return CURATED_MUSIC_LIBRARY.find((t) => t.id === id);
}

export function findMusicLibraryTrackBySrc(src: string | undefined): CuratedMusicTrack | undefined {
  if (!src) return undefined;
  return CURATED_MUSIC_LIBRARY.find((t) => t.src === src);
}

export function filterCuratedMusicTracks(
  filter: "all" | "with-lyrics" | "instrumental"
): CuratedMusicTrack[] {
  if (filter === "with-lyrics") {
    return CURATED_MUSIC_LIBRARY.filter((t) => t.hasSyncedLyrics);
  }
  if (filter === "instrumental") {
    return CURATED_MUSIC_LIBRARY.filter((t) => !t.hasSyncedLyrics);
  }
  return [...CURATED_MUSIC_LIBRARY];
}

export function formatSecondsMmSs(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
