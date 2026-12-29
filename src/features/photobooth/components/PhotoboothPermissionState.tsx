"use client";

import { Camera, ImagePlus, MonitorPlay, ShieldCheck } from "lucide-react";
import {
  getSealBorderRadius,
  resolvePhotoboothModalChrome,
} from "../presets/modal-chrome";
import { extractCoupleMonogram } from "../presets/template-presets";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import type { PhotoboothRenderMode, PhotoboothThemeTokens } from "../types";

export function PhotoboothPermissionState({
  theme,
  renderMode,
  coupleNames,
  pausedFromTab,
  onRequestCamera,
  onStartSimulation,
  onPickGallery,
}: {
  theme: PhotoboothThemeTokens;
  renderMode: PhotoboothRenderMode;
  coupleNames: string;
  pausedFromTab?: boolean;
  onRequestCamera: () => void;
  onStartSimulation: () => void;
  onPickGallery: () => void;
}) {
  const isEditorMode = renderMode === "editor";
  const chrome = resolvePhotoboothModalChrome(theme);
  const guestTheme = resolveGuestExperienceTheme({ templateId: theme.templateId });
  const monogram = extractCoupleMonogram(coupleNames);

  const isPoster = guestTheme.compositionKind === "poster-ticket";
  const isMagazine = guestTheme.compositionKind === "magazine-masthead";
  const isCinema = guestTheme.compositionKind === "cinema-35mm";
  const isPostcard = guestTheme.compositionKind === "riviera-postcard";
  const isCrop = guestTheme.compositionKind === "proof-crop";
  const isDouble =
    guestTheme.compositionKind === "heritage-ceremonial" ||
    guestTheme.compositionKind === "velvet-crest" ||
    guestTheme.compositionKind === "maritime-double" ||
    guestTheme.compositionKind === "estate-linen";
  const isArch =
    guestTheme.compositionKind === "herbarium-arch" ||
    guestTheme.compositionKind === "conservatory-arch" ||
    guestTheme.compositionKind === "sunlit-arch";
  const isLeftAligned = isMagazine || guestTheme.compositionKind === "minimal-index";

  return (
    <div
      data-testid="photobooth-permission-state"
      data-composition-kind={guestTheme.compositionKind}
      className="flex h-full w-full flex-col items-center justify-center px-5 py-6 sm:px-8 sm:py-8 overflow-y-auto"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
      }}
    >
      <div
        className={`relative w-full max-w-md px-6 sm:px-9 ${
          isArch ? "pt-11 pb-8" : "py-8 sm:py-10"
        } ${isLeftAligned ? "text-left" : "text-center"}`}
        style={{
          backgroundColor: theme.surfaceColor,
          borderColor: theme.borderColor,
          borderStyle: isPostcard ? "dashed" : isDouble ? "double" : "solid",
          borderWidth: isDouble ? "3px" : guestTheme.borderWidth,
          borderRadius: isArch
            ? "9999px 9999px 14px 14px"
            : isPoster
              ? "20px"
              : chrome.dialogBorderRadius,
          boxShadow: isPoster
            ? `6px 6px 0 ${theme.textColor}`
            : theme.isDarkTheme
              ? "0 20px 52px -24px rgba(0,0,0,0.75)"
              : "0 14px 40px -28px rgba(0,0,0,0.18)",
        }}
      >
        {isCrop && (
          <>
            <span className="pointer-events-none absolute -top-1 -left-1 w-3.5 h-3.5 border-t border-l" style={{ borderColor: theme.textColor }} aria-hidden="true" />
            <span className="pointer-events-none absolute -top-1 -right-1 w-3.5 h-3.5 border-t border-r" style={{ borderColor: theme.textColor }} aria-hidden="true" />
            <span className="pointer-events-none absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b border-l" style={{ borderColor: theme.textColor }} aria-hidden="true" />
            <span className="pointer-events-none absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b border-r" style={{ borderColor: theme.textColor }} aria-hidden="true" />
          </>
        )}

        {isCinema && (
          <div className="mb-5 flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: theme.borderColor }} aria-hidden="true">
            <span className="text-[9px] uppercase tracking-[0.28em]" style={{ color: theme.accentColor }}>
              ● REC · 35MM
            </span>
            <span className="flex gap-1.5">
              <span className="w-1.5 h-2.5 border" style={{ borderColor: theme.accentColor }} />
              <span className="w-1.5 h-2.5 border" style={{ borderColor: theme.accentColor }} />
              <span className="w-1.5 h-2.5 border" style={{ borderColor: theme.accentColor }} />
            </span>
          </div>
        )}

        {isMagazine && (
          <div className="mb-5 flex items-center justify-between border-b-2 pb-2.5" style={{ borderColor: theme.textColor }}>
            <span className="text-[10px] font-bold uppercase tracking-[0.24em]" style={{ color: theme.accentColor }}>
              {chrome.eyebrowLabel}
            </span>
            <span className="text-[10px] font-semibold tabular-nums" style={{ color: theme.mutedTextColor }}>
              ED. 01
            </span>
          </div>
        )}

        <div
          className={`mb-5 flex h-16 w-16 items-center justify-center ${
            isPoster ? "border-2" : "border"
          } ${isLeftAligned ? "" : "mx-auto"}`}
          style={{
            borderColor: isPoster ? "#1C1815" : theme.accentColor,
            backgroundColor: isPoster
              ? "#FFC928"
              : chrome.sealShape === "wax"
                ? theme.accentColor
                : theme.accentSoftColor,
            color: isPoster
              ? "#1C1815"
              : chrome.sealShape === "wax"
                ? guestTheme.accentInk
                : theme.accentColor,
            borderRadius: getSealBorderRadius(chrome.sealShape),
            borderStyle: chrome.headerBorderStyle === "dashed" ? "dashed" : "solid",
            boxShadow: isPoster ? "3px 3px 0 #1C1815" : undefined,
          }}
        >
          {isEditorMode ? (
            <MonitorPlay size={26} strokeWidth={1.6} />
          ) : chrome.sealShape === "wax" || chrome.sealShape === "octagon" ? (
            <span className="text-base font-semibold tracking-wider" style={{ fontFamily: theme.headingFont }}>
              {monogram}
            </span>
          ) : (
            <Camera size={26} strokeWidth={1.6} />
          )}
        </div>

        {!isMagazine && (
          <p
            className="mb-2 text-[10px] font-medium uppercase tracking-[0.24em]"
            style={{ color: theme.accentColor }}
          >
            {isEditorMode ? `Mode Simulasi · ${chrome.eyebrowLabel}` : chrome.eyebrowLabel}
          </p>
        )}

        <h2
          className={`text-2xl leading-tight ${
            isMagazine ? "font-semibold uppercase tracking-[0.02em]" : "font-medium tracking-tight"
          }`}
          style={{ fontFamily: theme.headingFont }}
        >
          {pausedFromTab
            ? "Kamera Dijeda Sementara"
            : isEditorMode
              ? `Pratinjau ${theme.themeName}`
              : `Abadikan Momen ${coupleNames}`}
        </h2>

        <p
          className="mt-3 text-sm leading-relaxed"
          style={{ color: theme.mutedTextColor }}
        >
          {pausedFromTab
            ? "Kamera otomatis dimatikan saat tab tidak aktif demi privasi. Aktifkan kembali saat Anda siap."
            : isEditorMode
              ? theme.compositionSummary ??
                "Di dalam editor, Anda dapat menguji bingkai, filter, dan layout dengan aman tanpa membuka kamera perangkat."
              : theme.compositionSummary ??
                "Buka kamera untuk memotret dengan filter dan bingkai bertema undangan, lalu simpan hasilnya langsung ke perangkat Anda."}
        </p>

        <div className={`mt-7 flex w-full flex-col gap-3 ${isLeftAligned ? "max-w-sm" : "max-w-xs mx-auto"}`}>
          {isEditorMode ? (
            <button
              type="button"
              data-testid="photobooth-start-simulation"
              onClick={onStartSimulation}
              className={`flex min-h-[48px] w-full items-center justify-center gap-2 px-5 py-3 text-sm font-medium tracking-wide transition hover:brightness-110 cursor-pointer ${
                chrome.ctaLabelStyle === "uppercase" ? "uppercase text-xs tracking-[0.16em]" : ""
              }`}
              style={{
                backgroundColor: theme.accentColor,
                color: guestTheme.accentInk,
                borderRadius: chrome.controlBorderRadius,
                boxShadow: isPoster ? `3px 3px 0 ${theme.textColor}` : undefined,
              }}
            >
              <MonitorPlay size={18} strokeWidth={1.7} />
              Mulai Simulasi Studio
            </button>
          ) : (
            <button
              type="button"
              data-testid="photobooth-enable-camera"
              onClick={onRequestCamera}
              className={`flex min-h-[48px] w-full items-center justify-center gap-2 px-5 py-3 text-sm font-medium tracking-wide transition hover:brightness-110 cursor-pointer ${
                chrome.ctaLabelStyle === "uppercase" ? "uppercase text-xs tracking-[0.16em]" : ""
              }`}
              style={{
                backgroundColor: theme.accentColor,
                color: guestTheme.accentInk,
                borderRadius: chrome.controlBorderRadius,
                boxShadow: isPoster ? `3px 3px 0 ${theme.textColor}` : undefined,
              }}
            >
              <Camera size={18} strokeWidth={1.7} />
              {pausedFromTab ? "Aktifkan Kembali Kamera" : "Aktifkan Kamera"}
            </button>
          )}

          <button
            type="button"
            data-testid="photobooth-upload-fallback"
            onClick={onPickGallery}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 border px-5 py-2.5 text-sm font-medium transition hover:opacity-90 cursor-pointer"
            style={{
              borderColor: theme.borderColor,
              color: theme.textColor,
              backgroundColor: "transparent",
              borderRadius: chrome.controlBorderRadius,
            }}
          >
            <ImagePlus size={17} strokeWidth={1.6} />
            Pilih Foto dari Galeri
          </button>

          {isEditorMode && (
            <button
              type="button"
              data-testid="photobooth-enable-camera-editor"
              onClick={onRequestCamera}
              className="min-h-[44px] w-full px-4 py-2 text-xs underline underline-offset-4 transition hover:opacity-80 cursor-pointer"
              style={{ color: theme.mutedTextColor }}
            >
              Uji dengan kamera perangkat
            </button>
          )}
        </div>

        <p
          className={`mt-6 flex items-center gap-1.5 text-[11px] leading-snug ${
            isLeftAligned ? "justify-start" : "justify-center"
          }`}
          style={{ color: theme.mutedTextColor }}
        >
          <ShieldCheck size={14} className="shrink-0" style={{ color: theme.accentColor }} />
          <span>Foto diproses langsung di perangkat Anda dan tidak otomatis diunggah.</span>
        </p>
      </div>
    </div>
  );
}
