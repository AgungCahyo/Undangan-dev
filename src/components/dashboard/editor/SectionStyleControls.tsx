"use client";

import { useState, type FocusEvent, type ReactNode } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import {
  FONT_FAMILY_OPTIONS,
  GRADIENT_PRESETS,
  getStyleOverrideKeys,
  getViewportStyleLayer,
  resolveEffectiveSectionStyle,
  type EditorViewport,
} from "@/src/modules/invitations/styles";
import type {
  FontFamilyToken,
  InvitationSection,
  MediaStyleData,
  SectionStyleFields,
} from "@/src/modules/invitations/schema";

/**
 * Keeps the focused form field visible above virtual keyboards inside
 * independently scrolling inspector drawers/sheets on mobile and tablet.
 */
export function scrollFocusedInputIntoView(event: FocusEvent<HTMLElement>) {
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const tag = target.tagName;
  if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") return;
  if (target instanceof HTMLInputElement && (target.type === "checkbox" || target.type === "range")) {
    return;
  }
  const scrollInto = () => {
    try {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      target.scrollIntoView();
    }
  };
  // Run once immediately and once after the mobile keyboard finishes resizing
  window.setTimeout(scrollInto, 60);
  window.setTimeout(scrollInto, 280);
}

/**
 * Reusable progressive-disclosure section for Level 2 ("Pengaturan lainnya")
 * and Level 3 ("Pengaturan lanjutan").
 */
export function InspectorCollapsible({
  level = 2,
  title,
  description,
  badge,
  defaultOpen = false,
  testId,
  children,
}: {
  level?: 2 | 3;
  title: string;
  description?: string;
  badge?: string | number;
  defaultOpen?: boolean;
  testId?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const isAdvanced = level === 3;

  return (
    <div
      data-testid={testId}
      className={`border transition-colors ${
        isAdvanced
          ? "border-[var(--border)] bg-[var(--bg-secondary)]/55"
          : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-secondary)]/70 transition-colors"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            {isAdvanced && (
              <SlidersHorizontal
                size={12}
                className="text-[var(--text-tertiary)] shrink-0"
                aria-hidden="true"
              />
            )}
            <span
              className={`font-body text-xs font-medium truncate ${
                isAdvanced ? "text-[var(--text-secondary)]" : "text-[var(--text-primary)]"
              }`}
            >
              {title}
            </span>
            {isAdvanced && (
              <span className="shrink-0 border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-body text-[9px] uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                Lanjutan
              </span>
            )}
            {badge !== undefined && badge !== 0 && badge !== "" && (
              <span className="shrink-0 bg-[var(--accent)]/15 text-[var(--accent)] px-1.5 py-0.5 font-body text-[10px] font-medium tabular-nums">
                {badge}
              </span>
            )}
          </div>
          {description && !open && (
            <p className="font-body text-[10px] text-[var(--text-tertiary)] mt-0.5 truncate">
              {description}
            </p>
          )}
        </div>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`shrink-0 text-[var(--text-tertiary)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && (
        <div className="px-3 pb-3 pt-2.5 border-t border-[var(--border-subtle)] space-y-3">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Beginner-friendly segmented preset buttons (replaces raw numeric dropdowns).
 */
export function PresetPillGroup<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
  columns,
}: {
  label: string;
  value: T | undefined;
  options: ReadonlyArray<{ value: T; label: string }>;
  disabled?: boolean;
  onChange: (next: T) => void;
  columns?: 2 | 3 | 4;
}) {
  const colClass =
    columns === 2
      ? "grid-cols-2"
      : columns === 4
      ? "grid-cols-2 sm:grid-cols-4"
      : "grid-cols-3";

  return (
    <div className="space-y-1.5">
      <span className="block font-body text-[11px] font-medium text-[var(--text-secondary)]">
        {label}
      </span>
      <div className={`grid ${colClass} gap-1`}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={`min-h-[38px] px-2 py-1.5 border font-body text-[11px] leading-tight transition-colors disabled:opacity-45 ${
                active
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface BreakpointBarProps {
  viewport: EditorViewport;
  section: InvitationSection;
  canEdit: boolean;
  onChangeViewport: (vp: EditorViewport) => void;
  onResetViewportOverrides: (vp: "tablet" | "mobile") => void;
}

export function BreakpointSwitcherBar({
  viewport,
  section,
  canEdit,
  onChangeViewport,
  onResetViewportOverrides,
}: BreakpointBarProps) {
  const tabletCount = getStyleOverrideKeys(section, "tablet").length;
  const mobileCount = getStyleOverrideKeys(section, "mobile").length;
  const currentCount = getStyleOverrideKeys(section, viewport).length;

  return (
    <div className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-body text-[11px] font-medium text-[var(--text-secondary)]">
          Penyesuaian per Layar
        </span>
        {viewport !== "desktop" && currentCount > 0 && canEdit && (
          <button
            type="button"
            onClick={() => onResetViewportOverrides(viewport)}
            className="inline-flex items-center gap-1 font-body text-[10px] text-amber-800 hover:underline"
          >
            <RotateCcw size={10} />
            Reset ({viewport === "tablet" ? "Tablet" : "HP"}) · {currentCount}
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 border border-[var(--border)] bg-[var(--bg-primary)]">
        {(
          [
            ["desktop", "Desktop", Monitor, 0],
            ["tablet", "Tablet", Tablet, tabletCount],
            ["mobile", "HP", Smartphone, mobileCount],
          ] as const
        ).map(([key, label, Icon, count], idx) => (
          <button
            key={key}
            type="button"
            aria-pressed={viewport === key}
            onClick={() => onChangeViewport(key)}
            className={`min-h-[38px] inline-flex items-center justify-center gap-1 py-1.5 font-body text-[11px] transition-colors ${
              idx > 0 ? "border-l border-[var(--border)]" : ""
            } ${
              viewport === key
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon size={12} />
            <span>{label}</span>
            {count > 0 && (
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  viewport === key ? "bg-amber-300" : "bg-[var(--accent)]"
                }`}
                title={`${count} penyesuaian khusus aktif`}
              />
            )}
          </button>
        ))}
      </div>
      <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
        {viewport === "desktop"
          ? "Berlaku untuk semua perangkat, kecuali diubah khusus pada layar Tablet atau HP."
          : `Perubahan di bawah hanya berlaku di layar ${
              viewport === "tablet" ? "Tablet" : "HP"
            }.`}
      </p>
    </div>
  );
}

function FieldLabel({
  label,
  isOverridden,
  onReset,
  canEdit,
  unit,
  valueDisplay,
}: {
  label: string;
  isOverridden: boolean;
  onReset?: () => void;
  canEdit: boolean;
  unit?: string;
  valueDisplay?: string | number;
}) {
  return (
    <div className="flex items-center justify-between gap-2 mb-1">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="font-body text-[11px] font-medium text-[var(--text-secondary)] truncate">
          {label}
        </span>
        {isOverridden && (
          <span
            className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0"
            title="Sudah disesuaikan dari desain awal"
          />
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {valueDisplay !== undefined && valueDisplay !== "" && (
          <span className="font-body text-[10px] tabular-nums text-[var(--text-tertiary)]">
            {valueDisplay}
            {unit ?? ""}
          </span>
        )}
        {isOverridden && canEdit && onReset && (
          <button
            type="button"
            onClick={onReset}
            title="Kembalikan ke bawaan desain"
            aria-label={`Reset ${label}`}
            className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <X size={11} />
          </button>
        )}
      </div>
    </div>
  );
}

function ColorInput({
  value,
  placeholder,
  disabled,
  onChange,
}: {
  value: string | undefined;
  placeholder: string;
  disabled: boolean;
  onChange: (next: string | undefined) => void;
}) {
  const swatchValue = value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#faf8f3";
  return (
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        disabled={disabled}
        value={swatchValue}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
        className="h-9 w-9 shrink-0 cursor-pointer border border-[var(--border)] bg-transparent p-0.5 disabled:opacity-50"
      />
      <input
        type="text"
        disabled={disabled}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => {
          const val = e.target.value;
          onChange(val === "" ? undefined : val);
        }}
        className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs font-mono"
      />
      {value && !disabled && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          title="Kembalikan warna tema"
          aria-label="Reset warna"
          className="h-9 w-8 shrink-0 inline-flex items-center justify-center border border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

/**
 * Clean Level 1/2 slider without intimidating raw numeric input box.
 */
function SimpleSliderField({
  label,
  value,
  fallback,
  min,
  max,
  step,
  unit,
  isOverridden,
  canEdit,
  onChange,
  onReset,
}: {
  label: string;
  value: number | undefined;
  fallback: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  isOverridden: boolean;
  canEdit: boolean;
  onChange: (val: number) => void;
  onReset: () => void;
}) {
  return (
    <div>
      <FieldLabel
        label={label}
        isOverridden={isOverridden}
        onReset={onReset}
        canEdit={canEdit}
        unit={value !== undefined ? unit : undefined}
        valueDisplay={value !== undefined ? value : `${fallback}${unit ?? ""} (bawaan)`}
      />
      <input
        type="range"
        aria-label={label}
        disabled={!canEdit}
        min={min}
        max={max}
        step={step}
        value={value ?? fallback}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-6 accent-[var(--accent)] disabled:opacity-40 cursor-pointer"
      />
    </div>
  );
}

/**
 * Precision slider + raw numeric input reserved for Level 3 ("Pengaturan lanjutan").
 */
function SliderField({
  label,
  value,
  fallback,
  min,
  max,
  step,
  unit,
  isOverridden,
  canEdit,
  onChange,
  onReset,
}: {
  label: string;
  value: number | undefined;
  fallback: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  isOverridden: boolean;
  canEdit: boolean;
  onChange: (val: number) => void;
  onReset: () => void;
}) {
  return (
    <div>
      <FieldLabel
        label={label}
        isOverridden={isOverridden}
        onReset={onReset}
        canEdit={canEdit}
        unit={value !== undefined ? unit : undefined}
        valueDisplay={value !== undefined ? value : `${fallback}${unit ?? ""} (bawaan)`}
      />
      <div className="flex items-center gap-2">
        <input
          type="range"
          aria-label={label}
          disabled={!canEdit}
          min={min}
          max={max}
          step={step}
          value={value ?? fallback}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 h-6 accent-[var(--accent)] disabled:opacity-40 cursor-pointer"
        />
        <input
          type="number"
          aria-label={`${label} (angka)`}
          disabled={!canEdit}
          min={min}
          max={max}
          step={step}
          value={value ?? ""}
          placeholder={String(fallback)}
          onChange={(e) => {
            if (e.target.value === "") {
              onReset();
              return;
            }
            const parsed = Number(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(Math.min(max, Math.max(min, parsed)));
            }
          }}
          className="w-16 min-h-[34px] border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-1 text-right font-body text-[11px] tabular-nums text-[var(--text-primary)]"
        />
      </div>
    </div>
  );
}

/**
 * 3-Level progressive photo controls:
 * - Level 1: Fit, Shape/Aspect, and simple Position presets
 * - Level 2 ("Pengaturan foto lainnya"): Focal sliders, corners, zoom, frame preset
 * - Level 3 ("Pengaturan lanjutan"): Opacity, brightness, contrast, saturation, exact frame width
 */
export function MediaStyleControlGroup({
  label,
  value,
  canEdit,
  showAspectRatio = true,
  onChange,
  onReset,
}: {
  label: string;
  value?: MediaStyleData;
  canEdit: boolean;
  showAspectRatio?: boolean;
  onChange: (patch: Partial<MediaStyleData>) => void;
  onReset: () => void;
}) {
  const posParts = (value?.objectPosition ?? "50% 50%").split(/\s+/);
  const posX = Number.parseInt(posParts[0] ?? "50", 10);
  const posY = Number.parseInt(posParts[1] ?? "50", 10);
  const focalX = Number.isFinite(posX) ? posX : 50;
  const focalY = Number.isFinite(posY) ? posY : 50;

  const activeFramePreset: "none" | "soft" | "bold" =
    (value?.borderWidth ?? 0) === 0
      ? "none"
      : (value?.borderWidth ?? 0) <= 3
      ? "soft"
      : "bold";

  const activePosPreset: "top" | "center" | "bottom" | undefined =
    focalX === 50 && focalY <= 25
      ? "top"
      : focalX === 50 && focalY >= 75
      ? "bottom"
      : focalX === 50 && focalY === 50
      ? "center"
      : undefined;

  return (
    <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
          {label}
        </span>
        {value && canEdit && (
          <button
            type="button"
            onClick={onReset}
            className="font-body text-[11px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] underline"
          >
            Reset Foto
          </button>
        )}
      </div>

      {/* Level 1 — Essential Photo Controls */}
      <div className={`grid gap-2 ${showAspectRatio ? "grid-cols-2" : "grid-cols-1"}`}>
        <div>
          <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
            Tampilan Foto
          </label>
          <select
            disabled={!canEdit}
            value={value?.objectFit ?? "cover"}
            onChange={(e) =>
              onChange({ objectFit: e.target.value as MediaStyleData["objectFit"] })
            }
            className="input-box !min-h-[44px] sm:!min-h-[38px] !py-1 !text-base sm:!text-xs"
          >
            <option value="cover">Penuhi Bingkai</option>
            <option value="contain">Tampilkan Utuh</option>
            <option value="fill">Sesuaikan Lebar</option>
          </select>
        </div>

        {showAspectRatio && (
          <div>
            <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
              Bentuk Foto
            </label>
            <select
              disabled={!canEdit}
              value={value?.aspectRatio ?? "auto"}
              onChange={(e) =>
                onChange({ aspectRatio: e.target.value as MediaStyleData["aspectRatio"] })
              }
              className="input-box !min-h-[44px] sm:!min-h-[38px] !py-1 !text-base sm:!text-xs"
            >
              <option value="auto">Otomatis</option>
              <option value="1/1">Persegi (1:1)</option>
              <option value="4/5">Tegak (4:5)</option>
              <option value="4/3">Klasik (4:3)</option>
              <option value="16/10">Lebar (16:10)</option>
              <option value="16/9">Melebar (16:9)</option>
              <option value="21/9">Panorama (21:9)</option>
            </select>
          </div>
        )}
      </div>

      <PresetPillGroup
        label="Posisi Fokus Foto"
        value={activePosPreset}
        disabled={!canEdit}
        options={[
          { value: "top", label: "Atas" },
          { value: "center", label: "Tengah" },
          { value: "bottom", label: "Bawah" },
        ]}
        onChange={(pos) =>
          onChange({
            objectPosition: pos === "top" ? "50% 20%" : pos === "bottom" ? "50% 80%" : "50% 50%",
          })
        }
      />

      {/* Level 2 — Additional Photo Settings */}
      <InspectorCollapsible
        level={2}
        title="Pengaturan foto lainnya"
        description="Fokus halus, sudut membulat, perbesaran, dan bingkai"
      >
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Geser Kiri-Kanan</span>
              <span className="tabular-nums">{focalX}%</span>
            </div>
            <input
              type="range"
              aria-label="Fokus Kiri-Kanan"
              disabled={!canEdit}
              min={0}
              max={100}
              value={focalX}
              onChange={(e) =>
                onChange({ objectPosition: `${e.target.value}% ${focalY}%` })
              }
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Geser Atas-Bawah</span>
              <span className="tabular-nums">{focalY}%</span>
            </div>
            <input
              type="range"
              aria-label="Fokus Atas-Bawah"
              disabled={!canEdit}
              min={0}
              max={100}
              value={focalY}
              onChange={(e) =>
                onChange({ objectPosition: `${focalX}% ${e.target.value}%` })
              }
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Sudut Membulat</span>
              <span className="tabular-nums">{value?.borderRadius ?? 0}px</span>
            </div>
            <input
              type="range"
              aria-label="Lengkungan Sudut Foto"
              disabled={!canEdit}
              min={0}
              max={64}
              value={value?.borderRadius ?? 0}
              onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Perbesaran</span>
              <span className="tabular-nums">{Math.round((value?.scale ?? 1) * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="Perbesaran Foto"
              disabled={!canEdit}
              min={0.6}
              max={2}
              step={0.05}
              value={value?.scale ?? 1}
              onChange={(e) => onChange({ scale: Number(e.target.value) })}
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
        </div>

        <PresetPillGroup
          label="Gaya Bingkai Foto"
          value={activeFramePreset}
          disabled={!canEdit}
          options={[
            { value: "none", label: "Tanpa" },
            { value: "soft", label: "Halus" },
            { value: "bold", label: "Tegas" },
          ]}
          onChange={(preset) => {
            if (preset === "none") {
              onChange({ borderWidth: 0 });
            } else if (preset === "soft") {
              onChange({
                borderWidth: 2,
                borderColor: value?.borderColor ?? "#e2ddd4",
              });
            } else {
              onChange({
                borderWidth: 6,
                borderColor: value?.borderColor ?? "#8c6d46",
              });
            }
          }}
        />

        {(value?.borderWidth ?? 0) > 0 && (
          <div>
            <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
              Warna Bingkai
            </label>
            <ColorInput
              value={value?.borderColor}
              placeholder="#e2ddd4"
              disabled={!canEdit}
              onChange={(next) => onChange({ borderColor: next })}
            />
          </div>
        )}
      </InspectorCollapsible>

      {/* Level 3 — Advanced Photo Tuning */}
      <InspectorCollapsible
        level={3}
        title="Pengaturan foto lanjutan"
        description="Cahaya, kontras, warna, dan ketebalan bingkai presisi"
      >
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Transparansi</span>
              <span className="tabular-nums">{Math.round((value?.opacity ?? 1) * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="Transparansi Foto"
              disabled={!canEdit}
              min={0.1}
              max={1}
              step={0.05}
              value={value?.opacity ?? 1}
              onChange={(e) => onChange({ opacity: Number(e.target.value) })}
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Kecerahan</span>
              <span className="tabular-nums">{value?.brightness ?? 1}</span>
            </div>
            <input
              type="range"
              aria-label="Kecerahan Foto"
              disabled={!canEdit}
              min={0.5}
              max={1.6}
              step={0.05}
              value={value?.brightness ?? 1}
              onChange={(e) => onChange({ brightness: Number(e.target.value) })}
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Kontras</span>
              <span className="tabular-nums">{value?.contrast ?? 1}</span>
            </div>
            <input
              type="range"
              aria-label="Kontras Foto"
              disabled={!canEdit}
              min={0.5}
              max={1.6}
              step={0.05}
              value={value?.contrast ?? 1}
              onChange={(e) => onChange({ contrast: Number(e.target.value) })}
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
              <span>Kejenuhan Warna</span>
              <span className="tabular-nums">{value?.saturate ?? 1}</span>
            </div>
            <input
              type="range"
              aria-label="Kejenuhan Warna Foto"
              disabled={!canEdit}
              min={0}
              max={2}
              step={0.05}
              value={value?.saturate ?? 1}
              onChange={(e) => onChange({ saturate: Number(e.target.value) })}
              className="w-full h-6 accent-[var(--accent)]"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-secondary)] mb-1">
            <span>Tebal Bingkai Presisi</span>
            <span className="tabular-nums">{value?.borderWidth ?? 0}px</span>
          </div>
          <input
            type="range"
            aria-label="Tebal Bingkai Foto"
            disabled={!canEdit}
            min={0}
            max={12}
            step={1}
            value={value?.borderWidth ?? 0}
            onChange={(e) => onChange({ borderWidth: Number(e.target.value) })}
            className="w-full h-6 accent-[var(--accent)]"
          />
        </div>
      </InspectorCollapsible>
    </div>
  );
}

type FramePreset = "none" | "soft" | "bold";
type SpacingPreset = "compact" | "normal" | "spacious";

function getFramePreset(effective: SectionStyleFields): FramePreset {
  const width = effective.borderWidth ?? 0;
  if (effective.borderStyle === "none" || width === 0) return "none";
  if (width >= 3) return "bold";
  return "soft";
}

function getSpacingPreset(effective: SectionStyleFields): SpacingPreset | undefined {
  const pt = effective.paddingTop;
  const pb = effective.paddingBottom;
  if (pt === undefined && pb === undefined) return undefined;
  const avg = ((pt ?? 80) + (pb ?? 80)) / 2;
  if (avg <= 56) return "compact";
  if (avg >= 104) return "spacious";
  return "normal";
}

interface SectionStyleTabPanelProps {
  section: InvitationSection;
  viewport: EditorViewport;
  canEdit: boolean;
  isFirst: boolean;
  isLast: boolean;
  onChangeViewport: (vp: EditorViewport) => void;
  onUpdateStyle: (patch: Partial<SectionStyleFields>, coalesceKey?: string) => void;
  onClearStyleKey: (key: keyof SectionStyleFields) => void;
  onResetViewportOverrides: (vp: "tablet" | "mobile") => void;
  onToggleHiddenOn: (vp: EditorViewport, hidden: boolean) => void;
  onMoveSection: (delta: -1 | 1) => void;
  onToggleVisibility: () => void;
  onDuplicateSection: () => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

/**
 * Unified, couple-friendly "Gaya" tab implementing 3-level progressive disclosure:
 * - Level 1: Essential font, size, alignment, colors, spacing preset, width & quick order
 * - Level 2 ("Pengaturan lainnya"): Background presets/image, frame/shadow presets, padding, device visibility
 * - Level 3 ("Pengaturan lanjutan"): Breakpoint overrides, numeric dimensions, filters, custom gradient, raw border
 */
export function SectionStyleTabPanel({
  section,
  viewport,
  canEdit,
  isFirst,
  isLast,
  onChangeViewport,
  onUpdateStyle,
  onClearStyleKey,
  onResetViewportOverrides,
  onToggleHiddenOn,
  onMoveSection,
  onToggleVisibility,
  onDuplicateSection,
  onOpenMediaPicker,
}: SectionStyleTabPanelProps) {
  const [gradStart, setGradStart] = useState("#fdf6ec");
  const [gradEnd, setGradEnd] = useState("#e8d9c5");
  const [gradAngle, setGradAngle] = useState(135);

  const layer = getViewportStyleLayer(section, viewport);
  const effective = resolveEffectiveSectionStyle(section, viewport);
  const hasKey = (k: keyof SectionStyleFields) => layer[k] !== undefined;
  const isLocked = Boolean(section.locked);

  const framePreset = getFramePreset(effective);
  const spacingPreset = getSpacingPreset(effective);
  const activeOverridesCount =
    getStyleOverrideKeys(section, "tablet").length +
    getStyleOverrideKeys(section, "mobile").length;

  const viewportBadge = viewport !== "desktop" ? (viewport === "tablet" ? "Tablet" : "HP") : undefined;

  return (
    <div className="space-y-3.5">
      {viewportBadge && (
        <div className="border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-2 flex items-center justify-between gap-2 font-body text-[11px] text-[var(--text-primary)]">
          <span>
            Sedang menyesuaikan khusus layar <strong>{viewportBadge}</strong>
          </span>
          <button
            type="button"
            onClick={() => onChangeViewport("desktop")}
            className="text-[11px] font-medium text-[var(--accent)] underline shrink-0"
          >
            Kembali ke Utama
          </button>
        </div>
      )}

      {/* LEVEL 1 — ESSENTIAL STYLE CONTROLS */}
      <div className="space-y-3.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
          Tampilan Utama
        </p>

        <div>
          <FieldLabel
            label="Jenis Huruf"
            isOverridden={hasKey("fontFamily")}
            canEdit={canEdit}
            onReset={() => onClearStyleKey("fontFamily")}
          />
          <select
            disabled={!canEdit}
            value={effective.fontFamily ?? "default"}
            onChange={(e) =>
              onUpdateStyle({
                fontFamily:
                  e.target.value === "default"
                    ? undefined
                    : (e.target.value as FontFamilyToken),
              })
            }
            className="input-box !min-h-[44px] sm:!min-h-[38px] !py-1 !text-base sm:!text-xs"
          >
            {FONT_FAMILY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <SimpleSliderField
          label="Ukuran Tulisan"
          value={effective.fontSize}
          fallback={16}
          min={11}
          max={64}
          step={1}
          unit="px"
          isOverridden={hasKey("fontSize")}
          canEdit={canEdit}
          onChange={(v) => onUpdateStyle({ fontSize: v }, `sec:${section.id}:${viewport}:fontSize`)}
          onReset={() => onClearStyleKey("fontSize")}
        />

        <div>
          <FieldLabel
            label="Perataan Teks"
            isOverridden={hasKey("textAlign")}
            canEdit={canEdit}
            onReset={() => onClearStyleKey("textAlign")}
          />
          <div className="grid grid-cols-4 border border-[var(--border)] bg-[var(--bg-elevated)]">
            {(
              [
                ["left", "Kiri", AlignLeft],
                ["center", "Tengah", AlignCenter],
                ["right", "Kanan", AlignRight],
                ["justify", "Rata", AlignJustify],
              ] as const
            ).map(([align, title, Icon], idx) => (
              <button
                key={align}
                type="button"
                disabled={!canEdit}
                title={title}
                aria-label={`Rata ${title}`}
                aria-pressed={effective.textAlign === align}
                onClick={() =>
                  onUpdateStyle({
                    textAlign: effective.textAlign === align ? undefined : align,
                  })
                }
                className={`min-h-[38px] flex items-center justify-center transition-colors ${
                  idx > 0 ? "border-l border-[var(--border)]" : ""
                } ${
                  effective.textAlign === align
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
                }`}
              >
                <Icon size={14} />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div>
            <FieldLabel
              label="Warna Tulisan"
              isOverridden={hasKey("textColor")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("textColor")}
            />
            <ColorInput
              value={effective.textColor}
              placeholder="Bawaan tema"
              disabled={!canEdit}
              onChange={(next) =>
                onUpdateStyle({ textColor: next }, `sec:${section.id}:${viewport}:textColor`)
              }
            />
          </div>

          <div>
            <FieldLabel
              label="Warna Latar Bagian"
              isOverridden={hasKey("backgroundColor")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("backgroundColor")}
            />
            <ColorInput
              value={effective.backgroundColor}
              placeholder="Bawaan tema"
              disabled={!canEdit}
              onChange={(next) =>
                onUpdateStyle(
                  { backgroundColor: next },
                  `sec:${section.id}:${viewport}:backgroundColor`
                )
              }
            />
          </div>
        </div>
      </div>

      {/* LEVEL 1 — SPACING & ORDER */}
      <div className="space-y-3.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
          Jarak &amp; Lebar
        </p>

        <PresetPillGroup
          label="Jarak Atas & Bawah"
          value={spacingPreset}
          disabled={!canEdit}
          options={[
            { value: "compact", label: "Rapat" },
            { value: "normal", label: "Normal" },
            { value: "spacious", label: "Lega" },
          ]}
          onChange={(preset) => {
            const px = preset === "compact" ? 40 : preset === "spacious" ? 128 : 80;
            onUpdateStyle({ paddingTop: px, paddingBottom: px });
          }}
        />

        <PresetPillGroup
          label="Lebar Isi"
          value={(effective.contentWidth as "narrow" | "normal" | "wide" | "full" | undefined) ?? undefined}
          disabled={!canEdit}
          columns={4}
          options={[
            { value: "narrow", label: "Ramping" },
            { value: "normal", label: "Normal" },
            { value: "wide", label: "Lebar" },
            { value: "full", label: "Penuh" },
          ]}
          onChange={(val) => onUpdateStyle({ contentWidth: val })}
        />

        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            disabled={!canEdit || isFirst || isLocked}
            onClick={() => onMoveSection(-1)}
            className="btn-editorial-sm min-h-[38px] !text-[11px]"
          >
            <ArrowUp size={12} />
            Naikkan
          </button>
          <button
            type="button"
            disabled={!canEdit || isLast || isLocked}
            onClick={() => onMoveSection(1)}
            className="btn-editorial-sm min-h-[38px] !text-[11px]"
          >
            <ArrowDown size={12} />
            Turunkan
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={onToggleVisibility}
            className="btn-editorial-sm min-h-[38px] !text-[11px]"
          >
            {section.visible ? <EyeOff size={12} /> : <Eye size={12} />}
            {section.visible ? "Sembunyikan" : "Tampilkan"}
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={onDuplicateSection}
            className="btn-editorial-sm min-h-[38px] !text-[11px]"
          >
            <Copy size={12} />
            Gandakan
          </button>
        </div>
      </div>

      {/* LEVEL 2 — ADDITIONAL SETTINGS ("Pengaturan lainnya") */}
      <InspectorCollapsible
        level={2}
        testId="inspector-level2-settings"
        title="Pengaturan lainnya"
        description="Latar gambar & gradien, bingkai, bayangan, huruf & jarak detail"
      >
        {/* Background Image & Gradient Presets */}
        <div className="space-y-2.5">
          <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
            Latar Belakang Tambahan
          </p>

          <div className="space-y-1.5">
            <FieldLabel
              label="Pilihan Gradien"
              isOverridden={hasKey("backgroundGradient")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("backgroundGradient")}
            />
            <div className="grid grid-cols-3 gap-1.5">
              {GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onUpdateStyle({ backgroundGradient: preset.value })}
                  title={preset.label}
                  className={`min-h-[36px] border px-1.5 py-1.5 font-body text-[10px] leading-tight text-center transition-colors ${
                    effective.backgroundGradient === preset.value
                      ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]"
                      : "border-[var(--border)] hover:border-[var(--accent)]"
                  }`}
                  style={{
                    backgroundImage: preset.value,
                    color: preset.label === "Malam Elegan" ? "#ffffff" : "#2b2520",
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <FieldLabel
              label="Gambar Latar"
              isOverridden={hasKey("backgroundImage")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("backgroundImage")}
            />
            {effective.backgroundImage && (
              <div className="flex items-center gap-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={effective.backgroundImage}
                  alt="Latar bagian"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 object-cover border border-[var(--border-subtle)] shrink-0"
                />
                <span className="flex-1 min-w-0 truncate font-body text-[10px] text-[var(--text-tertiary)]">
                  Gambar latar aktif
                </span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onClearStyleKey("backgroundImage")}
                    className="p-1.5 text-[var(--text-tertiary)] hover:text-red-700"
                    aria-label="Hapus gambar latar"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() =>
                  onOpenMediaPicker(effective.backgroundImage ?? "", (url) =>
                    onUpdateStyle({ backgroundImage: url })
                  )
                }
                className="btn-editorial-sm w-full min-h-[38px] !text-[11px]"
              >
                <ImagePlus size={13} />
                {effective.backgroundImage ? "Ganti Gambar Latar" : "Pilih Gambar Latar"}
              </button>
            )}
            {effective.backgroundImage && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <FieldLabel
                    label="Ukuran Latar"
                    isOverridden={hasKey("backgroundSize")}
                    canEdit={canEdit}
                    onReset={() => onClearStyleKey("backgroundSize")}
                  />
                  <select
                    disabled={!canEdit}
                    value={effective.backgroundSize ?? "cover"}
                    onChange={(e) =>
                      onUpdateStyle({
                        backgroundSize: e.target.value as SectionStyleFields["backgroundSize"],
                      })
                    }
                    className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
                  >
                    <option value="cover">Penuhi Area</option>
                    <option value="contain">Tampilkan Utuh</option>
                    <option value="auto">Ukuran Asli</option>
                  </select>
                </div>
                <div>
                  <FieldLabel
                    label="Posisi Latar"
                    isOverridden={hasKey("backgroundPosition")}
                    canEdit={canEdit}
                    onReset={() => onClearStyleKey("backgroundPosition")}
                  />
                  <select
                    disabled={!canEdit}
                    value={effective.backgroundPosition ?? "center"}
                    onChange={(e) =>
                      onUpdateStyle({
                        backgroundPosition: e.target.value || undefined,
                      })
                    }
                    className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
                  >
                    <option value="center">Tengah</option>
                    <option value="top">Atas</option>
                    <option value="bottom">Bawah</option>
                    <option value="left">Kiri</option>
                    <option value="right">Kanan</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <SimpleSliderField
            label="Lapisan Warna di Atas Latar"
            value={effective.overlayOpacity}
            fallback={0}
            min={0}
            max={0.9}
            step={0.05}
            isOverridden={hasKey("overlayOpacity")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ overlayOpacity: v }, `sec:${section.id}:${viewport}:overlayOpacity`)
            }
            onReset={() => onClearStyleKey("overlayOpacity")}
          />
          {(effective.overlayOpacity ?? 0) > 0 && (
            <div>
              <FieldLabel
                label="Warna Lapisan"
                isOverridden={hasKey("overlayColor")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("overlayColor")}
              />
              <ColorInput
                value={effective.overlayColor}
                placeholder="#1a1512"
                disabled={!canEdit}
                onChange={(next) =>
                  onUpdateStyle(
                    { overlayColor: next },
                    `sec:${section.id}:${viewport}:overlayColor`
                  )
                }
              />
            </div>
          )}
        </div>

        {/* Visual Frame & Shadow Presets */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
            Bingkai &amp; Bayangan
          </p>

          <PresetPillGroup
            label="Gaya Bingkai"
            value={framePreset}
            disabled={!canEdit}
            options={[
              { value: "none", label: "Tanpa Bingkai" },
              { value: "soft", label: "Lembut" },
              { value: "bold", label: "Tegas" },
            ]}
            onChange={(preset) => {
              if (preset === "none") {
                onUpdateStyle({ borderStyle: "none", borderWidth: 0 });
              } else if (preset === "soft") {
                onUpdateStyle({
                  borderStyle: "solid",
                  borderWidth: 1,
                  borderColor: effective.borderColor ?? "#ddd5c7",
                });
              } else {
                onUpdateStyle({
                  borderStyle: "solid",
                  borderWidth: 3,
                  borderColor: effective.borderColor ?? "#8c6d46",
                });
              }
            }}
          />

          {framePreset !== "none" && (
            <div>
              <FieldLabel
                label="Warna Bingkai"
                isOverridden={hasKey("borderColor")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("borderColor")}
              />
              <ColorInput
                value={effective.borderColor}
                placeholder="#ddd5c7"
                disabled={!canEdit}
                onChange={(next) =>
                  onUpdateStyle({ borderColor: next }, `sec:${section.id}:${viewport}:borderColor`)
                }
              />
            </div>
          )}

          <PresetPillGroup
            label="Bayangan"
            value={(effective.shadow ?? "none") as "none" | "sm" | "md" | "lg"}
            disabled={!canEdit}
            columns={4}
            options={[
              { value: "none", label: "Tidak Ada" },
              { value: "sm", label: "Halus" },
              { value: "md", label: "Sedang" },
              { value: "lg", label: "Dalam" },
            ]}
            onChange={(shadow) => onUpdateStyle({ shadow })}
          />

          <SimpleSliderField
            label="Lengkungan Sudut"
            value={effective.borderRadius}
            fallback={0}
            min={0}
            max={64}
            step={2}
            unit="px"
            isOverridden={hasKey("borderRadius")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ borderRadius: v }, `sec:${section.id}:${viewport}:borderRadius`)
            }
            onReset={() => onClearStyleKey("borderRadius")}
          />
        </div>

        {/* Additional Typography */}
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
            Variasi Huruf
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel
                label="Ketebalan"
                isOverridden={hasKey("fontWeight")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("fontWeight")}
              />
              <select
                disabled={!canEdit}
                value={effective.fontWeight ?? ""}
                onChange={(e) =>
                  onUpdateStyle({
                    fontWeight: (e.target.value || undefined) as SectionStyleFields["fontWeight"],
                  })
                }
                className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
              >
                <option value="">Bawaan</option>
                <option value="300">Tipis</option>
                <option value="400">Normal</option>
                <option value="500">Sedang</option>
                <option value="600">Tebal</option>
                <option value="700">Sangat Tebal</option>
              </select>
            </div>
            <div>
              <FieldLabel
                label="Format Huruf"
                isOverridden={hasKey("textTransform")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("textTransform")}
              />
              <select
                disabled={!canEdit}
                value={effective.textTransform ?? ""}
                onChange={(e) =>
                  onUpdateStyle({
                    textTransform: (e.target.value ||
                      undefined) as SectionStyleFields["textTransform"],
                  })
                }
                className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
              >
                <option value="">Bawaan</option>
                <option value="none">Normal</option>
                <option value="uppercase">HURUF BESAR</option>
                <option value="capitalize">Awal Besar</option>
                <option value="lowercase">huruf kecil</option>
              </select>
            </div>
            <div>
              <FieldLabel
                label="Garis Tulisan"
                isOverridden={hasKey("textDecoration")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("textDecoration")}
              />
              <select
                disabled={!canEdit}
                value={effective.textDecoration ?? ""}
                onChange={(e) =>
                  onUpdateStyle({
                    textDecoration: (e.target.value ||
                      undefined) as SectionStyleFields["textDecoration"],
                  })
                }
                className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
              >
                <option value="">Bawaan</option>
                <option value="none">Tanpa Garis</option>
                <option value="underline">Garis Bawah</option>
                <option value="line-through">Coret</option>
              </select>
            </div>
            <div>
              <FieldLabel
                label="Bayangan Tulisan"
                isOverridden={hasKey("textShadow")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("textShadow")}
              />
              <select
                disabled={!canEdit}
                value={effective.textShadow ?? ""}
                onChange={(e) =>
                  onUpdateStyle({
                    textShadow: (e.target.value || undefined) as SectionStyleFields["textShadow"],
                  })
                }
                className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
              >
                <option value="">Bawaan</option>
                <option value="none">Tidak Ada</option>
                <option value="soft">Halus</option>
                <option value="crisp">Tegas</option>
                <option value="glow">Bercahaya</option>
              </select>
            </div>
          </div>
        </div>

        {/* Additional Alignment & Spacing */}
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
            Posisi &amp; Ruang Dalam
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel
                label="Perataan Blok"
                isOverridden={hasKey("contentAlign")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("contentAlign")}
              />
              <select
                disabled={!canEdit}
                value={effective.contentAlign ?? ""}
                onChange={(e) =>
                  onUpdateStyle({
                    contentAlign: (e.target.value || undefined) as SectionStyleFields["contentAlign"],
                  })
                }
                className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
              >
                <option value="">Bawaan</option>
                <option value="start">Kiri</option>
                <option value="center">Tengah</option>
                <option value="end">Kanan</option>
              </select>
            </div>
            <div>
              <FieldLabel
                label="Posisi Vertikal"
                isOverridden={hasKey("verticalAlign")}
                canEdit={canEdit}
                onReset={() => onClearStyleKey("verticalAlign")}
              />
              <select
                disabled={!canEdit}
                value={effective.verticalAlign ?? ""}
                onChange={(e) =>
                  onUpdateStyle({
                    verticalAlign: (e.target.value || undefined) as SectionStyleFields["verticalAlign"],
                  })
                }
                className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
              >
                <option value="">Bawaan</option>
                <option value="start">Atas</option>
                <option value="center">Tengah</option>
                <option value="end">Bawah</option>
              </select>
            </div>
          </div>

          <SimpleSliderField
            label="Jarak Antarkonten"
            value={effective.contentGap}
            fallback={24}
            min={0}
            max={96}
            step={4}
            unit="px"
            isOverridden={hasKey("contentGap")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ contentGap: v }, `sec:${section.id}:${viewport}:contentGap`)
            }
            onReset={() => onClearStyleKey("contentGap")}
          />

          <SimpleSliderField
            label="Jarak Dalam Atas"
            value={effective.paddingTop}
            fallback={80}
            min={0}
            max={220}
            step={4}
            unit="px"
            isOverridden={hasKey("paddingTop")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ paddingTop: v }, `sec:${section.id}:${viewport}:paddingTop`)
            }
            onReset={() => onClearStyleKey("paddingTop")}
          />

          <SimpleSliderField
            label="Jarak Dalam Bawah"
            value={effective.paddingBottom}
            fallback={80}
            min={0}
            max={220}
            step={4}
            unit="px"
            isOverridden={hasKey("paddingBottom")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ paddingBottom: v }, `sec:${section.id}:${viewport}:paddingBottom`)
            }
            onReset={() => onClearStyleKey("paddingBottom")}
          />

          <SimpleSliderField
            label="Jarak Dalam Samping"
            value={effective.paddingX}
            fallback={24}
            min={0}
            max={140}
            step={4}
            unit="px"
            isOverridden={hasKey("paddingX")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ paddingX: v }, `sec:${section.id}:${viewport}:paddingX`)
            }
            onReset={() => onClearStyleKey("paddingX")}
          />
        </div>

        {/* Device Visibility */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
            Tampilkan di Perangkat
          </p>
          {(
            [
              ["desktop", "Desktop", Monitor],
              ["tablet", "Tablet", Tablet],
              ["mobile", "HP", Smartphone],
            ] as const
          ).map(([vp, label, Icon]) => {
            const hiddenOnVp = Boolean(section.responsive?.hiddenOn?.[vp]);
            return (
              <label
                key={vp}
                className="flex items-center justify-between gap-2 min-h-[42px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-primary)]">
                  <Icon size={13} className="text-[var(--text-tertiary)]" />
                  {label}
                </span>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={!hiddenOnVp}
                  onChange={(e) => onToggleHiddenOn(vp, !e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            );
          })}
        </div>
      </InspectorCollapsible>

      {/* LEVEL 3 — ADVANCED TECHNICAL CONTROLS ("Pengaturan lanjutan") */}
      <InspectorCollapsible
        level={3}
        testId="inspector-level3-settings"
        title="Pengaturan lanjutan"
        description="Ukuran presisi, efek warna, gradien khusus & layar tertentu"
        badge={activeOverridesCount > 0 ? activeOverridesCount : undefined}
      >
        <BreakpointSwitcherBar
          viewport={viewport}
          section={section}
          canEdit={canEdit}
          onChangeViewport={onChangeViewport}
          onResetViewportOverrides={onResetViewportOverrides}
        />

        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-secondary)]">
            Presisi Tipografi
          </p>
          <SliderField
            label="Jarak Antarbaris"
            value={effective.lineHeight}
            fallback={1.6}
            min={1}
            max={2.4}
            step={0.05}
            isOverridden={hasKey("lineHeight")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ lineHeight: v }, `sec:${section.id}:${viewport}:lineHeight`)
            }
            onReset={() => onClearStyleKey("lineHeight")}
          />
          <SliderField
            label="Jarak Antarhuruf"
            value={effective.letterSpacing}
            fallback={0}
            min={-0.05}
            max={0.35}
            step={0.01}
            unit="em"
            isOverridden={hasKey("letterSpacing")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ letterSpacing: v }, `sec:${section.id}:${viewport}:letterSpacing`)
            }
            onReset={() => onClearStyleKey("letterSpacing")}
          />
          <SliderField
            label="Lebar Maks. Paragraf"
            value={effective.textMaxWidth}
            fallback={640}
            min={220}
            max={1100}
            step={20}
            unit="px"
            isOverridden={hasKey("textMaxWidth")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ textMaxWidth: v }, `sec:${section.id}:${viewport}:textMaxWidth`)
            }
            onReset={() => onClearStyleKey("textMaxWidth")}
          />
        </div>

        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-secondary)]">
            Dimensi &amp; Margin
          </p>
          <SliderField
            label="Tinggi Minimum"
            value={effective.minHeight}
            fallback={0}
            min={0}
            max={900}
            step={10}
            unit="px"
            isOverridden={hasKey("minHeight")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ minHeight: v }, `sec:${section.id}:${viewport}:minHeight`)
            }
            onReset={() => onClearStyleKey("minHeight")}
          />
          <SliderField
            label="Tinggi Maksimum"
            value={effective.maxHeight}
            fallback={1200}
            min={120}
            max={1600}
            step={20}
            unit="px"
            isOverridden={hasKey("maxHeight")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ maxHeight: v }, `sec:${section.id}:${viewport}:maxHeight`)
            }
            onReset={() => onClearStyleKey("maxHeight")}
          />
          <SliderField
            label="Jarak Luar Atas"
            value={effective.marginTop}
            fallback={0}
            min={-60}
            max={160}
            step={4}
            unit="px"
            isOverridden={hasKey("marginTop")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ marginTop: v }, `sec:${section.id}:${viewport}:marginTop`)
            }
            onReset={() => onClearStyleKey("marginTop")}
          />
          <SliderField
            label="Jarak Luar Bawah"
            value={effective.marginBottom}
            fallback={0}
            min={-60}
            max={160}
            step={4}
            unit="px"
            isOverridden={hasKey("marginBottom")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ marginBottom: v }, `sec:${section.id}:${viewport}:marginBottom`)
            }
            onReset={() => onClearStyleKey("marginBottom")}
          />
          <div>
            <FieldLabel
              label="Batas Tampilan Isi"
              isOverridden={hasKey("overflow")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("overflow")}
            />
            <select
              disabled={!canEdit}
              value={effective.overflow ?? ""}
              onChange={(e) =>
                onUpdateStyle({
                  overflow: (e.target.value || undefined) as SectionStyleFields["overflow"],
                })
              }
              className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
            >
              <option value="">Bawaan</option>
              <option value="visible">Tampil Penuh</option>
              <option value="hidden">Potong Rapi</option>
              <option value="auto">Otomatis</option>
            </select>
          </div>
        </div>

        {/* Custom Gradient Builder & Raw Border */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-secondary)]">
            Gradien &amp; Garis Tepi Presisi
          </p>
          {canEdit && (
            <div className="space-y-1.5">
              <span className="font-body text-[10px] text-[var(--text-tertiary)] block">
                Racik Gradien Sendiri
              </span>
              <div className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-1.5">
                <input
                  type="color"
                  value={gradStart}
                  onChange={(e) => setGradStart(e.target.value)}
                  aria-label="Warna awal gradien"
                  className="h-8 w-8 border border-[var(--border)] p-0.5"
                />
                <input
                  type="color"
                  value={gradEnd}
                  onChange={(e) => setGradEnd(e.target.value)}
                  aria-label="Warna akhir gradien"
                  className="h-8 w-8 border border-[var(--border)] p-0.5"
                />
                <select
                  value={gradAngle}
                  onChange={(e) => setGradAngle(Number(e.target.value))}
                  aria-label="Sudut gradien"
                  className="h-8 border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 font-body text-[11px]"
                >
                  <option value={90}>90° →</option>
                  <option value={135}>135° ↘</option>
                  <option value={180}>180° ↓</option>
                  <option value={45}>45° ↗</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateStyle({
                      backgroundGradient: `linear-gradient(${gradAngle}deg, ${gradStart} 0%, ${gradEnd} 100%)`,
                    })
                  }
                  className="h-8 border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 font-body text-[11px] hover:border-[var(--text-primary)]"
                >
                  Terapkan
                </button>
              </div>
            </div>
          )}

          <div>
            <FieldLabel
              label="Jenis Garis Tepi"
              isOverridden={hasKey("borderStyle")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("borderStyle")}
            />
            <select
              disabled={!canEdit}
              value={effective.borderStyle ?? ""}
              onChange={(e) =>
                onUpdateStyle({
                  borderStyle: (e.target.value || undefined) as SectionStyleFields["borderStyle"],
                })
              }
              className="input-box !min-h-[44px] sm:!min-h-[36px] !py-1 !text-base sm:!text-xs"
            >
              <option value="">Bawaan</option>
              <option value="none">Tanpa Garis</option>
              <option value="solid">Lurus</option>
              <option value="dashed">Putus-putus</option>
              <option value="dotted">Titik-titik</option>
              <option value="double">Ganda</option>
            </select>
          </div>

          <SliderField
            label="Tebal Garis Tepi"
            value={effective.borderWidth}
            fallback={0}
            min={0}
            max={12}
            step={1}
            unit="px"
            isOverridden={hasKey("borderWidth")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ borderWidth: v }, `sec:${section.id}:${viewport}:borderWidth`)
            }
            onReset={() => onClearStyleKey("borderWidth")}
          />
        </div>

        {/* Visual Effects / Filters */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <p className="font-body text-[11px] font-semibold text-[var(--text-secondary)]">
            Efek Visual
          </p>
          <SliderField
            label="Transparansi"
            value={effective.opacity}
            fallback={1}
            min={0.1}
            max={1}
            step={0.05}
            isOverridden={hasKey("opacity")}
            canEdit={canEdit}
            onChange={(v) => onUpdateStyle({ opacity: v }, `sec:${section.id}:${viewport}:opacity`)}
            onReset={() => onClearStyleKey("opacity")}
          />
          <SliderField
            label="Kecerahan"
            value={effective.filterBrightness}
            fallback={1}
            min={0.5}
            max={1.6}
            step={0.05}
            isOverridden={hasKey("filterBrightness")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ filterBrightness: v }, `sec:${section.id}:${viewport}:brightness`)
            }
            onReset={() => onClearStyleKey("filterBrightness")}
          />
          <SliderField
            label="Kontras"
            value={effective.filterContrast}
            fallback={1}
            min={0.5}
            max={1.6}
            step={0.05}
            isOverridden={hasKey("filterContrast")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ filterContrast: v }, `sec:${section.id}:${viewport}:contrast`)
            }
            onReset={() => onClearStyleKey("filterContrast")}
          />
          <SliderField
            label="Saturasi"
            value={effective.filterSaturate}
            fallback={1}
            min={0}
            max={2}
            step={0.05}
            isOverridden={hasKey("filterSaturate")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ filterSaturate: v }, `sec:${section.id}:${viewport}:saturate`)
            }
            onReset={() => onClearStyleKey("filterSaturate")}
          />
          <SliderField
            label="Hitam Putih"
            value={effective.filterGrayscale}
            fallback={0}
            min={0}
            max={1}
            step={0.05}
            isOverridden={hasKey("filterGrayscale")}
            canEdit={canEdit}
            onChange={(v) =>
              onUpdateStyle({ filterGrayscale: v }, `sec:${section.id}:${viewport}:grayscale`)
            }
            onReset={() => onClearStyleKey("filterGrayscale")}
          />
        </div>
      </InspectorCollapsible>
    </div>
  );
}

interface SectionAppearancePanelProps {
  section: InvitationSection;
  viewport: EditorViewport;
  canEdit: boolean;
  onChangeViewport: (vp: EditorViewport) => void;
  onUpdateStyle: (patch: Partial<SectionStyleFields>, coalesceKey?: string) => void;
  onClearStyleKey: (key: keyof SectionStyleFields) => void;
  onResetViewportOverrides: (vp: "tablet" | "mobile") => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

/**
 * Preserved export delegating to the simplified 3-level progressive disclosure layout.
 */
export function SectionAppearancePanel(props: SectionAppearancePanelProps) {
  return (
    <SectionStyleTabPanel
      section={props.section}
      viewport={props.viewport}
      canEdit={props.canEdit}
      isFirst={false}
      isLast={false}
      onChangeViewport={props.onChangeViewport}
      onUpdateStyle={props.onUpdateStyle}
      onClearStyleKey={props.onClearStyleKey}
      onResetViewportOverrides={props.onResetViewportOverrides}
      onToggleHiddenOn={() => {}}
      onMoveSection={() => {}}
      onToggleVisibility={() => {}}
      onDuplicateSection={() => {}}
      onOpenMediaPicker={props.onOpenMediaPicker}
    />
  );
}

interface SectionLayoutPanelProps {
  section: InvitationSection;
  viewport: EditorViewport;
  canEdit: boolean;
  isFirst: boolean;
  isLast: boolean;
  onChangeViewport: (vp: EditorViewport) => void;
  onUpdateStyle: (patch: Partial<SectionStyleFields>, coalesceKey?: string) => void;
  onClearStyleKey: (key: keyof SectionStyleFields) => void;
  onResetViewportOverrides: (vp: "tablet" | "mobile") => void;
  onToggleHiddenOn: (vp: EditorViewport, hidden: boolean) => void;
  onMoveSection: (delta: -1 | 1) => void;
  onToggleVisibility: () => void;
  onDuplicateSection: () => void;
}

/**
 * Preserved export delegating to the simplified 3-level progressive disclosure layout.
 */
export function SectionLayoutPanel(props: SectionLayoutPanelProps) {
  return (
    <SectionStyleTabPanel
      section={props.section}
      viewport={props.viewport}
      canEdit={props.canEdit}
      isFirst={props.isFirst}
      isLast={props.isLast}
      onChangeViewport={props.onChangeViewport}
      onUpdateStyle={props.onUpdateStyle}
      onClearStyleKey={props.onClearStyleKey}
      onResetViewportOverrides={props.onResetViewportOverrides}
      onToggleHiddenOn={props.onToggleHiddenOn}
      onMoveSection={props.onMoveSection}
      onToggleVisibility={props.onToggleVisibility}
      onDuplicateSection={props.onDuplicateSection}
      onOpenMediaPicker={() => {}}
    />
  );
}
