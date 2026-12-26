"use client";

import { Camera, ImagePlus, SwitchCamera, Timer } from "lucide-react";
import type {
  PhotoboothFilterId,
  PhotoboothFrameId,
  PhotoboothLayoutId,
  PhotoboothThemeTokens,
} from "../types";
import { PhotoboothFilterPicker } from "./PhotoboothFilterPicker";
import { PhotoboothFramePicker } from "./PhotoboothFramePicker";
import { PhotoboothLayoutPicker } from "./PhotoboothLayoutPicker";

export type StudioPickerTab = "filter" | "frame" | "layout";

export function PhotoboothToolbar({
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
  const tabs: Array<{ id: StudioPickerTab; label: string }> = [
    { id: "filter", label: "Filter" },
    { id: "frame", label: "Bingkai" },
    { id: "layout", label: "Layout" },
  ];

  return (
    <div
      className="border-t pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      style={{
        borderColor: theme.borderColor,
        backgroundColor: theme.surfaceColor,
      }}
    >
      {/* Picker mode tabs */}
      <div
        role="tablist"
        aria-label="Opsi studio"
        className="flex items-center justify-center gap-1 border-b px-3 pt-1"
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
              className="relative min-h-[40px] min-w-[76px] whitespace-nowrap px-3 text-xs font-medium tracking-wide transition cursor-pointer"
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

      {/* Active picker tray */}
      <div className="min-h-[82px]">
        {activeTab === "filter" && (
          <PhotoboothFilterPicker
            selectedFilterId={filterId}
            theme={theme}
            onSelect={onFilterChange}
          />
        )}
        {activeTab === "frame" && (
          <PhotoboothFramePicker
            selectedFrameId={frameId}
            theme={theme}
            onSelect={onFrameChange}
          />
        )}
        {activeTab === "layout" && (
          <PhotoboothLayoutPicker
            selectedLayoutId={layoutId}
            theme={theme}
            disabled={captureDisabled}
            onSelect={onLayoutChange}
          />
        )}
      </div>

      {/* Primary shutter & secondary quick actions */}
      <div className="flex items-center justify-between gap-2 px-4 pt-1">
        <div className="flex items-center gap-1.5">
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
            }}
          >
            <Timer size={15} strokeWidth={1.6} />
            <span>{timerSeconds}d</span>
          </button>
        </div>

        {/* Center Shutter Button (>= 64px touch target) */}
        <button
          type="button"
          data-testid="photobooth-capture-button"
          disabled={captureDisabled}
          onClick={onCapture}
          aria-label={captureLabel}
          className="relative flex h-16 w-16 min-h-[64px] min-w-[64px] items-center justify-center rounded-full border-2 transition active:scale-95 cursor-pointer disabled:opacity-50"
          style={{
            borderColor: theme.accentColor,
            backgroundColor: theme.accentColor,
            color: theme.isDarkTheme ? "#141210" : "#FFFFFF",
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

        <div className="flex items-center justify-end gap-1.5 min-w-[94px]">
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
              }}
            >
              <SwitchCamera size={18} strokeWidth={1.6} />
            </button>
          ) : (
            <span className="h-11 w-11" aria-hidden />
          )}
        </div>
      </div>
    </div>
  );
}
