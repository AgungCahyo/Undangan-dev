"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Disc3,
  Edit3,
  ListMusic,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  claimActiveAudio,
  releaseActiveAudio,
} from "@/src/lib/audio-coordinator";
import { getErrorMessage } from "@/src/lib/errors";
import type { StructuredLyricLine } from "@/src/lib/lrc-parser";
import {
  formatSecondsMmSs,
  MUSIC_CATEGORY_FILTERS,
} from "@/src/modules/invitations/music-library";
import type {
  AdminMusicTrackRecord,
  MusicLyricsStatus,
  MusicTrackStatus,
} from "@/src/modules/music/music-types";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
} from "@/src/lib/motion";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";
import { LyricsSyncStudio } from "./LyricsSyncStudio";

export interface MusicLibraryAdminAdapter {
  listTracks: () => Promise<{ tracks: AdminMusicTrackRecord[]; schemaReady: boolean }>;
  createTrack: (formData: FormData) => Promise<AdminMusicTrackRecord>;
  updateTrack: (
    trackId: string,
    payload: Record<string, unknown> | FormData
  ) => Promise<AdminMusicTrackRecord>;
  deleteTrack: (trackId: string) => Promise<void>;
}

const DEFAULT_ADAPTER: MusicLibraryAdminAdapter = {
  async listTracks() {
    const res = await fetch("/api/platform-admin/music", { cache: "no-store" });
    const json = (await res.json().catch(() => ({}))) as {
      tracks?: AdminMusicTrackRecord[];
      schemaReady?: boolean;
      error?: string;
    };
    if (!res.ok) throw new Error(json.error || "Gagal memuat Music Library.");
    return {
      tracks: Array.isArray(json.tracks) ? json.tracks : [],
      schemaReady: Boolean(json.schemaReady),
    };
  },
  async createTrack(formData) {
    const res = await fetch("/api/platform-admin/music", {
      method: "POST",
      body: formData,
    });
    const json = (await res.json().catch(() => ({}))) as {
      track?: AdminMusicTrackRecord;
      error?: string;
    };
    if (!res.ok || !json.track) {
      throw new Error(json.error || "Gagal mengunggah lagu baru.");
    }
    return json.track;
  },
  async updateTrack(trackId, payload) {
    const isForm = payload instanceof FormData;
    const res = await fetch(`/api/platform-admin/music/${trackId}`, {
      method: "PATCH",
      ...(isForm
        ? { body: payload }
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      track?: AdminMusicTrackRecord;
      error?: string;
    };
    if (!res.ok || !json.track) {
      throw new Error(json.error || "Gagal menyimpan perubahan lagu.");
    }
    return json.track;
  },
  async deleteTrack(trackId) {
    const res = await fetch(`/api/platform-admin/music/${trackId}`, {
      method: "DELETE",
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(json.error || "Gagal menghapus lagu.");
    }
  },
};

const TRACK_STATUS_TONE: Record<MusicTrackStatus, StatusTone> = {
  published: "success",
  draft: "warning",
  inactive: "neutral",
};

const TRACK_STATUS_LABEL: Record<MusicTrackStatus, string> = {
  published: "Terbit",
  draft: "Draft",
  inactive: "Nonaktif",
};

const LYRICS_STATUS_TONE: Record<MusicLyricsStatus, StatusTone> = {
  published: "success",
  draft: "warning",
  none: "neutral",
};

const LYRICS_STATUS_LABEL: Record<MusicLyricsStatus, string> = {
  published: "Lirik Terbit",
  draft: "Draft Lirik",
  none: "Tanpa Lirik",
};

const EDITABLE_CATEGORIES = MUSIC_CATEGORY_FILTERS.filter(
  (c) => c.id !== "all" && c.id !== "with-lyrics"
);

function detectAudioFileDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const cleanUp = () => {
      URL.revokeObjectURL(objectUrl);
    };
    audio.onloadedmetadata = () => {
      const sec = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      cleanUp();
      resolve(Number(sec.toFixed(2)));
    };
    audio.onerror = () => {
      cleanUp();
      resolve(0);
    };
    audio.src = objectUrl;
  });
}

interface TrackFormState {
  mode: "create" | "edit";
  trackId?: string;
  title: string;
  artist: string;
  description: string;
  categories: string[];
  mood: string;
  language: string;
  durationSeconds: number;
  status: MusicTrackStatus;
  audioFile: File | null;
  coverFile: File | null;
  existingCoverUrl: string | null;
  removeCover: boolean;
  initialLyrics: string;
}

const EMPTY_FORM: TrackFormState = {
  mode: "create",
  title: "",
  artist: "",
  description: "",
  categories: ["romantic"],
  mood: "",
  language: "Indonesia",
  durationSeconds: 0,
  status: "draft",
  audioFile: null,
  coverFile: null,
  existingCoverUrl: null,
  removeCover: false,
  initialLyrics: "",
};

export function MusicLibraryAdminTab({
  adapter = DEFAULT_ADAPTER,
}: {
  adapter?: MusicLibraryAdminAdapter;
}) {
  const prefersReduced = useReducedMotion();
  const [tracks, setTracks] = useState<AdminMusicTrackRecord[]>([]);
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MusicTrackStatus>("all");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [formModal, setFormModal] = useState<TrackFormState | null>(null);
  const [syncTrackId, setSyncTrackId] = useState<string | null>(null);
  const [confirmDeleteTrack, setConfirmDeleteTrack] = useState<AdminMusicTrackRecord | null>(null);
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const loadTracks = async () => {
    setLoading(true);
    try {
      const res = await adapter.listTracks();
      setTracks(res.tracks);
      setSchemaReady(res.schemaReady);
    } catch (err) {
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal memuat perpustakaan musik."),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adapter
      .listTracks()
      .then((res) => {
        if (!active) return;
        setTracks(res.tracks);
        setSchemaReady(res.schemaReady);
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({
          kind: "err",
          text: getErrorMessage(err, "Gagal memuat perpustakaan musik."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (previewAudioRef.current) {
        releaseActiveAudio(previewAudioRef.current);
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      releaseActiveAudio(previewAudioRef.current);
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewTrackId(null);
  };

  const togglePreviewTrack = (track: AdminMusicTrackRecord) => {
    if (previewTrackId === track.id && previewAudioRef.current) {
      stopPreview();
      return;
    }
    stopPreview();
    const audio = new Audio(track.audioUrl);
    audio.volume = 0.75;
    audio.onended = () => {
      releaseActiveAudio(audio);
      if (previewAudioRef.current === audio) previewAudioRef.current = null;
      setPreviewTrackId(null);
    };
    audio.onerror = () => {
      releaseActiveAudio(audio);
      if (previewAudioRef.current === audio) previewAudioRef.current = null;
      setPreviewTrackId(null);
      setFeedback({ kind: "err", text: `Gagal memutar pratinjau audio "${track.title}".` });
    };
    previewAudioRef.current = audio;
    claimActiveAudio(audio, () => {
      audio.pause();
      if (previewAudioRef.current === audio) previewAudioRef.current = null;
      setPreviewTrackId(null);
    });
    setPreviewTrackId(track.id);
    void audio.play().catch(() => {
      releaseActiveAudio(audio);
      setPreviewTrackId(null);
    });
  };

  const openCreateModal = () => {
    stopPreview();
    setFormModal({ ...EMPTY_FORM });
  };

  const openEditModal = (track: AdminMusicTrackRecord) => {
    stopPreview();
    setFormModal({
      mode: "edit",
      trackId: track.id,
      title: track.title,
      artist: track.artist,
      description: track.description,
      categories: track.categories.filter((c) => c !== "with-lyrics" && c !== "all"),
      mood: track.mood,
      language: track.language,
      durationSeconds: track.durationSeconds,
      status: track.status,
      audioFile: null,
      coverFile: null,
      existingCoverUrl: track.coverUrl,
      removeCover: false,
      initialLyrics: "",
    });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formModal) return;

    if (!formModal.title.trim() || !formModal.artist.trim()) {
      setFeedback({ kind: "err", text: "Judul lagu dan nama artis wajib diisi." });
      return;
    }

    if (formModal.mode === "create" && !formModal.audioFile) {
      setFeedback({ kind: "err", text: "Pilih berkas audio MP3, M4A, WAV, atau OGG." });
      return;
    }

    setBusyId("form-submit");
    setFeedback(null);

    try {
      if (formModal.mode === "create") {
        const fd = new FormData();
        fd.append("title", formModal.title.trim());
        fd.append("artist", formModal.artist.trim());
        fd.append("description", formModal.description.trim());
        fd.append("categories", JSON.stringify(formModal.categories));
        fd.append("mood", formModal.mood.trim());
        fd.append("language", formModal.language.trim() || "Indonesia");
        fd.append("durationSeconds", String(formModal.durationSeconds));
        fd.append("status", formModal.status);
        if (formModal.audioFile) fd.append("audioFile", formModal.audioFile);
        if (formModal.coverFile) fd.append("coverFile", formModal.coverFile);
        if (formModal.initialLyrics.trim()) {
          fd.append("initialLyrics", formModal.initialLyrics.trim());
        }

        const created = await adapter.createTrack(fd);
        setTracks((prev) => [created, ...prev]);
        setFormModal(null);
        setFeedback({
          kind: "ok",
          text: `Lagu "${created.title}" berhasil diunggah ke Music Library.`,
        });
      } else if (formModal.trackId) {
        const hasBinary =
          Boolean(formModal.audioFile) ||
          Boolean(formModal.coverFile) ||
          formModal.removeCover;

        let updated: AdminMusicTrackRecord;
        if (hasBinary) {
          const fd = new FormData();
          fd.append("title", formModal.title.trim());
          fd.append("artist", formModal.artist.trim());
          fd.append("description", formModal.description.trim());
          fd.append("categories", JSON.stringify(formModal.categories));
          fd.append("mood", formModal.mood.trim());
          fd.append("language", formModal.language.trim() || "Indonesia");
          fd.append("durationSeconds", String(formModal.durationSeconds));
          fd.append("status", formModal.status);
          if (formModal.audioFile) fd.append("audioFile", formModal.audioFile);
          if (formModal.coverFile) fd.append("coverFile", formModal.coverFile);
          if (formModal.removeCover) fd.append("removeCover", "true");
          updated = await adapter.updateTrack(formModal.trackId, fd);
        } else {
          updated = await adapter.updateTrack(formModal.trackId, {
            title: formModal.title.trim(),
            artist: formModal.artist.trim(),
            description: formModal.description.trim(),
            categories: formModal.categories,
            mood: formModal.mood.trim(),
            language: formModal.language.trim() || "Indonesia",
            durationSeconds: formModal.durationSeconds,
            status: formModal.status,
          });
        }

        setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setFormModal(null);
        setFeedback({
          kind: "ok",
          text: formModal.audioFile
            ? `Audio & metadata "${updated.title}" diperbarui tanpa menghapus lirik.`
            : `Metadata "${updated.title}" berhasil diperbarui.`,
        });
      }
    } catch (err) {
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal menyimpan lagu."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleTrackStatus = async (track: AdminMusicTrackRecord) => {
    const nextStatus: MusicTrackStatus = track.status === "published" ? "inactive" : "published";
    setBusyId(track.id);
    setFeedback(null);
    try {
      const updated = await adapter.updateTrack(track.id, { status: nextStatus });
      setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setFeedback({
        kind: "ok",
        text:
          nextStatus === "published"
            ? `Lagu "${updated.title}" kini aktif di editor undangan.`
            : `Lagu "${updated.title}" dinonaktifkan dari pilihan baru.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal mengubah status lagu."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveLyrics = async (payload: {
    trackId: string;
    lyricsLines: StructuredLyricLine[];
    lyricsLrc: string;
    lyricsStatus: MusicLyricsStatus;
    durationSeconds?: number;
  }) => {
    setBusyId(payload.trackId);
    try {
      const updated = await adapter.updateTrack(payload.trackId, {
        lyricsLines: payload.lyricsLines,
        lyricsLrc: payload.lyricsLrc,
        lyricsStatus: payload.lyricsStatus,
        ...(payload.durationSeconds !== undefined
          ? { durationSeconds: payload.durationSeconds }
          : {}),
      });
      setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteTrack) return;
    const target = confirmDeleteTrack;
    setConfirmDeleteTrack(null);
    setBusyId(target.id);
    setFeedback(null);
    try {
      await adapter.deleteTrack(target.id);
      setTracks((prev) => prev.filter((t) => t.id !== target.id));
      if (syncTrackId === target.id) setSyncTrackId(null);
      setFeedback({
        kind: "ok",
        text: `Lagu "${target.title}" berhasil dihapus.`,
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: getErrorMessage(err, "Gagal menghapus lagu."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredTracks = tracks.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (!query) return true;
    return (
      t.title.toLowerCase().includes(query) ||
      t.artist.toLowerCase().includes(query) ||
      t.language.toLowerCase().includes(query) ||
      t.categoryLabel.toLowerCase().includes(query)
    );
  });

  const activeSyncTrack = syncTrackId
    ? tracks.find((t) => t.id === syncTrackId) ?? null
    : null;

  return (
    <section className="space-y-5" data-testid="admin-music-library">
      {!schemaReady && (
        <InlineFeedback
          kind="info"
          message="Tabel public.music_tracks (migrasi 042) belum aktif di database. Menampilkan katalog bawaan dalam mode pratinjau."
        />
      )}

      {feedback && (
        <InlineFeedback
          kind={feedback.kind === "ok" ? "success" : "error"}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Active Lyrics Synchronization Studio Panel */}
      {activeSyncTrack && (
        <LyricsSyncStudio
          key={activeSyncTrack.id}
          track={activeSyncTrack}
          busy={busyId === activeSyncTrack.id}
          onSaveLyrics={handleSaveLyrics}
          onClose={() => setSyncTrackId(null)}
        />
      )}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul lagu, artis, kategori, bahasa..."
            className="input-box flex-1 sm:max-w-xs"
          />
          <select
            aria-label="Filter status lagu"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | MusicTrackStatus)}
            className="input-box !w-auto min-w-[140px]"
          >
            <option value="all">Semua Status</option>
            <option value="published">Terbit</option>
            <option value="draft">Draft</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadTracks()}
            className="min-h-[44px] sm:min-h-[40px] px-3 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Segarkan
          </button>
          <button
            type="button"
            data-testid="admin-music-add-btn"
            onClick={openCreateModal}
            className="min-h-[44px] sm:min-h-[40px] px-4 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus size={14} />
            Unggah Lagu Baru
          </button>
        </div>
      </div>

      {/* Upload / Edit Form Drawer */}
      <AnimatePresence initial={false}>
        {formModal ? (
          <motion.form
            key={formModal.mode === "create" ? "create" : `edit-${formModal.title}`}
            initial={{ opacity: 0, y: prefersReduced ? 0 : -10 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: prefersReduced
                ? MOTION_REDUCED_TRANSITION
                : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis },
            }}
            exit={{
              opacity: 0,
              y: prefersReduced ? 0 : -8,
              transition: prefersReduced
                ? MOTION_REDUCED_TRANSITION
                : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
            }}
            onSubmit={(e) => void handleSubmitForm(e)}
            data-testid="admin-music-form"
            className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-4"
          >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">
                {formModal.mode === "create" ? "Unggah Lagu Baru" : "Edit Metadata & Audio"}
              </p>
              <h3 className="font-display text-xl text-[var(--text-primary)]">
                {formModal.mode === "create"
                  ? "Tambah ke Perpustakaan Musik KalaNikah"
                  : formModal.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFormModal(null)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              aria-label="Tutup form"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-body text-xs font-medium mb-1">
                Judul Lagu <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={formModal.title}
                onChange={(e) =>
                  setFormModal((p) => (p ? { ...p, title: e.target.value } : p))
                }
                placeholder="Contoh: Janji Suci Akustik"
                className="input-box"
              />
            </div>

            <div>
              <label className="block font-body text-xs font-medium mb-1">
                Nama Artis / Komposer <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={formModal.artist}
                onChange={(e) =>
                  setFormModal((p) => (p ? { ...p, artist: e.target.value } : p))
                }
                placeholder="Contoh: KalaNikah Acoustic"
                className="input-box"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-body text-xs font-medium mb-1">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                value={formModal.description}
                onChange={(e) =>
                  setFormModal((p) => (p ? { ...p, description: e.target.value } : p))
                }
                placeholder="Ceritakan nuansa lagu dan momen undangan yang cocok..."
                className="input-box"
              />
            </div>

            <div>
              <label className="block font-body text-xs font-medium mb-1">
                Bahasa Lagu
              </label>
              <input
                type="text"
                value={formModal.language}
                onChange={(e) =>
                  setFormModal((p) => (p ? { ...p, language: e.target.value } : p))
                }
                placeholder="Indonesia / Inggris / Instrumental"
                className="input-box"
              />
            </div>

            <div>
              <label className="block font-body text-xs font-medium mb-1">
                Nuansa / Mood
              </label>
              <input
                type="text"
                value={formModal.mood}
                onChange={(e) =>
                  setFormModal((p) => (p ? { ...p, mood: e.target.value } : p))
                }
                placeholder="Romantis · Piano & Strings"
                className="input-box"
              />
            </div>

            <div>
              <label className="block font-body text-xs font-medium mb-1.5">
                Kategori Musik
              </label>
              <div className="flex flex-wrap gap-2">
                {EDITABLE_CATEGORIES.map((cat) => {
                  const checked = formModal.categories.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border font-body text-xs cursor-pointer ${
                        checked
                          ? "border-[var(--text-primary)] bg-[var(--bg-secondary)] font-medium"
                          : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setFormModal((prev) => {
                            if (!prev) return prev;
                            const nextCats = e.target.checked
                              ? [...prev.categories, cat.id]
                              : prev.categories.filter((c) => c !== cat.id);
                            return { ...prev, categories: nextCats };
                          });
                        }}
                        className="accent-[var(--accent)]"
                      />
                      {cat.label}
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-body text-xs font-medium mb-1">
                Status Publikasi Lagu
              </label>
              <select
                value={formModal.status}
                onChange={(e) =>
                  setFormModal((p) =>
                    p ? { ...p, status: e.target.value as MusicTrackStatus } : p
                  )
                }
                className="input-box"
              >
                <option value="draft">Draft (Belum tampil di editor)</option>
                <option value="published">Terbit (Tersedia untuk pengguna)</option>
                <option value="inactive">Nonaktif (Disembunyikan untuk undangan baru)</option>
              </select>
            </div>

            {/* Audio File Upload / Replacement */}
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5 space-y-2">
              <label className="block font-body text-xs font-medium text-[var(--text-primary)]">
                {formModal.mode === "create"
                  ? "File Audio (MP3, M4A, WAV, OGG · Maks. 15 MB) *"
                  : "Ganti File Audio (Opsional · Lirik Tetap Terjaga)"}
              </label>
              <input
                type="file"
                accept=".mp3,.m4a,.wav,.ogg,audio/mpeg,audio/mp4,audio/wav,audio/ogg"
                onChange={async (e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (!file) return;
                  const detectedSec = await detectAudioFileDuration(file);
                  setFormModal((p) =>
                    p
                      ? {
                          ...p,
                          audioFile: file,
                          title: p.title || file.name.replace(/\.[^.]+$/, ""),
                          durationSeconds: detectedSec > 0 ? detectedSec : p.durationSeconds,
                        }
                      : p
                  );
                }}
                className="block w-full font-body text-xs text-[var(--text-secondary)]"
              />
              <p className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                Durasi terdeteksi:{" "}
                {formModal.durationSeconds > 0
                  ? `${formatSecondsMmSs(formModal.durationSeconds)} (${formModal.durationSeconds} dtk)`
                  : "Menunggu file audio"}
              </p>
            </div>

            {/* Cover Image Upload */}
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5 space-y-2">
              <label className="block font-body text-xs font-medium text-[var(--text-primary)]">
                Cover Lagu (JPEG, PNG, WEBP · Opsional)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setFormModal((p) =>
                    p ? { ...p, coverFile: file, removeCover: false } : p
                  );
                }}
                className="block w-full font-body text-xs text-[var(--text-secondary)]"
              />
              {formModal.existingCoverUrl && !formModal.removeCover && !formModal.coverFile && (
                <button
                  type="button"
                  onClick={() =>
                    setFormModal((p) => (p ? { ...p, removeCover: true } : p))
                  }
                  className="font-body text-xs text-red-700 hover:underline"
                >
                  Hapus cover saat ini
                </button>
              )}
            </div>

            {formModal.mode === "create" && (
              <div className="sm:col-span-2">
                <label className="block font-body text-xs font-medium mb-1">
                  Lirik Awal (Opsional · bisa disinkronkan di Studio Lirik setelah disimpan)
                </label>
                <textarea
                  rows={3}
                  value={formModal.initialLyrics}
                  onChange={(e) =>
                    setFormModal((p) => (p ? { ...p, initialLyrics: e.target.value } : p))
                  }
                  placeholder="Tempel teks lirik atau .lrc jika sudah tersedia..."
                  className="input-box"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              onClick={() => setFormModal(null)}
              className="min-h-[44px] sm:min-h-[38px] px-4 border border-[var(--border)] font-body text-xs"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busyId === "form-submit"}
              className="min-h-[44px] sm:min-h-[38px] px-5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Upload size={13} />
              {busyId === "form-submit"
                ? "Menyimpan..."
                : formModal.mode === "create"
                  ? "Simpan & Unggah"
                  : "Simpan Perubahan"}
            </button>
          </div>
        </motion.form>
        ) : null}
      </AnimatePresence>

      {/* Track Catalog Table */}
      {loading ? (
        <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-10 text-center font-body text-sm text-[var(--text-secondary)]">
          Memuat Music Library...
        </div>
      ) : filteredTracks.length === 0 ? (
        <EmptyState
          eyebrow="Music Library"
          title="Belum ada lagu yang cocok"
          description="Unggah lagu pernikahan resmi pertama Anda atau sesuaikan kata kunci pencarian."
        />
      ) : (
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto shadow-[0_8px_24px_-16px_rgba(32,20,18,0.18)]">
          <table className="w-full text-left font-body text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="px-3.5 py-3 font-medium">Lagu &amp; Artis</th>
                <th className="px-3 py-3 font-medium">Kategori</th>
                <th className="px-3 py-3 font-medium">Durasi</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Lirik</th>
                <th className="px-3 py-3 font-medium text-right">Dipakai</th>
                <th className="px-3.5 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredTracks.map((track) => {
                const isPreviewing = previewTrackId === track.id;
                const showCover =
                  Boolean(track.coverUrl) && !brokenCoverIds[track.id];

                return (
                  <tr key={track.id} className="hover:bg-[var(--bg-secondary)]/35">
                    <td className="px-3.5 py-3">
                      <div className="flex items-center gap-2.5 min-w-[180px]">
                        <button
                          type="button"
                          onClick={() => togglePreviewTrack(track)}
                          aria-label={
                            isPreviewing
                              ? `Hentikan ${track.title}`
                              : `Putar pratinjau ${track.title}`
                          }
                          className="relative h-10 w-10 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] flex items-center justify-center overflow-hidden"
                        >
                          {showCover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={track.coverUrl!}
                              alt=""
                              onError={() =>
                                setBrokenCoverIds((prev) => ({
                                  ...prev,
                                  [track.id]: true,
                                }))
                              }
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Disc3 size={16} className="text-[var(--text-tertiary)]" />
                          )}
                          <span className="absolute inset-0 bg-black/35 text-white flex items-center justify-center opacity-85 hover:opacity-100">
                            {isPreviewing ? <Pause size={13} /> : <Play size={13} />}
                          </span>
                        </button>
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--text-primary)] truncate max-w-[190px]">
                            {track.title}
                          </p>
                          <p className="text-xs text-[var(--text-tertiary)] truncate max-w-[190px]">
                            {track.artist}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap text-xs text-[var(--text-secondary)]">
                      <div>{track.categoryLabel}</div>
                      <div className="text-xs text-[var(--text-tertiary)]">{track.language}</div>
                    </td>

                    <td className="px-3 py-3 font-mono text-xs tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                      {track.durationLabel}
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusText
                        tone={TRACK_STATUS_TONE[track.status]}
                        label={TRACK_STATUS_LABEL[track.status]}
                      />
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusText
                        tone={LYRICS_STATUS_TONE[track.lyricsStatus]}
                        label={LYRICS_STATUS_LABEL[track.lyricsStatus]}
                      />
                    </td>

                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                      {track.usageCount}
                    </td>

                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid={`open-sync-studio-${track.id}`}
                          onClick={() => {
                            stopPreview();
                            setSyncTrackId(track.id);
                          }}
                          className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-2.5 inline-flex items-center gap-1"
                        >
                          <ListMusic size={12} />
                          Lirik
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(track)}
                          className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-2.5 inline-flex items-center gap-1"
                        >
                          <Edit3 size={12} />
                          Ubah
                        </button>
                        <button
                          type="button"
                          disabled={busyId === track.id}
                          onClick={() => void handleToggleTrackStatus(track)}
                          className="btn-editorial-sm !min-h-[44px] sm:!min-h-[34px] !py-1 !px-2.5"
                        >
                          {track.status === "published" ? "Nonaktifkan" : "Terbitkan"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === track.id}
                          onClick={() => setConfirmDeleteTrack(track)}
                          aria-label={`Hapus ${track.title}`}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] px-2 rounded-full inline-flex items-center justify-center border border-[var(--border)] text-[var(--text-tertiary)] hover:text-red-700 hover:border-red-300 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteTrack !== null}
        title={`Hapus "${confirmDeleteTrack?.title ?? ""}"?`}
        description={
          confirmDeleteTrack && confirmDeleteTrack.usageCount > 0
            ? `Lagu ini sedang digunakan oleh ${confirmDeleteTrack.usageCount} undangan. Penghapusan akan ditolak otomatis agar undangan aktif tetap aman. Pertimbangkan menonaktifkannya.`
            : "File audio, cover, dan data lirik akan dihapus permanen dari Music Library."
        }
        confirmLabel="Hapus Lagu"
        destructive
        busy={busyId !== null}
        onCancel={() => setConfirmDeleteTrack(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </section>
  );
}
