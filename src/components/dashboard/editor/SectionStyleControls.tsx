"use client";

import { useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ImagePlus,
  Monitor,
  RotateCcw,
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
    <div className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-body text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
          Ukuran Layar
        </span>
        {viewport !== "desktop" && currentCount > 0 && canEdit && (
          <button
            type="button"
            onClick={() => onResetViewportOverrides(viewport)}
            className="inline-flex items-center gap-1 font-body text-[10px] text-amber-800 hover:underline"
          >
            <RotateCcw size={10} />
            Kembalikan ({viewport === "tablet" ? "Tablet" : "HP"}) · {currentCount}
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 border border-[var(--border)] bg-[var(--bg-elevated)]">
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
            className={`inline-flex items-center justify-center gap-1 py-1.5 font-body text-[11px] transition-colors ${
              idx > 0 ? "border-l border-[var(--border)]" : ""
            } ${
              viewport === key
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon size={11} />
            <span>{label}</span>
            {count > 0 && (
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  viewport === key ? "bg-amber-300" : "bg-[var(--accent)]"
                }`}
                title={`${count} pengaturan khusus aktif`}
              />
            )}
          </button>
        ))}
      </div>
      <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
        {viewport === "desktop"
          ? "Pengaturan utama berlaku untuk semua layar kecuali disesuaikan khusus di Tablet atau HP."
          : `Perubahan di sini hanya berlaku di layar ${
              viewport === "tablet" ? "Tablet" : "HP"
            }. Kolom kosong akan mengikuti pengaturan layar yang lebih besar.`}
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
        <span className="font-body text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--text-tertiary)] truncate">
          {label}
        </span>
        {isOverridden && (
          <span
            className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0"
            title="Nilai diubah di ukuran layar ini"
          />
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {valueDisplay !== undefined && valueDisplay !== "" && (
          <span className="font-body text-[10px] tabular-nums text-[var(--text-secondary)]">
            {valueDisplay}
            {unit ?? ""}
          </span>
        )}
        {isOverridden && canEdit && onReset && (
          <button
            type="button"
            onClick={onReset}
            title="Kembalikan ke nilai bawaan"
            aria-label={`Reset ${label}`}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <X size={10} />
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
        className="h-8 w-8 shrink-0 cursor-pointer border border-[var(--border)] bg-transparent p-0.5 disabled:opacity-50"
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
        className="input-box !min-h-[32px] !py-1 !text-xs font-mono"
      />
    </div>
  );
}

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
        unit={unit}
        valueDisplay={value !== undefined ? value : `${fallback} (bawaan)`}
      />
      <div className="flex items-center gap-2">
        <input
          type="range"
          disabled={!canEdit}
          min={min}
          max={max}
          step={step}
          value={value ?? fallback}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-[var(--accent)] disabled:opacity-40"
        />
        <input
          type="number"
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
          className="w-16 border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-1 text-right font-body text-[11px] tabular-nums text-[var(--text-primary)]"
        />
      </div>
    </div>
  );
}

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

  return (
    <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow text-[var(--accent)]">{label}</span>
        {value && canEdit && (
          <button
            type="button"
            onClick={onReset}
            className="font-body text-[10px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] underline"
          >
            Reset Media
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
            Penyesuaian Foto
          </label>
          <select
            disabled={!canEdit}
            value={value?.objectFit ?? "cover"}
            onChange={(e) =>
              onChange({ objectFit: e.target.value as MediaStyleData["objectFit"] })
            }
            className="input-box !min-h-[32px] !py-1 !text-xs"
          >
            <option value="cover">Penuhi Bingkai</option>
            <option value="contain">Tampilkan Utuh</option>
            <option value="fill">Sesuaikan Lebar</option>
          </select>
        </div>

        {showAspectRatio && (
          <div>
            <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
              Bentuk Foto
            </label>
            <select
              disabled={!canEdit}
              value={value?.aspectRatio ?? "auto"}
              onChange={(e) =>
                onChange({ aspectRatio: e.target.value as MediaStyleData["aspectRatio"] })
              }
              className="input-box !min-h-[32px] !py-1 !text-xs"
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

      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Fokus Kiri-Kanan</span>
            <span className="tabular-nums">{focalX}%</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0}
            max={100}
            value={focalX}
            onChange={(e) =>
              onChange({ objectPosition: `${e.target.value}% ${focalY}%` })
            }
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Fokus Atas-Bawah</span>
            <span className="tabular-nums">{focalY}%</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0}
            max={100}
            value={focalY}
            onChange={(e) =>
              onChange({ objectPosition: `${focalX}% ${e.target.value}%` })
            }
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Lengkungan Sudut</span>
            <span className="tabular-nums">{value?.borderRadius ?? 0}px</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0}
            max={64}
            value={value?.borderRadius ?? 0}
            onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Perbesaran Foto</span>
            <span className="tabular-nums">{Math.round((value?.scale ?? 1) * 100)}%</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0.6}
            max={2}
            step={0.05}
            value={value?.scale ?? 1}
            onChange={(e) => onChange({ scale: Number(e.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Transparansi</span>
            <span className="tabular-nums">{Math.round((value?.opacity ?? 1) * 100)}%</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0.1}
            max={1}
            step={0.05}
            value={value?.opacity ?? 1}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Kecerahan</span>
            <span className="tabular-nums">{value?.brightness ?? 1}</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0.5}
            max={1.6}
            step={0.05}
            value={value?.brightness ?? 1}
            onChange={(e) => onChange({ brightness: Number(e.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Kontras</span>
            <span className="tabular-nums">{value?.contrast ?? 1}</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0.5}
            max={1.6}
            step={0.05}
            value={value?.contrast ?? 1}
            onChange={(e) => onChange({ contrast: Number(e.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Kejenuhan Warna</span>
            <span className="tabular-nums">{value?.saturate ?? 1}</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0}
            max={2}
            step={0.05}
            value={value?.saturate ?? 1}
            onChange={(e) => onChange({ saturate: Number(e.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 items-end">
        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] mb-1">
            <span>Bingkai Foto</span>
            <span className="tabular-nums">{value?.borderWidth ?? 0}px</span>
          </div>
          <input
            type="range"
            disabled={!canEdit}
            min={0}
            max={12}
            step={1}
            value={value?.borderWidth ?? 0}
            onChange={(e) => onChange({ borderWidth: Number(e.target.value) })}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        {(value?.borderWidth ?? 0) > 0 && (
          <div>
            <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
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
      </div>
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

export function SectionAppearancePanel({
  section,
  viewport,
  canEdit,
  onChangeViewport,
  onUpdateStyle,
  onClearStyleKey,
  onResetViewportOverrides,
  onOpenMediaPicker,
}: SectionAppearancePanelProps) {
  const [gradStart, setGradStart] = useState("#fdf6ec");
  const [gradEnd, setGradEnd] = useState("#e8d9c5");
  const [gradAngle, setGradAngle] = useState(135);

  const layer = getViewportStyleLayer(section, viewport);
  const effective = resolveEffectiveSectionStyle(section, viewport);
  const hasKey = (k: keyof SectionStyleFields) => layer[k] !== undefined;

  return (
    <div className="space-y-4">
      <BreakpointSwitcherBar
        viewport={viewport}
        section={section}
        canEdit={canEdit}
        onChangeViewport={onChangeViewport}
        onResetViewportOverrides={onResetViewportOverrides}
      />

      {/* Tulisan */}
      <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="eyebrow text-[var(--accent)]">Tulisan</p>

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
            className="input-box !min-h-[34px] !py-1 !text-xs"
          >
            {FONT_FAMILY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <SliderField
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
              className="input-box !min-h-[32px] !py-1 !text-xs"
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
              className="input-box !min-h-[32px] !py-1 !text-xs"
            >
              <option value="">Bawaan</option>
              <option value="none">Normal</option>
              <option value="uppercase">HURUF BESAR</option>
              <option value="capitalize">Awal Besar</option>
              <option value="lowercase">huruf kecil</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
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
              className="input-box !min-h-[32px] !py-1 !text-xs"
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
              className="input-box !min-h-[32px] !py-1 !text-xs"
            >
              <option value="">Bawaan</option>
              <option value="none">Tidak Ada</option>
              <option value="soft">Halus</option>
              <option value="crisp">Tegas</option>
              <option value="glow">Bercahaya</option>
            </select>
          </div>
        </div>

        <div>
          <FieldLabel
            label="Perataan"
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
                className={`flex items-center justify-center py-1.5 transition-colors ${
                  idx > 0 ? "border-l border-[var(--border)]" : ""
                } ${
                  effective.textAlign === align
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
                }`}
              >
                <Icon size={13} />
              </button>
            ))}
          </div>
        </div>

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
          label="Lebar Baris Teks"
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
      </div>

      {/* Warna & Latar Belakang */}
      <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="eyebrow text-[var(--accent)]">Latar Belakang</p>

        <div>
          <FieldLabel
            label="Warna Latar"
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

        <div className="space-y-2">
          <FieldLabel
            label="Gradien Latar"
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
                className={`border px-1.5 py-2 font-body text-[9px] text-center transition-colors ${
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
          {canEdit && (
            <div className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-1.5 pt-1">
              <input
                type="color"
                value={gradStart}
                onChange={(e) => setGradStart(e.target.value)}
                aria-label="Warna awal gradien"
                className="h-7 w-7 border border-[var(--border)] p-0.5"
              />
              <input
                type="color"
                value={gradEnd}
                onChange={(e) => setGradEnd(e.target.value)}
                aria-label="Warna akhir gradien"
                className="h-7 w-7 border border-[var(--border)] p-0.5"
              />
              <select
                value={gradAngle}
                onChange={(e) => setGradAngle(Number(e.target.value))}
                aria-label="Sudut gradien"
                className="border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-1 font-body text-[11px]"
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
                className="border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 font-body text-[10px] hover:border-[var(--text-primary)]"
              >
                Terapkan
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-2">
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
                className="h-10 w-10 object-cover border border-[var(--border-subtle)]"
              />
              <span className="flex-1 min-w-0 truncate font-body text-[10px] text-[var(--text-tertiary)]">
                {effective.backgroundImage}
              </span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onClearStyleKey("backgroundImage")}
                  className="p-1 text-[var(--text-tertiary)] hover:text-red-700"
                  aria-label="Hapus gambar latar"
                >
                  <X size={12} />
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
              className="btn-editorial-sm w-full !text-[11px]"
            >
              <ImagePlus size={12} />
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
                  className="input-box !min-h-[32px] !py-1 !text-xs"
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
                  className="input-box !min-h-[32px] !py-1 !text-xs"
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

        <SliderField
          label="Kepekatan Lapisan"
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

      {/* Bingkai & Efek */}
      <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="eyebrow text-[var(--accent)]">Bingkai &amp; Efek</p>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <FieldLabel
              label="Gaya Garis"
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
              className="input-box !min-h-[32px] !py-1 !text-xs"
            >
              <option value="">Bawaan</option>
              <option value="none">Tanpa Garis</option>
              <option value="solid">Solid</option>
              <option value="dashed">Putus-putus</option>
              <option value="dotted">Titik</option>
              <option value="double">Ganda</option>
            </select>
          </div>
          <div>
            <FieldLabel
              label="Bayangan"
              isOverridden={hasKey("shadow")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("shadow")}
            />
            <select
              disabled={!canEdit}
              value={effective.shadow ?? ""}
              onChange={(e) =>
                onUpdateStyle({
                  shadow: (e.target.value || undefined) as SectionStyleFields["shadow"],
                })
              }
              className="input-box !min-h-[32px] !py-1 !text-xs"
            >
              <option value="">Bawaan</option>
              <option value="none">Tidak Ada</option>
              <option value="sm">Halus</option>
              <option value="md">Sedang</option>
              <option value="lg">Dalam</option>
            </select>
          </div>
        </div>

        <SliderField
          label="Tebal Garis"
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
        {(effective.borderWidth ?? 0) > 0 && (
          <div>
            <FieldLabel
              label="Warna Garis"
              isOverridden={hasKey("borderColor")}
              canEdit={canEdit}
              onReset={() => onClearStyleKey("borderColor")}
            />
            <ColorInput
              value={effective.borderColor}
              placeholder="var(--border)"
              disabled={!canEdit}
              onChange={(next) =>
                onUpdateStyle({ borderColor: next }, `sec:${section.id}:${viewport}:borderColor`)
              }
            />
          </div>
        )}

        <SliderField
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
    </div>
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

export function SectionLayoutPanel({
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
}: SectionLayoutPanelProps) {
  const layer = getViewportStyleLayer(section, viewport);
  const effective = resolveEffectiveSectionStyle(section, viewport);
  const hasKey = (k: keyof SectionStyleFields) => layer[k] !== undefined;
  const isLocked = Boolean(section.locked);

  return (
    <div className="space-y-4">
      <BreakpointSwitcherBar
        viewport={viewport}
        section={section}
        canEdit={canEdit}
        onChangeViewport={onChangeViewport}
        onResetViewportOverrides={onResetViewportOverrides}
      />

      {/* Ukuran & Posisi */}
      <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="eyebrow text-[var(--accent)]">Ukuran &amp; Posisi</p>

        <div>
          <FieldLabel
            label="Lebar Konten"
            isOverridden={hasKey("contentWidth")}
            canEdit={canEdit}
            onReset={() => onClearStyleKey("contentWidth")}
          />
          <select
            disabled={!canEdit}
            value={effective.contentWidth ?? ""}
            onChange={(e) =>
              onUpdateStyle({
                contentWidth: (e.target.value || undefined) as SectionStyleFields["contentWidth"],
              })
            }
            className="input-box !min-h-[32px] !py-1 !text-xs"
          >
            <option value="">Bawaan</option>
            <option value="narrow">Ramping</option>
            <option value="normal">Normal</option>
            <option value="wide">Lebar</option>
            <option value="full">Penuh</option>
          </select>
        </div>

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
              className="input-box !min-h-[32px] !py-1 !text-xs"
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
              className="input-box !min-h-[32px] !py-1 !text-xs"
            >
              <option value="">Bawaan</option>
              <option value="start">Atas</option>
              <option value="center">Tengah</option>
              <option value="end">Bawah</option>
            </select>
          </div>
        </div>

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
            className="input-box !min-h-[32px] !py-1 !text-xs"
          >
            <option value="">Bawaan</option>
            <option value="visible">Tampil Penuh</option>
            <option value="hidden">Potong Rapi</option>
            <option value="auto">Otomatis</option>
          </select>
        </div>
      </div>

      {/* Jarak */}
      <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="eyebrow text-[var(--accent)]">Jarak</p>

        <SliderField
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
        <SliderField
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
        <SliderField
          label="Jarak Dalam Samping"
          value={effective.paddingX}
          fallback={24}
          min={0}
          max={140}
          step={4}
          unit="px"
          isOverridden={hasKey("paddingX")}
          canEdit={canEdit}
          onChange={(v) => onUpdateStyle({ paddingX: v }, `sec:${section.id}:${viewport}:paddingX`)}
          onReset={() => onClearStyleKey("paddingX")}
        />
        <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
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
        </div>
      </div>

      {/* Visibilitas per Perangkat */}
      <div className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="eyebrow text-[var(--accent)]">Tampilkan di</p>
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
              className="flex items-center justify-between gap-2 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 font-body text-xs text-[var(--text-primary)]">
                <Icon size={12} className="text-[var(--text-tertiary)]" />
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

      {/* Urutan & Aksi Cepat */}
      <div className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
        <p className="eyebrow text-[var(--accent)]">Urutan & Visibilitas</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!canEdit || isFirst || isLocked}
            onClick={() => onMoveSection(-1)}
            className="btn-editorial-sm !text-[11px]"
          >
            Naikkan Urutan
          </button>
          <button
            type="button"
            disabled={!canEdit || isLast || isLocked}
            onClick={() => onMoveSection(1)}
            className="btn-editorial-sm !text-[11px]"
          >
            Turunkan Urutan
          </button>
        </div>
        <button
          type="button"
          disabled={!canEdit}
          onClick={onToggleVisibility}
          className="btn-editorial-sm w-full !text-[11px]"
        >
          {section.visible ? "Sembunyikan di Semua Layar" : "Tampilkan Bagian Ini"}
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={onDuplicateSection}
          className="btn-editorial-sm w-full !text-[11px]"
        >
          Gandakan Bagian
        </button>
      </div>
    </div>
  );
}
