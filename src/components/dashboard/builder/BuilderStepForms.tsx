"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, BookOpen, Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import type {
  EventItemData,
  GiftMethodData,
  InvitationDocumentV1,
  InvitationSectionType,
  StoryItemData,
} from "@/src/modules/invitations/schema";
import { createDefaultSection } from "@/src/modules/editor/document-ops";
import {
  formatIndonesianDayName,
  formatIndonesianDisplayDate,
  getFormSectionStatus,
  initialFromName,
  isFormSectionComplete,
  type FormSectionKey,
  type FormSectionStatusState,
} from "./builder-helpers";

import type { ContentCategoryId } from "@/src/modules/content-library/catalog";

interface BuilderStepFormsProps {
  doc: InvitationDocumentV1;
  canEdit: boolean;
  openSection: FormSectionKey;
  onToggleSection: (key: FormSectionKey) => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenContentLibrary?: (category: ContentCategoryId | "all") => void;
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
    subtitle: "Akad, pemberkatan, resepsi, atau acara lainnya",
  },
  {
    key: "story",
    order: "4",
    title: "Cerita Cinta",
    subtitle: "Momen penting perjalanan hubungan Anda",
  },
  {
    key: "gift",
    order: "5",
    title: "Hadiah Digital",
    subtitle: "Nomor rekening bank atau e-wallet",
  },
  {
    key: "rsvp",
    order: "6",
    title: "RSVP dan Ucapan",
    subtitle: "Konfirmasi kehadiran & pesan doa tamu",
  },
  {
    key: "closing",
    order: "7",
    title: "Kutipan & Penutup",
    subtitle: "Kutipan pembuka & ucapan terima kasih",
  },
];

function FieldLabel({
  htmlFor,
  children,
  hint,
  required = false,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
  required?: boolean;
}) {
  return (
    <div className="mb-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-semibold text-[var(--ws-text)]"
      >
        {children}
        {required && (
          <>
            <span aria-hidden="true" className="ml-1 text-[var(--accent-text)]">
              *
            </span>
            <span className="sr-only"> (wajib)</span>
          </>
        )}
      </label>
      {hint && (
        <p className="text-xs text-[var(--ws-text-muted)] mt-0.5 leading-snug">
          {hint}
        </p>
      )}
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
    <label className="rounded-xl flex items-start justify-between gap-3 border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-3.5 py-3 cursor-pointer min-h-[48px]">
      <div className="min-w-0">
        <span className="block text-xs font-semibold text-[var(--ws-text)]">
          {label}
        </span>
        {description && (
          <span className="block text-xs text-[var(--ws-text-muted)] mt-0.5 leading-snug">
            {description}
          </span>
        )}
      </div>
      <input
        type="checkbox"
        disabled={disabled}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[var(--ws-primary)] shrink-0"
      />
    </label>
  );
}

function ParentsPairInputs({
  side,
  person,
  canEdit,
  onUpdateDocument,
}: {
  side: "bride" | "groom";
  person: InvitationDocumentV1["couple"]["bride"];
  canEdit: boolean;
  onUpdateDocument: BuilderStepFormsProps["onUpdateDocument"];
}) {
  const [slotDraft, setSlotDraft] = useState<{
    father: string;
    mother: string;
    expectedKey: string;
  }>(() => {
    const father = person.parents[0] ?? "";
    const mother = person.parents[1] ?? "";
    const rest = person.parents.slice(2);
    return {
      father,
      mother,
      expectedKey: [father, mother, ...rest]
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .join("\n"),
    };
  });

  const externalCleaned = person.parents
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n");

  // Use local per-slot drafts when they match the cleaned parent list so
  // clearing Father never shifts Mother into the Father input; automatically
  // follow external updates such as undo/redo or reset.
  const useLocalDraft = externalCleaned === slotDraft.expectedKey;
  const fatherVal = useLocalDraft ? slotDraft.father : (person.parents[0] ?? "");
  const motherVal = useLocalDraft ? slotDraft.mother : (person.parents[1] ?? "");

  const updateSlots = (nextFather: string, nextMother: string, key: string) => {
    const rest = person.parents.slice(2);
    const cleaned = [nextFather, nextMother, ...rest]
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    setSlotDraft({
      father: nextFather,
      mother: nextMother,
      expectedKey: cleaned.join("\n"),
    });
    onUpdateDocument(
      (d) => ({
        ...d,
        couple: {
          ...d.couple,
          [side]: {
            ...d.couple[side],
            parents: cleaned,
          },
        },
      }),
      key
    );
  };

  return (
    <>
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
          value={fatherVal}
          placeholder="Bp. ..."
          onChange={(e) => updateSlots(e.target.value, motherVal, `builder:${side}:father`)}
          className="ws-input !min-h-[44px] !text-base sm:!text-sm"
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
          value={motherVal}
          placeholder="Ibu ..."
          onChange={(e) => updateSlots(fatherVal, e.target.value, `builder:${side}:mother`)}
          className="ws-input !min-h-[44px] !text-base sm:!text-sm"
        />
      </div>
    </>
  );
}

export function BuilderStepForms({
  doc,
  canEdit,
  openSection,
  onToggleSection,
  onUpdateDocument,
  onOpenContentLibrary,
}: BuilderStepFormsProps) {
  const quoteSection = doc.sections.find((s) => s.type === "quote");
  const eventsSection = doc.sections.find((s) => s.type === "events");
  const storySection = doc.sections.find((s) => s.type === "story");
  const giftSection = doc.sections.find((s) => s.type === "digital_gift");
  const rsvpSection = doc.sections.find((s) => s.type === "rsvp");
  const wishesSection = doc.sections.find((s) => s.type === "wishes");
  const closingSection = doc.sections.find((s) => s.type === "closing");

  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);
  const [confirmDeleteStoryId, setConfirmDeleteStoryId] = useState<string | null>(null);
  const [confirmDeleteGiftId, setConfirmDeleteGiftId] = useState<string | null>(null);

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
  const progressPct = Math.round((completedCount / SECTION_META.length) * 100);

  const badgeToneClass: Record<FormSectionStatusState, string> = {
    complete: "border-[var(--ws-accent)]/40 bg-[var(--ws-accent-soft)] text-[var(--accent-text)]",
    partial: "border-[var(--status-warning)]/35 bg-[var(--status-warning-bg)] text-[var(--status-warning)]",
    optional: "border-[var(--ws-border-subtle)] bg-[var(--ws-soft)] text-[var(--ws-text-muted)]",
    empty: "border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text-secondary)]",
  };

  return (
    <div className="space-y-4">
      <div className="ws-card px-4 py-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--ws-text-secondary)]">
            Kelengkapan pengisian data
          </span>
          <span className="text-xs font-semibold text-[var(--ws-text)] tabular-nums">
            {completedCount} dari {SECTION_META.length} bagian lengkap
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--ws-soft)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--ws-accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {SECTION_META.map((meta) => {
          const isOpen = openSection === meta.key;
          const status = getFormSectionStatus(doc, meta.key);
          const isDone = status.state === "complete";

          return (
            <section
              key={meta.key}
              id={`builder-section-${meta.key}`}
              data-testid={`builder-section-${meta.key}`}
              className={`ws-card overflow-hidden transition-colors ${
                isOpen ? "border-[var(--ws-primary)]/45" : ""
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={(e) => {
                  onToggleSection(meta.key);
                  e.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest" });
                }}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--ws-soft)]/45 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`h-7 w-7 rounded-full shrink-0 inline-flex items-center justify-center border text-xs font-semibold tabular-nums ${
                      isDone
                        ? "border-[var(--ws-accent)] bg-[var(--ws-accent)] text-white"
                        : isOpen
                          ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                          : "border-[var(--ws-border)] bg-[var(--ws-canvas)] text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    {isDone ? <Check size={13} aria-hidden="true" /> : meta.order}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ws-text)] leading-snug">
                      {meta.title}
                    </p>
                    <p className="text-xs text-[var(--ws-text-muted)] truncate">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <span
                    className={`hidden sm:inline-flex px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap ${badgeToneClass[status.state]}`}
                  >
                    {status.label}
                  </span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`shrink-0 text-[var(--ws-text-muted)] transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[var(--ws-text)]" : ""
                    }`}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-[var(--ws-border-subtle)] px-4 py-5 space-y-5 bg-[var(--ws-surface)]">
                  {/* 1. INFORMASI MEMPELAI */}
                  {meta.key === "couple" && (
                    <div className="space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <FieldLabel
                            htmlFor="b-title"
                            hint="Muncul di judul tab browser dan tautan WhatsApp"
                            required
                          >
                            Judul Undangan
                          </FieldLabel>
                          <input
                            id="b-title"
                            type="text"
                            aria-required="true"
                            disabled={!canEdit}
                            value={doc.meta.title}
                            placeholder="Mis. Rina & Bagas Wedding"
                            onChange={(e) =>
                              onUpdateDocument(
                                (d) => ({ ...d, meta: { ...d.meta, title: e.target.value } }),
                                "builder:meta:title"
                              )
                            }
                            className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                          />
                        </div>
                        <div>
                          <FieldLabel
                            htmlFor="b-display-pair"
                            hint="Tampil besar di sampul depan undangan"
                            required
                          >
                            Nama Pasangan di Sampul
                          </FieldLabel>
                          <input
                            id="b-display-pair"
                            type="text"
                            aria-required="true"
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
                            className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <FieldLabel htmlFor="b-wedding-date" required>
                            Tanggal Utama Pernikahan
                          </FieldLabel>
                          <input
                            id="b-wedding-date"
                            type="date"
                            aria-required="true"
                            disabled={!canEdit}
                            value={doc.wedding.date}
                            onChange={(e) => {
                              const nextDate = e.target.value;
                              const nextDisplay = nextDate ? formatIndonesianDisplayDate(nextDate) : "";
                              onUpdateDocument((d) => ({
                                ...d,
                                wedding: {
                                  ...d.wedding,
                                  date: nextDate,
                                  displayDate: nextDate ? nextDisplay : "",
                                },
                              }));
                            }}
                            className="ws-input w-full max-w-full min-w-0 !min-h-[44px] !text-base sm:!text-sm"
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
                            className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2 border-t border-[var(--ws-border-subtle)] pt-4">
                        {(["bride", "groom"] as const).map((side) => {
                          const person = doc.couple[side];
                          const heading = side === "bride" ? "Mempelai Wanita" : "Mempelai Pria";
                          const placeholderFull =
                            side === "bride" ? "Mis. Rina Wulandari, S.Ds." : "Mis. Bagas Pratama, S.T.";
                          const placeholderShort = side === "bride" ? "Rina" : "Bagas";

                          return (
                            <div key={side} className="space-y-3.5">
                              <p className="text-xs font-semibold text-[var(--accent-text)]">
                                {heading}
                              </p>
                              <div>
                                <FieldLabel htmlFor={`b-${side}-fullname`} required>
                                  Nama Lengkap
                                </FieldLabel>
                                <input
                                  id={`b-${side}-fullname`}
                                  type="text"
                                  aria-required="true"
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
                                  className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                                />
                              </div>
                              <div>
                                <FieldLabel htmlFor={`b-${side}-short`} required>
                                  Nama Panggilan
                                </FieldLabel>
                                <input
                                  id={`b-${side}-short`}
                                  type="text"
                                  aria-required="true"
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
                                            monogramInitial: initialFromName(val, ""),
                                          },
                                        },
                                      }),
                                      `builder:${side}:short`
                                    );
                                  }}
                                  className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                                />
                              </div>
                              <details
                                open={Boolean(person.socialLinks?.instagram)}
                                className="rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-3 py-2"
                              >
                                <summary className="cursor-pointer text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] min-h-[32px] flex items-center">
                                  Pengaturan tambahan (Inisial &amp; Instagram)
                                </summary>
                                <div className="pt-3 pb-1 space-y-3">
                                  <div className="max-w-[110px]">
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
                                      className="ws-input !min-h-[44px] !text-base sm:!text-sm text-center uppercase"
                                    />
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
                                      className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                                    />
                                  </div>
                                </div>
                              </details>
                            </div>
                          );
                        })}
                      </div>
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
                            <p className="text-xs font-semibold text-[var(--accent-text)]">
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
                                className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                              />
                            </div>
                            <ParentsPairInputs
                              side={side}
                              person={person}
                              canEdit={canEdit}
                              onUpdateDocument={onUpdateDocument}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* 3. INFORMASI ACARA */}
                  {meta.key === "events" && (
                    <div className="space-y-4">
                      {!eventsSection ? (
                        <div className="rounded-[10px] border border-dashed border-[var(--ws-border)] bg-[var(--ws-canvas)] p-5 text-center space-y-3">
                          <p className="text-xs text-[var(--ws-text-secondary)]">
                            Bagian jadwal acara belum ditambahkan pada undangan ini.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => ensureSectionVisible("events")}
                              className="ws-btn-primary !min-h-[44px] !px-5 !text-xs"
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
                                  className="rounded-[10px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-4 space-y-3.5"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <p className="text-base font-semibold text-[var(--ws-text)] min-w-0">
                                        Acara {idx + 1}
                                        {item.title ? ` · ${item.title}` : ""}
                                      </p>
                                      {canEdit && (
                                        confirmDeleteEventId === item.id ? (
                                          <div className="inline-flex items-center gap-1.5 shrink-0">
                                            <button
                                              type="button"
                                              data-testid={`confirm-delete-event-${item.id}`}
                                              onClick={() => {
                                                updateEventsItems(
                                                  eventsSection.props.items.filter(
                                                    (_, i) => i !== idx
                                                  )
                                                );
                                                setConfirmDeleteEventId(null);
                                              }}
                                              className="min-h-[38px] px-2.5 rounded-lg bg-red-700 text-white text-xs font-medium hover:bg-red-800"
                                            >
                                              Ya, Hapus
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setConfirmDeleteEventId(null)}
                                              className="min-h-[38px] px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                                            >
                                              Batal
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="inline-flex items-center gap-1 shrink-0">
                                            {eventsSection.props.items.length > 1 && (
                                              <>
                                                <button
                                                  type="button"
                                                  disabled={idx === 0}
                                                  aria-label={`Geser acara ${idx + 1} ke atas`}
                                                  title="Geser ke atas"
                                                  onClick={() => {
                                                    const next = [...eventsSection.props.items];
                                                    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                                    updateEventsItems(next);
                                                  }}
                                                  className="min-h-[40px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
                                                >
                                                  <ArrowUp size={14} />
                                                </button>
                                                <button
                                                  type="button"
                                                  disabled={idx === eventsSection.props.items.length - 1}
                                                  aria-label={`Geser acara ${idx + 1} ke bawah`}
                                                  title="Geser ke bawah"
                                                  onClick={() => {
                                                    const next = [...eventsSection.props.items];
                                                    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                                    updateEventsItems(next);
                                                  }}
                                                  className="min-h-[40px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
                                                >
                                                  <ArrowDown size={14} />
                                                </button>
                                              </>
                                            )}
                                            {eventsSection.props.items.length > 0 && (
                                              <button
                                                type="button"
                                                data-testid={`delete-event-${item.id}`}
                                                onClick={() => setConfirmDeleteEventId(item.id)}
                                                className="min-h-[40px] px-2 rounded-lg inline-flex items-center gap-1 text-xs text-[var(--ws-text-muted)] hover:text-red-700"
                                              >
                                                <Trash2 size={14} />
                                                Hapus
                                              </button>
                                            )}
                                          </div>
                                        )
                                      )}
                                    </div>

                                  <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div>
                                      <FieldLabel htmlFor={`b-ev-${item.id}-title`} required>
                                        Nama Acara
                                      </FieldLabel>
                                      <input
                                        id={`b-ev-${item.id}-title`}
                                        type="text"
                                        aria-required="true"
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
                                        className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel htmlFor={`b-ev-${item.id}-date`} required>
                                        Tanggal Acara
                                      </FieldLabel>
                                      <input
                                        id={`b-ev-${item.id}-date`}
                                        type="date"
                                        aria-required="true"
                                        disabled={!canEdit}
                                        value={item.dateISO}
                                        onChange={(e) => {
                                          const nextDate = e.target.value;
                                          const autoDay = nextDate
                                            ? formatIndonesianDayName(nextDate) || item.dayName
                                            : "";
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
                                        className="ws-input w-full max-w-full min-w-0 !min-h-[44px] !text-base sm:!text-sm"
                                      />
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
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
                                                          label: "",
                                                          value: "",
                                                        },
                                                      ],
                                                    }
                                                  : ev
                                              )
                                            )
                                          }
                                          className="text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[36px]"
                                        >
                                          + Tambah sesi jam
                                        </button>
                                      )}
                                    </div>
                                    {item.times.map((t, tIdx) => (
                                      <div
                                        key={`${item.id}-t-${tIdx}`}
                                        className="grid grid-cols-1 sm:grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)_auto] gap-2 items-center"
                                      >
                                        <input
                                          type="text"
                                          aria-label={`Label sesi waktu ${tIdx + 1} acara ${idx + 1}`}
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
                                          className="ws-input !min-h-[42px] !text-base sm:!text-xs"
                                        />
                                        <div className="flex items-center gap-2 sm:contents">
                                          <input
                                            type="text"
                                            aria-label={`Jam sesi ${tIdx + 1} acara ${idx + 1}`}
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
                                            className="ws-input flex-1 min-w-0 !min-h-[42px] !text-base sm:!text-xs"
                                          />
                                          {canEdit && item.times.length > 1 && (
                                            <button
                                              type="button"
                                              aria-label={`Hapus sesi waktu ${tIdx + 1}`}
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
                                              className="min-h-[42px] min-w-[40px] rounded-lg shrink-0 inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-red-700"
                                            >
                                              <Trash2 size={14} />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div>
                                      <FieldLabel htmlFor={`b-ev-${item.id}-venue`} required>
                                        Nama Tempat / Gedung
                                      </FieldLabel>
                                      <input
                                        id={`b-ev-${item.id}-venue`}
                                        type="text"
                                        aria-required="true"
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
                                        className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel htmlFor={`b-ev-${item.id}-maps`}>
                                        Tautan Google Maps
                                      </FieldLabel>
                                      <input
                                        id={`b-ev-${item.id}-maps`}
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
                                        className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <FieldLabel htmlFor={`b-ev-${item.id}-addr`}>
                                      Alamat Lengkap
                                    </FieldLabel>
                                    <textarea
                                      id={`b-ev-${item.id}-addr`}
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
                                      className="ws-input !text-base sm:!text-sm resize-none"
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
                                      title: "",
                                      dateISO: doc.wedding.date,
                                      dayName: formatIndonesianDayName(doc.wedding.date),
                                      times: [{ label: "", value: "" }],
                                      venue: "",
                                      address: "",
                                      mapsUrl: "",
                                      rsvpEnabled: true,
                                    },
                                  ])
                                }
                                className="ws-btn-secondary !min-h-[44px] w-full sm:w-auto !px-4 !text-xs"
                              >
                                <Plus size={14} />
                                Tambah Acara
                              </button>
                            )}
                          </>
                        )
                      )}
                    </div>
                  )}

                  {/* 4. CERITA CINTA */}
                  {meta.key === "story" && (
                    <div className="space-y-4">
                      {!storySection ? (
                        <div className="rounded-[10px] border border-dashed border-[var(--ws-border)] bg-[var(--ws-canvas)] p-5 text-center space-y-3">
                          <p className="text-xs text-[var(--ws-text-secondary)]">
                            Tambahkan cerita perjalanan cinta Anda untuk membuatnya lebih personal.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => ensureSectionVisible("story")}
                              className="ws-btn-primary !min-h-[44px] !px-5 !text-xs"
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
                                  className="rounded-[10px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-4 space-y-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[var(--ws-text-secondary)] tabular-nums">
                                      Momen #{idx + 1}
                                    </span>
                                    {canEdit && storySection.props.items.length > 0 && (
                                      confirmDeleteStoryId === item.id ? (
                                        <div className="inline-flex items-center gap-1.5 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              updateStoryItems(
                                                storySection.props.items.filter(
                                                  (_, i) => i !== idx
                                                )
                                              );
                                              setConfirmDeleteStoryId(null);
                                            }}
                                            className="min-h-[38px] px-2.5 rounded-lg bg-red-700 text-white text-xs font-medium hover:bg-red-800"
                                          >
                                            Ya, Hapus
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteStoryId(null)}
                                            className="min-h-[38px] px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                                          >
                                            Batal
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="inline-flex items-center gap-1 shrink-0">
                                          {storySection.props.items.length > 1 && (
                                            <>
                                              <button
                                                type="button"
                                                disabled={idx === 0}
                                                aria-label={`Geser momen ${idx + 1} ke atas`}
                                                title="Geser ke atas"
                                                onClick={() => {
                                                  const next = [...storySection.props.items];
                                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                                  updateStoryItems(next);
                                                }}
                                                className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                                              >
                                                <ArrowUp size={14} />
                                              </button>
                                              <button
                                                type="button"
                                                disabled={idx === storySection.props.items.length - 1}
                                                aria-label={`Geser momen ${idx + 1} ke bawah`}
                                                title="Geser ke bawah"
                                                onClick={() => {
                                                  const next = [...storySection.props.items];
                                                  [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                                  updateStoryItems(next);
                                                }}
                                                className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                                              >
                                                <ArrowDown size={14} />
                                              </button>
                                            </>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const hasContent =
                                                item.title.trim().length > 0 ||
                                                item.date.trim().length > 0 ||
                                                item.description.trim().length > 0;
                                              if (hasContent) {
                                                setConfirmDeleteStoryId(item.id);
                                              } else {
                                                updateStoryItems(
                                                  storySection.props.items.filter(
                                                    (_, i) => i !== idx
                                                  )
                                                );
                                              }
                                            }}
                                            className="inline-flex items-center gap-1 font-body text-xs text-[var(--text-tertiary)] hover:text-red-700 min-h-[40px] px-2"
                                          >
                                            <Trash2 size={14} />
                                            Hapus
                                          </button>
                                        </div>
                                      )
                                    )}
                                  </div>
                                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-[minmax(0,1fr)_130px]">
                                    <div>
                                      <FieldLabel htmlFor={`b-story-${item.id}-title`}>
                                        Judul Momen
                                      </FieldLabel>
                                      <input
                                        id={`b-story-${item.id}-title`}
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
                                        className="ws-input !min-h-[42px] !text-base sm:!text-sm"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel htmlFor={`b-story-${item.id}-date`}>
                                        Tahun / Waktu
                                      </FieldLabel>
                                      <input
                                        id={`b-story-${item.id}-date`}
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
                                        className="ws-input !min-h-[42px] !text-base sm:!text-sm"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                      <label
                                        htmlFor={`b-story-${item.id}-desc`}
                                        className="text-xs font-semibold text-[var(--ws-text)]"
                                      >
                                        Cerita Singkat
                                      </label>
                                      {canEdit && onOpenContentLibrary && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenContentLibrary("story")}
                                          className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--ws-soft)] transition-colors"
                                        >
                                          <BookOpen size={13} aria-hidden="true" />
                                          Pilih cerita
                                        </button>
                                      )}
                                    </div>
                                    <textarea
                                      id={`b-story-${item.id}-desc`}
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
                                      className="ws-input !text-base sm:!text-sm resize-none"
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
                                      title: "",
                                      date: "",
                                      description: "",
                                    },
                                  ])
                                }
                                className="ws-btn-secondary !min-h-[44px] w-full sm:w-auto !px-4 !text-xs"
                              >
                                <Plus size={14} />
                                Tambah Momen Cerita
                              </button>
                            )}
                          </>
                        )
                      )}
                    </div>
                  )}

                  {/* 5. HADIAH DIGITAL */}
                  {meta.key === "gift" && (
                    <div className="space-y-4">
                      {!giftSection ? (
                        <div className="rounded-[10px] border border-dashed border-[var(--ws-border)] bg-[var(--ws-canvas)] p-5 text-center space-y-3">
                          <p className="text-xs text-[var(--ws-text-secondary)]">
                            Tampilkan nomor rekening atau e-wallet bagi tamu yang ingin mengirimkan
                            tanda kasih.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => ensureSectionVisible("digital_gift")}
                              className="ws-btn-primary !min-h-[44px] !px-5 !text-xs"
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
                              <FieldLabel htmlFor="b-gift-note">Pesan Pengantar</FieldLabel>
                              <textarea
                                id="b-gift-note"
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
                                className="ws-input !text-base sm:!text-sm resize-none"
                              />
                            </div>

                            <div className="space-y-3">
                              {giftSection.props.methods.map((m, idx) => (
                                <div
                                  key={m.id}
                                  className="rounded-[10px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-4 space-y-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[var(--ws-text-secondary)]">
                                      Rekening #{idx + 1}
                                    </span>
                                    {canEdit &&
                                      (confirmDeleteGiftId === m.id ? (
                                        <div className="inline-flex items-center gap-1.5 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              updateGiftMethods(
                                                giftSection.props.methods.filter(
                                                  (_, i) => i !== idx
                                                )
                                              );
                                              setConfirmDeleteGiftId(null);
                                            }}
                                            className="min-h-[38px] px-2.5 rounded-lg bg-red-700 text-white text-xs font-medium hover:bg-red-800"
                                          >
                                            Ya, Hapus
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteGiftId(null)}
                                            className="min-h-[38px] px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                                          >
                                            Batal
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const hasContent =
                                              m.label.trim().length > 0 ||
                                              m.accountNumber.trim().length > 0 ||
                                              m.accountHolder.trim().length > 0;
                                            if (hasContent) {
                                              setConfirmDeleteGiftId(m.id);
                                            } else {
                                              updateGiftMethods(
                                                giftSection.props.methods.filter(
                                                  (_, i) => i !== idx
                                                )
                                              );
                                            }
                                          }}
                                          className="inline-flex items-center gap-1 rounded-lg text-xs text-[var(--ws-text-muted)] hover:text-red-700 min-h-[40px] px-2"
                                        >
                                          <Trash2 size={14} />
                                          Hapus
                                        </button>
                                      ))}
                                  </div>
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                      <FieldLabel htmlFor={`b-gift-${m.id}-label`}>
                                        Jenis &amp; Nama Bank / E-Wallet
                                      </FieldLabel>
                                      <div className="grid grid-cols-1 sm:grid-cols-[108px_minmax(0,1fr)] gap-2">
                                        <select
                                          id={`b-gift-${m.id}-type`}
                                          aria-label={`Jenis metode hadiah ${idx + 1}`}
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
                                          className="ws-input !min-h-[42px] !text-base sm:!text-xs"
                                        >
                                          <option value="bank">Bank</option>
                                          <option value="ewallet">E-Wallet</option>
                                        </select>
                                        <input
                                          id={`b-gift-${m.id}-label`}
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
                                          className="ws-input !min-h-[42px] !text-base sm:!text-sm"
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <FieldLabel htmlFor={`b-gift-${m.id}-num`}>
                                        Nomor Rekening / HP
                                      </FieldLabel>
                                      <input
                                        id={`b-gift-${m.id}-num`}
                                        type="text"
                                        inputMode="tel"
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
                                        className="ws-input !min-h-[44px] !text-base sm:!text-sm tabular-nums"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel htmlFor={`b-gift-${m.id}-holder`}>
                                        Atas Nama
                                      </FieldLabel>
                                      <input
                                        id={`b-gift-${m.id}-holder`}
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
                                        className="ws-input !min-h-[42px] !text-base sm:!text-sm"
                                      />
                                    </div>
                                    <div>
                                      <FieldLabel htmlFor={`b-gift-${m.id}-owner`}>
                                        Pemilik
                                      </FieldLabel>
                                      <select
                                        id={`b-gift-${m.id}-owner`}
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
                                        className="ws-input !min-h-[42px] !text-base sm:!text-sm"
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
                                      label: "",
                                      accountNumber: "",
                                      accountHolder: "",
                                    },
                                  ])
                                }
                                className="ws-btn-secondary !min-h-[44px] w-full sm:w-auto !px-4 !text-xs"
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
                              <FieldLabel
                                htmlFor="b-rsvp-deadline"
                                hint="Contoh: Mohon konfirmasi sebelum 10 Juni 2027"
                              >
                                Catatan Batas Konfirmasi
                              </FieldLabel>
                              <input
                                id="b-rsvp-deadline"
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
                                className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                              />
                            </div>
                            <div>
                              <FieldLabel
                                htmlFor="b-rsvp-wa"
                                hint="Opsional, format: 62812xxxxxxx"
                              >
                                Nomor WhatsApp Bantuan
                              </FieldLabel>
                              <input
                                id="b-rsvp-wa"
                                type="tel"
                                inputMode="tel"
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
                                className="ws-input !min-h-[44px] !text-base sm:!text-sm tabular-nums"
                              />
                            </div>
                          </div>
                        </>
                      ) : (
                        canEdit && (
                          <button
                            type="button"
                            onClick={() => ensureSectionVisible("rsvp")}
                            className="ws-btn-primary !min-h-[44px] !px-5 !text-xs"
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

                  {/* 7. KUTIPAN & PENUTUP */}
                  {meta.key === "closing" && (
                    <div className="space-y-5">
                      {quoteSection && quoteSection.type === "quote" && (
                        <div className="space-y-3 border-b border-[var(--ws-border-subtle)] pb-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[var(--accent-text)]">
                              Kutipan / Ayat Pembuka
                            </p>
                            <label className="inline-flex items-center gap-2 text-xs text-[var(--ws-text-secondary)] cursor-pointer">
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
                                className="h-4 w-4 accent-[var(--ws-primary)]"
                              />
                              Tampilkan
                            </label>
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                              <label
                                htmlFor="b-quote-text"
                                className="text-xs font-semibold text-[var(--ws-text)]"
                              >
                                Teks Kutipan
                              </label>
                              {canEdit && onOpenContentLibrary && (
                                <button
                                  type="button"
                                  onClick={() => onOpenContentLibrary("scripture")}
                                  className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[32px] px-2.5 rounded-lg text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--ws-soft)] transition-colors"
                                >
                                  <BookOpen size={13} aria-hidden="true" />
                                  Pilih ayat / doa
                                </button>
                              )}
                            </div>
                            <textarea
                              id="b-quote-text"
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
                              className="ws-input !text-base sm:!text-sm resize-none"
                            />
                          </div>
                          <div>
                            <FieldLabel htmlFor="b-quote-trans">Terjemahan / Sumber</FieldLabel>
                            <textarea
                              id="b-quote-trans"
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
                              className="ws-input !text-base sm:!text-sm resize-none"
                            />
                          </div>
                        </div>
                      )}

                      {closingSection && closingSection.type === "closing" && (
                        <div className="space-y-3.5">
                          <p className="text-xs font-semibold text-[var(--accent-text)]">
                            Pesan Penutup
                          </p>
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                              <label
                                htmlFor="b-closing-msg"
                                className="text-xs font-semibold text-[var(--ws-text)]"
                              >
                                Ucapan Terima Kasih
                              </label>
                              {canEdit && onOpenContentLibrary && (
                                <button
                                  type="button"
                                  onClick={() => onOpenContentLibrary("closing")}
                                  className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[32px] px-2.5 rounded-lg text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--ws-soft)] transition-colors"
                                >
                                  <BookOpen size={13} aria-hidden="true" />
                                  Pilih penutup
                                </button>
                              )}
                            </div>
                            <textarea
                              id="b-closing-msg"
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
                              className="ws-input !text-base sm:!text-sm resize-none"
                            />
                          </div>
                          <div className="grid gap-3.5 sm:grid-cols-2">
                            <div>
                              <FieldLabel htmlFor="b-closing-sig">Tanda Tangan Pasangan</FieldLabel>
                              <input
                                id="b-closing-sig"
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
                                className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                              />
                            </div>
                            <div>
                              <FieldLabel htmlFor="b-closing-fam">Catatan Keluarga</FieldLabel>
                              <input
                                id="b-closing-fam"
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
                                className="ws-input !min-h-[44px] !text-base sm:!text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      )}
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
