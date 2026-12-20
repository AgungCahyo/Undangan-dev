"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Maximize2,
  Minus,
  Monitor,
  Plus,
  Redo2,
  Save,
  Smartphone,
  Tablet,
  Undo2,
} from "lucide-react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { getSectionDefinition } from "@/src/modules/invitations/registry";
import {
  addDocumentSection,
  clearSectionResponsiveOverrides,
  clearSectionStyleKey,
  deleteDocumentSection,
  duplicateDocumentSection,
  getNextSelectedIdAfterDelete,
  moveDocumentSectionByOffset,
  reorderDocumentSections,
  resetDocumentSectionStyle,
  toggleDocumentSectionLock,
  toggleDocumentSectionVisibility,
  updateSectionHiddenOn,
  updateSectionStyle,
} from "@/src/modules/editor/document-ops";
import {
  VIEWPORT_WIDTH_PX,
  type EditorViewport,
} from "@/src/modules/invitations/styles";
import type {
  InvitationDocumentV1,
  InvitationSectionType,
  SectionStyleFields,
} from "@/src/modules/invitations/schema";
import { LayersPanel } from "./LayersPanel";
import { PropertiesInspector } from "./PropertiesInspector";

export type AutosaveState = "idle" | "pending" | "saving" | "saved" | "error" | "conflict";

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
  dirty?: boolean;
  saving?: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onManualSave?: () => void;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onCommitDocument: (nextDoc: InvitationDocumentV1, coalesceKey?: string) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

const ZOOM_PRESETS = [0.5, 0.75, 0.9, 1, 1.15, 1.25] as const;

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
  dirty = false,
  saving = false,
  onUndo,
  onRedo,
  onManualSave,
  onUpdateDocument,
  onCommitDocument,
  onOpenMediaPicker,
}: VisualEditorStudioProps) {
  const [rawSelectedSectionId, setSelectedSectionId] = useState<string | null>(
    doc.sections[0]?.id ?? null
  );
  const [viewport, setViewport] = useState<EditorViewport>("desktop");
  const [canvasScreen, setCanvasScreen] = useState<"content" | "cover">("content");
  const [mobilePane, setMobilePane] = useState<"layers" | "canvas" | "inspector">("canvas");
  const [zoom, setZoom] = useState<number>(1);
  const [showHidden, setShowHidden] = useState<boolean>(true);
  const canvasScrollRef = useRef<HTMLDivElement>(null);

  // Derive valid selection cleanly without cascading effect renders
  const selectedSectionId =
    rawSelectedSectionId && doc.sections.some((s) => s.id === rawSelectedSectionId)
      ? rawSelectedSectionId
      : rawSelectedSectionId === null
        ? null
        : (doc.sections[0]?.id ?? null);

  const selectedSection = selectedSectionId
    ? doc.sections.find((s) => s.id === selectedSectionId)
    : undefined;

  const selectAndScroll = (sectionId: string | null) => {
    setSelectedSectionId(sectionId);
    if (sectionId) {
      setCanvasScreen("content");
      requestAnimationFrame(() => {
        const el = canvasScrollRef.current?.querySelector(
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

  // Synchronous add/duplicate eliminates React batched-updater stale closure bugs
  const handleAddSection = (type: InvitationSectionType) => {
    const res = addDocumentSection(doc, type, selectedSectionId ?? undefined);
    if (!res.createdId) return;
    onCommitDocument(res.document);
    setTimeout(() => selectAndScroll(res.createdId), 40);
  };

  const handleDuplicate = (sectionId: string) => {
    const res = duplicateDocumentSection(doc, sectionId);
    if (!res.createdId) return;
    onCommitDocument(res.document);
    setTimeout(() => selectAndScroll(res.createdId), 40);
  };

  const handleDelete = (sectionId: string) => {
    const target = doc.sections.find((s) => s.id === sectionId);
    if (!target || target.locked || doc.sections.length <= 1) return;
    const nextSelected =
      selectedSectionId === sectionId
        ? getNextSelectedIdAfterDelete(doc.sections, sectionId)
        : selectedSectionId;
    const nextDoc = deleteDocumentSection(doc, sectionId, { respectLock: true });
    onCommitDocument(nextDoc);
    setSelectedSectionId(nextSelected);
  };

  const handleMoveSection = (sectionId: string, delta: -1 | 1) => {
    onCommitDocument(
      moveDocumentSectionByOffset(doc, sectionId, delta, { respectLock: true })
    );
  };

  const handleReorder = (activeId: string, overId: string) => {
    onCommitDocument(
      reorderDocumentSections(doc, activeId, overId, { respectLock: true })
    );
  };

  const handleToggleVisibility = (sectionId: string) => {
    onCommitDocument(toggleDocumentSectionVisibility(doc, sectionId));
  };

  const handleToggleLock = (sectionId: string) => {
    onCommitDocument(toggleDocumentSectionLock(doc, sectionId));
  };

  const handleUpdateSectionStyle = (
    sectionId: string,
    patch: Partial<SectionStyleFields>,
    vp: EditorViewport,
    coalesceKey?: string
  ) => {
    onUpdateDocument(
      (prev) => updateSectionStyle(prev, sectionId, patch, vp),
      coalesceKey
    );
  };

  const handleClearSectionStyleKey = (
    sectionId: string,
    key: keyof SectionStyleFields,
    vp: EditorViewport
  ) => {
    onUpdateDocument((prev) => clearSectionStyleKey(prev, sectionId, key, vp));
  };

  const handleResetViewportOverrides = (
    sectionId: string,
    vp: "tablet" | "mobile"
  ) => {
    onCommitDocument(clearSectionResponsiveOverrides(doc, sectionId, vp));
  };

  const handleResetSectionStyle = (sectionId: string) => {
    onCommitDocument(resetDocumentSectionStyle(doc, sectionId));
  };

  const handleToggleHiddenOn = (
    sectionId: string,
    vp: EditorViewport,
    hidden: boolean
  ) => {
    onCommitDocument(updateSectionHiddenOn(doc, sectionId, vp, hidden));
  };

  const handleFitZoom = () => {
    const container = canvasScrollRef.current;
    if (!container) {
      setZoom(1);
      return;
    }
    const available = Math.max(300, container.clientWidth - 40);
    const targetWidth = VIEWPORT_WIDTH_PX[viewport];
    const ratio = Math.min(1, Math.max(0.45, Math.floor((available / targetWidth) * 20) / 20));
    setZoom(viewport === "desktop" ? 1 : ratio);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        Boolean(target?.isContentEditable);

      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (canEdit && onManualSave) onManualSave();
        return;
      }

      if (isTyping) return;

      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          onUndo();
        }
        return;
      }
      if (
        mod &&
        ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y")
      ) {
        if (canRedo) {
          e.preventDefault();
          onRedo();
        }
        return;
      }
      if (mod && e.key.toLowerCase() === "d" && canEdit && selectedSectionId) {
        e.preventDefault();
        handleDuplicate(selectedSectionId);
        return;
      }
      if (e.key === "Escape") {
        setSelectedSectionId(null);
        return;
      }
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        canEdit &&
        selectedSection &&
        !selectedSection.locked &&
        doc.sections.length > 1
      ) {
        e.preventDefault();
        handleDelete(selectedSection.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const autosaveLabel =
    autosaveState === "saving"
      ? "Menyimpan..."
      : autosaveState === "pending"
        ? "Belum tersimpan"
        : autosaveState === "saved"
          ? "Tersimpan otomatis"
          : autosaveState === "conflict"
            ? "Konflik revisi"
            : autosaveState === "error"
              ? autosaveError || "Gagal menyimpan"
              : "Siap disunting";

  const frameWidth =
    viewport === "mobile"
      ? `${VIEWPORT_WIDTH_PX.mobile}px`
      : viewport === "tablet"
        ? `${VIEWPORT_WIDTH_PX.tablet}px`
        : "100%";

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-80px)] bg-[var(--bg-secondary)]">
      {/* Studio Toolbar */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* History */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canEdit || !canUndo}
            onClick={onUndo}
            title="Urungkan (Ctrl/Cmd+Z)"
            aria-label="Urungkan perubahan terakhir"
            className="btn-editorial-sm !px-2 min-h-[34px]"
          >
            <Undo2 size={13} aria-hidden="true" />
            <span className="hidden xl:inline">Urungkan</span>
          </button>
          <button
            type="button"
            disabled={!canEdit || !canRedo}
            onClick={onRedo}
            title="Ulangi (Ctrl/Cmd+Shift+Z)"
            aria-label="Ulangi perubahan"
            className="btn-editorial-sm !px-2 min-h-[34px]"
          >
            <Redo2 size={13} aria-hidden="true" />
            <span className="hidden xl:inline">Ulangi</span>
          </button>
          <span className="font-body text-[11px] tabular-nums text-[var(--text-tertiary)] pl-1 hidden xl:inline">
            {undoCount} riwayat
          </span>
        </div>

        {/* Screen + Viewport + Zoom */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
            role="group"
            aria-label="Tampilan layar undangan"
          >
            <button
              type="button"
              aria-pressed={canvasScreen === "content"}
              onClick={() => setCanvasScreen("content")}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1 min-h-[32px] font-body text-[11px] transition-colors ${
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
              onClick={() => {
                setCanvasScreen("cover");
                setSelectedSectionId(null);
              }}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1 min-h-[32px] font-body text-[11px] border-l border-[var(--border)] transition-colors ${
                canvasScreen === "cover"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sampul
            </button>
          </div>

          <div
            className="hidden sm:inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
            role="group"
            aria-label="Ukuran layar kanvas"
          >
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
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-1 min-h-[32px] font-body text-[11px] transition-colors ${
                  idx > 0 ? "border-l border-[var(--border)]" : ""
                } ${
                  viewport === key
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon size={12} aria-hidden="true" />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>

          <div
            className="hidden md:inline-flex items-center border border-[var(--border)] bg-[var(--bg-primary)]"
            aria-label="Skala zoom kanvas"
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
              aria-label="Perkecil kanvas"
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Minus size={12} />
            </button>
            <select
              value={String(zoom)}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Pilih persentase zoom"
              className="bg-transparent px-1.5 py-1 font-body text-[11px] tabular-nums text-[var(--text-primary)] focus:outline-none"
            >
              {ZOOM_PRESETS.map((z) => (
                <option key={z} value={String(z)}>
                  {Math.round(z * 100)}%
                </option>
              ))}
              {!ZOOM_PRESETS.some((z) => z === zoom) && (
                <option value={String(zoom)}>{Math.round(zoom * 100)}%</option>
              )}
            </select>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
              aria-label="Perbesar kanvas"
              className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Plus size={12} />
            </button>
            <button
              type="button"
              onClick={handleFitZoom}
              title="Sesuaikan layar"
              aria-label="Sesuaikan ukuran kanvas"
              className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Maximize2 size={11} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowHidden((v) => !v)}
            title={showHidden ? "Sembunyikan bagian tersembunyi di kanvas" : "Tampilkan indikator bagian tersembunyi"}
            aria-pressed={showHidden}
            className={`hidden sm:inline-flex items-center gap-1 border px-2 py-1 min-h-[32px] font-body text-[11px] transition-colors ${
              showHidden
                ? "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                : "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
            }`}
          >
            {showHidden ? <Eye size={12} /> : <EyeOff size={12} />}
            <span className="hidden lg:inline">
              {showHidden ? "Tampil Semua" : "Mode Live"}
            </span>
          </button>
        </div>

        {/* Autosave Status + Retry */}
        <div className="flex items-center gap-2">
          <p role="status" aria-live="polite" className="font-body text-[11px] flex items-center gap-1">
            {(autosaveState === "error" || autosaveState === "conflict") && (
              <AlertTriangle size={12} className="text-[var(--status-error)] shrink-0" />
            )}
            <span
              className={`max-w-[160px] truncate ${
                autosaveState === "error" || autosaveState === "conflict"
                  ? "font-medium text-[var(--status-error)]"
                  : autosaveState === "saved"
                    ? "font-medium text-[var(--status-success)]"
                    : autosaveState === "pending"
                      ? "font-medium text-[var(--status-warning)]"
                      : "text-[var(--text-tertiary)]"
              }`}
              title={autosaveError || autosaveLabel}
            >
              {autosaveLabel}
            </span>
          </p>
          {canEdit && onManualSave && (autosaveState === "error" || dirty) && (
            <button
              type="button"
              disabled={saving}
              onClick={onManualSave}
              className="btn-editorial-sm !min-h-[30px] !py-1 !px-2.5 !text-[11px]"
            >
              <Save size={11} />
              {autosaveState === "error" ? "Coba Lagi" : "Simpan"}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Pane Switcher */}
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
            className={`min-h-[38px] py-1.5 font-body text-xs font-medium border transition-colors ${
              mobilePane === key
                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 3-Pane Workspace */}
      <div className="flex-1 p-3 sm:p-4 grid gap-3 lg:grid-cols-[276px_minmax(0,1fr)_336px] lg:h-[calc(100vh-170px)]">
        <div className={`${mobilePane === "layers" ? "block" : "hidden"} lg:block min-h-0`}>
          <LayersPanel
            sections={doc.sections}
            selectedSectionId={selectedSectionId}
            canEdit={canEdit}
            onSelectSection={(id) => {
              selectAndScroll(id);
              setMobilePane("canvas");
            }}
            onReorder={handleReorder}
            onMoveByOffset={handleMoveSection}
            onToggleVisibility={handleToggleVisibility}
            onToggleLock={handleToggleLock}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onAddSection={handleAddSection}
          />
        </div>

        {/* Canvas Container */}
        <div
          ref={canvasScrollRef}
          className={`${
            mobilePane === "canvas" ? "flex" : "hidden"
          } lg:flex justify-center overflow-auto border border-[var(--border)] bg-[var(--bg-secondary)] p-2 sm:p-5 min-h-[540px]`}
        >
          <div
            className="transition-all duration-200 flex justify-center w-full"
            style={{
              width: viewport === "desktop" ? "100%" : frameWidth,
              maxWidth: "100%",
              zoom: zoom === 1 ? undefined : zoom,
            }}
          >
            <div
              className={`bg-[var(--bg-primary)] border border-[var(--border)] shadow-xs overflow-x-hidden w-full`}
              style={
                viewport !== "desktop"
                  ? { width: frameWidth, maxWidth: frameWidth }
                  : undefined
              }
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
                previewViewport={viewport}
                showHiddenSections={showHidden}
                skipOpening={canvasScreen === "content"}
                selectedSectionId={selectedSectionId}
                onSelectSection={(id) => {
                  setSelectedSectionId(id);
                  setMobilePane("inspector");
                }}
                quickActions={{
                  canEdit,
                  canDelete: doc.sections.length > 1,
                  onMoveUp: (id) => handleMoveSection(id, -1),
                  onMoveDown: (id) => handleMoveSection(id, 1),
                  onToggleVisibility: handleToggleVisibility,
                  onToggleLock: handleToggleLock,
                  onDuplicate: handleDuplicate,
                  onDelete: handleDelete,
                }}
              />
            </div>
          </div>
        </div>

        <div className={`${mobilePane === "inspector" ? "block" : "hidden"} lg:block min-h-0`}>
          <PropertiesInspector
            document={doc}
            selectedSectionId={selectedSectionId}
            viewport={viewport}
            canEdit={canEdit}
            onChangeViewport={setViewport}
            onUpdateDocument={onUpdateDocument}
            onUpdateSectionStyle={handleUpdateSectionStyle}
            onClearSectionStyleKey={handleClearSectionStyleKey}
            onResetViewportOverrides={handleResetViewportOverrides}
            onResetSectionStyle={handleResetSectionStyle}
            onToggleHiddenOn={handleToggleHiddenOn}
            onMoveSection={handleMoveSection}
            onToggleVisibility={handleToggleVisibility}
            onToggleLock={handleToggleLock}
            onDuplicateSection={handleDuplicate}
            onDeleteSection={handleDelete}
            onOpenMediaPicker={onOpenMediaPicker}
          />
        </div>
      </div>

      {/* Bottom Studio Status Bar */}
      <footer className="hidden sm:flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-1.5 font-body text-[10px] text-[var(--text-tertiary)]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="tabular-nums uppercase tracking-[0.12em]">
            {viewport} · {VIEWPORT_WIDTH_PX[viewport]}px
          </span>
          <span className="tabular-nums">Zoom {Math.round(zoom * 100)}%</span>
          <span className="truncate">
            Aktif:{" "}
            <strong className="text-[var(--text-secondary)] font-medium">
              {selectedSection
                ? getSectionDefinition(selectedSection.type).label
                : "Sampul & Pengaturan Global"}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span>Ctrl/Cmd+Z Batal · Ctrl/Cmd+D Duplikasi · Ctrl/Cmd+S Simpan</span>
        </div>
      </footer>
    </div>
  );
}
