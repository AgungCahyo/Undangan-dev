"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  Check,
  ImagePlus,
  Move,
  RotateCcw,
  RotateCw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { MediaStyleData } from "@/src/modules/invitations/schema";
import { getErrorMessage } from "@/src/lib/errors";

export type RecommendedAspect = "1/1" | "4/5" | "4/3" | "16/10" | "16/9";

export interface PhotoEditorTarget {
  id: string;
  label: string;
  description?: string;
  url: string;
  mediaStyle?: MediaStyleData;
  recommendedAspect?: RecommendedAspect;
  allowAspectOverride?: boolean;
  onSave: (nextUrl: string, nextMediaStyle: MediaStyleData) => void;
}

interface PhotoEditorModalProps {
  target: PhotoEditorTarget;
  invitationId: string;
  canEdit: boolean;
  onOpenLibrary: (currentUrl: string, onSelect: (url: string) => void) => void;
  onClose: () => void;
}

const ASPECT_OPTIONS: ReadonlyArray<{
  value: NonNullable<MediaStyleData["aspectRatio"]>;
  label: string;
}> = [
  { value: "auto", label: "Otomatis" },
  { value: "4/5", label: "Potret 4:5" },
  { value: "1/1", label: "Kotak 1:1" },
  { value: "4/3", label: "Klasik 4:3" },
  { value: "16/10", label: "Lebar 16:10" },
  { value: "16/9", label: "Sinematik 16:9" },
];

const FOCAL_PRESETS: ReadonlyArray<{
  label: string;
  x: number;
  y: number;
}> = [
  { label: "Atas", x: 50, y: 18 },
  { label: "Kiri", x: 20, y: 50 },
  { label: "Tengah", x: 50, y: 50 },
  { label: "Kanan", x: 80, y: 50 },
  { label: "Bawah", x: 50, y: 82 },
];

function parseObjectPosition(value?: string): { x: number; y: number } {
  if (!value) return { x: 50, y: 50 };
  const clean = value.trim().toLowerCase();
  if (clean === "center") return { x: 50, y: 50 };
  if (clean === "top") return { x: 50, y: 15 };
  if (clean === "bottom") return { x: 50, y: 85 };
  if (clean === "left") return { x: 15, y: 50 };
  if (clean === "right") return { x: 85, y: 50 };

  const parts = clean.split(/\s+/);
  const parseToken = (tok: string | undefined, axis: "x" | "y"): number => {
    if (!tok) return 50;
    if (tok.endsWith("%")) {
      const n = Number.parseFloat(tok);
      if (Number.isFinite(n)) return Math.max(0, Math.min(100, Math.round(n)));
    }
    if (tok === "left" || (axis === "y" && tok === "top")) return 15;
    if (tok === "right" || (axis === "y" && tok === "bottom")) return 85;
    if (tok === "center") return 50;
    return 50;
  };

  if (parts.length === 1) {
    const p = parts[0]!;
    if (p === "top" || p === "bottom") return { x: 50, y: parseToken(p, "y") };
    return { x: parseToken(p, "x"), y: 50 };
  }
  return {
    x: parseToken(parts[0], "x"),
    y: parseToken(parts[1], "y"),
  };
}

function clampNumber(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeAngle(deg: number): number {
  const rounded = Math.round(deg);
  if (rounded > 180) return rounded - 360;
  if (rounded < -180) return rounded + 360;
  return rounded;
}

export function PhotoEditorModal({
  target,
  invitationId,
  canEdit,
  onOpenLibrary,
  onClose,
}: PhotoEditorModalProps) {
  const initialPos = parseObjectPosition(target.mediaStyle?.objectPosition);
  const [url, setUrl] = useState(target.url);
  const [imgFailed, setImgFailed] = useState(false);
  const [posX, setPosX] = useState(initialPos.x);
  const [posY, setPosY] = useState(initialPos.y);
  const [scale, setScale] = useState(
    clampNumber(target.mediaStyle?.scale ?? 1, 1, 2)
  );
  const [rotate, setRotate] = useState(
    normalizeAngle(target.mediaStyle?.rotate ?? 0)
  );
  const [aspectRatio, setAspectRatio] = useState<
    NonNullable<MediaStyleData["aspectRatio"]>
  >(target.mediaStyle?.aspectRatio ?? "auto");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
    width: number;
    height: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const previewAspectCss = (
    aspectRatio === "auto" ? target.recommendedAspect ?? "4/5" : aspectRatio
  ).replace("/", " / ");

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canEdit || imgFailed) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: posX,
      startY: posY,
      width: Math.max(120, rect.width),
      height: Math.max(120, rect.height),
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    // Moving mouse right pulls the photo right -> reveal left side -> decrease objectPosition X%
    const sensitivity = 100 / Math.max(1, scale * 0.9);
    const dxPct = ((e.clientX - start.clientX) / start.width) * sensitivity;
    const dyPct = ((e.clientY - start.clientY) / start.height) * sensitivity;
    setPosX(clampNumber(Math.round(start.startX - dxPct), 0, 100));
    setPosY(clampNumber(Math.round(start.startY - dyPct), 0, 100));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      setDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if capture already released
      }
    }
  };

  const handleQuickUpload = async (file: File | undefined) => {
    if (!file || !canEdit || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("altText", target.label.slice(0, 120));
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json().catch(() => ({}))) as {
        asset?: { publicUrl: string };
        error?: string;
      };
      if (!res.ok || !json.asset?.publicUrl) {
        throw new Error(json.error || "Gagal mengunggah foto baru.");
      }
      setUrl(json.asset.publicUrl);
      setImgFailed(false);
      setPosX(50);
      setPosY(50);
      setScale(1);
      setRotate(0);
    } catch (err) {
      setUploadError(
        getErrorMessage(err, "Gagal mengunggah foto. Anda juga dapat memilih dari Galeri Media.")
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleReset = () => {
    setPosX(50);
    setPosY(50);
    setScale(1);
    setRotate(0);
    setAspectRatio("auto");
  };

  const handleSave = () => {
    const nextStyle: MediaStyleData = {
      ...(target.mediaStyle ?? {}),
      objectFit: "cover",
      objectPosition: `${posX}% ${posY}%`,
      scale: Number(scale.toFixed(2)),
      rotate: rotate === 0 ? undefined : rotate,
      aspectRatio: aspectRatio === "auto" ? undefined : aspectRatio,
    };
    if (nextStyle.rotate === undefined) delete nextStyle.rotate;
    if (nextStyle.aspectRatio === undefined) delete nextStyle.aspectRatio;
    target.onSave(url, nextStyle);
  };

  // Keep corners visually filled when rotated by fine angles inside preview
  const isRightAngle = Math.abs(rotate % 180) === 90;
  const fineRemainder = Math.abs(rotate % 90);
  const effectiveTransform = `scale(${scale})${rotate !== 0 ? ` rotate(${rotate}deg)` : ""}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Sesuaikan foto: ${target.label}`}
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-3xl max-h-[96dvh] bg-[var(--bg-elevated)] border border-[var(--border)] flex flex-col overflow-hidden">
        {/* Header */}
        <header className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-[var(--text-primary)] truncate">
              Sesuaikan Foto
            </h2>
            <p className="font-body text-xs text-[var(--text-secondary)] truncate">
              {target.label}
              {target.description ? ` · ${target.description}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup editor foto"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)] transition-colors shrink-0"
          >
            <X size={16} />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start">
            {/* Interactive Crop / Focal Preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-body text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Move size={13} aria-hidden="true" />
                  Geser foto untuk mengatur fokus
                </span>
                <span className="tabular-nums text-[var(--text-tertiary)]">
                  {posX}%, {posY}%
                </span>
              </div>

              <div className="bg-[var(--bg-secondary)] border border-[var(--border)] p-3 sm:p-4 flex items-center justify-center">
                <div
                  data-testid="photo-editor-canvas"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ aspectRatio: previewAspectCss }}
                  className={`relative w-full max-w-[340px] overflow-hidden bg-[var(--muted)] border border-[var(--border)] select-none touch-none ${
                    canEdit ? (dragging ? "cursor-grabbing" : "cursor-grab") : ""
                  }`}
                >
                  {imgFailed ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-[var(--text-tertiary)]">
                      <ImagePlus size={22} />
                      <p className="font-body text-xs">
                        Foto tidak dapat dimuat. Pilih atau unggah foto lain.
                      </p>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt={target.label}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      style={{
                        objectFit: "cover",
                        objectPosition: `${posX}% ${posY}%`,
                        transform: effectiveTransform,
                        transformOrigin: "center",
                      }}
                      className="h-full w-full pointer-events-none select-none transition-[filter] duration-150"
                    />
                  )}

                  {/* Subtle rule-of-thirds overlay while dragging */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 transition-opacity duration-150 ${
                      dragging ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <div className="absolute inset-y-0 left-1/3 w-px bg-white/60 shadow-xs" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-white/60 shadow-xs" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-white/60 shadow-xs" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-white/60 shadow-xs" />
                  </div>

                  {/* Focal point indicator */}
                  <div
                    aria-hidden="true"
                    style={{ left: `${posX}%`, top: `${posY}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full border-2 border-white bg-[var(--accent)]/40 shadow-sm"
                  />
                </div>
              </div>

              {(isRightAngle || fineRemainder > 0) && scale < 1.15 && (
                <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                  Tips: Perbesar sedikit (Zoom) agar tepi foto tetap penuh saat diputar.
                </p>
              )}

              {/* Replace / Upload Actions */}
              {canEdit && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleQuickUpload(e.target.files?.[0])}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] px-3 font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-50 transition-colors"
                  >
                    <Upload size={14} />
                    <span>{uploading ? "Mengunggah..." : "Unggah Baru"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLibrary(url, (selectedUrl) => {
                        setUrl(selectedUrl);
                        setImgFailed(false);
                        setPosX(50);
                        setPosY(50);
                        setScale(1);
                        setRotate(0);
                      })
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] px-3 font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                  >
                    <ImagePlus size={14} />
                    <span>Pilih Koleksi</span>
                  </button>
                </div>
              )}

              {uploadError && (
                <p
                  role="alert"
                  className="font-body text-xs text-red-700 border border-red-200 bg-red-50 px-3 py-2"
                >
                  {uploadError}
                </p>
              )}
            </div>

            {/* Editing Controls */}
            <div className="space-y-5">
              {/* Focal Position Presets */}
              <div className="space-y-2">
                <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                  Titik Fokus Cepat
                </p>
                <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                  Pilih &ldquo;Atas&rdquo; untuk foto potret agar wajah tidak terpotong.
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {FOCAL_PRESETS.map((preset) => {
                    const active =
                      Math.abs(posX - preset.x) <= 6 && Math.abs(posY - preset.y) <= 6;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={!canEdit}
                        aria-pressed={active}
                        onClick={() => {
                          setPosX(preset.x);
                          setPosY(preset.y);
                        }}
                        className={`min-h-[40px] px-1 border font-body text-[11px] transition-colors ${
                          active
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                            : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Zoom */}
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="photo-editor-zoom"
                    className="font-body text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Perbesar (Zoom)
                  </label>
                  <span className="font-body text-xs tabular-nums text-[var(--text-secondary)]">
                    {Math.round(scale * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canEdit || scale <= 1}
                    aria-label="Perkecil foto"
                    onClick={() => setScale((s) => clampNumber(Number((s - 0.1).toFixed(2)), 1, 2))}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] disabled:opacity-35"
                  >
                    <ZoomOut size={15} />
                  </button>
                  <input
                    id="photo-editor-zoom"
                    type="range"
                    min={1}
                    max={2}
                    step={0.05}
                    disabled={!canEdit}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="flex-1 accent-[var(--accent)]"
                  />
                  <button
                    type="button"
                    disabled={!canEdit || scale >= 2}
                    aria-label="Perbesar foto"
                    onClick={() => setScale((s) => clampNumber(Number((s + 0.1).toFixed(2)), 1, 2))}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] disabled:opacity-35"
                  >
                    <ZoomIn size={15} />
                  </button>
                </div>
              </div>

              {/* Rotate */}
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-body text-xs font-semibold text-[var(--text-primary)]">
                    Putar Foto
                  </span>
                  <span className="font-body text-xs tabular-nums text-[var(--text-secondary)]">
                    {rotate}°
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setRotate((r) => normalizeAngle(r - 90))}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                  >
                    <RotateCcw size={14} />
                    <span>Putar Kiri</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setRotate((r) => normalizeAngle(r + 90))}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                  >
                    <RotateCw size={14} />
                    <span>Putar Kanan</span>
                  </button>
                </div>
                <div className="pt-1">
                  <label
                    htmlFor="photo-editor-rotate"
                    className="sr-only"
                  >
                    Sudut putar halus
                  </label>
                  <input
                    id="photo-editor-rotate"
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    disabled={!canEdit}
                    value={rotate}
                    onChange={(e) => setRotate(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
              </div>

              {/* Aspect Ratio */}
              {target.allowAspectOverride !== false && (
                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                  <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                    Proporsi Bingkai (Crop)
                  </p>
                  <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                    Pilih &ldquo;Otomatis&rdquo; agar menyesuaikan tampilan template secara alami.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {ASPECT_OPTIONS.map((opt) => {
                      const active = aspectRatio === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={!canEdit}
                          aria-pressed={active}
                          onClick={() => setAspectRatio(opt.value)}
                          className={`min-h-[40px] px-2 border font-body text-[11px] transition-colors whitespace-nowrap ${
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
              )}

              {/* Reset */}
              {canEdit && (
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-body text-xs text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)] min-h-[36px]"
                  >
                    Reset posisi &amp; ukuran ke bawaan
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="shrink-0 px-4 sm:px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
          >
            Batal
          </button>
          {canEdit && (
            <button
              type="button"
              data-testid="photo-editor-save"
              onClick={handleSave}
              className="min-h-[44px] px-5 inline-flex items-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <Check size={14} />
              <span>Simpan Penyesuaian</span>
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
