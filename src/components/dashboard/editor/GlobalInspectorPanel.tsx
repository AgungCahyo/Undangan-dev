"use client";

import { useState } from "react";
import { ImagePlus, Music, Palette, PanelRightClose, Settings2, SlidersHorizontal, X } from "lucide-react";
import { themeNames, themes, type ThemeName } from "@/src/data/theme";
import {
  FONT_FAMILY_OPTIONS,
  GLOBAL_BODY_FONT_PRESETS,
  GLOBAL_DISPLAY_FONT_PRESETS,
} from "@/src/modules/invitations/styles";
import type {
  CoverLayoutVariant,
  FontFamilyToken,
  InvitationDocumentV1,
  MediaStyleData,
} from "@/src/modules/invitations/schema";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  applyTemplateToDocument,
  resolveTemplateDesignSystem,
} from "@/src/templates/registry";
import {
  InspectorCollapsible,
  MediaStyleControlGroup,
  scrollFocusedInputIntoView,
} from "./SectionStyleControls";
import { MusicStudioPanel } from "./MusicStudioPanel";

export type GlobalTab = "cover" | "theme" | "music" | "general" | "features";

interface GlobalInspectorPanelProps {
  invitationId: string;
  document: InvitationDocumentV1;
  canEdit: boolean;
  syncedLyricsEntitled?: boolean;
  requestedTab?: { tab: GlobalTab; nonce: number } | null;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
  onCollapse?: () => void;
  embedded?: boolean;
  isOverlayDrawer?: boolean;
}

export function GlobalInspectorPanel({
  invitationId,
  document: doc,
  canEdit,
  syncedLyricsEntitled = false,
  requestedTab = null,
  onUpdateDocument,
  onOpenMediaPicker,
  onCollapse,
  embedded = false,
  isOverlayDrawer = false,
}: GlobalInspectorPanelProps) {
  const [tab, setTab] = useState<GlobalTab>(() => requestedTab?.tab ?? "cover");
  const [prevRequestedNonce, setPrevRequestedNonce] = useState<number | null>(
    () => requestedTab?.nonce ?? null
  );
  if (requestedTab && requestedTab.nonce !== prevRequestedNonce) {
    setPrevRequestedNonce(requestedTab.nonce);
    setTab(requestedTab.tab);
  }
  const [switchedTemplateNotice, setSwitchedTemplateNotice] = useState<string | null>(null);

  const updateCoverMediaStyle = (patch: Partial<MediaStyleData>) => {
    onUpdateDocument(
      (d) => ({
        ...d,
        cover: {
          ...d.cover,
          mediaStyle: { ...(d.cover.mediaStyle ?? {}), ...patch },
        },
      }),
      "global:cover:mediaStyle"
    );
  };

  const activeTemplate = resolveTemplateDesignSystem(doc);
  const coverLayouts = activeTemplate.capabilities?.coverLayouts ?? [
    { value: "asymmetric", label: "Asimetris Editorial" },
    { value: "centered", label: "Tengah Simetris" },
    { value: "editorial", label: "Garis Editorial Minimalis" },
  ];
  const decorativeLabels = activeTemplate.capabilities?.decorativeLabels ?? {
    cornerFrame: "Bingkai Sudut",
    flourish: "Ornamen Garis Flourish",
    monogram: "Monogram Pasangan",
  };

  return (
    <aside
      className={`flex flex-col h-full min-h-0 overflow-hidden bg-[var(--bg-elevated)] ${
        embedded ? "" : "border border-[var(--border)]"
      }`}
    >
      <div className="shrink-0 px-3.5 min-h-[48px] py-1.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal size={14} className="text-[var(--accent)] shrink-0" />
          <span className="font-body text-xs font-semibold text-[var(--text-primary)] truncate">
            Sampul &amp; Pengaturan
          </span>
        </div>
        {onCollapse &&
          (isOverlayDrawer ? (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Tutup panel Properti"
              className="min-h-[36px] inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--bg-primary)] px-2.5 py-1 font-body text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <X size={14} />
              <span>Tutup</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onCollapse}
              title="Ciutkan panel Properti"
              aria-label="Ciutkan panel Properti"
              className="p-1.5 shrink-0 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <PanelRightClose size={14} />
            </button>
          ))}
      </div>

      <div
        role="tablist"
        aria-label="Pengaturan undangan"
        className="shrink-0 grid grid-cols-4 border-b border-[var(--border-subtle)]"
      >
        {(
          [
            ["cover", "Sampul", ImagePlus],
            ["theme", "Tema", Palette],
            ["music", "Musik", Music],
            ["general", "Lainnya", Settings2],
          ] as const
        ).map(([key, label, Icon], idx) => {
          const active =
            key === "general" ? tab === "general" || tab === "features" : tab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-1 py-2 font-body text-[11px] transition-colors ${
                idx > 0 ? "border-l border-[var(--border-subtle)]" : ""
              } ${
                active
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-primary)]"
              }`}
            >
              <Icon size={13} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div
        onFocusCapture={scrollFocusedInputIntoView}
        className="p-3.5 pb-24 md:pb-6 space-y-4 overflow-y-auto overscroll-contain flex-1 min-h-0"
      >
        <p className="border border-dashed border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-[11px] text-[var(--text-secondary)] leading-relaxed">
          Klik bagian mana saja di undangan untuk mengedit isinya, atau atur sampul &amp; tema di
          sini.
        </p>

        {tab === "cover" && (
          <>
            <div
              data-testid="active-template-capabilities"
              data-template-id={activeTemplate.id}
              className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow text-[var(--accent)]">Gaya Sampul Desain</span>
                <span className="font-body text-[10px] font-medium text-[var(--text-primary)] truncate">
                  {activeTemplate.displayName}
                </span>
              </div>
              {activeTemplate.capabilities?.identitySummary && (
                <p className="font-body text-[10px] text-[var(--text-tertiary)] leading-relaxed">
                  {activeTemplate.capabilities.identitySummary}
                </p>
              )}
            </div>

            <div>
              <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                Label Sampul
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={doc.cover.label}
                onChange={(e) =>
                  onUpdateDocument(
                    (d) => ({ ...d, cover: { ...d.cover, label: e.target.value } }),
                    "global:cover:label"
                  )
                }
                className="input-box !min-h-[38px] !py-1 !text-xs"
              />
            </div>

            <div>
              <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                Sapaan Tamu
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={doc.cover.guestGreetingLabel}
                onChange={(e) =>
                  onUpdateDocument(
                    (d) => ({
                      ...d,
                      cover: { ...d.cover, guestGreetingLabel: e.target.value },
                    }),
                    "global:cover:greeting"
                  )
                }
                className="input-box !min-h-[38px] !py-1 !text-xs"
              />
            </div>

            <div>
              <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                Petunjuk Buka Undangan
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={doc.cover.openHint}
                onChange={(e) =>
                  onUpdateDocument(
                    (d) => ({ ...d, cover: { ...d.cover, openHint: e.target.value } }),
                    "global:cover:hint"
                  )
                }
                className="input-box !min-h-[38px] !py-1 !text-xs"
              />
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
                Foto Sampul
              </p>
              <div className="aspect-[16/10] w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={doc.cover.image}
                  alt="Foto sampul"
                  referrerPolicy="no-referrer"
                  style={{
                    objectFit: doc.cover.mediaStyle?.objectFit ?? "cover",
                    objectPosition: doc.cover.mediaStyle?.objectPosition ?? "center",
                  }}
                  className="h-full w-full"
                />
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenMediaPicker(doc.cover.image, (url) =>
                      onUpdateDocument((d) => ({ ...d, cover: { ...d.cover, image: url } }))
                    )
                  }
                  className="btn-editorial-sm w-full min-h-[40px]"
                >
                  <ImagePlus size={13} />
                  Ganti Foto Sampul
                </button>
              )}
            </div>

            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
              <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block">
                Tata Letak Sampul
              </label>
              <select
                disabled={!canEdit}
                aria-label="Tata Letak Sampul"
                value={doc.cover.layoutVariant ?? "asymmetric"}
                onChange={(e) => {
                  const layoutVariant = e.target.value as CoverLayoutVariant;
                  onUpdateDocument(
                    (d) => ({
                      ...d,
                      cover: { ...d.cover, layoutVariant },
                    }),
                    "global:cover:layoutVariant"
                  );
                }}
                className="input-box !min-h-[38px] !py-1 !text-xs"
              >
                {coverLayouts.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <InspectorCollapsible
              level={2}
              title="Pengaturan sampul lainnya"
              description="Lapisan warna, huruf, warna teks, ornamen & posisi foto"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-body text-[11px] font-medium text-[var(--text-secondary)]">
                    Lapisan Warna Sampul
                  </label>
                  <span className="font-body text-[10px] tabular-nums text-[var(--text-secondary)]">
                    {doc.cover.overlayOpacity !== undefined
                      ? `${Math.round(doc.cover.overlayOpacity * 100)}%`
                      : "Bawaan (25%)"}
                  </span>
                </div>
                <input
                  type="range"
                  disabled={!canEdit}
                  min={0}
                  max={0.85}
                  step={0.05}
                  value={doc.cover.overlayOpacity ?? 0.25}
                  onChange={(e) =>
                    onUpdateDocument(
                      (d) => ({
                        ...d,
                        cover: { ...d.cover, overlayOpacity: Number(e.target.value) },
                      }),
                      "global:cover:overlay"
                    )
                  }
                  className="w-full h-6 accent-[var(--accent)]"
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    disabled={!canEdit}
                    value={
                      doc.cover.overlayColor && /^#[0-9a-fA-F]{6}$/.test(doc.cover.overlayColor)
                        ? doc.cover.overlayColor
                        : "#faf8f3"
                    }
                    onChange={(e) =>
                      onUpdateDocument(
                        (d) => ({
                          ...d,
                          cover: { ...d.cover, overlayColor: e.target.value },
                        }),
                        "global:cover:overlayColor"
                      )
                    }
                    aria-label="Warna overlay sampul"
                    className="h-9 w-9 border border-[var(--border)] p-0.5"
                  />
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={doc.cover.overlayColor ?? ""}
                    placeholder="Warna tema"
                    onChange={(e) =>
                      onUpdateDocument(
                        (d) => ({
                          ...d,
                          cover: {
                            ...d.cover,
                            overlayColor: e.target.value === "" ? undefined : e.target.value,
                          },
                        }),
                        "global:cover:overlayColor"
                      )
                    }
                    className="input-box !min-h-[36px] !py-1 !text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                <div>
                  <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Huruf Judul Sampul
                  </label>
                  <select
                    disabled={!canEdit}
                    aria-label="Huruf Judul Sampul"
                    value={doc.cover.fontFamily ?? "default"}
                    onChange={(e) => {
                      const fontFamily = e.target.value as FontFamilyToken;
                      onUpdateDocument(
                        (d) => ({
                          ...d,
                          cover: {
                            ...d.cover,
                            fontFamily: fontFamily === "default" ? undefined : fontFamily,
                          },
                        }),
                        "global:cover:fontFamily"
                      );
                    }}
                    className="input-box !min-h-[38px] !py-1 !text-xs"
                  >
                    {FONT_FAMILY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Warna Teks Sampul
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      disabled={!canEdit}
                      value={
                        doc.cover.textColor && /^#[0-9a-fA-F]{6}$/.test(doc.cover.textColor)
                          ? doc.cover.textColor
                          : "#2a2420"
                      }
                      onChange={(e) =>
                        onUpdateDocument(
                          (d) => ({
                            ...d,
                            cover: { ...d.cover, textColor: e.target.value },
                          }),
                          "global:cover:textColor"
                        )
                      }
                      aria-label="Warna teks sampul"
                      className="h-9 w-9 border border-[var(--border)] p-0.5"
                    />
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={doc.cover.textColor ?? ""}
                      placeholder="Bawaan tema"
                      onChange={(e) =>
                        onUpdateDocument(
                          (d) => ({
                            ...d,
                            cover: {
                              ...d.cover,
                              textColor: e.target.value === "" ? undefined : e.target.value,
                            },
                          }),
                          "global:cover:textColor"
                        )
                      }
                      className="input-box !min-h-[36px] !py-1 !text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
                  Elemen Dekoratif Sampul
                </p>
                {(
                  [
                    [
                      "showCornerFrame",
                      decorativeLabels.cornerFrame,
                      "Bingkai Sudut",
                      doc.cover.showCornerFrame !== false,
                    ],
                    [
                      "showFlourish",
                      decorativeLabels.flourish,
                      "Ornamen Garis Flourish",
                      doc.cover.showFlourish !== false,
                    ],
                    [
                      "showMonogram",
                      decorativeLabels.monogram,
                      "Monogram Pasangan",
                      doc.cover.showMonogram !== false,
                    ],
                  ] as const
                ).map(([field, label, accessibleLabel, checked]) => (
                  <label
                    key={field}
                    className="flex items-center justify-between gap-3 min-h-[42px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 cursor-pointer"
                  >
                    <span className="font-body text-xs text-[var(--text-primary)]">{label}</span>
                    <input
                      type="checkbox"
                      aria-label={accessibleLabel}
                      data-testid={`cover-toggle-${field}`}
                      disabled={!canEdit}
                      checked={checked}
                      onChange={(e) =>
                        onUpdateDocument((d) => ({
                          ...d,
                          cover: { ...d.cover, [field]: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>

              <MediaStyleControlGroup
                label="Posisi & Bentuk Foto Sampul"
                value={doc.cover.mediaStyle}
                canEdit={canEdit}
                showAspectRatio={false}
                onChange={updateCoverMediaStyle}
                onReset={() =>
                  onUpdateDocument((d) => ({
                    ...d,
                    cover: { ...d.cover, mediaStyle: undefined },
                  }))
                }
              />
            </InspectorCollapsible>
          </>
        )}

        {tab === "theme" && (() => {
          const currentPaletteLabel = themes[doc.theme.name]?.label ?? doc.theme.name;
          return (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="font-body text-[11px] font-semibold text-[var(--text-primary)] block">
                  Desain Undangan
                </label>
                <span className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
                  {activeTemplate.displayName}
                </span>
              </div>
              <p className="font-body text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Ganti desain kapan saja. Nama mempelai, jadwal acara, dan foto tetap aman tersimpan.
              </p>
              {switchedTemplateNotice && (
                <p
                  role="status"
                  className="border border-emerald-200 bg-emerald-50 px-2.5 py-2 font-body text-[11px] text-emerald-900"
                >
                  {switchedTemplateNotice}
                </p>
              )}
              <div className="grid grid-cols-1 gap-1.5">
                {TEMPLATE_DESIGN_SYSTEM_LIST.map((tpl) => {
                  const isActive = activeTemplate.id === tpl.id;
                  const defaultPalette = themes[tpl.appearance.defaultTheme];
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={!canEdit}
                      aria-pressed={isActive}
                      onClick={() => {
                        onUpdateDocument((d) =>
                          applyTemplateToDocument(d, tpl.id, {
                            syncThemePalette: true,
                            resetGlobalFonts: true,
                          })
                        );
                        setSwitchedTemplateNotice(
                          `Desain diubah ke ${tpl.displayName}. Semua isi undangan Anda tetap aman.`
                        );
                      }}
                      className={`min-h-[48px] flex items-start justify-between gap-2.5 border px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">
                          {tpl.displayName}
                        </p>
                        <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
                          {tpl.tagline}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center -space-x-1 pt-0.5">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/10"
                          style={{ backgroundColor: defaultPalette.bgPrimary }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/10"
                          style={{ backgroundColor: defaultPalette.accent }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <InspectorCollapsible
              level={2}
              testId="global-theme-level2"
              title="Pengaturan tema lainnya"
              description={`Warna: ${currentPaletteLabel} · Huruf Judul & Isi`}
            >
              <div className="space-y-2">
                <label className="font-body text-[11px] font-semibold text-[var(--text-primary)] block">
                  Warna Undangan
                </label>
                <div className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
                  {themeNames.map((name) => {
                    const p = themes[name];
                    const active = doc.theme.name === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          onUpdateDocument((d) => ({
                            ...d,
                            theme: { ...d.theme, name: name as ThemeName },
                          }))
                        }
                        className={`min-h-[38px] flex items-center gap-2 border px-2 py-1.5 text-left transition-colors ${
                          active
                            ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border)]"
                        }`}
                      >
                        <span className="flex shrink-0 -space-x-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: p.bgPrimary }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: p.accent }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: p.textPrimary }}
                          />
                        </span>
                        <span className="font-body text-[11px] truncate text-[var(--text-primary)]">
                          {p.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
                  Huruf Utama
                </p>
                <div>
                  <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Huruf Judul
                  </label>
                  <select
                    disabled={!canEdit}
                    value={doc.theme.fonts?.display ?? GLOBAL_DISPLAY_FONT_PRESETS[0]!.value}
                    onChange={(e) => {
                      const display = e.target.value;
                      onUpdateDocument((d) => ({
                        ...d,
                        theme: {
                          ...d.theme,
                          fonts: {
                            display,
                            body:
                              d.theme.fonts?.body ?? GLOBAL_BODY_FONT_PRESETS[0]!.value,
                          },
                        },
                      }));
                    }}
                    className="input-box !min-h-[38px] !py-1 !text-xs"
                  >
                    {GLOBAL_DISPLAY_FONT_PRESETS.map((opt) => (
                      <option key={opt.label} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                    Huruf Isi
                  </label>
                  <select
                    disabled={!canEdit}
                    value={doc.theme.fonts?.body ?? GLOBAL_BODY_FONT_PRESETS[0]!.value}
                    onChange={(e) => {
                      const body = e.target.value;
                      onUpdateDocument((d) => ({
                        ...d,
                        theme: {
                          ...d.theme,
                          fonts: {
                            display:
                              d.theme.fonts?.display ?? GLOBAL_DISPLAY_FONT_PRESETS[0]!.value,
                            body,
                          },
                        },
                      }));
                    }}
                    className="input-box !min-h-[38px] !py-1 !text-xs"
                  >
                    {GLOBAL_BODY_FONT_PRESETS.map((opt) => (
                      <option key={opt.label} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                {doc.theme.fonts && canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDocument((d) => ({
                        ...d,
                        theme: { ...d.theme, fonts: undefined },
                      }))
                    }
                    className="font-body text-[11px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] underline"
                  >
                    Kembalikan huruf asli desain
                  </button>
                )}
              </div>
            </InspectorCollapsible>
          </>
          );
        })()}

        {tab === "music" && (
          <MusicStudioPanel
            invitationId={invitationId}
            document={doc}
            canEdit={canEdit}
            syncedLyricsEntitled={syncedLyricsEntitled}
            onUpdateDocument={onUpdateDocument}
          />
        )}

        {(tab === "general" || tab === "features") && (
          <div className="space-y-4">
            {/* Level 1 — Essential Features */}
            <div className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
              <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
                Fitur Interaktif
              </p>
              {(
                [
                  ["photoBooth", "PhotoBooth Tamu", doc.features.photoBooth],
                  ["floatingBar", "Tombol Menu Bawah", doc.features.floatingBar],
                  [
                    "themeSwitch",
                    "Izinkan Tamu Ganti Tema",
                    doc.theme.allowGuestThemeSwitch,
                  ],
                ] as const
              ).map(([key, label, checked]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 min-h-[42px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 cursor-pointer"
                >
                  <span className="font-body text-xs text-[var(--text-primary)]">{label}</span>
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={checked}
                    onChange={(e) => {
                      const nextVal = e.target.checked;
                      onUpdateDocument((d) =>
                        key === "themeSwitch"
                          ? { ...d, theme: { ...d.theme, allowGuestThemeSwitch: nextVal } }
                          : { ...d, features: { ...d.features, [key]: nextVal } }
                      );
                    }}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              ))}
            </div>

            {/* Level 1 — Essential Wedding Identity */}
            <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
              <p className="font-body text-[11px] font-semibold text-[var(--text-primary)]">
                Info Pernikahan
              </p>

              <div>
                <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                  Nama Pasangan Tampil
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={doc.couple.displayPair}
                  onChange={(e) =>
                    onUpdateDocument(
                      (d) => ({
                        ...d,
                        couple: { ...d.couple, displayPair: e.target.value },
                      }),
                      "global:couple:displayPair"
                    )
                  }
                  className="input-box !min-h-[38px] !py-1 !text-xs"
                />
              </div>

              <div>
                <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                  Tanggal Utama
                </label>
                <input
                  type="date"
                  disabled={!canEdit}
                  value={doc.wedding.date}
                  onChange={(e) =>
                    onUpdateDocument((d) => ({
                      ...d,
                      wedding: { ...d.wedding, date: e.target.value },
                    }))
                  }
                  className="input-box !min-h-[38px] !py-1 !text-xs"
                />
              </div>

              <div>
                <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                  Teks Tanggal Tampil
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={doc.wedding.displayDate}
                  onChange={(e) =>
                    onUpdateDocument(
                      (d) => ({
                        ...d,
                        wedding: { ...d.wedding, displayDate: e.target.value },
                      }),
                      "global:wedding:displayDate"
                    )
                  }
                  className="input-box !min-h-[38px] !py-1 !text-xs"
                />
              </div>
            </div>

            {/* Level 2 — Sharing & Timezone */}
            <InspectorCollapsible
              level={2}
              testId="global-general-level2"
              title="Pengaturan lainnya"
              description="Tampilan link WhatsApp, judul tab & zona waktu"
            >
              <div>
                <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                  Judul Undangan
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={doc.meta.title}
                  onChange={(e) =>
                    onUpdateDocument(
                      (d) => ({ ...d, meta: { ...d.meta, title: e.target.value } }),
                      "global:meta:title"
                    )
                  }
                  className="input-box !min-h-[38px] !py-1 !text-xs"
                />
              </div>

              <div>
                <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                  Deskripsi Undangan
                </label>
                <p className="font-body text-[10px] text-[var(--text-tertiary)] mb-1.5">
                  Muncul saat tautan dibagikan di WhatsApp atau media sosial.
                </p>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={doc.meta.description}
                  onChange={(e) =>
                    onUpdateDocument(
                      (d) => ({ ...d, meta: { ...d.meta, description: e.target.value } }),
                      "global:meta:description"
                    )
                  }
                  className="input-box !text-xs resize-y"
                />
              </div>

              <div>
                <label className="font-body text-[11px] font-medium text-[var(--text-secondary)] block mb-1">
                  Zona Waktu
                </label>
                <select
                  disabled={!canEdit}
                  value={doc.wedding.timezone}
                  onChange={(e) =>
                    onUpdateDocument((d) => ({
                      ...d,
                      wedding: { ...d.wedding, timezone: e.target.value },
                    }))
                  }
                  className="input-box !min-h-[38px] !py-1 !text-xs"
                >
                  <option value="Asia/Jakarta">WIB (Jakarta)</option>
                  <option value="Asia/Makassar">WITA (Makassar)</option>
                  <option value="Asia/Jayapura">WIT (Jayapura)</option>
                  <option value="Asia/Singapore">SGT (Singapura)</option>
                </select>
              </div>
            </InspectorCollapsible>
          </div>
        )}
      </div>
    </aside>
  );
}
