"use client";

import { useEffect, useId, useRef } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  AlertTriangle,
  X,
} from "lucide-react";
import { acquireBodyScrollLock } from "@/src/features/photobooth/utils/scroll-lock";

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
      {showIcon && Icon ? <Icon size={13} strokeWidth={1.9} aria-hidden="true" className="shrink-0" /> : null}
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
    <div
      role={kind === "error" ? "alert" : "status"}
      aria-live={kind === "error" ? "assertive" : "polite"}
      className={`rounded-[var(--radius-control)] border px-4 py-3 flex items-start justify-between gap-3 font-body text-xs sm:text-sm ${palette} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon size={16} strokeWidth={1.8} aria-hidden="true" className="mt-0.5 shrink-0" />
        <div className="space-y-2 min-w-0">
          <p className="leading-relaxed">{message}</p>
          {action ? <div>{action}</div> : null}
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pemberitahuan"
          className="shrink-0 min-h-[44px] min-w-[44px] inline-flex items-center justify-center -mr-2 -mt-2 opacity-75 hover:opacity-100 transition-opacity"
        >
          <X size={14} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/* ── Editorial Empty State with Actionable Next Step ── */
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
  return (
    <div
      className={`rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-8 sm:px-6 sm:py-12 text-center space-y-2.5 sm:space-y-3 ${className}`}
    >
      {eyebrow ? <p className="text-xs font-medium text-[var(--accent-text)]">{eyebrow}</p> : null}
      <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)]">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action ? <div className="pt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

/* ── Shared Modal Dialog (Accessible Focus Trap, Focus Restore, Escape & Mobile-Ready) ── */
const MODAL_WIDTH: Record<"sm" | "md" | "lg", string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hasAttribute("aria-hidden") && el.offsetParent !== null);
}

export function ModalDialog({
  open,
  title,
  eyebrow,
  description,
  size = "md",
  dismissible = true,
  busy = false,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  eyebrow?: string;
  description?: string;
  size?: "sm" | "md" | "lg";
  dismissible?: boolean;
  busy?: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const releaseScrollLock = acquireBodyScrollLock();

    const focusTimer = window.setTimeout(() => {
      const focusables = getFocusableElements(panelRef.current);
      if (focusables.length > 0) {
        focusables[0]!.focus();
      } else {
        panelRef.current?.focus();
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (dismissible && !busy) {
          e.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (e.key === "Tab") {
        const focusables = getFocusableElements(panelRef.current);
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey) {
          if (document.activeElement === first || !panelRef.current?.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !panelRef.current?.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      releaseScrollLock();
      previousFocusRef.current?.focus();
    };
  }, [open, dismissible, busy]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] px-0 pb-0 sm:p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget && dismissible && !busy) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`w-full ${MODAL_WIDTH[size]} rounded-t-2xl sm:rounded-2xl border-t sm:border border-[var(--border)] bg-[var(--bg-elevated)] max-h-[92dvh] flex flex-col overflow-hidden shadow-[var(--shadow-soft)] focus:outline-none`}
      >
        <div
          className={`shrink-0 flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6 ${
            children || footer ? "pb-4 border-b border-[var(--border-subtle)]" : "pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6"
          }`}
        >
          <div className="space-y-1.5 min-w-0">
            {eyebrow ? (
              <p className="text-xs font-medium text-[var(--accent-text)]">{eyebrow}</p>
            ) : null}
            <h2
              id={titleId}
              className="text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)] leading-tight"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descId}
                className="text-sm text-[var(--text-secondary)] leading-relaxed"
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
              className="shrink-0 min-h-[44px] min-w-[44px] rounded-[11px] inline-flex items-center justify-center -mr-2 -mt-2 text-[var(--text-tertiary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <X size={18} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {children ? (
          <div
            className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 sm:px-6 sm:pt-5 ${
              footer ? "pb-4 sm:pb-5" : "pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6"
            }`}
          >
            {children}
          </div>
        ) : null}

        {footer ? (
          <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-3.5 sm:pb-6 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ── Accessible Confirmation Dialog (replaces window.confirm) ── */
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
              className="rounded-[var(--radius-control)] px-4 py-2 font-body text-sm font-medium border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--text-secondary)] disabled:opacity-50 min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center whitespace-normal text-center"
            >
              {cancelLabel}
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-[var(--radius-control)] px-5 py-2 font-body text-sm font-medium disabled:opacity-50 min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center whitespace-normal text-center transition-opacity ${
              destructive
                ? "bg-[var(--status-error)] text-white border border-[var(--status-error)] hover:opacity-90"
                : "bg-[var(--text-primary)] text-[var(--bg-primary)] border border-[var(--text-primary)] hover:opacity-90"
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

/* ── Linear Flow Progress Stepper ── */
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
              <span
                aria-hidden="true"
                className={`h-6 w-6 shrink-0 inline-flex items-center justify-center rounded-full border font-body text-xs tabular-nums ${
                  isDone
                    ? "border-[var(--accent-text)] bg-[var(--accent-text)] text-white"
                    : isCurrent
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                      : "border-[var(--border)] text-[var(--text-tertiary)]"
                }`}
              >
                {isDone ? <Check size={12} strokeWidth={2.2} /> : idx + 1}
              </span>
              <span
                className={`font-body text-xs leading-snug break-words ${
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
          className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 min-h-[44px] sm:min-h-[38px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
          className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 min-h-[44px] sm:min-h-[38px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Berikutnya
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/* ── Subtle Table / List Loading Skeleton ── */
export function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-[var(--bg-secondary)] border border-[var(--border-subtle)] ${className}`}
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
      className={`grid grid-cols-2 ${gridCols} gap-3`}
    >
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className="ws-card px-4 py-4 space-y-2.5 animate-pulse">
          <div className="h-3 w-20 rounded bg-[var(--bg-secondary)]" />
          <div className="h-7 w-16 rounded-md bg-[var(--muted)]" />
          <div className="h-2.5 w-28 rounded bg-[var(--bg-secondary)]" />
        </div>
      ))}
    </div>
  );
}

export function ListCardsSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat daftar" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: cards }).map((_, i) => (
        <div
          key={i}
          className="ws-card overflow-hidden animate-pulse"
        >
          <div className="aspect-[16/10] bg-[var(--bg-secondary)]" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-20 rounded bg-[var(--bg-secondary)]" />
            <div className="h-5 w-2/3 rounded bg-[var(--muted)]" />
            <div className="h-3 w-1/2 rounded bg-[var(--bg-secondary)]" />
            <div className="pt-3 border-t border-[var(--border-subtle)] flex gap-2">
              <div className="h-9 flex-1 rounded-[10px] bg-[var(--muted)]" />
              <div className="h-9 w-24 rounded-[10px] bg-[var(--bg-secondary)]" />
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
      className="ws-card overflow-hidden divide-y divide-[var(--border-subtle)]"
    >
      <div className="px-4 py-3 bg-[var(--bg-secondary)]/60 flex items-center gap-4 animate-pulse">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 flex-1 rounded bg-[var(--muted)]" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="px-4 py-3.5 flex items-center gap-4 animate-pulse">
          {Array.from({ length: cols }).map((_, colIdx) => (
            <div
              key={colIdx}
              className={`h-3.5 flex-1 rounded ${colIdx === 0 ? "bg-[var(--muted)]" : "bg-[var(--bg-secondary)]"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function WorkspacePageSkeleton({ variant = "cards" }: { variant?: "cards" | "flow" | "table" }) {
  return (
    <div
      className="kn-workspace min-h-screen md:pl-[248px]"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <div className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-[248px] flex-col bg-[var(--ws-surface)] border-r border-[var(--ws-border-subtle)] p-5 gap-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-6 w-28 rounded-md bg-[var(--ws-soft)]" />
          <div className="h-3 w-20 rounded-md bg-[var(--ws-canvas)]" />
        </div>
        <div className="space-y-2.5 flex-1">
          <div className="h-10 w-full rounded-[11px] bg-[var(--ws-soft)]" />
          <div className="h-10 w-full rounded-[11px] bg-[var(--ws-canvas)]" />
          <div className="h-10 w-full rounded-[11px] bg-[var(--ws-canvas)]" />
          <div className="h-10 w-full rounded-[11px] bg-[var(--ws-canvas)]" />
        </div>
      </div>
      <div className="md:hidden h-14 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-4 flex items-center justify-between animate-pulse">
        <div className="h-5 w-24 rounded-md bg-[var(--ws-soft)]" />
        <div className="h-9 w-14 rounded-[10px] bg-[var(--ws-soft)]" />
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="space-y-2 animate-pulse">
          <div className="h-7 w-56 max-w-full rounded-lg bg-[var(--ws-soft)]" />
          <div className="h-4 w-80 max-w-full rounded-md bg-[var(--ws-border-subtle)]" />
        </div>
        <SummaryStripSkeleton cols={4} />
        {variant === "cards" ? (
          <ListCardsSkeleton cards={3} />
        ) : variant === "table" ? (
          <TableSkeleton rows={5} cols={4} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 animate-pulse">
            <div className="ws-card h-80 p-6 space-y-4">
              <div className="h-4 w-40 rounded bg-[var(--ws-soft)]" />
              <div className="h-24 w-full rounded-xl bg-[var(--ws-canvas)]" />
              <div className="h-24 w-full rounded-xl bg-[var(--ws-canvas)]" />
            </div>
            <div className="ws-card h-64 p-6 space-y-4">
              <div className="h-4 w-32 rounded bg-[var(--ws-soft)]" />
              <div className="h-10 w-full rounded-lg bg-[var(--ws-canvas)]" />
              <div className="h-10 w-full rounded-lg bg-[var(--ws-soft)]" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-2xl divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4 animate-pulse">
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-1/3 rounded bg-[var(--muted)]" />
            <div className="h-2.5 w-1/2 rounded bg-[var(--bg-secondary)]" />
          </div>
          <div className="h-7 w-20 rounded-lg bg-[var(--muted)] shrink-0" />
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
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
      <div className="space-y-1 max-w-2xl">
        {eyebrow ? (
          <p className="text-xs font-medium text-[var(--accent-text)]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}
