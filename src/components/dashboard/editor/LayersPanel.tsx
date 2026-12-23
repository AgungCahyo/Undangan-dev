"use client";

import { useId, useMemo, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FolderPlus,
  GripVertical,
  Layers,
  Lock,
  PanelLeftClose,
  Plus,
  Search,
  Trash2,
  Ungroup,
  Unlock,
  X,
} from "lucide-react";
import {
  getSectionDefinition,
  REGISTERED_SECTION_TYPES,
} from "@/src/modules/invitations/registry";
import { getSectionDisplaySubtitle } from "@/src/modules/editor/document-ops";
import { getCustomElementDisplayName } from "./CustomSectionInspector";
import type {
  CustomElementNode,
  InvitationSection,
  InvitationSectionType,
  SavedCompositionData,
} from "@/src/modules/invitations/schema";

interface LayersPanelProps {
  sections: readonly InvitationSection[];
  selectedSectionId: string | null;
  selectedElementId?: string | null;
  selectedElementIds?: string[];
  savedCompositions?: readonly SavedCompositionData[];
  canEdit: boolean;
  miniGameEntitled?: boolean;
  onSelectSection: (sectionId: string | null) => void;
  onSelectElement?: (sectionId: string, elementId: string, additive: boolean) => void;
  onReorder: (activeId: string, overId: string) => void;
  onMoveByOffset: (sectionId: string, delta: -1 | 1) => void;
  onToggleVisibility: (sectionId: string) => void;
  onToggleLock: (sectionId: string) => void;
  onDuplicate: (sectionId: string) => void;
  onDelete: (sectionId: string) => void;
  onAddSection: (type: InvitationSectionType) => void;
  onMoveElement?: (sectionId: string, elementId: string, delta: -1 | 1) => void;
  onToggleElementVisibility?: (sectionId: string, elementId: string) => void;
  onToggleElementLock?: (sectionId: string, elementId: string) => void;
  onDuplicateElement?: (sectionId: string, elementId: string) => void;
  onDeleteElement?: (sectionId: string, elementId: string) => void;
  onGroupElements?: (sectionId: string, elementIds: string[]) => void;
  onUngroupElement?: (sectionId: string, groupId: string) => void;
  onInsertSavedComposition?: (compositionId: string) => void;
  onCollapse?: () => void;
  embedded?: boolean;
}

const SECTION_CATEGORIES: ReadonlyArray<{
  label: string;
  types: readonly InvitationSectionType[];
}> = [
  { label: "Konten Utama", types: ["couple", "quote", "events", "countdown", "closing"] },
  { label: "Visual & Cerita", types: ["image_break", "story", "gallery"] },
  { label: "Interaksi & Tamu", types: ["rsvp", "wishes", "digital_gift", "catch_the_love"] },
  { label: "Kreasi & Dekorasi", types: ["custom"] },
];

function SortableLayerRow({
  section,
  isSelected,
  isFirst,
  isLast,
  canEdit,
  canDelete,
  dragDisabled,
  miniGameEntitled = false,
  selectedElementId,
  selectedElementIds,
  onSelect,
  onMoveUp,
  onMoveDown,
  onToggleVisibility,
  onToggleLock,
  onDuplicate,
  onDelete,
  onSelectElement,
  onMoveElement,
  onToggleElementVisibility,
  onToggleElementLock,
  onDuplicateElement,
  onDeleteElement,
  onGroupElements,
  onUngroupElement,
}: {
  section: InvitationSection;
  isSelected: boolean;
  isFirst: boolean;
  isLast: boolean;
  canEdit: boolean;
  canDelete: boolean;
  dragDisabled: boolean;
  miniGameEntitled?: boolean;
  selectedElementId?: string | null;
  selectedElementIds?: string[];
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onToggleVisibility: () => void;
  onToggleLock: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSelectElement?: (elementId: string, additive: boolean) => void;
  onMoveElement?: (elementId: string, delta: -1 | 1) => void;
  onToggleElementVisibility?: (elementId: string) => void;
  onToggleElementLock?: (elementId: string) => void;
  onDuplicateElement?: (elementId: string) => void;
  onDeleteElement?: (elementId: string) => void;
  onGroupElements?: (elementIds: string[]) => void;
  onUngroupElement?: (groupId: string) => void;
}) {
  const [elementsExpanded, setElementsExpanded] = useState(true);
  const isLocked = Boolean(section.locked);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id, disabled: !canEdit || isLocked || dragDisabled });

  const customElements: readonly CustomElementNode[] =
    section.type === "custom" ? section.props.elements : [];
  const selectedElSet = new Set(isSelected ? selectedElementIds ?? [] : []);
  if (isSelected && selectedElementId) selectedElSet.add(selectedElementId);
  const groupableIds = isSelected
    ? Array.from(selectedElSet).filter((id) =>
        customElements.some((el) => el.id === id && el.kind !== "group")
      )
    : [];

  const def = getSectionDefinition(section.type);
  const subtitle = getSectionDisplaySubtitle(section);
  const hasResponsiveOverrides = Boolean(
    (section.responsive?.tablet && Object.keys(section.responsive.tablet).length > 0) ||
      (section.responsive?.mobile && Object.keys(section.responsive.mobile).length > 0)
  );

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex flex-col gap-1 px-2 py-2 border transition-colors ${
        isDragging ? "opacity-60 border-[var(--accent)] bg-[var(--bg-secondary)]" : ""
      } ${
        isSelected
          ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
      }`}
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={!canEdit || isLocked || dragDisabled}
          aria-label={`Geser urutan ${def.label}`}
          title={
            isLocked
              ? "Bagian terkunci"
              : dragDisabled
                ? "Hapus filter untuk mengubah urutan"
                : "Seret untuk mengubah urutan"
          }
          className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing disabled:opacity-30"
        >
          <GripVertical size={13} />
        </button>

        <button
          type="button"
          onClick={onSelect}
          className="flex-1 min-w-0 text-left py-0.5"
        >
          <div className="flex items-center gap-1">
            <p
              className={`font-body text-xs truncate ${
                section.visible
                  ? "text-[var(--text-primary)] font-medium"
                  : "text-[var(--text-tertiary)] line-through"
              }`}
            >
              {def.label}
            </p>
            {section.type === "catch_the_love" && !miniGameEntitled && (
              <span className="font-body text-[9px] uppercase tracking-[0.08em] text-amber-800 shrink-0">
                · Premium
              </span>
            )}
            {isLocked && (
              <Lock size={10} className="text-amber-700 shrink-0" aria-label="Terkunci" />
            )}
            {hasResponsiveOverrides && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0"
                title="Punya penyesuaian khusus untuk Tablet/HP"
              />
            )}
          </div>
          {subtitle && (
            <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
              {subtitle}
            </p>
          )}
        </button>

        {canEdit && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onToggleVisibility}
              title={section.visible ? "Sembunyikan bagian" : "Tampilkan bagian"}
              aria-label={section.visible ? `Sembunyikan ${def.label}` : `Tampilkan ${def.label}`}
              className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            >
              {section.visible ? <Eye size={11} /> : <EyeOff size={11} />}
            </button>
            <button
              type="button"
              onClick={onToggleLock}
              title={isLocked ? "Buka kunci bagian" : "Kunci bagian"}
              aria-label={isLocked ? `Buka kunci ${def.label}` : `Kunci ${def.label}`}
              className={`p-1 hover:text-[var(--text-primary)] ${
                isLocked ? "text-amber-700" : "text-[var(--text-tertiary)]"
              }`}
            >
              {isLocked ? <Lock size={11} /> : <Unlock size={11} />}
            </button>
          </div>
        )}
      </div>

      {canEdit && isSelected && (
        <div className="flex items-center justify-end gap-0.5 border-t border-[var(--border-subtle)] pt-1.5 mt-0.5">
          <button
            type="button"
            disabled={isFirst || isLocked}
            onClick={onMoveUp}
            title="Geser ke atas"
            aria-label={`Geser ${def.label} ke atas`}
            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
          >
            <ArrowUp size={11} />
          </button>
          <button
            type="button"
            disabled={isLast || isLocked}
            onClick={onMoveDown}
            title="Geser ke bawah"
            aria-label={`Geser ${def.label} ke bawah`}
            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
          >
            <ArrowDown size={11} />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            title="Gandakan bagian"
            aria-label={`Gandakan ${def.label}`}
            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <Copy size={11} />
          </button>
          {canDelete && (
            <button
              type="button"
              disabled={isLocked}
              onClick={onDelete}
              title={isLocked ? "Buka kunci untuk menghapus" : "Hapus bagian"}
              aria-label={`Hapus ${def.label}`}
              className="p-1 text-[var(--text-tertiary)] hover:text-red-700 disabled:opacity-30"
            >
              <Trash2 size={11} />
            </button>
          )}
        </div>
      )}

      {section.type === "custom" && customElements.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] pt-1.5 mt-0.5 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => setElementsExpanded((v) => !v)}
              className="inline-flex items-center gap-1 font-body text-[10px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            >
              {elementsExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
              <span>Elemen ({customElements.length})</span>
            </button>
            {canEdit && !isLocked && groupableIds.length >= 2 && onGroupElements && (
              <button
                type="button"
                onClick={() => onGroupElements(groupableIds)}
                className="inline-flex items-center gap-0.5 bg-[var(--accent)] text-white px-1.5 py-0.5 font-body text-[9px]"
              >
                <FolderPlus size={9} />
                Grup ({groupableIds.length})
              </button>
            )}
          </div>

          {elementsExpanded && (
            <div className="space-y-1 pl-2 border-l border-[var(--border-subtle)]">
              {customElements.map((el) => {
                const isElPrimary = isSelected && selectedElementId === el.id;
                const isElSelected = selectedElSet.has(el.id);
                const elLocked = Boolean(el.locked);
                return (
                  <div key={el.id} className="space-y-1">
                    <div
                      className={`flex items-center gap-1 px-1.5 py-1 border text-[11px] ${
                        isElPrimary
                          ? "border-[var(--accent)] bg-[var(--bg-elevated)]"
                          : isElSelected
                            ? "border-[var(--accent)]/60 border-dashed bg-[var(--bg-primary)]"
                            : "border-transparent hover:border-[var(--border-subtle)]"
                      }`}
                    >
                      {canEdit && !isLocked && el.kind !== "group" && (
                        <input
                          type="checkbox"
                          checked={isElSelected}
                          aria-label={`Pilih ${getCustomElementDisplayName(el)}`}
                          onChange={() => onSelectElement?.(el.id, true)}
                          className="h-3 w-3 accent-[var(--accent)] shrink-0"
                        />
                      )}
                      <button
                        type="button"
                        onClick={(e) =>
                          onSelectElement?.(el.id, e.metaKey || e.ctrlKey || e.shiftKey)
                        }
                        className={`flex-1 min-w-0 text-left font-body text-[11px] truncate ${
                          el.visible === false
                            ? "text-[var(--text-tertiary)] line-through"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {getCustomElementDisplayName(el)}
                      </button>
                      {canEdit && !isLocked && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          {el.kind === "group" && onUngroupElement && (
                            <button
                              type="button"
                              onClick={() => onUngroupElement(el.id)}
                              title="Pisahkan grup"
                              className="p-0.5 text-[var(--accent)] hover:opacity-80"
                            >
                              <Ungroup size={10} />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={elLocked}
                            onClick={() => onMoveElement?.(el.id, -1)}
                            title="Naik"
                            className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                          >
                            <ArrowUp size={10} />
                          </button>
                          <button
                            type="button"
                            disabled={elLocked}
                            onClick={() => onMoveElement?.(el.id, 1)}
                            title="Turun"
                            className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                          >
                            <ArrowDown size={10} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleElementVisibility?.(el.id)}
                            title={el.visible === false ? "Tampilkan" : "Sembunyikan"}
                            className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                          >
                            {el.visible === false ? <EyeOff size={10} /> : <Eye size={10} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleElementLock?.(el.id)}
                            title={elLocked ? "Buka kunci" : "Kunci"}
                            className={`p-0.5 ${
                              elLocked
                                ? "text-amber-700"
                                : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            {elLocked ? <Lock size={10} /> : <Unlock size={10} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateElement?.(el.id)}
                            title="Gandakan"
                            className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                          >
                            <Copy size={10} />
                          </button>
                          <button
                            type="button"
                            disabled={elLocked}
                            onClick={() => onDeleteElement?.(el.id)}
                            title="Hapus"
                            className="p-0.5 text-[var(--text-tertiary)] hover:text-red-700 disabled:opacity-30"
                          >
                            <Trash2 size={10} />
                          </button>
                        </div>
                      )}
                    </div>

                    {el.kind === "group" && el.children.length > 0 && (
                      <div className="space-y-0.5 pl-3 border-l border-dashed border-[var(--border)]">
                        {el.children.map((child) => {
                          const isChildSel = isSelected && selectedElementId === child.id;
                          return (
                            <div
                              key={child.id}
                              className={`flex items-center justify-between gap-1 px-1.5 py-0.5 border ${
                                isChildSel
                                  ? "border-[var(--accent)] bg-[var(--bg-elevated)]"
                                  : "border-transparent hover:border-[var(--border-subtle)]"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) =>
                                  onSelectElement?.(
                                    child.id,
                                    e.metaKey || e.ctrlKey || e.shiftKey
                                  )
                                }
                                className={`flex-1 min-w-0 text-left font-body text-[10px] truncate ${
                                  child.visible === false
                                    ? "text-[var(--text-tertiary)] line-through"
                                    : "text-[var(--text-secondary)]"
                                }`}
                              >
                                {getCustomElementDisplayName(child)}
                              </button>
                              {canEdit && !isLocked && (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onToggleElementVisibility?.(child.id)}
                                    className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                                  >
                                    {child.visible === false ? (
                                      <EyeOff size={9} />
                                    ) : (
                                      <Eye size={9} />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={Boolean(child.locked)}
                                    onClick={() => onDeleteElement?.(child.id)}
                                    className="p-0.5 text-[var(--text-tertiary)] hover:text-red-700 disabled:opacity-30"
                                  >
                                    <Trash2 size={9} />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function LayersPanel({
  sections,
  selectedSectionId,
  selectedElementId,
  selectedElementIds,
  savedCompositions,
  canEdit,
  miniGameEntitled = false,
  onSelectSection,
  onSelectElement,
  onReorder,
  onMoveByOffset,
  onToggleVisibility,
  onToggleLock,
  onDuplicate,
  onDelete,
  onAddSection,
  onMoveElement,
  onToggleElementVisibility,
  onToggleElementLock,
  onDuplicateElement,
  onDeleteElement,
  onGroupElements,
  onUngroupElement,
  onInsertSavedComposition,
  onCollapse,
  embedded = false,
}: LayersPanelProps) {
  const dndContextId = useId();
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "hidden">("all");
  const [pickerOpen, setPickerOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const hiddenCount = useMemo(
    () => sections.filter((s) => !s.visible).length,
    [sections]
  );

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sections.filter((s) => {
      if (filterMode === "hidden" && s.visible) return false;
      if (!q) return true;
      const def = getSectionDefinition(s.type);
      const sub = getSectionDisplaySubtitle(s) ?? "";
      return (
        def.label.toLowerCase().includes(q) ||
        sub.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      );
    });
  }, [sections, query, filterMode]);

  const isFiltering = query.trim().length > 0 || filterMode !== "all";

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  return (
    <aside
      className={`flex flex-col h-full min-h-0 overflow-hidden bg-[var(--bg-elevated)] relative ${
        embedded ? "" : "border border-[var(--border)]"
      }`}
    >
      <div className="shrink-0 px-3.5 h-10 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Layers size={13} className="text-[var(--accent)] shrink-0" />
          <span className="eyebrow truncate">Struktur</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-body text-[11px] tabular-nums text-[var(--text-tertiary)]">
            {sections.length}/30
          </span>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="Ciutkan panel Struktur"
              aria-label="Ciutkan panel Struktur"
              className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <PanelLeftClose size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-[var(--border-subtle)] space-y-2 bg-[var(--bg-primary)]">
        <div className="relative">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari bagian..."
            aria-label="Cari bagian undangan"
            className="w-full border border-[var(--border)] bg-[var(--bg-elevated)] pl-7 pr-6 py-1 font-body text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--text-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            >
              <X size={11} />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 border border-[var(--border)] bg-[var(--bg-elevated)]">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`py-1 font-body text-[10px] transition-colors ${
              filterMode === "all"
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
            }`}
          >
            Semua ({sections.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("hidden")}
            className={`py-1 font-body text-[10px] border-l border-[var(--border)] transition-colors ${
              filterMode === "hidden"
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
            }`}
          >
            Disembunyikan ({hiddenCount})
          </button>
        </div>
      </div>

      <div className="p-2.5 space-y-2 overflow-y-auto flex-1 min-h-0">
        <button
          type="button"
          onClick={() => onSelectSection(null)}
          className={`w-full text-left px-3 py-2 border transition-colors ${
            selectedSectionId === null
              ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
          }`}
        >
          <p className="font-body text-xs font-medium text-[var(--text-primary)]">
            Sampul, Tema & Global
          </p>
          <p className="font-body text-[10px] text-[var(--text-tertiary)]">
            Pengaturan seluruh undangan
          </p>
        </button>

        {filteredSections.length === 0 ? (
          <div className="border border-dashed border-[var(--border)] px-3 py-6 text-center space-y-1">
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Tidak ada bagian yang cocok.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilterMode("all");
              }}
              className="font-body text-[11px] text-[var(--accent)] underline"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredSections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-1.5">
                {filteredSections.map((section) => {
                  const realIndex = sections.findIndex((s) => s.id === section.id);
                  return (
                    <SortableLayerRow
                      key={section.id}
                      section={section}
                      isSelected={selectedSectionId === section.id}
                      isFirst={realIndex === 0}
                      isLast={realIndex === sections.length - 1}
                      canEdit={canEdit}
                      canDelete={sections.length > 1}
                      dragDisabled={isFiltering}
                      miniGameEntitled={miniGameEntitled}
                      selectedElementId={selectedElementId}
                      selectedElementIds={selectedElementIds}
                      onSelect={() => onSelectSection(section.id)}
                      onMoveUp={() => onMoveByOffset(section.id, -1)}
                      onMoveDown={() => onMoveByOffset(section.id, 1)}
                      onToggleVisibility={() => onToggleVisibility(section.id)}
                      onToggleLock={() => onToggleLock(section.id)}
                      onDuplicate={() => onDuplicate(section.id)}
                      onDelete={() => onDelete(section.id)}
                      onSelectElement={(elementId, additive) =>
                        onSelectElement?.(section.id, elementId, additive)
                      }
                      onMoveElement={(elementId, delta) =>
                        onMoveElement?.(section.id, elementId, delta)
                      }
                      onToggleElementVisibility={(elementId) =>
                        onToggleElementVisibility?.(section.id, elementId)
                      }
                      onToggleElementLock={(elementId) =>
                        onToggleElementLock?.(section.id, elementId)
                      }
                      onDuplicateElement={(elementId) =>
                        onDuplicateElement?.(section.id, elementId)
                      }
                      onDeleteElement={(elementId) =>
                        onDeleteElement?.(section.id, elementId)
                      }
                      onGroupElements={(elementIds) =>
                        onGroupElements?.(section.id, elementIds)
                      }
                      onUngroupElement={(groupId) =>
                        onUngroupElement?.(section.id, groupId)
                      }
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Add Section Picker */}
      {canEdit && (
        <div className="shrink-0 p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]">
          <button
            type="button"
            disabled={sections.length >= 30}
            onClick={() => setPickerOpen((prev) => !prev)}
            className="btn-editorial-filled inline-flex items-center justify-center gap-1.5 !py-2 !text-[11px]"
          >
            {pickerOpen ? <X size={13} /> : <Plus size={13} />}
            {pickerOpen ? "Tutup Daftar Bagian" : "Tambah Bagian"}
          </button>
        </div>
      )}

      {pickerOpen && canEdit && (
        <div
          role="dialog"
          aria-label="Pilih jenis bagian baru"
          className="absolute inset-x-0 bottom-[56px] top-12 z-30 border-t border-[var(--border)] bg-[var(--bg-elevated)] overflow-y-auto p-3 space-y-3 shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="eyebrow text-[var(--accent)]">Pilih Bagian</span>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              aria-label="Tutup"
            >
              <X size={13} />
            </button>
          </div>
          {SECTION_CATEGORIES.map((category) => (
            <div key={category.label} className="space-y-1.5">
              <p className="font-body text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
                {category.label}
              </p>
              <div className="space-y-1">
                {category.types
                  .filter((t) => REGISTERED_SECTION_TYPES.includes(t))
                  .map((type) => {
                    const def = getSectionDefinition(type);
                    const isPremiumSection = type === "catch_the_love" && !miniGameEntitled;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          onAddSection(type);
                          setPickerOpen(false);
                        }}
                        className="w-full text-left border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 hover:border-[var(--accent)] transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                            {def.label}
                          </p>
                          {isPremiumSection && (
                            <span className="font-body text-[9px] uppercase tracking-[0.1em] text-amber-800 shrink-0">
                              Premium
                            </span>
                          )}
                        </div>
                        <p className="font-body text-[10px] text-[var(--text-tertiary)] line-clamp-2">
                          {isPremiumSection
                            ? `${def.description} (Pratinjau bebas · Terbit butuh Premium)`
                            : def.description}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}

          {savedCompositions && savedCompositions.length > 0 && onInsertSavedComposition && (
            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
              <p className="font-body text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
                Komposisi Tersimpan
              </p>
              <div className="space-y-1">
                {savedCompositions.map((comp) => (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => {
                      onInsertSavedComposition(comp.id);
                      setPickerOpen(false);
                    }}
                    className="w-full text-left border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 hover:border-[var(--accent)] transition-colors"
                  >
                    <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                      {comp.name}
                    </p>
                    <p className="font-body text-[10px] text-[var(--text-tertiary)]">
                      Bagian Kustom ({comp.elements.length} elemen)
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
