"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Combine,
  Copy,
  Download,
  FileText,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import {
  claimActiveAudio,
  releaseActiveAudio,
} from "@/src/lib/audio-coordinator";
import {
  createLyricLineId,
  formatLrcTimestamp,
  formatPlainTimestamp,
  parseLrcTimestamp,
  parsePlainOrLrcToStructuredLines,
  serializeStructuredLyricsToLrc,
  validateSyncedLyrics,
  type StructuredLyricLine,
} from "@/src/lib/lrc-parser";
import type {
  AdminMusicTrackRecord,
  MusicLyricsStatus,
} from "@/src/modules/music/music-types";
import { InlineFeedback, StatusText } from "@/src/components/ui/primitives";

interface LyricsSyncStudioProps {
  track: AdminMusicTrackRecord;
  busy?: boolean;
  onSaveLyrics: (payload: {
    trackId: string;
    lyricsLines: StructuredLyricLine[];
    lyricsLrc: string;
    lyricsStatus: MusicLyricsStatus;
    durationSeconds?: number;
  }) => Promise<void>;
  onClose: () => void;
}

type StudioSubTab = "sync" | "text" | "lrc";

const SPEED_OPTIONS = [0.75, 1, 1.25] as const;

export function LyricsSyncStudio({
  track,
  busy = false,
  onSaveLyrics,
  onClose,
}: LyricsSyncStudioProps) {
  const initialLines = useMemo(() => {
    if (track.lyricsLines.length > 0) {
      return track.lyricsLines.map((l) => ({ ...l }));
    }
    if (track.lyricsLrc.trim()) {
      return parsePlainOrLrcToStructuredLines(track.lyricsLrc);
    }
    return [];
  }, [track.lyricsLines, track.lyricsLrc]);

  const [lines, setLines] = useState<StructuredLyricLine[]>(initialLines);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [subTab, setSubTab] = useState<StudioSubTab>(() =>
    initialLines.length === 0 ? "text" : "sync"
  );
  const [rawTextDraft, setRawTextDraft] = useState<string>(() =>
    initialLines.map((l) => l.text).join("\n")
  );
  const [editingTimeIndex, setEditingTimeIndex] = useState<number | null>(null);
  const [timeInputValue, setTimeInputValue] = useState("");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(track.durationSeconds || 0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<(typeof SPEED_OPTIONS)[number]>(1);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [copiedLrc, setCopiedLrc] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync real HTMLAudioElement state exclusively via DOM events (zero setInterval drift)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(Number(audio.duration.toFixed(2)));
      }
    };
    const handlePlay = () => {
      claimActiveAudio(audio, () => audio.pause());
      setIsPlaying(true);
    };
    const handlePause = () => {
      releaseActiveAudio(audio);
      setIsPlaying(false);
    };
    const handleEnded = () => {
      releaseActiveAudio(audio);
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("seeked", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);

    return () => {
      releaseActiveAudio(audio);
      audio.pause();
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("seeked", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [track.audioUrl]);

  // Decode audio peaks cleanly using Web Audio API for crisp waveform visualization
  useEffect(() => {
    let cancelled = false;
    if (!track.audioUrl || typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const decodeWaveform = async () => {
      try {
        const res = await fetch(track.audioUrl);
        if (!res.ok) return;
        const arrBuf = await res.arrayBuffer();
        const ctx = new AudioCtx();
        try {
          const decoded = await ctx.decodeAudioData(arrBuf);
          const channel = decoded.getChannelData(0);
          const buckets = 96;
          const blockSize = Math.max(1, Math.floor(channel.length / buckets));
          const computed: number[] = [];
          for (let i = 0; i < buckets; i++) {
            const start = i * blockSize;
            const end = Math.min(channel.length, start + blockSize);
            let max = 0;
            for (let j = start; j < end; j++) {
              const abs = Math.abs(channel[j] ?? 0);
              if (abs > max) max = abs;
            }
            computed.push(Math.max(0.08, Math.min(1, max)));
          }
          if (!cancelled) {
            setPeaks(computed);
          }
        } finally {
          await ctx.close().catch(() => undefined);
        }
      } catch {
        // Fallback linear scrubber stays active automatically
      }
    };

    void decodeWaveform();
    return () => {
      cancelled = true;
    };
  }, [track.audioUrl]);

  // Paint waveform canvas on progress/peaks update
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas || !peaks || peaks.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 640;
    const height = canvas.clientHeight || 64;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
    const barGap = 2;
    const barWidth = Math.max(2, (width - barGap * (peaks.length - 1)) / peaks.length);
    const centerY = height / 2;

    for (let i = 0; i < peaks.length; i++) {
      const ratio = i / peaks.length;
      const amp = peaks[i] ?? 0.2;
      const barH = Math.max(4, amp * (height - 10));
      const x = i * (barWidth + barGap);
      ctx.fillStyle = ratio <= progress ? "#5e503f" : "#d6cec3";
      ctx.fillRect(x, centerY - barH / 2, barWidth, barH);
    }

    // Playhead cursor
    const playheadX = Math.max(1, Math.min(width - 2, progress * width));
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(playheadX, 0, 2, height);
  }, [peaks, currentTime, duration]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().catch(() => {
        setFeedback({
          kind: "err",
          text: "Browser menunda pemutaran audio. Klik Putar sekali lagi.",
        });
      });
    } else {
      audio.pause();
    }
  };

  const seekTo = (nextSec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxD = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
    const clamped = Math.max(0, maxD > 0 ? Math.min(maxD, nextSec) : nextSec);
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const seekBy = (deltaSec: number) => {
    const audio = audioRef.current;
    const base = audio ? audio.currentTime : currentTime;
    seekTo(base + deltaSec);
  };

  const handleCycleRate = (rate: (typeof SPEED_OPTIONS)[number]) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const safeSelectedIndex =
    lines.length === 0 ? -1 : Math.max(0, Math.min(selectedIndex, lines.length - 1));

  // Core Sync Action: record current audio time into selected row and advance cursor
  const stampLineAtIndex = (index: number, advanceNext: boolean) => {
    if (index < 0 || index >= lines.length) return;
    const nowTime = Number(
      (audioRef.current ? audioRef.current.currentTime : currentTime).toFixed(2)
    );
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, timeSec: nowTime } : line))
    );
    if (advanceNext && index + 1 < lines.length) {
      setSelectedIndex(index + 1);
    }
  };

  const nudgeLineTimestamp = (index: number, deltaSec: number) => {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        const base = line.timeSec ?? 0;
        const next = Math.max(
          0,
          duration > 0 ? Math.min(duration, Number((base + deltaSec).toFixed(2))) : Number((base + deltaSec).toFixed(2))
        );
        return { ...line, timeSec: next };
      })
    );
  };

  const clearLineTimestamp = (index: number) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, timeSec: null } : line))
    );
  };

  const updateLineText = (index: number, text: string) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, text } : line)));
  };

  const insertLineAfter = (index: number) => {
    const newId = createLyricLineId(lines.length);
    setLines((prev) => {
      const next = [...prev];
      const pos = index < 0 ? next.length : index + 1;
      next.splice(pos, 0, { id: newId, text: "Baris lirik baru...", timeSec: null });
      return next;
    });
    setSelectedIndex(index < 0 ? 0 : index + 1);
  };

  const deleteLineAt = (index: number) => {
    setLines((prev) => prev.filter((_, i) => i !== index));
    setSelectedIndex((prevIdx) => Math.max(0, Math.min(prevIdx, lines.length - 2)));
  };

  const mergeWithNextLine = (index: number) => {
    if (index < 0 || index + 1 >= lines.length) return;
    setLines((prev) => {
      const cur = prev[index];
      const nxt = prev[index + 1];
      if (!cur || !nxt) return prev;
      const mergedText = `${cur.text.trim()} ${nxt.text.trim()}`.trim();
      const mergedTime = cur.timeSec ?? nxt.timeSec;
      return prev
        .map((item, i) =>
          i === index ? { ...item, text: mergedText, timeSec: mergedTime } : item
        )
        .filter((_, i) => i !== index + 1);
    });
  };

  // Keyboard shortcuts strictly active when focus is not inside text inputs/textareas
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (subTab !== "sync") return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "t" || e.key === "T" || e.key === "Enter") {
        if (safeSelectedIndex >= 0) {
          e.preventDefault();
          stampLineAtIndex(safeSelectedIndex, true);
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(lines.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekBy(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekBy(1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const applyRawTextToLines = () => {
    const parsed = parsePlainOrLrcToStructuredLines(rawTextDraft);
    if (parsed.length === 0) {
      setFeedback({
        kind: "err",
        text: "Masukkan minimal satu baris teks lirik.",
      });
      return;
    }

    // Preserve timestamps if imported text didn't carry timestamps and line index matches
    const merged = parsed.map((row, idx) => {
      if (row.timeSec !== null) return row;
      const old = lines[idx];
      if (old && old.timeSec !== null) {
        return { ...row, timeSec: old.timeSec };
      }
      return row;
    });

    setLines(merged);
    setSelectedIndex(0);
    setSubTab("sync");
    setFeedback({
      kind: "ok",
      text: `${merged.length} baris lirik siap disinkronkan.`,
    });
  };

  const draftValidation = useMemo(
    () =>
      validateSyncedLyrics(lines, {
        durationSeconds: duration,
        requireAllTimestamps: false,
      }),
    [lines, duration]
  );

  const publishValidation = useMemo(
    () =>
      validateSyncedLyrics(lines, {
        durationSeconds: duration,
        requireAllTimestamps: true,
      }),
    [lines, duration]
  );

  const generatedLrc = useMemo(
    () => serializeStructuredLyricsToLrc(lines, { title: track.title, artist: track.artist }),
    [lines, track.title, track.artist]
  );

  // Live active lyric line synced directly to audio currentTime
  const activePreviewIndex = useMemo(() => {
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i]?.timeSec;
      if (t !== null && t !== undefined && t <= currentTime) {
        idx = i;
      }
    }
    return idx;
  }, [lines, currentTime]);

  const handlePersist = async (targetLyricsStatus: MusicLyricsStatus) => {
    setFeedback(null);
    if (targetLyricsStatus === "published" && !publishValidation.valid) {
      setFeedback({
        kind: "err",
        text: publishValidation.errors[0] ?? "Periksa urutan timestamp sebelum menerbitkan lirik.",
      });
      return;
    }
    if (targetLyricsStatus === "draft" && !draftValidation.valid) {
      setFeedback({
        kind: "err",
        text: draftValidation.errors[0] ?? "Ada timestamp yang tidak valid.",
      });
      return;
    }

    try {
      await onSaveLyrics({
        trackId: track.id,
        lyricsLines: lines,
        lyricsLrc: generatedLrc,
        lyricsStatus: targetLyricsStatus,
        durationSeconds: duration > 0 ? duration : undefined,
      });
      setFeedback({
        kind: "ok",
        text:
          targetLyricsStatus === "published"
            ? "Lirik tersinkron berhasil diterbitkan."
            : targetLyricsStatus === "none"
              ? "Lirik dinonaktifkan dari lagu ini."
              : "Draft lirik dan timestamp disimpan.",
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan lirik.",
      });
    }
  };

  return (
    <div
      data-testid="lyrics-sync-studio"
      className="border border-[var(--border)] bg-[var(--bg-elevated)] space-y-5 p-4 sm:p-6"
    >
      {/* Hidden Real Audio Element */}
      <audio ref={audioRef} src={track.audioUrl} preload="metadata" className="hidden" />

      {/* Studio Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              Studio Sinkronisasi Lirik
            </span>
            <StatusText
              tone={
                track.lyricsStatus === "published"
                  ? "success"
                  : track.lyricsStatus === "draft"
                    ? "warning"
                    : "neutral"
              }
              label={
                track.lyricsStatus === "published"
                  ? "Lirik Terbit"
                  : track.lyricsStatus === "draft"
                    ? "Draft Lirik"
                    : "Belum Ada Lirik"
              }
            />
          </div>
          <h3 className="font-display text-2xl text-[var(--text-primary)] truncate">
            {track.title}
          </h3>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            {track.artist} · {track.language} · Durasi{" "}
            <span className="font-mono tabular-nums">
              {formatPlainTimestamp(duration || track.durationSeconds)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[var(--border)] px-3 py-2 font-body text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-primary)]"
        >
          <X size={14} />
          Tutup Studio
        </button>
      </div>

      {feedback && (
        <InlineFeedback
          kind={feedback.kind === "ok" ? "success" : "error"}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Waveform + Audio Transport Deck (Reused & Upgraded from LyricsTester) */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              data-testid="sync-current-timestamp"
              className="font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]"
            >
              {formatLrcTimestamp(currentTime, 2)}
            </span>
            <span className="font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
              / {formatLrcTimestamp(duration, 2)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SPEED_OPTIONS.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => handleCycleRate(rate)}
                className={`px-2 py-1 border font-mono text-[11px] tabular-nums transition-colors ${
                  playbackRate === rate
                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        {/* Waveform canvas (click anywhere to seek) */}
        {peaks && (
          <div className="relative">
            <canvas
              ref={waveformCanvasRef}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                if (duration > 0) seekTo(ratio * duration);
              }}
              aria-label="Waveform audio — klik untuk melompat ke detik tertentu"
              className="w-full h-16 cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-primary)]"
            />
          </div>
        )}

        {/* Range Scrubber (always present for keyboard & automated testing) */}
        <input
          type="range"
          aria-label="Penggeser waktu audio"
          min={0}
          max={duration > 0 ? duration : 100}
          step={0.05}
          value={currentTime}
          onChange={(e) => seekTo(parseFloat(e.target.value))}
          className="w-full h-2 bg-[var(--border)] appearance-none cursor-pointer accent-[var(--accent)]"
        />

        {/* Transport Controls (-5s, -1s, Play/Pause, +1s, +5s) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => seekBy(-5)}
              className="min-h-[38px] px-3 border border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)] font-mono text-xs inline-flex items-center gap-1"
            >
              <RotateCcw size={13} />
              -5s
            </button>
            <button
              type="button"
              onClick={() => seekBy(-1)}
              className="min-h-[38px] px-3 border border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)] font-mono text-xs inline-flex items-center gap-1"
            >
              <RotateCcw size={13} />
              -1s
            </button>
            <button
              type="button"
              data-testid="sync-play-toggle"
              onClick={togglePlay}
              className="min-h-[38px] px-5 bg-[var(--text-primary)] text-[var(--bg-primary)] hover:opacity-90 font-body text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              {isPlaying ? "Jeda Audio" : "Putar Audio"}
            </button>
            <button
              type="button"
              onClick={() => seekBy(1)}
              className="min-h-[38px] px-3 border border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)] font-mono text-xs inline-flex items-center gap-1"
            >
              +1s
              <RotateCw size={13} />
            </button>
            <button
              type="button"
              onClick={() => seekBy(5)}
              className="min-h-[38px] px-3 border border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--text-primary)] font-mono text-xs inline-flex items-center gap-1"
            >
              +5s
              <RotateCw size={13} />
            </button>
          </div>

          <span className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
            {publishValidation.timedCount} / {publishValidation.totalCount} baris tersinkron
          </span>
        </div>
      </div>

      {/* Main Split Workspace: Line Sync Editor + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 Columns: Sub-tabs + Line Controls */}
        <div className="lg:col-span-7 space-y-3">
          {/* Sub-tab switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["sync", "Sinkronisasi Baris"],
                  ["text", "Input / Edit Teks Lirik"],
                  ["lrc", "Format .LRC"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === "text") {
                      setRawTextDraft(lines.map((l) => l.text).join("\n"));
                    }
                    setSubTab(key);
                  }}
                  className={`px-3 py-1.5 border font-body text-xs whitespace-nowrap transition-colors ${
                    subTab === key
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                      : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {subTab === "sync" && (
              <button
                type="button"
                onClick={() => insertLineAfter(safeSelectedIndex)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)] whitespace-nowrap"
              >
                <Plus size={13} />
                Tambah Baris
              </button>
            )}
          </div>

          {/* SUBTAB 1: SYNC TIMELINE TABLE */}
          {subTab === "sync" && (
            <div className="space-y-3">
              {/* Primary Action Bar + Keyboard Shortcut Hint */}
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="sync-stamp-button"
                    disabled={safeSelectedIndex < 0}
                    onClick={() => stampLineAtIndex(safeSelectedIndex, true)}
                    className="min-h-[40px] px-4 bg-[var(--accent)] text-white font-body text-xs font-medium hover:opacity-90 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Wand2 size={14} />
                    Rekam Waktu Baris #{safeSelectedIndex >= 0 ? safeSelectedIndex + 1 : 0} &amp; Lanjut
                  </button>
                  <button
                    type="button"
                    disabled={safeSelectedIndex < 0}
                    onClick={() => nudgeLineTimestamp(safeSelectedIndex, -0.2)}
                    className="min-h-[40px] px-2.5 border border-[var(--border)] font-mono text-xs hover:border-[var(--text-primary)] disabled:opacity-40"
                    title="Mundurkan timestamp baris aktif 0.2 detik"
                  >
                    -0.2s
                  </button>
                  <button
                    type="button"
                    disabled={safeSelectedIndex < 0}
                    onClick={() => nudgeLineTimestamp(safeSelectedIndex, 0.2)}
                    className="min-h-[40px] px-2.5 border border-[var(--border)] font-mono text-xs hover:border-[var(--text-primary)] disabled:opacity-40"
                    title="Majukan timestamp baris aktif 0.2 detik"
                  >
                    +0.2s
                  </button>
                  <button
                    type="button"
                    disabled={safeSelectedIndex < 0}
                    onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                    aria-label="Baris sebelumnya"
                    className="min-h-[40px] px-2.5 border border-[var(--border)] hover:border-[var(--text-primary)] disabled:opacity-40"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={safeSelectedIndex < 0 || safeSelectedIndex >= lines.length - 1}
                    onClick={() => setSelectedIndex((i) => Math.min(lines.length - 1, i + 1))}
                    aria-label="Baris berikutnya"
                    className="min-h-[40px] px-2.5 border border-[var(--border)] hover:border-[var(--text-primary)] disabled:opacity-40"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>

                <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                  Pintasan keyboard: <kbd className="px-1 border border-[var(--border)] font-mono">Spasi</kbd> Putar/Jeda ·{" "}
                  <kbd className="px-1 border border-[var(--border)] font-mono">T</kbd> /{" "}
                  <kbd className="px-1 border border-[var(--border)] font-mono">Enter</kbd> Rekam &amp; Lanjut ·{" "}
                  <kbd className="px-1 border border-[var(--border)] font-mono">↑</kbd>{" "}
                  <kbd className="px-1 border border-[var(--border)] font-mono">↓</kbd> Pilih baris ·{" "}
                  <kbd className="px-1 border border-[var(--border)] font-mono">←</kbd>{" "}
                  <kbd className="px-1 border border-[var(--border)] font-mono">→</kbd> Geser ±1s
                </p>
              </div>

              {lines.length === 0 ? (
                <div className="border border-dashed border-[var(--border)] p-6 text-center space-y-2.5">
                  <p className="font-body text-sm text-[var(--text-secondary)]">
                    Belum ada baris lirik pada lagu ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubTab("text")}
                    className="btn-editorial-sm inline-flex items-center gap-1.5"
                  >
                    <FileText size={13} />
                    Masukkan Teks Lirik
                  </button>
                </div>
              ) : (
                <div className="border border-[var(--border)] bg-[var(--bg-primary)] divide-y divide-[var(--border-subtle)] max-h-[380px] overflow-y-auto">
                  {lines.map((line, index) => {
                    const isFocused = index === safeSelectedIndex;
                    const isActivePlayback = index === activePreviewIndex;
                    const lineError = publishValidation.lineErrors[line.id];
                    const isEditingTime = editingTimeIndex === index;

                    return (
                      <div
                        key={line.id}
                        data-testid={`lyric-sync-row-${index}`}
                        onClick={() => setSelectedIndex(index)}
                        className={`p-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2 transition-colors cursor-pointer ${
                          isFocused
                            ? "bg-[var(--bg-secondary)]"
                            : isActivePlayback
                              ? "bg-[var(--bg-secondary)]/45"
                              : "hover:bg-[var(--bg-secondary)]/25"
                        }`}
                      >
                        <span className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)] w-6 shrink-0">
                          {index + 1}.
                        </span>

                        {/* Timestamp edit or click-to-seek */}
                        {isEditingTime ? (
                          <input
                            type="text"
                            autoFocus
                            value={timeInputValue}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setTimeInputValue(e.target.value)}
                            onBlur={() => {
                              const parsed = parseLrcTimestamp(timeInputValue);
                              if (parsed !== null) {
                                setLines((prev) =>
                                  prev.map((row, rIdx) =>
                                    rIdx === index ? { ...row, timeSec: parsed } : row
                                  )
                                );
                              }
                              setEditingTimeIndex(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                (e.currentTarget as HTMLInputElement).blur();
                              } else if (e.key === "Escape") {
                                setEditingTimeIndex(null);
                              }
                            }}
                            placeholder="00:12.50"
                            className="w-24 px-1.5 py-1 border border-[var(--accent)] bg-[var(--bg-primary)] font-mono text-xs tabular-nums"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedIndex(index);
                              if (line.timeSec !== null) {
                                seekTo(line.timeSec);
                              }
                            }}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setEditingTimeIndex(index);
                              setTimeInputValue(
                                line.timeSec !== null ? formatPlainTimestamp(line.timeSec) : ""
                              );
                            }}
                            title="Klik untuk lompat ke detik ini · Klik ganda untuk ubah angka waktu"
                            className={`px-2 py-1 border font-mono text-xs tabular-nums shrink-0 ${
                              lineError
                                ? "border-red-400 text-red-700 bg-red-50"
                                : line.timeSec !== null
                                  ? "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                  : "border-dashed border-[var(--border)] text-[var(--text-tertiary)]"
                            }`}
                          >
                            {line.timeSec !== null
                              ? formatLrcTimestamp(line.timeSec, 2)
                              : "[--:--.--]"}
                          </button>
                        )}

                        {/* Editable lyric text (isolated: preserves timestamp!) */}
                        <input
                          type="text"
                          value={line.text}
                          aria-label={`Teks baris ${index + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedIndex(index);
                          }}
                          onChange={(e) => updateLineText(index, e.target.value)}
                          className="flex-1 min-w-[140px] bg-transparent border border-transparent focus:border-[var(--border)] px-2 py-1 font-body text-xs text-[var(--text-primary)] focus:bg-[var(--bg-elevated)] focus:outline-none"
                        />

                        {/* Per-row compact controls */}
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTimeIndex(index);
                              setTimeInputValue(
                                line.timeSec !== null ? formatPlainTimestamp(line.timeSec) : ""
                              );
                            }}
                            className="px-1.5 py-1 border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)] hover:border-[var(--text-primary)]"
                            title="Ubah timestamp manual"
                          >
                            Edit t
                          </button>
                          <button
                            type="button"
                            onClick={() => clearLineTimestamp(index)}
                            className="px-1.5 py-1 border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-tertiary)] hover:text-red-700"
                            title="Reset timestamp baris ini saja"
                          >
                            Reset
                          </button>
                          {index < lines.length - 1 && (
                            <button
                              type="button"
                              onClick={() => mergeWithNextLine(index)}
                              aria-label={`Gabung baris ${index + 1} dengan baris berikutnya`}
                              title="Gabung dengan baris bawah"
                              className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                            >
                              <Combine size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteLineAt(index)}
                            aria-label={`Hapus baris ${index + 1}`}
                            title="Hapus baris"
                            className="p-1 text-[var(--text-tertiary)] hover:text-red-700"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUBTAB 2: BULK / MANUAL TEXT INPUT */}
          {subTab === "text" && (
            <div className="space-y-3 border border-[var(--border)] bg-[var(--bg-primary)] p-4">
              <div className="space-y-1">
                <label
                  htmlFor="raw-lyrics-textarea"
                  className="block font-body text-xs font-medium text-[var(--text-primary)]"
                >
                  Tempel atau ketik lirik lagu (1 baris per frasa, baris kosong diabaikan)
                </label>
                <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                  Mendukung teks polos maupun format `.lrc` ber-timestamp. Tag kata `<code className="font-mono">&lt;MM:SS.xx&gt;</code>` juga dipertahankan.
                </p>
              </div>
              <textarea
                id="raw-lyrics-textarea"
                rows={11}
                value={rawTextDraft}
                onChange={(e) => setRawTextDraft(e.target.value)}
                placeholder={"Baris pertama lirik lagu\nBaris kedua lirik lagu\nBaris ketiga..."}
                className="w-full border border-[var(--border)] bg-[var(--bg-elevated)] p-3 font-body text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-body text-[11px] text-[var(--text-tertiary)]">
                  Timestamp baris yang sudah ada tetap aman jika hanya teks yang disesuaikan.
                </span>
                <button
                  type="button"
                  data-testid="apply-raw-lyrics-btn"
                  onClick={applyRawTextToLines}
                  className="min-h-[38px] px-4 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 whitespace-nowrap"
                >
                  Muat ke Studio Sinkronisasi
                </button>
              </div>
            </div>
          )}

          {/* SUBTAB 3: RAW LRC INSPECTOR */}
          {subTab === "lrc" && (
            <div className="space-y-3 border border-[var(--border)] bg-[var(--bg-primary)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Keluaran Format Standar `.lrc`
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(generatedLrc);
                      setCopiedLrc(true);
                      setTimeout(() => setCopiedLrc(false), 1800);
                    }}
                    disabled={!generatedLrc}
                    className="px-2.5 py-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    {copiedLrc ? <Check size={12} /> : <Copy size={12} />}
                    {copiedLrc ? "Tersalin" : "Salin LRC"}
                  </button>
                  <button
                    type="button"
                    disabled={!generatedLrc}
                    onClick={() => {
                      const blob = new Blob([generatedLrc], { type: "text/plain;charset=utf-8" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${track.slug || "lirik"}.lrc`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2.5 py-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <Download size={12} />
                    Unduh .lrc
                  </button>
                </div>
              </div>
              <pre className="max-h-72 overflow-y-auto border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                {generatedLrc || "Belum ada baris ber-timestamp."}
              </pre>
            </div>
          )}
        </div>

        {/* Right 5 Columns: Real-time Lyrics Preview & Validation */}
        <div className="lg:col-span-5 space-y-3">
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
              <span className="font-body text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <Sparkles size={13} className="text-[var(--accent)]" />
                Pratinjau Lirik Real-Time
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
                {activePreviewIndex >= 0 ? `Baris #${activePreviewIndex + 1}` : "Siaga"}
              </span>
            </div>

            <div
              data-testid="sync-live-preview"
              className="min-h-[210px] flex flex-col justify-center items-center text-center px-4 py-6 border border-[var(--border-subtle)] bg-[var(--bg-primary)] space-y-3"
            >
              {activePreviewIndex >= 0 && lines[activePreviewIndex] ? (
                <>
                  {activePreviewIndex > 0 && (
                    <p className="font-display italic text-xs text-[var(--text-tertiary)] line-clamp-1">
                      {lines[activePreviewIndex - 1]?.text}
                    </p>
                  )}
                  <p
                    data-testid="sync-active-lyric-line"
                    className="font-display text-lg sm:text-xl text-[var(--text-primary)] leading-snug"
                  >
                    {lines[activePreviewIndex]!.text}
                  </p>
                  {activePreviewIndex + 1 < lines.length && (
                    <p className="font-display italic text-xs text-[var(--text-tertiary)] line-clamp-1">
                      {lines[activePreviewIndex + 1]?.text}
                    </p>
                  )}
                </>
              ) : (
                <p className="font-body text-xs text-[var(--text-tertiary)]">
                  Putar audio untuk melihat baris lirik menyala tepat sesuai detik lagu.
                </p>
              )}
            </div>

            {/* Validation Notices */}
            {!publishValidation.valid && (
              <div className="border border-amber-300 bg-amber-50 p-3 space-y-1">
                <p className="font-body text-xs font-medium text-amber-900 inline-flex items-center gap-1.5">
                  <AlertTriangle size={13} />
                  Validasi Sinkronisasi ({publishValidation.errors.length})
                </p>
                <ul className="list-disc pl-4 space-y-0.5 font-body text-[11px] text-amber-800">
                  {publishValidation.errors.slice(0, 3).map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Save & Publish Footer */}
          <div className="border border-[var(--border)] bg-[var(--bg-primary)] p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                data-testid="sync-save-draft-btn"
                disabled={busy || !draftValidation.valid}
                onClick={() => void handlePersist("draft")}
                className="min-h-[40px] flex-1 px-3 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-45 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Save size={13} />
                Simpan Draft Lirik
              </button>
              <button
                type="button"
                data-testid="sync-publish-btn"
                disabled={busy || !publishValidation.valid}
                onClick={() => void handlePersist("published")}
                className="min-h-[40px] flex-1 px-3 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 disabled:opacity-45 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Check size={13} />
                Terbitkan Lirik
              </button>
            </div>
            {track.lyricsStatus !== "none" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePersist("none")}
                className="w-full min-h-[34px] border border-[var(--border-subtle)] font-body text-xs text-[var(--text-tertiary)] hover:text-red-700 hover:border-red-300"
              >
                Nonaktifkan Lirik dari Publikasi
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
