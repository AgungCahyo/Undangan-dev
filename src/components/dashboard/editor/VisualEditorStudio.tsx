"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Hand,
  Layers,
  Maximize2,
  Minus,
  Monitor,
  PanelLeftOpen,
  PanelRightOpen,
  Pencil,
  Plus,
  Redo2,
  Save,
  Send,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Undo2,
  Users,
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
import {
  COLLAPSED_RAIL_WIDTH,
  LEFT_PANEL_MAX,
  LEFT_PANEL_MIN,
  RIGHT_PANEL_MAX,
  RIGHT_PANEL_MIN,
  computeEffectivePanelWidths,
} from "./studio-panel-prefs";
import {
  useStudioBreakpoint,
  useStudioPanelPrefs,
} from "./useStudioPanelPrefs";

export type AutosaveState = "idle" | "pending" | "saving" | "saved" | "error" | "conflict";

export interface StudioWorkspaceChrome {
  title: string;
  slug: string;
  lifecycleLabel: string;
  hasUnpublishedChanges: boolean;
  isPublished: boolean;
  readinessReady: boolean;
  readinessMissingCount: number;
  showReadiness: boolean;
  publishing: boolean;
  onToggleReadiness: () => void;
  onOpenViewMode: (mode: "edit" | "operations" | "preview") => void;
  onPublish: () => void;
}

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
  workspaceChrome?: StudioWorkspaceChrome;
  banners?: ReactNode;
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

const ZOOM_PRESETS = [0.5, 0.75, 0.9, 1, 1.15, 1.25, 1.5] as const;

type OverlayDrawer = "none" | "layers" | "inspector";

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
  workspaceChrome,
  banners,
  onUndo,
  onRedo,
  onManualSave,
  onUpdateDocument,
  onCommitDocument,
  onOpenMediaPicker,
}: VisualEditorStudioProps) {
  const breakpoint = useStudioBreakpoint();
  const {
    prefs,
    setLeftWidth,
    setRightWidth,
    setLeftCollapsed,
    setRightCollapsed,
    toggleLeftCollapsed,
    toggleRightCollapsed,
    resetPanelWidths,
  } = useStudioPanelPrefs();

  const [rawSelectedSectionId, setSelectedSectionId] = useState<string | null>(
    doc.sections[0]?.id ?? null
  );
  const [viewport, setViewport] = useState<EditorViewport>("desktop");
  const [canvasScreen, setCanvasScreen] = useState<"content" | "cover">("content");
  const [overlayDrawer, setOverlayDrawer] = useState<OverlayDrawer>("none");
  const [zoom, setZoom] = useState<number>(1);
  const [showHidden, setShowHidden] = useState<boolean>(true);
  const [panToolActive, setPanToolActive] = useState<boolean>(false);
  const [spaceHeld, setSpaceHeld] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [activeResizeSide, setActiveResizeSide] = useState<"left" | "right" | null>(null);
  const [workspaceWidth, setWorkspaceWidth] = useState<number>(0);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const resizeDragRef = useRef<{
    side: "left" | "right";
    startX: number;
    startWidth: number;
  } | null>(null);
  const panDragRef = useRef<{
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
    moved: boolean;
  } | null>(null);

  const isPanMode = panToolActive || spaceHeld;
  const isDesktop = breakpoint === "desktop";
  const isTablet = breakpoint === "tablet";
  const isMobile = breakpoint === "mobile";

  // Track desktop workspace width so canvas always keeps usable space
  useEffect(() => {
    const el = workspaceRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0;
      if (next > 0) setWorkspaceWidth(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const effectiveWidths = computeEffectivePanelWidths(workspaceWidth, prefs);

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
    const available = Math.max(280, container.clientWidth - 48);
    if (viewport === "desktop") {
      setZoom(1);
      return;
    }
    const targetWidth = VIEWPORT_WIDTH_PX[viewport];
    const ratio = Math.min(1, Math.max(0.45, Math.floor((available / targetWidth) * 20) / 20));
    setZoom(ratio);
  };

  // Resize Handle Pointer & Keyboard Handlers
  const startResize = (side: "left" | "right", e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeDragRef.current = {
      side,
      startX: e.clientX,
      startWidth: side === "left" ? effectiveWidths.left : effectiveWidths.right,
    };
    setActiveResizeSide(side);
  };

  const handleResizeMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = resizeDragRef.current;
    if (!drag) return;
    const delta = e.clientX - drag.startX;
    if (drag.side === "left") {
      setLeftWidth(drag.startWidth + delta);
    } else {
      setRightWidth(drag.startWidth - delta);
    }
  };

  const endResize = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizeDragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resizeDragRef.current = null;
    setActiveResizeSide(null);
  };

  const handleResizeKeyDown = (
    side: "left" | "right",
    e: ReactKeyboardEvent<HTMLDivElement>
  ) => {
    const step = e.shiftKey ? 40 : 16;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (side === "left") setLeftWidth(prefs.leftWidth - step);
      else setRightWidth(prefs.rightWidth + step);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (side === "left") setLeftWidth(prefs.leftWidth + step);
      else setRightWidth(prefs.rightWidth - step);
    } else if (e.key === "Home") {
      e.preventDefault();
      resetPanelWidths();
    }
  };

  // Canvas Pan Handlers (Hand mode, Spacebar hold, or middle-mouse drag)
  const beginPan = (e: ReactPointerEvent<HTMLDivElement>) => {
    const isMiddleButton = e.button === 1;
    if (!isPanMode && !isMiddleButton) return;
    const scroller = canvasScrollRef.current;
    if (!scroller) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startScrollLeft: scroller.scrollLeft,
      startScrollTop: scroller.scrollTop,
      moved: false,
    };
    setIsPanning(true);
  };

  const movePan = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = panDragRef.current;
    const scroller = canvasScrollRef.current;
    if (!drag || !scroller) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true;
    scroller.scrollLeft = drag.startScrollLeft - dx;
    scroller.scrollTop = drag.startScrollTop - dy;
  };

  const endPan = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!panDragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    panDragRef.current = null;
    setIsPanning(false);
  };

  // Keyboard shortcuts (including Spacebar pan hold + Escape closes overlays first)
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

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setSpaceHeld(true);
        return;
      }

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
        if (overlayDrawer !== "none") {
          setOverlayDrawer("none");
        } else if (panToolActive) {
          setPanToolActive(false);
        } else {
          setSelectedSectionId(null);
        }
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

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setSpaceHeld(false);
        panDragRef.current = null;
        setIsPanning(false);
      }
    };

    const handleWindowBlur = () => {
      setSpaceHeld(false);
      setIsPanning(false);
      panDragRef.current = null;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
    };
  });

  const autosaveLabel =
    autosaveState === "saving"
      ? "Menyimpan Perubahan..."
      : autosaveState === "pending"
        ? "Ada Perubahan"
        : autosaveState === "saved"
          ? "Tersimpan"
          : autosaveState === "conflict"
            ? "Perlu Dimuat Ulang"
            : autosaveState === "error"
              ? autosaveError || "Gagal Menyimpan"
              : "Siap Diedit";

  const frameWidth =
    viewport === "mobile"
      ? `${VIEWPORT_WIDTH_PX.mobile}px`
      : viewport === "tablet"
        ? `${VIEWPORT_WIDTH_PX.tablet}px`
        : "100%";

  const layersNode = (
    <LayersPanel
      embedded
      sections={doc.sections}
      selectedSectionId={selectedSectionId}
      canEdit={canEdit}
      onCollapse={() => {
        if (isDesktop) setLeftCollapsed(true);
        else setOverlayDrawer("none");
      }}
      onSelectSection={(id) => {
        selectAndScroll(id);
        if (!isDesktop) setOverlayDrawer("none");
      }}
      onReorder={handleReorder}
      onMoveByOffset={handleMoveSection}
      onToggleVisibility={handleToggleVisibility}
      onToggleLock={handleToggleLock}
      onDuplicate={handleDuplicate}
      onDelete={handleDelete}
      onAddSection={handleAddSection}
    />
  );

  const inspectorNode = (
    <PropertiesInspector
      embedded
      document={doc}
      selectedSectionId={selectedSectionId}
      viewport={viewport}
      canEdit={canEdit}
      onCollapse={() => {
        if (isDesktop) setRightCollapsed(true);
        else setOverlayDrawer("none");
      }}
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
  );

  return (
    <div
      className={`flex flex-col min-h-0 flex-1 overflow-hidden bg-[var(--bg-secondary)] ${
        activeResizeSide ? "select-none cursor-col-resize" : ""
      }`}
    >
      {/* Unified Compact Top Studio Toolbar */}
      <header className="shrink-0 z-30 h-12 border-b border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 sm:px-3.5 flex items-center justify-between gap-2">
        {/* Left Group: Back + Invitation Name + Status */}
        <div className="flex items-center gap-2 min-w-0 flex-1 lg:flex-initial lg:max-w-[300px] xl:max-w-[340px]">
          {workspaceChrome && (
            <Link
              href="/dashboard"
              title="Kembali ke Dashboard"
              aria-label="Kembali ke Dashboard"
              className="shrink-0 inline-flex items-center justify-center w-8 h-8 border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)] transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={1.6} />
            </Link>
          )}

          {workspaceChrome ? (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-display text-sm sm:text-base font-medium leading-tight truncate text-[var(--text-primary)]">
                  {workspaceChrome.title}
                </h1>
                <button
                  type="button"
                  onClick={workspaceChrome.onToggleReadiness}
                  title={
                    workspaceChrome.readinessReady
                      ? `${workspaceChrome.lifecycleLabel} · Kesiapan lengkap`
                      : `${workspaceChrome.lifecycleLabel} · ${workspaceChrome.readinessMissingCount} item kesiapan belum lengkap`
                  }
                  aria-label="Toggle checklist kesiapan publikasi"
                  aria-expanded={workspaceChrome.showReadiness}
                  className={`hidden sm:inline-flex items-center gap-1 shrink-0 border px-1.5 py-0.5 font-body text-[10px] leading-none transition-colors ${
                    workspaceChrome.readinessReady
                      ? "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--accent)] hover:border-[var(--accent)]"
                      : "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500"
                  }`}
                >
                  {workspaceChrome.readinessReady ? (
                    <CheckCircle2 size={10} />
                  ) : (
                    <AlertCircle size={10} />
                  )}
                  <span className="hidden xl:inline whitespace-nowrap">
                    {workspaceChrome.lifecycleLabel}
                    {workspaceChrome.isPublished &&
                    (dirty || workspaceChrome.hasUnpublishedChanges)
                      ? " · Draft"
                      : ""}
                  </span>
                </button>
              </div>
              <p className="hidden sm:block font-body text-[10px] text-[var(--text-tertiary)] leading-tight truncate">
                /i/{workspaceChrome.slug}
              </p>
            </div>
          ) : (
            <span className="font-body text-xs font-medium text-[var(--text-secondary)] truncate">
              Visual Studio
            </span>
          )}
        </div>

        {/* Center Group: Undo/Redo + Screen + Viewport (Desktop & Tablet) */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          {/* History */}
          <div className="inline-flex items-center border border-[var(--border)] bg-[var(--bg-primary)]">
            <button
              type="button"
              disabled={!canEdit || !canUndo}
              onClick={onUndo}
              title={`Urungkan (Ctrl/Cmd+Z) · ${undoCount} riwayat`}
              aria-label="Urungkan perubahan terakhir"
              className="w-8 h-8 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
            >
              <Undo2 size={13} aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canEdit || !canRedo}
              onClick={onRedo}
              title="Ulangi (Ctrl/Cmd+Shift+Z)"
              aria-label="Ulangi perubahan"
              className="w-8 h-8 border-l border-[var(--border)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
            >
              <Redo2 size={13} aria-hidden="true" />
            </button>
          </div>

          {/* Screen Switch */}
          <div
            className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
            role="group"
            aria-label="Tampilan layar undangan"
          >
            <button
              type="button"
              aria-pressed={canvasScreen === "content"}
              onClick={() => setCanvasScreen("content")}
              className={`h-8 px-2.5 font-body text-[11px] whitespace-nowrap transition-colors ${
                canvasScreen === "content"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Isi
            </button>
            <button
              type="button"
              aria-pressed={canvasScreen === "cover"}
              onClick={() => {
                setCanvasScreen("cover");
                setSelectedSectionId(null);
              }}
              className={`h-8 px-2.5 border-l border-[var(--border)] font-body text-[11px] whitespace-nowrap transition-colors ${
                canvasScreen === "cover"
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sampul
            </button>
          </div>

          {/* Viewport Switcher */}
          <div
            className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
            role="group"
            aria-label="Ukuran layar kanvas"
          >
            {(
              [
                ["desktop", "Desktop", Monitor],
                ["tablet", "Tablet", Tablet],
                ["mobile", "HP", Smartphone],
              ] as const
            ).map(([key, label, Icon], idx) => (
              <button
                key={key}
                type="button"
                title={`Pratinjau ${label} (${VIEWPORT_WIDTH_PX[key]}px)`}
                aria-label={`Tampilan ${label}`}
                aria-pressed={viewport === key}
                onClick={() => setViewport(key)}
                className={`h-8 inline-flex items-center gap-1 px-2 font-body text-[11px] whitespace-nowrap transition-colors ${
                  idx > 0 ? "border-l border-[var(--border)]" : ""
                } ${
                  viewport === key
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon size={13} aria-hidden="true" />
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Group: Save status + Preview + Mode switches + Publish */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Tablet Drawer Toggle Buttons */}
          {isTablet && (
            <div className="hidden md:flex lg:hidden items-center gap-1 mr-1">
              <button
                type="button"
                aria-pressed={overlayDrawer === "layers"}
                onClick={() =>
                  setOverlayDrawer((d) => (d === "layers" ? "none" : "layers"))
                }
                title="Buka panel Struktur"
                aria-label="Buka panel Struktur"
                className={`h-8 px-2 border inline-flex items-center gap-1 font-body text-[11px] transition-colors ${
                  overlayDrawer === "layers"
                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                }`}
              >
                <Layers size={13} />
                <span className="hidden sm:inline">Struktur</span>
              </button>
              <button
                type="button"
                aria-pressed={overlayDrawer === "inspector"}
                onClick={() =>
                  setOverlayDrawer((d) => (d === "inspector" ? "none" : "inspector"))
                }
                title="Buka panel Properti"
                aria-label="Buka panel Properti"
                className={`h-8 px-2 border inline-flex items-center gap-1 font-body text-[11px] transition-colors ${
                  overlayDrawer === "inspector"
                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                }`}
              >
                <SlidersHorizontal size={13} />
                <span className="hidden sm:inline">Properti</span>
              </button>
            </div>
          )}

          {/* Mobile compact Undo/Redo */}
          <div className="flex md:hidden items-center border border-[var(--border)] bg-[var(--bg-primary)]">
            <button
              type="button"
              disabled={!canEdit || !canUndo}
              onClick={onUndo}
              aria-label="Urungkan"
              className="w-7 h-8 inline-flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-35"
            >
              <Undo2 size={13} />
            </button>
            <button
              type="button"
              disabled={!canEdit || !canRedo}
              onClick={onRedo}
              aria-label="Ulangi"
              className="w-7 h-8 border-l border-[var(--border)] inline-flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-35"
            >
              <Redo2 size={13} />
            </button>
          </div>

          {/* Autosave status */}
          <div
            role="status"
            aria-live="polite"
            className="hidden sm:flex items-center gap-1 pr-1 font-body text-[11px]"
            title={autosaveError || autosaveLabel}
          >
            {autosaveState === "error" || autosaveState === "conflict" ? (
              <AlertTriangle size={12} className="text-[var(--status-error)] shrink-0" />
            ) : (
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  autosaveState === "saving"
                    ? "bg-[var(--accent)] animate-pulse"
                    : autosaveState === "pending"
                      ? "bg-amber-500"
                      : autosaveState === "saved"
                        ? "bg-emerald-600"
                        : "bg-[var(--border)]"
                }`}
                aria-hidden="true"
              />
            )}
            <span
              className={`hidden xl:inline max-w-[110px] truncate ${
                autosaveState === "error" || autosaveState === "conflict"
                  ? "text-[var(--status-error)] font-medium"
                  : autosaveState === "pending"
                    ? "text-amber-800"
                    : "text-[var(--text-tertiary)]"
              }`}
            >
              {autosaveLabel}
            </span>
          </div>

          {canEdit && onManualSave && (autosaveState === "error" || dirty) && (
            <button
              type="button"
              disabled={saving}
              onClick={onManualSave}
              title={autosaveState === "error" ? "Coba simpan ulang" : "Simpan draft (Ctrl/Cmd+S)"}
              className="h-8 px-2.5 inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-50 transition-colors"
            >
              <Save size={12} />
              <span className="hidden sm:inline">
                {saving ? "Menyimpan..." : autosaveState === "error" ? "Coba Lagi" : "Simpan"}
              </span>
            </button>
          )}

          {workspaceChrome && (
            <>
              <div className="hidden lg:inline-flex items-center border border-[var(--border)] bg-[var(--bg-primary)]">
                <button
                  type="button"
                  onClick={() => workspaceChrome.onOpenViewMode("edit")}
                  title="Buka Form Cepat"
                  aria-label="Buka Form Cepat"
                  className="h-8 px-2 inline-flex items-center gap-1 font-body text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  <Pencil size={12} />
                  <span className="hidden 2xl:inline">Form</span>
                </button>
                <button
                  type="button"
                  onClick={() => workspaceChrome.onOpenViewMode("operations")}
                  title="Buka Operasional (Tamu, RSVP, QR)"
                  aria-label="Buka Operasional"
                  className="h-8 px-2 border-l border-[var(--border)] inline-flex items-center gap-1 font-body text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  <Users size={12} />
                  <span className="hidden 2xl:inline">Tamu</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => workspaceChrome.onOpenViewMode("preview")}
                title="Pratinjau Draft Penuh"
                aria-label="Pratinjau Draft Penuh"
                className="h-8 px-2.5 inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-[11px] text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
              >
                <Eye size={13} />
                <span className="hidden sm:inline">Pratinjau</span>
              </button>

              {canEdit && (
                <button
                  type="button"
                  disabled={workspaceChrome.publishing}
                  onClick={workspaceChrome.onPublish}
                  className="h-8 px-3 inline-flex items-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-[11px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
                >
                  <Send size={12} />
                  <span>{workspaceChrome.publishing ? "Proses..." : "Publikasikan"}</span>
                </button>
              )}

              {workspaceChrome.isPublished && (
                <Link
                  href={`/i/${workspaceChrome.slug}`}
                  target="_blank"
                  title="Buka undangan publik"
                  aria-label="Buka undangan publik"
                  className="hidden sm:inline-flex items-center justify-center w-8 h-8 border border-[var(--border-subtle)] text-[var(--accent)] hover:border-[var(--accent)] transition-colors"
                >
                  <ExternalLink size={13} />
                </Link>
              )}
            </>
          )}
        </div>
      </header>

      {/* Docked Workspace Banners (Readiness / Recovery / Conflict / Feedback) */}
      {banners && (
        <div className="shrink-0 max-h-[38dvh] overflow-y-auto z-20">{banners}</div>
      )}

      {/* Mobile Slim Screen & Mode Sub-bar */}
      <div className="md:hidden shrink-0 h-9 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex border border-[var(--border)] bg-[var(--bg-elevated)]">
          <button
            type="button"
            aria-pressed={canvasScreen === "content"}
            onClick={() => setCanvasScreen("content")}
            className={`px-2.5 py-1 font-body text-[11px] ${
              canvasScreen === "content"
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Isi
          </button>
          <button
            type="button"
            aria-pressed={canvasScreen === "cover"}
            onClick={() => {
              setCanvasScreen("cover");
              setSelectedSectionId(null);
            }}
            className={`px-2.5 py-1 border-l border-[var(--border)] font-body text-[11px] ${
              canvasScreen === "cover"
                ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Sampul
          </button>
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          {autosaveState === "error" || autosaveState === "conflict" ? (
            <span className="font-body text-[10px] text-[var(--status-error)] font-medium truncate">
              {autosaveLabel}
            </span>
          ) : (
            <span className="font-body text-[10px] text-[var(--text-tertiary)] truncate">
              {autosaveLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowHidden((v) => !v)}
            aria-label={showHidden ? "Mode Live" : "Tampilkan semua"}
            className={`p-1 border ${
              showHidden
                ? "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                : "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
            }`}
          >
            {showHidden ? <Eye size={12} /> : <EyeOff size={12} />}
          </button>
        </div>
      </div>

      {/* Main Horizontal Multi-Panel Workspace */}
      <div
        ref={workspaceRef}
        className="flex-1 min-h-0 min-w-0 relative flex overflow-hidden bg-[var(--bg-secondary)]"
      >
        {/* Desktop LEFT SIDEBAR — STRUCTURE */}
        {isDesktop &&
          (prefs.leftCollapsed ? (
            <button
              type="button"
              onClick={toggleLeftCollapsed}
              title="Buka panel Struktur"
              aria-label="Buka panel Struktur"
              style={{ width: COLLAPSED_RAIL_WIDTH }}
              className="hidden lg:flex shrink-0 h-full flex-col items-center justify-start pt-3 gap-3 border-r border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors"
            >
              <PanelLeftOpen size={14} />
              <span className="font-body text-[10px] uppercase tracking-[0.16em] [writing-mode:vertical-rl] rotate-180">
                Struktur
              </span>
            </button>
          ) : (
            <>
              <div
                style={{ width: effectiveWidths.left }}
                className="hidden lg:flex shrink-0 h-full min-h-0 flex-col overflow-hidden border-r border-[var(--border)] bg-[var(--bg-elevated)]"
              >
                {layersNode}
              </div>

              {/* Left Resize Handle */}
              <div
                role="separator"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label="Ubah lebar panel Struktur"
                aria-valuemin={LEFT_PANEL_MIN}
                aria-valuemax={LEFT_PANEL_MAX}
                aria-valuenow={effectiveWidths.left}
                title="Seret untuk mengubah lebar · Klik ganda untuk reset"
                onPointerDown={(e) => startResize("left", e)}
                onPointerMove={handleResizeMove}
                onPointerUp={endResize}
                onPointerCancel={endResize}
                onDoubleClick={resetPanelWidths}
                onKeyDown={(e) => handleResizeKeyDown("left", e)}
                className="hidden lg:flex w-[6px] -mx-[3px] z-20 shrink-0 cursor-col-resize items-center justify-center group focus:outline-none"
              >
                <span
                  className={`h-full w-[2px] transition-colors ${
                    activeResizeSide === "left"
                      ? "bg-[var(--accent)]"
                      : "bg-transparent group-hover:bg-[var(--accent)]/60 group-focus-visible:bg-[var(--accent)]"
                  }`}
                />
              </div>
            </>
          ))}

        {/* CENTER — INDEPENDENT SCROLL / ZOOM / PAN CANVAS */}
        <main className="flex-1 min-w-0 h-full min-h-0 relative flex flex-col overflow-hidden">
          <div
            ref={canvasScrollRef}
            onPointerDown={beginPan}
            onPointerMove={movePan}
            onPointerUp={endPan}
            onPointerCancel={endPan}
            className={`flex-1 min-h-0 min-w-0 overflow-auto p-3 sm:p-5 lg:p-6 bg-[var(--bg-secondary)] bg-[radial-gradient(var(--border)_0.8px,transparent_0.8px)] [background-size:20px_20px] ${
              isPanMode
                ? isPanning
                  ? "cursor-grabbing select-none"
                  : "cursor-grab select-none"
                : ""
            }`}
          >
            {/* Interactive pan shield prevents accidental section clicks while hand/space panning */}
            {isPanMode && (
              <div
                aria-hidden="true"
                className="fixed inset-0 z-10 pointer-events-none"
              />
            )}

            <div className="min-w-full w-max mx-auto flex flex-col items-center">
              {viewport !== "desktop" && (
                <div className="mb-2 px-2.5 py-0.5 border border-[var(--border)] bg-[var(--bg-elevated)] font-body text-[10px] uppercase tracking-[0.12em] text-[var(--text-tertiary)] tabular-nums">
                  {viewport} · {VIEWPORT_WIDTH_PX[viewport]}px
                </div>
              )}

              <div
                className={`transition-[width] duration-200 ${
                  isPanMode ? "pointer-events-none" : ""
                }`}
                style={{
                  width:
                    viewport === "desktop"
                      ? zoom > 1
                        ? `${Math.round(zoom * 100)}%`
                        : "100%"
                      : frameWidth,
                  maxWidth: viewport === "desktop" && zoom <= 1 ? "100%" : undefined,
                  zoom: zoom === 1 ? undefined : zoom,
                }}
              >
                <div
                  className="bg-[var(--bg-primary)] border border-[var(--border)] shadow-sm overflow-x-hidden w-full"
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
                      if (isPanMode) return;
                      setSelectedSectionId(id);
                      if (isMobile) setOverlayDrawer("inspector");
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
          </div>
        </main>

        {/* Desktop RIGHT SIDEBAR — PROPERTIES */}
        {isDesktop &&
          (prefs.rightCollapsed ? (
            <button
              type="button"
              onClick={toggleRightCollapsed}
              title="Buka panel Properti"
              aria-label="Buka panel Properti"
              style={{ width: COLLAPSED_RAIL_WIDTH }}
              className="hidden lg:flex shrink-0 h-full flex-col items-center justify-start pt-3 gap-3 border-l border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors"
            >
              <PanelRightOpen size={14} />
              <span className="font-body text-[10px] uppercase tracking-[0.16em] [writing-mode:vertical-rl]">
                Properti
              </span>
            </button>
          ) : (
            <>
              {/* Right Resize Handle */}
              <div
                role="separator"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label="Ubah lebar panel Properti"
                aria-valuemin={RIGHT_PANEL_MIN}
                aria-valuemax={RIGHT_PANEL_MAX}
                aria-valuenow={effectiveWidths.right}
                title="Seret untuk mengubah lebar · Klik ganda untuk reset"
                onPointerDown={(e) => startResize("right", e)}
                onPointerMove={handleResizeMove}
                onPointerUp={endResize}
                onPointerCancel={endResize}
                onDoubleClick={resetPanelWidths}
                onKeyDown={(e) => handleResizeKeyDown("right", e)}
                className="hidden lg:flex w-[6px] -mx-[3px] z-20 shrink-0 cursor-col-resize items-center justify-center group focus:outline-none"
              >
                <span
                  className={`h-full w-[2px] transition-colors ${
                    activeResizeSide === "right"
                      ? "bg-[var(--accent)]"
                      : "bg-transparent group-hover:bg-[var(--accent)]/60 group-focus-visible:bg-[var(--accent)]"
                  }`}
                />
              </div>

              <div
                style={{ width: effectiveWidths.right }}
                className="hidden lg:flex shrink-0 h-full min-h-0 flex-col overflow-hidden border-l border-[var(--border)] bg-[var(--bg-elevated)]"
              >
                {inspectorNode}
              </div>
            </>
          ))}

        {/* Tablet SLIDE-OVER DRAWERS (768px – 1023px) */}
        {isTablet && overlayDrawer !== "none" && (
          <>
            <div
              onClick={() => setOverlayDrawer("none")}
              aria-hidden="true"
              className="absolute inset-0 z-30 bg-black/25 backdrop-blur-[1px]"
            />
            {overlayDrawer === "layers" ? (
              <div
                role="dialog"
                aria-label="Panel Struktur Bagian"
                className="absolute inset-y-0 left-0 z-40 w-[304px] max-w-[85vw] border-r border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl flex flex-col overflow-hidden"
              >
                {layersNode}
              </div>
            ) : (
              <div
                role="dialog"
                aria-label="Panel Properti"
                className="absolute inset-y-0 right-0 z-40 w-[360px] max-w-[90vw] border-l border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl flex flex-col overflow-hidden"
              >
                {inspectorNode}
              </div>
            )}
          </>
        )}

        {/* Mobile BOTTOM SHEETS (< 768px) */}
        {isMobile && overlayDrawer !== "none" && (
          <>
            <div
              onClick={() => setOverlayDrawer("none")}
              aria-hidden="true"
              className="absolute inset-0 z-30 bg-black/30"
            />
            <div
              role="dialog"
              aria-label={
                overlayDrawer === "layers"
                  ? "Panel Struktur Bagian"
                  : "Panel Properti"
              }
              className="absolute inset-x-0 bottom-0 z-40 h-[78dvh] max-h-[calc(100%-16px)] rounded-t-xl border-t border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 flex justify-center pt-2 pb-1 bg-[var(--bg-elevated)]">
                <span className="w-10 h-1 rounded-full bg-[var(--border)]" />
              </div>
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {overlayDrawer === "layers" ? layersNode : inspectorNode}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Status & Viewport Bar (Desktop & Tablet) */}
      <footer className="hidden md:flex shrink-0 h-9 items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--bg-elevated)] px-3 font-body text-[11px] text-[var(--text-tertiary)]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="tabular-nums uppercase tracking-[0.1em] text-[10px] text-[var(--text-secondary)] shrink-0">
            {viewport} · {VIEWPORT_WIDTH_PX[viewport]}px
          </span>
          <span className="h-3.5 w-px bg-[var(--border-subtle)] shrink-0" aria-hidden="true" />
          <span className="truncate text-[11px]">
            Aktif:{" "}
            <strong className="text-[var(--text-primary)] font-medium">
              {selectedSection
                ? getSectionDefinition(selectedSection.type).label
                : "Sampul & Pengaturan"}
            </strong>
          </span>
          <span className="hidden 2xl:inline text-[10px] text-[var(--text-tertiary)] pl-2">
            Spasi+Seret Geser · Ctrl/Cmd+Z Batal · Ctrl/Cmd+D Gandakan · Ctrl/Cmd+S Simpan
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Show/Hide hidden sections */}
          <button
            type="button"
            onClick={() => setShowHidden((v) => !v)}
            title={
              showHidden
                ? "Sembunyikan bagian nonaktif di kanvas"
                : "Tampilkan indikator bagian tersembunyi"
            }
            aria-pressed={showHidden}
            className={`h-6 px-2 inline-flex items-center gap-1 border text-[10px] transition-colors ${
              showHidden
                ? "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                : "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
            }`}
          >
            {showHidden ? <Eye size={11} /> : <EyeOff size={11} />}
            <span className="hidden lg:inline">
              {showHidden ? "Tampil Semua" : "Lihat Hasil"}
            </span>
          </button>

          {/* Pan tool toggle */}
          <button
            type="button"
            onClick={() => setPanToolActive((v) => !v)}
            title="Mode geser kanvas (atau tahan Spasi / klik tengah mouse)"
            aria-label="Mode geser kanvas"
            aria-pressed={panToolActive}
            className={`h-6 px-2 inline-flex items-center gap-1 border text-[10px] transition-colors ${
              isPanMode
                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Hand size={11} />
            <span className="hidden lg:inline">Geser</span>
          </button>

          {/* Zoom Controls */}
          <div
            className="inline-flex items-center border border-[var(--border-subtle)] bg-[var(--bg-primary)]"
            aria-label="Skala zoom kanvas"
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
              aria-label="Perkecil kanvas"
              className="w-6 h-6 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Minus size={11} />
            </button>
            <select
              value={String(zoom)}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Pilih persentase zoom"
              className="h-6 bg-transparent px-1 font-body text-[10px] tabular-nums text-[var(--text-primary)] focus:outline-none"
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
              className="w-6 h-6 border-l border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Plus size={11} />
            </button>
            <button
              type="button"
              onClick={handleFitZoom}
              title="Sesuaikan layar"
              aria-label="Sesuaikan ukuran kanvas"
              className="w-6 h-6 border-l border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Maximize2 size={10} />
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Panel Switcher (< 768px) */}
      <nav
        role="tablist"
        aria-label="Panel editor seluler"
        className="md:hidden shrink-0 z-50 border-t border-[var(--border)] bg-[var(--bg-elevated)] px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-1.5"
      >
        {(
          [
            ["layers", "Struktur", Layers],
            ["none", "Kanvas", Monitor],
            ["inspector", "Properti", SlidersHorizontal],
          ] as const
        ).map(([key, label, Icon]) => {
          const active = overlayDrawer === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                setOverlayDrawer((prev) =>
                  key === "none" ? "none" : prev === key ? "none" : key
                )
              }
              className={`min-h-[40px] py-1 flex flex-col items-center justify-center gap-0.5 border font-body text-[10px] font-medium transition-colors ${
                active
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
              }`}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
