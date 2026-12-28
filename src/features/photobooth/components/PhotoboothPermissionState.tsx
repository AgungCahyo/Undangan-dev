"use client";

import { Camera, ImagePlus, MonitorPlay, ShieldCheck } from "lucide-react";
import {
  getSealBorderRadius,
  resolvePhotoboothModalChrome,
} from "../presets/modal-chrome";
import { extractCoupleMonogram } from "../presets/template-presets";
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
  const monogram = extractCoupleMonogram(coupleNames);

  return (
    <div
      data-testid="photobooth-permission-state"
      className="flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center"
      style={{
        backgroundColor: theme.surfaceColor,
        color: theme.textColor,
      }}
    >
      <div
        className="mb-5 flex h-16 w-16 items-center justify-center border"
        style={{
          borderColor: theme.accentColor,
          backgroundColor:
            chrome.sealShape === "wax" ? theme.accentColor : theme.accentSoftColor,
          color:
            chrome.sealShape === "wax"
              ? theme.isDarkTheme
                ? "#141210"
                : "#FFFDF9"
              : theme.accentColor,
          borderRadius: getSealBorderRadius(chrome.sealShape),
          borderStyle: chrome.headerBorderStyle === "dashed" ? "dashed" : "solid",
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

      <p
        className="mb-2 text-[11px] font-medium uppercase tracking-[0.22em]"
        style={{ color: theme.accentColor }}
      >
        {isEditorMode ? `Mode Simulasi · ${chrome.eyebrowLabel}` : chrome.eyebrowLabel}
      </p>

      <h2
        className="max-w-sm text-2xl font-medium leading-tight tracking-tight"
        style={{ fontFamily: theme.headingFont }}
      >
        {pausedFromTab
          ? "Kamera Dijeda Sementara"
          : isEditorMode
            ? `Pratinjau ${theme.themeName}`
            : `Abadikan Momen ${coupleNames}`}
      </h2>

      <p
        className="mt-3 max-w-sm text-sm leading-relaxed"
        style={{ color: theme.mutedTextColor }}
      >
        {pausedFromTab
          ? "Kamera otomatis dimatikan saat tab tidak aktif demi privasi. Aktifkan kembali saat kamu siap."
          : isEditorMode
            ? theme.compositionSummary ??
              "Di dalam editor, kamu dapat menguji bingkai, filter, dan layout dengan aman tanpa membuka kamera perangkat."
            : theme.compositionSummary ??
              "Buka kamera untuk memotret dengan filter dan bingkai bertema undangan, lalu simpan hasilnya langsung ke perangkatmu."}
      </p>

      <div className="mt-7 flex w-full max-w-xs flex-col gap-3">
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
              color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
              borderRadius: chrome.controlBorderRadius,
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
              color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
              borderRadius: chrome.controlBorderRadius,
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
        className="mt-6 flex max-w-xs items-center justify-center gap-1.5 text-[11px] leading-snug"
        style={{ color: theme.mutedTextColor }}
      >
        <ShieldCheck size={14} className="shrink-0" style={{ color: theme.accentColor }} />
        <span>Foto diproses langsung di perangkatmu dan tidak otomatis diunggah.</span>
      </p>
    </div>
  );
}
