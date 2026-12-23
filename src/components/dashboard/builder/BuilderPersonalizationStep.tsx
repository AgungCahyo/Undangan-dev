"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  LayoutTemplate,
  Camera,
  Check,
  Clock,
  Gamepad2,
  Menu,
  Music,
  Pause,
  Play,
  ScrollText,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import {
  claimActiveAudio,
  releaseActiveAudio,
} from "@/src/lib/audio-coordinator";
import { createDefaultSection } from "@/src/modules/editor/document-ops";
import {
  applyPlayerPresetToAudio,
  CURATED_MUSIC_LIBRARY,
  CUSTOM_AUDIO_RIGHTS_NOTICE,
  DEFAULT_AUDIO_CONFIG,
  findMusicLibraryTrackById,
  findMusicLibraryTrackBySrc,
  resolvePlayerPreset,
  type CuratedMusicTrack,
  type MusicPlayerPresetId,
} from "@/src/modules/invitations/music-library";
import { resolveTemplateDesignSystem } from "@/src/templates/registry";
import type {
  CoupleLayoutVariant,
  EventsLayoutVariant,
  InvitationDocumentV1,
  StoryLayoutVariant,
} from "@/src/modules/invitations/schema";
import {
  fetchMediaLibraryCached,
  getCachedMediaLibrary,
  prependCachedAudioAsset,
  type CachedMediaAsset,
} from "@/src/lib/media-library-cache";
import { formatIndonesianDisplayDate } from "./builder-helpers";

interface UploadedAudioAsset {
  id: string;
  storagePath: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  createdAt: string;
  publicUrl: string;
}

interface BuilderPersonalizationStepProps {
  invitationId: string;
  doc: InvitationDocumentV1;
  canEdit: boolean;
  isResellerWorkspace?: boolean;
  syncedLyricsEntitled: boolean;
  miniGameEntitled: boolean;
  photoBoothEntitled: boolean;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenTemplateGallery?: () => void;
  onOpenVisualStudio?: () => void;
}

function LayoutVariantPicker<T extends string>({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | undefined;
  disabled?: boolean;
  onChange: (next: T) => void;
}) {
  if (options.length <= 1) return null;
  const activeVal = value ?? options[0]?.value;
  return (
    <div className="space-y-2">
      <p className="font-body text-xs font-semibold text-[var(--text-primary)]">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = activeVal === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={`min-h-[40px] px-3.5 py-2 border font-body text-xs transition-colors ${
                active
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SIMPLE_PLAYER_LOOKS: ReadonlyArray<{
  id: MusicPlayerPresetId;
  label: string;
}> = [
  { id: "minimal", label: "Tombol Ringkas" },
  { id: "vinyl", label: "Piringan Vinyl" },
  { id: "editorial-card", label: "Kartu Judul" },
  { id: "bottom-bar", label: "Bar Bawah" },
];

function FeatureCardShell({
  testId,
  icon,
  title,
  description,
  tierLabel,
  isPremiumTier,
  enabled,
  disabled,
  onToggle,
  children,
}: {
  testId: string;
  icon: ReactNode;
  title: string;
  description: string;
  tierLabel: string;
  isPremiumTier?: boolean;
  enabled: boolean;
  disabled?: boolean;
  onToggle: (next: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <article
      data-testid={testId}
      className={`border bg-[var(--bg-elevated)] transition-colors ${
        enabled ? "border-[var(--text-primary)]/45" : "border-[var(--border)]"
      }`}
    >
      <div className="p-4 sm:p-5 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span
              aria-hidden="true"
              className={`hidden sm:inline-flex mt-0.5 h-9 w-9 shrink-0 items-center justify-center border ${
                enabled
                  ? "border-[var(--accent)]/50 bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-tertiary)]"
              }`}
            >
              {icon}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-xl text-[var(--text-primary)] leading-snug">
                {title}
              </h3>
              <p
                className={`font-body text-xs mt-0.5 ${
                  isPremiumTier
                    ? "font-medium text-[var(--accent)]"
                    : "text-[var(--text-tertiary)]"
                }`}
              >
                {tierLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label={`Aktifkan atau nonaktifkan ${title}`}
            data-testid={`${testId}-toggle`}
            disabled={disabled}
            onClick={() => onToggle(!enabled)}
            className={`shrink-0 min-h-[44px] min-w-[78px] px-3 inline-flex items-center justify-center gap-1.5 border font-body text-xs font-medium whitespace-nowrap transition-colors ${
              enabled
                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
            } disabled:opacity-45`}
          >
            {enabled ? (
              <>
                <Check size={13} aria-hidden="true" />
                Aktif
              </>
            ) : (
              "Nonaktif"
            )}
          </button>
        </div>

        <p className="font-body text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed sm:pl-12">
          {description}
        </p>
      </div>

      {enabled && children && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/35 px-4 sm:px-5 py-4 space-y-4 sm:pl-[4.25rem]">
          {children}
        </div>
      )}
    </article>
  );
}

export function BuilderPersonalizationStep({
  invitationId,
  doc,
  canEdit,
  isResellerWorkspace = false,
  syncedLyricsEntitled,
  miniGameEntitled,
  photoBoothEntitled,
  onUpdateDocument,
  onOpenTemplateGallery,
  onOpenVisualStudio,
}: BuilderPersonalizationStepProps) {
  const activeTemplate = resolveTemplateDesignSystem(doc);
  const coupleSection = doc.sections.find((s) => s.type === "couple");
  const eventsSection = doc.sections.find((s) => s.type === "events");
  const storySection = doc.sections.find((s) => s.type === "story");
  const hasLayoutOptions =
    (coupleSection?.type === "couple" && (activeTemplate.capabilities?.coupleLayouts?.length ?? 0) > 1) ||
    (eventsSection?.type === "events" && (activeTemplate.capabilities?.eventsLayouts?.length ?? 0) > 1) ||
    (storySection?.type === "story" && (activeTemplate.capabilities?.storyLayouts?.length ?? 0) > 1);
  const [musicSourceTab, setMusicSourceTab] = useState<"library" | "upload">(() =>
    doc.audio?.sourceType === "custom" ? "upload" : "library"
  );
  const [audioAssets, setAudioAssets] = useState<UploadedAudioAsset[]>(
    () => getCachedMediaLibrary(invitationId)?.audioAssets ?? []
  );
  const [libraryTracks, setLibraryTracks] = useState<CuratedMusicTrack[]>(
    () => getCachedMediaLibrary(invitationId)?.musicPresets ?? [...CURATED_MUSIC_LIBRARY]
  );
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewingSrc, setPreviewingSrc] = useState<string | null>(null);
  const [showExtraAudioSettings, setShowExtraAudioSettings] = useState(false);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Derived states backed cleanly by InvitationDocumentV1
  const isMusicEnabled =
    doc.features.backgroundMusic !== false && Boolean(doc.audio?.src?.trim());
  const isLyricsEnabled = doc.features.lyricsRail === true;
  const catchTheLoveSection = doc.sections.find((s) => s.type === "catch_the_love");
  const isMiniGameEnabled = Boolean(catchTheLoveSection?.visible);
  const countdownSection = doc.sections.find((s) => s.type === "countdown");
  const isCountdownEnabled = Boolean(countdownSection?.visible);
  const isPhotoBoothEnabled = doc.features.photoBooth === true;
  const isFloatingBarEnabled = doc.features.floatingBar !== false;

  const matchedCuratedTrack =
    findMusicLibraryTrackById(doc.audio?.libraryTrackId, libraryTracks) ??
    findMusicLibraryTrackBySrc(doc.audio?.src, libraryTracks);
  const hasCuratedLyricsTrack = Boolean(
    matchedCuratedTrack?.defaultLyricsSrc ||
      (doc.audio?.sourceType !== "custom" && doc.audio?.lyricsSrc)
  );
  const firstTrackWithLyrics =
    libraryTracks.find((t) => t.hasSyncedLyrics && t.defaultLyricsSrc) ??
    CURATED_MUSIC_LIBRARY[0];
  const activePlayerPreset = resolvePlayerPreset(doc.audio);

  useEffect(() => {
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
            const pubJson = (await pubRes.json()) as { tracks?: CuratedMusicTrack[] };
            if (mounted && Array.isArray(pubJson.tracks) && pubJson.tracks.length > 0) {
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
  }, [invitationId]);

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
    return () => {
      const cur = previewAudioRef.current;
      if (cur) {
        releaseActiveAudio(cur);
        cur.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const toggleSamplePreview = (src: string) => {
    if (!src) return;
    if (previewingSrc === src && previewAudioRef.current) {
      stopPreview();
      return;
    }
    stopPreview();
    const audio = new Audio(src);
    audio.volume = doc.audio?.volume ?? DEFAULT_AUDIO_CONFIG.volume;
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

  const selectCuratedTrack = (
    track: CuratedMusicTrack,
    options?: { alsoEnableLyrics?: boolean }
  ) => {
    if (!canEdit) return;
    stopPreview();
    onUpdateDocument((d) => {
      const prev = d.audio;
      const shouldEnableLyrics =
        options?.alsoEnableLyrics === true ||
        (track.hasSyncedLyrics && (syncedLyricsEntitled || d.features.lyricsRail === true));

      return {
        ...d,
        features: {
          ...d.features,
          backgroundMusic: true,
          lyricsRail: track.hasSyncedLyrics ? shouldEnableLyrics : false,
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
          autoplayOnOpen: prev?.autoplayOnOpen ?? DEFAULT_AUDIO_CONFIG.autoplayOnOpen,
          loop: prev?.loop ?? DEFAULT_AUDIO_CONFIG.loop,
          volume: prev?.volume ?? DEFAULT_AUDIO_CONFIG.volume,
          startAtSec: 0,
          playerPosition: prev?.playerPosition ?? DEFAULT_AUDIO_CONFIG.playerPosition,
          playerStyle: prev?.playerStyle ?? DEFAULT_AUDIO_CONFIG.playerStyle,
        },
      };
    });
  };

  const handleToggleMusic = (enable: boolean) => {
    if (!canEdit) return;
    stopPreview();
    if (!enable) {
      onUpdateDocument((d) => ({
        ...d,
        features: { ...d.features, backgroundMusic: false },
      }));
      return;
    }

    if (doc.audio?.src?.trim()) {
      onUpdateDocument((d) => ({
        ...d,
        features: { ...d.features, backgroundMusic: true },
      }));
      return;
    }

    const fallbackTrack = libraryTracks[1] ?? libraryTracks[0] ?? CURATED_MUSIC_LIBRARY[0]!;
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
        autoplayOnOpen: d.audio?.autoplayOnOpen ?? DEFAULT_AUDIO_CONFIG.autoplayOnOpen,
        loop: d.audio?.loop ?? DEFAULT_AUDIO_CONFIG.loop,
        volume: d.audio?.volume ?? DEFAULT_AUDIO_CONFIG.volume,
        startAtSec: 0,
        playerPosition: d.audio?.playerPosition ?? DEFAULT_AUDIO_CONFIG.playerPosition,
        playerStyle: d.audio?.playerStyle ?? DEFAULT_AUDIO_CONFIG.playerStyle,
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
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        error?: string;
        asset?: CachedMediaAsset;
      };
      if (!res.ok || !json.asset) {
        setUploadError(json.error || "Gagal mengunggah audio. Pastikan format MP3 atau M4A.");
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

  const handleToggleLyrics = (enable: boolean) => {
    if (!canEdit) return;
    onUpdateDocument((d) => {
      if (!enable) {
        return {
          ...d,
          features: { ...d.features, lyricsRail: false },
        };
      }
      // Keep current track if it supports lyrics; otherwise gently keep toggle on and guide user cleanly
      return {
        ...d,
        features: { ...d.features, lyricsRail: true },
      };
    });
  };

  const handleToggleSectionFeature = (
    type: "catch_the_love" | "countdown",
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
      if (closingIdx >= 0) {
        nextSections.splice(closingIdx, 0, created);
      } else {
        nextSections.push(created);
      }
      return { ...d, sections: nextSections };
    });
  };

  const activeFeatureSummary = [
    isMusicEnabled ? "Musik Latar" : null,
    isLyricsEnabled ? "Lirik" : null,
    isMiniGameEnabled ? "Mini Game" : null,
    isCountdownEnabled ? "Hitung Mundur" : null,
    isPhotoBoothEnabled ? "PhotoBooth" : null,
  ].filter(Boolean);

  return (
    <div className="max-w-4xl mx-auto space-y-6" data-testid="builder-personalization-step">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
            Tampilan &amp; Musik
          </h2>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Ganti desain undangan, pilih musik latar, dan atur fitur tambahan sesuai kebutuhan acara Anda.
          </p>
        </div>
        <p className="font-body text-xs text-[var(--text-tertiary)] shrink-0 tabular-nums">
          {activeFeatureSummary.length} fitur tambahan aktif
        </p>
      </div>

      {/* Desain Undangan & Tata Letak */}
      <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex mt-0.5 h-9 w-9 shrink-0 items-center justify-center border border-[var(--accent)]/50 bg-[var(--accent)]/10 text-[var(--accent)]"
            >
              <LayoutTemplate size={17} />
            </span>
            <div className="min-w-0">
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Desain undangan aktif
              </p>
              <h3 className="font-display text-xl text-[var(--text-primary)] leading-snug">
                {activeTemplate.displayName}
              </h3>
              <p className="font-body text-xs text-[var(--text-secondary)]">
                {activeTemplate.tagline} · Data dan foto tetap aman saat ganti desain.
              </p>
            </div>
          </div>
          {onOpenTemplateGallery && (
            <button
              type="button"
              onClick={onOpenTemplateGallery}
              className="min-h-[42px] px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--text-primary)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors whitespace-nowrap"
            >
              <LayoutTemplate size={14} aria-hidden="true" />
              Ganti Desain
            </button>
          )}
        </div>

        {hasLayoutOptions && (
          <details className="border-t border-[var(--border-subtle)] pt-3">
            <summary className="cursor-pointer font-body text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[36px] flex items-center">
              Atur gaya susunan mempelai, acara &amp; cerita (opsional)
            </summary>
            <div className="pt-3 space-y-4">
              {coupleSection && coupleSection.type === "couple" && (
                <LayoutVariantPicker<CoupleLayoutVariant>
                  label="Variasi Susunan Mempelai"
                  options={activeTemplate.capabilities?.coupleLayouts ?? []}
                  value={coupleSection.props.layoutVariant}
                  disabled={!canEdit}
                  onChange={(next) =>
                    onUpdateDocument((d) => ({
                      ...d,
                      sections: d.sections.map((s) =>
                        s.id === coupleSection.id && s.type === "couple"
                          ? { ...s, props: { ...s.props, layoutVariant: next } }
                          : s
                      ),
                    }))
                  }
                />
              )}
              {eventsSection && eventsSection.type === "events" && (
                <LayoutVariantPicker<EventsLayoutVariant>
                  label="Gaya Tampilan Acara"
                  options={activeTemplate.capabilities?.eventsLayouts ?? []}
                  value={eventsSection.props.layoutVariant}
                  disabled={!canEdit}
                  onChange={(next) =>
                    onUpdateDocument((d) => ({
                      ...d,
                      sections: d.sections.map((s) =>
                        s.id === eventsSection.id && s.type === "events"
                          ? { ...s, props: { ...s.props, layoutVariant: next } }
                          : s
                      ),
                    }))
                  }
                />
              )}
              {storySection && storySection.type === "story" && (
                <LayoutVariantPicker<StoryLayoutVariant>
                  label="Gaya Tampilan Cerita"
                  options={activeTemplate.capabilities?.storyLayouts ?? []}
                  value={storySection.props.layoutVariant}
                  disabled={!canEdit}
                  onChange={(next) =>
                    onUpdateDocument((d) => ({
                      ...d,
                      sections: d.sections.map((s) =>
                        s.id === storySection.id && s.type === "story"
                          ? { ...s, props: { ...s.props, layoutVariant: next } }
                          : s
                      ),
                    }))
                  }
                />
              )}
            </div>
          </details>
        )}
      </section>

      <div className="space-y-4">
        {/* 1. MUSIK LATAR (Selalu Gratis) */}
        <FeatureCardShell
          testId="personalization-music"
          icon={<Music size={17} />}
          title="Musik Latar"
          description="Putar alunan musik romantis otomatis saat tamu membuka undangan Anda."
          tierLabel="Gratis untuk semua paket"
          enabled={isMusicEnabled}
          disabled={!canEdit}
          onToggle={handleToggleMusic}
        >
          {/* Current Active Song Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Lagu terpilih saat ini
              </p>
              <p className="font-body text-sm font-semibold text-[var(--text-primary)] truncate">
                {doc.audio?.title || "Belum dipilih"}
              </p>
            </div>
            {doc.audio?.src && (
              <button
                type="button"
                onClick={() => toggleSamplePreview(doc.audio!.src)}
                className="min-h-[38px] px-3 inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
              >
                {previewingSrc === doc.audio.src ? (
                  <>
                    <Pause size={13} />
                    Berhenti
                  </>
                ) : (
                  <>
                    <Play size={13} />
                    Dengarkan
                  </>
                )}
              </button>
            )}
          </div>

          {/* Source Switcher */}
          <div className="inline-flex border border-[var(--border)] bg-[var(--bg-elevated)]">
            <button
              type="button"
              onClick={() => setMusicSourceTab("library")}
              className={`min-h-[38px] px-3.5 font-body text-xs whitespace-nowrap transition-colors ${
                musicSourceTab === "library"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Koleksi Lagu
            </button>
            <button
              type="button"
              onClick={() => setMusicSourceTab("upload")}
              className={`min-h-[38px] px-3.5 border-l border-[var(--border)] font-body text-xs whitespace-nowrap transition-colors ${
                musicSourceTab === "upload"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Unggah MP3
            </button>
          </div>

          {musicSourceTab === "library" ? (
            <div className="grid gap-2.5 sm:grid-cols-3">
              {libraryTracks.map((track) => {
                const selected =
                  doc.audio?.sourceType !== "custom" &&
                  (doc.audio?.libraryTrackId === track.id || doc.audio?.src === track.src);
                const playing = previewingSrc === track.src;

                return (
                  <div
                    key={track.id}
                    className={`border p-3 flex flex-col justify-between gap-3 bg-[var(--bg-elevated)] ${
                      selected
                        ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]/15"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <div className="space-y-1.5">
                      {track.coverUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={track.coverUrl}
                          alt=""
                          className="h-20 w-full object-cover border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
                        />
                      )}
                      <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                        {track.title}
                      </p>
                      <p className="font-body text-[11px] text-[var(--text-tertiary)] tabular-nums">
                        {track.mood} · {track.durationLabel}
                      </p>
                      {track.hasSyncedLyrics && (
                        <p className="font-body text-[11px] text-[var(--accent)] font-medium">
                          Mendukung Lirik Tersinkron
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={playing ? `Hentikan ${track.title}` : `Putar ${track.title}`}
                        onClick={() => toggleSamplePreview(track.src)}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                      >
                        {playing ? <Pause size={13} /> : <Play size={13} />}
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => selectCuratedTrack(track)}
                        className={`min-h-[36px] flex-1 px-2.5 font-body text-xs font-medium border transition-colors ${
                          selected
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                        }`}
                      >
                        {selected ? "Terpilih" : "Pilih Lagu"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                    Unggah Berkas MP3 / M4A (Maks. 15 MB)
                  </p>
                  <p className="font-body text-[11px] text-[var(--text-tertiary)]">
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
                      className="min-h-[40px] px-4 shrink-0 inline-flex items-center justify-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      <Upload size={13} />
                      {uploading ? "Mengunggah..." : "Pilih Berkas Audio"}
                    </button>
                  </>
                )}
              </div>

              {uploadError && (
                <p className="font-body text-xs text-red-700">{uploadError}</p>
              )}

              {loadingAssets ? (
                <p className="font-body text-xs text-[var(--text-tertiary)]">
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
                          className="flex items-center justify-between gap-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
                        >
                          <span className="font-body text-xs text-[var(--text-primary)] truncate">
                            {asset.altText || "Audio Unggahan"}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleSamplePreview(asset.publicUrl)}
                              className="min-h-[34px] px-2.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-[11px] text-[var(--text-primary)]"
                            >
                              {previewingSrc === asset.publicUrl ? "Stop" : "Putar"}
                            </button>
                            <button
                              type="button"
                              disabled={!canEdit}
                              onClick={() => selectCustomAudio(asset)}
                              className={`min-h-[34px] px-3 font-body text-[11px] font-medium border ${
                                active
                                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                                  : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                              }`}
                            >
                              {active ? "Terpilih" : "Gunakan"}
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

          {/* Simple Player Appearance */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
            <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
              Gaya Tombol Pemutar
            </p>
            <div className="flex flex-wrap gap-2">
              {SIMPLE_PLAYER_LOOKS.map((look) => {
                const active = activePlayerPreset === look.id;
                return (
                  <button
                    key={look.id}
                    type="button"
                    disabled={!canEdit}
                    aria-pressed={active}
                    onClick={() =>
                      onUpdateDocument((d) => ({
                        ...d,
                        audio: d.audio
                          ? applyPlayerPresetToAudio(d.audio, look.id)
                          : undefined,
                      }))
                    }
                    className={`min-h-[38px] px-3 border font-body text-xs transition-colors ${
                      active
                        ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                    }`}
                  >
                    {look.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Collapsed Playback Details (keeps non-technical couples relaxed) */}
          <div className="border-t border-[var(--border-subtle)] pt-2.5">
            <button
              type="button"
              onClick={() => setShowExtraAudioSettings((prev) => !prev)}
              className="font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
            >
              {showExtraAudioSettings
                ? "Sembunyikan pengaturan pemutaran"
                : "Atur putar otomatis & volume"}
            </button>

            {showExtraAudioSettings && doc.audio && (
              <div className="mt-3 grid gap-3 sm:grid-cols-3 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <label className="flex items-center gap-2 font-body text-xs text-[var(--text-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={doc.audio.autoplayOnOpen ?? true}
                    onChange={(e) =>
                      onUpdateDocument((d) =>
                        d.audio
                          ? {
                              ...d,
                              audio: { ...d.audio, autoplayOnOpen: e.target.checked },
                            }
                          : d
                      )
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Putar otomatis saat dibuka
                </label>
                <label className="flex items-center gap-2 font-body text-xs text-[var(--text-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={doc.audio.loop ?? true}
                    onChange={(e) =>
                      onUpdateDocument((d) =>
                        d.audio
                          ? { ...d, audio: { ...d.audio, loop: e.target.checked } }
                          : d
                      )
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Ulangi lagu terus-menerus
                </label>
                <div className="space-y-1">
                  <div className="flex justify-between font-body text-[11px] text-[var(--text-secondary)] tabular-nums">
                    <span>Volume</span>
                    <span>{Math.round((doc.audio.volume ?? 0.75) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    disabled={!canEdit}
                    value={Math.round((doc.audio.volume ?? 0.75) * 100)}
                    onChange={(e) =>
                      onUpdateDocument(
                        (d) =>
                          d.audio
                            ? {
                                ...d,
                                audio: {
                                  ...d.audio,
                                  volume: Number(e.target.value) / 100,
                                },
                              }
                            : d,
                        "personalization:audio:vol"
                      )
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
              </div>
            )}
          </div>
        </FeatureCardShell>

        {/* 2. LIRIK MUSIK TERSINKRON (Premium) */}
        <FeatureCardShell
          testId="personalization-lyrics"
          icon={<ScrollText size={17} />}
          title="Lirik Musik Tersinkron"
          description="Tampilkan lirik berjalan otomatis selaras dengan alunan musik latar pilihan Anda."
          tierLabel={
            isResellerWorkspace
              ? "Termasuk di Akun Reseller"
              : syncedLyricsEntitled
                ? "Premium · Aktif di Paket Anda"
                : "Premium"
          }
          isPremiumTier={!isResellerWorkspace}
          enabled={isLyricsEnabled}
          disabled={!canEdit}
          onToggle={handleToggleLyrics}
        >
          <div className="space-y-3">
            {!isMusicEnabled || !hasCuratedLyricsTrack ? (
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                  Lirik tersinkron otomatis tersedia pada lagu{" "}
                  <strong className="text-[var(--text-primary)]">
                    {firstTrackWithLyrics?.title || "You and Me (Acoustic Ballad)"}
                  </strong>
                  . Lagu lain atau MP3 pribadi tetap diputar tanpa lirik.
                </p>
                {canEdit && firstTrackWithLyrics && (
                  <button
                    type="button"
                    onClick={() =>
                      selectCuratedTrack(firstTrackWithLyrics, {
                        alsoEnableLyrics: true,
                      })
                    }
                    className="min-h-[38px] px-3.5 shrink-0 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 whitespace-nowrap"
                  >
                    Gunakan Lagu Dengan Lirik
                  </button>
                )}
              </div>
            ) : (
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Lirik otomatis aktif untuk lagu{" "}
                <strong className="text-[var(--text-primary)]">{doc.audio?.title}</strong> dan akan
                mengikuti ketukan musik saat tamu membuka undangan.
              </p>
            )}

            {!syncedLyricsEntitled && !isResellerWorkspace && (
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Lirik tersinkron bebas dicoba saat menyusun draft. Publikasi dengan lirik aktif
                memerlukan paket Premium (musik latar tanpa lirik tetap gratis).
              </p>
            )}
          </div>
        </FeatureCardShell>

        {/* 3. MINI GAME CATCH THE LOVE (Premium / Termasuk Reseller) */}
        <FeatureCardShell
          testId="personalization-minigame"
          icon={<Gamepad2 size={17} />}
          title="Mini Game Catch the Love"
          description="Permainan interaktif singkat di dalam undangan agar tamu terhibur sambil mendoakan Anda."
          tierLabel={
            isResellerWorkspace
              ? "Termasuk di Akun Reseller"
              : miniGameEntitled
                ? "Premium · Aktif di Paket Anda"
                : "Premium"
          }
          isPremiumTier={!isResellerWorkspace}
          enabled={isMiniGameEnabled}
          disabled={!canEdit}
          onToggle={(next) => handleToggleSectionFeature("catch_the_love", next)}
        >
          <div className="space-y-3">
            <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
              Mini game akan muncul sebelum bagian penutup undangan. Tamu dapat mengumpulkan hati
              selama 25 detik langsung dari layar HP atau desktop.
            </p>
            {!miniGameEntitled && !isResellerWorkspace && (
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Mini Game bebas dicoba di pratinjau dan memerlukan paket Premium saat undangan
                diterbitkan.
              </p>
            )}
          </div>
        </FeatureCardShell>

        {/* 4. HITUNG MUNDUR HARI H (Gratis) */}
        <FeatureCardShell
          testId="personalization-countdown"
          icon={<Clock size={17} />}
          title="Hitung Mundur Menuju Hari H"
          description="Tampilkan hitungan hari, jam, dan menit menuju tanggal pernikahan Anda."
          tierLabel="Gratis"
          enabled={isCountdownEnabled}
          disabled={!canEdit}
          onToggle={(next) => handleToggleSectionFeature("countdown", next)}
        >
          <div className="grid gap-3 sm:grid-cols-2 items-end">
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
              <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                Target tanggal utama
              </p>
              <p className="font-body text-xs font-semibold text-[var(--text-primary)] mt-0.5">
                {formatIndonesianDisplayDate(doc.wedding.date)}
              </p>
            </div>
            {countdownSection && countdownSection.type === "countdown" && (
              <div>
                <label
                  htmlFor="p-countdown-msg"
                  className="block font-body text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Pesan Saat Hari Acara Tiba
                </label>
                <input
                  id="p-countdown-msg"
                  type="text"
                  disabled={!canEdit}
                  value={countdownSection.props.pastMessage}
                  placeholder="Hari ini hari kami."
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    onUpdateDocument(
                      (d) => ({
                        ...d,
                        sections: d.sections.map((s) =>
                          s.id === countdownSection.id && s.type === "countdown"
                            ? {
                                ...s,
                                props: {
                                  ...s.props,
                                  pastMessage: nextVal.trim() ? nextVal : "Hari ini hari kami.",
                                },
                              }
                            : s
                        ),
                      }),
                      "personalization:countdown:msg"
                    );
                  }}
                  className="input-box !min-h-[42px] !text-base sm:!text-sm"
                />
              </div>
            )}
          </div>
        </FeatureCardShell>

        {/* 5. PHOTOBOOTH TAMU */}
        <FeatureCardShell
          testId="personalization-photobooth"
          icon={<Camera size={17} />}
          title="PhotoBooth Tamu"
          description="Sediakan bingkai foto digital agar tamu dapat berswafoto dan menyimpan kenangan di hari acara."
          tierLabel={photoBoothEntitled ? "Add-on Aktif" : "Add-on Belum Aktif"}
          enabled={isPhotoBoothEnabled}
          disabled={!canEdit}
          onToggle={(next) =>
            onUpdateDocument((d) => ({
              ...d,
              features: { ...d.features, photoBooth: next },
            }))
          }
        >
          <div className="space-y-2.5">
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Tombol PhotoBooth akan tersedia pada undangan agar tamu dapat mengambil foto dengan
              bingkai bertema {doc.couple.displayPair || "acara Anda"}.
            </p>
            {!photoBoothEntitled && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                <p className="font-body text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {isResellerWorkspace
                    ? "Fitur ini merupakan add-on opsional. Aktifkan dengan saldo poin reseller agar terbuka untuk tamu."
                    : "Fitur ini merupakan add-on opsional yang mengikuti masa aktif undangan. Aktifkan melalui halaman pembayaran agar terbuka untuk tamu."}
                </p>
                <Link
                  href={
                    isResellerWorkspace
                      ? "/business/dashboard?tab=points"
                      : `/dashboard/billing?invitation=${encodeURIComponent(invitationId)}`
                  }
                  className="font-body text-xs font-medium text-[var(--accent)] underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0"
                >
                  {isResellerWorkspace ? "Kelola Add-on Poin" : "Lihat Add-on"}
                </Link>
              </div>
            )}
          </div>
        </FeatureCardShell>

        {/* 6. BAR NAVIGASI BAWAH (Gratis) */}
        <FeatureCardShell
          testId="personalization-floatingbar"
          icon={<Menu size={17} />}
          title="Bar Navigasi Bawah"
          description="Bantu tamu melompat cepat ke bagian Acara, Galeri, RSVP, dan Ucapan."
          tierLabel="Gratis"
          enabled={isFloatingBarEnabled}
          disabled={!canEdit}
          onToggle={(next) =>
            onUpdateDocument((d) => ({
              ...d,
              features: { ...d.features, floatingBar: next },
            }))
          }
        >
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Navigasi ringkas akan tampil di bagian bawah layar selama tamu membaca undangan.
          </p>
        </FeatureCardShell>
      </div>

      {onOpenVisualStudio && (
        <section className="border border-dashed border-[var(--border)] bg-[var(--bg-secondary)]/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="font-body text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
              <SlidersHorizontal size={13} aria-hidden="true" />
              Mode Desain Lanjutan (Atur tata letak bebas)
            </p>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Opsional: atur font, warna, jarak antar bagian, dan urutan tampilan secara mendetail.
            </p>
          </div>
          <button
            type="button"
            data-testid="open-advanced-editor"
            onClick={onOpenVisualStudio}
            className="min-h-[42px] px-4 shrink-0 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            Buka Mode Lanjutan
          </button>
        </section>
      )}
    </div>
  );
}
