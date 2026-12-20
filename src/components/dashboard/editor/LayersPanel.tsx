"use client";

import { useMemo, useState } from "react";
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
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Lock,
  PanelLeftClose,
  Plus,
  Search,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import {
  getSectionDefinition,
  REGISTERED_SECTION_TYPES,
} from "@/src/modules/invitations/registry";
import { getSectionDisplaySubtitle } from "@/src/modules/editor/document-ops";
import type {
  InvitationSection,
  InvitationSectionType,
} from "@/src/modules/invitations/schema";

interface LayersPanelProps {
  sections: readonly InvitationSection[];
  selectedSectionId: string | null;
  canEdit: boolean;
  onSelectSection: (sectionId: string | null) => void;
  onReorder: (activeId: string, overId: string) => void;
  onMoveByOffset: (sectionId: string, delta: -1 | 1) => void;
  onToggleVisibility: (sectionId: string) => void;
  onToggleLock: (sectionId: string) => void;
  onDuplicate: (sectionId: string) => void;
  onDelete: (sectionId: string) => void;
  onAddSection: (type: InvitationSectionType) => void;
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
];

function SortableLayerRow({
  section,
  isSelected,
  isFirst,
  isLast,
  canEdit,
  canDelete,
  dragDisabled,
  onSelect,
  onMoveUp,
  onMoveDown,
  onToggleVisibility,
  onToggleLock,
  onDuplicate,
  onDelete,
}: {
  section: InvitationSection;
  isSelected: boolean;
  isFirst: boolean;
  isLast: boolean;
  canEdit: boolean;
  canDelete: boolean;
  dragDisabled: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onToggleVisibility: () => void;
  onToggleLock: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const isLocked = Boolean(section.locked);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id, disabled: !canEdit || isLocked || dragDisabled });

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
            {isLocked && (
              <Lock size={10} className="text-amber-700 shrink-0" aria-label="Terkunci" />
            )}
            {hasResponsiveOverrides && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0"
                title="Memiliki pengaturan responsif Tablet/Mobile"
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
            title="Duplikasi bagian"
            aria-label={`Duplikasi ${def.label}`}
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
    </div>
  );
}

export function LayersPanel({
  sections,
  selectedSectionId,
  canEdit,
  onSelectSection,
  onReorder,
  onMoveByOffset,
  onToggleVisibility,
  onToggleLock,
  onDuplicate,
  onDelete,
  onAddSection,
  onCollapse,
  embedded = false,
}: LayersPanelProps) {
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
            Tersembunyi ({hiddenCount})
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
                      onSelect={() => onSelectSection(section.id)}
                      onMoveUp={() => onMoveByOffset(section.id, -1)}
                      onMoveDown={() => onMoveByOffset(section.id, 1)}
                      onToggleVisibility={() => onToggleVisibility(section.id)}
                      onToggleLock={() => onToggleLock(section.id)}
                      onDuplicate={() => onDuplicate(section.id)}
                      onDelete={() => onDelete(section.id)}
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
            {pickerOpen ? "Tutup Katalog Bagian" : "Tambah Bagian Baru"}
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
            <span className="eyebrow text-[var(--accent)]">Pilih Komponen</span>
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
                        <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                          {def.label}
                        </p>
                        <p className="font-body text-[10px] text-[var(--text-tertiary)] line-clamp-2">
                          {def.description}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
