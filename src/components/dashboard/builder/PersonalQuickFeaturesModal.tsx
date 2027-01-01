"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Gamepad2,
  MailCheck,
  MessageSquareHeart,
  Music,
  Pause,
  Play,
  Upload,
  X,
} from "lucide-react";
import { acquireBodyScrollLock } from "@/src/features/photobooth/utils/scroll-lock";
import {
  claimActiveAudio,
  releaseActiveAudio,
} from "@/src/lib/audio-coordinator";
import {
  fetchMediaLibraryCached,
  getCachedMediaLibrary,
  prependCachedAudioAsset,
  type CachedMediaAsset,
} from "@/src/lib/media-library-cache";
import { createDefaultSection } from "@/src/modules/editor/document-ops";
import {
  CURATED_MUSIC_LIBRARY,
  CUSTOM_AUDIO_RIGHTS_NOTICE,
  DEFAULT_AUDIO_CONFIG,
  type CuratedMusicTrack,
} from "@/src/modules/invitations/music-library";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

interface UploadedAudioAsset {
  id: string;
  storagePath: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  createdAt: string;
  publicUrl: string;
}

interface PersonalQuickFeaturesModalProps {
  open: boolean;
  onClose: () => void;
  invitationId: string;
  doc: InvitationDocumentV1;
  canEdit: boolean;
  syncedLyricsEntitled: boolean;
  photoBoothEntitled: boolean;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
}

function SimpleToggleRow({
  testId,
  icon,
  title,
  description,
  enabled,
  disabled,
  onToggle,
}: {
  testId: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  disabled?: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div
      data-testid={testId}
      className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] p-3.5"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span
          aria-hidden="true"
          className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
            enabled
              ? "border-[var(--ws-accent)]/40 bg-[var(--ws-accent-soft)] text-[var(--accent-text)]"
              : "border-[var(--ws-border-subtle)] bg-[var(--ws-soft)] text-[var(--ws-text-muted)]"
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--ws-text)] leading-snug">
            {title}
          </p>
          <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed mt-0.5">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={`${enabled ? "Matikan" : "Aktifkan"} ${title}`}
        data-testid={`${testId}-toggle`}
        disabled={disabled}
        onClick={() => onToggle(!enabled)}
        className={`shrink-0 min-h-[44px] sm:min-h-[38px] min-w-[78px] px-3 rounded-xl inline-flex items-center justify-center gap-1 border text-xs font-semibold whitespace-nowrap transition-colors ${
          enabled
            ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
            : "border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]"
        } disabled:opacity-45`}
      >
        {enabled ? (
          <>
            <Check size={12} aria-hidden="true" />
            Aktif
          </>
        ) : (
          "Mati"
        )}
      </button>
    </div>
  );
}

export function PersonalQuickFeaturesModal({
  open,
  onClose,
  invitationId,
  doc,
  canEdit,
  syncedLyricsEntitled,
  photoBoothEntitled,
  onUpdateDocument,
}: PersonalQuickFeaturesModalProps) {
  const [musicSourceTab, setMusicSourceTab] = useState<"library" | "upload">(() =>
    doc.audio?.sourceType === "custom" ? "upload" : "library"
  );
  const [audioAssets, setAudioAssets] = useState<UploadedAudioAsset[]>(
    () => getCachedMediaLibrary(invitationId)?.audioAssets ?? []
  );
  const [libraryTracks, setLibraryTracks] = useState<CuratedMusicTrack[]>(
    () =>
      getCachedMediaLibrary(invitationId)?.musicPresets ?? [
        ...CURATED_MUSIC_LIBRARY,
      ]
  );
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewingSrc, setPreviewingSrc] = useState<string | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const isMusicEnabled =
    doc.features.backgroundMusic !== false && Boolean(doc.audio?.src?.trim());
  const isMiniGameEnabled = Boolean(
    doc.sections.find((s) => s.type === "catch_the_love")?.visible
  );
  const isRsvpEnabled = Boolean(
    doc.sections.find((s) => s.type === "rsvp")?.visible
  );
  const isWishesEnabled = Boolean(
    doc.sections.find((s) => s.type === "wishes")?.visible
  );
  const isPhotoBoothEnabled = doc.features.photoBooth === true;

  const stopPreview = () => {
    const cur = previewAudioRef.current;
    if (cur) {
      releaseActiveAudio(cur);
      cur.pause();
      previewAudioRef.current = null;
    }
    setPreviewingSrc(null);
  };

  useEffect(() => {
    if (!open) {
      const cur = previewAudioRef.current;
      if (cur) {
        releaseActiveAudio(cur);
        cur.pause();
        previewAudioRef.current = null;
      }
      return;
    }
    const releaseScrollLock = acquireBodyScrollLock();
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const rafId = requestAnimationFrame(() => closeBtnRef.current?.focus());
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      releaseScrollLock();
      const cur = previewAudioRef.current;
      if (cur) {
        releaseActiveAudio(cur);
        cur.pause();
        previewAudioRef.current = null;
      }
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    const loadAudio = async () => {
      if (!getCachedMediaLibrary(invitationId)) {
        setLoadingAssets(true);
      }
      try {
        const data = await fetchMediaLibraryCached(invitationId);
        if (mounted) {
          setAudioAssets(data.audioAssets);
          if (data.musicPresets && data.musicPresets.length > 0) {
            setLibraryTracks(data.musicPresets);
          }
        }
      } catch {
        try {
          const pubRes = await fetch("/api/music-library", { cache: "no-store" });
          if (pubRes.ok) {
            const pubJson = (await pubRes.json()) as {
              tracks?: CuratedMusicTrack[];
            };
            if (
              mounted &&
              Array.isArray(pubJson.tracks) &&
              pubJson.tracks.length > 0
            ) {
              setLibraryTracks(pubJson.tracks);
            }
          }
        } catch {
          // Silent fallback in offline/e2e preview
        }
      } finally {
        if (mounted) setLoadingAssets(false);
      }
    };
    void loadAudio();
    return () => {
      mounted = false;
    };
  }, [open, invitationId]);

  if (!open) return null;

  const toggleSamplePreview = (src: string) => {
    if (!src) return;
    if (previewingSrc === src && previewAudioRef.current) {
      stopPreview();
      return;
    }
    stopPreview();
    const audio = new Audio(src);
    audio.volume = DEFAULT_AUDIO_CONFIG.volume;
    audio.onended = () => {
      releaseActiveAudio(audio);
      if (previewAudioRef.current === audio) previewAudioRef.current = null;
      setPreviewingSrc(null);
    };
    audio.onerror = () => {
      releaseActiveAudio(audio);
      if (previewAudioRef.current === audio) previewAudioRef.current = null;
      setPreviewingSrc(null);
    };
    previewAudioRef.current = audio;
    claimActiveAudio(audio, () => {
      audio.pause();
      if (previewAudioRef.current === audio) previewAudioRef.current = null;
      setPreviewingSrc(null);
    });
    setPreviewingSrc(src);
    void audio.play().catch(() => {
      releaseActiveAudio(audio);
      if (previewAudioRef.current === audio) previewAudioRef.current = null;
      setPreviewingSrc(null);
    });
  };

  const selectCuratedTrack = (track: CuratedMusicTrack) => {
    if (!canEdit) return;
    stopPreview();
    const autoLyrics = Boolean(
      track.hasSyncedLyrics && track.defaultLyricsSrc && syncedLyricsEntitled
    );
    onUpdateDocument((d) => ({
      ...d,
      features: {
        ...d.features,
        backgroundMusic: true,
        lyricsRail: autoLyrics,
      },
      audio: {
        src: track.src,
        title: track.title,
        artist: track.artist,
        sourceType: "library",
        libraryTrackId: track.id,
        lyricsSrc: track.defaultLyricsSrc,
        lyricsText: undefined,
        licenseName: track.licenseName,
        licenseCode: track.licenseCode,
        licenseSummary: track.licenseSummary,
        usageScope: track.usageScope,
        autoplayOnOpen: DEFAULT_AUDIO_CONFIG.autoplayOnOpen,
        loop: DEFAULT_AUDIO_CONFIG.loop,
        volume: DEFAULT_AUDIO_CONFIG.volume,
        startAtSec: 0,
        playerPosition: DEFAULT_AUDIO_CONFIG.playerPosition,
        playerStyle: DEFAULT_AUDIO_CONFIG.playerStyle,
      },
    }));
  };

  const handleToggleMusic = (enable: boolean) => {
    if (!canEdit) return;
    stopPreview();
    if (!enable) {
      onUpdateDocument((d) => ({
        ...d,
        features: { ...d.features, backgroundMusic: false, lyricsRail: false },
      }));
      return;
    }
    if (doc.audio?.src?.trim()) {
      const matched = libraryTracks.find(
        (t) =>
          doc.audio?.sourceType !== "custom" &&
          (t.id === doc.audio?.libraryTrackId || t.src === doc.audio?.src)
      );
      const autoLyrics = Boolean(
        matched?.hasSyncedLyrics &&
          matched?.defaultLyricsSrc &&
          syncedLyricsEntitled
      );
      onUpdateDocument((d) => ({
        ...d,
        features: {
          ...d.features,
          backgroundMusic: true,
          lyricsRail: autoLyrics,
        },
      }));
      return;
    }
    const fallbackTrack =
      libraryTracks[1] ?? libraryTracks[0] ?? CURATED_MUSIC_LIBRARY[0]!;
    selectCuratedTrack(fallbackTrack);
  };

  const selectCustomAudio = (asset: UploadedAudioAsset) => {
    if (!canEdit) return;
    stopPreview();
    const cleanTitle =
      asset.altText?.trim().replace(/\.[a-z0-9]+$/i, "") || "Musik Pribadi";
    onUpdateDocument((d) => ({
      ...d,
      features: { ...d.features, backgroundMusic: true, lyricsRail: false },
      audio: {
        src: asset.publicUrl,
        title: cleanTitle,
        artist: d.couple.displayPair || "Audio Pribadi",
        sourceType: "custom",
        libraryTrackId: undefined,
        lyricsSrc: undefined,
        lyricsText: undefined,
        autoplayOnOpen: DEFAULT_AUDIO_CONFIG.autoplayOnOpen,
        loop: DEFAULT_AUDIO_CONFIG.loop,
        volume: DEFAULT_AUDIO_CONFIG.volume,
        startAtSec: 0,
        playerPosition: DEFAULT_AUDIO_CONFIG.playerPosition,
        playerStyle: DEFAULT_AUDIO_CONFIG.playerStyle,
      },
    }));
  };

  const handleUploadCustomFile = async (file: File | undefined) => {
    if (!file || !canEdit) return;
    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "audio");
      formData.append("altText", file.name.replace(/\.[a-z0-9]+$/i, ""));
      const res = await fetch(
        `/api/dashboard/invitations/${invitationId}/media`,
        {
          method: "POST",
          body: formData,
        }
      );
      const json = (await res.json()) as {
        error?: string;
        asset?: CachedMediaAsset;
      };
      if (!res.ok || !json.asset) {
        setUploadError(
          json.error ||
            "Gagal mengunggah audio. Pastikan format MP3 atau M4A."
        );
        return;
      }
      prependCachedAudioAsset(invitationId, json.asset);
      setAudioAssets((prev) => [json.asset!, ...prev]);
      selectCustomAudio(json.asset);
      setMusicSourceTab("upload");
    } catch {
      setUploadError("Terjadi gangguan koneksi saat mengunggah audio.");
    } finally {
      setUploading(false);
    }
  };

  const handleToggleSection = (
    type: "catch_the_love" | "rsvp" | "wishes",
    enable: boolean
  ) => {
    if (!canEdit) return;
    onUpdateDocument((d) => {
      const existing = d.sections.find((s) => s.type === type);
      if (existing) {
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === existing.id ? { ...s, visible: enable } : s
          ),
        };
      }
      if (!enable) return d;
      const created = createDefaultSection(type, d);
      const closingIdx = d.sections.findIndex((s) => s.type === "closing");
      const nextSections = [...d.sections];
      if (closingIdx >= 0) nextSections.splice(closingIdx, 0, created);
      else nextSections.push(created);
      return { ...d, sections: nextSections };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ubah lagu dan fitur undangan"
      data-testid="personal-quick-features-modal"
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center pt-[max(0.5rem,env(safe-area-inset-top))] px-0 pb-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90dvh] rounded-t-3xl sm:rounded-2xl bg-[var(--ws-canvas)] border border-[var(--ws-border)] shadow-2xl flex flex-col overflow-hidden">
        <header className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-[var(--ws-text)] leading-tight">
              Ubah lagu &amp; fitur
            </h3>
            <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5 leading-snug">
              Tampilan &amp; pemutar otomatis mengikuti desain template.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan lagu dan fitur"
            className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] hover:text-[var(--ws-text)] shrink-0"
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          <section
            data-testid="quick-feature-music"
            className="rounded-2xl border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] overflow-hidden"
          >
            <div data-coachmark-target="quick-feature-music-header" className="p-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                    isMusicEnabled
                      ? "border-[var(--ws-accent)]/40 bg-[var(--ws-accent-soft)] text-[var(--accent-text)]"
                      : "border-[var(--ws-border-subtle)] bg-[var(--ws-soft)] text-[var(--ws-text-muted)]"
                  }`}
                >
                  <Music size={15} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ws-text)] leading-snug">
                    Lagu Latar
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5 truncate">
                    {isMusicEnabled
                      ? doc.audio?.title || "Aktif"
                      : "Musik dimatikan"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isMusicEnabled}
                aria-label={`${isMusicEnabled ? "Matikan" : "Aktifkan"} Lagu Latar`}
                data-testid="quick-feature-music-toggle"
                disabled={!canEdit}
                onClick={() => handleToggleMusic(!isMusicEnabled)}
                className={`shrink-0 min-h-[44px] sm:min-h-[38px] min-w-[78px] px-3 rounded-xl inline-flex items-center justify-center gap-1 border text-xs font-semibold whitespace-nowrap transition-colors ${
                  isMusicEnabled
                    ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                    : "border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]"
                } disabled:opacity-45`}
              >
                {isMusicEnabled ? (
                  <>
                    <Check size={12} aria-hidden="true" />
                    Aktif
                  </>
                ) : (
                  "Mati"
                )}
              </button>
            </div>

            {isMusicEnabled && (
              <div className="border-t border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)]/70 p-3.5 space-y-3">
                <div className="inline-flex rounded-xl bg-[var(--ws-soft)] p-1">
                  <button
                    type="button"
                    onClick={() => setMusicSourceTab("library")}
                    className={`min-h-[44px] sm:min-h-[34px] px-3 rounded-lg text-xs transition-colors ${
                      musicSourceTab === "library"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    Koleksi Lagu
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicSourceTab("upload")}
                    className={`min-h-[44px] sm:min-h-[34px] px-3 rounded-lg text-xs transition-colors ${
                      musicSourceTab === "upload"
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    Unggah MP3
                  </button>
                </div>

                {musicSourceTab === "library" ? (
                  <div className="space-y-2">
                    {libraryTracks.map((track) => {
                      const selected =
                        doc.audio?.sourceType !== "custom" &&
                        (doc.audio?.libraryTrackId === track.id ||
                          doc.audio?.src === track.src);
                      const playing = previewingSrc === track.src;
                      return (
                        <div
                          key={track.id}
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 bg-[var(--ws-surface)] ${
                            selected
                              ? "border-[var(--ws-primary)] ring-1 ring-[var(--ws-primary)]/20"
                              : "border-[var(--ws-border-subtle)]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              aria-label={
                                playing
                                  ? `Hentikan ${track.title}`
                                  : `Putar ${track.title}`
                              }
                              onClick={() => toggleSamplePreview(track.src)}
                              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg inline-flex items-center justify-center border border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text)] shrink-0"
                            >
                              {playing ? <Pause size={13} /> : <Play size={13} />}
                            </button>
                            <div className="min-w-0">
                              <p className="text-sm sm:text-xs font-semibold text-[var(--ws-text)] truncate">
                                {track.title}
                              </p>
                              <p className="text-xs text-[var(--ws-text-muted)] truncate">
                                {track.mood} · {track.durationLabel}
                                {track.hasSyncedLyrics && syncedLyricsEntitled
                                  ? " · Lirik otomatis"
                                  : ""}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => selectCuratedTrack(track)}
                            className={`min-h-[44px] sm:min-h-[34px] px-3 rounded-lg text-xs font-semibold border shrink-0 transition-colors ${
                              selected
                                ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                                : "border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text)] hover:bg-[var(--ws-soft)]"
                            }`}
                          >
                            {selected ? "Dipakai" : "Pilih"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="rounded-xl border border-dashed border-[var(--ws-border)] bg-[var(--ws-surface)] p-3 flex flex-col gap-2.5">
                      <div>
                        <p className="text-xs font-semibold text-[var(--ws-text)]">
                          Unggah Berkas MP3 / M4A (Maks. 10 MB)
                        </p>
                        <p className="text-xs text-[var(--ws-text-muted)] mt-0.5">
                          {CUSTOM_AUDIO_RIGHTS_NOTICE}
                        </p>
                      </div>
                      {canEdit && (
                        <>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="audio/mpeg,audio/mp3,audio/mp4,audio/m4a"
                            className="hidden"
                            onChange={(e) => {
                              void handleUploadCustomFile(e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => fileInputRef.current?.click()}
                            className="ws-btn-primary !min-h-[44px] sm:!min-h-[38px] !px-3.5 !text-xs self-start disabled:opacity-50"
                          >
                            <Upload size={13} />
                            {uploading ? "Mengunggah..." : "Pilih Berkas Audio"}
                          </button>
                        </>
                      )}
                    </div>

                    {uploadError && (
                      <p className="text-xs text-red-700">{uploadError}</p>
                    )}

                    {loadingAssets ? (
                      <p className="text-xs text-[var(--ws-text-muted)]">
                        Memuat audio yang sudah diunggah...
                      </p>
                    ) : (
                      audioAssets.length > 0 && (
                        <div className="space-y-1.5">
                          {audioAssets.map((asset) => {
                            const active = doc.audio?.src === asset.publicUrl;
                            return (
                              <div
                                key={asset.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-3 py-2"
                              >
                                <span className="text-xs text-[var(--ws-text)] truncate">
                                  {asset.altText || "Audio Unggahan"}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleSamplePreview(asset.publicUrl)
                                    }
                                    className="min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-canvas)] text-xs text-[var(--ws-text)]"
                                  >
                                    {previewingSrc === asset.publicUrl
                                      ? "Stop"
                                      : "Putar"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canEdit}
                                    onClick={() => selectCustomAudio(asset)}
                                    className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 rounded-lg text-xs font-semibold border ${
                                      active
                                        ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                                        : "border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text)]"
                                    }`}
                                  >
                                    {active ? "Dipakai" : "Pakai"}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          <SimpleToggleRow
            testId="quick-feature-rsvp"
            icon={<MailCheck size={15} />}
            title="RSVP"
            description="Formulir konfirmasi kehadiran tamu langsung di undangan."
            enabled={isRsvpEnabled}
            disabled={!canEdit}
            onToggle={(next) => handleToggleSection("rsvp", next)}
          />

          <SimpleToggleRow
            testId="quick-feature-wishes"
            icon={<MessageSquareHeart size={15} />}
            title="Ucapan & Doa"
            description="Kolom pesan dan doa dari tamu yang bisa Anda moderasi."
            enabled={isWishesEnabled}
            disabled={!canEdit}
            onToggle={(next) => handleToggleSection("wishes", next)}
          />

          <SimpleToggleRow
            testId="quick-feature-minigame"
            icon={<Gamepad2 size={15} />}
            title="Mini Game"
            description="Permainan singkat Catch the Love sebelum bagian penutup."
            enabled={isMiniGameEnabled}
            disabled={!canEdit}
            onToggle={(next) => handleToggleSection("catch_the_love", next)}
          />

          {photoBoothEntitled && (
            <SimpleToggleRow
              testId="quick-feature-photobooth"
              icon={<Camera size={15} />}
              title="PhotoBooth"
              description="Aktifkan bilik foto interaktif untuk tamu di undangan Anda."
              enabled={isPhotoBoothEnabled}
              disabled={!canEdit}
              onToggle={(next) =>
                onUpdateDocument((d) => ({
                  ...d,
                  features: { ...d.features, photoBooth: next },
                }))
              }
            />
          )}
        </div>

        <footer className="shrink-0 px-4 sm:px-5 py-3 border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] flex justify-end pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="ws-btn-primary !min-h-[44px] !px-5 !text-sm sm:!text-xs w-full sm:w-auto"
          >
            Selesai
          </button>
        </footer>
      </div>
    </div>
  );
}
