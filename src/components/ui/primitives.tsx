"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  animate as motionAnimate,
} from "motion/react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
} from "lucide-react";
import {
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierWreathMedallion,
} from "@/src/components/atelier/AtelierOrnaments";
import {
  BACKDROP_VARIANTS,
  DIALOG_VARIANTS,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
  MOTION_SPRING,
  SHEET_SNAP_FRACTIONS,
  resolveSheetSnapTarget,
  type SheetSnapPoint,
} from "@/src/lib/motion";
import {
  useHasMounted,
  useIsMobileViewport,
  useOverlayBehavior,
  useVisualViewportHeight,
} from "@/src/hooks/useOverlayBehavior";

/* ── Semantic Status Label (Unboxed, never hue-only, zero pill clutter) ── */
export type StatusTone = "neutral" | "success" | "warning" | "error" | "info" | "accent";

const STATUS_STYLE: Record<StatusTone, string> = {
  neutral: "text-[var(--text-secondary)]",
  success: "text-[var(--status-success)]",
  warning: "text-[var(--status-warning)]",
  error: "text-[var(--status-error)]",
  info: "text-[var(--status-info)]",
  accent: "text-[var(--accent-text)]",
};

export function StatusText({
  tone = "neutral",
  label,
  showIcon = true,
  className = "",
}: {
  tone?: StatusTone;
  label: string;
  showIcon?: boolean;
  className?: string;
}) {
  const Icon =
    tone === "success"
      ? CheckCircle2
      : tone === "warning"
        ? AlertTriangle
        : tone === "error"
          ? AlertCircle
          : tone === "info"
            ? Info
            : null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-body text-xs font-medium whitespace-nowrap ${STATUS_STYLE[tone]} ${className}`}
    >
      {showIcon && Icon ? (
        <Icon size={13} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
      ) : null}
      <span>{label}</span>
    </span>
  );
}

/* ── Inline Feedback Banner (Accessible status / alert + optional action) ── */
export function InlineFeedback({
  kind,
  message,
  onDismiss,
  action,
  className = "",
}: {
  kind: "success" | "error" | "warning" | "info";
  message: string;
  onDismiss?: () => void;
  action?: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const palette =
    kind === "success"
      ? "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
      : kind === "error"
        ? "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]"
        : kind === "warning"
          ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]"
          : "border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info)]";

  const Icon =
    kind === "success"
      ? CheckCircle2
      : kind === "error"
        ? AlertCircle
        : kind === "warning"
          ? AlertTriangle
          : Info;

  return (
    <motion.div
      role={kind === "error" ? "alert" : "status"}
      aria-live={kind === "error" ? "assertive" : "polite"}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
      transition={
        prefersReduced
          ? MOTION_REDUCED_TRANSITION
          : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.standard }
      }
      className={`rounded-[14px] border px-4 py-3.5 flex items-start justify-between gap-3 font-body text-xs sm:text-sm shadow-[0_2px_10px_-6px_rgba(30,21,18,0.14)] ${palette} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/70">
          <Icon size={14} strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="space-y-2 min-w-0 pt-0.5">
          <p className="leading-relaxed font-medium">{message}</p>
          {action ? <div>{action}</div> : null}
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pemberitahuan"
          className="shrink-0 min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center -mr-2 -mt-2 opacity-75 hover:opacity-100 hover:bg-black/5 transition-all active:scale-95"
        >
          <X size={14} aria-hidden="true" />
        </button>
      ) : null}
    </motion.div>
  );
}

/* ── Atelier Empty State Stationery Card with Actionable Next Step ── */
export function EmptyState({
  eyebrow,
  title,
  description,
  action,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReduced
          ? MOTION_REDUCED_TRANSITION
          : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis }
      }
      className={`ws-folio-panel overflow-hidden px-6 py-12 sm:px-10 sm:py-16 text-center space-y-3.5 ${className}`}
    >
      <AtelierWreathMedallion variant="crest" className="mx-auto h-24 w-24">
        <span className="font-display italic text-3xl leading-none text-[var(--ws-primary,#5c1f24)]">
          K
        </span>
      </AtelierWreathMedallion>
      {eyebrow ? (
        <p className="font-body text-xs font-semibold tracking-[0.08em] uppercase text-[var(--accent-text)]">
          {eyebrow}
        </p>
      ) : null}
      <h3 className="font-display text-2xl sm:text-[30px] font-medium tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
        {title}
      </h3>
      <AtelierDivider variant="filigree" widthClass="w-24" className="max-w-[220px] mx-auto" />
      <p className="font-body text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action ? <div className="pt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </motion.div>
  );
}

/* ── Shared Modal / Bottom Sheet System (Motion-First, Snap Points, Drag Handle, A11y) ── */
export type ModalPresentation = "auto" | "center" | "sheet" | "fullscreen";

const MODAL_WIDTH: Record<"sm" | "md" | "lg" | "xl" | "full", string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  full: "max-w-6xl",
};

const DEFAULT_SNAP_POINTS: readonly SheetSnapPoint[] = ["compact", "expanded"];

export interface ModalDialogProps {
  open: boolean;
  title: string;
  eyebrow?: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  /**
   * "auto" (default): draggable bottom sheet on mobile (<640px), centered dialog on desktop.
   * "center": always centered dialog (recommended for confirmations & critical alerts).
   * "sheet": always bottom sheet with drag handle and snap points.
   * "fullscreen": edge-to-edge on mobile, spacious framed dialog on desktop.
   */
  presentation?: ModalPresentation;
  /** Configurable snap points for bottom sheet mode. */
  snapPoints?: readonly SheetSnapPoint[];
  /** Starting snap point when bottom sheet opens. */
  initialSnap?: SheetSnapPoint;
  /** Whether the bottom sheet drag handle is interactive. */
  enableDrag?: boolean;
  dismissible?: boolean;
  busy?: boolean;
  /** Optional custom aria-label override (e.g., when header is visually compact). */
  ariaLabel?: string;
  /** Optional data-testid for automated testing. */
  testId?: string;
  /** Optional extra classes for scrollable body area. */
  bodyClassName?: string;
  /** Optional extra classes for outer dialog panel. */
  panelClassName?: string;
  /** Optional z-index class override (defaults to z-[85]). */
  zIndexClassName?: string;
  onClose: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}

export function ModalDialog({
  open,
  title,
  eyebrow,
  description,
  size = "md",
  presentation = "auto",
  snapPoints = DEFAULT_SNAP_POINTS,
  initialSnap,
  enableDrag = true,
  dismissible = true,
  busy = false,
  ariaLabel,
  testId,
  bodyClassName = "",
  panelClassName = "",
  zIndexClassName = "z-[85]",
  onClose,
  children,
  footer,
}: ModalDialogProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = useHasMounted();
  const isMobile = useIsMobileViewport(640);
  const prefersReduced = useReducedMotion();
  const visualViewportHeight = useVisualViewportHeight(open);

  const sortedSnaps = useMemo(() => {
    const unique = Array.from(new Set(snapPoints));
    return unique.length > 0
      ? unique.sort((a, b) => SHEET_SNAP_FRACTIONS[a] - SHEET_SNAP_FRACTIONS[b])
      : [...DEFAULT_SNAP_POINTS];
  }, [snapPoints]);

  const defaultSnap: SheetSnapPoint = useMemo(() => {
    if (initialSnap && sortedSnaps.includes(initialSnap)) return initialSnap;
    if (sortedSnaps.includes("expanded")) return "expanded";
    return sortedSnaps[sortedSnaps.length - 1] ?? "expanded";
  }, [initialSnap, sortedSnaps]);

  const [activeSnap, setActiveSnap] = useState<SheetSnapPoint>(defaultSnap);
  const [draggingHandle, setDraggingHandle] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setActiveSnap(defaultSnap);
      setDraggingHandle(false);
    }
  }

  // Motion value for silky 60fps handle dragging without per-frame React re-renders.
  const dragOffsetY = useMotionValue(0);
  const dragStartRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);

  const effectiveMode: "center" | "sheet" | "fullscreen" =
    presentation === "auto"
      ? isMobile
        ? "sheet"
        : "center"
      : presentation === "fullscreen" && !isMobile
        ? "center"
        : presentation;

  const canDragSheet = effectiveMode === "sheet" && enableDrag && !busy;

  // Reset residual drag motion value whenever modal opens.
  useEffect(() => {
    if (open) {
      dragOffsetY.set(0);
    }
  }, [open, dragOffsetY]);

  useOverlayBehavior({
    open,
    containerRef: panelRef,
    onClose,
    dismissible,
    busy,
    lockScroll: true,
    trapFocus: true,
    autoFocus: true,
  });

  const handleHandlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!canDragSheet) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStartRef.current = {
        pointerId: e.pointerId,
        startY: e.clientY,
        lastY: e.clientY,
        lastTime: performance.now(),
        velocity: 0,
      };
      setDraggingHandle(true);
    },
    [canDragSheet]
  );

  const handleHandlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const state = dragStartRef.current;
      if (!state || state.pointerId !== e.pointerId) return;

      const now = performance.now();
      const dt = Math.max(8, now - state.lastTime);
      const instantVelocity = ((e.clientY - state.lastY) / dt) * 1000;
      state.velocity = state.velocity * 0.4 + instantVelocity * 0.6;
      state.lastY = e.clientY;
      state.lastTime = now;

      const rawDelta = e.clientY - state.startY;
      // Add gentle resistance when pulling upward past the highest snap point.
      const maxSnap = sortedSnaps[sortedSnaps.length - 1] ?? "expanded";
      const isAtMax = activeSnap === maxSnap;
      const clampedDelta =
        rawDelta < 0 && isAtMax
          ? Math.max(-44, rawDelta * 0.25)
          : Math.max(-180, rawDelta);

      dragOffsetY.set(clampedDelta);
    },
    [activeSnap, dragOffsetY, sortedSnaps]
  );

  const finishHandleDrag = useCallback(
    (pointerId: number) => {
      const state = dragStartRef.current;
      if (!state || state.pointerId !== pointerId) return;
      dragStartRef.current = null;
      setDraggingHandle(false);

      const offset = dragOffsetY.get();
      const decision = resolveSheetSnapTarget({
        currentSnap: activeSnap,
        dragOffsetPx: offset,
        velocityPxPerSec: state.velocity,
        viewportHeight: visualViewportHeight,
        snapPoints: sortedSnaps,
        dismissible: dismissible && !busy,
      });

      if (decision.action === "dismiss") {
        onClose();
        return;
      }

      setActiveSnap(decision.snap);
      motionAnimate(
        dragOffsetY,
        0,
        prefersReduced ? MOTION_REDUCED_TRANSITION : MOTION_SPRING.sheet
      );
    },
    [activeSnap, busy, dismissible, dragOffsetY, onClose, prefersReduced, sortedSnaps, visualViewportHeight]
  );

  const cycleSnapPoint = useCallback(
    (direction: 1 | -1) => {
      if (sortedSnaps.length <= 1) return;
      const idx = Math.max(0, sortedSnaps.indexOf(activeSnap));
      const nextIdx = Math.max(0, Math.min(sortedSnaps.length - 1, idx + direction));
      setActiveSnap(sortedSnaps[nextIdx]!);
    },
    [activeSnap, sortedSnaps]
  );

  const handleHandleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!canDragSheet) return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        cycleSnapPoint(1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const idx = sortedSnaps.indexOf(activeSnap);
        if (idx > 0) {
          cycleSnapPoint(-1);
        } else if (dismissible && !busy) {
          onClose();
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const idx = sortedSnaps.indexOf(activeSnap);
        cycleSnapPoint(idx >= sortedSnaps.length - 1 ? -1 : 1);
      }
    },
    [activeSnap, busy, canDragSheet, cycleSnapPoint, dismissible, onClose, sortedSnaps]
  );

  const sheetMaxHeightPx = useMemo(() => {
    const fraction = SHEET_SNAP_FRACTIONS[activeSnap];
    return Math.round(Math.min(visualViewportHeight - 12, visualViewportHeight * fraction));
  }, [activeSnap, visualViewportHeight]);

  if (!mounted) return null;

  const isSheet = effectiveMode === "sheet";
  const isFullscreen = effectiveMode === "fullscreen";

  const overlayContent = (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="kn-modal-backdrop"
          variants={BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
          className={`fixed inset-0 ${zIndexClassName} flex ${
            isSheet
              ? "items-end justify-center pt-[max(0.75rem,env(safe-area-inset-top))] px-0 pb-0"
              : isFullscreen
                ? "items-stretch justify-center p-0"
                : "items-center justify-center p-4 sm:p-5"
          } bg-black/50 ${prefersReduced ? "" : "backdrop-blur-[3px]"}`}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabel ? undefined : titleId}
          aria-describedby={description ? descId : undefined}
          data-testid={testId}
          data-modal-presentation={effectiveMode}
          data-sheet-snap={isSheet ? activeSnap : undefined}
          onClick={(e) => {
            if (e.target === e.currentTarget && dismissible && !busy) {
              onClose();
            }
          }}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            variants={
              isSheet
                ? {
                    hidden: prefersReduced ? { opacity: 0 } : { y: "100%", opacity: 0.96 },
                    visible: prefersReduced
                      ? { opacity: 1, transition: MOTION_REDUCED_TRANSITION }
                      : { y: 0, opacity: 1, transition: MOTION_SPRING.sheet },
                    exit: prefersReduced
                      ? { opacity: 0, transition: MOTION_REDUCED_TRANSITION }
                      : {
                          y: "100%",
                          opacity: 0.92,
                          transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
                        },
                  }
                : isFullscreen
                  ? {
                      hidden: { opacity: 0, scale: prefersReduced ? 1 : 0.985 },
                      visible: {
                        opacity: 1,
                        scale: 1,
                        transition: prefersReduced
                          ? MOTION_REDUCED_TRANSITION
                          : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis },
                      },
                      exit: {
                        opacity: 0,
                        scale: prefersReduced ? 1 : 0.985,
                        transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
                      },
                    }
                  : {
                      ...DIALOG_VARIANTS,
                      visible: prefersReduced
                        ? { opacity: 1, scale: 1, y: 0, transition: MOTION_REDUCED_TRANSITION }
                        : DIALOG_VARIANTS.visible,
                      exit: prefersReduced
                        ? { opacity: 0, scale: 1, y: 0, transition: MOTION_REDUCED_TRANSITION }
                        : DIALOG_VARIANTS.exit,
                    }
            }
            initial="hidden"
            animate="visible"
            exit="exit"
            style={
              isSheet
                ? {
                    y: dragOffsetY,
                    maxHeight: `${sheetMaxHeightPx}px`,
                    height: activeSnap === "compact" ? `${sheetMaxHeightPx}px` : undefined,
                  }
                : isFullscreen
                  ? {
                      maxHeight: `${visualViewportHeight}px`,
                    }
                  : {
                      maxHeight: `${Math.max(320, visualViewportHeight - 32)}px`,
                    }
            }
            className={`w-full ${
              isFullscreen ? "max-w-none h-full rounded-none border-0" : MODAL_WIDTH[size]
            } ${
              isSheet
                ? "rounded-t-[26px] border-t border-x border-[var(--ws-border,var(--border))] transition-[max-height,height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                : isFullscreen
                  ? ""
                  : "rounded-[20px] border border-[var(--ws-border,var(--border))]"
            } bg-[#fffdf9] flex flex-col overflow-hidden shadow-[0_28px_72px_-24px_rgba(26,18,16,0.45)] focus:outline-none ${
              draggingHandle ? "!transition-none" : ""
            } ${panelClassName}`}
          >
            {/* Dedicated Bottom Sheet Drag Handle (never interferes with body scroll) */}
            {canDragSheet ? (
              <div
                role="separator"
                aria-orientation="horizontal"
                aria-label="Geser panel ke atas atau ke bawah untuk mengubah ukuran atau menutup"
                tabIndex={0}
                onPointerDown={handleHandlePointerDown}
                onPointerMove={handleHandlePointerMove}
                onPointerUp={(e) => finishHandleDrag(e.pointerId)}
                onPointerCancel={(e) => finishHandleDrag(e.pointerId)}
                onKeyDown={handleHandleKeyDown}
                onClick={() => {
                  if (sortedSnaps.length > 1) {
                    const idx = sortedSnaps.indexOf(activeSnap);
                    cycleSnapPoint(idx >= sortedSnaps.length - 1 ? -1 : 1);
                  }
                }}
                className="shrink-0 w-full min-h-[28px] pt-2.5 pb-1.5 flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing bg-[#faf3e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-11 rounded-full transition-colors ${
                    draggingHandle ? "bg-[var(--ws-primary,#5c1f24)]" : "bg-[#cfbba1]"
                  }`}
                />
              </div>
            ) : isSheet ? (
              <div className="shrink-0 w-full pt-2.5 pb-1 flex justify-center bg-[#faf3e8]" aria-hidden="true">
                <span className="h-1 w-10 rounded-full bg-[#cfbba1]" />
              </div>
            ) : null}

            <div
              className={`shrink-0 flex items-start justify-between gap-4 px-5 bg-[#faf3e8] ${
                isSheet ? "pt-1.5" : isFullscreen ? "pt-[max(1rem,env(safe-area-inset-top))]" : "pt-5 sm:pt-6"
              } sm:px-6 ${
                children || footer
                  ? "pb-4 border-b border-[var(--ws-border-subtle,var(--border-subtle))]"
                  : "pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6"
              }`}
            >
              <div className="space-y-1 min-w-0">
                {eyebrow ? (
                  <p className="text-xs font-semibold uppercase tracking-[0.07em] text-[var(--accent-text)]">
                    {eyebrow}
                  </p>
                ) : null}
                <h2
                  id={titleId}
                  className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--ws-text,var(--text-primary))] leading-tight"
                >
                  {title}
                </h2>
                {description ? (
                  <p
                    id={descId}
                    className="text-sm text-[var(--ws-text-secondary,var(--text-secondary))] leading-relaxed"
                  >
                    {description}
                  </p>
                ) : null}
              </div>

              {dismissible && !busy ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup dialog"
                  className="shrink-0 min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center -mr-2 -mt-1 border border-[var(--ws-border,var(--border))] bg-[#fffdf9] text-[var(--ws-text-secondary,var(--text-tertiary))] hover:bg-[var(--ws-soft,#eee1cc)] hover:text-[var(--ws-text,var(--text-primary))] transition-all active:scale-95"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {children ? (
              <div
                className={`flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-5 pt-4 sm:px-6 sm:pt-5 ${
                  footer
                    ? "pb-4 sm:pb-5"
                    : "pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6"
                } ${bodyClassName}`}
              >
                {children}
              </div>
            ) : null}

            {footer ? (
              <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 px-5 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-4 sm:pb-5 border-t border-[var(--ws-border-subtle,var(--border-subtle))] bg-[#faf3e8]">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return createPortal(overlayContent, document.body);
}

/* ── Accessible Confirmation Dialog (replaces window.confirm; always centered) ── */
export function ConfirmDialog({
  open,
  title,
  description,
  children,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ModalDialog
      open={open}
      title={title}
      description={description}
      size="sm"
      presentation="center"
      busy={busy}
      dismissible={!busy}
      onClose={onCancel}
      footer={
        <>
          {cancelLabel ? (
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="ws-btn-secondary w-full sm:w-auto whitespace-normal text-center"
            >
              {cancelLabel}
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-full px-5 py-2.5 font-body text-sm font-semibold disabled:opacity-50 min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center whitespace-normal text-center transition-all active:scale-[0.98] ${
              destructive
                ? "bg-[var(--status-error)] text-white border border-[var(--status-error)] hover:opacity-90 shadow-[0_8px_18px_-10px_rgba(153,27,27,0.55)]"
                : "ws-btn-primary"
            }`}
          >
            {busy ? "Memproses..." : confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </ModalDialog>
  );
}

/* ── Linear Flow Progress Stepper with Animated Active/Done Transitions ── */
export interface FlowStepItem {
  key: string;
  label: string;
  status: "done" | "current" | "upcoming";
}

export function FlowProgressStepper({
  steps,
  ariaLabel = "Tahapan proses",
}: {
  steps: readonly FlowStepItem[];
  ariaLabel?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <nav aria-label={ariaLabel} className="border-b border-[var(--border-subtle)] pb-4">
      <ol className="grid grid-cols-2 sm:flex sm:items-center gap-y-2.5 gap-x-4 sm:gap-6">
        {steps.map((step, idx) => {
          const isDone = step.status === "done";
          const isCurrent = step.status === "current";
          return (
            <li
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              className="flex items-center gap-2 min-w-0"
            >
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={
                  prefersReduced
                    ? { scale: 1 }
                    : { scale: isCurrent ? 1.06 : 1 }
                }
                transition={MOTION_SPRING.control}
                className={`h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-full border font-body text-xs tabular-nums transition-colors ${
                  isDone
                    ? "border-[#193229] bg-[#193229] text-[#f8f2e7]"
                    : isCurrent
                      ? "border-[#5c1f24] bg-[#5c1f24] text-[#fdf8f1] font-semibold ring-4 ring-[#e8c67c]/35"
                      : "border-[var(--border)] bg-[#fffdf9] text-[var(--text-tertiary)]"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isDone ? (
                    <motion.span
                      key="check"
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={MOTION_SPRING.control}
                      className="inline-flex"
                    >
                      <Check size={12} strokeWidth={2.2} />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="num"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: MOTION_DURATION.instant }}
                    >
                      {idx + 1}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>
              <span
                className={`font-body text-xs leading-snug break-words transition-colors ${
                  isCurrent
                    ? "font-medium text-[var(--text-primary)]"
                    : isDone
                      ? "text-[var(--text-secondary)]"
                      : "text-[var(--text-tertiary)]"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ── Reusable Pagination Bar (tabular numerals, mobile-friendly) ── */
export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = "data",
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
}) {
  if (totalItems <= pageSize && totalPages <= 1) return null;
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <nav
      aria-label={`Paginasi ${itemLabel}`}
      className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)] font-body text-xs text-[var(--text-secondary)]"
    >
      <p className="tabular-nums">
        Menampilkan <span className="font-medium text-[var(--text-primary)]">{start}–{end}</span>{" "}
        dari <span className="font-medium text-[var(--text-primary)]">{totalItems}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 min-h-[44px] sm:min-h-[38px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Sebelumnya
        </button>
        <span className="px-2 tabular-nums text-[var(--text-primary)]">
          {page} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          aria-label="Halaman berikutnya"
          className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 min-h-[44px] sm:min-h-[38px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
        >
          Berikutnya
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/* ── Atelier Cotton-Vellum Loading Skeletons ── */
export function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`kn-skeleton bg-[#eadcc6] border border-[#dccab0]/60 ${className}`}
    />
  );
}

export function SummaryStripSkeleton({ cols = 3 }: { cols?: 2 | 3 | 4 }) {
  const gridCols =
    cols === 4
      ? "sm:grid-cols-4"
      : cols === 2
        ? "sm:grid-cols-2"
        : "sm:grid-cols-3";
  return (
    <div
      aria-busy="true"
      aria-label="Memuat ringkasan"
      className={`ws-folio-strip p-4 sm:p-5 grid grid-cols-2 ${gridCols} gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e5d6c1]`}
    >
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className={`space-y-2 ${i > 0 ? "pt-3 sm:pt-0 sm:pl-4" : ""}`}>
          <div className="h-2.5 w-16 rounded-full kn-skeleton bg-[#e6d6be]" />
          <div className="h-8 w-14 rounded-lg kn-skeleton bg-[#dcc6a6]" />
          <div className="hidden sm:block h-2.5 w-24 rounded-full kn-skeleton bg-[#ede0cc]" />
        </div>
      ))}
    </div>
  );
}

export function ListCardsSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat daftar"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
    >
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="rounded-[20px] bg-[#fffcf6] border border-[#dccab0] overflow-hidden p-3 space-y-3.5 shadow-[0_12px_28px_-22px_rgba(32,20,18,0.22)]">
          <div className="rounded-[13px] bg-[#f4ebdc] p-1.5 border border-[#dfd0b8]">
            <div className="aspect-[16/10] rounded-[9px] kn-skeleton bg-[#e6d6be]" />
          </div>
          <div className="px-1.5 pb-1.5 space-y-2.5">
            <div className="h-2.5 w-20 rounded-full kn-skeleton bg-[#e6d6be]" />
            <div className="h-5 w-3/4 rounded-md kn-skeleton bg-[#d8c19f]" />
            <div className="h-3 w-1/2 rounded-full kn-skeleton bg-[#ede0cc]" />
            <div className="pt-3 border-t border-[#e7d9c4] flex gap-2">
              <div className="h-10 flex-1 rounded-full kn-skeleton bg-[#d8c19f]" />
              <div className="h-10 w-24 rounded-full kn-skeleton bg-[#eadcc6]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat tabel"
      className="rounded-[20px] bg-[#fffcf6] border border-[#dccab0] overflow-hidden divide-y divide-[#e7d9c4] shadow-[0_12px_28px_-22px_rgba(32,20,18,0.2)]"
    >
      <div className="px-5 py-3.5 bg-[#f5ecdd] flex items-center gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 flex-1 rounded-full kn-skeleton bg-[#dcc6a6]" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="px-5 py-4 flex items-center gap-4">
          {Array.from({ length: cols }).map((_, colIdx) => (
            <div
              key={colIdx}
              className={`h-3.5 flex-1 rounded-full kn-skeleton ${colIdx === 0 ? "bg-[#dcc6a6]" : "bg-[#ede0cc]"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function WorkspacePageSkeleton({
  variant = "cards",
}: {
  variant?: "cards" | "flow" | "table";
}) {
  return (
    <div
      className="kn-workspace relative min-h-screen bg-[var(--ws-canvas)] md:pl-[256px]"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      {/* Desktop Atelier Bookbinding Spine Skeleton */}
      <div className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-[256px] flex-col bg-[#193229] border-r border-[#e8c67c]/20 p-5 gap-6 overflow-hidden">
        <AtelierCornerOrnament variant="deco" position="tl" className="w-16 opacity-[0.16]" />
        <div className="relative z-10 space-y-2.5 pt-1">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg kn-skeleton bg-[#e8c67c]/25" />
            <div className="h-6 w-28 rounded-md kn-skeleton bg-white/15" />
          </div>
          <div className="h-2.5 w-24 rounded-full kn-skeleton bg-[#e8c67c]/20" />
        </div>
        <AtelierDivider variant="ribbon" tone="light" widthClass="w-16" className="relative z-10 opacity-45" />
        <div className="relative z-10 space-y-2.5 flex-1">
          <div className="h-11 w-full rounded-full kn-skeleton bg-[#e8c67c]/18 border border-[#e8c67c]/20" />
          <div className="h-11 w-full rounded-full kn-skeleton bg-white/[0.06]" />
          <div className="h-11 w-full rounded-full kn-skeleton bg-white/[0.06]" />
          <div className="h-11 w-full rounded-full kn-skeleton bg-white/[0.06]" />
        </div>
        <div className="relative z-10 pt-3 border-t border-[#e8c67c]/15 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full kn-skeleton bg-[#e8c67c]/25 shrink-0" />
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="h-3 w-24 rounded-full kn-skeleton bg-white/15" />
            <div className="h-2.5 w-32 rounded-full kn-skeleton bg-white/10" />
          </div>
        </div>
      </div>

      {/* Mobile Slim Top Bar Skeleton */}
      <div className="md:hidden h-14 border-b border-[#e8c67c]/20 bg-[#193229] px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md kn-skeleton bg-[#e8c67c]/25" />
          <div className="h-5 w-24 rounded-md kn-skeleton bg-white/15" />
        </div>
        <div className="h-9 w-9 rounded-full kn-skeleton bg-[#e8c67c]/25" />
      </div>

      {/* Main Content Atelier Folio Skeleton */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 md:pb-10 space-y-6">
        {/* Folio Hero Skeleton */}
        <div className="ws-folio-panel relative overflow-hidden p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <AtelierPaperWash variant="vellum" className="opacity-[0.18] mix-blend-multiply" />
          <AtelierCornerOrnament variant="ukiran" position="tr" className="w-24 sm:w-28 opacity-[0.12]" />
          <div className="relative z-10 space-y-3 flex-1 min-w-0">
            <div className="h-3 w-28 rounded-full kn-skeleton bg-[#dcc6a6]" />
            <div className="h-9 w-64 max-w-full rounded-lg kn-skeleton bg-[#d5bc98]" />
            <div className="h-4 w-96 max-w-full rounded-full kn-skeleton bg-[#e6d6be]" />
            <div className="pt-1 flex flex-wrap gap-2.5">
              <div className="h-11 w-36 rounded-full kn-skeleton bg-[#5c1f24]/25" />
              <div className="h-11 w-24 rounded-full kn-skeleton bg-[#e6d6be]" />
            </div>
          </div>
          <div className="hidden lg:flex relative z-10 items-center justify-center w-36 h-36 rounded-[18px] bg-[#faf2e4] border border-[#d6c2a5] shrink-0">
            <AtelierWreathMedallion variant="crest" className="w-24 opacity-40">
              <div className="h-8 w-8 rounded-full kn-skeleton bg-[#dcc6a6]" />
            </AtelierWreathMedallion>
          </div>
        </div>

        {variant !== "flow" && (
          <SummaryStripSkeleton cols={3} />
        )}

        <AtelierDivider variant="filigree" className="opacity-45" />

        {variant === "cards" ? (
          <ListCardsSkeleton cards={3} />
        ) : variant === "table" ? (
          <TableSkeleton rows={5} cols={4} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
            <div className="ws-folio-panel relative overflow-hidden p-5 sm:p-7 space-y-5">
              <AtelierPaperWash variant="cotton" className="opacity-[0.16] mix-blend-multiply" />
              <div className="relative z-10 space-y-5">
                <div className="flex gap-2 overflow-hidden">
                  <div className="h-10 w-24 rounded-full kn-skeleton bg-[#5c1f24]/20 shrink-0" />
                  <div className="h-10 w-24 rounded-full kn-skeleton bg-[#eadcc6] shrink-0" />
                  <div className="h-10 w-20 rounded-full kn-skeleton bg-[#eadcc6] shrink-0" />
                </div>
                <div className="h-7 w-52 rounded-lg kn-skeleton bg-[#d8c19f]" />
                <div className="h-24 w-full rounded-[16px] kn-skeleton bg-[#efe3d0]" />
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="h-32 w-full rounded-[14px] kn-skeleton bg-[#f4ebdc]" />
                  <div className="h-32 w-full rounded-[14px] kn-skeleton bg-[#f4ebdc]" />
                </div>
              </div>
            </div>
            <div className="hidden lg:block ws-folio-panel p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-8 w-28 rounded-full kn-skeleton bg-[#eadcc6]" />
                <div className="h-4 w-16 rounded-full kn-skeleton bg-[#e6d6be]" />
              </div>
              <div className="aspect-[9/15] w-full rounded-[16px] kn-skeleton bg-[#ede0cc]" />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Nav Bar Skeleton */}
      <div className="md:hidden fixed inset-x-3 bottom-2.5 h-14 rounded-[20px] border border-[#d6c2a5] bg-[#faf3e8]/95 px-4 grid grid-cols-4 items-center gap-3 shadow-[0_14px_30px_-14px_rgba(32,20,18,0.28)]">
        <div className="h-8 rounded-full kn-skeleton bg-[#e6d6be]" />
        <div className="h-8 rounded-full kn-skeleton bg-[#f2e8d7]" />
        <div className="h-8 rounded-full kn-skeleton bg-[#f2e8d7]" />
        <div className="h-8 rounded-full kn-skeleton bg-[#f2e8d7]" />
      </div>
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div
      className="rounded-[18px] divide-y divide-[#e7d9c4] border border-[#dccab0] bg-[#fffcf6] shadow-[0_10px_24px_-20px_rgba(32,20,18,0.2)]"
      aria-busy="true"
      aria-label="Memuat data"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-1/3 rounded-full kn-skeleton bg-[#dcc6a6]" />
            <div className="h-2.5 w-1/2 rounded-full kn-skeleton bg-[#ede0cc]" />
          </div>
          <div className="h-8 w-20 rounded-full kn-skeleton bg-[#e6d6be] shrink-0" />
        </div>
      ))}
    </div>
  );
}

/* ── Shared Section Header ── */
export function SectionBlockHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ws-border,var(--border-subtle))] pb-4">
      <div className="space-y-1 max-w-2xl">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.07em] text-[var(--accent-text)]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-display text-2xl sm:text-[26px] font-medium tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}
