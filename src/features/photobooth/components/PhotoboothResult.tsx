"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Check, Download, RotateCcw, Share2, ShieldCheck } from "lucide-react";
import { canUseNativeShare, downloadPhotoboothResult, sharePhotoboothResult } from "../engine/export";
import type {
  ComposedPhotoboothResult,
  PhotoboothFilterId,
  PhotoboothFrameId,
  PhotoboothThemeTokens,
} from "../types";
import { PhotoboothFilterPicker } from "./PhotoboothFilterPicker";
import { PhotoboothFramePicker } from "./PhotoboothFramePicker";

export function PhotoboothResult({
  result,
  isRecomposing,
  frameId,
  filterId,
  shareTitle,
  theme,
  reducedMotion,
  onChangeFrame,
  onChangeFilter,
  onRetake,
  onClose,
}: {
  result: ComposedPhotoboothResult;
  isRecomposing: boolean;
  frameId: PhotoboothFrameId;
  filterId: PhotoboothFilterId;
  shareTitle: string;
  theme: PhotoboothThemeTokens;
  reducedMotion: boolean;
  onChangeFrame: (id: PhotoboothFrameId) => void;
  onChangeFilter: (id: PhotoboothFilterId) => void;
  onRetake: () => void;
  onClose: () => void;
}) {
  const [downloaded, setDownloaded] = useState(false);
  const [pickerMode, setPickerMode] = useState<"frame" | "filter">("frame");
  const canShare = canUseNativeShare(result);

  const handleDownload = () => {
    downloadPhotoboothResult(result);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2600);
  };

  const handleShare = async () => {
    await sharePhotoboothResult(result, shareTitle);
  };

  return (
    <div
      data-testid="photobooth-result"
      className="flex h-full min-h-0 flex-1 flex-col md:flex-row"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
      }}
    >
      {/* Composed image preview area (never stretched or clipped) */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 md:p-6">
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 6 }}
          animate={{ opacity: isRecomposing ? 0.55 : 1, scale: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0.08 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex h-full max-h-full w-full max-w-full items-center justify-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={result.objectUrl}
            alt="Hasil foto KalaNikah Photobooth Studio"
            data-testid="photobooth-result-image"
            className="max-h-full w-auto max-w-full object-contain shadow-2xl"
          />
        </motion.div>

        {isRecomposing && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span
              role="status"
              aria-live="polite"
              className="border px-4 py-2 text-xs font-medium backdrop-blur-sm"
              style={{
                borderColor: theme.borderColor,
                backgroundColor: theme.surfaceColor,
                color: theme.textColor,
              }}
            >
              Memperbarui bingkai...
            </span>
          </div>
        )}
      </div>

      {/* Responsive control panel (mobile bottom tray / desktop 320px right panel) */}
      <aside
        aria-label="Opsi hasil foto"
        className="flex shrink-0 flex-col border-t pb-[max(0.75rem,env(safe-area-inset-bottom))] md:h-full md:w-[320px] md:border-l md:border-t-0 md:pb-0"
        style={{
          borderColor: theme.borderColor,
          backgroundColor: theme.surfaceColor,
        }}
      >
        <div
          className="flex shrink-0 items-center justify-between border-b px-3 md:px-4 md:pt-2"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex items-center gap-1" role="tablist" aria-label="Ubah gaya hasil">
            {(["frame", "filter"] as const).map((mode) => {
              const active = pickerMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPickerMode(mode)}
                  className="relative min-h-[42px] whitespace-nowrap px-3 text-xs font-medium transition cursor-pointer"
                  style={{ color: active ? theme.textColor : theme.mutedTextColor }}
                >
                  {mode === "frame" ? "Ganti Bingkai" : "Ganti Filter"}
                  {active && (
                    <span
                      aria-hidden
                      className="absolute inset-x-2 bottom-0 h-0.5"
                      style={{ backgroundColor: theme.accentColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <span
            className="text-[11px] tabular-nums"
            style={{ color: theme.mutedTextColor }}
          >
            {result.width}×{result.height}
          </span>
        </div>

        {/* Fixed-height picker tray on mobile, scrollable grid on desktop */}
        <div className="h-[88px] shrink-0 overflow-hidden md:h-auto md:min-h-0 md:flex-1 md:overflow-y-auto md:p-3">
          <div className="md:hidden">
            {pickerMode === "frame" ? (
              <PhotoboothFramePicker
                selectedFrameId={frameId}
                theme={theme}
                layoutMode="scroll"
                onSelect={onChangeFrame}
              />
            ) : (
              <PhotoboothFilterPicker
                selectedFilterId={filterId}
                theme={theme}
                layoutMode="scroll"
                onSelect={onChangeFilter}
              />
            )}
          </div>
          <div className="hidden md:block">
            {pickerMode === "frame" ? (
              <PhotoboothFramePicker
                selectedFrameId={frameId}
                theme={theme}
                layoutMode="grid"
                onSelect={onChangeFrame}
              />
            ) : (
              <PhotoboothFilterPicker
                selectedFilterId={filterId}
                theme={theme}
                layoutMode="grid"
                onSelect={onChangeFilter}
              />
            )}
          </div>
        </div>

        {/* Primary & secondary actions (Download always prominent) */}
        <div
          className="shrink-0 border-t px-3 pt-2.5 md:px-4 md:py-4"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-stretch">
            <button
              type="button"
              data-testid="photobooth-download"
              onClick={handleDownload}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition hover:brightness-110 cursor-pointer md:flex-none"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
              }}
            >
              {downloaded ? <Check size={17} /> : <Download size={17} />}
              {downloaded ? "Tersimpan" : "Unduh Foto"}
            </button>

            <div className="flex items-center gap-2 md:grid md:grid-cols-2">
              {canShare && (
                <button
                  type="button"
                  data-testid="photobooth-share"
                  onClick={handleShare}
                  aria-label="Bagikan hasil foto"
                  className="flex h-[48px] w-[48px] shrink-0 items-center justify-center border transition hover:opacity-90 cursor-pointer md:w-full md:col-span-2 md:gap-2"
                  style={{
                    borderColor: theme.borderColor,
                    color: theme.textColor,
                    backgroundColor: theme.surfaceElevatedColor,
                  }}
                >
                  <Share2 size={17} />
                  <span className="hidden text-xs font-medium md:inline">Bagikan</span>
                </button>
              )}

              <button
                type="button"
                data-testid="photobooth-retake"
                onClick={onRetake}
                className="flex min-h-[48px] items-center justify-center gap-1.5 border px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition hover:opacity-90 cursor-pointer"
                style={{
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                  backgroundColor: theme.surfaceElevatedColor,
                }}
              >
                <RotateCcw size={16} />
                Ulangi
              </button>

              <button
                type="button"
                data-testid="photobooth-done"
                onClick={onClose}
                className="flex min-h-[48px] items-center justify-center border px-3.5 py-2.5 text-sm whitespace-nowrap transition hover:opacity-90 cursor-pointer"
                style={{
                  borderColor: theme.borderColor,
                  color: theme.mutedTextColor,
                }}
              >
                Tutup
              </button>
            </div>
          </div>

          <p
            className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] leading-snug"
            style={{ color: theme.mutedTextColor }}
          >
            <ShieldCheck size={13} className="shrink-0" style={{ color: theme.accentColor }} />
            <span>Foto diproses langsung di perangkatmu dan tidak otomatis diunggah.</span>
          </p>
        </div>
      </aside>
    </div>
  );
}
