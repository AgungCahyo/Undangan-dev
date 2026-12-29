"use client";

import { memo } from "react";
import { Camera, ImagePlus, SwitchCamera, Timer } from "lucide-react";
import type {
  PhotoboothFilterId,
  PhotoboothFrameId,
  PhotoboothLayoutId,
  PhotoboothThemeTokens,
} from "../types";
import { resolvePhotoboothModalChrome } from "../presets/modal-chrome";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import { PhotoboothFilterPicker } from "./PhotoboothFilterPicker";
import { PhotoboothFramePicker } from "./PhotoboothFramePicker";
import { PhotoboothLayoutPicker } from "./PhotoboothLayoutPicker";

export type StudioPickerTab = "filter" | "frame" | "layout";

export const PhotoboothToolbar = memo(function PhotoboothToolbar({
  activeTab,
  onTabChange,
  filterId,
  frameId,
  layoutId,
  onFilterChange,
  onFrameChange,
  onLayoutChange,
  timerSeconds,
  onToggleTimer,
  canSwitchCamera,
  onSwitchCamera,
  onPickGallery,
  onCapture,
  captureDisabled,
  captureLabel,
  isSimulated,
  theme,
}: {
  activeTab: StudioPickerTab;
  onTabChange: (tab: StudioPickerTab) => void;
  filterId: PhotoboothFilterId;
  frameId: PhotoboothFrameId;
  layoutId: PhotoboothLayoutId;
  onFilterChange: (id: PhotoboothFilterId) => void;
  onFrameChange: (id: PhotoboothFrameId) => void;
  onLayoutChange: (id: PhotoboothLayoutId) => void;
  timerSeconds: number;
  onToggleTimer: () => void;
  canSwitchCamera: boolean;
  onSwitchCamera: () => void;
  onPickGallery: () => void;
  onCapture: () => void;
  captureDisabled: boolean;
  captureLabel: string;
  isSimulated: boolean;
  theme: PhotoboothThemeTokens;
}) {
  const chrome = resolvePhotoboothModalChrome(theme);
  const tabs: Array<{ id: StudioPickerTab; label: string }> = [
    { id: "filter", label: "Filter" },
    { id: "frame", label: "Bingkai" },
    { id: "layout", label: "Layout" },
  ];

  return (
    <aside
      aria-label="Kontrol studio photobooth"
      className="flex shrink-0 flex-col border-t pb-[max(0.75rem,env(safe-area-inset-bottom))] md:h-full md:w-[320px] md:border-l md:border-t-0 md:pb-0"
      style={{
        borderColor: theme.borderColor,
        backgroundColor: theme.surfaceColor,
      }}
    >
      {/* 1. Creative Controls (Tabbed Pickers) */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          role="tablist"
          aria-label="Kontrol kreatif"
          className="flex shrink-0 items-center justify-center gap-1 border-b px-3 pt-1 md:justify-start md:px-4 md:pt-2"
          style={{ borderColor: theme.borderColor }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`photobooth-tab-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                className="relative min-h-[44px] min-w-[74px] whitespace-nowrap px-3 text-xs font-medium tracking-wide transition cursor-pointer"
                style={{
                  color: active ? theme.textColor : theme.mutedTextColor,
                }}
              >
                {tab.label}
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

        {/* Fixed-height picker tray on mobile prevents camera stage jumping on tab switch */}
        <div className="h-[88px] shrink-0 overflow-hidden md:h-auto md:min-h-0 md:flex-1 md:overflow-y-auto md:p-3">
          <div className="md:hidden">
            {activeTab === "filter" && (
              <PhotoboothFilterPicker
                selectedFilterId={filterId}
                theme={theme}
                layoutMode="scroll"
                onSelect={onFilterChange}
              />
            )}
            {activeTab === "frame" && (
              <PhotoboothFramePicker
                selectedFrameId={frameId}
                theme={theme}
                layoutMode="scroll"
                onSelect={onFrameChange}
              />
            )}
            {activeTab === "layout" && (
              <PhotoboothLayoutPicker
                selectedLayoutId={layoutId}
                theme={theme}
                layoutMode="scroll"
                disabled={captureDisabled}
                onSelect={onLayoutChange}
              />
            )}
          </div>

          <div className="hidden md:block">
            {activeTab === "filter" && (
              <PhotoboothFilterPicker
                selectedFilterId={filterId}
                theme={theme}
                layoutMode="grid"
                onSelect={onFilterChange}
              />
            )}
            {activeTab === "frame" && (
              <PhotoboothFramePicker
                selectedFrameId={frameId}
                theme={theme}
                layoutMode="grid"
                onSelect={onFrameChange}
              />
            )}
            {activeTab === "layout" && (
              <PhotoboothLayoutPicker
                selectedLayoutId={layoutId}
                theme={theme}
                layoutMode="grid"
                disabled={captureDisabled}
                onSelect={onLayoutChange}
              />
            )}
          </div>
        </div>
      </div>

      {/* 2. Camera Actions + 3. Capture Actions */}
      <div
        className="shrink-0 border-t px-4 pt-2.5 md:px-4 md:py-4"
        style={{ borderColor: theme.borderColor }}
      >
        {/* Mobile thumb-friendly row */}
        <div className="flex items-center justify-between gap-2 md:hidden">
          <div className="flex min-w-[94px] items-center gap-1.5">
            <button
              type="button"
              onClick={onPickGallery}
              disabled={captureDisabled}
              aria-label="Pilih foto dari galeri"
              title="Pilih foto dari galeri"
              data-testid="photobooth-toolbar-upload"
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center border transition hover:opacity-90 cursor-pointer disabled:opacity-45"
              style={{
                borderColor: theme.borderColor,
                color: theme.textColor,
                backgroundColor: theme.surfaceElevatedColor,
                borderRadius: chrome.controlBorderRadius,
              }}
            >
              <ImagePlus size={18} strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={onToggleTimer}
              disabled={captureDisabled}
              aria-label={`Timer ${timerSeconds === 0 ? "mati" : `${timerSeconds} detik`}`}
              title={timerSeconds === 0 ? "Timer mati" : `Timer ${timerSeconds} detik`}
              data-testid="photobooth-toggle-timer"
              className="flex h-11 min-h-[44px] min-w-[44px] items-center justify-center gap-1 border px-2 text-xs font-medium tabular-nums transition hover:opacity-90 cursor-pointer disabled:opacity-45"
              style={{
                borderColor: timerSeconds > 0 ? theme.accentColor : theme.borderColor,
                color: timerSeconds > 0 ? theme.accentColor : theme.textColor,
                backgroundColor: timerSeconds > 0 ? theme.accentSoftColor : theme.surfaceElevatedColor,
                borderRadius: chrome.controlBorderRadius,
              }}
            >
              <Timer size={15} strokeWidth={1.6} />
              <span>{timerSeconds} dtk</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="photobooth-capture-button"
            disabled={captureDisabled}
            onClick={onCapture}
            aria-label={captureLabel}
            className="relative flex h-16 w-16 min-h-[64px] min-w-[64px] items-center justify-center rounded-full border-2 transition active:scale-95 cursor-pointer disabled:opacity-50"
            style={{
              borderColor:
                chrome.compositionId === "celebration-confetti-arch"
                  ? "#1C1815"
                  : theme.accentColor,
              backgroundColor: theme.accentColor,
              color: resolveGuestExperienceTheme({ templateId: theme.templateId }).accentInk,
              boxShadow:
                chrome.compositionId === "celebration-confetti-arch"
                  ? "3px 3px 0 #1C1815"
                  : undefined,
            }}
          >
            <span
              aria-hidden
              className="flex h-12 w-12 items-center justify-center rounded-full border"
              style={{
                borderColor: theme.isDarkTheme
                  ? "rgba(20, 18, 16, 0.35)"
                  : "rgba(255, 255, 255, 0.45)",
              }}
            >
              <Camera size={22} strokeWidth={1.8} />
            </span>
          </button>

          <div className="flex min-w-[94px] items-center justify-end gap-1.5">
            {!isSimulated && canSwitchCamera ? (
              <button
                type="button"
                onClick={onSwitchCamera}
                disabled={captureDisabled}
                aria-label="Ganti kamera depan atau belakang"
                title="Ganti kamera"
                data-testid="photobooth-switch-camera"
                className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center border transition hover:opacity-90 cursor-pointer disabled:opacity-45"
                style={{
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                  backgroundColor: theme.surfaceElevatedColor,
                  borderRadius: chrome.controlBorderRadius,
                }}
              >
                <SwitchCamera size={18} strokeWidth={1.6} />
              </button>
            ) : (
              <span className="h-11 w-11" aria-hidden />
            )}
          </div>
        </div>

        {/* Desktop structured panel controls */}
        <div className="hidden flex-col gap-3 md:flex">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onPickGallery}
              disabled={captureDisabled}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 border px-2 py-2 text-[11px] font-medium transition hover:opacity-90 cursor-pointer disabled:opacity-45"
              style={{
                borderColor: theme.borderColor,
                color: theme.textColor,
                backgroundColor: theme.surfaceElevatedColor,
                borderRadius: chrome.controlBorderRadius,
              }}
            >
              <ImagePlus size={16} strokeWidth={1.6} />
              <span>Galeri</span>
            </button>

            <button
              type="button"
              onClick={onToggleTimer}
              disabled={captureDisabled}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 border px-2 py-2 text-[11px] font-medium tabular-nums transition hover:opacity-90 cursor-pointer disabled:opacity-45"
              style={{
                borderColor: timerSeconds > 0 ? theme.accentColor : theme.borderColor,
                color: timerSeconds > 0 ? theme.accentColor : theme.textColor,
                backgroundColor: timerSeconds > 0 ? theme.accentSoftColor : theme.surfaceElevatedColor,
                borderRadius: chrome.controlBorderRadius,
              }}
            >
              <Timer size={16} strokeWidth={1.6} />
              <span>{timerSeconds === 0 ? "Instan" : `${timerSeconds} detik`}</span>
            </button>

            <button
              type="button"
              onClick={onSwitchCamera}
              disabled={captureDisabled || isSimulated || !canSwitchCamera}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 border px-2 py-2 text-[11px] font-medium transition hover:opacity-90 cursor-pointer disabled:opacity-40"
              style={{
                borderColor: theme.borderColor,
                color: theme.textColor,
                backgroundColor: theme.surfaceElevatedColor,
                borderRadius: chrome.controlBorderRadius,
              }}
            >
              <SwitchCamera size={16} strokeWidth={1.6} />
              <span>Kamera</span>
            </button>
          </div>

          <button
            type="button"
            disabled={captureDisabled}
            onClick={onCapture}
            aria-label={captureLabel}
            data-testid="photobooth-capture-button-desktop"
            className="flex min-h-[52px] w-full items-center justify-center gap-2.5 px-5 py-3 text-sm font-medium tracking-wide transition hover:brightness-110 active:scale-[0.99] cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: theme.accentColor,
              color: resolveGuestExperienceTheme({ templateId: theme.templateId }).accentInk,
              borderRadius: chrome.controlBorderRadius,
              border:
                chrome.compositionId === "celebration-confetti-arch"
                  ? "2px solid #1C1815"
                  : undefined,
              boxShadow:
                chrome.compositionId === "celebration-confetti-arch"
                  ? "4px 4px 0 #1C1815"
                  : undefined,
            }}
          >
            <Camera size={19} strokeWidth={1.8} />
            <span>{captureLabel}</span>
          </button>
        </div>
      </div>
    </aside>
  );
});
