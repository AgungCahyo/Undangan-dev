"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, ImagePlus, Trash2 } from "lucide-react";
import { themeNames, type ThemeName } from "@/src/data/theme";
import { getSectionDefinition } from "@/src/modules/invitations/registry";
import type {
  InvitationDocumentV1,
  InvitationSection,
} from "@/src/modules/invitations/schema";

interface PropertiesInspectorProps {
  document: InvitationDocumentV1;
  selectedSectionId: string | null;
  canEdit: boolean;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onMoveSection: (sectionId: string, delta: -1 | 1) => void;
  onToggleVisibility: (sectionId: string) => void;
  onDuplicateSection: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

export function PropertiesInspector({
  document: doc,
  selectedSectionId,
  canEdit,
  onUpdateDocument,
  onMoveSection,
  onToggleVisibility,
  onDuplicateSection,
  onDeleteSection,
  onOpenMediaPicker,
}: PropertiesInspectorProps) {
  const [inspectorTab, setInspectorTab] = useState<
    "content" | "appearance" | "layout" | "advanced"
  >("content");

  const section = selectedSectionId
    ? doc.sections.find((s) => s.id === selectedSectionId) ?? null
    : null;

  const updateSection = <T extends InvitationSection>(
    targetId: string,
    mapper: (curr: T) => T,
    coalesceKey?: string
  ) => {
    onUpdateDocument(
      (prev) => ({
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === targetId ? mapper(s as T) : s
        ),
      }),
      coalesceKey
    );
  };

  if (!section) {
    return (
      <aside className="flex flex-col h-full border border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
          <span className="eyebrow text-[var(--accent)]">Properti Global & Sampul</span>
        </div>

        <div className="p-4 space-y-5 overflow-y-auto flex-1">
          <div>
            <label className="eyebrow block mb-1">Judul Undangan</label>
            <input
              type="text"
              disabled={!canEdit}
              value={doc.meta.title}
              onChange={(e) =>
                onUpdateDocument(
                  (d) => ({ ...d, meta: { ...d.meta, title: e.target.value } }),
                  "meta.title"
                )
              }
              className="input-editorial"
            />
          </div>

          <div>
            <label className="eyebrow block mb-1">Tema Warna</label>
            <select
              disabled={!canEdit}
              value={doc.theme.name}
              onChange={(e) =>
                onUpdateDocument(
                  (d) => ({
                    ...d,
                    theme: { ...d.theme, name: e.target.value as ThemeName },
                  }),
                  "theme.name"
                )
              }
              className="input-editorial capitalize"
            >
              {themeNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eyebrow block mb-1">Nama Pasangan</label>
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
                    "couple.displayPair"
                  )
                }
                className="input-editorial"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Teks Tanggal</label>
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
                    "wedding.displayDate"
                  )
                }
                className="input-editorial"
              />
            </div>
          </div>

          <div>
            <label className="eyebrow block mb-1">Label Sampul</label>
            <input
              type="text"
              disabled={!canEdit}
              value={doc.cover.label}
              onChange={(e) =>
                onUpdateDocument(
                  (d) => ({ ...d, cover: { ...d.cover, label: e.target.value } }),
                  "cover.label"
                )
              }
              className="input-editorial"
            />
          </div>

          <div>
            <label className="eyebrow block mb-1">Teks Pembuka Segel</label>
            <input
              type="text"
              disabled={!canEdit}
              value={doc.cover.openHint}
              onChange={(e) =>
                onUpdateDocument(
                  (d) => ({ ...d, cover: { ...d.cover, openHint: e.target.value } }),
                  "cover.openHint"
                )
              }
              className="input-editorial"
            />
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4 flex items-center gap-3">
            <div className="w-12 h-16 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] overflow-hidden shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={doc.cover.image}
                alt="Sampul"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="eyebrow">Foto Sampul</p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenMediaPicker(doc.cover.image, (url) =>
                      onUpdateDocument((d) => ({
                        ...d,
                        cover: { ...d.cover, image: url },
                      }))
                    )
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[var(--border)] px-3 py-1.5 font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                >
                  <ImagePlus size={12} />
                  Ganti Sampul
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const def = getSectionDefinition(section.type);
  const index = doc.sections.findIndex((s) => s.id === section.id);

  return (
    <aside className="flex flex-col h-full border border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow text-[var(--accent)] truncate">{def.label}</span>
          <span className="font-body text-[11px] tabular-nums text-[var(--text-tertiary)]">
            #{index + 1} / {doc.sections.length}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Kategori properti bagian"
          className="grid grid-cols-4 border border-[var(--border)] bg-[var(--bg-primary)]"
        >
          {(
            [
              ["content", "Konten"],
              ["appearance", "Tampilan"],
              ["layout", "Tata Letak"],
              ["advanced", "Lanjutan"],
            ] as const
          ).map(([key, label], idx) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={inspectorTab === key}
              onClick={() => setInspectorTab(key)}
              className={`py-1.5 px-1 text-[11px] font-body font-medium truncate transition-colors ${
                idx > 0 ? "border-l border-[var(--border)]" : ""
              } ${
                inspectorTab === key
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4 overflow-y-auto flex-1">
        <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
          {def.description}
        </p>

        {inspectorTab === "appearance" && (
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
            <div>
              <label className="eyebrow block mb-1.5">Tema Warna Global</label>
              <select
                disabled={!canEdit}
                value={doc.theme.name}
                onChange={(e) =>
                  onUpdateDocument(
                    (d) => ({
                      ...d,
                      theme: { ...d.theme, name: e.target.value as ThemeName },
                    }),
                    "theme.name"
                  )
                }
                className="input-box capitalize"
              >
                {themeNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 font-body text-[11px] text-[var(--text-tertiary)]">
                Tema warna diterapkan konsisten ke seluruh bagian undangan.
              </p>
            </div>
            <div className="border-t border-[var(--border-subtle)] pt-4 flex items-center gap-3">
              <div className="w-12 h-16 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={doc.cover.image}
                  alt="Sampul undangan"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="eyebrow">Foto Sampul</p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker(doc.cover.image, (url) =>
                        onUpdateDocument((d) => ({
                          ...d,
                          cover: { ...d.cover, image: url },
                        }))
                      )
                    }
                    className="btn-editorial-sm"
                  >
                    <ImagePlus size={12} aria-hidden="true" />
                    Ganti Sampul
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {inspectorTab === "layout" && (
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
            <div className="space-y-2">
              <p className="eyebrow">Urutan Bagian</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canEdit || index <= 0}
                  onClick={() => onMoveSection(section.id, -1)}
                  className="btn-editorial-sm justify-center"
                >
                  <ArrowUp size={13} aria-hidden="true" />
                  Naikkan
                </button>
                <button
                  type="button"
                  disabled={!canEdit || index >= doc.sections.length - 1}
                  onClick={() => onMoveSection(section.id, 1)}
                  className="btn-editorial-sm justify-center"
                >
                  <ArrowDown size={13} aria-hidden="true" />
                  Turunkan
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
              <p className="eyebrow">Visibilitas & Duplikasi</p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onToggleVisibility(section.id)}
                  className="btn-editorial-sm justify-start"
                >
                  {section.visible ? (
                    <Eye size={13} aria-hidden="true" />
                  ) : (
                    <EyeOff size={13} aria-hidden="true" />
                  )}
                  {section.visible ? "Sedang Tampil — Klik untuk Sembunyikan" : "Tersembunyi — Klik untuk Tampilkan"}
                </button>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onDuplicateSection(section.id)}
                  className="btn-editorial-sm justify-start"
                >
                  <Copy size={13} aria-hidden="true" />
                  Duplikasi Bagian Ini
                </button>
              </div>
            </div>
          </div>
        )}

        {inspectorTab === "advanced" && (
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
            <dl className="space-y-2 font-body text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-tertiary)]">Tipe Bagian</dt>
                <dd className="font-mono text-[var(--text-primary)]">{section.type}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-tertiary)]">ID Bagian</dt>
                <dd className="font-mono text-[var(--text-primary)] truncate max-w-[160px]">{section.id}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-tertiary)]">Posisi</dt>
                <dd className="tabular-nums text-[var(--text-primary)]">#{index + 1} dari {doc.sections.length}</dd>
              </div>
            </dl>

            {canEdit && doc.sections.length > 1 && (
              <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
                <p className="eyebrow text-[var(--status-error)]">Tindakan Destruktif</p>
                <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
                  Menghapus bagian ini dapat dibatalkan menggunakan tombol Urungkan selama sesi editor aktif.
                </p>
                <button
                  type="button"
                  onClick={() => onDeleteSection(section.id)}
                  className="btn-editorial-danger w-full"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Hapus Bagian Ini
                </button>
              </div>
            )}
          </div>
        )}

        {inspectorTab === "content" && section.type === "couple" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Judul Bagian</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, sectionLabel: e.target.value },
                    }),
                    `${section.id}.label`
                  )
                }
                className="input-editorial"
              />
            </div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Nama lengkap & foto mempelai dapat disunting lewat tab Mempelai atau di pengaturan global.
            </p>
          </div>
        )}

        {inspectorTab === "content" && section.type === "quote" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Arah Teks</label>
              <select
                disabled={!canEdit}
                value={section.props.dir}
                onChange={(e) =>
                  updateSection<typeof section>(section.id, (curr) => ({
                    ...curr,
                    props: { ...curr.props, dir: e.target.value as "rtl" | "ltr" },
                  }))
                }
                className="input-editorial"
              >
                <option value="rtl">Kanan ke Kiri (Arab / RTL)</option>
                <option value="ltr">Kiri ke Kanan (Latin / LTR)</option>
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Teks Kutipan</label>
              <textarea
                rows={3}
                disabled={!canEdit}
                value={section.props.text}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, text: e.target.value },
                    }),
                    `${section.id}.text`
                  )
                }
                className="input-editorial resize-none"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Terjemahan / Makna</label>
              <textarea
                rows={3}
                disabled={!canEdit}
                value={section.props.translation}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, translation: e.target.value },
                    }),
                    `${section.id}.translation`
                  )
                }
                className="input-editorial resize-none"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Sumber / Referensi</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.reference ?? ""}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, reference: e.target.value || undefined },
                    }),
                    `${section.id}.ref`
                  )
                }
                className="input-editorial"
              />
            </div>
            {canEdit && (
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                <p className="eyebrow">Latar Belakang Foto</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker(
                        section.props.backdropImage || "/images/gallery-2.jpg",
                        (url) =>
                          updateSection<typeof section>(section.id, (curr) => ({
                            ...curr,
                            props: { ...curr.props, backdropImage: url },
                          }))
                      )
                    }
                    className="inline-flex items-center gap-1.5 border border-[var(--border)] px-3 py-1.5 font-body text-xs text-[var(--text-primary)]"
                  >
                    <ImagePlus size={12} />
                    Pilih Latar
                  </button>
                  {section.props.backdropImage && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSection<typeof section>(section.id, (curr) => ({
                          ...curr,
                          props: { ...curr.props, backdropImage: undefined },
                        }))
                      }
                      className="font-body text-xs text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      Hapus Latar
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {inspectorTab === "content" && section.type === "countdown" && (
          <div>
            <label className="eyebrow block mb-1">Pesan Saat Hari H Tiba</label>
            <input
              type="text"
              disabled={!canEdit}
              value={section.props.pastMessage}
              onChange={(e) =>
                updateSection<typeof section>(
                  section.id,
                  (curr) => ({
                    ...curr,
                    props: { ...curr.props, pastMessage: e.target.value },
                  }),
                  `${section.id}.pastMessage`
                )
              }
              className="input-editorial"
            />
          </div>
        )}

        {inspectorTab === "content" && section.type === "image_break" && (
          <div className="space-y-4">
            <div className="aspect-[4/3] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={section.props.image}
                alt={section.props.caption || "Jeda foto"}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() =>
                  onOpenMediaPicker(section.props.image, (url) =>
                    updateSection<typeof section>(section.id, (curr) => ({
                      ...curr,
                      props: { ...curr.props, image: url },
                    }))
                  )
                }
                className="btn-editorial inline-flex items-center gap-1.5 !w-auto !py-1.5 !px-3"
              >
                <ImagePlus size={12} />
                Ganti Foto Jeda
              </button>
            )}
            <div>
              <label className="eyebrow block mb-1">Keterangan / Caption</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.caption}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, caption: e.target.value },
                    }),
                    `${section.id}.caption`
                  )
                }
                className="input-editorial"
              />
            </div>
          </div>
        )}

        {inspectorTab === "content" && section.type === "events" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Label Bagian Acara</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, sectionLabel: e.target.value },
                    }),
                    `${section.id}.label`
                  )
                }
                className="input-editorial"
              />
            </div>
            {section.props.items.map((ev, idx) => (
              <div
                key={ev.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2.5"
              >
                <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                  {ev.title}
                </p>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={ev.title}
                  onChange={(e) =>
                    updateSection<typeof section>(
                      section.id,
                      (curr) => ({
                        ...curr,
                        props: {
                          ...curr.props,
                          items: curr.props.items.map((it, i) =>
                            i === idx ? { ...it, title: e.target.value } : it
                          ),
                        },
                      }),
                      `${section.id}.ev.${idx}.title`
                    )
                  }
                  placeholder="Nama acara"
                  className="input-editorial text-xs"
                />
                <input
                  type="text"
                  disabled={!canEdit}
                  value={ev.venue}
                  onChange={(e) =>
                    updateSection<typeof section>(
                      section.id,
                      (curr) => ({
                        ...curr,
                        props: {
                          ...curr.props,
                          items: curr.props.items.map((it, i) =>
                            i === idx ? { ...it, venue: e.target.value } : it
                          ),
                        },
                      }),
                      `${section.id}.ev.${idx}.venue`
                    )
                  }
                  placeholder="Nama tempat"
                  className="input-editorial text-xs"
                />
              </div>
            ))}
          </div>
        )}

        {inspectorTab === "content" && section.type === "story" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, sectionLabel: e.target.value },
                    }),
                    `${section.id}.label`
                  )
                }
                className="input-editorial"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Subjudul</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.subtitle ?? ""}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, subtitle: e.target.value || undefined },
                    }),
                    `${section.id}.subtitle`
                  )
                }
                className="input-editorial"
              />
            </div>
          </div>
        )}

        {inspectorTab === "content" && section.type === "gallery" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Label Galeri</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, sectionLabel: e.target.value },
                    }),
                    `${section.id}.label`
                  )
                }
                className="input-editorial"
              />
            </div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Memuat {section.props.items.length} foto. Kelola seluruh daftar foto di tab &ldquo;Acara &amp; Konten&rdquo;.
            </p>
          </div>
        )}

        {inspectorTab === "content" && section.type === "rsvp" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Label RSVP</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, sectionLabel: e.target.value },
                    }),
                    `${section.id}.label`
                  )
                }
                className="input-editorial"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Catatan Batas Konfirmasi</label>
              <textarea
                rows={2}
                disabled={!canEdit}
                value={section.props.deadlineNote}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, deadlineNote: e.target.value },
                    }),
                    `${section.id}.deadline`
                  )
                }
                className="input-editorial resize-none"
              />
            </div>
          </div>
        )}

        {inspectorTab === "content" && section.type === "wishes" && (
          <div>
            <label className="eyebrow block mb-1">Label Ucapan</label>
            <input
              type="text"
              disabled={!canEdit}
              value={section.props.sectionLabel}
              onChange={(e) =>
                updateSection<typeof section>(
                  section.id,
                  (curr) => ({
                    ...curr,
                    props: { ...curr.props, sectionLabel: e.target.value },
                  }),
                  `${section.id}.label`
                )
              }
              className="input-editorial"
            />
          </div>
        )}

        {inspectorTab === "content" && section.type === "digital_gift" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Label Bagian</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.sectionLabel}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, sectionLabel: e.target.value },
                    }),
                    `${section.id}.label`
                  )
                }
                className="input-editorial"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Pesan Pengantar</label>
              <textarea
                rows={3}
                disabled={!canEdit}
                value={section.props.note}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, note: e.target.value },
                    }),
                    `${section.id}.note`
                  )
                }
                className="input-editorial resize-none"
              />
            </div>
          </div>
        )}

        {inspectorTab === "content" && section.type === "closing" && (
          <div className="space-y-4">
            <div>
              <label className="eyebrow block mb-1">Eyebrow Penutup</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.eyebrow}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, eyebrow: e.target.value },
                    }),
                    `${section.id}.eyebrow`
                  )
                }
                className="input-editorial"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Pesan Penutup</label>
              <textarea
                rows={3}
                disabled={!canEdit}
                value={section.props.message}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, message: e.target.value },
                    }),
                    `${section.id}.message`
                  )
                }
                className="input-editorial resize-none"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Tanda Tangan</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.signatureHeading}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, signatureHeading: e.target.value },
                    }),
                    `${section.id}.sig`
                  )
                }
                className="input-editorial"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Catatan Keluarga</label>
              <input
                type="text"
                disabled={!canEdit}
                value={section.props.familyNote}
                onChange={(e) =>
                  updateSection<typeof section>(
                    section.id,
                    (curr) => ({
                      ...curr,
                      props: { ...curr.props, familyNote: e.target.value },
                    }),
                    `${section.id}.family`
                  )
                }
                className="input-editorial"
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
