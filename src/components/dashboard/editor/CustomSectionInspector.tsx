"use client";

import { useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookmarkPlus,
  Copy,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Ungroup,
  Unlock,
} from "lucide-react";
import { findCustomElement } from "@/src/modules/editor/document-ops";
import type {
  CustomElementCommonStyle,
  CustomElementNode,
  CustomGroupElement,
  CustomIconName,
  CustomOrnamentKind,
  CustomSectionData,
  FontFamilyToken,
  MediaStyleData,
  SavedCompositionData,
} from "@/src/modules/invitations/schema";
import {
  FONT_FAMILY_OPTIONS,
  GRADIENT_PRESETS,
} from "@/src/modules/invitations/styles";
import { MediaStyleControlGroup } from "./SectionStyleControls";

interface CustomSectionInspectorProps {
  section: CustomSectionData;
  selectedElementId: string | null;
  selectedElementIds: string[];
  savedCompositions: readonly SavedCompositionData[];
  canEdit: boolean;
  onUpdateSection: (
    updater: (s: CustomSectionData) => CustomSectionData,
    coalesceKey?: string
  ) => void;
  onSelectElement: (elementId: string | null) => void;
  onAddElement: (kind: CustomElementNode["kind"], parentGroupId?: string) => void;
  onUpdateElement: (
    elementId: string,
    updater: (el: CustomElementNode) => CustomElementNode,
    coalesceKey?: string
  ) => void;
  onMoveElement: (elementId: string, delta: -1 | 1) => void;
  onDuplicateElement: (elementId: string) => void;
  onDeleteElement: (elementId: string) => void;
  onGroupSelected: (elementIds: string[]) => void;
  onUngroupElement: (groupId: string) => void;
  onSaveComposition: (name: string) => boolean;
  onInsertComposition: (compositionId: string) => void;
  onDeleteComposition: (compositionId: string) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

const ELEMENT_PALETTE: ReadonlyArray<{
  kind: CustomElementNode["kind"];
  label: string;
}> = [
  { kind: "text", label: "+ Teks" },
  { kind: "image", label: "+ Foto" },
  { kind: "button", label: "+ Tombol" },
  { kind: "divider", label: "+ Garis" },
  { kind: "shape", label: "+ Bentuk" },
  { kind: "icon", label: "+ Ikon" },
  { kind: "ornament", label: "+ Ornamen" },
  { kind: "group", label: "+ Grup" },
];

const ICON_OPTIONS: ReadonlyArray<{ value: CustomIconName; label: string }> = [
  { value: "heart", label: "Hati" },
  { value: "sparkles", label: "Kilau" },
  { value: "rings", label: "Cincin / Permata" },
  { value: "calendar", label: "Kalender" },
  { value: "map-pin", label: "Pin Lokasi" },
  { value: "camera", label: "Kamera" },
  { value: "music", label: "Musik" },
  { value: "gift", label: "Kado" },
  { value: "flower", label: "Bunga" },
  { value: "star", label: "Bintang" },
];

const ORNAMENT_OPTIONS: ReadonlyArray<{ value: CustomOrnamentKind; label: string }> = [
  { value: "flourish", label: "Garis Ukir Klasik" },
  { value: "botanical", label: "Ranting Daun" },
  { value: "crest", label: "Bingkai Lambang" },
  { value: "corners", label: "Ornamen Sudut" },
  { value: "diamond-line", label: "Garis Berlian" },
];

export function getCustomElementDisplayName(el: CustomElementNode): string {
  if (el.label) return el.label;
  switch (el.kind) {
    case "text":
      return el.text.slice(0, 28) || "Teks";
    case "image":
      return el.alt || "Foto";
    case "button":
      return el.text || "Tombol";
    case "divider":
      return "Garis Pembatas";
    case "shape":
      return el.caption || "Bentuk Dekoratif";
    case "icon":
      return `Ikon (${ICON_OPTIONS.find((o) => o.value === el.icon)?.label ?? el.icon})`;
    case "ornament":
      return `Ornamen (${ORNAMENT_OPTIONS.find((o) => o.value === el.ornament)?.label ?? el.ornament})`;
    case "group":
      return `Grup (${el.children.length})`;
  }
}

export function CustomSectionInspector({
  section,
  selectedElementId,
  selectedElementIds,
  savedCompositions,
  canEdit,
  onUpdateSection,
  onSelectElement,
  onAddElement,
  onUpdateElement,
  onMoveElement,
  onDuplicateElement,
  onDeleteElement,
  onGroupSelected,
  onUngroupElement,
  onSaveComposition,
  onInsertComposition,
  onDeleteComposition,
  onOpenMediaPicker,
}: CustomSectionInspectorProps) {
  const [compName, setCompName] = useState("");
  const [compNotice, setCompNotice] = useState<string | null>(null);

  const selectedMatch = selectedElementId
    ? findCustomElement(section, selectedElementId)
    : null;

  const groupableSelectedIds = selectedElementIds.filter((id) =>
    section.props.elements.some((el) => el.id === id && el.kind !== "group")
  );

  // Contextual Element Inspector view when an element is selected
  if (selectedMatch) {
    const el = selectedMatch.node;
    const elLocked = Boolean(el.locked);
    const elCanEdit = canEdit && !elLocked;
    const st = el.style ?? {};

    const updateElStyle = (
      patch: Partial<CustomElementCommonStyle>,
      coalesceKey?: string
    ) => {
      onUpdateElement(
        el.id,
        (curr) => {
          const nextStyle: CustomElementCommonStyle = {
            ...(curr.style ?? {}),
            ...patch,
          };
          for (const k of Object.keys(nextStyle) as Array<keyof CustomElementCommonStyle>) {
            if (nextStyle[k] === undefined || nextStyle[k] === "") {
              delete nextStyle[k];
            }
          }
          return {
            ...curr,
            style: Object.keys(nextStyle).length > 0 ? nextStyle : undefined,
          };
        },
        coalesceKey
      );
    };

    return (
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 border border-[var(--border)] bg-[var(--bg-primary)] px-2.5 py-2">
          <button
            type="button"
            onClick={() => onSelectElement(null)}
            className="inline-flex items-center gap-1 font-body text-[11px] font-medium text-[var(--accent)] hover:underline"
          >
            <ArrowLeft size={12} />
            Semua Elemen
          </button>
          <div className="flex items-center gap-0.5">
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => onMoveElement(el.id, -1)}
                  disabled={elLocked}
                  title="Geser ke atas"
                  className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveElement(el.id, 1)}
                  disabled={elLocked}
                  title="Geser ke bawah"
                  className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateElement(el.id, (curr) => ({
                      ...curr,
                      visible: curr.visible === false ? true : false,
                    }))
                  }
                  title={el.visible === false ? "Tampilkan elemen" : "Sembunyikan elemen"}
                  className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  {el.visible === false ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateElement(el.id, (curr) => ({ ...curr, locked: !curr.locked }))
                  }
                  title={elLocked ? "Buka kunci elemen" : "Kunci elemen"}
                  className={`p-1 hover:text-[var(--text-primary)] ${
                    elLocked ? "text-amber-700" : "text-[var(--text-tertiary)]"
                  }`}
                >
                  {elLocked ? <Lock size={12} /> : <Unlock size={12} />}
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateElement(el.id)}
                  title="Gandakan elemen"
                  className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  <Copy size={12} />
                </button>
                <button
                  type="button"
                  disabled={elLocked}
                  onClick={() => onDeleteElement(el.id)}
                  title={elLocked ? "Buka kunci untuk menghapus" : "Hapus elemen"}
                  className="p-1 text-[var(--text-tertiary)] hover:text-red-700 disabled:opacity-30"
                >
                  <Trash2 size={12} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Element Label */}
        <div>
          <label className="eyebrow block mb-1">Nama Elemen</label>
          <input
            type="text"
            disabled={!elCanEdit}
            value={el.label ?? ""}
            placeholder={getCustomElementDisplayName(el)}
            onChange={(e) =>
              onUpdateElement(
                el.id,
                (curr) => ({
                  ...curr,
                  label: e.target.value.trim() ? e.target.value : undefined,
                }),
                `el:${el.id}:label`
              )
            }
            className="input-box !min-h-[32px] !py-1 !text-xs"
          />
        </div>

        {/* Kind-specific Properties */}
        {el.kind === "text" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div>
              <label className="eyebrow block mb-1">Jenis Teks</label>
              <select
                disabled={!elCanEdit}
                value={el.role}
                onChange={(e) =>
                  onUpdateElement(el.id, (curr) =>
                    curr.kind === "text"
                      ? { ...curr, role: e.target.value as typeof el.role }
                      : curr
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              >
                <option value="heading">Judul Utama</option>
                <option value="subheading">Subjudul</option>
                <option value="eyebrow">Label Kecil (Eyebrow)</option>
                <option value="body">Paragraf Biasa</option>
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Isi Teks</label>
              <textarea
                rows={4}
                disabled={!elCanEdit}
                value={el.text}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "text" ? { ...curr, text: e.target.value } : curr,
                    `el:${el.id}:text`
                  )
                }
                className="input-box !text-xs resize-y"
              />
              <p className="font-body text-[10px] text-[var(--text-tertiary)] mt-1">
                Tip: Anda juga bisa klik dua kali teks langsung di kanvas.
              </p>
            </div>
          </div>
        )}

        {el.kind === "image" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div className="aspect-[16/10] w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={el.src}
                alt={el.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            {elCanEdit && (
              <button
                type="button"
                onClick={() =>
                  onOpenMediaPicker(el.src, (url) =>
                    onUpdateElement(el.id, (curr) =>
                      curr.kind === "image" ? { ...curr, src: url } : curr
                    )
                  )
                }
                className="btn-editorial-sm w-full !text-[11px]"
              >
                <ImagePlus size={12} />
                Ganti Foto
              </button>
            )}
            <div>
              <label className="eyebrow block mb-1">Keterangan Foto</label>
              <input
                type="text"
                disabled={!elCanEdit}
                value={el.alt}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "image" ? { ...curr, alt: e.target.value } : curr,
                    `el:${el.id}:alt`
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              />
            </div>
            <MediaStyleControlGroup
              label="Crop, Rasio & Bingkai Foto"
              value={el.mediaStyle}
              canEdit={elCanEdit}
              showAspectRatio
              onChange={(patch: Partial<MediaStyleData>) =>
                onUpdateElement(
                  el.id,
                  (curr) =>
                    curr.kind === "image"
                      ? { ...curr, mediaStyle: { ...(curr.mediaStyle ?? {}), ...patch } }
                      : curr,
                  `el:${el.id}:media`
                )
              }
              onReset={() =>
                onUpdateElement(el.id, (curr) =>
                  curr.kind === "image" ? { ...curr, mediaStyle: undefined } : curr
                )
              }
            />
          </div>
        )}

        {el.kind === "button" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div>
              <label className="eyebrow block mb-1">Teks Tombol</label>
              <input
                type="text"
                disabled={!elCanEdit}
                value={el.text}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "button" ? { ...curr, text: e.target.value } : curr,
                    `el:${el.id}:btext`
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Tautan Tujuan</label>
              <input
                type="url"
                disabled={!elCanEdit}
                value={el.href}
                placeholder="https://..."
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "button" ? { ...curr, href: e.target.value } : curr,
                    `el:${el.id}:href`
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Gaya Tombol</label>
              <select
                disabled={!elCanEdit}
                value={el.variant}
                onChange={(e) =>
                  onUpdateElement(el.id, (curr) =>
                    curr.kind === "button"
                      ? { ...curr, variant: e.target.value as typeof el.variant }
                      : curr
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              >
                <option value="solid">Tombol Penuh</option>
                <option value="outline">Tombol Garis Tepi</option>
                <option value="ghost">Tombol Transparan</option>
              </select>
            </div>
            <label className="flex items-center gap-2 font-body text-[11px] text-[var(--text-secondary)]">
              <input
                type="checkbox"
                disabled={!elCanEdit}
                checked={el.openInNewTab}
                onChange={(e) =>
                  onUpdateElement(el.id, (curr) =>
                    curr.kind === "button"
                      ? { ...curr, openInNewTab: e.target.checked }
                      : curr
                  )
                }
                className="h-3.5 w-3.5 accent-[var(--accent)]"
              />
              Buka di tab baru
            </label>
          </div>
        )}

        {el.kind === "divider" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div>
              <label className="eyebrow block mb-1">Gaya Garis</label>
              <select
                disabled={!elCanEdit}
                value={el.dividerStyle}
                onChange={(e) =>
                  onUpdateElement(el.id, (curr) =>
                    curr.kind === "divider"
                      ? { ...curr, dividerStyle: e.target.value as typeof el.dividerStyle }
                      : curr
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              >
                <option value="solid">Garis Lurus</option>
                <option value="dashed">Garis Putus-putus</option>
                <option value="dotted">Titik-titik</option>
                <option value="double">Garis Ganda</option>
                <option value="gradient">Gradasi Halus</option>
              </select>
            </div>
            <div>
              <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                <span>Panjang Garis</span>
                <span>{el.widthPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                disabled={!elCanEdit}
                value={el.widthPct}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "divider"
                        ? { ...curr, widthPct: Number(e.target.value) }
                        : curr,
                    `el:${el.id}:dw`
                  )
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                <span>Ketebalan</span>
                <span>{el.thickness}px</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                disabled={!elCanEdit}
                value={el.thickness}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "divider"
                        ? { ...curr, thickness: Number(e.target.value) }
                        : curr,
                    `el:${el.id}:dt`
                  )
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Warna Garis</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={!elCanEdit}
                  value={el.color?.startsWith("#") ? el.color : "#8c6d46"}
                  onChange={(e) =>
                    onUpdateElement(
                      el.id,
                      (curr) =>
                        curr.kind === "divider" ? { ...curr, color: e.target.value } : curr,
                      `el:${el.id}:dc`
                    )
                  }
                  className="h-7 w-9 border border-[var(--border)] bg-transparent p-0.5"
                />
                {el.color && elCanEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(el.id, (curr) =>
                        curr.kind === "divider" ? { ...curr, color: undefined } : curr
                      )
                    }
                    className="font-body text-[10px] text-[var(--text-tertiary)] hover:underline"
                  >
                    Ikuti Tema
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {el.kind === "shape" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div>
              <label className="eyebrow block mb-1">Bentuk</label>
              <select
                disabled={!elCanEdit}
                value={el.shape}
                onChange={(e) =>
                  onUpdateElement(el.id, (curr) =>
                    curr.kind === "shape"
                      ? { ...curr, shape: e.target.value as typeof el.shape }
                      : curr
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              >
                <option value="rounded">Kotak Sudut Halus</option>
                <option value="rectangle">Kotak Tegas</option>
                <option value="pill">Kapsul (Pill)</option>
                <option value="circle">Lingkaran</option>
                <option value="arch">Lengkungan Kubah (Arch)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
                  Lebar ({el.widthPx}px)
                </label>
                <input
                  type="range"
                  min={40}
                  max={600}
                  step={10}
                  disabled={!elCanEdit}
                  value={el.widthPx}
                  onChange={(e) =>
                    onUpdateElement(
                      el.id,
                      (curr) =>
                        curr.kind === "shape"
                          ? { ...curr, widthPx: Number(e.target.value) }
                          : curr,
                      `el:${el.id}:sw`
                    )
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
                  Tinggi ({el.heightPx}px)
                </label>
                <input
                  type="range"
                  min={32}
                  max={500}
                  step={8}
                  disabled={!elCanEdit}
                  value={el.heightPx}
                  onChange={(e) =>
                    onUpdateElement(
                      el.id,
                      (curr) =>
                        curr.kind === "shape"
                          ? { ...curr, heightPx: Number(e.target.value) }
                          : curr,
                      `el:${el.id}:sh`
                    )
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>
            </div>
            <div>
              <label className="eyebrow block mb-1">Teks di Dalam Bentuk</label>
              <input
                type="text"
                disabled={!elCanEdit}
                value={el.caption ?? ""}
                placeholder="Opsional"
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "shape"
                        ? { ...curr, caption: e.target.value || undefined }
                        : curr,
                    `el:${el.id}:scap`
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              />
            </div>
          </div>
        )}

        {el.kind === "icon" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div>
              <label className="eyebrow block mb-1">Pilih Ikon</label>
              <select
                disabled={!elCanEdit}
                value={el.icon}
                onChange={(e) =>
                  onUpdateElement(el.id, (curr) =>
                    curr.kind === "icon"
                      ? { ...curr, icon: e.target.value as CustomIconName }
                      : curr
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              >
                {ICON_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                <span>Ukuran Ikon</span>
                <span>{el.sizePx}px</span>
              </div>
              <input
                type="range"
                min={14}
                max={96}
                step={2}
                disabled={!elCanEdit}
                value={el.sizePx}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "icon" ? { ...curr, sizePx: Number(e.target.value) } : curr,
                    `el:${el.id}:isize`
                  )
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Warna Ikon</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={!elCanEdit}
                  value={el.color?.startsWith("#") ? el.color : "#8c6d46"}
                  onChange={(e) =>
                    onUpdateElement(
                      el.id,
                      (curr) =>
                        curr.kind === "icon" ? { ...curr, color: e.target.value } : curr,
                      `el:${el.id}:ic`
                    )
                  }
                  className="h-7 w-9 border border-[var(--border)] bg-transparent p-0.5"
                />
                {el.color && elCanEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(el.id, (curr) =>
                        curr.kind === "icon" ? { ...curr, color: undefined } : curr
                      )
                    }
                    className="font-body text-[10px] text-[var(--text-tertiary)] hover:underline"
                  >
                    Ikuti Tema
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {el.kind === "ornament" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div>
              <label className="eyebrow block mb-1">Bentuk Ornamen</label>
              <select
                disabled={!elCanEdit}
                value={el.ornament}
                onChange={(e) =>
                  onUpdateElement(el.id, (curr) =>
                    curr.kind === "ornament"
                      ? { ...curr, ornament: e.target.value as CustomOrnamentKind }
                      : curr
                  )
                }
                className="input-box !min-h-[32px] !py-1 !text-xs"
              >
                {ORNAMENT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                <span>Lebar Ornamen</span>
                <span>{el.widthPx}px</span>
              </div>
              <input
                type="range"
                min={60}
                max={420}
                step={10}
                disabled={!elCanEdit}
                value={el.widthPx}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "ornament"
                        ? { ...curr, widthPx: Number(e.target.value) }
                        : curr,
                    `el:${el.id}:ow`
                  )
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Warna Ornamen</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={!elCanEdit}
                  value={el.color?.startsWith("#") ? el.color : "#8c6d46"}
                  onChange={(e) =>
                    onUpdateElement(
                      el.id,
                      (curr) =>
                        curr.kind === "ornament" ? { ...curr, color: e.target.value } : curr,
                      `el:${el.id}:oc`
                    )
                  }
                  className="h-7 w-9 border border-[var(--border)] bg-transparent p-0.5"
                />
                {el.color && elCanEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(el.id, (curr) =>
                        curr.kind === "ornament" ? { ...curr, color: undefined } : curr
                      )
                    }
                    className="font-body text-[10px] text-[var(--text-tertiary)] hover:underline"
                  >
                    Ikuti Tema
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {el.kind === "group" && (
          <div className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow text-[var(--accent)]">
                Pengaturan Grup ({el.children.length} item)
              </span>
              {elCanEdit && (
                <button
                  type="button"
                  onClick={() => onUngroupElement(el.id)}
                  className="inline-flex items-center gap-1 font-body text-[10px] text-[var(--accent)] hover:underline"
                >
                  <Ungroup size={11} />
                  Pisahkan Grup
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
                  Arah Susunan
                </label>
                <select
                  disabled={!elCanEdit}
                  value={el.direction}
                  onChange={(e) =>
                    onUpdateElement(el.id, (curr) =>
                      curr.kind === "group"
                        ? { ...curr, direction: e.target.value as CustomGroupElement["direction"] }
                        : curr
                    )
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                >
                  <option value="column">Ke Bawah (Vertikal)</option>
                  <option value="row">Sejajar (Horisontal)</option>
                </select>
              </div>
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
                  Perataan Isi
                </label>
                <select
                  disabled={!elCanEdit}
                  value={el.alignItems}
                  onChange={(e) =>
                    onUpdateElement(el.id, (curr) =>
                      curr.kind === "group"
                        ? {
                            ...curr,
                            alignItems: e.target.value as CustomGroupElement["alignItems"],
                          }
                        : curr
                    )
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                >
                  <option value="start">Awal</option>
                  <option value="center">Tengah</option>
                  <option value="end">Akhir</option>
                  <option value="stretch">Penuhi Ruang</option>
                </select>
              </div>
            </div>
            <div>
              <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                <span>Jarak Antar Item</span>
                <span>{el.gap}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={48}
                step={2}
                disabled={!elCanEdit}
                value={el.gap}
                onChange={(e) =>
                  onUpdateElement(
                    el.id,
                    (curr) =>
                      curr.kind === "group" ? { ...curr, gap: Number(e.target.value) } : curr,
                    `el:${el.id}:ggap`
                  )
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>

            {elCanEdit && (
              <div className="border-t border-[var(--border-subtle)] pt-2 space-y-1.5">
                <p className="font-body text-[10px] uppercase tracking-[0.1em] text-[var(--text-tertiary)]">
                  Tambah ke Grup
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {ELEMENT_PALETTE.filter((p) => p.kind !== "group").map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => onAddElement(item.kind, el.id)}
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] py-1 font-body text-[10px] text-[var(--text-primary)] hover:border-[var(--accent)]"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Shared Element Style Controls */}
        <details
          open
          className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 space-y-2.5"
        >
          <summary className="cursor-pointer font-body text-[11px] font-medium text-[var(--text-primary)] flex items-center justify-between">
            <span>Tampilan & Ukuran Elemen</span>
            {el.style && elCanEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onUpdateElement(el.id, (curr) => ({ ...curr, style: undefined }));
                }}
                className="inline-flex items-center gap-1 font-body text-[10px] text-[var(--text-tertiary)] hover:underline"
              >
                <RotateCcw size={10} />
                Reset
              </button>
            )}
          </summary>

          {(el.kind === "text" || el.kind === "button" || el.kind === "shape") && (
            <div className="space-y-2 pt-1.5 border-t border-[var(--border-subtle)]">
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                    Jenis Huruf
                  </label>
                  <select
                    disabled={!elCanEdit}
                    value={st.fontFamily ?? "default"}
                    onChange={(e) =>
                      updateElStyle({
                        fontFamily:
                          e.target.value === "default"
                            ? undefined
                            : (e.target.value as FontFamilyToken),
                      })
                    }
                    className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                  >
                    {FONT_FAMILY_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                    Ketebalan
                  </label>
                  <select
                    disabled={!elCanEdit}
                    value={st.fontWeight ?? ""}
                    onChange={(e) =>
                      updateElStyle({
                        fontWeight: (e.target.value || undefined) as CustomElementCommonStyle["fontWeight"],
                      })
                    }
                    className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                  >
                    <option value="">Bawaan</option>
                    <option value="300">Tipis (300)</option>
                    <option value="400">Normal (400)</option>
                    <option value="500">Sedang (500)</option>
                    <option value="600">Semi Tebal (600)</option>
                    <option value="700">Tebal (700)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                    <span>Ukuran Teks</span>
                    <span>{st.fontSize ? `${st.fontSize}px` : "Auto"}</span>
                  </div>
                  <input
                    type="range"
                    min={11}
                    max={72}
                    step={1}
                    disabled={!elCanEdit}
                    value={st.fontSize ?? 16}
                    onChange={(e) =>
                      updateElStyle({ fontSize: Number(e.target.value) }, `el:${el.id}:fs`)
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                    <span>Tinggi Baris</span>
                    <span>{st.lineHeight ? st.lineHeight.toFixed(2) : "Auto"}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.4}
                    step={0.05}
                    disabled={!elCanEdit}
                    value={st.lineHeight ?? 1.5}
                    onChange={(e) =>
                      updateElStyle({ lineHeight: Number(e.target.value) }, `el:${el.id}:lh`)
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex border border-[var(--border)] bg-[var(--bg-elevated)]">
                  {(
                    [
                      ["left", AlignLeft, "Kiri"],
                      ["center", AlignCenter, "Tengah"],
                      ["right", AlignRight, "Kanan"],
                      ["justify", AlignJustify, "Rata"],
                    ] as const
                  ).map(([val, Icon, lbl], idx) => (
                    <button
                      key={val}
                      type="button"
                      disabled={!elCanEdit}
                      onClick={() => updateElStyle({ textAlign: val })}
                      title={`Rata ${lbl}`}
                      className={`p-1.5 ${idx > 0 ? "border-l border-[var(--border)]" : ""} ${
                        st.textAlign === val
                          ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      <Icon size={11} />
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    disabled={!elCanEdit}
                    value={st.textColor?.startsWith("#") ? st.textColor : "#2c241d"}
                    onChange={(e) =>
                      updateElStyle({ textColor: e.target.value }, `el:${el.id}:tc`)
                    }
                    title="Warna teks"
                    className="h-7 w-8 border border-[var(--border)] bg-transparent p-0.5"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Background & Border & Size for any element */}
          <div className="space-y-2 pt-1.5 border-t border-[var(--border-subtle)]">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                  Warna Latar
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    disabled={!elCanEdit}
                    value={st.backgroundColor?.startsWith("#") ? st.backgroundColor : "#faf7f2"}
                    onChange={(e) =>
                      updateElStyle(
                        { backgroundColor: e.target.value, backgroundGradient: undefined },
                        `el:${el.id}:bg`
                      )
                    }
                    className="h-7 w-8 border border-[var(--border)] bg-transparent p-0.5"
                  />
                  {st.backgroundColor && elCanEdit && (
                    <button
                      type="button"
                      onClick={() => updateElStyle({ backgroundColor: undefined })}
                      className="font-body text-[10px] text-[var(--text-tertiary)] hover:underline"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                  Gradasi Latar
                </label>
                <select
                  disabled={!elCanEdit}
                  value={st.backgroundGradient ?? ""}
                  onChange={(e) =>
                    updateElStyle({
                      backgroundGradient: e.target.value || undefined,
                    })
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[10px]"
                >
                  <option value="">Tidak ada</option>
                  {GRADIENT_PRESETS.map((g) => (
                    <option key={g.label} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                  Garis Tepi (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={16}
                  disabled={!elCanEdit}
                  value={st.borderWidth ?? 0}
                  onChange={(e) =>
                    updateElStyle(
                      { borderWidth: Number(e.target.value) || 0 },
                      `el:${el.id}:bw`
                    )
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                />
              </div>
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                  Lengkungan
                </label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  disabled={!elCanEdit}
                  value={st.borderRadius ?? 0}
                  onChange={(e) =>
                    updateElStyle(
                      { borderRadius: Number(e.target.value) || 0 },
                      `el:${el.id}:br`
                    )
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                />
              </div>
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                  Bayangan
                </label>
                <select
                  disabled={!elCanEdit}
                  value={st.shadow ?? "none"}
                  onChange={(e) =>
                    updateElStyle({
                      shadow: e.target.value as CustomElementCommonStyle["shadow"],
                    })
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[10px]"
                >
                  <option value="none">Tanpa</option>
                  <option value="sm">Tipis</option>
                  <option value="md">Sedang</option>
                  <option value="lg">Lembut</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                  Ruang Dalam Samping
                </label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  disabled={!elCanEdit}
                  value={st.paddingX ?? 0}
                  onChange={(e) =>
                    updateElStyle({ paddingX: Number(e.target.value) || 0 }, `el:${el.id}:px`)
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                />
              </div>
              <div>
                <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-0.5">
                  Ruang Dalam Atas/Bawah
                </label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  disabled={!elCanEdit}
                  value={st.paddingY ?? 0}
                  onChange={(e) =>
                    updateElStyle({ paddingY: Number(e.target.value) || 0 }, `el:${el.id}:py`)
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                  <span>Lebar (%)</span>
                  <span>{st.widthPct ? `${st.widthPct}%` : "Auto"}</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  step={5}
                  disabled={!elCanEdit}
                  value={st.widthPct ?? 100}
                  onChange={(e) =>
                    updateElStyle({ widthPct: Number(e.target.value) }, `el:${el.id}:wp`)
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>
              <div>
                <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
                  <span>Transparansi</span>
                  <span>{Math.round((st.opacity ?? 1) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  disabled={!elCanEdit}
                  value={st.opacity ?? 1}
                  onChange={(e) =>
                    updateElStyle({ opacity: Number(e.target.value) }, `el:${el.id}:op`)
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>
            </div>
          </div>
        </details>
      </div>
    );
  }

  // Section overview view when no specific element is selected
  return (
    <div className="space-y-4">
      <div>
        <label className="eyebrow block mb-1">Nama Bagian</label>
        <input
          type="text"
          disabled={!canEdit}
          value={section.props.sectionLabel}
          onChange={(e) =>
            onUpdateSection(
              (s) => ({
                ...s,
                props: { ...s.props, sectionLabel: e.target.value },
              }),
              `sec:${section.id}:clabel`
            )
          }
          className="input-box !text-xs"
        />
      </div>

      {/* Layout Mode inside Custom Section */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 space-y-2.5">
        <p className="eyebrow text-[var(--accent)]">Susunan Elemen</p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
              Mode Susunan
            </label>
            <select
              disabled={!canEdit}
              value={section.props.layoutMode}
              onChange={(e) =>
                onUpdateSection((s) => ({
                  ...s,
                  props: {
                    ...s.props,
                    layoutMode: e.target.value as CustomSectionData["props"]["layoutMode"],
                  },
                }))
              }
              className="input-box !min-h-[30px] !py-0.5 !text-xs"
            >
              <option value="stack">Menumpuk ke Bawah</option>
              <option value="row">Sejajar ke Samping</option>
              <option value="grid">Kotak Berkolom (Grid)</option>
            </select>
          </div>
          <div>
            <label className="font-body text-[10px] text-[var(--text-tertiary)] block mb-1">
              Perataan
            </label>
            <select
              disabled={!canEdit}
              value={section.props.alignItems}
              onChange={(e) =>
                onUpdateSection((s) => ({
                  ...s,
                  props: {
                    ...s.props,
                    alignItems: e.target.value as CustomSectionData["props"]["alignItems"],
                  },
                }))
              }
              className="input-box !min-h-[30px] !py-0.5 !text-xs"
            >
              <option value="start">Kiri / Awal</option>
              <option value="center">Tengah</option>
              <option value="end">Kanan / Akhir</option>
              <option value="stretch">Penuhi Lebar</option>
            </select>
          </div>
        </div>

        {section.props.layoutMode === "grid" && (
          <div>
            <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
              <span>Jumlah Kolom</span>
              <span>{section.props.columns} kolom</span>
            </div>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              disabled={!canEdit}
              value={section.props.columns}
              onChange={(e) =>
                onUpdateSection((s) => ({
                  ...s,
                  props: { ...s.props, columns: Number(e.target.value) },
                }))
              }
              className="w-full accent-[var(--accent)]"
            />
          </div>
        )}

        <div>
          <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)]">
            <span>Jarak Antar Elemen</span>
            <span>{section.props.gap}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={64}
            step={2}
            disabled={!canEdit}
            value={section.props.gap}
            onChange={(e) =>
              onUpdateSection(
                (s) => ({
                  ...s,
                  props: { ...s.props, gap: Number(e.target.value) },
                }),
                `sec:${section.id}:cgap`
              )
            }
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      {/* Add Element Palette */}
      {canEdit && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-[var(--accent)]">Tambah Elemen</p>
            <span className="font-body text-[10px] text-[var(--text-tertiary)]">
              {section.props.elements.length}/40
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ELEMENT_PALETTE.map((item) => (
              <button
                key={item.kind}
                type="button"
                disabled={section.props.elements.length >= 40}
                onClick={() => onAddElement(item.kind)}
                className="border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 text-left font-body text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-40 transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Element List Quick Selector + Multi-select Grouping */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="eyebrow">Daftar Elemen ({section.props.elements.length})</p>
          {canEdit && groupableSelectedIds.length >= 2 && (
            <button
              type="button"
              onClick={() => onGroupSelected(groupableSelectedIds)}
              className="inline-flex items-center gap-1 bg-[var(--accent)] text-white px-2 py-0.5 font-body text-[10px] font-medium"
            >
              <FolderPlus size={11} />
              Kelompokkan ({groupableSelectedIds.length})
            </button>
          )}
        </div>

        {section.props.elements.length === 0 ? (
          <p className="font-body text-[11px] text-[var(--text-tertiary)] border border-dashed border-[var(--border)] p-3 text-center">
            Belum ada elemen. Pilih salah satu tombol di atas untuk mulai menyusun.
          </p>
        ) : (
          <div className="space-y-1">
            {section.props.elements.map((el) => (
              <div
                key={el.id}
                className="flex items-center justify-between gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 hover:border-[var(--accent)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectElement(el.id)}
                  className="flex-1 min-w-0 text-left font-body text-xs text-[var(--text-primary)] truncate"
                >
                  {getCustomElementDisplayName(el)}
                </button>
                {canEdit && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDuplicateElement(el.id)}
                      title="Gandakan"
                      className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    >
                      <Copy size={11} />
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(el.locked)}
                      onClick={() => onDeleteElement(el.id)}
                      title="Hapus"
                      className="p-1 text-[var(--text-tertiary)] hover:text-red-700 disabled:opacity-30"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved Reusable Compositions */}
      <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2.5">
        <p className="eyebrow text-[var(--accent)]">Komposisi Tersimpan</p>
        {canEdit && (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              placeholder="Nama preset komposisi..."
              className="input-box !min-h-[32px] !py-1 !text-xs flex-1"
            />
            <button
              type="button"
              onClick={() => {
                const ok = onSaveComposition(compName || section.props.sectionLabel);
                if (ok) {
                  setCompName("");
                  setCompNotice("Komposisi berhasil disimpan.");
                  setTimeout(() => setCompNotice(null), 2200);
                } else {
                  setCompNotice("Batas maksimal komposisi tercapai.");
                }
              }}
              className="btn-editorial-sm !text-[11px] shrink-0"
              title="Simpan susunan bagian ini sebagai komposisi pakai-ulang"
            >
              <BookmarkPlus size={12} />
              Simpan
            </button>
          </div>
        )}
        {compNotice && (
          <p className="font-body text-[10px] text-emerald-700">{compNotice}</p>
        )}

        {savedCompositions.length > 0 && (
          <div className="space-y-1">
            {savedCompositions.map((comp) => (
              <div
                key={comp.id}
                className="flex items-center justify-between gap-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <p className="font-body text-xs text-[var(--text-primary)] truncate">
                    {comp.name}
                  </p>
                  <p className="font-body text-[10px] text-[var(--text-tertiary)]">
                    {comp.elements.length} elemen
                  </p>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInsertComposition(comp.id)}
                      className="inline-flex items-center gap-0.5 border border-[var(--border)] px-1.5 py-0.5 font-body text-[10px] hover:border-[var(--accent)]"
                      title="Tambahkan sebagai bagian baru"
                    >
                      <Plus size={10} />
                      Pakai
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteComposition(comp.id)}
                      title="Hapus preset"
                      className="p-1 text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
