"use client";

import { useEffect, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  AlertTriangle,
  X,
} from "lucide-react";

/* ── Semantic Status Label (Unboxed, never hue-only, zero pill clutter) ── */
export type StatusTone = "neutral" | "success" | "warning" | "error" | "info" | "accent";

const STATUS_STYLE: Record<StatusTone, string> = {
  neutral: "text-[var(--text-secondary)]",
  success: "text-[var(--status-success)]",
  warning: "text-[var(--status-warning)]",
  error: "text-[var(--status-error)]",
  info: "text-[var(--status-info)]",
  accent: "text-[var(--accent)]",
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
      className={`border px-4 py-3 flex items-start justify-between gap-3 font-body text-xs sm:text-sm ${palette} ${className}`}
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
          className="shrink-0 p-1 opacity-70 hover:opacity-100 transition-opacity"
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
      className={`border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] px-6 py-10 text-center space-y-3 ${className}`}
    >
      {eyebrow ? <p className="eyebrow text-[var(--accent)]">{eyebrow}</p> : null}
      <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">{title}</h3>
      <p className="font-body text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action ? <div className="pt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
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
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5 max-h-[92dvh] overflow-y-auto">
        <div className="space-y-2">
          <h2
            id="confirm-dialog-title"
            className="font-display text-2xl text-[var(--text-primary)]"
          >
            {title}
          </h2>
          {description ? (
            <p
              id="confirm-dialog-desc"
              className="font-body text-sm text-[var(--text-secondary)] leading-relaxed"
            >
              {description}
            </p>
          ) : null}
          {children ? <div id={!description ? "confirm-dialog-desc" : undefined}>{children}</div> : null}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 font-body text-xs border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-50 min-h-[40px]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 font-body text-xs font-medium uppercase tracking-[0.14em] disabled:opacity-50 min-h-[40px] ${
              destructive
                ? "bg-[var(--status-error)] text-white border border-[var(--status-error)] hover:opacity-90"
                : "bg-[var(--text-primary)] text-[var(--bg-primary)] border border-[var(--text-primary)] hover:opacity-90"
            }`}
          >
            {busy ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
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
          className="inline-flex items-center gap-1 border border-[var(--border)] px-3 py-1.5 min-h-[36px] text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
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
          className="inline-flex items-center gap-1 border border-[var(--border)] px-3 py-1.5 min-h-[36px] text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Berikutnya
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/* ── Subtle Table / List Loading Skeleton ── */
export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border)] bg-[var(--bg-elevated)]" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4 animate-pulse">
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-1/3 bg-[var(--muted)]" />
            <div className="h-2.5 w-1/2 bg-[var(--bg-secondary)]" />
          </div>
          <div className="h-7 w-20 bg-[var(--muted)] shrink-0" />
        </div>
      ))}
    </div>
  );
}

/* ── Consistent SaaS Section Block Header ── */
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
        {eyebrow ? <p className="eyebrow text-[var(--accent)]">{eyebrow}</p> : null}
        <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
          {title}
        </h2>
        {description ? (
          <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}
