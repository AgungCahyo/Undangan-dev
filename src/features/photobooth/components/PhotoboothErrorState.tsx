"use client";

import { AlertCircle, ExternalLink, ImagePlus, RotateCcw } from "lucide-react";
import { tryOpenExternalBrowser } from "@/src/lib/photobooth/in-app-browser";
import {
  getSealBorderRadius,
  resolvePhotoboothModalChrome,
} from "../presets/modal-chrome";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import type { PhotoboothErrorInfo, PhotoboothThemeTokens } from "../types";

export function PhotoboothErrorState({
  error,
  theme,
  onRetry,
  onPickGallery,
  onClose,
}: {
  error: PhotoboothErrorInfo;
  theme: PhotoboothThemeTokens;
  onRetry: () => void;
  onPickGallery: () => void;
  onClose: () => void;
}) {
  const chrome = resolvePhotoboothModalChrome(theme);
  const guestTheme = resolveGuestExperienceTheme({ templateId: theme.templateId });

  return (
    <div
      role="alert"
      data-testid="photobooth-error-state"
      data-error-code={error.code}
      className="flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center"
      style={{
        backgroundColor: theme.surfaceColor,
        color: theme.textColor,
      }}
    >
      <div
        className="mb-5 flex h-14 w-14 items-center justify-center border"
        style={{
          borderColor: guestTheme.errorColor,
          backgroundColor: guestTheme.errorBg,
          color: guestTheme.errorColor,
          borderRadius: getSealBorderRadius(chrome.sealShape),
        }}
      >
        <AlertCircle size={26} strokeWidth={1.6} />
      </div>

      <h2
        className="max-w-sm text-xl font-medium leading-tight"
        style={{ fontFamily: theme.headingFont }}
      >
        {error.title}
      </h2>

      <p
        className="mt-3 max-w-sm text-sm leading-relaxed"
        style={{ color: theme.mutedTextColor }}
      >
        {error.description}
      </p>

      {error.hint && (
        <div
          className="mt-4 max-w-sm border px-4 py-3 text-left text-xs leading-relaxed"
          style={{
            borderColor: theme.borderColor,
            backgroundColor: theme.surfaceElevatedColor,
            color: theme.textColor,
            borderRadius: chrome.controlBorderRadius,
          }}
        >
          <p>{error.hint}</p>
          <button
            type="button"
            onClick={tryOpenExternalBrowser}
            className="mt-2 inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 font-medium underline underline-offset-4 cursor-pointer"
            style={{ color: theme.accentColor }}
          >
            <ExternalLink size={13} />
            Buka di browser utama
          </button>
        </div>
      )}

      <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
        {error.canRetry && (
          <button
            type="button"
            data-testid="photobooth-retry-camera"
            onClick={onRetry}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium transition hover:brightness-110 cursor-pointer"
            style={{
              backgroundColor: theme.accentColor,
              color: guestTheme.accentInk,
              borderRadius: chrome.controlBorderRadius,
            }}
          >
            <RotateCcw size={16} />
            Coba Lagi
          </button>
        )}

        {error.canUploadFallback && (
          <button
            type="button"
            data-testid="photobooth-error-upload"
            onClick={onPickGallery}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 border px-5 py-2.5 text-sm font-medium transition hover:opacity-90 cursor-pointer"
            style={{
              borderColor: theme.borderColor,
              color: theme.textColor,
              borderRadius: chrome.controlBorderRadius,
            }}
          >
            <ImagePlus size={16} />
            Pilih Foto dari Galeri
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] w-full px-4 py-2 text-xs uppercase tracking-[0.16em] transition hover:opacity-80 cursor-pointer"
          style={{ color: theme.mutedTextColor }}
        >
          Tutup Studio
        </button>
      </div>
    </div>
  );
}
