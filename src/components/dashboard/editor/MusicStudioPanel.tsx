"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  Check,
  ChevronDown,
  Disc3,
  Music,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import {
  claimActiveAudio,
  releaseActiveAudio,
} from "@/src/lib/audio-coordinator";
import {
  applyPlayerPresetToAudio,
  CURATED_MUSIC_LIBRARY,
  CUSTOM_AUDIO_RIGHTS_NOTICE,
  DEFAULT_AUDIO_CONFIG,
  filterMusicTracks,
  findMusicLibraryTrackById,
  findMusicLibraryTrackBySrc,
  formatSecondsMmSs,
  MUSIC_CATEGORY_FILTERS,
  resolvePlayerPreset,
  type CuratedMusicTrack,
  type MusicCategoryKey,
  type MusicPlayerPresetId,
} from "@/src/modules/invitations/music-library";
import type {
  AudioPlayerPosition,
  InvitationDocumentV1,
} from "@/src/modules/invitations/schema";
import { InspectorCollapsible } from "./SectionStyleControls";

interface UploadedAudioAsset {
  id: string;
  storagePath: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  createdAt: string;
  publicUrl: string;
}

interface MusicStudioPanelProps {
  invitationId: string;
  document: InvitationDocumentV1;
  canEdit: boolean;
  syncedLyricsEntitled: boolean;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
}

type MusicSourceTab = "library" | "upload";

const PRESET_CARDS: readonly {
  id: MusicPlayerPresetId;
  title: string;
  subtitle: string;
}[] = [
  { id: "minimal", title: "Minimal", subtitle: "Tombol ringkas elegan" },
  { id: "vinyl", title: "Vinyl", subtitle: "Piringan berputar" },
  { id: "editorial-card", title: "Editorial Card", subtitle: "Kartu judul & progres" },
  { id: "bottom-bar", title: "Bottom Player", subtitle: "Menyatu di bar bawah" },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function PresetMiniPreview({
  presetId,
  active,
}: {
  presetId: MusicPlayerPresetId;
  active: boolean;
}) {
  const accent = active ? "bg-[var(--accent)]" : "bg-[var(--text-primary)]";
  const muted = "bg-[var(--border)]";

  if (presetId === "minimal") {
    return (
      <div className="h-11 w-full rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-secondary)] relative overflow-hidden">
        <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] shadow-xs">
          <span className={`w-1.5 h-1.5 rounded-full ${accent}`} />
          <span className={`w-5 h-1 rounded-full ${muted}`} />
        </div>
      </div>
    );
  }

  if (presetId === "vinyl") {
    return (
      <div className="h-11 w-full rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-secondary)] relative overflow-hidden">
        <div
          className={`absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full border-2 border-[var(--bg-elevated)] ${accent} flex items-center justify-center shadow-xs`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--bg-elevated)]" />
        </div>
      </div>
    );
  }

  if (presetId === "editorial-card") {
    return (
      <div className="h-11 w-full rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-secondary)] relative overflow-hidden">
        <div className="absolute bottom-1.5 right-1.5 w-16 p-1 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] shadow-xs space-y-1">
          <div className="flex items-center gap-1">
            <span className={`w-2 h-2 rounded-xs shrink-0 ${accent}`} />
            <span className={`w-8 h-1 rounded-full ${muted}`} />
          </div>
          <div className="w-full h-0.5 bg-[var(--border-subtle)] overflow-hidden">
            <div className={`w-2/3 h-full ${accent}`} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-11 w-full rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-secondary)] relative overflow-hidden">
      <div className="absolute inset-x-1.5 bottom-1.5 h-3.5 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 flex items-center justify-between">
        <span className={`w-2 h-2 rounded-full ${accent}`} />
        <span className={`w-6 h-1 rounded-full ${muted}`} />
        <span className={`w-2 h-1 rounded-full ${muted}`} />
      </div>
    </div>
  );
}

export function MusicStudioPanel({
  invitationId,
  document: doc,
  canEdit,
  syncedLyricsEntitled,
  onUpdateDocument,
}: MusicStudioPanelProps) {
  const [sourceTab, setSourceTab] = useState<MusicSourceTab>(() =>
    doc.audio?.sourceType === "custom" ? "upload" : "library"
  );
  const [categoryFilter, setCategoryFilter] = useState<MusicCategoryKey>("all");
  const [audioAssets, setAudioAssets] = useState<UploadedAudioAsset[]>([]);
  const [libraryTracks, setLibraryTracks] = useState<CuratedMusicTrack[]>(() => [
    ...CURATED_MUSIC_LIBRARY,
  ]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [previewingSrc, setPreviewingSrc] = useState<string | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isMusicEnabled = doc.features.backgroundMusic !== false && Boolean(doc.audio?.src?.trim());
  const matchedTrack =
    findMusicLibraryTrackById(doc.audio?.libraryTrackId, libraryTracks) ??
    findMusicLibraryTrackBySrc(doc.audio?.src, libraryTracks);
  const hasCuratedSyncedLyrics = Boolean(
    matchedTrack?.defaultLyricsSrc || (doc.audio?.sourceType !== "custom" && doc.audio?.lyricsSrc)
  );
  const filteredLibraryTracks = filterMusicTracks(libraryTracks, categoryFilter);
  const activePreset = resolvePlayerPreset(doc.audio);
  const activePosition = doc.audio?.playerPosition ?? DEFAULT_AUDIO_CONFIG.playerPosition;

  useEffect(() => {
    let active = true;
    const loadAssets = async () => {
      setLoadingAssets(true);
      try {
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = (await res.json()) as {
            audioAssets?: UploadedAudioAsset[];
            musicPresets?: CuratedMusicTrack[];
          };
          if (active && Array.isArray(json.audioAssets)) {
            setAudioAssets(json.audioAssets);
          }
          if (active && Array.isArray(json.musicPresets) && json.musicPresets.length > 0) {
            setLibraryTracks(json.musicPresets);
          }
          return;
        }
        const pubRes = await fetch("/api/music-library", { cache: "no-store" });
        if (pubRes.ok) {
          const pubJson = (await pubRes.json()) as { tracks?: CuratedMusicTrack[] };
          if (active && Array.isArray(pubJson.tracks) && pubJson.tracks.length > 0) {
            setLibraryTracks(pubJson.tracks);
          }
        }
      } catch {
        // Silent fallback
      } finally {
        if (active) setLoadingAssets(false);
      }
    };
    void loadAssets();
    return () => {
      active = false;
    };
  }, [invitationId]);

  const stopSamplePreview = () => {
    const current = previewAudioRef.current;
    if (current) {
      releaseActiveAudio(current);
      current.pause();
      previewAudioRef.current = null;
    }
    setPreviewingSrc(null);
  };

  useEffect(() => {
    return () => {
      const current = previewAudioRef.current;
      if (current) {
        releaseActiveAudio(current);
        current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const toggleSamplePreview = (src: string) => {
    if (!src) return;
    if (previewingSrc === src && previewAudioRef.current) {
      stopSamplePreview();
      return;
    }

    stopSamplePreview();

    const audio = new Audio(src);
    audio.volume = doc.audio?.volume ?? DEFAULT_AUDIO_CONFIG.volume;
    if (doc.audio?.src === src && (doc.audio?.startAtSec ?? 0) > 0) {
      try {
        audio.currentTime = doc.audio.startAtSec ?? 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
    audio.onended = () => {
      releaseActiveAudio(audio);
      if (previewAudioRef.current === audio) {
        previewAudioRef.current = null;
      }
      setPreviewingSrc(null);
    };
    audio.onerror = () => {
      releaseActiveAudio(audio);
      if (previewAudioRef.current === audio) {
        previewAudioRef.current = null;
      }
      setPreviewingSrc(null);
    };
    previewAudioRef.current = audio;
    claimActiveAudio(audio, () => {
      audio.pause();
      if (previewAudioRef.current === audio) {
        previewAudioRef.current = null;
      }
      setPreviewingSrc(null);
    });
    setPreviewingSrc(src);
    void audio.play().catch(() => {
      releaseActiveAudio(audio);
      setPreviewingSrc(null);
    });
  };

  const patchAudio = (
    patch: Partial<NonNullable<InvitationDocumentV1["audio"]>>,
    coalesceKey?: string
  ) => {
    onUpdateDocument((prev) => {
      const fallbackTrack = libraryTracks[0] ?? CURATED_MUSIC_LIBRARY[0]!;
      const current = prev.audio ?? {
        src: fallbackTrack.src,
        sourceType: "library" as const,
        libraryTrackId: fallbackTrack.id,
        title: fallbackTrack.title,
        artist: fallbackTrack.artist,
        ...DEFAULT_AUDIO_CONFIG,
      };
      return {
        ...prev,
        audio: {
          ...current,
          ...patch,
        },
      };
    }, coalesceKey);
  };

  const handleToggleMusicEnabled = (enabled: boolean) => {
    if (!enabled) {
      stopSamplePreview();
    }
    onUpdateDocument((prev) => {
      if (!enabled) {
        return {
          ...prev,
          features: { ...prev.features, backgroundMusic: false },
        };
      }
      const fallbackTrack = libraryTracks[0] ?? CURATED_MUSIC_LIBRARY[0]!;
      const nextAudio = prev.audio?.src?.trim()
        ? prev.audio
        : {
            src: fallbackTrack.src,
            sourceType: "library" as const,
            libraryTrackId: fallbackTrack.id,
            title: fallbackTrack.title,
            artist: fallbackTrack.artist,
            ...DEFAULT_AUDIO_CONFIG,
          };
      return {
        ...prev,
        features: { ...prev.features, backgroundMusic: true },
        audio: nextAudio,
      };
    });
  };

  const handleSelectLibraryTrack = (track: CuratedMusicTrack) => {
    stopSamplePreview();
    onUpdateDocument((prev) => ({
      ...prev,
      features: {
        ...prev.features,
        backgroundMusic: true,
        lyricsRail: syncedLyricsEntitled ? Boolean(track.defaultLyricsSrc) : false,
      },
      audio: {
        ...DEFAULT_AUDIO_CONFIG,
        ...prev.audio,
        startAtSec: 0,
        src: track.src,
        sourceType: "library",
        libraryTrackId: track.id,
        title: track.title,
        artist: track.artist,
        lyricsSrc: track.defaultLyricsSrc,
        lyricsText: undefined,
      },
    }));
  };

  const handleApplyCustomAudio = (publicUrl: string, title: string) => {
    stopSamplePreview();
    onUpdateDocument((prev) => ({
      ...prev,
      features: { ...prev.features, backgroundMusic: true, lyricsRail: false },
      audio: {
        ...DEFAULT_AUDIO_CONFIG,
        ...prev.audio,
        startAtSec: 0,
        src: publicUrl,
        sourceType: "custom",
        libraryTrackId: undefined,
        lyricsSrc: undefined,
        lyricsText: undefined,
        title,
        artist: "Audio Pribadi",
      },
    }));
  };

  const handleUploadAudioFile = async (file: File) => {
    if (!canEdit || uploading) return;
    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("kind", "audio");
      form.append("altText", file.name.replace(/\.[^.]+$/, "").slice(0, 120));

      const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json().catch(() => ({}))) as {
        asset?: UploadedAudioAsset;
        error?: string;
      };
      if (!res.ok || !json.asset) {
        throw new Error(json.error || "Gagal mengunggah berkas audio.");
      }

      const uploaded = json.asset;
      const cleanTitle = uploaded.altText || file.name.replace(/\.[^.]+$/, "");
      setAudioAssets((prev) => [uploaded, ...prev]);
      handleApplyCustomAudio(uploaded.publicUrl, cleanTitle);
      setUploadSuccess(`"${cleanTitle}" langsung dipasang sebagai musik undangan.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Gagal mengunggah audio.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteUploadedAudio = async (assetId: string, publicUrl: string) => {
    if (!canEdit) return;
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId }),
      });
      if (!res.ok) return;
      setAudioAssets((prev) => prev.filter((a) => a.id !== assetId));
      if (doc.audio?.src === publicUrl) {
        onUpdateDocument((prev) => ({
          ...prev,
          features: { ...prev.features, backgroundMusic: false },
        }));
      }
    } catch {
      // silent
    }
  };

  const handleSelectPreset = (presetId: MusicPlayerPresetId) => {
    if (!canEdit) return;
    onUpdateDocument((prev) => {
      if (!prev.audio) return prev;
      return {
        ...prev,
        audio: applyPlayerPresetToAudio(prev.audio, presetId),
      };
    });
  };

  const handleSelectPosition = (pos: AudioPlayerPosition) => {
    if (!canEdit) return;
    if (pos === "floating-bar") {
      handleSelectPreset("bottom-bar");
      return;
    }
    onUpdateDocument((prev) => {
      if (!prev.audio) return prev;
      const currentStyle = prev.audio.playerStyle ?? "minimal";
      return {
        ...prev,
        audio: {
          ...prev.audio,
          playerPosition: pos,
          playerStyle: currentStyle === "hidden" ? "minimal" : currentStyle,
        },
      };
    });
  };

  const handleDropFile = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (!canEdit || uploading) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) void handleUploadAudioFile(dropped);
  };

  return (
    <div className="space-y-4">
      {/* 1. Compact Header + Master Enable Switch */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Music size={14} className="text-[var(--accent)] shrink-0" />
            <p className="eyebrow text-[var(--accent)]">Musik Undangan</p>
          </div>
          <span className="font-body text-[10px] text-[var(--text-tertiary)]">
            {syncedLyricsEntitled ? "Musik & Lirik Termasuk" : "Musik Gratis · Lirik Premium"}
          </span>
        </div>

        <label className="flex items-center justify-between gap-3 min-h-[44px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 cursor-pointer">
          <div className="min-w-0">
            <span className="block font-body text-xs font-medium text-[var(--text-primary)] truncate">
              {isMusicEnabled
                ? doc.audio?.title || matchedTrack?.title || "Musik Aktif"
                : "Putar Musik Latar"}
            </span>
            <span className="block font-body text-[11px] text-[var(--text-tertiary)] truncate">
              {isMusicEnabled
                ? `${doc.audio?.artist || matchedTrack?.artist || "KalaNikah"} · Aktif di undangan`
                : doc.audio?.src
                  ? "Musik sedang dijeda · Ketuk untuk mengaktifkan lagi"
                  : "Pilih lagu atau unggah audio agar otomatis terpasang"}
            </span>
          </div>
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={isMusicEnabled}
            onChange={(e) => handleToggleMusicEnabled(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent)] shrink-0"
          />
        </label>

        {doc.audio?.src && (
          <div className="flex items-center justify-between gap-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
            <div className="min-w-0">
              <p className="font-body text-[11px] font-medium text-[var(--text-primary)] truncate">
                Uji Putar Musik Terpilih
              </p>
              <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
                {previewingSrc === doc.audio.src
                  ? "Sedang diputar di editor · Berhenti saat keluar panel"
                  : "Musik tidak berputar otomatis di editor"}
              </p>
            </div>
            <button
              type="button"
              data-testid="music-preview-toggle"
              onClick={() => toggleSamplePreview(doc.audio!.src)}
              aria-pressed={previewingSrc === doc.audio.src}
              aria-label={
                previewingSrc === doc.audio.src
                  ? "Jeda Uji Putar Musik"
                  : "Uji Putar Musik"
              }
              className={`min-h-[36px] px-3 inline-flex items-center gap-1.5 border font-body text-xs font-medium shrink-0 transition-colors ${
                previewingSrc === doc.audio.src
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
              }`}
            >
              {previewingSrc === doc.audio.src ? (
                <Pause size={12} />
              ) : (
                <Play size={12} />
              )}
              <span>{previewingSrc === doc.audio.src ? "Jeda" : "Putar"}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. Source Tabs (Choose from Library vs Upload Custom Audio) */}
      <div className="grid grid-cols-2 border border-[var(--border)] bg-[var(--bg-primary)]">
        {(
          [
            ["library", "Pilih Lagu"],
            ["upload", "Unggah Lagu"],
          ] as const
        ).map(([key, label], idx) => (
          <button
            key={key}
            type="button"
            onClick={() => setSourceTab(key)}
            className={`min-h-[44px] px-3 py-2 font-body text-xs transition-colors whitespace-nowrap ${
              idx > 0 ? "border-l border-[var(--border)]" : ""
            } ${
              sourceTab === key
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 3A. Library Cards + Category Chips */}
      {sourceTab === "library" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter suasana musik">
            {MUSIC_CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`min-h-[34px] px-2.5 py-1 border font-body text-[11px] transition-colors whitespace-nowrap ${
                    active
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                      : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {filteredLibraryTracks.length === 0 ? (
            <div className="border border-dashed border-[var(--border)] bg-[var(--bg-primary)] p-4 text-center space-y-2.5">
              <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                Belum ada lagu bawaan pada kategori ini. Punya lagu favorit sendiri?
              </p>
              <button
                type="button"
                onClick={() => setSourceTab("upload")}
                className="btn-editorial-sm min-h-[44px] inline-flex items-center gap-1.5"
              >
                <Upload size={13} />
                Unggah Lagu Pilihan Sendiri
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLibraryTracks.map((track) => {
                const isSelected = doc.audio?.src === track.src && isMusicEnabled;
                const isPreviewing = previewingSrc === track.src;
                return (
                  <div
                    key={track.id}
                    className={`border p-3 space-y-2.5 transition-colors ${
                      isSelected
                        ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {track.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={track.coverUrl}
                          alt=""
                          className="h-10 w-10 shrink-0 object-cover border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-10 w-10 shrink-0 border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-tertiary)]"
                        >
                          <Disc3 size={15} />
                        </span>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
                            {track.title}
                          </p>
                          {track.hasSyncedLyrics ? (
                            syncedLyricsEntitled ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-body text-[10px] text-[var(--accent)] whitespace-nowrap">
                                <Sparkles size={10} />
                                Lirik Tersedia
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-amber-300 bg-amber-50 font-body text-[10px] font-medium text-amber-900 whitespace-nowrap">
                                <Sparkles size={10} />
                                Lirik Premium
                              </span>
                            )
                          ) : (
                            <span className="px-1.5 py-0.5 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-body text-[10px] text-[var(--text-secondary)] whitespace-nowrap">
                              Gratis
                            </span>
                          )}
                        </div>
                        <p className="font-body text-[11px] text-[var(--text-secondary)] truncate">
                          {track.artist}
                        </p>
                        <p className="font-body text-[11px] text-[var(--text-tertiary)] tabular-nums">
                          {track.categoryLabel}
                          {track.language ? ` · ${track.language}` : ""} · {track.durationLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSamplePreview(track.src)}
                        aria-label={isPreviewing ? `Jeda ${track.title}` : `Dengar ${track.title}`}
                        className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
                      >
                        {isPreviewing ? <Pause size={13} /> : <Play size={13} />}
                        <span>{isPreviewing ? "Jeda" : "Dengar"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => handleSelectLibraryTrack(track)}
                        className={`min-h-[44px] flex-1 px-3 inline-flex items-center justify-center gap-1.5 border font-body text-xs font-medium transition-colors whitespace-nowrap ${
                          isSelected
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--text-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
                        }`}
                      >
                        {isSelected && <Check size={13} />}
                        <span>{isSelected ? "Dipakai" : "Gunakan Musik"}</span>
                      </button>
                    </div>

                    <details className="group border-t border-[var(--border-subtle)] pt-1.5">
                      <summary className="cursor-pointer list-none flex items-center justify-between font-body text-[10px] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck size={11} className="text-[var(--accent)]" />
                          Info penggunaan &amp; lisensi
                        </span>
                        <ChevronDown
                          size={11}
                          className="transition-transform group-open:rotate-180"
                        />
                      </summary>
                      <p className="mt-1.5 font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
                        {track.lyricsNote}. {track.usageScope}
                      </p>
                    </details>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3B. Custom Upload Tab */}
      {sourceTab === "upload" && (
        <div className="space-y-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (canEdit && !uploading) setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDropFile}
            className={`border-2 border-dashed p-4 text-center space-y-2.5 transition-colors ${
              dragActive
                ? "border-[var(--accent)] bg-[var(--bg-secondary)]"
                : "border-[var(--border)] bg-[var(--bg-primary)]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.m4a,.wav,.ogg,audio/mpeg,audio/mp4,audio/wav,audio/ogg"
              disabled={!canEdit || uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadAudioFile(f);
              }}
              className="hidden"
            />
            <Upload size={18} className="mx-auto text-[var(--accent)]" />
            <div className="space-y-1">
              <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                Unggah Lagu Pernikahan Anda
              </p>
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Format MP3, M4A, WAV, atau OGG (maks. 10 MB). Langsung aktif setelah diunggah.
              </p>
            </div>
            <button
              type="button"
              disabled={!canEdit || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] w-full px-4 border border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {uploading ? "Sedang mengunggah..." : "Pilih Berkas Audio"}
            </button>

            {uploadError && (
              <p role="alert" className="font-body text-xs text-red-700 pt-1">
                {uploadError}
              </p>
            )}
            {uploadSuccess && (
              <p role="status" className="font-body text-xs text-emerald-800 pt-1">
                {uploadSuccess}
              </p>
            )}
          </div>

          <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
            {CUSTOM_AUDIO_RIGHTS_NOTICE}
          </p>

          <div className="space-y-2">
            <p className="eyebrow">Lagu Anda ({audioAssets.length})</p>
            {loadingAssets ? (
              <p className="font-body text-xs text-[var(--text-tertiary)]">Memuat daftar audio...</p>
            ) : audioAssets.length === 0 ? (
              <p className="font-body text-xs text-[var(--text-tertiary)]">
                Belum ada lagu pribadi yang diunggah untuk undangan ini.
              </p>
            ) : (
              audioAssets.map((asset) => {
                const isSelected = doc.audio?.src === asset.publicUrl && isMusicEnabled;
                const isPreviewing = previewingSrc === asset.publicUrl;
                const displayTitle = asset.altText || "Lagu Pernikahan Kami";
                return (
                  <div
                    key={asset.id}
                    className={`border p-2.5 space-y-2 ${
                      isSelected
                        ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
                          {displayTitle}
                        </p>
                        <p className="font-body text-[10px] text-[var(--text-tertiary)]">
                          Audio Pribadi · {formatFileSize(asset.byteSize)}
                        </p>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteUploadedAudio(asset.id, asset.publicUrl)}
                          aria-label={`Hapus ${displayTitle}`}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-red-700 shrink-0"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSamplePreview(asset.publicUrl)}
                        aria-label={isPreviewing ? "Jeda" : "Dengar"}
                        className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs text-[var(--text-primary)]"
                      >
                        {isPreviewing ? <Pause size={13} /> : <Play size={13} />}
                        <span>{isPreviewing ? "Jeda" : "Dengar"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => handleApplyCustomAudio(asset.publicUrl, displayTitle)}
                        className={`min-h-[44px] flex-1 px-3 inline-flex items-center justify-center gap-1.5 border font-body text-xs font-medium transition-colors whitespace-nowrap ${
                          isSelected
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--text-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)]"
                        }`}
                      >
                        {isSelected && <Check size={13} />}
                        <span>{isSelected ? "Dipakai" : "Gunakan Musik"}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 4. Simple Visual Player Customizer (shown once audio is selected) */}
      {doc.audio?.src && (
        <div className="space-y-4 border-t border-[var(--border-subtle)] pt-3">
          {/* Visual Presets */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Disc3 size={13} className="text-[var(--accent)]" />
              <p className="eyebrow">Tampilan Pemutar Musik</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_CARDS.map((preset) => {
                const selected = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!canEdit}
                    aria-pressed={selected}
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`min-h-[44px] p-2 border text-left space-y-1.5 transition-colors ${
                      selected
                        ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
                    }`}
                  >
                    <PresetMiniPreview presetId={preset.id} active={selected} />
                    <div>
                      <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
                        {preset.title}
                      </p>
                      <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
                        {preset.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level 2 — Position & Synced Lyrics */}
          <InspectorCollapsible
            level={2}
            testId="music-level2-settings"
            title="Pengaturan musik lainnya"
            description="Posisi tombol musik di layar & lirik tersinkron"
          >
            <div className="space-y-2">
              <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
                Posisi di Layar Undangan
              </p>
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="min-h-[42px] flex items-center justify-center border border-dashed border-[var(--border-subtle)] font-body text-[10px] text-[var(--text-tertiary)]">
                    Layar Undangan
                  </div>
                  <button
                    type="button"
                    disabled={!canEdit}
                    aria-pressed={activePosition === "top-right"}
                    onClick={() => handleSelectPosition("top-right")}
                    className={`min-h-[42px] px-2 border font-body text-[11px] transition-colors ${
                      activePosition === "top-right"
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    Kanan Atas
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canEdit}
                    aria-pressed={activePosition === "bottom-left"}
                    onClick={() => handleSelectPosition("bottom-left")}
                    className={`min-h-[42px] px-2 border font-body text-[11px] transition-colors ${
                      activePosition === "bottom-left"
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    Kiri Bawah
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    aria-pressed={activePosition === "bottom-right"}
                    onClick={() => handleSelectPosition("bottom-right")}
                    className={`min-h-[42px] px-2 border font-body text-[11px] transition-colors ${
                      activePosition === "bottom-right"
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    Kanan Bawah
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!canEdit}
                  aria-pressed={activePosition === "floating-bar"}
                  onClick={() => handleSelectPosition("floating-bar")}
                  className={`min-h-[42px] w-full px-2 border font-body text-[11px] transition-colors ${
                    activePosition === "floating-bar"
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                      : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                  }`}
                >
                  Bar Navigasi Bawah (Bawaan)
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <label
                className={`flex items-start justify-between gap-3 min-h-[44px] ${
                  hasCuratedSyncedLyrics ? "cursor-pointer" : "opacity-75 cursor-not-allowed"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-body text-xs font-medium text-[var(--text-primary)]">
                      Tampilkan Lirik Tersinkron
                    </span>
                    {syncedLyricsEntitled ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-body text-[9px] font-medium uppercase tracking-[0.08em] text-[var(--accent)]">
                        Termasuk
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 border border-amber-300 bg-amber-50 font-body text-[9px] font-medium uppercase tracking-[0.08em] text-amber-900">
                        Premium
                      </span>
                    )}
                  </div>
                  <span className="block font-body text-[11px] text-[var(--text-tertiary)] mt-0.5 leading-relaxed">
                    {hasCuratedSyncedLyrics
                      ? syncedLyricsEntitled
                        ? "Lirik otomatis tampil selaras dengan lagu yang diputar."
                        : "Bisa dicoba di pratinjau. Publikasi dengan lirik memerlukan paket Premium."
                      : syncedLyricsEntitled
                        ? "Hanya tersedia pada lagu berlabel Lirik Tersedia di tab Pilih Lagu."
                        : "Hanya tersedia pada lagu berlabel Lirik Premium di tab Pilih Lagu."}
                  </span>
                </div>
                <input
                  type="checkbox"
                  disabled={!canEdit || !hasCuratedSyncedLyrics}
                  checked={hasCuratedSyncedLyrics && doc.features.lyricsRail}
                  onChange={(e) =>
                    onUpdateDocument((d) => ({
                      ...d,
                      features: { ...d.features, lyricsRail: e.target.checked },
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-[var(--accent)] shrink-0"
                />
              </label>
            </div>
          </InspectorCollapsible>

          {/* Level 3 — Advanced Audio Settings */}
          <InspectorCollapsible
            level={3}
            testId="music-level3-settings"
            title="Pengaturan lanjutan"
            description="Judul tampil, artis, volume, detik mulai & ulang otomatis"
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
                    Judul Lagu Tampil
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={doc.audio.title ?? ""}
                    placeholder="Musik Undangan"
                    onChange={(e) =>
                      patchAudio({ title: e.target.value || undefined }, "global:audio:title")
                    }
                    className="input-box !min-h-[36px] !py-1 !text-xs"
                  />
                </div>
                <div>
                  <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
                    Artis / Keterangan
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={doc.audio.artist ?? ""}
                    placeholder="KalaNikah"
                    onChange={(e) =>
                      patchAudio({ artist: e.target.value || undefined }, "global:audio:artist")
                    }
                    className="input-box !min-h-[36px] !py-1 !text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-body text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                    <Volume2 size={12} />
                    Volume Musik
                  </label>
                  <span className="font-body text-[11px] tabular-nums text-[var(--text-secondary)]">
                    {Math.round((doc.audio.volume ?? DEFAULT_AUDIO_CONFIG.volume) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  disabled={!canEdit}
                  min={0}
                  max={1}
                  step={0.05}
                  value={doc.audio.volume ?? DEFAULT_AUDIO_CONFIG.volume}
                  onChange={(e) =>
                    patchAudio({ volume: Number(e.target.value) }, "global:audio:volume")
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-body text-[11px] text-[var(--text-secondary)]">
                    Mulai Lagu dari Detik
                  </label>
                  <span className="font-body text-[11px] tabular-nums text-[var(--text-secondary)]">
                    {formatSecondsMmSs(doc.audio.startAtSec ?? 0)}
                  </span>
                </div>
                <input
                  type="range"
                  disabled={!canEdit}
                  min={0}
                  max={180}
                  step={1}
                  value={doc.audio.startAtSec ?? 0}
                  onChange={(e) =>
                    patchAudio({ startAtSec: Number(e.target.value) }, "global:audio:startAtSec")
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <label className="flex items-center justify-between gap-2 min-h-[36px] cursor-pointer">
                <span className="font-body text-xs text-[var(--text-primary)]">
                  Putar otomatis saat undangan dibuka
                </span>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={doc.audio.autoplayOnOpen ?? true}
                  onChange={(e) => patchAudio({ autoplayOnOpen: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>

              <label className="flex items-center justify-between gap-2 min-h-[36px] cursor-pointer">
                <span className="font-body text-xs text-[var(--text-primary)]">
                  Ulangi lagu otomatis (Loop)
                </span>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={doc.audio.loop ?? true}
                  onChange={(e) => patchAudio({ loop: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>

              <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
                Pada perangkat seluler &amp; desktop, musik otomatis dimulai saat tamu membuka
                undangan; tombol Putar akan muncul apabila browser membatasi pemutaran otomatis.
              </p>
            </div>
          </InspectorCollapsible>
        </div>
      )}
    </div>
  );
}
