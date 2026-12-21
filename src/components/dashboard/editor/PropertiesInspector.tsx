"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  FileText,
  ImagePlus,
  Lock,
  Palette,
  PanelRightClose,
  Plus,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import type { EntitlementsMap } from "@/src/modules/billing/packages-catalog";
import { getSectionDefinition } from "@/src/modules/invitations/registry";
import type {
  CoupleLayoutVariant,
  CustomElementNode,
  EventItemData,
  EventsLayoutVariant,
  GalleryItemData,
  GalleryLayoutVariant,
  GiftMethodData,
  InvitationDocumentV1,
  InvitationSection,
  MediaStyleData,
  SectionStyleFields,
  StoryItemData,
  StoryLayoutVariant,
} from "@/src/modules/invitations/schema";
import { updateCustomElement } from "@/src/modules/editor/document-ops";
import {
  getStyleOverrideKeys,
  type EditorViewport,
} from "@/src/modules/invitations/styles";
import { resolveTemplateDesignSystem } from "@/src/templates/registry";
import { CustomSectionInspector } from "./CustomSectionInspector";
import { GlobalInspectorPanel, type GlobalTab } from "./GlobalInspectorPanel";
import {
  MediaStyleControlGroup,
  SectionStyleTabPanel,
  scrollFocusedInputIntoView,
} from "./SectionStyleControls";

interface PropertiesInspectorProps {
  invitationId: string;
  document: InvitationDocumentV1;
  selectedSectionId: string | null;
  selectedElementId?: string | null;
  selectedElementIds?: string[];
  viewport: EditorViewport;
  canEdit: boolean;
  entitlements?: EntitlementsMap;
  requestedGlobalTab?: { tab: GlobalTab; nonce: number } | null;
  onChangeViewport: (vp: EditorViewport) => void;
  onSelectElement?: (sectionId: string, elementId: string | null) => void;
  onAddCustomElement?: (
    sectionId: string,
    kind: CustomElementNode["kind"],
    parentGroupId?: string
  ) => void;
  onDuplicateCustomElement?: (sectionId: string, elementId: string) => void;
  onDeleteCustomElement?: (sectionId: string, elementId: string) => void;
  onMoveCustomElement?: (sectionId: string, elementId: string, delta: -1 | 1) => void;
  onGroupCustomElements?: (sectionId: string, elementIds: string[]) => void;
  onUngroupCustomElement?: (sectionId: string, groupId: string) => void;
  onSaveComposition?: (sectionId: string, name: string) => boolean;
  onInsertComposition?: (compositionId: string) => void;
  onDeleteComposition?: (compositionId: string) => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onUpdateSectionStyle: (
    sectionId: string,
    patch: Partial<SectionStyleFields>,
    viewport: EditorViewport,
    coalesceKey?: string
  ) => void;
  onClearSectionStyleKey: (
    sectionId: string,
    key: keyof SectionStyleFields,
    viewport: EditorViewport
  ) => void;
  onResetViewportOverrides: (sectionId: string, viewport: "tablet" | "mobile") => void;
  onResetSectionStyle: (sectionId: string) => void;
  onToggleHiddenOn: (sectionId: string, viewport: EditorViewport, hidden: boolean) => void;
  onMoveSection: (sectionId: string, delta: -1 | 1) => void;
  onToggleVisibility: (sectionId: string) => void;
  onToggleLock: (sectionId: string) => void;
  onDuplicateSection: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
  onCollapse?: () => void;
  embedded?: boolean;
  isOverlayDrawer?: boolean;
}

type InspectorTab = "content" | "style" | "options";

export function PropertiesInspector({
  invitationId,
  document: doc,
  selectedSectionId,
  selectedElementId = null,
  selectedElementIds = [],
  viewport,
  canEdit,
  entitlements,
  requestedGlobalTab = null,
  onChangeViewport,
  onSelectElement,
  onAddCustomElement,
  onDuplicateCustomElement,
  onDeleteCustomElement,
  onMoveCustomElement,
  onGroupCustomElements,
  onUngroupCustomElement,
  onSaveComposition,
  onInsertComposition,
  onDeleteComposition,
  onUpdateDocument,
  onUpdateSectionStyle,
  onClearSectionStyleKey,
  onResetViewportOverrides,
  onResetSectionStyle,
  onToggleHiddenOn,
  onMoveSection,
  onToggleVisibility,
  onToggleLock,
  onDuplicateSection,
  onDeleteSection,
  onOpenMediaPicker,
  onCollapse,
  embedded = false,
  isOverlayDrawer = false,
}: PropertiesInspectorProps) {
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("content");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedIndex = selectedSectionId
    ? doc.sections.findIndex((s) => s.id === selectedSectionId)
    : -1;
  const section = selectedIndex >= 0 ? doc.sections[selectedIndex] : undefined;

  if (!section) {
    return (
      <GlobalInspectorPanel
        invitationId={invitationId}
        document={doc}
        canEdit={canEdit}
        syncedLyricsEntitled={entitlements?.syncedLyrics ?? false}
        requestedTab={requestedGlobalTab}
        onUpdateDocument={onUpdateDocument}
        onOpenMediaPicker={onOpenMediaPicker}
        onCollapse={onCollapse}
        embedded={embedded}
        isOverlayDrawer={isOverlayDrawer}
      />
    );
  }

  const def = getSectionDefinition(section.type);
  const activeTemplate = resolveTemplateDesignSystem(doc);
  const capabilities = activeTemplate.capabilities;
  const isLocked = Boolean(section.locked);
  const effectiveCanEdit = canEdit && !isLocked;
  const overrideCount =
    getStyleOverrideKeys(section, "desktop").length +
    getStyleOverrideKeys(section, "tablet").length +
    getStyleOverrideKeys(section, "mobile").length;

  const updateSelectedSection = <T extends InvitationSection>(
    updater: (current: T) => T,
    coalesceKey?: string
  ) => {
    onUpdateDocument(
      (d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === section.id ? updater(s as T) : s
        ),
      }),
      coalesceKey
    );
  };

  const renderSectionContentFields = () => {
    switch (section.type) {
      case "couple":
        return (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, sectionLabel: e.target.value } }),
                    `sec:${section.id}:label`
                  )
                }
                className="input-box !text-xs"
              />
            </div>

            <div>
              <label className="eyebrow block mb-1">
                Variasi Tata Letak ({activeTemplate.displayName})
              </label>
              <select
                disabled={!effectiveCanEdit}
                value={section.props.layoutVariant ?? "side-by-side"}
                onChange={(e) =>
                  updateSelectedSection<typeof section>((s) => ({
                    ...s,
                    props: {
                      ...s.props,
                      layoutVariant: e.target.value as CoupleLayoutVariant,
                    },
                  }))
                }
                className="input-box !text-xs"
              >
                {(
                  capabilities?.coupleLayouts ?? [
                    { value: "side-by-side", label: "Berdampingan" },
                    { value: "portrait", label: "Bingkai Potret" },
                    { value: "editorial", label: "Editorial Klasik" },
                  ]
                ).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {(["bride", "groom"] as const).map((side) => {
              const person = doc.couple[side];
              const label = side === "bride" ? "Mempelai Wanita" : "Mempelai Pria";
              return (
                <div
                  key={side}
                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2.5"
                >
                  <p className="eyebrow text-[var(--accent)]">{label}</p>
                  <div>
                    <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      disabled={!effectiveCanEdit}
                      value={person.fullName}
                      onChange={(e) =>
                        onUpdateDocument(
                          (d) => ({
                            ...d,
                            couple: {
                              ...d.couple,
                              [side]: {
                                ...d.couple[side],
                                fullName: e.target.value,
                                name: e.target.value,
                              },
                            },
                          }),
                          `couple:${side}:fullName`
                        )
                      }
                      className="input-box !min-h-[34px] !py-1 !text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                        Panggilan
                      </label>
                      <input
                        type="text"
                        disabled={!effectiveCanEdit}
                        value={person.shortName}
                        onChange={(e) =>
                          onUpdateDocument(
                            (d) => ({
                              ...d,
                              couple: {
                                ...d.couple,
                                [side]: {
                                  ...d.couple[side],
                                  shortName: e.target.value,
                                  displayName: e.target.value,
                                },
                              },
                            }),
                            `couple:${side}:shortName`
                          )
                        }
                        className="input-box !min-h-[34px] !py-1 !text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                        Inisial
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        disabled={!effectiveCanEdit}
                        value={person.monogramInitial}
                        onChange={(e) =>
                          onUpdateDocument(
                            (d) => ({
                              ...d,
                              couple: {
                                ...d.couple,
                                [side]: {
                                  ...d.couple[side],
                                  monogramInitial: e.target.value.toUpperCase(),
                                },
                              },
                            }),
                            `couple:${side}:initial`
                          )
                        }
                        className="input-box !min-h-[34px] !py-1 !text-xs uppercase"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                      Keterangan Orang Tua (1 per baris)
                    </label>
                    <textarea
                      rows={2}
                      disabled={!effectiveCanEdit}
                      value={person.parents.join("\n")}
                      onChange={(e) => {
                        const lines = e.target.value.split("\n");
                        const cleaned = lines.filter((l) => l.trim().length > 0);
                        onUpdateDocument(
                          (d) => ({
                            ...d,
                            couple: {
                              ...d.couple,
                              [side]: {
                                ...d.couple[side],
                                parents:
                                  cleaned.length > 0 ? cleaned : [person.parents[0] ?? ""],
                              },
                            },
                          }),
                          `couple:${side}:parents`
                        );
                      }}
                      className="input-box !text-xs resize-none"
                    />
                  </div>
                  <div>
                    <label className="font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] block mb-1">
                      Instagram (Opsional)
                    </label>
                    <input
                      type="text"
                      disabled={!effectiveCanEdit}
                      value={person.socialLinks?.instagram ?? ""}
                      placeholder="https://instagram.com/..."
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        onUpdateDocument(
                          (d) => ({
                            ...d,
                            couple: {
                              ...d.couple,
                              [side]: {
                                ...d.couple[side],
                                socialLinks: val ? { instagram: val } : undefined,
                              },
                            },
                          }),
                          `couple:${side}:ig`
                        );
                      }}
                      className="input-box !min-h-[34px] !py-1 !text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2.5 pt-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={person.photo}
                      alt={person.displayName}
                      referrerPolicy="no-referrer"
                      className="h-12 w-10 object-cover border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
                    />
                    {effectiveCanEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMediaPicker(person.photo, (url) =>
                            onUpdateDocument((d) => ({
                              ...d,
                              couple: {
                                ...d.couple,
                                [side]: { ...d.couple[side], photo: url },
                              },
                            }))
                          )
                        }
                        className="btn-editorial-sm !text-[11px]"
                      >
                        <ImagePlus size={12} />
                        Ganti Foto
                      </button>
                    )}
                  </div>
                  <details className="border-t border-[var(--border-subtle)] pt-2">
                    <summary className="cursor-pointer font-body text-[11px] font-medium text-[var(--accent)]">
                      Crop, Rasio & Bingkai Foto
                    </summary>
                    <div className="pt-2">
                      <MediaStyleControlGroup
                        label={`Atur Foto ${side === "bride" ? "Wanita" : "Pria"}`}
                        value={person.mediaStyle}
                        canEdit={effectiveCanEdit}
                        showAspectRatio
                        onChange={(patch: Partial<MediaStyleData>) =>
                          onUpdateDocument(
                            (d) => ({
                              ...d,
                              couple: {
                                ...d.couple,
                                [side]: {
                                  ...d.couple[side],
                                  mediaStyle: {
                                    ...(d.couple[side].mediaStyle ?? {}),
                                    ...patch,
                                  },
                                },
                              },
                            }),
                            `couple:${side}:mediaStyle`
                          )
                        }
                        onReset={() =>
                          onUpdateDocument((d) => ({
                            ...d,
                            couple: {
                              ...d.couple,
                              [side]: { ...d.couple[side], mediaStyle: undefined },
                            },
                          }))
                        }
                      />
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        );

      case "quote": {
        const updateBackdropStyle = (patch: Partial<MediaStyleData>) => {
          updateSelectedSection<typeof section>(
            (s) => ({
              ...s,
              props: {
                ...s.props,
                backdropStyle: { ...(s.props.backdropStyle ?? {}), ...patch },
              },
            }),
            `sec:${section.id}:backdropStyle`
          );
        };
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Teks Kutipan / Ayat</label>
              <textarea
                rows={3}
                disabled={!effectiveCanEdit}
                value={section.props.text}
                dir={section.props.dir}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, text: e.target.value } }),
                    `sec:${section.id}:text`
                  )
                }
                className="input-box !text-xs resize-y"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Terjemahan / Makna</label>
              <textarea
                rows={3}
                disabled={!effectiveCanEdit}
                value={section.props.translation}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, translation: e.target.value } }),
                    `sec:${section.id}:translation`
                  )
                }
                className="input-box !text-xs resize-y"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Sumber / Referensi</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.reference ?? ""}
                placeholder="Mis. QS. Ar-Rum: 21"
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, reference: e.target.value } }),
                    `sec:${section.id}:ref`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="eyebrow block mb-1">Arah Teks</label>
                <select
                  disabled={!effectiveCanEdit}
                  value={section.props.dir}
                  onChange={(e) =>
                    updateSelectedSection<typeof section>((s) => ({
                      ...s,
                      props: { ...s.props, dir: e.target.value as "rtl" | "ltr" },
                    }))
                  }
                  className="input-box !text-xs"
                >
                  <option value="rtl">Kanan ke Kiri (Arab)</option>
                  <option value="ltr">Kiri ke Kanan</option>
                </select>
              </div>
              <div>
                <label className="eyebrow block mb-1">Kode Bahasa</label>
                <select
                  disabled={!effectiveCanEdit}
                  value={section.props.lang ?? "ar"}
                  onChange={(e) =>
                    updateSelectedSection<typeof section>((s) => ({
                      ...s,
                      props: { ...s.props, lang: e.target.value },
                    }))
                  }
                  className="input-box !text-xs"
                >
                  <option value="ar">ar (Arab)</option>
                  <option value="id">id (Indonesia)</option>
                  <option value="en">en (English)</option>
                </select>
              </div>
            </div>
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="eyebrow">Foto Latar Kutipan</p>
              {effectiveCanEdit && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker(section.props.backdropImage ?? "", (url) =>
                        updateSelectedSection<typeof section>((s) => ({
                          ...s,
                          props: { ...s.props, backdropImage: url },
                        }))
                      )
                    }
                    className="btn-editorial-sm flex-1 !text-[11px]"
                  >
                    <ImagePlus size={12} />
                    {section.props.backdropImage ? "Ganti Latar" : "Pilih Latar"}
                  </button>
                  {section.props.backdropImage && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedSection<typeof section>((s) => ({
                          ...s,
                          props: { ...s.props, backdropImage: undefined },
                        }))
                      }
                      className="btn-editorial-sm !text-[11px]"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              )}
              {section.props.backdropImage && (
                <MediaStyleControlGroup
                  label="Fokus & Filter Latar"
                  value={section.props.backdropStyle}
                  canEdit={effectiveCanEdit}
                  showAspectRatio={false}
                  onChange={updateBackdropStyle}
                  onReset={() =>
                    updateSelectedSection<typeof section>((s) => ({
                      ...s,
                      props: { ...s.props, backdropStyle: undefined },
                    }))
                  }
                />
              )}
            </div>
          </div>
        );
      }

      case "image_break": {
        const updateMediaStyle = (patch: Partial<MediaStyleData>) => {
          updateSelectedSection<typeof section>(
            (s) => ({
              ...s,
              props: {
                ...s.props,
                mediaStyle: { ...(s.props.mediaStyle ?? {}), ...patch },
              },
            }),
            `sec:${section.id}:mediaStyle`
          );
        };
        return (
          <div className="space-y-3">
            <div className="aspect-[16/10] w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={section.props.image}
                alt={section.props.caption}
                referrerPolicy="no-referrer"
                style={{
                  objectFit: section.props.mediaStyle?.objectFit ?? "cover",
                  objectPosition: section.props.mediaStyle?.objectPosition ?? "50% 20%",
                }}
                className="h-full w-full"
              />
            </div>
            {effectiveCanEdit && (
              <button
                type="button"
                onClick={() =>
                  onOpenMediaPicker(section.props.image, (url) =>
                    updateSelectedSection<typeof section>((s) => ({
                      ...s,
                      props: { ...s.props, image: url },
                    }))
                  )
                }
                className="btn-editorial-sm w-full"
              >
                <ImagePlus size={13} />
                Ganti Foto
              </button>
            )}
            <div>
              <label className="eyebrow block mb-1">Keterangan Foto</label>
              <textarea
                rows={2}
                disabled={!effectiveCanEdit}
                value={section.props.caption}
                placeholder="Kosongkan bila hanya ingin menampilkan foto"
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, caption: e.target.value } }),
                    `sec:${section.id}:caption`
                  )
                }
                className="input-box !text-xs resize-none"
              />
            </div>
            <MediaStyleControlGroup
              label="Crop, Rasio & Filter Foto"
              value={section.props.mediaStyle}
              canEdit={effectiveCanEdit}
              showAspectRatio
              onChange={updateMediaStyle}
              onReset={() =>
                updateSelectedSection<typeof section>((s) => ({
                  ...s,
                  props: { ...s.props, mediaStyle: undefined },
                }))
              }
            />
          </div>
        );
      }

      case "countdown":
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Pesan Saat Hari-H / Setelahnya</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.pastMessage}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, pastMessage: e.target.value } }),
                    `sec:${section.id}:past`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2">
              <p className="font-body text-[11px] text-[var(--text-secondary)]">
                Tanggal target mengikuti tanggal utama undangan:
              </p>
              <input
                type="date"
                disabled={!effectiveCanEdit}
                value={doc.wedding.date}
                onChange={(e) =>
                  onUpdateDocument((d) => ({
                    ...d,
                    wedding: { ...d.wedding, date: e.target.value },
                  }))
                }
                className="input-box !min-h-[34px] !py-1 !text-xs"
              />
            </div>
          </div>
        );

      case "events": {
        const updateItem = (idx: number, patch: Partial<EventItemData>, key?: string) => {
          updateSelectedSection<typeof section>(
            (s) => ({
              ...s,
              props: {
                ...s.props,
                items: s.props.items.map((item, i) =>
                  i === idx ? { ...item, ...patch } : item
                ),
              },
            }),
            key
          );
        };
        const addEvent = () => {
          if (section.props.items.length >= 6) return;
          const next: EventItemData = {
            id: `ev-${Date.now().toString(36)}`,
            title: "Acara Baru",
            dateISO: doc.wedding.date,
            dayName: "Minggu",
            times: [{ label: "Sesi", value: "10:00 – 12:00 WIB" }],
            venue: "Nama Tempat",
            address: "Alamat lengkap acara",
            mapsUrl: "https://maps.google.com",
            rsvpEnabled: true,
          };
          updateSelectedSection<typeof section>((s) => ({
            ...s,
            props: { ...s.props, items: [...s.props.items, next] },
          }));
        };
        const removeEvent = (idx: number) => {
          if (section.props.items.length <= 1) return;
          updateSelectedSection<typeof section>((s) => ({
            ...s,
            props: { ...s.props, items: s.props.items.filter((_, i) => i !== idx) },
          }));
        };
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, sectionLabel: e.target.value } }),
                    `sec:${section.id}:label`
                  )
                }
                className="input-box !text-xs"
              />
            </div>

            <div>
              <label className="eyebrow block mb-1">
                Variasi Tata Letak ({activeTemplate.displayName})
              </label>
              <select
                disabled={!effectiveCanEdit}
                value={section.props.layoutVariant ?? "cards"}
                onChange={(e) =>
                  updateSelectedSection<typeof section>((s) => ({
                    ...s,
                    props: {
                      ...s.props,
                      layoutVariant: e.target.value as EventsLayoutVariant,
                    },
                  }))
                }
                className="input-box !text-xs"
              >
                {(
                  capabilities?.eventsLayouts ?? [
                    { value: "cards", label: "Kartu Sejajar" },
                    { value: "timeline", label: "Alur Waktu" },
                    { value: "minimal", label: "Ringkas Bersih" },
                  ]
                ).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {section.props.items.map((item, idx) => (
              <div
                key={item.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="eyebrow text-[var(--accent)]">Acara {idx + 1}</span>
                  {effectiveCanEdit && section.props.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEvent(idx)}
                      aria-label={`Hapus acara ${idx + 1}`}
                      className="text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={item.title}
                  placeholder="Nama acara"
                  onChange={(e) =>
                    updateItem(idx, { title: e.target.value }, `ev:${item.id}:title`)
                  }
                  className="input-box !min-h-[32px] !py-1 !text-xs"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    disabled={!effectiveCanEdit}
                    value={item.dateISO}
                    onChange={(e) => updateItem(idx, { dateISO: e.target.value })}
                    className="input-box !min-h-[32px] !py-1 !text-xs"
                  />
                  <input
                    type="text"
                    disabled={!effectiveCanEdit}
                    value={item.dayName}
                    placeholder="Hari"
                    onChange={(e) =>
                      updateItem(idx, { dayName: e.target.value }, `ev:${item.id}:day`)
                    }
                    className="input-box !min-h-[32px] !py-1 !text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  {item.times.map((t, tIdx) => (
                    <div key={tIdx} className="grid grid-cols-[1fr_1fr_auto] gap-1">
                      <input
                        type="text"
                        disabled={!effectiveCanEdit}
                        value={t.label}
                        placeholder="Label"
                        onChange={(e) => {
                          const nextTimes = item.times.map((old, j) =>
                            j === tIdx ? { ...old, label: e.target.value } : old
                          );
                          updateItem(idx, { times: nextTimes }, `ev:${item.id}:tl:${tIdx}`);
                        }}
                        className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                      />
                      <input
                        type="text"
                        disabled={!effectiveCanEdit}
                        value={t.value}
                        placeholder="08:00 – 10:00"
                        onChange={(e) => {
                          const nextTimes = item.times.map((old, j) =>
                            j === tIdx ? { ...old, value: e.target.value } : old
                          );
                          updateItem(idx, { times: nextTimes }, `ev:${item.id}:tv:${tIdx}`);
                        }}
                        className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                      />
                      {effectiveCanEdit && item.times.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(idx, {
                              times: item.times.filter((_, j) => j !== tIdx),
                            })
                          }
                          className="px-1 text-[var(--text-tertiary)] hover:text-red-700"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  ))}
                  {effectiveCanEdit && item.times.length < 4 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateItem(idx, {
                          times: [...item.times, { label: "Sesi", value: "10:00 WIB" }],
                        })
                      }
                      className="font-body text-[10px] text-[var(--accent)] hover:underline"
                    >
                      + Tambah jam
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={item.venue}
                  placeholder="Nama lokasi / gedung"
                  onChange={(e) =>
                    updateItem(idx, { venue: e.target.value }, `ev:${item.id}:venue`)
                  }
                  className="input-box !min-h-[32px] !py-1 !text-xs"
                />
                <textarea
                  rows={2}
                  disabled={!effectiveCanEdit}
                  value={item.address}
                  placeholder="Alamat lengkap"
                  onChange={(e) =>
                    updateItem(idx, { address: e.target.value }, `ev:${item.id}:addr`)
                  }
                  className="input-box !text-xs resize-none"
                />
                <input
                  type="url"
                  disabled={!effectiveCanEdit}
                  value={item.mapsUrl}
                  placeholder="https://maps.google.com/..."
                  onChange={(e) =>
                    updateItem(idx, { mapsUrl: e.target.value }, `ev:${item.id}:maps`)
                  }
                  className="input-box !min-h-[32px] !py-1 !text-xs"
                />
                <label className="flex items-center gap-2 font-body text-[11px] text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    disabled={!effectiveCanEdit}
                    checked={item.rsvpEnabled}
                    onChange={(e) => updateItem(idx, { rsvpEnabled: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  Tampilkan tombol RSVP
                </label>
              </div>
            ))}

            {effectiveCanEdit && section.props.items.length < 6 && (
              <button
                type="button"
                onClick={addEvent}
                className="btn-editorial-sm w-full !text-[11px]"
              >
                <Plus size={12} />
                Tambah Acara
              </button>
            )}
          </div>
        );
      }

      case "story": {
        const updateStory = (idx: number, patch: Partial<StoryItemData>, key?: string) => {
          updateSelectedSection<typeof section>(
            (s) => ({
              ...s,
              props: {
                ...s.props,
                items: s.props.items.map((item, i) =>
                  i === idx ? { ...item, ...patch } : item
                ),
              },
            }),
            key
          );
        };
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, sectionLabel: e.target.value } }),
                    `sec:${section.id}:label`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">
                Variasi Tata Letak ({activeTemplate.displayName})
              </label>
              <select
                disabled={!effectiveCanEdit}
                value={section.props.layoutVariant ?? "timeline"}
                onChange={(e) =>
                  updateSelectedSection<typeof section>((s) => ({
                    ...s,
                    props: {
                      ...s.props,
                      layoutVariant: e.target.value as StoryLayoutVariant,
                    },
                  }))
                }
                className="input-box !text-xs"
              >
                {(
                  capabilities?.storyLayouts ?? [
                    { value: "timeline", label: "Linimasa Vertikal" },
                    { value: "stacked", label: "Kartu Bertumpuk" },
                    { value: "alternating", label: "Kanan-Kiri Bergantian" },
                  ]
                ).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Subjudul</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.subtitle ?? ""}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, subtitle: e.target.value } }),
                    `sec:${section.id}:sub`
                  )
                }
                className="input-box !text-xs"
              />
            </div>

            {section.props.items.map((item, idx) => (
              <div
                key={item.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-[var(--accent)]">Momen {idx + 1}</span>
                  {effectiveCanEdit && section.props.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedSection<typeof section>((s) => ({
                          ...s,
                          props: {
                            ...s.props,
                            items: s.props.items.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-[1fr_80px] gap-1.5">
                  <input
                    type="text"
                    disabled={!effectiveCanEdit}
                    value={item.title}
                    placeholder="Judul momen"
                    onChange={(e) =>
                      updateStory(idx, { title: e.target.value }, `st:${item.id}:t`)
                    }
                    className="input-box !min-h-[32px] !py-1 !text-xs"
                  />
                  <input
                    type="text"
                    disabled={!effectiveCanEdit}
                    value={item.date}
                    placeholder="Tahun"
                    onChange={(e) =>
                      updateStory(idx, { date: e.target.value }, `st:${item.id}:d`)
                    }
                    className="input-box !min-h-[32px] !py-1 !text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  disabled={!effectiveCanEdit}
                  value={item.description}
                  placeholder="Cerita singkat"
                  onChange={(e) =>
                    updateStory(idx, { description: e.target.value }, `st:${item.id}:desc`)
                  }
                  className="input-box !text-xs resize-none"
                />
              </div>
            ))}

            {effectiveCanEdit && section.props.items.length < 12 && (
              <button
                type="button"
                onClick={() =>
                  updateSelectedSection<typeof section>((s) => ({
                    ...s,
                    props: {
                      ...s.props,
                      items: [
                        ...s.props.items,
                        {
                          id: `story-${Date.now().toString(36)}`,
                          title: "Momen Baru",
                          date: String(new Date().getFullYear()),
                          description: "Ceritakan momen spesial Anda di sini.",
                        },
                      ],
                    },
                  }))
                }
                className="btn-editorial-sm w-full !text-[11px]"
              >
                <Plus size={12} />
                Tambah Momen
              </button>
            )}
          </div>
        );
      }

      case "gallery": {
        const updatePhoto = (idx: number, patch: Partial<GalleryItemData>, key?: string) => {
          updateSelectedSection<typeof section>(
            (s) => ({
              ...s,
              props: {
                ...s.props,
                items: s.props.items.map((item, i) =>
                  i === idx ? { ...item, ...patch } : item
                ),
              },
            }),
            key
          );
        };
        const movePhoto = (idx: number, delta: -1 | 1) => {
          const target = idx + delta;
          if (target < 0 || target >= section.props.items.length) return;
          const next = [...section.props.items];
          const [moved] = next.splice(idx, 1);
          if (!moved) return;
          next.splice(target, 0, moved);
          updateSelectedSection<typeof section>((s) => ({
            ...s,
            props: { ...s.props, items: next },
          }));
        };
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, sectionLabel: e.target.value } }),
                    `sec:${section.id}:label`
                  )
                }
                className="input-box !text-xs"
              />
            </div>

            <div>
              <label className="eyebrow block mb-1">
                Variasi Tata Letak ({activeTemplate.displayName})
              </label>
              <select
                disabled={!effectiveCanEdit}
                value={section.props.layoutVariant ?? "grid"}
                onChange={(e) =>
                  updateSelectedSection<typeof section>((s) => ({
                    ...s,
                    props: {
                      ...s.props,
                      layoutVariant: e.target.value as GalleryLayoutVariant,
                    },
                  }))
                }
                className="input-box !text-xs"
              >
                {(
                  capabilities?.galleryLayouts ?? [
                    { value: "grid", label: "Grid Rapi" },
                    { value: "masonry", label: "Mozaik Dinamis" },
                    { value: "carousel", label: "Geser Horisontal" },
                  ]
                ).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              {section.props.items.map((photo, idx) => (
                <div
                  key={String(photo.id)}
                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      disabled={!effectiveCanEdit}
                      onClick={() =>
                        onOpenMediaPicker(photo.src, (url) => updatePhoto(idx, { src: url }))
                      }
                      title="Ganti foto"
                      className="h-14 w-14 shrink-0 overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <div className="flex-1 min-w-0 space-y-1">
                      <input
                        type="text"
                        disabled={!effectiveCanEdit}
                        value={photo.alt}
                        placeholder="Keterangan foto"
                        onChange={(e) =>
                          updatePhoto(idx, { alt: e.target.value }, `gal:${photo.id}:alt`)
                        }
                        className="input-box !min-h-[28px] !py-0.5 !text-[11px]"
                      />
                      <div className="flex items-center justify-between gap-1">
                        <select
                          disabled={!effectiveCanEdit}
                          value={photo.aspect}
                          onChange={(e) =>
                            updatePhoto(idx, {
                              aspect: e.target.value as GalleryItemData["aspect"],
                            })
                          }
                          className="border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-body text-[10px]"
                        >
                          <option value="tall">Potret</option>
                          <option value="square">Persegi</option>
                          <option value="wide">Lebar</option>
                        </select>
                        {effectiveCanEdit && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => movePhoto(idx, -1)}
                              aria-label="Geser ke atas"
                              className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                            >
                              <ArrowUp size={11} />
                            </button>
                            <button
                              type="button"
                              disabled={idx === section.props.items.length - 1}
                              onClick={() => movePhoto(idx, 1)}
                              aria-label="Geser ke bawah"
                              className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                            >
                              <ArrowDown size={11} />
                            </button>
                            {section.props.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSelectedSection<typeof section>((s) => ({
                                    ...s,
                                    props: {
                                      ...s.props,
                                      items: s.props.items.filter((_, i) => i !== idx),
                                    },
                                  }))
                                }
                                aria-label="Hapus foto"
                                className="p-0.5 text-[var(--text-tertiary)] hover:text-red-700"
                              >
                                <Trash2 size={11} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <details className="border-t border-[var(--border-subtle)] pt-1.5">
                    <summary className="cursor-pointer font-body text-[10px] text-[var(--accent)]">
                      Crop, Rasio & Bingkai Foto
                    </summary>
                    <div className="pt-2">
                      <MediaStyleControlGroup
                        label={`Atur Foto #${idx + 1}`}
                        value={photo.mediaStyle}
                        canEdit={effectiveCanEdit}
                        showAspectRatio
                        onChange={(patch: Partial<MediaStyleData>) =>
                          updatePhoto(
                            idx,
                            { mediaStyle: { ...(photo.mediaStyle ?? {}), ...patch } },
                            `gal:${photo.id}:mediaStyle`
                          )
                        }
                        onReset={() => updatePhoto(idx, { mediaStyle: undefined })}
                      />
                    </div>
                  </details>
                </div>
              ))}
            </div>

            {effectiveCanEdit && section.props.items.length < 24 && (
              <button
                type="button"
                onClick={() =>
                  onOpenMediaPicker("", (url) =>
                    updateSelectedSection<typeof section>((s) => ({
                      ...s,
                      props: {
                        ...s.props,
                        items: [
                          ...s.props.items,
                          {
                            id: `g-${Date.now().toString(36)}`,
                            src: url,
                            alt: doc.couple.displayPair,
                            aspect: "square",
                          },
                        ],
                      },
                    }))
                  )
                }
                className="btn-editorial-sm w-full !text-[11px]"
              >
                <Plus size={12} />
                Tambah Foto Galeri
              </button>
            )}
          </div>
        );
      }

      case "rsvp":
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, sectionLabel: e.target.value } }),
                    `sec:${section.id}:label`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Judul Acara Utama</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.mainEventTitle}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, mainEventTitle: e.target.value } }),
                    `sec:${section.id}:mainTitle`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="eyebrow block mb-1">Hari Acara</label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={section.props.mainEventDayName}
                  onChange={(e) =>
                    updateSelectedSection<typeof section>(
                      (s) => ({
                        ...s,
                        props: { ...s.props, mainEventDayName: e.target.value },
                      }),
                      `sec:${section.id}:dayName`
                    )
                  }
                  className="input-box !text-xs"
                />
              </div>
              <div>
                <label className="eyebrow block mb-1">No. WhatsApp</label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={section.props.waNumber ?? ""}
                  placeholder="62812..."
                  onChange={(e) =>
                    updateSelectedSection<typeof section>(
                      (s) => ({
                        ...s,
                        props: {
                          ...s.props,
                          waNumber: e.target.value.trim() || undefined,
                        },
                      }),
                      `sec:${section.id}:wa`
                    )
                  }
                  className="input-box !text-xs"
                />
              </div>
            </div>
            <div>
              <label className="eyebrow block mb-1">Catatan Batas Konfirmasi</label>
              <textarea
                rows={2}
                disabled={!effectiveCanEdit}
                value={section.props.deadlineNote}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, deadlineNote: e.target.value } }),
                    `sec:${section.id}:note`
                  )
                }
                className="input-box !text-xs resize-none"
              />
            </div>
          </div>
        );

      case "wishes":
        return (
          <div>
            <label className="eyebrow block mb-1">Label Bagian</label>
            <input
              type="text"
              disabled={!effectiveCanEdit}
              value={section.props.sectionLabel}
              onChange={(e) =>
                updateSelectedSection<typeof section>(
                  (s) => ({ ...s, props: { ...s.props, sectionLabel: e.target.value } }),
                  `sec:${section.id}:label`
                )
              }
              className="input-box !text-xs"
            />
          </div>
        );

      case "catch_the_love":
        return (
          <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow text-[var(--accent)]">Mini Game Catch the Love</span>
              <span className="font-body text-[10px] font-medium uppercase tracking-[0.12em] text-amber-800">
                Premium
              </span>
            </div>

            {!(entitlements?.miniGame ?? false) && (
              <div className="border border-amber-300 bg-amber-50 p-2.5 space-y-1.5">
                <div className="flex items-start gap-2">
                  <Sparkles size={13} className="text-amber-700 mt-0.5 shrink-0" />
                  <p className="font-body text-[11px] text-amber-950 leading-relaxed">
                    <strong>Pratinjau Bebas, Terbit dengan Premium.</strong> Anda dapat menguji mini
                    game di editor & pratinjau. Untuk menampilkan dan menyimpan skor tamu saat
                    undangan diterbitkan, diperlukan paket Premium.
                  </p>
                </div>
                <Link
                  href="/dashboard/billing"
                  className="inline-flex items-center gap-1 pl-5 font-body text-[11px] font-medium text-amber-950 underline underline-offset-4"
                >
                  Lihat Paket Premium
                  <ExternalLink size={11} />
                </Link>
              </div>
            )}

            <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
              Mini game interaktif <strong>Catch the Love</strong> berjalan otomatis untuk tamu
              undangan. Gunakan tab <strong>Gaya</strong> di atas untuk menyesuaikan latar, warna,
              huruf, dan jarak bagian ini.
            </p>
            <label className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 cursor-pointer">
              <div>
                <span className="block font-body text-xs text-[var(--text-primary)]">
                  Tampilkan di undangan
                </span>
                <span className="block font-body text-[10px] text-[var(--text-tertiary)]">
                  Menonaktifkan tidak menghapus pengaturan tampilan bagian ini.
                </span>
              </div>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={section.visible}
                onChange={() => onToggleVisibility(section.id)}
                className="h-4 w-4 accent-[var(--accent)] shrink-0"
              />
            </label>
          </div>
        );

      case "digital_gift": {
        const updateMethod = (idx: number, patch: Partial<GiftMethodData>, key?: string) => {
          updateSelectedSection<typeof section>(
            (s) => ({
              ...s,
              props: {
                ...s.props,
                methods: s.props.methods.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
              },
            }),
            key
          );
        };
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, sectionLabel: e.target.value } }),
                    `sec:${section.id}:label`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Catatan Pembuka</label>
              <textarea
                rows={2}
                disabled={!effectiveCanEdit}
                value={section.props.note}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, note: e.target.value } }),
                    `sec:${section.id}:note`
                  )
                }
                className="input-box !text-xs resize-none"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Subjudul Setelah Dibuka</label>
              <textarea
                rows={2}
                disabled={!effectiveCanEdit}
                value={section.props.revealedSubtitle}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({
                      ...s,
                      props: { ...s.props, revealedSubtitle: e.target.value },
                    }),
                    `sec:${section.id}:revealed`
                  )
                }
                className="input-box !text-xs resize-none"
              />
            </div>

            {section.props.methods.map((method, idx) => (
              <div
                key={method.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-[var(--accent)]">Rekening {idx + 1}</span>
                  {effectiveCanEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedSection<typeof section>((s) => ({
                          ...s,
                          props: {
                            ...s.props,
                            methods: s.props.methods.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    disabled={!effectiveCanEdit}
                    value={method.owner}
                    onChange={(e) =>
                      updateMethod(idx, { owner: e.target.value as "bride" | "groom" })
                    }
                    className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                  >
                    <option value="bride">Wanita</option>
                    <option value="groom">Pria</option>
                  </select>
                  <select
                    disabled={!effectiveCanEdit}
                    value={method.type}
                    onChange={(e) =>
                      updateMethod(idx, { type: e.target.value as "bank" | "ewallet" })
                    }
                    className="input-box !min-h-[30px] !py-0.5 !text-[11px]"
                  >
                    <option value="bank">Bank</option>
                    <option value="ewallet">E-Wallet</option>
                  </select>
                </div>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={method.label}
                  placeholder="BCA / Mandiri / GoPay"
                  onChange={(e) =>
                    updateMethod(idx, { label: e.target.value }, `gift:${method.id}:lbl`)
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-xs"
                />
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={method.accountNumber}
                  placeholder="Nomor rekening"
                  onChange={(e) =>
                    updateMethod(idx, { accountNumber: e.target.value }, `gift:${method.id}:num`)
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-xs font-mono"
                />
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={method.accountHolder}
                  placeholder="Atas nama"
                  onChange={(e) =>
                    updateMethod(idx, { accountHolder: e.target.value }, `gift:${method.id}:holder`)
                  }
                  className="input-box !min-h-[30px] !py-0.5 !text-xs"
                />
              </div>
            ))}

            {effectiveCanEdit && section.props.methods.length < 16 && (
              <button
                type="button"
                onClick={() =>
                  updateSelectedSection<typeof section>((s) => ({
                    ...s,
                    props: {
                      ...s.props,
                      methods: [
                        ...s.props.methods,
                        {
                          id: `gift-${Date.now().toString(36)}`,
                          owner: "bride",
                          type: "bank",
                          label: "BCA",
                          accountNumber: "0000000000",
                          accountHolder: doc.couple.bride.fullName,
                        },
                      ],
                    },
                  }))
                }
                className="btn-editorial-sm w-full !text-[11px]"
              >
                <Plus size={12} />
                Tambah Rekening / E-Wallet
              </button>
            )}
          </div>
        );
      }

      case "closing":
        return (
          <div className="space-y-3">
            <div>
              <label className="eyebrow block mb-1">Eyebrow</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.eyebrow}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, eyebrow: e.target.value } }),
                    `sec:${section.id}:eyebrow`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Pesan Penutup</label>
              <textarea
                rows={3}
                disabled={!effectiveCanEdit}
                value={section.props.message}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, message: e.target.value } }),
                    `sec:${section.id}:msg`
                  )
                }
                className="input-box !text-xs resize-y"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Tanda Tangan Pasangan</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.signatureHeading}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, signatureHeading: e.target.value } }),
                    `sec:${section.id}:sig`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Catatan Keluarga</label>
              <input
                type="text"
                disabled={!effectiveCanEdit}
                value={section.props.familyNote}
                onChange={(e) =>
                  updateSelectedSection<typeof section>(
                    (s) => ({ ...s, props: { ...s.props, familyNote: e.target.value } }),
                    `sec:${section.id}:fam`
                  )
                }
                className="input-box !text-xs"
              />
            </div>
          </div>
        );

      case "custom":
        return (
          <CustomSectionInspector
            section={section}
            selectedElementId={selectedElementId}
            selectedElementIds={selectedElementIds}
            savedCompositions={doc.savedCompositions ?? []}
            canEdit={effectiveCanEdit}
            onUpdateSection={(updater, coalesceKey) =>
              updateSelectedSection(updater, coalesceKey)
            }
            onSelectElement={(elementId) => onSelectElement?.(section.id, elementId)}
            onAddElement={(kind, parentGroupId) =>
              onAddCustomElement?.(section.id, kind, parentGroupId)
            }
            onUpdateElement={(elementId, updater, coalesceKey) =>
              onUpdateDocument(
                (prev) => updateCustomElement(prev, section.id, elementId, updater),
                coalesceKey
              )
            }
            onMoveElement={(elementId, delta) =>
              onMoveCustomElement?.(section.id, elementId, delta)
            }
            onDuplicateElement={(elementId) =>
              onDuplicateCustomElement?.(section.id, elementId)
            }
            onDeleteElement={(elementId) =>
              onDeleteCustomElement?.(section.id, elementId)
            }
            onGroupSelected={(elementIds) =>
              onGroupCustomElements?.(section.id, elementIds)
            }
            onUngroupElement={(groupId) =>
              onUngroupCustomElement?.(section.id, groupId)
            }
            onSaveComposition={(name) =>
              onSaveComposition ? onSaveComposition(section.id, name) : false
            }
            onInsertComposition={(compositionId) =>
              onInsertComposition?.(compositionId)
            }
            onDeleteComposition={(compositionId) =>
              onDeleteComposition?.(compositionId)
            }
            onOpenMediaPicker={onOpenMediaPicker}
          />
        );
    }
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
            {def.label}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {canEdit && (
            <button
              type="button"
              onClick={() => onToggleLock(section.id)}
              title={isLocked ? "Buka kunci bagian" : "Kunci bagian agar aman"}
              className={`min-h-[34px] inline-flex items-center gap-1 border px-2 py-1 font-body text-[11px] transition-colors ${
                isLocked
                  ? "border-amber-400 bg-amber-50 text-amber-800"
                  : "border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isLocked ? <Lock size={11} /> : <Unlock size={11} />}
              <span className={isOverlayDrawer ? "hidden sm:inline" : ""}>
                {isLocked ? "Terkunci" : "Kunci"}
              </span>
            </button>
          )}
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
                className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
              >
                <PanelRightClose size={14} />
              </button>
            ))}
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Pengaturan bagian"
        className="shrink-0 grid grid-cols-3 border-b border-[var(--border-subtle)]"
      >
        {(
          [
            ["content", "Isi", FileText],
            ["style", "Gaya", Palette],
            ["options", "Opsi", Settings2],
          ] as const
        ).map(([key, label, Icon], idx) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={inspectorTab === key}
            onClick={() => setInspectorTab(key)}
            className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2 font-body text-xs transition-colors ${
              idx > 0 ? "border-l border-[var(--border-subtle)]" : ""
            } ${
              inspectorTab === key
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-primary)]"
            }`}
          >
            <Icon size={13} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div
        onFocusCapture={scrollFocusedInputIntoView}
        className="p-3.5 pb-24 md:pb-6 space-y-4 overflow-y-auto overscroll-contain flex-1 min-h-0"
      >
        {isLocked && canEdit && (
          <div className="border border-amber-300 bg-amber-50 px-3 py-2 font-body text-[11px] text-amber-900 flex items-center justify-between gap-2">
            <span>Bagian ini sedang dikunci.</span>
            <button
              type="button"
              onClick={() => onToggleLock(section.id)}
              className="underline font-medium shrink-0"
            >
              Buka
            </button>
          </div>
        )}

        {inspectorTab === "content" && (
          <>
            <p className="font-body text-[11px] text-[var(--text-tertiary)] leading-relaxed">
              {def.description}
            </p>
            {renderSectionContentFields()}
          </>
        )}

        {inspectorTab === "style" && (
          <SectionStyleTabPanel
            section={section}
            viewport={viewport}
            canEdit={effectiveCanEdit}
            isFirst={selectedIndex === 0}
            isLast={selectedIndex === doc.sections.length - 1}
            onChangeViewport={onChangeViewport}
            onUpdateStyle={(patch, coalesceKey) =>
              onUpdateSectionStyle(section.id, patch, viewport, coalesceKey)
            }
            onClearStyleKey={(key) => onClearSectionStyleKey(section.id, key, viewport)}
            onResetViewportOverrides={(vp) => onResetViewportOverrides(section.id, vp)}
            onToggleHiddenOn={(vp, hidden) => onToggleHiddenOn(section.id, vp, hidden)}
            onMoveSection={(delta) => onMoveSection(section.id, delta)}
            onToggleVisibility={() => onToggleVisibility(section.id)}
            onDuplicateSection={() => onDuplicateSection(section.id)}
            onOpenMediaPicker={onOpenMediaPicker}
          />
        )}

        {inspectorTab === "options" && (
          <div className="space-y-4">
            <p className="font-body text-[11px] text-[var(--text-tertiary)] leading-relaxed">
              Kelola keamanan bagian, gandakan untuk membuat versi serupa, atau kembalikan tampilan
              ke desain awal tanpa menghapus isi.
            </p>
            <dl className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-xs font-body">
              <div className="flex justify-between px-3 py-2.5 gap-2">
                <dt className="text-[var(--text-tertiary)]">Jenis Bagian</dt>
                <dd className="text-[var(--text-primary)] font-medium">{def.label}</dd>
              </div>
              <div className="flex justify-between px-3 py-2.5 gap-2">
                <dt className="text-[var(--text-tertiary)]">Urutan</dt>
                <dd className="text-[var(--text-primary)] tabular-nums">
                  {selectedIndex + 1} dari {doc.sections.length}
                </dd>
              </div>
              <div className="flex justify-between px-3 py-2.5 gap-2">
                <dt className="text-[var(--text-tertiary)]">Penyesuaian Gaya</dt>
                <dd className="text-[var(--text-primary)] tabular-nums">
                  {overrideCount > 0 ? `${overrideCount} penyesuaian` : "Sesuai desain awal"}
                </dd>
              </div>
            </dl>

            {canEdit && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => onToggleLock(section.id)}
                  className="btn-editorial-sm w-full min-h-[42px]"
                >
                  {isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                  {isLocked ? "Buka Kunci Bagian" : "Kunci Bagian"}
                </button>

                <button
                  type="button"
                  disabled={isLocked || overrideCount === 0}
                  onClick={() => onResetSectionStyle(section.id)}
                  className="btn-editorial-sm w-full min-h-[42px]"
                >
                  <RotateCcw size={13} />
                  Kembalikan ke Desain Awal
                </button>

                <button
                  type="button"
                  onClick={() => onDuplicateSection(section.id)}
                  className="btn-editorial-sm w-full min-h-[42px]"
                >
                  <Copy size={13} />
                  Gandakan Bagian
                </button>

                {doc.sections.length > 1 &&
                  (confirmDeleteId === section.id ? (
                    <div className="border border-red-300 bg-red-50 p-3 space-y-2.5">
                      <p className="font-body text-xs text-red-900">
                        Hapus bagian <strong>{def.label}</strong> dari undangan?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSection(section.id);
                            setConfirmDeleteId(null);
                          }}
                          className="flex-1 min-h-[40px] bg-red-700 text-white py-1.5 font-body text-xs font-medium"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="flex-1 min-h-[40px] border border-[var(--border)] bg-white py-1.5 font-body text-xs"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => setConfirmDeleteId(section.id)}
                      className="btn-editorial-danger w-full min-h-[42px]"
                    >
                      <Trash2 size={13} />
                      Hapus Bagian Ini
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
