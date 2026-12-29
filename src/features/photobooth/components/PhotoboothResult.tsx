"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  Check,
  Download,
  Loader2,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { canUseNativeShare, downloadPhotoboothResult, sharePhotoboothResult } from "../engine/export";
import type { PhotoboothWallCapability, WallSendState } from "../engine/wall-upload";
import type {
  ComposedPhotoboothResult,
  PhotoboothFilterId,
  PhotoboothFrameId,
  PhotoboothThemeTokens,
} from "../types";
import { resolvePhotoboothModalChrome } from "../presets/modal-chrome";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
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
  invitationSlug,
  wallCapability,
  wallGuestName,
  wallConsent,
  wallSendState,
  wallMessage,
  onWallGuestNameChange,
  onWallConsentChange,
  onSendToWall,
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
  invitationSlug?: string;
  wallCapability: PhotoboothWallCapability;
  wallGuestName: string;
  wallConsent: boolean;
  wallSendState: WallSendState;
  wallMessage: string | null;
  onWallGuestNameChange: (value: string) => void;
  onWallConsentChange: (checked: boolean) => void;
  onSendToWall: () => void;
  onChangeFrame: (id: PhotoboothFrameId) => void;
  onChangeFilter: (id: PhotoboothFilterId) => void;
  onRetake: () => void;
  onClose: () => void;
}) {
  const [downloaded, setDownloaded] = useState(false);
  const [pickerMode, setPickerMode] = useState<"frame" | "filter">("frame");
  const canShare = canUseNativeShare(result);
  const chrome = resolvePhotoboothModalChrome(theme);

  const isWallSending = wallSendState === "sending";
  const isWallSubmitted =
    wallSendState === "sent-pending" ||
    wallSendState === "sent-approved" ||
    wallSendState === "already-sent" ||
    wallSendState === "simulated";
  const wallButtonDisabled =
    !wallCapability.canInteract || isRecomposing || isWallSending || isWallSubmitted;

  const wallButtonText = (() => {
    if (isWallSending) return "Mengirim...";
    if (wallSendState === "sent-pending") return "Menunggu Moderasi";
    if (wallSendState === "sent-approved") return "Tampil di Photo Wall";
    if (wallSendState === "already-sent") return "Sudah Terkirim";
    if (wallSendState === "simulated") return "Simulasi Terkirim";
    if (wallSendState === "error") return "Coba Kirim Lagi";
    return wallCapability.buttonLabel;
  })();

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
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-4 md:p-6">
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
                borderRadius: chrome.controlBorderRadius,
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
        className="flex max-h-[56dvh] shrink-0 flex-col border-t pb-[max(0.6rem,env(safe-area-inset-bottom))] md:h-full md:max-h-none md:w-[320px] md:border-l md:border-t-0 md:pb-0"
        style={{
          borderColor: theme.borderColor,
          backgroundColor: theme.surfaceColor,
        }}
      >
        <div className="min-h-0 flex-1 overflow-y-auto md:flex md:flex-col">
          <div
            className="flex shrink-0 items-center justify-between border-b px-3 md:px-4 md:pt-1.5"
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
                    className="relative min-h-[44px] md:min-h-[40px] whitespace-nowrap px-2.5 text-xs font-medium transition cursor-pointer md:px-3"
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
          <div className="h-[72px] shrink-0 overflow-hidden md:h-auto md:min-h-0 md:flex-1 md:overflow-y-auto md:p-3">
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

          {/* Opt-in Photo Wall Submission Panel */}
          <section
            aria-label="Kirim ke Photo Wall"
            data-testid="photobooth-wall-panel"
            className="shrink-0 border-t px-3 py-2.5 md:px-4 md:py-3"
            style={{
              borderColor: theme.borderColor,
              backgroundColor: theme.surfaceElevatedColor,
            }}
          >
            {wallCapability.isBlocked ? (
              <div
                data-testid="photobooth-wall-unavailable"
                className="flex items-start gap-2 text-[11px] leading-snug"
                style={{ color: theme.mutedTextColor }}
              >
                <AlertCircle
                  size={14}
                  className="mt-0.5 shrink-0"
                  style={{ color: theme.accentColor }}
                />
                <span>{wallCapability.helperText}</span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-medium uppercase tracking-[0.14em]"
                    style={{ color: theme.accentColor }}
                  >
                    {wallCapability.isSimulated ? "Simulasi Photo Wall" : "Kirim ke Photo Wall"}
                  </span>
                </div>

                <input
                  type="text"
                  data-testid="photobooth-wall-guest-name"
                  value={wallGuestName}
                  onChange={(e) => onWallGuestNameChange(e.target.value)}
                  maxLength={60}
                  disabled={isWallSending || isWallSubmitted}
                  placeholder="Nama Anda (opsional)"
                  aria-label="Nama tamu untuk Photo Wall"
                  className="min-h-[44px] sm:min-h-[38px] w-full border px-2.5 text-base sm:text-xs outline-none transition disabled:opacity-60"
                  style={{
                    borderColor: theme.borderColor,
                    backgroundColor: theme.backgroundColor,
                    color: theme.textColor,
                    borderRadius: chrome.controlBorderRadius,
                  }}
                />

                <label
                  className="flex cursor-pointer items-start gap-2 text-[11px] leading-snug"
                  style={{ color: theme.mutedTextColor }}
                >
                  <input
                    type="checkbox"
                    data-testid="photobooth-wall-consent"
                    checked={wallConsent}
                    disabled={isWallSending || isWallSubmitted}
                    onChange={(e) => onWallConsentChange(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-current disabled:opacity-60"
                    style={{ accentColor: theme.accentColor }}
                  />
                  <span>
                    {wallCapability.isSimulated
                      ? "Simulasikan persetujuan kirim ke Photo Wall."
                      : "Izinkan foto ini tampil di Photo Wall setelah moderasi."}
                  </span>
                </label>

                <button
                  type="button"
                  data-testid="photobooth-wall-submit"
                  data-wall-state={wallSendState}
                  disabled={wallButtonDisabled}
                  onClick={onSendToWall}
                  className="flex min-h-[44px] md:min-h-[40px] w-full items-center justify-center gap-2 border px-3 py-2 text-xs font-medium whitespace-nowrap transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                  style={{
                    borderColor: theme.accentColor,
                    backgroundColor:
                      isWallSubmitted ? "transparent" : theme.backgroundColor,
                    color: isWallSubmitted ? theme.accentColor : theme.textColor,
                    borderRadius: chrome.controlBorderRadius,
                  }}
                >
                  {isWallSending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : isWallSubmitted ? (
                    <Check size={14} />
                  ) : (
                    <Send size={13} />
                  )}
                  <span>{wallButtonText}</span>
                </button>

                {wallMessage && (
                  <p
                    data-testid="photobooth-wall-status"
                    role={wallSendState === "error" ? "alert" : "status"}
                    aria-live="polite"
                    className="text-[11px] leading-snug"
                    style={{
                      color:
                        wallSendState === "error"
                          ? resolveGuestExperienceTheme({ templateId: theme.templateId }).errorColor
                          : isWallSubmitted
                            ? theme.accentColor
                            : theme.mutedTextColor,
                    }}
                  >
                    {wallMessage}
                    {wallSendState === "sent-approved" && invitationSlug && (
                      <>
                        {" "}
                        <a
                          href={`/i/${encodeURIComponent(invitationSlug)}/wall`}
                          rel="noopener"
                          className="underline underline-offset-2"
                        >
                          Lihat Photo Wall
                        </a>
                      </>
                    )}
                  </p>
                )}

                {!wallMessage && (
                  <p
                    className="text-[10px] leading-snug"
                    style={{ color: theme.mutedTextColor }}
                  >
                    {wallCapability.helperText}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Primary & secondary actions (Download always prominent and independent of upload) */}
        <div
          className="shrink-0 border-t px-3 pt-2 md:px-4 md:py-3"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex items-center gap-1.5 sm:gap-2 md:flex-col md:items-stretch">
            <button
              type="button"
              data-testid="photobooth-download"
              onClick={handleDownload}
              className="flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium whitespace-nowrap transition hover:brightness-110 cursor-pointer sm:gap-2 sm:px-4 sm:text-sm md:flex-none"
              style={{
                backgroundColor: theme.accentColor,
                color: resolveGuestExperienceTheme({ templateId: theme.templateId }).accentInk,
                borderRadius: chrome.controlBorderRadius,
              }}
            >
              {downloaded ? <Check size={15} /> : <Download size={15} />}
              {downloaded ? "Tersimpan" : "Unduh Foto"}
            </button>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 md:grid md:grid-cols-2">
              {canShare && (
                <button
                  type="button"
                  data-testid="photobooth-share"
                  onClick={handleShare}
                  aria-label="Bagikan hasil foto"
                  className="flex h-[44px] w-[44px] shrink-0 items-center justify-center border transition hover:opacity-90 cursor-pointer md:col-span-2 md:w-full md:gap-2"
                  style={{
                    borderColor: theme.borderColor,
                    color: theme.textColor,
                    backgroundColor: theme.surfaceElevatedColor,
                    borderRadius: chrome.controlBorderRadius,
                  }}
                >
                  <Share2 size={16} />
                  <span className="hidden text-xs font-medium md:inline">Bagikan</span>
                </button>
              )}

              <button
                type="button"
                data-testid="photobooth-retake"
                onClick={onRetake}
                className="flex min-h-[44px] items-center justify-center gap-1 border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition hover:opacity-90 cursor-pointer sm:gap-1.5 sm:px-3 sm:text-sm"
                style={{
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                  backgroundColor: theme.surfaceElevatedColor,
                  borderRadius: chrome.controlBorderRadius,
                }}
              >
                <RotateCcw size={14} />
                Ulangi
              </button>

              <button
                type="button"
                data-testid="photobooth-done"
                onClick={onClose}
                className="flex min-h-[44px] items-center justify-center border px-2.5 py-2 text-xs whitespace-nowrap transition hover:opacity-90 cursor-pointer sm:px-3 sm:text-sm"
                style={{
                  borderColor: theme.borderColor,
                  color: theme.mutedTextColor,
                  borderRadius: chrome.controlBorderRadius,
                }}
              >
                Tutup
              </button>
            </div>
          </div>

          <p
            className="mt-2 hidden items-center justify-center gap-1.5 text-center text-[11px] leading-snug md:flex"
            style={{ color: theme.mutedTextColor }}
          >
            <ShieldCheck size={13} className="shrink-0" style={{ color: theme.accentColor }} />
            <span>Foto diproses langsung di perangkat Anda dan tidak otomatis diunggah.</span>
          </p>
        </div>
      </aside>
    </div>
  );
}

