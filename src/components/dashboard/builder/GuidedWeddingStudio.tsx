"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Crop,
  Gift,
  Heart,
  ImagePlus,
  Layers,
  MapPin,
  MessageSquareHeart,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import type {
  EventItemData,
  GiftMethodData,
  InvitationDocumentV1,
  InvitationSectionType,
  StoryItemData,
} from "@/src/modules/invitations/schema";
import { createDefaultSection } from "@/src/modules/editor/document-ops";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import {
  CONTENT_LIBRARY_ENTRIES,
  COPY_PACKS,
  applyContentEntryToDocument,
  applyCopyPackToDocument,
  type ContentCategoryId,
  type ContentLibraryEntry,
  type CopyPack,
} from "@/src/modules/content-library/catalog";
import type { PhotoEditorTarget } from "./PhotoEditorModal";
import {
  formatIndonesianDayName,
  formatIndonesianDisplayDate,
  getFormSectionStatus,
  initialFromName,
  isFormSectionComplete,
  type FormSectionKey,
} from "./builder-helpers";
import {
  EVENT_PRESET_TEMPLATES,
  GIFT_METHOD_PRESETS,
  PARENT_LABEL_OPTIONS,
  RSVP_DEADLINE_PRESETS,
  STORY_MILESTONE_PRESETS,
  TIME_SLOT_PRESETS,
  buildCoupleDisplayFormatOptions,
  createEventItemFromPreset,
  createGiftMethodFromPreset,
  createStoryItemFromPreset,
} from "./guided-helpers";
import {
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierWreathMedallion,
} from "@/src/components/atelier/AtelierOrnaments";

export type GuidedCardKey =
  | "couple"
  | "parents"
  | "events"
  | "closing"
  | "photos"
  | "story"
  | "gift";

interface GuidedWeddingStudioProps {
  doc: InvitationDocumentV1;
  canEdit: boolean;
  activeSection: FormSectionKey;
  onChangeSection: (key: FormSectionKey) => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenContentLibrary: (category: ContentCategoryId | "all", tab?: "entries" | "packs") => void;
  onOpenPhotoEditor: (target: PhotoEditorTarget) => void;
  onOpenPhotosStep: () => void;
  hidePhotosCard?: boolean;
}

const GUIDED_CARDS: ReadonlyArray<{
  key: GuidedCardKey;
  label: string;
  optional?: boolean;
  sectionKey: FormSectionKey;
  Icon: typeof Heart;
}> = [
  { key: "couple", label: "Mempelai", sectionKey: "couple", Icon: Heart },
  { key: "parents", label: "Orang Tua", sectionKey: "parents", Icon: Users },
  { key: "events", label: "Acara", sectionKey: "events", Icon: CalendarDays },
  { key: "closing", label: "Kata-kata", sectionKey: "closing", Icon: BookOpen },
  { key: "photos", label: "Foto", optional: true, sectionKey: "couple", Icon: ImagePlus },
  { key: "story", label: "Cerita", optional: true, sectionKey: "story", Icon: Sparkles },
  { key: "gift", label: "RSVP & Hadiah", optional: true, sectionKey: "gift", Icon: Gift },
];

type WordsTab = "scripture" | "prayer" | "closing" | "packs";

function GuidedParentsInputs({
  side,
  person,
  canEdit,
  onUpdateDocument,
}: {
  side: "bride" | "groom";
  person: InvitationDocumentV1["couple"]["bride"];
  canEdit: boolean;
  onUpdateDocument: GuidedWeddingStudioProps["onUpdateDocument"];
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
    <div className="space-y-3">
      <div>
        <label
          htmlFor={`g-${side}-father`}
          className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
        >
          Nama Ayah
        </label>
        <input
          id={`g-${side}-father`}
          type="text"
          disabled={!canEdit}
          value={fatherVal}
          placeholder="Contoh: Bp. Budi Santoso"
          onChange={(e) => updateSlots(e.target.value, motherVal, `guided:${side}:father`)}
          className="ws-input !text-base sm:!text-sm"
        />
      </div>
      <div>
        <label
          htmlFor={`g-${side}-mother`}
          className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
        >
          Nama Ibu
        </label>
        <input
          id={`g-${side}-mother`}
          type="text"
          disabled={!canEdit}
          value={motherVal}
          placeholder="Contoh: Ibu Siti Aminah"
          onChange={(e) => updateSlots(fatherVal, e.target.value, `guided:${side}:mother`)}
          className="ws-input !text-base sm:!text-sm"
        />
      </div>
    </div>
  );
}

export function GuidedWeddingStudio({
  doc,
  canEdit,
  activeSection,
  onChangeSection,
  onUpdateDocument,
  onOpenContentLibrary,
  onOpenPhotoEditor,
  onOpenPhotosStep,
  hidePhotosCard = false,
}: GuidedWeddingStudioProps) {
  const [localPhotosActive, setLocalPhotosActive] = useState(false);
  const [showCoupleExtras, setShowCoupleExtras] = useState(false);
  const [showCustomPairInput, setShowCustomPairInput] = useState(false);
  const [showCustomDateText, setShowCustomDateText] = useState(false);
  const [openMapsIds, setOpenMapsIds] = useState<Set<string>>(() => new Set());
  const [wordsTab, setWordsTab] = useState<WordsTab>("scripture");
  const [showCustomWordsEditor, setShowCustomWordsEditor] = useState(false);
  const [showRsvpWa, setShowRsvpWa] = useState(false);
  const [confirmPack, setConfirmPack] = useState<CopyPack | null>(null);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);
  const [confirmDeleteStoryId, setConfirmDeleteStoryId] = useState<string | null>(null);
  const [confirmDeleteGiftId, setConfirmDeleteGiftId] = useState<string | null>(null);

  const visibleCards = hidePhotosCard
    ? GUIDED_CARDS.filter((c) => c.key !== "photos")
    : GUIDED_CARDS;

  const activeCardKey: GuidedCardKey =
    localPhotosActive && !hidePhotosCard
      ? "photos"
      : activeSection === "rsvp"
        ? "gift"
        : activeSection;

  const activeCardIndex = Math.max(
    0,
    visibleCards.findIndex((c) => c.key === activeCardKey)
  );
  const activeCard = visibleCards[activeCardIndex] ?? visibleCards[0]!;
  const prevCard = activeCardIndex > 0 ? visibleCards[activeCardIndex - 1] : null;
  const nextCard =
    activeCardIndex < visibleCards.length - 1 ? visibleCards[activeCardIndex + 1] : null;

  const selectCard = (key: GuidedCardKey) => {
    if (key === "photos" && !hidePhotosCard) {
      setLocalPhotosActive(true);
      return;
    }
    setLocalPhotosActive(false);
    const meta = visibleCards.find((c) => c.key === key);
    if (meta) onChangeSection(meta.sectionKey);
  };

  const quoteSection = doc.sections.find((s) => s.type === "quote");
  const eventsSection = doc.sections.find((s) => s.type === "events");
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
      if (closingIdx >= 0) nextSections.splice(closingIdx, 0, created);
      else nextSections.push(created);
      return { ...d, sections: nextSections };
    });
  };

  const toggleSectionVisibilityById = (id: string, visible: boolean) => {
    onUpdateDocument((d) => ({
      ...d,
      sections: d.sections.map((s) => (s.id === id ? { ...s, visible } : s)),
    }));
  };

  const updateEventsItems = (
    nextItems: EventItemData[],
    coalesceKey?: string,
    forceVisible = false
  ) => {
    onUpdateDocument(
      (d) => {
        const existing = d.sections.find((s) => s.type === "events");
        if (!existing) {
          const created = createDefaultSection("events", d);
          if (created.type === "events") {
            created.props.items = nextItems;
            created.visible = true;
          }
          const closingIdx = d.sections.findIndex((s) => s.type === "closing");
          const nextSections = [...d.sections];
          if (closingIdx >= 0) nextSections.splice(closingIdx, 0, created);
          else nextSections.push(created);
          return { ...d, sections: nextSections };
        }
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === existing.id && s.type === "events"
              ? {
                  ...s,
                  visible: forceVisible ? true : s.visible,
                  props: { ...s.props, items: nextItems },
                }
              : s
          ),
        };
      },
      coalesceKey
    );
  };

  const updateStoryItems = (
    nextItems: StoryItemData[],
    coalesceKey?: string,
    forceVisible = false
  ) => {
    onUpdateDocument(
      (d) => {
        const existing = d.sections.find((s) => s.type === "story");
        if (!existing) {
          const created = createDefaultSection("story", d);
          if (created.type === "story") {
            created.props.items = nextItems;
            created.visible = true;
          }
          const closingIdx = d.sections.findIndex((s) => s.type === "closing");
          const nextSections = [...d.sections];
          if (closingIdx >= 0) nextSections.splice(closingIdx, 0, created);
          else nextSections.push(created);
          return { ...d, sections: nextSections };
        }
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === existing.id && s.type === "story"
              ? {
                  ...s,
                  visible: forceVisible ? true : s.visible,
                  props: { ...s.props, items: nextItems },
                }
              : s
          ),
        };
      },
      coalesceKey
    );
  };

  const updateGiftMethods = (
    nextMethods: GiftMethodData[],
    coalesceKey?: string,
    forceVisible = false
  ) => {
    onUpdateDocument(
      (d) => {
        const existing = d.sections.find((s) => s.type === "digital_gift");
        if (!existing) {
          const created = createDefaultSection("digital_gift", d);
          if (created.type === "digital_gift") {
            created.props.methods = nextMethods;
            created.visible = true;
          }
          const closingIdx = d.sections.findIndex((s) => s.type === "closing");
          const nextSections = [...d.sections];
          if (closingIdx >= 0) nextSections.splice(closingIdx, 0, created);
          else nextSections.push(created);
          return { ...d, sections: nextSections };
        }
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === existing.id && s.type === "digital_gift"
              ? {
                  ...s,
                  visible: forceVisible ? true : s.visible,
                  props: { ...s.props, methods: nextMethods },
                }
              : s
          ),
        };
      },
      coalesceKey
    );
  };

  const isCardDone = (key: GuidedCardKey): boolean => {
    if (key === "photos") {
      return Boolean(
        doc.cover.image.trim() ||
          doc.couple.bride.photo.trim() ||
          doc.couple.groom.photo.trim()
      );
    }
    if (key === "gift") {
      return (
        isFormSectionComplete(doc, "gift") || isFormSectionComplete(doc, "rsvp")
      );
    }
    return isFormSectionComplete(doc, key);
  };

  const coreKeys: FormSectionKey[] = ["couple", "parents", "events", "closing"];
  const coreCompleted = coreKeys.filter((k) => isFormSectionComplete(doc, k)).length;
  const displayPairOptions = useMemo(
    () =>
      buildCoupleDisplayFormatOptions(
        doc.couple.bride.shortName,
        doc.couple.bride.fullName,
        doc.couple.groom.shortName,
        doc.couple.groom.fullName
      ),
    [
      doc.couple.bride.shortName,
      doc.couple.bride.fullName,
      doc.couple.groom.shortName,
      doc.couple.groom.fullName,
    ]
  );

  const inlineEntries = useMemo(() => {
    if (wordsTab === "scripture") {
      return CONTENT_LIBRARY_ENTRIES.filter(
        (e) => e.category === "scripture" || e.category === "quote"
      );
    }
    if (wordsTab === "prayer") {
      return CONTENT_LIBRARY_ENTRIES.filter(
        (e) => e.category === "prayer" || e.category === "opening"
      );
    }
    if (wordsTab === "closing") {
      return CONTENT_LIBRARY_ENTRIES.filter(
        (e) => e.category === "closing" || e.category === "thanks"
      );
    }
    return [];
  }, [wordsTab]);

  const currentQuoteText = quoteSection?.type === "quote" ? quoteSection.props.text.trim() : "";
  const currentClosingText =
    closingSection?.type === "closing" ? closingSection.props.message.trim() : "";
  const hasExistingCopy = Boolean(currentQuoteText || currentClosingText);

  const handleApplyInlineEntry = (entry: ContentLibraryEntry) => {
    if (!canEdit) return;
    const target =
      entry.category === "closing" || entry.category === "thanks"
        ? "closingMessage"
        : entry.category === "event_intro"
          ? "eventIntro"
          : "openingQuote";
    onUpdateDocument((prev) =>
      applyContentEntryToDocument(prev, target, {
        text: entry.text,
        source: entry.source,
      })
    );
  };

  const handleApplyInlinePack = (pack: CopyPack) => {
    if (!canEdit) return;
    if (hasExistingCopy && confirmPack?.id !== pack.id) {
      setConfirmPack(pack);
      return;
    }
    onUpdateDocument((prev) => applyCopyPackToDocument(prev, pack));
    setConfirmPack(null);
  };

  const formattedWeddingDate = doc.wedding.date
    ? formatIndonesianDisplayDate(doc.wedding.date)
    : "Belum dipilih";
  const formattedWeddingDay = doc.wedding.date
    ? formatIndonesianDayName(doc.wedding.date)
    : "";

  const pairPreview =
    doc.couple.displayPair.trim() ||
    [doc.couple.bride.shortName.trim(), doc.couple.groom.shortName.trim()]
      .filter(Boolean)
      .join(" & ") ||
    "Rina & Bagas";

  const eventIntroEntries = CONTENT_LIBRARY_ENTRIES.filter(
    (e) => e.category === "event_intro"
  ).slice(0, 3);

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Compact Flexible Navigation Strip + Core Progress */}
      <div className="space-y-1.5 sm:space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--ws-text-secondary)]">
          <span className="truncate">
            Inti selesai:{" "}
            <span className="font-semibold text-[var(--ws-text)] tabular-nums">
              {coreCompleted}/{coreKeys.length}
            </span>
          </span>
          <span className="text-[var(--ws-text-muted)] shrink-0">
            <span className="hidden sm:inline">Bebas loncat atau lewati bagian opsional</span>
            <span className="sm:hidden">Bebas dilewati</span>
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Bagian undangan"
          className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible pb-1 no-scrollbar"
        >
          {visibleCards.map((card) => {
            const active = activeCardKey === card.key;
            const done = isCardDone(card.key);
            const Icon = card.Icon;
            return (
              <button
                key={card.key}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`guided-tab-${card.key}`}
                onClick={() => selectCard(card.key)}
                className={`min-h-[44px] sm:min-h-[42px] px-4 rounded-full border inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? "bg-[#5c1f24] border-[#5c1f24] text-[#fffaf2] shadow-[0_6px_16px_-10px_rgba(92,31,36,0.65)] ring-1 ring-[#e8c67c]/45"
                    : done
                      ? "bg-[#f2f6f3] border-[#b7cdbf] text-[#193229] hover:bg-[#e8f0eb]"
                      : "bg-[#fffcf6] border-[#d6c2a5] text-[var(--ws-text-secondary)] hover:bg-[#f7efe1] hover:text-[var(--ws-text)]"
                }`}
              >
                {done && !active ? (
                  <Check size={13} className="text-[#193229] shrink-0" aria-hidden="true" />
                ) : (
                  <Icon size={13} aria-hidden="true" className="shrink-0" />
                )}
                <span>{card.label}</span>
                {card.optional && !done && (
                  <span className={active ? "text-[#f8e7c5]/85" : "text-[var(--ws-text-muted)]"}>
                    · opsional
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Guided Card */}
      <section
        id={`builder-section-${activeCard.sectionKey}`}
        data-testid={`builder-section-${activeCard.sectionKey}`}
        className="ws-folio-panel relative overflow-hidden p-4 sm:p-7 space-y-5 sm:space-y-6"
      >
        <AtelierPaperWash variant="vellum" className="opacity-[0.18] mix-blend-multiply" />
        <AtelierCornerOrnament
          variant="deco"
          position="tr"
          className="w-16 sm:w-20 opacity-[0.14] pointer-events-none"
        />

        {/* 1. MEMPELAI */}
        {activeCardKey === "couple" && (
          <div className="relative z-10 space-y-4 sm:space-y-6">
            <div className="space-y-1.5">
              <p className="ws-kicker text-[var(--accent-text)]">Langkah Mempelai</p>
              <h3 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ws-text)] tracking-[-0.02em] leading-tight">
                Siapa yang akan menikah?
              </h3>
              <p className="hidden sm:block text-sm text-[var(--ws-text-secondary)]">
                Cukup isi nama kedua mempelai dan tanggal acara. Hasil sampul langsung terlihat di bawah.
              </p>
              <AtelierDivider variant="filigree" className="max-w-[140px] opacity-55 -my-1" />
            </div>

            {/* Compact Live Miniature Cover Preview */}
            <div className="rounded-[18px] border border-[#d6c2a5] bg-[#fffcf6] p-3.5 sm:p-5 flex items-center gap-3.5 sm:gap-5 shadow-[0_12px_28px_-22px_rgba(38,24,18,0.4)]">
              <div className="h-16 w-14 sm:h-24 sm:w-20 rounded-[14px] overflow-hidden bg-[#f4ebdc] border-2 border-[#fffdf9] kn-print-shadow shrink-0 flex items-center justify-center">
                {doc.cover.image.trim() ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolvePreviewImageUrl(doc.cover.image, 384)}
                    alt="Pratinjau foto sampul"
                    className="h-full w-full object-cover"
                    style={{ objectPosition: doc.cover.mediaStyle?.objectPosition ?? "50% 25%" }}
                  />
                ) : (
                  <AtelierWreathMedallion variant="crest" className="w-11 opacity-55" />
                )}
              </div>
              <div className="text-left min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                <p className="ws-kicker leading-tight">
                  Pratinjau cepat sampul
                </p>
                <p className="font-display italic text-2xl sm:text-3xl text-[var(--ws-text)] leading-tight truncate">
                  {pairPreview}
                </p>
                <p className="text-xs text-[var(--ws-text-secondary)] truncate">
                  {formattedWeddingDay ? `${formattedWeddingDay}, ` : ""}
                  {doc.wedding.displayDate.trim() || formattedWeddingDate}
                </p>
              </div>
            </div>

            {/* Two side-by-side conversational cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              {(["bride", "groom"] as const).map((side) => {
                const person = doc.couple[side];
                const label = side === "bride" ? "Mempelai Wanita" : "Mempelai Pria";
                const phShort = side === "bride" ? "Rina" : "Bagas";
                const phFull =
                  side === "bride" ? "Rina Wulandari, S.Ds." : "Bagas Pratama, S.T.";
                return (
                  <div
                    key={side}
                    className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 sm:p-5 space-y-3"
                  >
                    <p className="ws-kicker text-[var(--accent-text)]">{label}</p>
                    <div>
                      <label
                        htmlFor={`g-${side}-short`}
                        className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                      >
                        Nama panggilan
                      </label>
                      <input
                        id={`g-${side}-short`}
                        type="text"
                        disabled={!canEdit}
                        value={person.shortName}
                        placeholder={phShort}
                        onChange={(e) => {
                          const val = e.target.value;
                          onUpdateDocument(
                            (d) => {
                              const nextBride =
                                side === "bride" ? val : d.couple.bride.shortName;
                              const nextGroom =
                                side === "groom" ? val : d.couple.groom.shortName;
                              const autoPair =
                                nextBride.trim() && nextGroom.trim()
                                  ? `${nextBride.trim()} & ${nextGroom.trim()}`
                                  : d.couple.displayPair;
                              return {
                                ...d,
                                couple: {
                                  ...d.couple,
                                  displayPair: d.couple.displayPair.trim()
                                    ? d.couple.displayPair
                                    : autoPair,
                                  [side]: {
                                    ...d.couple[side],
                                    shortName: val,
                                    displayName: val,
                                    monogramInitial: initialFromName(val, ""),
                                  },
                                },
                              };
                            },
                            `guided:${side}:short`
                          );
                        }}
                        className="ws-input !text-base sm:!text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`g-${side}-full`}
                        className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                      >
                        Nama lengkap (boleh dengan gelar)
                      </label>
                      <input
                        id={`g-${side}-full`}
                        type="text"
                        disabled={!canEdit}
                        value={person.fullName}
                        placeholder={phFull}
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
                            `guided:${side}:full`
                          )
                        }
                        className="ws-input !text-base sm:!text-sm"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Visual Display Format Picker */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--ws-text)]">
                  Pilih format nama di sampul
                </p>
                <button
                  type="button"
                  onClick={() => setShowCustomPairInput((v) => !v)}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[36px]"
                >
                  {showCustomPairInput ? "Sembunyikan input bebas" : "Tulis sendiri"}
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {displayPairOptions.map((opt) => {
                  const selected = doc.couple.displayPair.trim() === opt.preview;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!canEdit}
                      aria-pressed={selected}
                      onClick={() =>
                        onUpdateDocument((d) => ({
                          ...d,
                          meta: {
                            ...d.meta,
                            title:
                              !d.meta.title.trim() || d.meta.title === "Undangan Pernikahan"
                                ? `${opt.preview} Wedding`
                                : d.meta.title,
                          },
                          couple: { ...d.couple, displayPair: opt.preview },
                        }))
                      }
                      className={`min-h-[68px] rounded-xl border px-3.5 py-3 text-left transition-colors ${
                        selected
                          ? "border-[var(--ws-primary)] bg-[var(--ws-soft)] ring-1 ring-[var(--ws-primary)]"
                          : "border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-canvas)]"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--ws-text-muted)]">
                          {opt.label}
                        </span>
                        {selected && <Check size={14} className="text-[var(--ws-primary)]" />}
                      </span>
                      <span className="block font-editorial-specimen text-xl text-[var(--ws-text)] mt-0.5 truncate">
                        {opt.preview}
                      </span>
                    </button>
                  );
                })}
              </div>
              {showCustomPairInput && (
                <input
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
                      "guided:couple:pair"
                    )
                  }
                  className="ws-input !text-base sm:!text-sm"
                />
              )}
            </div>

            {/* Wedding Date */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--ws-border-subtle)]">
              <p className="text-sm font-semibold text-[var(--ws-text)]">
                Kapan hari bahagia kalian?
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  id="g-wedding-date"
                  type="date"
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
                  className="ws-input w-full max-w-full min-w-0 !text-base sm:!text-sm sm:max-w-[240px]"
                />
                <div className="flex-1 rounded-xl bg-[var(--ws-soft)] px-3.5 py-2.5 text-xs text-[var(--ws-text-secondary)]">
                  Tampil di undangan:{" "}
                  <span className="font-semibold text-[var(--ws-text)]">
                    {formattedWeddingDay ? `${formattedWeddingDay}, ` : ""}
                    {doc.wedding.displayDate.trim() || formattedWeddingDate}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomDateText((v) => !v)}
                className="text-xs font-medium text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] min-h-[44px] sm:min-h-[34px]"
              >
                {showCustomDateText ? "Tutup ubah teks tanggal" : "Ingin ubah tulisan tanggal?"}
              </button>
              {showCustomDateText && (
                <input
                  type="text"
                  disabled={!canEdit}
                  value={doc.wedding.displayDate}
                  placeholder="Mis. Sabtu, 20 Juni 2027"
                  onChange={(e) =>
                    onUpdateDocument(
                      (d) => ({
                        ...d,
                        wedding: { ...d.wedding, displayDate: e.target.value },
                      }),
                      "guided:wedding:displayDate"
                    )
                  }
                  className="ws-input !text-base sm:!text-sm"
                />
              )}
            </div>

            {/* Optional Extra Details */}
            <div className="border-t border-[var(--ws-border-subtle)] pt-3">
              <button
                type="button"
                aria-expanded={showCoupleExtras}
                onClick={() => setShowCoupleExtras((v) => !v)}
                className="w-full min-h-[44px] sm:min-h-[42px] flex items-center justify-between text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
              >
                <span>Pengaturan tambahan (judul tautan WhatsApp, inisial &amp; Instagram)</span>
                {showCoupleExtras ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {showCoupleExtras && (
                <div className="pt-3 space-y-4">
                  <div>
                    <label
                      htmlFor="g-meta-title"
                      className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                    >
                      Judul Undangan (saat dibagikan di WhatsApp)
                    </label>
                    <input
                      id="g-meta-title"
                      type="text"
                      disabled={!canEdit}
                      value={doc.meta.title}
                      placeholder="Mis. Rina & Bagas Wedding"
                      onChange={(e) =>
                        onUpdateDocument(
                          (d) => ({ ...d, meta: { ...d.meta, title: e.target.value } }),
                          "guided:meta:title"
                        )
                      }
                      className="ws-input !text-base sm:!text-sm"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(["bride", "groom"] as const).map((side) => {
                      const person = doc.couple[side];
                      return (
                        <div key={side} className="space-y-2">
                          <p className="text-xs font-semibold text-[var(--ws-text)]">
                            {side === "bride" ? "Mempelai Wanita" : "Mempelai Pria"}
                          </p>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={2}
                              aria-label={`Inisial ${side}`}
                              disabled={!canEdit}
                              value={person.monogramInitial}
                              placeholder="R"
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
                                  `guided:${side}:init`
                                )
                              }
                              className="ws-input !w-16 text-center uppercase !text-base sm:!text-sm"
                            />
                            <input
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
                                        socialLinks: val ? { instagram: val } : undefined,
                                      },
                                    },
                                  }),
                                  `guided:${side}:ig`
                                );
                              }}
                              className="ws-input flex-1 !text-base sm:!text-sm"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. ORANG TUA */}
        {activeCardKey === "parents" && (
          <div className="relative z-10 space-y-6">
            <div className="space-y-1.5">
              <p className="ws-kicker text-[var(--accent-text)]">Keluarga Besar</p>
              <h3 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ws-text)] tracking-[-0.02em] leading-tight">
                Siapa nama orang tua kedua mempelai?
              </h3>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                Pilih sapaan anak dengan satu ketukan, lalu tulis nama ayah dan ibu.
              </p>
              <AtelierDivider variant="filigree" className="max-w-[140px] opacity-55 -my-1" />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {(["bride", "groom"] as const).map((side) => {
                const person = doc.couple[side];
                const label =
                  side === "bride"
                    ? `Orang Tua ${person.shortName || "Mempelai Wanita"}`
                    : `Orang Tua ${person.shortName || "Mempelai Pria"}`;
                const chips = PARENT_LABEL_OPTIONS[side];
                const previewParentText =
                  person.parents.length > 0
                    ? `${person.parentLabel || chips[0]} ${person.parents.join(" & ")}`
                    : `${person.parentLabel || chips[0]} (nama ayah & ibu)`;

                return (
                  <div
                    key={side}
                    className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 sm:p-5 space-y-4"
                  >
                    <p className="ws-kicker text-[var(--accent-text)]">{label}</p>

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
                        Pilih keterangan anak
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {chips.map((chip) => {
                          const selected = person.parentLabel.trim() === chip;
                          return (
                            <button
                              key={chip}
                              type="button"
                              disabled={!canEdit}
                              aria-pressed={selected}
                              onClick={() =>
                                onUpdateDocument((d) => ({
                                  ...d,
                                  couple: {
                                    ...d.couple,
                                    [side]: { ...d.couple[side], parentLabel: chip },
                                  },
                                }))
                              }
                              className={`min-h-[44px] sm:min-h-[36px] px-3.5 rounded-full border text-xs font-medium transition-colors ${
                                selected
                                  ? "border-[#5c1f24] bg-[#5c1f24] text-[#fffaf2]"
                                  : "border-[#d8c6ae] bg-[#faf4ea] text-[var(--ws-text-secondary)] hover:bg-[#f2e8d8]"
                              }`}
                            >
                              {chip}
                            </button>
                          );
                        })}
                      </div>
                      <details
                        open={
                          Boolean(person.parentLabel.trim()) &&
                          !(chips as readonly string[]).includes(person.parentLabel.trim())
                        }
                        className="pt-1"
                      >
                        <summary className="cursor-pointer text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[32px] flex items-center">
                          Tulis keterangan anak sendiri (pengaturan lanjutan)
                        </summary>
                        <div className="pt-2">
                          <label
                            htmlFor={`g-${side}-parent-label`}
                            className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                          >
                            Keterangan Anak
                          </label>
                          <input
                            id={`g-${side}-parent-label`}
                            type="text"
                            disabled={!canEdit}
                            value={person.parentLabel}
                            placeholder={chips[0]}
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
                                `guided:${side}:parentLabel`
                              )
                            }
                            className="ws-input !text-base sm:!text-sm"
                          />
                        </div>
                      </details>
                    </div>

                    <GuidedParentsInputs
                      side={side}
                      person={person}
                      canEdit={canEdit}
                      onUpdateDocument={onUpdateDocument}
                    />

                    <div className="rounded-xl bg-[var(--ws-soft)] px-3.5 py-2.5 text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                      <span className="text-[var(--ws-text-muted)] block text-xs">
                        Akan tertulis seperti ini:
                      </span>
                      <span className="font-medium text-[var(--ws-text)]">{previewParentText}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. ACARA */}
        {activeCardKey === "events" && (
          <div className="relative z-10 space-y-6">
            <div className="space-y-1.5">
              <p className="ws-kicker text-[var(--accent-text)]">Rangkaian Hari H</p>
              <h3 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ws-text)] tracking-[-0.02em] leading-tight">
                Acara apa yang ingin Anda tampilkan?
              </h3>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                Ketuk kartu acara untuk menambah jadwal dengan cepat, lalu lengkapi tempatnya.
              </p>
              <AtelierDivider variant="filigree" className="max-w-[140px] opacity-55 -my-1" />
            </div>

            {/* Visual Event Preset Cards */}
            {eventsSection?.type === "events" && (
              <label className="rounded-[14px] flex items-center justify-between gap-3 border border-[#dcc8ad] bg-[#fffcf6] px-4 py-3 cursor-pointer min-h-[44px]">
                <span className="text-xs font-semibold text-[var(--ws-text)]">
                  Tampilkan jadwal acara di undangan
                </span>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={eventsSection.visible}
                  onChange={(e) => toggleSectionVisibilityById(eventsSection.id, e.target.checked)}
                  className="h-4 w-4 accent-[#5c1f24] shrink-0"
                />
              </label>
            )}

            {canEdit && (
              <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4">
                {EVENT_PRESET_TEMPLATES.map((preset) => {
                  const alreadyAdded =
                    eventsSection?.type === "events" &&
                    eventsSection.props.items.some(
                      (ev) => ev.title.trim().toLowerCase() === preset.defaultTitle.toLowerCase()
                    );
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const existing =
                          eventsSection?.type === "events" ? eventsSection.props.items : [];
                        if (existing.length >= 6) return;
                        const item = createEventItemFromPreset(
                          preset,
                          doc.wedding.date || "2027-06-20",
                          String(Date.now()).slice(-5)
                        );
                        updateEventsItems([...existing, item], undefined, true);
                      }}
                      className={`min-h-[84px] rounded-[14px] border p-3.5 text-left transition-all flex flex-col justify-between ${
                        alreadyAdded
                          ? "border-[#c7a158]/60 bg-[#fcf5e8]"
                          : "border-[#dcc8ad] bg-[#fffcf6] hover:border-[#5c1f24]/50 hover:bg-[#f7efe1]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-[var(--ws-text)]">
                          {preset.title}
                        </span>
                        <Plus size={14} className="text-[var(--accent-text)] shrink-0" />
                      </div>
                      <span className="text-xs text-[var(--ws-text-muted)] leading-snug mt-1">
                        {alreadyAdded ? "Ditambahkan · ketuk untuk tambah lagi" : preset.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Active Events List */}
            {eventsSection?.type === "events" && eventsSection.props.items.length > 0 ? (
              <div className="space-y-4">
                {eventsSection.props.items.map((item, idx) => {
                  const mapsExpanded = openMapsIds.has(item.id) || Boolean(item.mapsUrl.trim());
                  const primaryTime = item.times[0]?.value ?? "";
                  return (
                    <div
                      key={item.id}
                      className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--ws-text-muted)]">Acara {idx + 1}</p>
                          <p className="text-base font-semibold text-[var(--ws-text)] truncate">
                            {item.title || "Acara Baru"}
                          </p>
                        </div>
                        {canEdit &&
                          (confirmDeleteEventId === item.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  updateEventsItems(
                                    eventsSection.props.items.filter((_, i) => i !== idx)
                                  );
                                  setConfirmDeleteEventId(null);
                                }}
                                className="min-h-[44px] sm:min-h-[38px] px-3 rounded-lg bg-red-700 text-white text-xs font-medium"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteEventId(null)}
                                className="ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-3 !text-xs"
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
                                      [next[idx - 1], next[idx]] = [next[idx]!, next[idx - 1]!];
                                      updateEventsItems(next);
                                    }}
                                    className="min-h-[44px] sm:min-h-[40px] min-w-[44px] sm:min-w-[36px] rounded-lg inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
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
                                      [next[idx], next[idx + 1]] = [next[idx + 1]!, next[idx]!];
                                      updateEventsItems(next);
                                    }}
                                    className="min-h-[44px] sm:min-h-[40px] min-w-[44px] sm:min-w-[36px] rounded-lg inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
                                  >
                                    <ArrowDown size={14} />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteEventId(item.id)}
                                className="min-h-[44px] sm:min-h-[40px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs text-[var(--ws-text-muted)] hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 size={14} />
                                Hapus
                              </button>
                            </div>
                          ))}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`g-ev-${item.id}-title`}
                            className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                          >
                            Nama acara
                          </label>
                          <input
                            id={`g-ev-${item.id}-title`}
                            type="text"
                            disabled={!canEdit}
                            value={item.title}
                            placeholder="Akad Nikah / Resepsi"
                            onChange={(e) =>
                              updateEventsItems(
                                eventsSection.props.items.map((ev, i) =>
                                  i === idx ? { ...ev, title: e.target.value } : ev
                                ),
                                `guided:ev:${item.id}:title`
                              )
                            }
                            className="ws-input !text-base sm:!text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`g-ev-${item.id}-date`}
                            className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                          >
                            Tanggal acara
                          </label>
                          <input
                            id={`g-ev-${item.id}-date`}
                            type="date"
                            disabled={!canEdit}
                            value={item.dateISO}
                            onChange={(e) => {
                              const nextDate = e.target.value;
                              updateEventsItems(
                                eventsSection.props.items.map((ev, i) =>
                                  i === idx
                                    ? {
                                        ...ev,
                                        dateISO: nextDate,
                                        dayName: nextDate
                                          ? formatIndonesianDayName(nextDate) || ev.dayName
                                          : "",
                                      }
                                    : ev
                                )
                              );
                            }}
                            className="ws-input w-full max-w-full min-w-0 !text-base sm:!text-sm"
                          />
                        </div>
                      </div>

                      {/* Time Preset Chips */}
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
                          Pilih waktu cepat atau ubah manual
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {TIME_SLOT_PRESETS.map((slot) => {
                            const selected = primaryTime.trim() === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={!canEdit}
                                aria-pressed={selected}
                                onClick={() =>
                                  updateEventsItems(
                                    eventsSection.props.items.map((ev, i) => {
                                      if (i !== idx) return ev;
                                      const base = ev.times.length > 0 ? [...ev.times] : [{ label: ev.title || "Waktu", value: "" }];
                                      base[0] = { ...base[0]!, value: slot };
                                      return { ...ev, times: base };
                                    })
                                  )
                                }
                                className={`min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                                  selected
                                    ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                                    : "border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)]"
                                }`}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                        <input
                          type="text"
                          aria-label={`Waktu acara ${idx + 1}`}
                          disabled={!canEdit}
                          value={primaryTime}
                          placeholder="08:00 – 10:00 WIB"
                          onChange={(e) =>
                            updateEventsItems(
                              eventsSection.props.items.map((ev, i) => {
                                if (i !== idx) return ev;
                                const base = ev.times.length > 0 ? [...ev.times] : [{ label: ev.title || "Waktu", value: "" }];
                                base[0] = { ...base[0]!, value: e.target.value };
                                return { ...ev, times: base };
                              }),
                              `guided:ev:${item.id}:time`
                            )
                          }
                          className="ws-input !text-base sm:!text-sm"
                        />

                        <details
                          open={item.times.length > 1}
                          className="rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-3 py-2"
                        >
                          <summary className="cursor-pointer text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] min-h-[44px] sm:min-h-[32px] flex items-center">
                            Pengaturan lanjutan waktu (label &amp; sesi jam tambahan)
                          </summary>
                          <div className="pt-2.5 pb-1 space-y-2.5">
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
                                      `guided:ev:${item.id}:tl:${tIdx}`
                                    )
                                  }
                                  className="ws-input !min-h-[44px] sm:!min-h-[40px] !text-base sm:!text-xs"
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
                                        `guided:ev:${item.id}:tv:${tIdx}`
                                      )
                                    }
                                    className="ws-input flex-1 min-w-0 !min-h-[44px] sm:!min-h-[40px] !text-base sm:!text-xs"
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
                                                  times: ev.times.filter((_, si) => si !== tIdx),
                                                }
                                              : ev
                                          )
                                        )
                                      }
                                      className="min-h-[44px] sm:min-h-[40px] min-w-[44px] sm:min-w-[38px] rounded-lg shrink-0 inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-red-700"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                            {canEdit && item.times.length < 4 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEventsItems(
                                    eventsSection.props.items.map((ev, i) =>
                                      i === idx
                                        ? {
                                            ...ev,
                                            times: [...ev.times, { label: "", value: "" }],
                                          }
                                        : ev
                                    )
                                  )
                                }
                                className="text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[34px]"
                              >
                                + Tambah sesi jam
                              </button>
                            )}
                          </div>
                        </details>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor={`g-ev-${item.id}-venue`}
                            className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                          >
                            Nama tempat / gedung
                          </label>
                          <input
                            id={`g-ev-${item.id}-venue`}
                            type="text"
                            disabled={!canEdit}
                            value={item.venue}
                            placeholder="Contoh: Pendopo Taman Sari"
                            onChange={(e) =>
                              updateEventsItems(
                                eventsSection.props.items.map((ev, i) =>
                                  i === idx ? { ...ev, venue: e.target.value } : ev
                                ),
                                `guided:ev:${item.id}:venue`
                              )
                            }
                            className="ws-input !text-base sm:!text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`g-ev-${item.id}-addr`}
                            className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                          >
                            Alamat singkat
                          </label>
                          <input
                            id={`g-ev-${item.id}-addr`}
                            type="text"
                            disabled={!canEdit}
                            value={item.address}
                            placeholder="Jl. Merdeka No. 10, Bandung"
                            onChange={(e) =>
                              updateEventsItems(
                                eventsSection.props.items.map((ev, i) =>
                                  i === idx ? { ...ev, address: e.target.value } : ev
                                ),
                                `guided:ev:${item.id}:addr`
                              )
                            }
                            className="ws-input !text-base sm:!text-sm"
                          />
                        </div>

                        {mapsExpanded ? (
                          <div>
                            <label
                              htmlFor={`g-ev-${item.id}-maps`}
                              className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                            >
                              Tautan Google Maps (opsional)
                            </label>
                            <input
                              id={`g-ev-${item.id}-maps`}
                              type="url"
                              disabled={!canEdit}
                              value={item.mapsUrl}
                              placeholder="https://maps.google.com/..."
                              onChange={(e) =>
                                updateEventsItems(
                                  eventsSection.props.items.map((ev, i) =>
                                    i === idx ? { ...ev, mapsUrl: e.target.value } : ev
                                  ),
                                  `guided:ev:${item.id}:maps`
                                )
                              }
                              className="ws-input !text-base sm:!text-sm"
                            />
                          </div>
                        ) : (
                          canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMapsIds((prev) => {
                                  const next = new Set(prev);
                                  next.add(item.id);
                                  return next;
                                })
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[38px]"
                            >
                              <MapPin size={14} aria-hidden="true" />
                              + Tambah tautan Google Maps
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-[16px] border border-dashed border-[#d4bfa2] bg-[#fffcf6] p-6 text-center text-sm text-[var(--ws-text-secondary)]">
                Belum ada acara dipilih. Ketuk salah satu kartu di atas seperti{" "}
                <span className="font-semibold text-[var(--ws-text)]">Akad Nikah</span> atau{" "}
                <span className="font-semibold text-[var(--ws-text)]">Resepsi</span>.
              </div>
            )}

            {/* Contextual event intro snippet picker */}
            {canEdit && eventIntroEntries.length > 0 && (
              <div className="border-t border-[var(--ws-border-subtle)] pt-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--ws-text-secondary)]">
                    Kalimat pengantar acara (opsional)
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenContentLibrary("event_intro")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[34px]"
                  >
                    <BookOpen size={13} />
                    Lihat semua
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {eventIntroEntries.map((entry) => {
                    const currentEventSubtitle =
                      eventsSection?.type === "events"
                        ? ((eventsSection.props as { subtitle?: string }).subtitle ?? "")
                        : "";
                    const active = currentEventSubtitle.trim() === entry.text.trim();
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleApplyInlineEntry(entry)}
                        className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                          active
                            ? "border-[var(--ws-primary)] bg-[var(--ws-soft)]"
                            : "border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] hover:bg-[var(--ws-canvas)]"
                        }`}
                      >
                        <p className="font-semibold text-[var(--ws-text)]">{entry.title}</p>
                        <p className="text-[var(--ws-text-secondary)] line-clamp-2 mt-1 leading-relaxed">
                          &ldquo;{entry.text}&rdquo;
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. KATA-KATA & DOA (Contextual Content Library inline!) */}
        {activeCardKey === "closing" && (
          <div className="relative z-10 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="ws-kicker text-[var(--accent-text)]">Untaian Doa &amp; Salam</p>
                <h3 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ws-text)] tracking-[-0.02em] leading-tight">
                  Kata-kata seperti apa yang ingin disampaikan?
                </h3>
                <p className="text-sm text-[var(--ws-text-secondary)]">
                  Pilih dari kata-kata siap pakai di bawah, lalu sesuaikan seperlunya.
                </p>
                <AtelierDivider variant="filigree" className="max-w-[140px] opacity-55 -my-1" />
              </div>
              <button
                type="button"
                onClick={() => onOpenContentLibrary("all", "entries")}
                className="ws-btn-soft !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs !rounded-full shrink-0"
              >
                <BookOpen size={14} aria-hidden="true" />
                Semua Koleksi &amp; Favorit
              </button>
            </div>

            {/* Category sub-tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible pb-1 no-scrollbar">
              {(
                [
                  ["scripture", "Ayat & Kutipan"],
                  ["prayer", "Doa & Pembuka"],
                  ["closing", "Penutup & Terima Kasih"],
                  ["packs", "Paket Sekali Klik"],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  aria-pressed={wordsTab === tabId}
                  onClick={() => {
                    setWordsTab(tabId);
                    setConfirmPack(null);
                  }}
                  className={`min-h-[44px] sm:min-h-[40px] px-4 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    wordsTab === tabId
                      ? "bg-[#5c1f24] border-[#5c1f24] text-[#fffaf2]"
                      : "bg-[#fffcf6] border-[#d6c2a5] text-[var(--ws-text-secondary)] hover:bg-[#f7efe1]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Inline Visual Choice Cards */}
            {wordsTab !== "packs" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {inlineEntries.map((entry) => {
                  const isUsed =
                    entry.category === "closing" || entry.category === "thanks"
                      ? currentClosingText === entry.text.trim()
                      : currentQuoteText === entry.text.trim();
                  return (
                    <article
                      key={entry.id}
                      className={`rounded-[16px] border p-4 flex flex-col justify-between gap-3 transition-colors ${
                        isUsed
                          ? "border-[#5c1f24] bg-[#fcf5e8]"
                          : "border-[#dcc8ad] bg-[#fffcf6]"
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-[var(--ws-text)] leading-snug">
                            {entry.title}
                          </h4>
                          {isUsed && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)] shrink-0">
                              <Check size={13} />
                              Dipakai
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-[13px] text-[var(--ws-text-secondary)] leading-relaxed">
                          &ldquo;{entry.text}&rdquo;
                        </p>
                        {entry.source && (
                          <p className="text-xs text-[var(--ws-text-muted)] pt-0.5">
                            Sumber: <span className="font-medium">{entry.source}</span>
                            {entry.translationVersion ? ` · ${entry.translationVersion}` : ""}
                          </p>
                        )}
                      </div>
                      {canEdit && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleApplyInlineEntry(entry)}
                            className={
                              isUsed
                                ? "ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-3.5 !text-xs"
                                : "ws-btn-primary !min-h-[44px] sm:!min-h-[38px] !px-3.5 !text-xs"
                            }
                          >
                            {isUsed ? "Sedang dipakai" : "Gunakan ini"}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {confirmPack && (
                  <div className="rounded-[16px] border border-[#c7a158]/60 bg-[#fcf5e8] p-4 space-y-2.5">
                    <p className="text-sm font-semibold text-[var(--ws-text)]">
                      Gunakan paket &ldquo;{confirmPack.name}&rdquo;?
                    </p>
                    <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                      Tulisan pembukaan dan penutup akan diperbarui. Nama mempelai, tanggal, foto, dan daftar tamu tetap aman.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleApplyInlinePack(confirmPack)}
                        className="ws-btn-primary !min-h-[44px] sm:!min-h-[38px] !px-4 !text-xs"
                      >
                        Ya, terapkan
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmPack(null)}
                        className="ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-4 !text-xs"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  {COPY_PACKS.map((pack) => (
                    <article
                      key={pack.id}
                      className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <h4 className="text-base font-semibold text-[var(--ws-text)]">{pack.name}</h4>
                        <p className="text-xs font-medium text-[var(--accent-text)]">
                          {pack.tagline}
                        </p>
                        <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed line-clamp-2">
                          &ldquo;{pack.entries.openingQuote.text}&rdquo;
                        </p>
                      </div>
                      {canEdit && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleApplyInlinePack(pack)}
                            className="ws-btn-primary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs"
                          >
                            <Layers size={13} aria-hidden="true" />
                            Pakai paket ini
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Live Selected Copy Preview + Optional Manual Edit */}
            <div className="rounded-[16px] border border-[#dcc8ad] bg-[#f7efe1]/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--ws-text)]">
                  Tulisan yang tampil di undangan Anda
                </p>
                <button
                  type="button"
                  onClick={() => setShowCustomWordsEditor((v) => !v)}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[34px] inline-flex items-center"
                >
                  {showCustomWordsEditor ? "Sembunyikan editor" : "Sesuaikan tulisan sendiri"}
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl bg-[var(--ws-surface)] p-3 border border-[var(--ws-border-subtle)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[var(--ws-text-muted)]">Pembuka / Ayat</p>
                    {quoteSection?.type === "quote" && (
                      <label className="inline-flex items-center gap-1.5 text-xs text-[var(--ws-text-secondary)] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={quoteSection.visible}
                          onChange={(e) =>
                            toggleSectionVisibilityById(quoteSection.id, e.target.checked)
                          }
                          className="h-3.5 w-3.5 accent-[var(--ws-primary)]"
                        />
                        Tampilkan
                      </label>
                    )}
                  </div>
                  <p className="text-[var(--ws-text)] leading-relaxed line-clamp-3">
                    {currentQuoteText || "Belum dipilih · ketuk salah satu kartu di atas."}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--ws-surface)] p-3 border border-[var(--ws-border-subtle)] space-y-1">
                  <p className="text-xs font-medium text-[var(--ws-text-muted)]">Ucapan Penutup</p>
                  <p className="text-[var(--ws-text)] leading-relaxed line-clamp-3">
                    {currentClosingText || "Belum dipilih · pilih dari tab Penutup & Terima Kasih."}
                  </p>
                </div>
              </div>

              {showCustomWordsEditor && (
                <div className="pt-2 space-y-3 border-t border-[var(--ws-border-subtle)]">
                  {quoteSection?.type === "quote" && (
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor="g-quote-edit"
                          className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                        >
                          Ubah teks pembuka / ayat
                        </label>
                        <textarea
                          id="g-quote-edit"
                          rows={3}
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
                              "guided:quote:text"
                            )
                          }
                          className="ws-input !text-base sm:!text-sm resize-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="g-quote-trans"
                          className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                        >
                          Terjemahan / Sumber
                        </label>
                        <textarea
                          id="g-quote-trans"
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
                                        props: { ...s.props, translation: e.target.value },
                                      }
                                    : s
                                ),
                              }),
                              "guided:quote:trans"
                            )
                          }
                          className="ws-input !text-base sm:!text-sm resize-none"
                        />
                      </div>
                    </div>
                  )}
                  {closingSection?.type === "closing" && (
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor="g-closing-edit"
                          className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                        >
                          Ubah ucapan penutup
                        </label>
                        <textarea
                          id="g-closing-edit"
                          rows={3}
                          disabled={!canEdit}
                          value={closingSection.props.message}
                          onChange={(e) =>
                            onUpdateDocument(
                              (d) => ({
                                ...d,
                                sections: d.sections.map((s) =>
                                  s.id === closingSection.id && s.type === "closing"
                                    ? { ...s, props: { ...s.props, message: e.target.value } }
                                    : s
                                ),
                              }),
                              "guided:closing:msg"
                            )
                          }
                          className="ws-input !text-base sm:!text-sm resize-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
                          Tanda tangan pasangan
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {[pairPreview, "Kami yang berbahagia", "Beserta Keluarga Besar"].map(
                            (sig) => {
                              const active =
                                closingSection.props.signatureHeading.trim() === sig;
                              return (
                                <button
                                  key={sig}
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() =>
                                    onUpdateDocument((d) => ({
                                      ...d,
                                      sections: d.sections.map((s) =>
                                        s.id === closingSection.id && s.type === "closing"
                                          ? {
                                              ...s,
                                              props: { ...s.props, signatureHeading: sig },
                                            }
                                          : s
                                      ),
                                    }))
                                  }
                                  className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-lg border text-xs font-medium ${
                                    active
                                      ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                                      : "border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text-secondary)]"
                                  }`}
                                >
                                  {sig}
                                </button>
                              );
                            }
                          )}
                        </div>
                        <input
                          type="text"
                          aria-label="Tanda tangan pasangan"
                          disabled={!canEdit}
                          value={closingSection.props.signatureHeading}
                          placeholder={pairPreview}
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
                              "guided:closing:sig"
                            )
                          }
                          className="ws-input !text-base sm:!text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="g-closing-fam"
                          className="block text-xs font-medium text-[var(--ws-text-secondary)] mb-1"
                        >
                          Catatan Keluarga
                        </label>
                        <input
                          id="g-closing-fam"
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
                              "guided:closing:fam"
                            )
                          }
                          className="ws-input !text-base sm:!text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. FOTO (Inline Quick Bridge to Real Photo Editor!) */}
        {activeCardKey === "photos" && (
          <div className="relative z-10 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="ws-kicker text-[var(--accent-text)]">Potret Utama</p>
                <h3 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ws-text)] tracking-[-0.02em] leading-tight">
                  Tambahkan foto favorit kalian
                </h3>
                <p className="text-sm text-[var(--ws-text-secondary)]">
                  Foto sampul dan potret mempelai bisa langsung ditambah atau diganti di sini.
                </p>
                <AtelierDivider variant="filigree" className="max-w-[140px] opacity-55 -my-1" />
              </div>
              <button
                type="button"
                onClick={onOpenPhotosStep}
                className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs !rounded-full shrink-0"
              >
                Kelola Galeri Lengkap
              </button>
            </div>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
              {/* Cover */}
              <div className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-3.5 space-y-3">
                <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#f4ebdc] border border-[#e6d6be] flex items-center justify-center">
                  {doc.cover.image.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvePreviewImageUrl(doc.cover.image, 640)}
                      alt="Foto sampul undangan"
                      className="h-full w-full object-cover"
                      style={{ objectPosition: doc.cover.mediaStyle?.objectPosition ?? "50% 50%" }}
                    />
                  ) : (
                    <div className="text-center px-3 space-y-1.5">
                      <AtelierWreathMedallion variant="crest" className="w-14 mx-auto opacity-55" />
                      <p className="text-xs text-[var(--ws-text-muted)]">Belum ada foto</p>
                    </div>
                  )}
                </div>
                <p className="text-sm font-semibold text-[var(--ws-text)]">Foto Sampul</p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPhotoEditor({
                        id: "cover",
                        label: "Foto Sampul Pembuka",
                        description: "Tampil pertama kali saat tamu membuka undangan",
                        url: doc.cover.image,
                        mediaStyle: doc.cover.mediaStyle,
                        recommendedAspect: "4/5",
                        onSave: (nextUrl, nextStyle) =>
                          onUpdateDocument((d) => ({
                            ...d,
                            cover: { ...d.cover, image: nextUrl, mediaStyle: nextStyle },
                          })),
                      })
                    }
                    className="ws-btn-primary w-full !min-h-[44px] sm:!min-h-[42px] !text-xs"
                  >
                    <Crop size={14} aria-hidden="true" />
                    {doc.cover.image.trim() ? "Ganti / Atur Foto" : "Tambah Foto"}
                  </button>
                )}
              </div>

              {(["bride", "groom"] as const).map((side) => {
                const person = doc.couple[side];
                const label =
                  side === "bride"
                    ? `Foto ${person.shortName || "Wanita"}`
                    : `Foto ${person.shortName || "Pria"}`;
                return (
                  <div
                    key={side}
                    className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-3.5 space-y-3"
                  >
                    <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#f4ebdc] border border-[#e6d6be] flex items-center justify-center">
                      {person.photo.trim() ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolvePreviewImageUrl(person.photo, 640)}
                          alt={label}
                          className="h-full w-full object-cover"
                          style={{ objectPosition: person.mediaStyle?.objectPosition ?? "50% 25%" }}
                        />
                      ) : (
                        <div className="text-center px-3 space-y-1.5">
                          <AtelierWreathMedallion variant="crest" className="w-14 mx-auto opacity-55" />
                          <p className="text-xs text-[var(--ws-text-muted)]">Belum ada foto</p>
                        </div>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[var(--ws-text)] truncate">{label}</p>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPhotoEditor({
                            id: side,
                            label,
                            description: "Tampil pada bagian profil mempelai",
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
                        className="ws-btn-secondary w-full !min-h-[44px] sm:!min-h-[42px] !text-xs"
                      >
                        <Crop size={14} aria-hidden="true" />
                        {person.photo.trim() ? "Ganti / Atur Foto" : "Tambah Foto"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. CERITA CINTA (Optional) */}
        {activeCardKey === "story" && (
          <div className="relative z-10 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="ws-kicker text-[var(--accent-text)]">Kisah Perjalanan</p>
                <h3 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ws-text)] tracking-[-0.02em] leading-tight">
                  Ingin ceritakan perjalanan cinta kalian?
                </h3>
                <p className="text-sm text-[var(--ws-text-secondary)]">
                  Bagian ini opsional. Ketuk momen di bawah untuk memulai dengan kalimat siap edit.
                </p>
                <AtelierDivider variant="filigree" className="max-w-[140px] opacity-55 -my-1" />
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onOpenContentLibrary("story")}
                  className="ws-btn-soft !min-h-[44px] sm:!min-h-[40px] !px-4 !text-xs !rounded-full shrink-0"
                >
                  <BookOpen size={14} />
                  Inspirasi cerita
                </button>
              )}
            </div>

            {storySection?.type === "story" && (
              <label className="rounded-[14px] flex items-center justify-between gap-3 border border-[#dcc8ad] bg-[#fffcf6] px-4 py-3 cursor-pointer min-h-[44px]">
                <span className="text-xs font-semibold text-[var(--ws-text)]">
                  Tampilkan bagian cerita cinta
                </span>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={storySection.visible}
                  onChange={(e) => toggleSectionVisibilityById(storySection.id, e.target.checked)}
                  className="h-4 w-4 accent-[#5c1f24] shrink-0"
                />
              </label>
            )}

            {canEdit && (
              <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4">
                {STORY_MILESTONE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const existing =
                        storySection?.type === "story" ? storySection.props.items : [];
                      if (existing.length >= 12) return;
                      updateStoryItems(
                        [
                          ...existing,
                          createStoryItemFromPreset(preset, String(Date.now()).slice(-5)),
                        ],
                        undefined,
                        true
                      );
                    }}
                    className="min-h-[70px] rounded-[14px] border border-[#dcc8ad] bg-[#fffcf6] p-3 text-left hover:border-[#5c1f24]/50 hover:bg-[#f7efe1] transition-colors flex flex-col justify-between"
                  >
                    <span className="text-xs font-semibold text-[var(--ws-text)] flex items-center justify-between gap-1">
                      {preset.title}
                      <Plus size={13} className="text-[var(--accent-text)] shrink-0" />
                    </span>
                    <span className="text-xs text-[var(--ws-text-muted)] line-clamp-1">
                      Tambah momen
                    </span>
                  </button>
                ))}
              </div>
            )}

            {storySection?.type === "story" && storySection.props.items.length > 0 ? (
              <div className="space-y-3">
                {storySection.props.items.map((st, idx) => (
                  <div
                    key={st.id}
                    className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--accent-text)]">
                        Momen #{idx + 1}
                      </span>
                      {canEdit &&
                        (confirmDeleteStoryId === st.id ? (
                          <div className="inline-flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                updateStoryItems(
                                  storySection.props.items.filter((_, i) => i !== idx)
                                );
                                setConfirmDeleteStoryId(null);
                              }}
                              className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg bg-red-700 text-white text-xs font-medium hover:bg-red-800"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStoryId(null)}
                              className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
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
                                    [next[idx - 1], next[idx]] = [next[idx]!, next[idx - 1]!];
                                    updateStoryItems(next);
                                  }}
                                  className="min-h-[44px] sm:min-h-[38px] min-w-[44px] sm:min-w-[34px] inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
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
                                    [next[idx], next[idx + 1]] = [next[idx + 1]!, next[idx]!];
                                    updateStoryItems(next);
                                  }}
                                  className="min-h-[44px] sm:min-h-[38px] min-w-[44px] sm:min-w-[34px] inline-flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
                                >
                                  <ArrowDown size={14} />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const hasContent =
                                  st.title.trim().length > 0 ||
                                  st.date.trim().length > 0 ||
                                  st.description.trim().length > 0;
                                if (hasContent) {
                                  setConfirmDeleteStoryId(st.id);
                                } else {
                                  updateStoryItems(
                                    storySection.props.items.filter((_, i) => i !== idx)
                                  );
                                }
                              }}
                              className="min-h-[44px] sm:min-h-[36px] px-2 rounded-lg text-xs text-[var(--ws-text-muted)] hover:text-red-700 inline-flex items-center gap-1"
                            >
                              <Trash2 size={13} />
                              Hapus
                            </button>
                          </div>
                        ))}
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_120px]">
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={st.title}
                        placeholder="Judul momen"
                        onChange={(e) =>
                          updateStoryItems(
                            storySection.props.items.map((it, i) =>
                              i === idx ? { ...it, title: e.target.value } : it
                            ),
                            `guided:story:${st.id}:title`
                          )
                        }
                        className="ws-input !text-base sm:!text-sm"
                      />
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={st.date}
                        placeholder="Tahun"
                        onChange={(e) =>
                          updateStoryItems(
                            storySection.props.items.map((it, i) =>
                              i === idx ? { ...it, date: e.target.value } : it
                            ),
                            `guided:story:${st.id}:date`
                          )
                        }
                        className="ws-input !text-base sm:!text-sm"
                      />
                    </div>
                    <textarea
                      rows={2}
                      disabled={!canEdit}
                      value={st.description}
                      placeholder="Ceritakan singkat kenangan ini..."
                      onChange={(e) =>
                        updateStoryItems(
                          storySection.props.items.map((it, i) =>
                            i === idx ? { ...it, description: e.target.value } : it
                          ),
                          `guided:story:${st.id}:desc`
                        )
                      }
                      className="ws-input !text-base sm:!text-sm resize-none"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[16px] border border-dashed border-[#d4bfa2] bg-[#fffcf6] p-6 text-center text-sm text-[var(--ws-text-secondary)]">
                Belum ada cerita ditambahkan · Anda bisa melewatinya kapan saja.
              </div>
            )}
          </div>
        )}

        {/* 7. RSVP & HADIAH (Optional) */}
        {activeCardKey === "gift" && (
          <div className="relative z-10 space-y-6">
            <div className="space-y-1.5">
              <p className="ws-kicker text-[var(--accent-text)]">Kehadiran &amp; Tanda Kasih</p>
              <h3 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ws-text)] tracking-[-0.02em] leading-tight">
                Konfirmasi kehadiran &amp; tanda kasih
              </h3>
              <p className="text-sm text-[var(--ws-text-secondary)]">
                Nyalakan fitur yang Anda butuhkan. Semuanya opsional dan bisa diubah nanti.
              </p>
              <AtelierDivider variant="filigree" className="max-w-[140px] opacity-55 -my-1" />
            </div>

            {/* RSVP & Wishes Visual Toggles */}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 flex items-start justify-between gap-3 cursor-pointer">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">
                    Konfirmasi Kehadiran (RSVP)
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Tamu bisa beri tahu hadir atau tidak
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={Boolean(rsvpSection?.visible)}
                  onChange={(e) => {
                    if (e.target.checked) ensureSectionVisible("rsvp");
                    else if (rsvpSection) toggleSectionVisibilityById(rsvpSection.id, false);
                  }}
                  className="mt-0.5 h-5 w-5 accent-[#5c1f24] shrink-0"
                />
              </label>

              <label className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 flex items-start justify-between gap-3 cursor-pointer">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--ws-text)] inline-flex items-center gap-1.5">
                    <MessageSquareHeart size={15} className="text-[var(--accent-text)]" />
                    Buku Ucapan &amp; Doa
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Tamu bisa menulis doa restu di undangan
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={Boolean(wishesSection?.visible)}
                  onChange={(e) => {
                    if (e.target.checked) ensureSectionVisible("wishes");
                    else if (wishesSection) toggleSectionVisibilityById(wishesSection.id, false);
                  }}
                  className="mt-0.5 h-5 w-5 accent-[#5c1f24] shrink-0"
                />
              </label>
            </div>

            {rsvpSection?.type === "rsvp" && rsvpSection.visible && (
              <div className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--ws-text)]">
                  Catatan batas konfirmasi RSVP
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {RSVP_DEADLINE_PRESETS.map((note) => (
                    <button
                      key={note}
                      type="button"
                      disabled={!canEdit}
                      onClick={() =>
                        onUpdateDocument((d) => ({
                          ...d,
                          sections: d.sections.map((s) =>
                            s.id === rsvpSection.id && s.type === "rsvp"
                              ? { ...s, props: { ...s.props, deadlineNote: note } }
                              : s
                          ),
                        }))
                      }
                      className="min-h-[44px] sm:min-h-[36px] px-3 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft)] text-left"
                    >
                      {note}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={rsvpSection.props.deadlineNote}
                  placeholder="Catatan konfirmasi kehadiran..."
                  onChange={(e) =>
                    onUpdateDocument(
                      (d) => ({
                        ...d,
                        sections: d.sections.map((s) =>
                          s.id === rsvpSection.id && s.type === "rsvp"
                            ? { ...s, props: { ...s.props, deadlineNote: e.target.value } }
                            : s
                        ),
                      }),
                      "guided:rsvp:note"
                    )
                  }
                  className="ws-input !text-base sm:!text-sm"
                />
                {showRsvpWa || Boolean(rsvpSection.props.waNumber?.trim()) ? (
                  <input
                    type="tel"
                    inputMode="tel"
                    disabled={!canEdit}
                    value={rsvpSection.props.waNumber ?? ""}
                    placeholder="Nomor WhatsApp bantuan (62812...)"
                    onChange={(e) =>
                      onUpdateDocument(
                        (d) => ({
                          ...d,
                          sections: d.sections.map((s) =>
                            s.id === rsvpSection.id && s.type === "rsvp"
                              ? {
                                  ...s,
                                  props: { ...s.props, waNumber: e.target.value || undefined },
                                }
                              : s
                          ),
                        }),
                        "guided:rsvp:wa"
                      )
                    }
                    className="ws-input !text-base sm:!text-sm tabular-nums"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowRsvpWa(true)}
                    className="text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[44px] sm:min-h-[34px] inline-flex items-center"
                  >
                    + Tambah nomor WhatsApp bantuan (opsional)
                  </button>
                )}
              </div>
            )}

            {/* Digital Gift Quick-Add Chips */}
            <div className="border-t border-[var(--ws-border-subtle)] pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[var(--ws-text)]">
                    Hadiah Digital / Rekening (opsional)
                  </p>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Ketuk bank atau e-wallet untuk menambahkan nomor rekening dengan cepat.
                  </p>
                </div>
                {giftSection && (
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--ws-text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={giftSection.visible}
                      onChange={(e) => toggleSectionVisibilityById(giftSection.id, e.target.checked)}
                      className="h-4 w-4 accent-[var(--ws-accent)]"
                    />
                    Tampilkan
                  </label>
                )}
              </div>

              {canEdit && (
                <div className="flex flex-wrap gap-1.5">
                  {GIFT_METHOD_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const existing =
                          giftSection?.type === "digital_gift" ? giftSection.props.methods : [];
                        if (existing.length >= 16) return;
                        const defaultHolder =
                          doc.couple.bride.fullName.trim() || doc.couple.bride.shortName.trim();
                        updateGiftMethods(
                          [
                            ...existing,
                            createGiftMethodFromPreset(
                              preset,
                              defaultHolder,
                              String(Date.now()).slice(-5)
                            ),
                          ],
                          undefined,
                          true
                        );
                      }}
                      className="min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-canvas)] text-xs font-medium text-[var(--ws-text)] hover:border-[var(--ws-primary)] hover:bg-[var(--ws-soft)] inline-flex items-center gap-1"
                    >
                      <Plus size={12} className="text-[var(--accent-text)]" />
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}

              {giftSection?.type === "digital_gift" && (
                <details
                  open={Boolean(giftSection.props.note.trim())}
                  className="rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-3 py-2"
                >
                  <summary className="cursor-pointer text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] min-h-[44px] sm:min-h-[32px] flex items-center">
                    Pesan pengantar hadiah (opsional)
                  </summary>
                  <div className="pt-2 pb-1">
                    <textarea
                      id="g-gift-note"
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
                          "guided:gift:note"
                        )
                      }
                      className="ws-input !text-base sm:!text-sm resize-none"
                    />
                  </div>
                </details>
              )}

              {giftSection?.type === "digital_gift" && giftSection.props.methods.length > 0 && (
                <div className="space-y-3">
                  {giftSection.props.methods.map((m, idx) => (
                    <div
                      key={m.id}
                      className="rounded-[16px] border border-[#dcc8ad] bg-[#fffcf6] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--ws-text)]">
                          {m.label || "Rekening"}
                        </span>
                        {canEdit &&
                          (confirmDeleteGiftId === m.id ? (
                            <div className="inline-flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  updateGiftMethods(
                                    giftSection.props.methods.filter((_, i) => i !== idx)
                                  );
                                  setConfirmDeleteGiftId(null);
                                }}
                                className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg bg-red-700 text-white text-xs font-medium hover:bg-red-800"
                              >
                                Ya, Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteGiftId(null)}
                                className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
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
                                    giftSection.props.methods.filter((_, i) => i !== idx)
                                  );
                                }
                              }}
                              className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg text-xs text-[var(--ws-text-muted)] hover:text-red-700 inline-flex items-center gap-1"
                            >
                              <Trash2 size={13} />
                              Hapus
                            </button>
                          ))}
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          inputMode="tel"
                          disabled={!canEdit}
                          value={m.accountNumber}
                          placeholder="Nomor rekening / HP"
                          onChange={(e) =>
                            updateGiftMethods(
                              giftSection.props.methods.map((it, i) =>
                                i === idx ? { ...it, accountNumber: e.target.value } : it
                              ),
                              `guided:gift:${m.id}:num`
                            )
                          }
                          className="ws-input !text-base sm:!text-sm tabular-nums"
                        />
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={m.accountHolder}
                          placeholder="Atas nama pemilik"
                          onChange={(e) =>
                            updateGiftMethods(
                              giftSection.props.methods.map((it, i) =>
                                i === idx ? { ...it, accountHolder: e.target.value } : it
                              ),
                              `guided:gift:${m.id}:holder`
                            )
                          }
                          className="ws-input !text-base sm:!text-sm"
                        />
                      </div>
                      {canEdit && (doc.couple.bride.fullName || doc.couple.groom.fullName) && (
                        <div className="flex flex-wrap gap-1.5 text-xs">
                          {doc.couple.bride.fullName && (
                            <button
                              type="button"
                              onClick={() =>
                                updateGiftMethods(
                                  giftSection.props.methods.map((it, i) =>
                                    i === idx
                                      ? {
                                          ...it,
                                          owner: "bride",
                                          accountHolder: doc.couple.bride.fullName,
                                        }
                                      : it
                                  )
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-[var(--ws-soft)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                            >
                              Pakai nama {doc.couple.bride.shortName || "wanita"}
                            </button>
                          )}
                          {doc.couple.groom.fullName && (
                            <button
                              type="button"
                              onClick={() =>
                                updateGiftMethods(
                                  giftSection.props.methods.map((it, i) =>
                                    i === idx
                                      ? {
                                          ...it,
                                          owner: "groom",
                                          accountHolder: doc.couple.groom.fullName,
                                        }
                                      : it
                                  )
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-[var(--ws-soft)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                            >
                              Pakai nama {doc.couple.groom.shortName || "pria"}
                            </button>
                          )}
                        </div>
                      )}
                      <details className="rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-3 py-2">
                        <summary className="cursor-pointer text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] min-h-[44px] sm:min-h-[32px] flex items-center">
                          Pengaturan lanjutan (jenis, nama bank, &amp; pemilik)
                        </summary>
                        <div className="pt-2.5 pb-1 grid gap-2.5 sm:grid-cols-3">
                          <div>
                            <label
                              htmlFor={`g-gift-${m.id}-type`}
                              className="block text-xs font-medium text-[var(--ws-text-muted)] mb-1"
                            >
                              Jenis
                            </label>
                            <select
                              id={`g-gift-${m.id}-type`}
                              disabled={!canEdit}
                              value={m.type}
                              onChange={(e) =>
                                updateGiftMethods(
                                  giftSection.props.methods.map((it, i) =>
                                    i === idx
                                      ? {
                                          ...it,
                                          type: e.target.value as "bank" | "ewallet",
                                        }
                                      : it
                                  )
                                )
                              }
                              className="ws-input !min-h-[44px] sm:!min-h-[40px] !text-base sm:!text-xs"
                            >
                              <option value="bank">Bank</option>
                              <option value="ewallet">E-Wallet</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor={`g-gift-${m.id}-label`}
                              className="block text-xs font-medium text-[var(--ws-text-muted)] mb-1"
                            >
                              Nama Bank / E-Wallet
                            </label>
                            <input
                              id={`g-gift-${m.id}-label`}
                              type="text"
                              disabled={!canEdit}
                              value={m.label}
                              placeholder="BCA / Mandiri / GoPay"
                              onChange={(e) =>
                                updateGiftMethods(
                                  giftSection.props.methods.map((it, i) =>
                                    i === idx ? { ...it, label: e.target.value } : it
                                  ),
                                  `guided:gift:${m.id}:label`
                                )
                              }
                              className="ws-input !min-h-[44px] sm:!min-h-[40px] !text-base sm:!text-xs"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`g-gift-${m.id}-owner`}
                              className="block text-xs font-medium text-[var(--ws-text-muted)] mb-1"
                            >
                              Pemilik
                            </label>
                            <select
                              id={`g-gift-${m.id}-owner`}
                              disabled={!canEdit}
                              value={m.owner}
                              onChange={(e) =>
                                updateGiftMethods(
                                  giftSection.props.methods.map((it, i) =>
                                    i === idx
                                      ? {
                                          ...it,
                                          owner: e.target.value as "bride" | "groom",
                                        }
                                      : it
                                  )
                                )
                              }
                              className="ws-input !min-h-[44px] sm:!min-h-[40px] !text-base sm:!text-xs"
                            >
                              <option value="bride">Mempelai Wanita</option>
                              <option value="groom">Mempelai Pria</option>
                            </select>
                          </div>
                        </div>
                      </details>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Guided Card Controls (desktop only; mobile uses sticky builder bar) */}
        <div className="relative z-10 hidden sm:flex pt-4 border-t border-[#dfd0b8] flex-wrap items-center justify-between gap-2">
          {prevCard ? (
            <button
              type="button"
              onClick={() => selectCard(prevCard.key)}
              className="ws-btn-secondary !min-h-[44px] !px-3.5 !text-xs"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{prevCard.label}</span>
            </button>
          ) : (
            <span className="text-xs text-[var(--ws-text-muted)]">
              Status: {getFormSectionStatus(doc, activeCard.sectionKey).label}
            </span>
          )}

          {nextCard ? (
            <div className="flex items-center gap-2 ml-auto">
              {activeCard.optional && (
                <button
                  type="button"
                  onClick={() => selectCard(nextCard.key)}
                  className="text-xs font-medium text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] px-2.5 min-h-[44px]"
                >
                  Lewati
                </button>
              )}
              <button
                type="button"
                onClick={() => selectCard(nextCard.key)}
                className="ws-btn-primary !min-h-[44px] !px-4 !text-xs"
              >
                <span>Lanjut: {nextCard.label}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <span className="text-xs font-medium text-[var(--accent-text)] ml-auto inline-flex items-center gap-1.5">
              <Check size={14} aria-hidden="true" />
              Isi selesai · lanjut ke Foto
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
