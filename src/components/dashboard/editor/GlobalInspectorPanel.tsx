"use client";

import { useState } from "react";
import { ImagePlus, Palette, PanelRightClose, Settings2, SlidersHorizontal, Sparkles } from "lucide-react";
import { themeNames, themes, type ThemeName } from "@/src/data/theme";
import {
  GLOBAL_BODY_FONT_PRESETS,
  GLOBAL_DISPLAY_FONT_PRESETS,
} from "@/src/modules/invitations/styles";
import type { InvitationDocumentV1, MediaStyleData } from "@/src/modules/invitations/schema";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  applyTemplateToDocument,
  resolveTemplateDesignSystem,
} from "@/src/templates/registry";
import { MediaStyleControlGroup } from "./SectionStyleControls";

interface GlobalInspectorPanelProps {
  document: InvitationDocumentV1;
  canEdit: boolean;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
  onCollapse?: () => void;
  embedded?: boolean;
}

type GlobalTab = "cover" | "theme" | "general" | "features";

export function GlobalInspectorPanel({
  document: doc,
  canEdit,
  onUpdateDocument,
  onOpenMediaPicker,
  onCollapse,
  embedded = false,
}: GlobalInspectorPanelProps) {
  const [tab, setTab] = useState<GlobalTab>("cover");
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

  return (
    <aside
      className={`flex flex-col h-full min-h-0 overflow-hidden bg-[var(--bg-elevated)] ${
        embedded ? "" : "border border-[var(--border)]"
      }`}
    >
      <div className="shrink-0 px-3.5 h-10 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal size={13} className="text-[var(--accent)] shrink-0" />
          <span className="eyebrow truncate">Global & Sampul</span>
        </div>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            title="Ciutkan panel Properti"
            aria-label="Ciutkan panel Properti"
            className="p-1 shrink-0 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
          >
            <PanelRightClose size={14} />
          </button>
        )}
      </div>

      <div className="shrink-0 grid grid-cols-4 border-b border-[var(--border-subtle)]">
        {(
          [
            ["cover", "Sampul", ImagePlus],
            ["theme", "Tema", Palette],
            ["general", "Umum", Settings2],
            ["features", "Fitur", Sparkles],
          ] as const
        ).map(([key, label, Icon], idx) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex flex-col items-center justify-center gap-1 py-2 font-body text-[10px] transition-colors ${
              idx > 0 ? "border-l border-[var(--border-subtle)]" : ""
            } ${
              tab === key
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-primary)]"
            }`}
          >
            <Icon size={12} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="p-3.5 space-y-4 overflow-y-auto flex-1 min-h-0">
        {tab === "cover" && (
          <>
            <div>
              <label className="eyebrow block mb-1">Label Sampul</label>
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
                className="input-box !text-xs"
              />
            </div>

            <div>
              <label className="eyebrow block mb-1">Sapaan Tamu</label>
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
                className="input-box !text-xs"
              />
            </div>

            <div>
              <label className="eyebrow block mb-1">Petunjuk Buka Undangan</label>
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
                className="input-box !text-xs"
              />
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="eyebrow">Foto Sampul</p>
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
                  className="btn-editorial-sm w-full"
                >
                  <ImagePlus size={13} />
                  Ganti Foto Sampul
                </button>
              )}
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between">
                <label className="font-body text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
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
                className="w-full accent-[var(--accent)]"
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
                  className="h-8 w-8 border border-[var(--border)] p-0.5"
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
                  className="input-box !min-h-[32px] !py-1 !text-xs font-mono"
                />
              </div>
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
          </>
        )}

        {tab === "theme" && (() => {
          const activeTemplate = resolveTemplateDesignSystem(doc);
          return (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="eyebrow block">Desain Undangan</label>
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
                  className="border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-body text-[11px] text-emerald-900"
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
                      className={`flex items-start justify-between gap-2.5 border px-2.5 py-2 text-left transition-colors ${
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
                          className="h-3 w-3 rounded-full border border-black/10"
                          style={{ backgroundColor: defaultPalette.bgPrimary }}
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-black/10"
                          style={{ backgroundColor: defaultPalette.accent }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <label className="eyebrow block">Warna Undangan</label>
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
                      className={`flex items-center gap-2 border px-2 py-1.5 text-left transition-colors ${
                        active
                          ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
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
              <p className="eyebrow text-[var(--accent)]">Huruf Utama</p>
              <div>
                <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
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
                  className="input-box !text-xs"
                >
                  {GLOBAL_DISPLAY_FONT_PRESETS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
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
                  className="input-box !text-xs"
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
          </>
          );
        })()}

        {tab === "general" && (
          <>
            <div>
              <label className="eyebrow block mb-1">Judul Undangan</label>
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
                className="input-box !text-xs"
              />
            </div>

            <div>
              <label className="eyebrow block mb-1">Deskripsi Undangan</label>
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
              <label className="eyebrow block mb-1">Nama Pasangan Tampil</label>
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
                className="input-box !text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="eyebrow block mb-1">Tanggal Utama</label>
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
                  className="input-box !text-xs"
                />
              </div>
              <div>
                <label className="eyebrow block mb-1">Zona Waktu</label>
                <select
                  disabled={!canEdit}
                  value={doc.wedding.timezone}
                  onChange={(e) =>
                    onUpdateDocument((d) => ({
                      ...d,
                      wedding: { ...d.wedding, timezone: e.target.value },
                    }))
                  }
                  className="input-box !text-xs"
                >
                  <option value="Asia/Jakarta">WIB (Jakarta)</option>
                  <option value="Asia/Makassar">WITA (Makassar)</option>
                  <option value="Asia/Jayapura">WIT (Jayapura)</option>
                  <option value="Asia/Singapore">SGT (Singapura)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="eyebrow block mb-1">Teks Tanggal Tampil</label>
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
                className="input-box !text-xs"
              />
            </div>
          </>
        )}

        {tab === "features" && (
          <div className="space-y-3">
            <p className="eyebrow text-[var(--accent)]">Fitur Interaktif</p>
            {(
              [
                ["photoBooth", "PhotoBooth Tamu", doc.features.photoBooth],
                ["floatingBar", "Tombol Menu Bawah", doc.features.floatingBar],
                ["lyricsRail", "Tampilkan Lirik Musik", doc.features.lyricsRail],
                [
                  "themeSwitch",
                  "Izinkan Tamu Ganti Tema",
                  doc.theme.allowGuestThemeSwitch,
                ],
              ] as const
            ).map(([key, label, checked]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 cursor-pointer"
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

            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
              <p className="eyebrow text-[var(--accent)]">Musik Latar (Opsional)</p>
              <div>
                <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                  Tautan Musik Latar
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={doc.audio?.src ?? ""}
                  placeholder="/music/wedding.mp3 atau https://..."
                  onChange={(e) => {
                    const src = e.target.value;
                    onUpdateDocument(
                      (d) => ({
                        ...d,
                        audio: src.trim()
                          ? { src, ...(d.audio?.lyricsSrc ? { lyricsSrc: d.audio.lyricsSrc } : {}) }
                          : undefined,
                      }),
                      "global:audio:src"
                    );
                  }}
                  className="input-box !text-xs"
                />
              </div>
              {doc.audio?.src && (
                <div>
                  <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                    Tautan Lirik (opsional)
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={doc.audio?.lyricsSrc ?? ""}
                    placeholder="/music/lyrics.lrc"
                    onChange={(e) => {
                      const lyricsSrc = e.target.value;
                      onUpdateDocument(
                        (d) => ({
                          ...d,
                          audio: d.audio
                            ? {
                                src: d.audio.src,
                                ...(lyricsSrc.trim() ? { lyricsSrc } : {}),
                              }
                            : undefined,
                        }),
                        "global:audio:lyrics"
                      );
                    }}
                    className="input-box !text-xs"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
