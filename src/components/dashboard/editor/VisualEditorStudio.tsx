"use client";

import { useEffect, useRef, useState } from "react";
import { Monitor, Redo2, Smartphone, Tablet, Undo2 } from "lucide-react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import {
  addDocumentSection,
  deleteDocumentSection,
  duplicateDocumentSection,
  moveDocumentSectionByOffset,
  reorderDocumentSections,
  toggleDocumentSectionVisibility,
} from "@/src/modules/editor/document-ops";
import type {
  InvitationDocumentV1,
  InvitationSectionType,
} from "@/src/modules/invitations/schema";
import { LayersPanel } from "./LayersPanel";
import { PropertiesInspector } from "./PropertiesInspector";

export type AutosaveState = "idle" | "pending" | "saving" | "saved" | "error";

interface VisualEditorStudioProps {
  document: InvitationDocumentV1;
  invitationSlug: string;
  invitationId: string;
  canEdit: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  autosaveState: AutosaveState;
  autosaveError?: string | null;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

export function VisualEditorStudio({
  document: doc,
  invitationSlug,
  invitationId,
  canEdit,
  canUndo,
  canRedo,
  undoCount,
  autosaveState,
  autosaveError,
  onUndo,
  onRedo,
  onUpdateDocument,
  onOpenMediaPicker,
}: VisualEditorStudioProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    doc.sections[0]?.id ?? null
  );
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [canvasScreen, setCanvasScreen] = useState<"content" | "cover">("content");
  const [mobilePane, setMobilePane] = useState<"layers" | "canvas" | "inspector">("canvas");
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          onUndo();
        }
      } else if (
        (e.key.toLowerCase() === "z" && e.shiftKey) ||
        e.key.toLowerCase() === "y"
      ) {
        if (canRedo) {
          e.preventDefault();
          onRedo();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canUndo, canRedo, onUndo, onRedo]);

  const selectAndScroll = (sectionId: string | null) => {
    setSelectedSectionId(sectionId);
    if (sectionId) {
      setCanvasScreen("content");
      requestAnimationFrame(() => {
        const el = canvasRef.current?.querySelector(
          `[data-section-id="${CSS.escape(sectionId)}"]`
        );
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    } else {
      setCanvasScreen("cover");
    }
  };

  const handleAddSection = (type: InvitationSectionType) => {
    let created: string | null = null;
    onUpdateDocument((prev) => {
      const res = addDocumentSection(prev, type, selectedSectionId ?? undefined);
      created = res.createdId;
      return res.document;
    });
    if (created) {
      setTimeout(() => selectAndScroll(created), 40);
    }
  };

  const handleDuplicate = (sectionId: string) => {
    let created: string | null = null;
    onUpdateDocument((prev) => {
      const res = duplicateDocumentSection(prev, sectionId);
      created = res.createdId;
      return res.document;
    });
    if (created) {
      setTimeout(() => selectAndScroll(created), 40);
    }
  };

  const handleDelete = (sectionId: string) => {
    onUpdateDocument((prev) => deleteDocumentSection(prev, sectionId));
    if (selectedSectionId === sectionId) {
      setSelectedSectionId(null);
    }
  };

  const autosaveTone =
    autosaveState === "error"
      ? "error"
      : autosaveState === "saved"
        ? "success"
        : autosaveState === "pending"
          ? "warning"
          : "neutral";

  const autosaveLabel =
    autosaveState === "saving"
      ? "Menyimpan draft..."
      : autosaveState === "pending"
        ? "Belum tersimpan"
        : autosaveState === "saved"
          ? "Tersimpan otomatis"
          : autosaveState === "error"
            ? autosaveError || "Gagal menyimpan"
            : "Siap disunting";

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-80px)] bg-[var(--bg-secondary)]">
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canEdit || !canUndo}
            onClick={onUndo}
            title="Urungkan (Ctrl/Cmd+Z)"
            aria-label="Urungkan perubahan terakhir"
            className="btn-editorial-sm !px-2.5 min-h-[36px]"
          >
            <Undo2 size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Urungkan</span>
          </button>
          <button
            type="button"
            disabled={!canEdit || !canRedo}
            onClick={onRedo}
            title="Ulangi (Ctrl/Cmd+Shift+Z)"
            aria-label="Ulangi perubahan"
            className="btn-editorial-sm !px-2.5 min-h-[36px]"
          >
            <Redo2 size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Ulangi</span>
          </button>
          <span className="font-body text-xs tabular-nums text-[var(--text-tertiary)] pl-1 hidden md:inline">
            {undoCount} riwayat
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]" role="group" aria-label="Tampilan layar undangan">
            <button
              type="button"
              aria-pressed={canvasScreen === "content"}
              onClick={() => setCanvasScreen("content")}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 min-h-[34px] font-body text-xs transition-colors ${
                canvasScreen === "content"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Isi Undangan
            </button>
            <button
              type="button"
              aria-pressed={canvasScreen === "cover"}
              onClick={() => setCanvasScreen("cover")}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 min-h-[34px] font-body text-xs border-l border-[var(--border)] transition-colors ${
                canvasScreen === "cover"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sampul
            </button>
          </div>

          <div className="hidden sm:inline-flex border border-[var(--border)] bg-[var(--bg-primary)]" role="group" aria-label="Ukuran layar kanvas">
            {(
              [
                ["desktop", "Desktop", Monitor],
                ["tablet", "Tablet", Tablet],
                ["mobile", "Mobile", Smartphone],
              ] as const
            ).map(([key, label, Icon], idx) => (
              <button
                key={key}
                type="button"
                aria-label={`Tampilan ${label}`}
                aria-pressed={viewport === key}
                onClick={() => setViewport(key)}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 min-h-[34px] font-body text-xs transition-colors ${
                  idx > 0 ? "border-l border-[var(--border)]" : ""
                } ${
                  viewport === key
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon size={13} aria-hidden="true" />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <p role="status" aria-live="polite" className="font-body text-xs">
          <span
            className={
              autosaveTone === "error"
                ? "font-medium text-[var(--status-error)]"
                : autosaveTone === "success"
                  ? "font-medium text-[var(--status-success)]"
                  : autosaveTone === "warning"
                    ? "font-medium text-[var(--status-warning)]"
                    : "text-[var(--text-tertiary)]"
            }
          >
            {autosaveLabel}
          </span>
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Panel editor seluler"
        className="lg:hidden sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 grid grid-cols-3 gap-1.5"
      >
        {(
          [
            ["layers", "Struktur"],
            ["canvas", "Kanvas"],
            ["inspector", "Properti"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mobilePane === key}
            onClick={() => setMobilePane(key)}
            className={`min-h-[40px] py-1.5 font-body text-xs font-medium border transition-colors ${
              mobilePane === key
                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 p-3 sm:p-4 grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)_330px] lg:h-[calc(100vh-140px)]">
        <div className={`${mobilePane === "layers" ? "block" : "hidden"} lg:block min-h-0`}>
          <LayersPanel
            sections={doc.sections}
            selectedSectionId={selectedSectionId}
            canEdit={canEdit}
            onSelectSection={(id) => {
              selectAndScroll(id);
              setMobilePane("canvas");
            }}
            onReorder={(activeId, overId) =>
              onUpdateDocument((prev) => reorderDocumentSections(prev, activeId, overId))
            }
            onToggleVisibility={(id) =>
              onUpdateDocument((prev) => toggleDocumentSectionVisibility(prev, id))
            }
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onAddSection={handleAddSection}
          />
        </div>

        <div
          ref={canvasRef}
          className={`${
            mobilePane === "canvas" ? "flex" : "hidden"
          } lg:flex justify-center overflow-y-auto border border-[var(--border)] bg-[var(--bg-secondary)] p-2 sm:p-4 min-h-[540px]`}
        >
          <div
            className={`bg-[var(--bg-primary)] border border-[var(--border-subtle)] overflow-x-hidden transition-all duration-200 ${
              viewport === "mobile"
                ? "w-full max-w-[390px]"
                : viewport === "tablet"
                  ? "w-full max-w-[768px]"
                  : "w-full"
            }`}
          >
            <DocumentRenderer
              key={canvasScreen}
              document={doc}
              invitationSlug={invitationSlug}
              invitationId={invitationId}
              guestName="Tamu Undangan"
              photoBoothPlacement="outside"
              applyDocumentTheme
              mode="editor"
              skipOpening={canvasScreen === "content"}
              selectedSectionId={selectedSectionId}
              onSelectSection={(id) => {
                setSelectedSectionId(id);
                setMobilePane("inspector");
              }}
            />
          </div>
        </div>

        <div className={`${mobilePane === "inspector" ? "block" : "hidden"} lg:block min-h-0`}>
          <PropertiesInspector
            document={doc}
            selectedSectionId={selectedSectionId}
            canEdit={canEdit}
            onUpdateDocument={onUpdateDocument}
            onMoveSection={(id, delta) =>
              onUpdateDocument((prev) => moveDocumentSectionByOffset(prev, id, delta))
            }
            onToggleVisibility={(id) =>
              onUpdateDocument((prev) => toggleDocumentSectionVisibility(prev, id))
            }
            onDuplicateSection={handleDuplicate}
            onDeleteSection={handleDelete}
            onOpenMediaPicker={onOpenMediaPicker}
          />
        </div>
      </div>
    </div>
  );
}
