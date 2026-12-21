"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Disc3,
  ExternalLink,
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
  CURATED_MUSIC_LIBRARY,
  CUSTOM_AUDIO_RIGHTS_NOTICE,
  filterCuratedMusicTracks,
  findMusicLibraryTrackById,
  findMusicLibraryTrackBySrc,
  formatSecondsMmSs,
} from "@/src/modules/invitations/music-library";
import type {
  AudioPlayerPosition,
  AudioPlayerStyle,
  InvitationDocumentV1,
} from "@/src/modules/invitations/schema";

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
  musicEntitled: boolean;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
}

type MusicSourceTab = "library" | "upload";
type LibraryFilter = "all" | "with-lyrics" | "instrumental";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MusicStudioPanel({
  invitationId,
  document: doc,
  canEdit,
  musicEntitled,
  onUpdateDocument,
}: MusicStudioPanelProps) {
  const [sourceTab, setSourceTab] = useState<MusicSourceTab>(() =>
    doc.audio?.sourceType === "custom" ? "upload" : "library"
  );
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>("all");
  const [audioAssets, setAudioAssets] = useState<UploadedAudioAsset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [previewingSrc, setPreviewingSrc] = useState<string | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isMusicEnabled = doc.features.backgroundMusic !== false && Boolean(doc.audio?.src?.trim());
  const matchedTrack =
    findMusicLibraryTrackById(doc.audio?.libraryTrackId) ??
    findMusicLibraryTrackBySrc(doc.audio?.src);
  const hasCuratedSyncedLyrics = Boolean(
    matchedTrack?.defaultLyricsSrc || (doc.audio?.sourceType !== "custom" && doc.audio?.lyricsSrc)
  );
  const filteredLibraryTracks = filterCuratedMusicTracks(libraryFilter);

  useEffect(() => {
    let active = true;
    const loadAssets = async () => {
      setLoadingAssets(true);
      try {
        const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as { audioAssets?: UploadedAudioAsset[] };
        if (active && Array.isArray(json.audioAssets)) {
          setAudioAssets(json.audioAssets);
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

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const toggleSamplePreview = (src: string) => {
    if (!src) return;
    if (previewingSrc === src && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewingSrc(null);
      return;
    }

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }

    const audio = new Audio(src);
    audio.volume = doc.audio?.volume ?? 0.75;
    audio.onended = () => setPreviewingSrc(null);
    audio.onerror = () => setPreviewingSrc(null);
    previewAudioRef.current = audio;
    setPreviewingSrc(src);
    void audio.play().catch(() => setPreviewingSrc(null));
  };

  const patchAudio = (
    patch: Partial<NonNullable<InvitationDocumentV1["audio"]>>,
    coalesceKey?: string
  ) => {
    onUpdateDocument((prev) => {
      const current = prev.audio ?? {
        src: CURATED_MUSIC_LIBRARY[0]!.src,
        sourceType: "library" as const,
        libraryTrackId: CURATED_MUSIC_LIBRARY[0]!.id,
        title: CURATED_MUSIC_LIBRARY[0]!.title,
        artist: CURATED_MUSIC_LIBRARY[0]!.artist,
        volume: 0.75,
        startAtSec: 0,
        loop: true,
        autoplayOnOpen: true,
        playerPosition: "floating-bar" as const,
        playerStyle: "minimal" as const,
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
    onUpdateDocument((prev) => {
      if (!enabled) {
        return {
          ...prev,
          features: { ...prev.features, backgroundMusic: false },
        };
      }
      const nextAudio = prev.audio?.src?.trim()
        ? prev.audio
        : {
            src: CURATED_MUSIC_LIBRARY[0]!.src,
            sourceType: "library" as const,
            libraryTrackId: CURATED_MUSIC_LIBRARY[0]!.id,
            title: CURATED_MUSIC_LIBRARY[0]!.title,
            artist: CURATED_MUSIC_LIBRARY[0]!.artist,
            volume: 0.75,
            startAtSec: 0,
            loop: true,
            autoplayOnOpen: true,
            playerPosition: "floating-bar" as const,
            playerStyle: "minimal" as const,
          };
      return {
        ...prev,
        features: { ...prev.features, backgroundMusic: true },
        audio: nextAudio,
      };
    });
  };

  const handleSelectLibraryTrack = (track: (typeof CURATED_MUSIC_LIBRARY)[number]) => {
    onUpdateDocument((prev) => ({
      ...prev,
      features: {
        ...prev.features,
        backgroundMusic: true,
        lyricsRail: Boolean(track.defaultLyricsSrc),
      },
      audio: {
        volume: prev.audio?.volume ?? 0.75,
        startAtSec: 0,
        loop: prev.audio?.loop ?? true,
        autoplayOnOpen: prev.audio?.autoplayOnOpen ?? true,
        playerPosition: prev.audio?.playerPosition ?? "floating-bar",
        playerStyle: prev.audio?.playerStyle ?? "minimal",
        ...prev.audio,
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

  const handleUploadAudioFile = async (file: File) => {
    if (!canEdit || !musicEntitled || uploading) return;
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
      setAudioAssets((prev) => [uploaded, ...prev]);
      onUpdateDocument((prev) => ({
        ...prev,
        features: { ...prev.features, backgroundMusic: true, lyricsRail: false },
        audio: {
          volume: prev.audio?.volume ?? 0.75,
          startAtSec: 0,
          loop: prev.audio?.loop ?? true,
          autoplayOnOpen: prev.audio?.autoplayOnOpen ?? true,
          playerPosition: prev.audio?.playerPosition ?? "floating-bar",
          playerStyle: prev.audio?.playerStyle ?? "minimal",
          ...prev.audio,
          src: uploaded.publicUrl,
          sourceType: "custom",
          libraryTrackId: undefined,
          lyricsSrc: undefined,
          lyricsText: undefined,
          title: uploaded.altText || file.name.replace(/\.[^.]+$/, ""),
          artist: "Audio Pribadi",
        },
      }));
      setUploadSuccess(`Berhasil mengunggah "${uploaded.altText || file.name}".`);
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
      // ignore
    }
  };

  return (
    <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Music size={13} className="text-[var(--accent)] shrink-0" />
          <p className="eyebrow text-[var(--accent)] truncate">Musik Latar & Lirik</p>
        </div>
        <span className="font-body text-[10px] font-medium uppercase tracking-[0.12em] text-amber-800 shrink-0">
          Premium
        </span>
      </div>

      {!musicEntitled && (
        <div className="border border-amber-300 bg-amber-50/90 p-2.5 space-y-1.5">
          <div className="flex items-start gap-2">
            <Sparkles size={13} className="text-amber-700 mt-0.5 shrink-0" />
            <p className="font-body text-[11px] text-amber-950 leading-relaxed">
              <strong>Pratinjau Bebas, Terbit dengan Premium.</strong> Anda dapat memilih lagu,
              mengatur pemutar, dan mengujinya di pratinjau. Publikasi dengan musik aktif atau
              unggah audio pribadi memerlukan paket Premium.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pl-5">
            <Link
              href="/dashboard/billing"
              className="inline-flex items-center gap-1 font-body text-[11px] font-medium text-amber-900 underline underline-offset-4 hover:text-amber-950 whitespace-nowrap"
            >
              Lihat Paket Premium
              <ExternalLink size={11} />
            </Link>
          </div>
        </div>
      )}

      {/* Non-destructive Master Enable/Disable Switch */}
      <label className="flex items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 cursor-pointer">
        <div className="min-w-0">
          <span className="block font-body text-xs font-medium text-[var(--text-primary)]">
            Aktifkan Musik Latar
          </span>
          <span className="block font-body text-[10px] text-[var(--text-tertiary)]">
            {isMusicEnabled
              ? doc.audio?.title || matchedTrack?.title || "Audio aktif"
              : doc.audio?.src
                ? "Dinonaktifkan sementara · Pengaturan tetap tersimpan"
                : "Belum ada musik dipilih"}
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

      {/* Source Tabs */}
      <div className="grid grid-cols-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
        {(
          [
            ["library", "Koleksi KalaNikah"],
            ["upload", "Unggah Audio Sendiri"],
          ] as const
        ).map(([key, label], idx) => (
          <button
            key={key}
            type="button"
            onClick={() => setSourceTab(key)}
            className={`py-1.5 font-body text-[10px] transition-colors whitespace-nowrap ${
              idx > 0 ? "border-l border-[var(--border-subtle)]" : ""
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

      {/* Tab 1: Curated KalaNikah Playlist (Music + Pre-Synced Lyrics) */}
      {sourceTab === "library" && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
              Pilih musik &amp; lirik tersinkron yang sudah disiapkan tim KalaNikah—langsung
              siap pakai tanpa perlu sinkronisasi manual.
            </p>
            <div className="inline-flex border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
              {(
                [
                  ["all", "Semua"],
                  ["with-lyrics", "Dengan Lirik"],
                  ["instrumental", "Instrumental"],
                ] as const
              ).map(([filterKey, filterLabel], idx) => (
                <button
                  key={filterKey}
                  type="button"
                  onClick={() => setLibraryFilter(filterKey)}
                  className={`px-2 py-1 font-body text-[10px] whitespace-nowrap transition-colors ${
                    idx > 0 ? "border-l border-[var(--border-subtle)]" : ""
                  } ${
                    libraryFilter === filterKey
                      ? "bg-[var(--bg-secondary)] text-[var(--text-primary)] font-medium"
                      : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {filterLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {filteredLibraryTracks.map((track) => {
              const isSelected = doc.audio?.src === track.src;
              const isPreviewing = previewingSrc === track.src;
              return (
                <div
                  key={track.id}
                  className={`border p-2.5 space-y-1.5 transition-colors ${
                    isSelected
                      ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
                          {track.title}
                        </p>
                        {track.hasSyncedLyrics && (
                          <span className="font-body text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--accent)]">
                            · Lirik Tersinkron
                          </span>
                        )}
                      </div>
                      <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
                        {track.mood} · {track.durationLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSamplePreview(track.src)}
                        aria-label={isPreviewing ? `Jeda ${track.title}` : `Dengar ${track.title}`}
                        className="h-7 w-7 inline-flex items-center justify-center border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)]"
                      >
                        {isPreviewing ? <Pause size={12} /> : <Play size={12} />}
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => handleSelectLibraryTrack(track)}
                        className={`h-7 px-2.5 font-body text-[10px] font-medium border transition-colors whitespace-nowrap ${
                          isSelected
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                        }`}
                      >
                        {isSelected ? "Terpilih" : "Pilih"}
                      </button>
                    </div>
                  </div>
                  <p className="font-body text-[10px] text-[var(--text-secondary)]">
                    {track.lyricsNote}
                  </p>
                  <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed flex items-start gap-1">
                    <ShieldCheck size={11} className="shrink-0 mt-0.5 text-[var(--accent)]" />
                    <span>
                      <strong>{track.licenseName}:</strong> {track.usageScope}
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Custom Audio Upload (Background audio only, no manual lyric sync) */}
      {sourceTab === "upload" && (
        <div className="space-y-2.5">
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 space-y-2">
            <p className="font-body text-[10px] text-[var(--text-secondary)] leading-relaxed">
              Unggah berkas <strong>MP3, M4A, WAV, atau OGG</strong> (maks. 10 MB) sebagai musik
              latar pribadi. Audio unggahan pribadi tidak memakai lirik tersinkron — pilih dari{" "}
              <strong>Koleksi KalaNikah</strong> bila menginginkan lirik berjalan otomatis.{" "}
              {CUSTOM_AUDIO_RIGHTS_NOTICE}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.m4a,.wav,.ogg,audio/mpeg,audio/mp4,audio/wav,audio/ogg"
              disabled={!canEdit || !musicEntitled || uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadAudioFile(f);
              }}
              className="hidden"
            />

            {musicEntitled ? (
              <button
                type="button"
                disabled={!canEdit || uploading}
                onClick={() => fileInputRef.current?.click()}
                className="btn-editorial-sm w-full"
              >
                <Upload size={12} />
                {uploading ? "Mengunggah audio..." : "Pilih & Unggah Berkas Audio"}
              </button>
            ) : (
              <div className="border border-dashed border-amber-300 bg-amber-50 p-2 text-center space-y-1">
                <p className="font-body text-[11px] text-amber-900">
                  Unggah audio pribadi tersedia pada paket <strong>Premium</strong>.
                </p>
                <Link
                  href="/dashboard/billing"
                  className="inline-flex items-center gap-1 font-body text-[11px] font-medium text-amber-950 underline"
                >
                  Tingkatkan ke Premium
                </Link>
              </div>
            )}

            {uploadError && (
              <p role="alert" className="font-body text-[11px] text-red-700">
                {uploadError}
              </p>
            )}
            {uploadSuccess && (
              <p role="status" className="font-body text-[11px] text-emerald-800">
                {uploadSuccess}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="eyebrow">Audio Terunggah ({audioAssets.length})</p>
            {loadingAssets ? (
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Memuat daftar audio...
              </p>
            ) : audioAssets.length === 0 ? (
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Belum ada audio kustom yang diunggah untuk undangan ini.
              </p>
            ) : (
              audioAssets.map((asset) => {
                const isSelected = doc.audio?.src === asset.publicUrl;
                const isPreviewing = previewingSrc === asset.publicUrl;
                const displayTitle = asset.altText || "Audio Kustom";
                return (
                  <div
                    key={asset.id}
                    className={`border p-2 flex items-center justify-between gap-2 ${
                      isSelected
                        ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
                        {displayTitle}
                      </p>
                      <p className="font-body text-[10px] text-[var(--text-tertiary)]">
                        {formatFileSize(asset.byteSize)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSamplePreview(asset.publicUrl)}
                        aria-label={isPreviewing ? "Jeda" : "Putar pratinjau"}
                        className="h-7 w-7 inline-flex items-center justify-center border border-[var(--border)] bg-[var(--bg-elevated)]"
                      >
                        {isPreviewing ? <Pause size={12} /> : <Play size={12} />}
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => {
                          onUpdateDocument((prev) => ({
                            ...prev,
                            features: { ...prev.features, backgroundMusic: true, lyricsRail: false },
                            audio: {
                              volume: prev.audio?.volume ?? 0.75,
                              startAtSec: 0,
                              loop: prev.audio?.loop ?? true,
                              autoplayOnOpen: prev.audio?.autoplayOnOpen ?? true,
                              playerPosition: prev.audio?.playerPosition ?? "floating-bar",
                              playerStyle: prev.audio?.playerStyle ?? "minimal",
                              ...prev.audio,
                              src: asset.publicUrl,
                              sourceType: "custom",
                              libraryTrackId: undefined,
                              lyricsSrc: undefined,
                              lyricsText: undefined,
                              title: displayTitle,
                              artist: "Audio Pribadi",
                            },
                          }));
                        }}
                        className="h-7 px-2 font-body text-[10px] border border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--text-primary)]"
                      >
                        {isSelected ? "Aktif" : "Pakai"}
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteUploadedAudio(asset.id, asset.publicUrl)}
                          aria-label={`Hapus ${displayTitle}`}
                          className="h-7 w-7 inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-red-700"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {doc.audio?.sourceType === "custom" && doc.audio?.src && (
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 space-y-2">
              <p className="eyebrow">Label Lagu Tampil</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                    Judul Lagu
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={doc.audio.title ?? ""}
                    placeholder="Lagu Pernikahan Kami"
                    onChange={(e) =>
                      patchAudio({ title: e.target.value || undefined }, "global:audio:title")
                    }
                    className="input-box !min-h-[30px] !py-1 !text-xs"
                  />
                </div>
                <div>
                  <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                    Artis / Keterangan
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={doc.audio.artist ?? ""}
                    placeholder="Audio Pribadi"
                    onChange={(e) =>
                      patchAudio({ artist: e.target.value || undefined }, "global:audio:artist")
                    }
                    className="input-box !min-h-[30px] !py-1 !text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Playback & Player Widget Customization */}
      {doc.audio?.src && (
        <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
          <div className="flex items-center gap-1.5">
            <Disc3 size={12} className="text-[var(--accent)]" />
            <p className="eyebrow">Pemutaran & Tampilan Pemutar</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] flex items-center gap-1">
                <Volume2 size={11} />
                Volume
              </label>
              <span className="font-body text-[10px] tabular-nums text-[var(--text-secondary)]">
                {Math.round((doc.audio.volume ?? 0.75) * 100)}%
              </span>
            </div>
            <input
              type="range"
              disabled={!canEdit}
              min={0}
              max={1}
              step={0.05}
              value={doc.audio.volume ?? 0.75}
              onChange={(e) =>
                patchAudio({ volume: Number(e.target.value) }, "global:audio:volume")
              }
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
                Mulai Lagu dari Detik
              </label>
              <span className="font-body text-[10px] tabular-nums text-[var(--text-secondary)]">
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

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                Tampilan Pemutar
              </label>
              <select
                disabled={!canEdit}
                value={doc.audio.playerStyle ?? "minimal"}
                onChange={(e) =>
                  patchAudio({ playerStyle: e.target.value as AudioPlayerStyle })
                }
                className="input-box !min-h-[32px] !py-1 !text-[11px]"
              >
                <option value="minimal">Ringkas (Minimal)</option>
                <option value="vinyl">Piringan Vinyl</option>
                <option value="editorial-card">Kartu Editorial</option>
                <option value="hidden">Hanya di Bar Bawah</option>
              </select>
            </div>
            <div>
              <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                Posisi Pemutar
              </label>
              <select
                disabled={!canEdit}
                value={doc.audio.playerPosition ?? "floating-bar"}
                onChange={(e) =>
                  patchAudio({ playerPosition: e.target.value as AudioPlayerPosition })
                }
                className="input-box !min-h-[32px] !py-1 !text-[11px]"
              >
                <option value="floating-bar">Bar Navigasi Bawah</option>
                <option value="bottom-left">Sudut Kiri Bawah</option>
                <option value="bottom-right">Sudut Kanan Bawah</option>
                <option value="top-right">Sudut Kanan Atas</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-[var(--border-subtle)]">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="font-body text-[11px] text-[var(--text-primary)]">
                Putar otomatis saat undangan dibuka
              </span>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={doc.audio.autoplayOnOpen ?? true}
                onChange={(e) => patchAudio({ autoplayOnOpen: e.target.checked })}
                className="h-3.5 w-3.5 accent-[var(--accent)]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="font-body text-[11px] text-[var(--text-primary)]">
                Putar berulang (Loop)
              </span>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={doc.audio.loop ?? true}
                onChange={(e) => patchAudio({ loop: e.target.checked })}
                className="h-3.5 w-3.5 accent-[var(--accent)]"
              />
            </label>
            <label
              className={`flex items-start justify-between gap-2 ${
                hasCuratedSyncedLyrics ? "cursor-pointer" : "opacity-75 cursor-not-allowed"
              }`}
            >
              <div>
                <span className="block font-body text-[11px] text-[var(--text-primary)]">
                  Tampilkan Lirik Berjalan (Lyrics Rail)
                </span>
                <span className="block font-body text-[10px] text-[var(--text-tertiary)]">
                  {hasCuratedSyncedLyrics
                    ? "Lirik tersinkron telah disiapkan oleh KalaNikah untuk lagu ini."
                    : "Tersedia otomatis untuk lagu berlabel Lirik Tersinkron di Koleksi KalaNikah."}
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
                className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)] shrink-0"
              />
            </label>
          </div>
          <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
            Di browser HP/desktop, pemutaran otomatis dimulai saat tamu mengetuk tombol pembuka
            undangan; jika diblokir oleh pengaturan browser, tombol Putar muncul otomatis.
          </p>
        </div>
      )}
    </div>
  );
}
