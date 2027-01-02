"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Check, ImagePlus, Move, Upload } from "lucide-react";
import type { MediaStyleData } from "@/src/modules/invitations/schema";
import { getErrorMessage } from "@/src/lib/errors";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { prependCachedImageAsset, type CachedMediaAsset } from "@/src/lib/media-library-cache";
import { ModalDialog } from "@/src/components/ui/primitives";
import { AtelierWreathMedallion } from "@/src/components/atelier/AtelierOrnaments";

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

const MIN_SCALE = 1;
const MAX_SCALE = 2.2;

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

function getPointerDistance(
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function getPointerMidpoint(
  a: { x: number; y: number },
  b: { x: number; y: number }
): { x: number; y: number } {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function computeZoomTravel(
  boxW: number,
  boxH: number,
  natW: number,
  natH: number,
  scale: number
): { travelX: number; travelY: number } {
  const safeW = Math.max(100, boxW);
  const safeH = Math.max(100, boxH);
  const imgRatio = natW > 0 && natH > 0 ? natW / natH : safeW / safeH;
  const boxRatio = safeW / safeH;

  let fittedW = safeW;
  let fittedH = safeH;
  if (imgRatio > boxRatio) {
    fittedW = safeH * imgRatio;
  } else {
    fittedH = safeW / imgRatio;
  }

  return {
    travelX: Math.max(0, fittedW * scale - safeW),
    travelY: Math.max(0, fittedH * scale - safeH),
  };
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
    clampNumber(target.mediaStyle?.scale ?? 1, MIN_SCALE, MAX_SCALE)
  );
  const [dragging, setDragging] = useState(false);
  const [zoomTip, setZoomTip] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
    width: number;
    height: number;
    startedAt: number;
    moved: boolean;
  } | null>(null);
  const pinchStartRef = useRef<{
    distance: number;
    startScale: number;
    midX: number;
    midY: number;
    startPosX: number;
    startPosY: number;
    width: number;
    height: number;
  } | null>(null);
  const lastTapRef = useRef<number>(0);

  const livePosRef = useRef<{ x: number; y: number }>({ x: initialPos.x, y: initialPos.y });
  const liveScaleRef = useRef<number>(scale);
  const dragRafRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    liveScaleRef.current = scale;
  }, [scale]);

  const existingRotate = target.mediaStyle?.rotate ?? 0;
  const activeAspect =
    target.mediaStyle?.aspectRatio && target.mediaStyle.aspectRatio !== "auto"
      ? target.mediaStyle.aspectRatio
      : target.recommendedAspect ?? "4/5";
  const previewAspectCss = activeAspect.replace("/", " / ");
  const isWideAspect =
    activeAspect === "16/9" || activeAspect === "16/10" || activeAspect === "4/3";

  const hasUrl = url.trim().length > 0;

  useEffect(() => {
    return () => {
      if (dragRafRef.current !== null) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
    };
  }, []);

  // Desktop mouse wheel / trackpad pinch zoom directly over frame
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !canEdit || !hasUrl || imgFailed) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const sensitivity = e.ctrlKey ? 0.01 : 0.0022;
      const next = clampNumber(
        Number((liveScaleRef.current - e.deltaY * sensitivity).toFixed(3)),
        MIN_SCALE,
        MAX_SCALE
      );
      liveScaleRef.current = next;
      if (next > 1.02) setZoomTip(false);
      setScale(next);
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [canEdit, hasUrl, imgFailed]);

  const scheduleFrameSync = () => {
    if (dragRafRef.current !== null) return;
    dragRafRef.current = requestAnimationFrame(() => {
      dragRafRef.current = null;
      if (imgRef.current) {
        const origin = `${livePosRef.current.x}% ${livePosRef.current.y}%`;
        imgRef.current.style.objectPosition = origin;
        imgRef.current.style.transformOrigin = origin;
        imgRef.current.style.transform = `scale(${liveScaleRef.current})${
          existingRotate !== 0 ? ` rotate(${existingRotate}deg)` : ""
        }`;
      }
    });
  };

  const applyPanDelta = (
    dxPx: number,
    dyPx: number,
    startX: number,
    startY: number,
    boxW: number,
    boxH: number,
    activeScale: number
  ) => {
    const natW = imgRef.current?.naturalWidth ?? 0;
    const natH = imgRef.current?.naturalHeight ?? 0;
    const { travelX, travelY } = computeZoomTravel(boxW, boxH, natW, natH, activeScale);

    const nextX =
      travelX > 1
        ? clampNumber(Math.round(startX - (dxPx / travelX) * 100), 0, 100)
        : startX;
    const nextY =
      travelY > 1
        ? clampNumber(Math.round(startY - (dyPx / travelY) * 100), 0, 100)
        : startY;

    livePosRef.current = { x: nextX, y: nextY };
    if (
      activeScale <= 1.02 &&
      ((travelX <= 1 && Math.abs(dxPx) > 18) || (travelY <= 1 && Math.abs(dyPx) > 18))
    ) {
      setZoomTip(true);
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canEdit || !hasUrl || imgFailed) return;
    e.preventDefault();

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }

    if (pointersRef.current.size === 2) {
      // Switch seamlessly to 2-finger pinch + simultaneous pan
      dragStartRef.current = null;
      setDragging(false);
      const pts = Array.from(pointersRef.current.values());
      const dist = getPointerDistance(pts[0]!, pts[1]!);
      const mid = getPointerMidpoint(pts[0]!, pts[1]!);
      const rect = e.currentTarget.getBoundingClientRect();
      if (dist > 4) {
        pinchStartRef.current = {
          distance: dist,
          startScale: liveScaleRef.current,
          midX: mid.x,
          midY: mid.y,
          startPosX: livePosRef.current.x,
          startPosY: livePosRef.current.y,
          width: Math.max(100, rect.width),
          height: Math.max(100, rect.height),
        };
      }
      return;
    }

    if (pointersRef.current.size === 1) {
      pinchStartRef.current = null;
      const rect = e.currentTarget.getBoundingClientRect();
      dragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        startX: livePosRef.current.x,
        startY: livePosRef.current.y,
        width: Math.max(100, rect.width),
        height: Math.max(100, rect.height),
        startedAt: Date.now(),
        moved: false,
      };
      setDragging(true);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const nextDist = getPointerDistance(pts[0]!, pts[1]!);
      const mid = getPointerMidpoint(pts[0]!, pts[1]!);
      const pinch = pinchStartRef.current;

      if (nextDist > 4) {
        const nextScale = clampNumber(
          Number((pinch.startScale * (nextDist / pinch.distance)).toFixed(3)),
          MIN_SCALE,
          MAX_SCALE
        );
        liveScaleRef.current = nextScale;
        if (nextScale > 1.02) setZoomTip(false);

        applyPanDelta(
          mid.x - pinch.midX,
          mid.y - pinch.midY,
          pinch.startPosX,
          pinch.startPosY,
          pinch.width,
          pinch.height,
          nextScale
        );
        scheduleFrameSync();
        setScale(nextScale);
      }
      return;
    }

    const start = dragStartRef.current;
    if (!start || pointersRef.current.size !== 1) return;

    const dx = e.clientX - start.clientX;
    const dy = e.clientY - start.clientY;
    if (!start.moved && Math.hypot(dx, dy) > 5) {
      start.moved = true;
    }

    applyPanDelta(
      dx,
      dy,
      start.startX,
      start.startY,
      start.width,
      start.height,
      liveScaleRef.current
    );
    scheduleFrameSync();
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    pointersRef.current.delete(e.pointerId);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if capture already released
    }

    if (pointersRef.current.size < 2 && pinchStartRef.current) {
      pinchStartRef.current = null;
      setPosX(livePosRef.current.x);
      setPosY(livePosRef.current.y);
      setScale(Number(liveScaleRef.current.toFixed(2)));
    }

    if (start) {
      dragStartRef.current = null;
      if (dragRafRef.current !== null) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
      setPosX(livePosRef.current.x);
      setPosY(livePosRef.current.y);
      setDragging(false);

      // Quick double-tap / double-click toggles zoom cleanly
      if (!start.moved && Date.now() - start.startedAt < 260) {
        const now = Date.now();
        if (now - lastTapRef.current < 300) {
          lastTapRef.current = 0;
          const nextZoom = liveScaleRef.current > 1.15 ? 1 : 1.5;
          liveScaleRef.current = nextZoom;
          setScale(nextZoom);
          setZoomTip(false);
          if (nextZoom === 1) {
            livePosRef.current = { x: 50, y: 50 };
            setPosX(50);
            setPosY(50);
          }
        } else {
          lastTapRef.current = now;
        }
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
        asset?: CachedMediaAsset;
        error?: string;
      };
      if (!res.ok || !json.asset?.publicUrl) {
        throw new Error(json.error || "Gagal mengunggah foto baru.");
      }
      prependCachedImageAsset(invitationId, json.asset);
      setUrl(json.asset.publicUrl);
      setImgFailed(false);
      setZoomTip(false);
      livePosRef.current = { x: 50, y: 50 };
      liveScaleRef.current = 1;
      setPosX(50);
      setPosY(50);
      setScale(1);
    } catch (err) {
      setUploadError(
        getErrorMessage(err, "Gagal mengunggah foto. Anda juga dapat memilih dari Koleksi.")
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleReset = () => {
    livePosRef.current = { x: 50, y: 50 };
    liveScaleRef.current = 1;
    setZoomTip(false);
    setPosX(50);
    setPosY(50);
    setScale(1);
  };

  const handleSave = () => {
    const nextStyle: MediaStyleData = {
      ...(target.mediaStyle ?? {}),
      objectFit: "cover",
      objectPosition: `${posX}% ${posY}%`,
      scale: Number(scale.toFixed(2)),
    };
    target.onSave(url, nextStyle);
    onClose();
  };

  const isAdjusted = scale > 1.01 || posX !== 50 || posY !== 50;
  const activePos = `${posX}% ${posY}%`;
  const effectiveTransform = `scale(${scale})${
    existingRotate !== 0 ? ` rotate(${existingRotate}deg)` : ""
  }`;
  const previewSrc = resolvePreviewImageUrl(url, 828, 75);

  return (
    <ModalDialog
      open
      onClose={onClose}
      title="Atur Foto"
      description={target.label}
      size="sm"
      presentation="center"
      enableDrag={false}
      ariaLabel={`Atur foto: ${target.label}`}
      panelClassName="bg-[#fbf5ea] sm:!max-w-md"
      bodyClassName="!px-4 !py-3.5 sm:!p-5"
      footer={
        <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto sm:flex sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="ws-btn-secondary w-full sm:w-auto !min-h-[44px] !px-4 !text-xs justify-center"
          >
            Batal
          </button>
          {canEdit && (
            <button
              type="button"
              data-testid="photo-editor-save"
              onClick={handleSave}
              className="ws-btn-primary w-full sm:w-auto !min-h-[44px] !px-5 !text-xs justify-center"
            >
              <Check size={14} />
              <span>Simpan Foto</span>
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--ws-text-secondary)]">
          <p className="inline-flex items-center gap-1.5 min-w-0 truncate">
            <Move size={13} className="shrink-0" aria-hidden="true" />
            <span className="truncate">
              {zoomTip
                ? "Zoom sedikit untuk geser kanan-kiri"
                : "Geser posisi · Cubit / 2× ketuk zoom"}
            </span>
          </p>
          {hasUrl && !imgFailed && (
            <div className="inline-flex items-center gap-2 tabular-nums shrink-0">
              <span className="font-medium text-[#4a3d35]">{scale.toFixed(1)}x</span>
              {canEdit && isAdjusted && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-[#7a4f1b] font-semibold underline underline-offset-4 hover:text-[#5c1f24]"
                >
                  Reset
                </button>
              )}
            </div>
          )}
        </div>

        <div className="rounded-[18px] bg-[#f4ebdc] border border-[#dcc8ad] p-2.5 sm:p-4 flex items-center justify-center">
          <div
            ref={canvasRef}
            data-testid="photo-editor-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{ aspectRatio: previewAspectCss }}
            className={`relative ${
              isWideAspect ? "w-full max-w-[290px] sm:max-w-[330px]" : "w-[215px] sm:w-[252px] max-w-full"
            } rounded-[12px] overflow-hidden bg-[#faf4ea] border border-[#cbb495] select-none touch-none ${
              canEdit && hasUrl && !imgFailed
                ? dragging
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : ""
            }`}
          >
            {!hasUrl ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center">
                <AtelierWreathMedallion variant="crest" className="w-16 opacity-75">
                  <ImagePlus size={18} className="text-[#5c1f24]" aria-hidden="true" />
                </AtelierWreathMedallion>
                <div className="space-y-1 max-w-[20ch]">
                  <p className="font-display text-sm font-medium text-[#1e1512] leading-snug">
                    Belum ada foto
                  </p>
                  <p className="text-xs text-[#6c5b50] leading-relaxed">
                    Unggah atau pilih dari galeri di bawah.
                  </p>
                </div>
              </div>
            ) : imgFailed ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-[#6c5b50]">
                <ImagePlus size={20} className="text-[#7a4f1b]" aria-hidden="true" />
                <p className="text-xs leading-relaxed max-w-[22ch]">
                  Foto tidak dapat dimuat. Pilih atau unggah foto lain.
                </p>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imgRef}
                src={previewSrc}
                alt={target.label}
                draggable={false}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                style={{
                  objectFit: "cover",
                  objectPosition: activePos,
                  transformOrigin: activePos,
                  transform: effectiveTransform,
                  willChange: dragging ? "transform, object-position" : undefined,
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
          </div>
        </div>

        {/* Source actions */}
        {canEdit && (
          <div className="grid grid-cols-2 gap-2.5">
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
              className="ws-btn-secondary w-full !min-h-[44px] !px-3 !text-xs disabled:opacity-50"
            >
              <Upload size={14} />
              <span>{uploading ? "Mengunggah..." : "Unggah Foto"}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenLibrary(url, (selectedUrl) => {
                  setUrl(selectedUrl);
                  setImgFailed(false);
                  setZoomTip(false);
                  livePosRef.current = { x: 50, y: 50 };
                  liveScaleRef.current = 1;
                  setPosX(50);
                  setPosY(50);
                  setScale(1);
                })
              }
              className="ws-btn-secondary w-full !min-h-[44px] !px-3 !text-xs"
            >
              <ImagePlus size={14} />
              <span>Pilih Koleksi</span>
            </button>
          </div>
        )}

        {uploadError && (
          <p
            role="alert"
            className="rounded-xl text-xs text-red-700 border border-red-200 bg-red-50 px-3 py-2"
          >
            {uploadError}
          </p>
        )}
      </div>
    </ModalDialog>
  );
}
