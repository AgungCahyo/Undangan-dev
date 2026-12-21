"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Crop,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  CoupleLayoutVariant,
  EventItemData,
  EventsLayoutVariant,
  GalleryItemData,
  GalleryLayoutVariant,
  GiftMethodData,
  InvitationDocumentV1,
  InvitationSectionType,
  StoryItemData,
  StoryLayoutVariant,
} from "@/src/modules/invitations/schema";
import { createDefaultSection } from "@/src/modules/editor/document-ops";
import { resolveTemplateDesignSystem } from "@/src/templates/registry";
import { MusicStudioPanel } from "@/src/components/dashboard/editor/MusicStudioPanel";
import type { PhotoEditorTarget } from "./PhotoEditorModal";
import {
  formatIndonesianDayName,
  formatIndonesianDisplayDate,
  getPhotoAdjustmentSummary,
  initialFromName,
  isFormSectionComplete,
  type FormSectionKey,
} from "./builder-helpers";

interface BuilderStepFormsProps {
  invitationId: string;
  doc: InvitationDocumentV1;
  canEdit: boolean;
  syncedLyricsEntitled: boolean;
  openSection: FormSectionKey;
  onToggleSection: (key: FormSectionKey) => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenPhotoEditor: (target: PhotoEditorTarget) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

const SECTION_META: ReadonlyArray<{
  key: FormSectionKey;
  order: string;
  title: string;
  subtitle: string;
}> = [
  {
    key: "couple",
    order: "1",
    title: "Informasi Mempelai",
    subtitle: "Nama pasangan, panggilan & tanggal pernikahan",
  },
  {
    key: "parents",
    order: "2",
    title: "Orang Tua",
    subtitle: "Nama ayah & ibu kedua mempelai",
  },
  {
    key: "events",
    order: "3",
    title: "Informasi Acara",
    subtitle: "Akad, resepsi, waktu & lokasi Google Maps",
  },
  {
    key: "couple_photos",
    order: "4",
    title: "Foto Pasangan",
    subtitle: "Foto sampul & potret kedua mempelai",
  },
  {
    key: "gallery",
    order: "5",
    title: "Galeri Foto",
    subtitle: "Tambah, urutkan & sesuaikan foto kenangan",
  },
  {
    key: "story",
    order: "6",
    title: "Cerita Cinta",
    subtitle: "Momen penting perjalanan hubungan Anda",
  },
  {
    key: "music",
    order: "7",
    title: "Musik Latar",
    subtitle: "Pilih lagu kurasi atau unggah audio pribadi",
  },
  {
    key: "gift",
    order: "8",
    title: "Hadiah Digital",
    subtitle: "Nomor rekening bank atau e-wallet",
  },
  {
    key: "rsvp",
    order: "9",
    title: "RSVP dan Ucapan",
    subtitle: "Konfirmasi kehadiran & pesan doa tamu",
  },
  {
    key: "closing",
    order: "10",
    title: "Penutup",
    subtitle: "Kutipan pembuka, pesan penutup & fitur tambahan",
  },
];

function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5">
      <label
        htmlFor={htmlFor}
        className="block font-body text-xs font-semibold text-[var(--text-primary)]"
      >
        {children}
      </label>
      {hint && (
        <p className="font-body text-[11px] text-[var(--text-tertiary)] mt-0.5 leading-snug">
          {hint}
        </p>
      )}
    </div>
  );
}

function LayoutVariantPicker<T extends string>({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | undefined;
  disabled?: boolean;
  onChange: (next: T) => void;
}) {
  if (options.length <= 1) return null;
  const activeVal = value ?? options[0]?.value;
  return (
    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
      <p className="font-body text-xs font-semibold text-[var(--text-primary)]">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = activeVal === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={`min-h-[40px] px-3.5 py-2 border font-body text-xs transition-colors ${
                active
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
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

function SectionEnableToggle({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-3 cursor-pointer min-h-[48px]">
      <div className="min-w-0">
        <span className="block font-body text-xs font-semibold text-[var(--text-primary)]">
          {label}
        </span>
        {description && (
          <span className="block font-body text-[11px] text-[var(--text-tertiary)] mt-0.5 leading-snug">
            {description}
          </span>
        )}
      </div>
      <input
        type="checkbox"
        disabled={disabled}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[var(--accent)] shrink-0"
      />
    </label>
  );
}

export function BuilderStepForms({
  invitationId,
  doc,
  canEdit,
  syncedLyricsEntitled,
  openSection,
  onToggleSection,
  onUpdateDocument,
  onOpenPhotoEditor,
  onOpenMediaPicker,
}: BuilderStepFormsProps) {
  const activeTemplate = resolveTemplateDesignSystem(doc);
  const coupleSection = doc.sections.find((s) => s.type === "couple");
  const quoteSection = doc.sections.find((s) => s.type === "quote");
  const eventsSection = doc.sections.find((s) => s.type === "events");
  const countdownSection = doc.sections.find((s) => s.type === "countdown");
  const gallerySection = doc.sections.find((s) => s.type === "gallery");
  const storySection = doc.sections.find((s) => s.type === "story");
  const giftSection = doc.sections.find((s) => s.type === "digital_gift");
  const rsvpSection = doc.sections.find((s) => s.type === "rsvp");
  const wishesSection = doc.sections.find((s) => s.type === "wishes");
  const closingSection = doc.sections.find((s) => s.type === "closing");

  const ensureSectionVisible = (type: InvitationSectionType) => {
    onUpdateDocument((d) => {
      const existing = d.sections.find((s) => s.type === type);
      if (existing) {
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === existing.id ? { ...s, visible: true } : s
          ),
        };
      }
      const created = createDefaultSection(type, d);
      const closingIdx = d.sections.findIndex((s) => s.type === "closing");
      const nextSections = [...d.sections];
      if (closingIdx >= 0) {
        nextSections.splice(closingIdx, 0, created);
      } else {
        nextSections.push(created);
      }
      return { ...d, sections: nextSections };
    });
  };

  const toggleSectionVisibilityById = (id: string, visible: boolean) => {
    onUpdateDocument((d) => ({
      ...d,
      sections: d.sections.map((s) => (s.id === id ? { ...s, visible } : s)),
    }));
  };

  const updateEventsItems = (nextItems: EventItemData[], coalesceKey?: string) => {
    if (!eventsSection) return;
    onUpdateDocument(
      (d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === eventsSection.id && s.type === "events"
            ? { ...s, props: { ...s.props, items: nextItems } }
            : s
        ),
      }),
      coalesceKey
    );
  };

  const updateGalleryItems = (nextItems: GalleryItemData[]) => {
    if (!gallerySection) return;
    onUpdateDocument((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === gallerySection.id && s.type === "gallery"
          ? { ...s, props: { ...s.props, items: nextItems } }
          : s
      ),
    }));
  };

  const updateStoryItems = (nextItems: StoryItemData[], coalesceKey?: string) => {
    if (!storySection) return;
    onUpdateDocument(
      (d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === storySection.id && s.type === "story"
            ? { ...s, props: { ...s.props, items: nextItems } }
            : s
        ),
      }),
      coalesceKey
    );
  };

  const updateGiftMethods = (nextMethods: GiftMethodData[], coalesceKey?: string) => {
    if (!giftSection) return;
    onUpdateDocument(
      (d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === giftSection.id && s.type === "digital_gift"
            ? { ...s, props: { ...s.props, methods: nextMethods } }
            : s
        ),
      }),
      coalesceKey
    );
  };

  const completedCount = SECTION_META.filter((m) => isFormSectionComplete(doc, m.key)).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <div>
          <h2 className="font-display text-2xl text-[var(--text-primary)]">
            Lengkapi Data Undangan
          </h2>
          <p className="font-body text-xs text-[var(--text-secondary)] mt-0.5">
            Ketuk tiap bagian untuk mengisi. Perubahan langsung terlihat di pratinjau.
          </p>
        </div>
        <span className="font-body text-xs text-[var(--text-secondary)] tabular-nums">
          {completedCount} dari {SECTION_META.length} bagian siap
        </span>
      </div>

      <div className="space-y-2.5">
        {SECTION_META.map((meta) => {
          const isOpen = openSection === meta.key;
          const isDone = isFormSectionComplete(doc, meta.key);

          return (
            <section
              key={meta.key}
              id={`builder-section-${meta.key}`}
              data-testid={`builder-section-${meta.key}`}
              className={`border transition-colors bg-[var(--bg-elevated)] ${
                isOpen ? "border-[var(--text-primary)]" : "border-[var(--border)]"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onToggleSection(meta.key)}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-primary)]/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-7 w-7 shrink-0 inline-flex items-center justify-center border font-body text-xs tabular-nums ${
                      isDone
                        ? "border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {isDone ? <Check size={13} aria-hidden="true" /> : meta.order}
                  </span>
                  <div className="min-w-0">
                    <p className="font-body text-sm font-semibold text-[var(--text-primary)] truncate">
                      {meta.title}
                    </p>
                    <p className="font-body text-[11px] text-[var(--text-tertiary)] truncate">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-[var(--text-primary)]" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-[var(--border-subtle)] px-4 py-5 space-y-5 bg-[var(--bg-elevated)]">
                  {/* 1. INFORMASI MEMPELAI */}
                  {meta.key === "couple" && (
                    <div className="space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <FieldLabel
                            htmlFor="b-title"
                            hint="Muncul di judul tab browser dan tautan WhatsApp"
                          >
                            Judul Undangan
                          </FieldLabel>
                          <input
                            id="b-title"
                            type="text"
                            disabled={!canEdit}
                            value={doc.meta.title}
                            placeholder="Mis. Rina & Bagas Wedding"
                            onChange={(e) =>
                              onUpdateDocument(
                                (d) => ({ ...d, meta: { ...d.meta, title: e.target.value } }),
                                "builder:meta:title"
                              )
                            }
                            className="input-box !min-h-[44px]"
                          />
                        </div>
                        <div>
                          <FieldLabel
                            htmlFor="b-display-pair"
                            hint="Tampil besar di sampul depan undangan"
                          >
                            Nama Pasangan di Sampul
                          </FieldLabel>
                          <input
                            id="b-display-pair"
                            type="text"
                            disabled={!canEdit}
                            value={doc.couple.displayPair}
                            placeholder="Mis. Rina & Bagas"
                            onChange={(e) =>
                              onUpdateDocument(
                                (d) => ({
                                  ...d,
                                  couple: { ...d.couple, displayPair: e.target.value },
                                }),
                                "builder:couple:pair"
                              )
                            }
                            className="input-box !min-h-[44px]"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <FieldLabel htmlFor="b-wedding-date">
                            Tanggal Utama Pernikahan
                          </FieldLabel>
                          <input
                            id="b-wedding-date"
                            type="date"
                            disabled={!canEdit}
                            value={doc.wedding.date}
                            onChange={(e) => {
                              const nextDate = e.target.value;
                              const nextDisplay = formatIndonesianDisplayDate(nextDate);
                              onUpdateDocument((d) => ({
                                ...d,
                                wedding: {
                                  ...d.wedding,
                                  date: nextDate,
                                  displayDate: nextDisplay || d.wedding.displayDate,
                                },
                              }));
                            }}
                            className="input-box !min-h-[44px]"
                          />
                        </div>
                        <div>
                          <FieldLabel
                            htmlFor="b-display-date"
                            hint="Otomatis terisi, boleh diubah sesuai selera"
                          >
                            Teks Tanggal yang Ditampilkan
                          </FieldLabel>
                          <input
                            id="b-display-date"
                            type="text"
                            disabled={!canEdit}
                            value={doc.wedding.displayDate}
                            placeholder="Mis. 20 Juni 2027"
                            onChange={(e) =>
                              onUpdateDocument(
                                (d) => ({
                                  ...d,
                                  wedding: { ...d.wedding, displayDate: e.target.value },
                                }),
                                "builder:wedding:displayDate"
                              )
                            }
                            className="input-box !min-h-[44px]"
                          />
                        </div>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2 border-t border-[var(--border-subtle)] pt-4">
                        {(["bride", "groom"] as const).map((side) => {
                          const person = doc.couple[side];
                          const heading = side === "bride" ? "Mempelai Wanita" : "Mempelai Pria";
                          const placeholderFull =
                            side === "bride" ? "Mis. Rina Wulandari, S.Ds." : "Mis. Bagas Pratama, S.T.";
                          const placeholderShort = side === "bride" ? "Rina" : "Bagas";

                          return (
                            <div key={side} className="space-y-3.5">
                              <p className="font-body text-xs font-semibold text-[var(--accent)]">
                                {heading}
                              </p>
                              <div>
                                <FieldLabel htmlFor={`b-${side}-fullname`}>
                                  Nama Lengkap
                                </FieldLabel>
                                <input
                                  id={`b-${side}-fullname`}
                                  type="text"
                                  disabled={!canEdit}
                                  value={person.fullName}
                                  placeholder={placeholderFull}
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
                                      `builder:${side}:fullName`
                                    )
                                  }
                                  className="input-box !min-h-[44px]"
                                />
                              </div>
                              <div className="grid grid-cols-[1fr_76px] gap-2.5">
                                <div>
                                  <FieldLabel htmlFor={`b-${side}-short`}>
                                    Nama Panggilan
                                  </FieldLabel>
                                  <input
                                    id={`b-${side}-short`}
                                    type="text"
                                    disabled={!canEdit}
                                    value={person.shortName}
                                    placeholder={placeholderShort}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      onUpdateDocument(
                                        (d) => ({
                                          ...d,
                                          couple: {
                                            ...d.couple,
                                            [side]: {
                                              ...d.couple[side],
                                              shortName: val,
                                              displayName: val,
                                              monogramInitial: initialFromName(
                                                val,
                                                d.couple[side].monogramInitial
                                              ),
                                            },
                                          },
                                        }),
                                        `builder:${side}:short`
                                      );
                                    }}
                                    className="input-box !min-h-[44px]"
                                  />
                                </div>
                                <div>
                                  <FieldLabel htmlFor={`b-${side}-init`}>Inisial</FieldLabel>
                                  <input
                                    id={`b-${side}-init`}
                                    type="text"
                                    maxLength={2}
                                    disabled={!canEdit}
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
                                        `builder:${side}:init`
                                      )
                                    }
                                    className="input-box !min-h-[44px] text-center uppercase"
                                  />
                                </div>
                              </div>
                              <div>
                                <FieldLabel
                                  htmlFor={`b-${side}-ig`}
                                  hint="Opsional, contoh: https://instagram.com/namaakun"
                                >
                                  Tautan Instagram
                                </FieldLabel>
                                <input
                                  id={`b-${side}-ig`}
                                  type="url"
                                  disabled={!canEdit}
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
                                            socialLinks: val
                                              ? { instagram: val }
                                              : undefined,
                                          },
                                        },
                                      }),
                                      `builder:${side}:ig`
                                    );
                                  }}
                                  className="input-box !min-h-[44px]"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {coupleSection && coupleSection.type === "couple" && (
                        <LayoutVariantPicker<CoupleLayoutVariant>
                          label="Variasi Susunan Mempelai"
                          options={activeTemplate.capabilities?.coupleLayouts ?? []}
                          value={coupleSection.props.layoutVariant}
                          disabled={!canEdit}
                          onChange={(next) =>
                            onUpdateDocument((d) => ({
                              ...d,
                              sections: d.sections.map((s) =>
                                s.id === coupleSection.id && s.type === "couple"
                                  ? { ...s, props: { ...s.props, layoutVariant: next } }
                                  : s
                              ),
                            }))
                          }
                        />
                      )}
                    </div>
                  )}

                  {/* 2. ORANG TUA */}
                  {meta.key === "parents" && (
                    <div className="grid gap-6 sm:grid-cols-2">
                      {(["bride", "groom"] as const).map((side) => {
                        const person = doc.couple[side];
                        const heading =
                          side === "bride"
                            ? `Orang Tua ${doc.couple.bride.shortName || "Mempelai Wanita"}`
                            : `Orang Tua ${doc.couple.groom.shortName || "Mempelai Pria"}`;
                        const defaultLabel =
                          side === "bride" ? "Putri dari" : "Putra dari";

                        return (
                          <div key={side} className="space-y-3.5">
                            <p className="font-body text-xs font-semibold text-[var(--accent)]">
                              {heading}
                            </p>
                            <div>
                              <FieldLabel
                                htmlFor={`b-${side}-parent-label`}
                                hint="Contoh: Putri pertama dari / Putra bungsu dari"
                              >
                                Keterangan Anak
                              </FieldLabel>
                              <input
                                id={`b-${side}-parent-label`}
                                type="text"
                                disabled={!canEdit}
                                value={person.parentLabel}
                                placeholder={defaultLabel}
                                onChange={(e) =>
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      couple: {
                                        ...d.couple,
                                        [side]: {
                                          ...d.couple[side],
                                          parentLabel: e.target.value,
                                        },
                                      },
                                    }),
                                    `builder:${side}:parentLabel`
                                  )
                                }
                                className="input-box !min-h-[44px]"
                              />
                            </div>
                            <div>
                              <FieldLabel
                                htmlFor={`b-${side}-father`}
                                hint="Contoh: Bp. Budi Santoso"
                              >
                                Nama Ayah
                              </FieldLabel>
                              <input
                                id={`b-${side}-father`}
                                type="text"
                                disabled={!canEdit}
                                value={person.parents[0] ?? ""}
                                placeholder="Bp. ..."
                                onChange={(e) => {
                                  const father = e.target.value;
                                  const mother = person.parents[1] ?? "";
                                  const rest = person.parents.slice(2);
                                  const nextParents = [father, mother, ...rest].filter(
                                    (line, idx) => idx === 0 || line.length > 0
                                  );
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      couple: {
                                        ...d.couple,
                                        [side]: {
                                          ...d.couple[side],
                                          parents: nextParents.length > 0 ? nextParents : [" "],
                                        },
                                      },
                                    }),
                                    `builder:${side}:father`
                                  );
                                }}
                                className="input-box !min-h-[44px]"
                              />
                            </div>
                            <div>
                              <FieldLabel
                                htmlFor={`b-${side}-mother`}
                                hint="Contoh: Ibu Siti Aminah"
                              >
                                Nama Ibu
                              </FieldLabel>
                              <input
                                id={`b-${side}-mother`}
                                type="text"
                                disabled={!canEdit}
                                value={person.parents[1] ?? ""}
                                placeholder="Ibu ..."
                                onChange={(e) => {
                                  const father = person.parents[0] || "Bp.";
                                  const mother = e.target.value;
                                  const rest = person.parents.slice(2);
                                  const nextParents = mother
                                    ? [father, mother, ...rest]
                                    : [father, ...rest];
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      couple: {
                                        ...d.couple,
                                        [side]: {
                                          ...d.couple[side],
                                          parents: nextParents,
                                        },
                                      },
                                    }),
                                    `builder:${side}:mother`
                                  );
                                }}
                                className="input-box !min-h-[44px]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* 3. INFORMASI ACARA */}
                  {meta.key === "events" && (
                    <div className="space-y-4">
                      {!eventsSection ? (
                        <div className="border border-dashed border-[var(--border)] p-5 text-center space-y-3">
                          <p className="font-body text-xs text-[var(--text-secondary)]">
                            Bagian jadwal acara belum ditambahkan pada undangan ini.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => ensureSectionVisible("events")}
                              className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px]"
                            >
                              Aktifkan Jadwal Acara
                            </button>
                          )}
                        </div>
                      ) : (
                        eventsSection.type === "events" && (
                          <>
                            <SectionEnableToggle
                              label="Tampilkan jadwal acara di undangan"
                              checked={eventsSection.visible}
                              disabled={!canEdit}
                              onChange={(v) =>
                                toggleSectionVisibilityById(eventsSection.id, v)
                              }
                            />

                            <div className="space-y-4">
                              {eventsSection.props.items.map((item, idx) => (
                                <div
                                  key={item.id}
                                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 space-y-3.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="font-display text-lg text-[var(--text-primary)]">
                                      Acara {idx + 1}
                                      {item.title ? ` · ${item.title}` : ""}
                                    </p>
                                    {canEdit && eventsSection.props.items.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateEventsItems(
                                            eventsSection.props.items.filter(
                                              (_, i) => i !== idx
                                            )
                                          )
                                        }
                                        className="min-h-[36px] px-2 inline-flex items-center gap-1 font-body text-xs text-[var(--text-tertiary)] hover:text-red-700"
                                      >
                                        <Trash2 size={13} />
                                        Hapus
                                      </button>
                                    )}
                                  </div>

                                  <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div>
                                      <FieldLabel>Nama Acara</FieldLabel>
                                      <input
                                        type="text"
                                        disabled={!canEdit}
                                        value={item.title}
                                        placeholder="Mis. Akad Nikah / Resepsi"
                                        onChange={(e) =>
                                          updateEventsItems(
                                            eventsSection.props.items.map((ev, i) =>
                                              i === idx
                                                ? { ...ev, title: e.target.value }
                                                : ev
                                            ),
                                            `builder:ev:${item.id}:title`
                                          )
                                        }
                                        className="input-box !min-h-[44px]"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel>Tanggal Acara</FieldLabel>
                                      <input
                                        type="date"
                                        disabled={!canEdit}
                                        value={item.dateISO}
                                        onChange={(e) => {
                                          const nextDate = e.target.value;
                                          const autoDay =
                                            formatIndonesianDayName(nextDate) || item.dayName;
                                          updateEventsItems(
                                            eventsSection.props.items.map((ev, i) =>
                                              i === idx
                                                ? {
                                                    ...ev,
                                                    dateISO: nextDate,
                                                    dayName: autoDay,
                                                  }
                                                : ev
                                            )
                                          );
                                        }}
                                        className="input-box !min-h-[44px]"
                                      />
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <FieldLabel>Waktu Pelaksanaan</FieldLabel>
                                      {canEdit && item.times.length < 4 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateEventsItems(
                                              eventsSection.props.items.map((ev, i) =>
                                                i === idx
                                                  ? {
                                                      ...ev,
                                                      times: [
                                                        ...ev.times,
                                                        {
                                                          label: "Sesi",
                                                          value: "11:00 – 14:00 WIB",
                                                        },
                                                      ],
                                                    }
                                                  : ev
                                              )
                                            )
                                          }
                                          className="font-body text-xs text-[var(--accent)] hover:underline min-h-[32px]"
                                        >
                                          + Tambah sesi jam
                                        </button>
                                      )}
                                    </div>
                                    {item.times.map((t, tIdx) => (
                                      <div
                                        key={`${item.id}-t-${tIdx}`}
                                        className="grid grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)_auto] gap-2 items-center"
                                      >
                                        <input
                                          type="text"
                                          disabled={!canEdit}
                                          value={t.label}
                                          placeholder="Akad"
                                          onChange={(e) =>
                                            updateEventsItems(
                                              eventsSection.props.items.map((ev, i) =>
                                                i === idx
                                                  ? {
                                                      ...ev,
                                                      times: ev.times.map((slot, si) =>
                                                        si === tIdx
                                                          ? { ...slot, label: e.target.value }
                                                          : slot
                                                      ),
                                                    }
                                                  : ev
                                              ),
                                              `builder:ev:${item.id}:tl:${tIdx}`
                                            )
                                          }
                                          className="input-box !min-h-[42px] !text-xs"
                                        />
                                        <input
                                          type="text"
                                          disabled={!canEdit}
                                          value={t.value}
                                          placeholder="08:00 – 10:00 WIB"
                                          onChange={(e) =>
                                            updateEventsItems(
                                              eventsSection.props.items.map((ev, i) =>
                                                i === idx
                                                  ? {
                                                      ...ev,
                                                      times: ev.times.map((slot, si) =>
                                                        si === tIdx
                                                          ? { ...slot, value: e.target.value }
                                                          : slot
                                                      ),
                                                    }
                                                  : ev
                                              ),
                                              `builder:ev:${item.id}:tv:${tIdx}`
                                            )
                                          }
                                          className="input-box !min-h-[42px] !text-xs"
                                        />
                                        {canEdit && item.times.length > 1 && (
                                          <button
                                            type="button"
                                            aria-label="Hapus sesi waktu"
                                            onClick={() =>
                                              updateEventsItems(
                                                eventsSection.props.items.map((ev, i) =>
                                                  i === idx
                                                    ? {
                                                        ...ev,
                                                        times: ev.times.filter(
                                                          (_, si) => si !== tIdx
                                                        ),
                                                      }
                                                    : ev
                                                )
                                              )
                                            }
                                            className="min-h-[42px] min-w-[36px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-red-700"
                                          >
                                            <Trash2 size={14} />
                                          </button>
                                        )}
                                      </div>
                                    ))}
                                  </div>

                                  <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div>
                                      <FieldLabel>Nama Tempat / Gedung</FieldLabel>
                                      <input
                                        type="text"
                                        disabled={!canEdit}
                                        value={item.venue}
                                        placeholder="Mis. Pendopo Taman Sari"
                                        onChange={(e) =>
                                          updateEventsItems(
                                            eventsSection.props.items.map((ev, i) =>
                                              i === idx
                                                ? { ...ev, venue: e.target.value }
                                                : ev
                                            ),
                                            `builder:ev:${item.id}:venue`
                                          )
                                        }
                                        className="input-box !min-h-[44px]"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel>Tautan Google Maps</FieldLabel>
                                      <input
                                        type="url"
                                        disabled={!canEdit}
                                        value={item.mapsUrl}
                                        placeholder="https://maps.google.com/..."
                                        onChange={(e) =>
                                          updateEventsItems(
                                            eventsSection.props.items.map((ev, i) =>
                                              i === idx
                                                ? { ...ev, mapsUrl: e.target.value }
                                                : ev
                                            ),
                                            `builder:ev:${item.id}:maps`
                                          )
                                        }
                                        className="input-box !min-h-[44px]"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <FieldLabel>Alamat Lengkap</FieldLabel>
                                    <textarea
                                      rows={2}
                                      disabled={!canEdit}
                                      value={item.address}
                                      placeholder="Jl. Merdeka No. 10, Bandung"
                                      onChange={(e) =>
                                        updateEventsItems(
                                          eventsSection.props.items.map((ev, i) =>
                                            i === idx
                                              ? { ...ev, address: e.target.value }
                                              : ev
                                          ),
                                          `builder:ev:${item.id}:addr`
                                        )
                                      }
                                      className="input-box resize-none"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>

                            {canEdit && eventsSection.props.items.length < 6 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEventsItems([
                                    ...eventsSection.props.items,
                                    {
                                      id: `ev-${Date.now()}`,
                                      title: "Resepsi",
                                      dateISO: doc.wedding.date,
                                      dayName:
                                        formatIndonesianDayName(doc.wedding.date) || "Minggu",
                                      times: [{ label: "Sesi", value: "11:00 – 14:00 WIB" }],
                                      venue: "",
                                      address: "",
                                      mapsUrl: "https://maps.google.com",
                                      rsvpEnabled: true,
                                    },
                                  ])
                                }
                                className="min-h-[44px] w-full sm:w-auto px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                              >
                                <Plus size={14} />
                                Tambah Acara Lain
                              </button>
                            )}

                            <LayoutVariantPicker<EventsLayoutVariant>
                              label="Gaya Tampilan Acara"
                              options={activeTemplate.capabilities?.eventsLayouts ?? []}
                              value={eventsSection.props.layoutVariant}
                              disabled={!canEdit}
                              onChange={(next) =>
                                onUpdateDocument((d) => ({
                                  ...d,
                                  sections: d.sections.map((s) =>
                                    s.id === eventsSection.id && s.type === "events"
                                      ? { ...s, props: { ...s.props, layoutVariant: next } }
                                      : s
                                  ),
                                }))
                              }
                            />
                          </>
                        )
                      )}
                    </div>
                  )}

                  {/* 4. FOTO PASANGAN */}
                  {meta.key === "couple_photos" && (
                    <div className="space-y-4">
                      <p className="font-body text-xs text-[var(--text-secondary)]">
                        Pilih foto terbaik Anda. Klik &ldquo;Sesuaikan&rdquo; untuk memotong,
                        memperbesar, memutar, atau menggeser fokus wajah.
                      </p>
                      <div className="grid gap-3.5 sm:grid-cols-3">
                        {/* Cover Photo */}
                        <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2.5">
                          <div className="aspect-[4/5] w-full overflow-hidden bg-[var(--muted)]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={doc.cover.image}
                              alt="Foto sampul undangan"
                              referrerPolicy="no-referrer"
                              style={{
                                objectFit: "cover",
                                objectPosition: doc.cover.mediaStyle?.objectPosition ?? "50% 50%",
                                transform: `scale(${doc.cover.mediaStyle?.scale ?? 1})${doc.cover.mediaStyle?.rotate ? ` rotate(${doc.cover.mediaStyle.rotate}deg)` : ""}`,
                              }}
                              className="h-full w-full"
                            />
                          </div>
                          <div>
                            <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                              Foto Sampul
                            </p>
                            <p className="font-body text-[11px] text-[var(--text-tertiary)] truncate">
                              {getPhotoAdjustmentSummary(doc.cover.mediaStyle)}
                            </p>
                          </div>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenPhotoEditor({
                                  id: "cover",
                                  label: "Foto Sampul Pembuka",
                                  url: doc.cover.image,
                                  mediaStyle: doc.cover.mediaStyle,
                                  recommendedAspect: "4/5",
                                  onSave: (nextUrl, nextStyle) =>
                                    onUpdateDocument((d) => ({
                                      ...d,
                                      cover: {
                                        ...d.cover,
                                        image: nextUrl,
                                        mediaStyle: nextStyle,
                                      },
                                    })),
                                })
                              }
                              className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                            >
                              <Crop size={13} />
                              Sesuaikan
                            </button>
                          )}
                        </div>

                        {/* Bride & Groom Portraits */}
                        {(["bride", "groom"] as const).map((side) => {
                          const person = doc.couple[side];
                          const label =
                            side === "bride" ? "Mempelai Wanita" : "Mempelai Pria";
                          return (
                            <div
                              key={side}
                              className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 space-y-2.5"
                            >
                              <div className="aspect-[4/5] w-full overflow-hidden bg-[var(--muted)]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={person.photo}
                                  alt={label}
                                  referrerPolicy="no-referrer"
                                  style={{
                                    objectFit: "cover",
                                    objectPosition: person.mediaStyle?.objectPosition ?? "50% 25%",
                                    transform: `scale(${person.mediaStyle?.scale ?? 1})${person.mediaStyle?.rotate ? ` rotate(${person.mediaStyle.rotate}deg)` : ""}`,
                                  }}
                                  className="h-full w-full"
                                />
                              </div>
                              <div>
                                <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                                  {label}
                                </p>
                                <p className="font-body text-[11px] text-[var(--text-tertiary)] truncate">
                                  {getPhotoAdjustmentSummary(person.mediaStyle)}
                                </p>
                              </div>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPhotoEditor({
                                      id: side,
                                      label: `Foto ${label}`,
                                      url: person.photo,
                                      mediaStyle: person.mediaStyle,
                                      recommendedAspect: "4/5",
                                      onSave: (nextUrl, nextStyle) =>
                                        onUpdateDocument((d) => ({
                                          ...d,
                                          couple: {
                                            ...d.couple,
                                            [side]: {
                                              ...d.couple[side],
                                              photo: nextUrl,
                                              mediaStyle: nextStyle,
                                            },
                                          },
                                        })),
                                    })
                                  }
                                  className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                                >
                                  <Crop size={13} />
                                  Sesuaikan
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 5. GALERI FOTO */}
                  {meta.key === "gallery" && (
                    <div className="space-y-4">
                      {!gallerySection ? (
                        <div className="border border-dashed border-[var(--border)] p-5 text-center space-y-3">
                          <p className="font-body text-xs text-[var(--text-secondary)]">
                            Bagian galeri foto belum aktif di template ini.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => ensureSectionVisible("gallery")}
                              className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px]"
                            >
                              Aktifkan Galeri Foto
                            </button>
                          )}
                        </div>
                      ) : (
                        gallerySection.type === "gallery" && (
                          <>
                            <SectionEnableToggle
                              label="Tampilkan galeri foto di undangan"
                              checked={gallerySection.visible}
                              disabled={!canEdit}
                              onChange={(v) =>
                                toggleSectionVisibilityById(gallerySection.id, v)
                              }
                            />

                            <div className="grid gap-3 sm:grid-cols-2">
                              {gallerySection.props.items.map((item, idx) => (
                                <div
                                  key={String(item.id)}
                                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 flex gap-3 items-start"
                                >
                                  <div className="w-20 h-20 shrink-0 overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)]">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={item.src}
                                      alt={item.alt}
                                      referrerPolicy="no-referrer"
                                      style={{
                                        objectFit: "cover",
                                        objectPosition:
                                          item.mediaStyle?.objectPosition ?? "50% 50%",
                                        transform: `scale(${item.mediaStyle?.scale ?? 1})${item.mediaStyle?.rotate ? ` rotate(${item.mediaStyle.rotate}deg)` : ""}`,
                                      }}
                                      className="h-full w-full"
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0 space-y-2">
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-body text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                                        Foto #{idx + 1}
                                      </span>
                                      {canEdit && (
                                        <div className="inline-flex items-center gap-0.5">
                                          <button
                                            type="button"
                                            disabled={idx === 0}
                                            aria-label="Geser foto ke atas"
                                            onClick={() => {
                                              const next = [...gallerySection.props.items];
                                              [next[idx - 1], next[idx]] = [
                                                next[idx]!,
                                                next[idx - 1]!,
                                              ];
                                              updateGalleryItems(next);
                                            }}
                                            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                                          >
                                            <ArrowUp size={13} />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={
                                              idx === gallerySection.props.items.length - 1
                                            }
                                            aria-label="Geser foto ke bawah"
                                            onClick={() => {
                                              const next = [...gallerySection.props.items];
                                              [next[idx + 1], next[idx]] = [
                                                next[idx]!,
                                                next[idx + 1]!,
                                              ];
                                              updateGalleryItems(next);
                                            }}
                                            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                                          >
                                            <ArrowDown size={13} />
                                          </button>
                                          {gallerySection.props.items.length > 1 && (
                                            <button
                                              type="button"
                                              aria-label="Hapus foto galeri"
                                              onClick={() =>
                                                updateGalleryItems(
                                                  gallerySection.props.items.filter(
                                                    (_, i) => i !== idx
                                                  )
                                                )
                                              }
                                              className="p-1 text-[var(--text-tertiary)] hover:text-red-700"
                                            >
                                              <Trash2 size={13} />
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                    <input
                                      type="text"
                                      disabled={!canEdit}
                                      value={item.alt}
                                      placeholder="Keterangan singkat"
                                      onChange={(e) =>
                                        updateGalleryItems(
                                          gallerySection.props.items.map((g, i) =>
                                            i === idx ? { ...g, alt: e.target.value } : g
                                          )
                                        )
                                      }
                                      className="input-box !min-h-[36px] !py-1 !text-xs"
                                    />
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onOpenPhotoEditor({
                                            id: `gallery-${item.id}`,
                                            label: `Foto Galeri #${idx + 1}`,
                                            url: item.src,
                                            mediaStyle: item.mediaStyle,
                                            recommendedAspect:
                                              item.aspect === "tall"
                                                ? "4/5"
                                                : item.aspect === "wide"
                                                  ? "16/10"
                                                  : "1/1",
                                            onSave: (nextUrl, nextStyle) =>
                                              updateGalleryItems(
                                                gallerySection.props.items.map((g, i) =>
                                                  i === idx
                                                    ? {
                                                        ...g,
                                                        src: nextUrl,
                                                        mediaStyle: nextStyle,
                                                      }
                                                    : g
                                                )
                                              ),
                                          })
                                        }
                                        className="min-h-[36px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                                      >
                                        <Crop size={12} />
                                        Sesuaikan / Ganti
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {canEdit && gallerySection.props.items.length < 24 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenMediaPicker("", (selectedUrl) => {
                                    updateGalleryItems([
                                      ...gallerySection.props.items,
                                      {
                                        id: `gal-${Date.now()}`,
                                        src: selectedUrl,
                                        alt: doc.couple.displayPair,
                                        aspect: "square",
                                      },
                                    ]);
                                  })
                                }
                                className="min-h-[44px] w-full sm:w-auto px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                              >
                                <ImagePlus size={14} />
                                Tambah Foto ke Galeri
                              </button>
                            )}

                            <LayoutVariantPicker<GalleryLayoutVariant>
                              label="Susunan Galeri"
                              options={activeTemplate.capabilities?.galleryLayouts ?? []}
                              value={gallerySection.props.layoutVariant}
                              disabled={!canEdit}
                              onChange={(next) =>
                                onUpdateDocument((d) => ({
                                  ...d,
                                  sections: d.sections.map((s) =>
                                    s.id === gallerySection.id && s.type === "gallery"
                                      ? { ...s, props: { ...s.props, layoutVariant: next } }
                                      : s
                                  ),
                                }))
                              }
                            />
                          </>
                        )
                      )}
                    </div>
                  )}

                  {/* 6. CERITA CINTA */}
                  {meta.key === "story" && (
                    <div className="space-y-4">
                      {!storySection ? (
                        <div className="border border-dashed border-[var(--border)] p-5 text-center space-y-3">
                          <p className="font-body text-xs text-[var(--text-secondary)]">
                            Tambahkan cerita perjalanan cinta Anda untuk membuatnya lebih personal.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => ensureSectionVisible("story")}
                              className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px]"
                            >
                              Aktifkan Cerita Cinta
                            </button>
                          )}
                        </div>
                      ) : (
                        storySection.type === "story" && (
                          <>
                            <SectionEnableToggle
                              label="Tampilkan bagian cerita cinta"
                              checked={storySection.visible}
                              disabled={!canEdit}
                              onChange={(v) =>
                                toggleSectionVisibilityById(storySection.id, v)
                              }
                            />

                            <div className="space-y-3.5">
                              {storySection.props.items.map((item, idx) => (
                                <div
                                  key={item.id}
                                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 space-y-3"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-body text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                                      Momen #{idx + 1}
                                    </span>
                                    {canEdit && storySection.props.items.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateStoryItems(
                                            storySection.props.items.filter(
                                              (_, i) => i !== idx
                                            )
                                          )
                                        }
                                        className="inline-flex items-center gap-1 font-body text-xs text-[var(--text-tertiary)] hover:text-red-700 min-h-[32px]"
                                      >
                                        <Trash2 size={13} />
                                        Hapus
                                      </button>
                                    )}
                                  </div>
                                  <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
                                    <div>
                                      <FieldLabel>Judul Momen</FieldLabel>
                                      <input
                                        type="text"
                                        disabled={!canEdit}
                                        value={item.title}
                                        placeholder="Mis. Pertemuan Pertama"
                                        onChange={(e) =>
                                          updateStoryItems(
                                            storySection.props.items.map((st, i) =>
                                              i === idx
                                                ? { ...st, title: e.target.value }
                                                : st
                                            ),
                                            `builder:story:${item.id}:title`
                                          )
                                        }
                                        className="input-box !min-h-[42px]"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel>Tahun / Waktu</FieldLabel>
                                      <input
                                        type="text"
                                        disabled={!canEdit}
                                        value={item.date}
                                        placeholder="2023"
                                        onChange={(e) =>
                                          updateStoryItems(
                                            storySection.props.items.map((st, i) =>
                                              i === idx
                                                ? { ...st, date: e.target.value }
                                                : st
                                            ),
                                            `builder:story:${item.id}:date`
                                          )
                                        }
                                        className="input-box !min-h-[42px]"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <FieldLabel>Cerita Singkat</FieldLabel>
                                    <textarea
                                      rows={2}
                                      disabled={!canEdit}
                                      value={item.description}
                                      placeholder="Ceritakan secara singkat kenangan ini..."
                                      onChange={(e) =>
                                        updateStoryItems(
                                          storySection.props.items.map((st, i) =>
                                            i === idx
                                              ? { ...st, description: e.target.value }
                                              : st
                                          ),
                                          `builder:story:${item.id}:desc`
                                        )
                                      }
                                      className="input-box resize-none"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>

                            {canEdit && storySection.props.items.length < 12 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateStoryItems([
                                    ...storySection.props.items,
                                    {
                                      id: `story-${Date.now()}`,
                                      title: "Momen Baru",
                                      date: new Date().getFullYear().toString(),
                                      description: "Ceritakan kenangan singkat Anda di sini.",
                                    },
                                  ])
                                }
                                className="min-h-[44px] w-full sm:w-auto px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                              >
                                <Plus size={14} />
                                Tambah Momen Cerita
                              </button>
                            )}

                            <LayoutVariantPicker<StoryLayoutVariant>
                              label="Gaya Tampilan Cerita"
                              options={activeTemplate.capabilities?.storyLayouts ?? []}
                              value={storySection.props.layoutVariant}
                              disabled={!canEdit}
                              onChange={(next) =>
                                onUpdateDocument((d) => ({
                                  ...d,
                                  sections: d.sections.map((s) =>
                                    s.id === storySection.id && s.type === "story"
                                      ? { ...s, props: { ...s.props, layoutVariant: next } }
                                      : s
                                  ),
                                }))
                              }
                            />
                          </>
                        )
                      )}
                    </div>
                  )}

                  {/* 7. MUSIK LATAR */}
                  {meta.key === "music" && (
                    <MusicStudioPanel
                      invitationId={invitationId}
                      document={doc}
                      canEdit={canEdit}
                      syncedLyricsEntitled={syncedLyricsEntitled}
                      onUpdateDocument={onUpdateDocument}
                    />
                  )}

                  {/* 8. HADIAH DIGITAL */}
                  {meta.key === "gift" && (
                    <div className="space-y-4">
                      {!giftSection ? (
                        <div className="border border-dashed border-[var(--border)] p-5 text-center space-y-3">
                          <p className="font-body text-xs text-[var(--text-secondary)]">
                            Tampilkan nomor rekening atau e-wallet bagi tamu yang ingin mengirimkan
                            tanda kasih.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => ensureSectionVisible("digital_gift")}
                              className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px]"
                            >
                              Aktifkan Hadiah Digital
                            </button>
                          )}
                        </div>
                      ) : (
                        giftSection.type === "digital_gift" && (
                          <>
                            <SectionEnableToggle
                              label="Tampilkan bagian hadiah digital"
                              checked={giftSection.visible}
                              disabled={!canEdit}
                              onChange={(v) => toggleSectionVisibilityById(giftSection.id, v)}
                            />

                            <div>
                              <FieldLabel>Pesan Pengantar</FieldLabel>
                              <textarea
                                rows={2}
                                disabled={!canEdit}
                                value={giftSection.props.note}
                                placeholder="Doa restu Anda merupakan karunia terindah bagi kami."
                                onChange={(e) =>
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      sections: d.sections.map((s) =>
                                        s.id === giftSection.id && s.type === "digital_gift"
                                          ? { ...s, props: { ...s.props, note: e.target.value } }
                                          : s
                                      ),
                                    }),
                                    "builder:gift:note"
                                  )
                                }
                                className="input-box resize-none"
                              />
                            </div>

                            <div className="space-y-3">
                              {giftSection.props.methods.map((m, idx) => (
                                <div
                                  key={m.id}
                                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 space-y-3"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-body text-xs font-semibold text-[var(--text-secondary)]">
                                      Rekening #{idx + 1}
                                    </span>
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateGiftMethods(
                                            giftSection.props.methods.filter(
                                              (_, i) => i !== idx
                                            )
                                          )
                                        }
                                        className="inline-flex items-center gap-1 font-body text-xs text-[var(--text-tertiary)] hover:text-red-700 min-h-[32px]"
                                      >
                                        <Trash2 size={13} />
                                        Hapus
                                      </button>
                                    )}
                                  </div>
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                      <FieldLabel>Jenis &amp; Nama Bank / E-Wallet</FieldLabel>
                                      <div className="grid grid-cols-[100px_1fr] gap-2">
                                        <select
                                          disabled={!canEdit}
                                          value={m.type}
                                          onChange={(e) =>
                                            updateGiftMethods(
                                              giftSection.props.methods.map((it, i) =>
                                                i === idx
                                                  ? {
                                                      ...it,
                                                      type: e.target.value as
                                                        | "bank"
                                                        | "ewallet",
                                                    }
                                                  : it
                                              )
                                            )
                                          }
                                          className="input-box !min-h-[42px] !text-xs"
                                        >
                                          <option value="bank">Bank</option>
                                          <option value="ewallet">E-Wallet</option>
                                        </select>
                                        <input
                                          type="text"
                                          disabled={!canEdit}
                                          value={m.label}
                                          placeholder="BCA / Mandiri / GoPay"
                                          onChange={(e) =>
                                            updateGiftMethods(
                                              giftSection.props.methods.map((it, i) =>
                                                i === idx
                                                  ? { ...it, label: e.target.value }
                                                  : it
                                              ),
                                              `builder:gift:${m.id}:label`
                                            )
                                          }
                                          className="input-box !min-h-[42px]"
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <FieldLabel>Nomor Rekening / HP</FieldLabel>
                                      <input
                                        type="text"
                                        disabled={!canEdit}
                                        value={m.accountNumber}
                                        placeholder="1234567890"
                                        onChange={(e) =>
                                          updateGiftMethods(
                                            giftSection.props.methods.map((it, i) =>
                                              i === idx
                                                ? { ...it, accountNumber: e.target.value }
                                                : it
                                            ),
                                            `builder:gift:${m.id}:num`
                                          )
                                        }
                                        className="input-box !min-h-[42px] tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel>Atas Nama</FieldLabel>
                                      <input
                                        type="text"
                                        disabled={!canEdit}
                                        value={m.accountHolder}
                                        placeholder={doc.couple.bride.fullName}
                                        onChange={(e) =>
                                          updateGiftMethods(
                                            giftSection.props.methods.map((it, i) =>
                                              i === idx
                                                ? { ...it, accountHolder: e.target.value }
                                                : it
                                            ),
                                            `builder:gift:${m.id}:holder`
                                          )
                                        }
                                        className="input-box !min-h-[42px]"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel>Pemilik</FieldLabel>
                                      <select
                                        disabled={!canEdit}
                                        value={m.owner}
                                        onChange={(e) =>
                                          updateGiftMethods(
                                            giftSection.props.methods.map((it, i) =>
                                              i === idx
                                                ? {
                                                    ...it,
                                                    owner: e.target.value as
                                                      | "bride"
                                                      | "groom",
                                                  }
                                                : it
                                            )
                                          )
                                        }
                                        className="input-box !min-h-[42px]"
                                      >
                                        <option value="bride">Mempelai Wanita</option>
                                        <option value="groom">Mempelai Pria</option>
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {canEdit && giftSection.props.methods.length < 16 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateGiftMethods([
                                    ...giftSection.props.methods,
                                    {
                                      id: `gift-${Date.now()}`,
                                      owner: "bride",
                                      type: "bank",
                                      label: "BCA",
                                      accountNumber: "",
                                      accountHolder: doc.couple.bride.fullName,
                                    },
                                  ])
                                }
                                className="min-h-[44px] w-full sm:w-auto px-4 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                              >
                                <Plus size={14} />
                                Tambah Rekening / E-Wallet
                              </button>
                            )}
                          </>
                        )
                      )}
                    </div>
                  )}

                  {/* 9. RSVP DAN UCAPAN */}
                  {meta.key === "rsvp" && (
                    <div className="space-y-4">
                      {rsvpSection && rsvpSection.type === "rsvp" ? (
                        <>
                          <SectionEnableToggle
                            label="Aktifkan formulir konfirmasi kehadiran (RSVP)"
                            description="Tamu bisa mengonfirmasi hadir atau tidak langsung dari undangan"
                            checked={rsvpSection.visible}
                            disabled={!canEdit}
                            onChange={(v) => toggleSectionVisibilityById(rsvpSection.id, v)}
                          />
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <FieldLabel hint="Contoh: Mohon konfirmasi sebelum 10 Juni 2027">
                                Catatan Batas Konfirmasi
                              </FieldLabel>
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={rsvpSection.props.deadlineNote}
                                onChange={(e) =>
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      sections: d.sections.map((s) =>
                                        s.id === rsvpSection.id && s.type === "rsvp"
                                          ? {
                                              ...s,
                                              props: {
                                                ...s.props,
                                                deadlineNote: e.target.value,
                                              },
                                            }
                                          : s
                                      ),
                                    }),
                                    "builder:rsvp:note"
                                  )
                                }
                                className="input-box !min-h-[44px]"
                              />
                            </div>
                            <div>
                              <FieldLabel hint="Opsional, format: 62812xxxxxxx">
                                Nomor WhatsApp Bantuan
                              </FieldLabel>
                              <input
                                type="tel"
                                disabled={!canEdit}
                                value={rsvpSection.props.waNumber ?? ""}
                                placeholder="6281234567890"
                                onChange={(e) =>
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      sections: d.sections.map((s) =>
                                        s.id === rsvpSection.id && s.type === "rsvp"
                                          ? {
                                              ...s,
                                              props: {
                                                ...s.props,
                                                waNumber: e.target.value || undefined,
                                              },
                                            }
                                          : s
                                      ),
                                    }),
                                    "builder:rsvp:wa"
                                  )
                                }
                                className="input-box !min-h-[44px] tabular-nums"
                              />
                            </div>
                          </div>
                        </>
                      ) : (
                        canEdit && (
                          <button
                            type="button"
                            onClick={() => ensureSectionVisible("rsvp")}
                            className="btn-editorial-filled !w-auto !py-2.5 !px-5 min-h-[44px]"
                          >
                            Aktifkan Formulir RSVP
                          </button>
                        )
                      )}

                      {wishesSection && wishesSection.type === "wishes" && (
                        <SectionEnableToggle
                          label="Aktifkan buku ucapan & doa restu"
                          description="Tamu dapat menuliskan doa dan ucapan yang tampil di undangan"
                          checked={wishesSection.visible}
                          disabled={!canEdit}
                          onChange={(v) => toggleSectionVisibilityById(wishesSection.id, v)}
                        />
                      )}
                    </div>
                  )}

                  {/* 10. PENUTUP & FITUR OPSIONAL */}
                  {meta.key === "closing" && (
                    <div className="space-y-5">
                      {quoteSection && quoteSection.type === "quote" && (
                        <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-body text-xs font-semibold text-[var(--accent)]">
                              Kutipan / Ayat Pembuka
                            </p>
                            <label className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-secondary)] cursor-pointer">
                              <input
                                type="checkbox"
                                disabled={!canEdit}
                                checked={quoteSection.visible}
                                onChange={(e) =>
                                  toggleSectionVisibilityById(
                                    quoteSection.id,
                                    e.target.checked
                                  )
                                }
                                className="h-4 w-4 accent-[var(--accent)]"
                              />
                              Tampilkan
                            </label>
                          </div>
                          <div>
                            <FieldLabel>Teks Kutipan</FieldLabel>
                            <textarea
                              rows={2}
                              disabled={!canEdit}
                              value={quoteSection.props.text}
                              onChange={(e) =>
                                onUpdateDocument(
                                  (d) => ({
                                    ...d,
                                    sections: d.sections.map((s) =>
                                      s.id === quoteSection.id && s.type === "quote"
                                        ? { ...s, props: { ...s.props, text: e.target.value } }
                                        : s
                                    ),
                                  }),
                                  "builder:quote:text"
                                )
                              }
                              className="input-box resize-none"
                            />
                          </div>
                          <div>
                            <FieldLabel>Terjemahan / Sumber</FieldLabel>
                            <textarea
                              rows={2}
                              disabled={!canEdit}
                              value={quoteSection.props.translation}
                              onChange={(e) =>
                                onUpdateDocument(
                                  (d) => ({
                                    ...d,
                                    sections: d.sections.map((s) =>
                                      s.id === quoteSection.id && s.type === "quote"
                                        ? {
                                            ...s,
                                            props: {
                                              ...s.props,
                                              translation: e.target.value,
                                            },
                                          }
                                        : s
                                    ),
                                  }),
                                  "builder:quote:trans"
                                )
                              }
                              className="input-box resize-none"
                            />
                          </div>
                        </div>
                      )}

                      {closingSection && closingSection.type === "closing" && (
                        <div className="space-y-3.5">
                          <p className="font-body text-xs font-semibold text-[var(--accent)]">
                            Pesan Penutup
                          </p>
                          <div>
                            <FieldLabel>Ucapan Terima Kasih</FieldLabel>
                            <textarea
                              rows={3}
                              disabled={!canEdit}
                              value={closingSection.props.message}
                              placeholder="Merupakan kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir."
                              onChange={(e) =>
                                onUpdateDocument(
                                  (d) => ({
                                    ...d,
                                    sections: d.sections.map((s) =>
                                      s.id === closingSection.id && s.type === "closing"
                                        ? {
                                            ...s,
                                            props: { ...s.props, message: e.target.value },
                                          }
                                        : s
                                    ),
                                  }),
                                  "builder:closing:msg"
                                )
                              }
                              className="input-box resize-none"
                            />
                          </div>
                          <div className="grid gap-3.5 sm:grid-cols-2">
                            <div>
                              <FieldLabel>Tanda Tangan Pasangan</FieldLabel>
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={closingSection.props.signatureHeading}
                                placeholder={doc.couple.displayPair}
                                onChange={(e) =>
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      sections: d.sections.map((s) =>
                                        s.id === closingSection.id && s.type === "closing"
                                          ? {
                                              ...s,
                                              props: {
                                                ...s.props,
                                                signatureHeading: e.target.value,
                                              },
                                            }
                                          : s
                                      ),
                                    }),
                                    "builder:closing:sig"
                                  )
                                }
                                className="input-box !min-h-[44px]"
                              />
                            </div>
                            <div>
                              <FieldLabel>Catatan Keluarga</FieldLabel>
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={closingSection.props.familyNote}
                                placeholder="Beserta keluarga besar"
                                onChange={(e) =>
                                  onUpdateDocument(
                                    (d) => ({
                                      ...d,
                                      sections: d.sections.map((s) =>
                                        s.id === closingSection.id && s.type === "closing"
                                          ? {
                                              ...s,
                                              props: {
                                                ...s.props,
                                                familyNote: e.target.value,
                                              },
                                            }
                                          : s
                                      ),
                                    }),
                                    "builder:closing:fam"
                                  )
                                }
                                className="input-box !min-h-[44px]"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                        <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                          Fitur Opsional Lainnya
                        </p>
                        {countdownSection && (
                          <SectionEnableToggle
                            label="Hitung mundur menuju hari H"
                            checked={countdownSection.visible}
                            disabled={!canEdit}
                            onChange={(v) =>
                              toggleSectionVisibilityById(countdownSection.id, v)
                            }
                          />
                        )}
                        <SectionEnableToggle
                          label="PhotoBooth untuk tamu"
                          description="Tamu dapat mengambil foto berbingkai di hari acara"
                          checked={doc.features.photoBooth}
                          disabled={!canEdit}
                          onChange={(v) =>
                            onUpdateDocument((d) => ({
                              ...d,
                              features: { ...d.features, photoBooth: v },
                            }))
                          }
                        />
                        <SectionEnableToggle
                          label="Menu navigasi bawah"
                          description="Memudahkan tamu melompat antar bagian undangan"
                          checked={doc.features.floatingBar}
                          disabled={!canEdit}
                          onChange={(v) =>
                            onUpdateDocument((d) => ({
                              ...d,
                              features: { ...d.features, floatingBar: v },
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
