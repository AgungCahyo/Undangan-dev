"use client";

import { useState } from "react";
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
import { Copy, Eye, EyeOff, GripVertical, Layers, Plus, Trash2 } from "lucide-react";
import {
  getSectionDefinition,
  REGISTERED_SECTION_TYPES,
} from "@/src/modules/invitations/registry";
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
  onToggleVisibility: (sectionId: string) => void;
  onDuplicate: (sectionId: string) => void;
  onDelete: (sectionId: string) => void;
  onAddSection: (type: InvitationSectionType) => void;
}

function SortableLayerRow({
  section,
  isSelected,
  canEdit,
  canDelete,
  onSelect,
  onToggleVisibility,
  onDuplicate,
  onDelete,
}: {
  section: InvitationSection;
  isSelected: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onToggleVisibility: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id, disabled: !canEdit });

  const def = getSectionDefinition(section.type);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-1.5 px-2.5 py-2 border transition-colors ${
        isDragging ? "opacity-60 border-[var(--accent)] bg-[var(--bg-secondary)]" : ""
      } ${
        isSelected
          ? "border-[var(--text-primary)] bg-[var(--bg-secondary)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border)]"
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        disabled={!canEdit}
        aria-label={`Geser urutan ${def.label}`}
        className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing disabled:opacity-40"
      >
        <GripVertical size={13} />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex-1 min-w-0 text-left py-0.5"
      >
        <p
          className={`font-body text-xs truncate ${
            section.visible
              ? "text-[var(--text-primary)] font-medium"
              : "text-[var(--text-tertiary)] line-through"
          }`}
        >
          {def.label}
        </p>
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
            {section.visible ? <Eye size={12} /> : <EyeOff size={12} />}
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplikasi bagian"
            aria-label={`Duplikasi ${def.label}`}
            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <Copy size={12} />
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Hapus bagian"
              aria-label={`Hapus ${def.label}`}
              className="p-1 text-[var(--text-tertiary)] hover:text-red-700"
            >
              <Trash2 size={12} />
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
  onToggleVisibility,
  onDuplicate,
  onDelete,
  onAddSection,
}: LayersPanelProps) {
  const [addType, setAddType] = useState<InvitationSectionType>("image_break");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  return (
    <aside className="flex flex-col h-full border border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers size={13} className="text-[var(--accent)]" />
          <span className="eyebrow">Struktur Bagian</span>
        </div>
        <span className="font-body text-[11px] tabular-nums text-[var(--text-tertiary)]">
          {sections.length}/30
        </span>
      </div>

      <div className="p-3 space-y-2 overflow-y-auto flex-1">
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
            Sampul, Tema & Mempelai
          </p>
          <p className="font-body text-[11px] text-[var(--text-tertiary)]">
            Pengaturan global undangan
          </p>
        </button>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sections.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1.5">
              {sections.map((section) => (
                <SortableLayerRow
                  key={section.id}
                  section={section}
                  isSelected={selectedSectionId === section.id}
                  canEdit={canEdit}
                  canDelete={sections.length > 1}
                  onSelect={() => onSelectSection(section.id)}
                  onToggleVisibility={() => onToggleVisibility(section.id)}
                  onDuplicate={() => onDuplicate(section.id)}
                  onDelete={() => onDelete(section.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {canEdit && (
        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2 bg-[var(--bg-primary)]">
          <label className="eyebrow block">Tambah Bagian Baru</label>
          <div className="flex items-center gap-2">
            <select
              value={addType}
              onChange={(e) => setAddType(e.target.value as InvitationSectionType)}
              className="flex-1 min-w-0 border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-body text-xs text-[var(--text-primary)]"
            >
              {REGISTERED_SECTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {getSectionDefinition(t).label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={sections.length >= 30}
              onClick={() => onAddSection(addType)}
              className="btn-editorial-filled inline-flex items-center gap-1 whitespace-nowrap shrink-0 !w-auto !py-1.5 !px-3"
            >
              <Plus size={12} />
              Tambah
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
