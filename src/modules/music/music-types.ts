import type { StructuredLyricLine } from "@/src/lib/lrc-parser";
import type { MusicCategoryKey } from "@/src/modules/invitations/music-library";

export type MusicTrackStatus = "draft" | "published" | "inactive";
export type MusicLyricsStatus = "none" | "draft" | "published";

export interface AdminMusicTrackRecord {
  id: string;
  slug: string;
  title: string;
  artist: string;
  description: string;
  categories: MusicCategoryKey[];
  categoryLabel: string;
  mood: string;
  language: string;
  durationSeconds: number;
  durationLabel: string;
  audioStoragePath: string | null;
  audioUrl: string;
  audioMimeType: string;
  audioByteSize: number;
  coverStoragePath: string | null;
  coverUrl: string | null;
  lyricsLrc: string;
  lyricsLines: StructuredLyricLine[];
  lyricsStatus: MusicLyricsStatus;
  lyricsSourceUrl: string | null;
  status: MusicTrackStatus;
  licenseName: string;
  licenseCode: "kalanikah-builtin-standard" | "kalanikah-curated-lyrics";
  licenseSummary: string;
  usageScope: string;
  sortOrder: number;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}
