"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  X,
} from "lucide-react";

export interface GuideStepItem {
  id: string;
  title: string;
  description: string;
  done: boolean;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

interface InteractiveGuidePanelProps {
  /** Unique localStorage key so each role stores its own dismissal state. */
  storageKey: string;
  title: string;
  subtitle?: string;
  reopenLabel?: string;
  steps: readonly GuideStepItem[];
  /** Optional accent color (e.g., reseller white-label branding on client share link). */
  accentColor?: string;
  /** Compact mode starts collapsed to a slim header bar on smaller screens. */
  defaultCollapsed?: boolean;
}

interface StoredGuideState {
  dismissed?: boolean;
  collapsed?: boolean;
}

const guideListeners = new Map<string, Set<() => void>>();

function subscribeGuideState(storageKey: string, onStoreChange: () => void): () => void {
  let set = guideListeners.get(storageKey);
  if (!set) {
    set = new Set();
    guideListeners.set(storageKey, set);
  }
  set.add(onStoreChange);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) {
      onStoreChange();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    set?.delete(onStoreChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function readGuideSnapshot(storageKey: string): string {
  if (typeof window === "undefined") return "__ssr__";
  try {
    return window.localStorage.getItem(storageKey) ?? "";
  } catch {
    return "";
  }
}

function parseGuideSnapshot(raw: string): StoredGuideState {
  if (!raw || raw === "__ssr__") return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const obj = parsed as Record<string, unknown>;
    return {
      dismissed: Boolean(obj.dismissed),
      collapsed: typeof obj.collapsed === "boolean" ? obj.collapsed : undefined,
    };
  } catch {
    return {};
  }
}

function writeGuideState(storageKey: string, next: StoredGuideState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
  const set = guideListeners.get(storageKey);
  if (set) {
    for (const cb of set) cb();
  }
}

function subscribeMobileMedia(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(max-width: 639px)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getMobileMediaSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(max-width: 639px)").matches;
}

export function InteractiveGuidePanel({
  storageKey,
  title,
  subtitle,
  reopenLabel = "Panduan",
  steps,
  accentColor,
  defaultCollapsed = false,
}: InteractiveGuidePanelProps) {
  const rawSnapshot = useSyncExternalStore(
    (onStoreChange) => subscribeGuideState(storageKey, onStoreChange),
    () => readGuideSnapshot(storageKey),
    () => "__ssr__"
  );
  const isMobile = useSyncExternalStore(
    subscribeMobileMedia,
    getMobileMediaSnapshot,
    () => false
  );
  const hydrated = rawSnapshot !== "__ssr__";
  const stored = useMemo(() => parseGuideSnapshot(rawSnapshot), [rawSnapshot]);
  const dismissed = Boolean(stored.dismissed);
  const collapsed = stored.collapsed ?? (defaultCollapsed || isMobile);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);

  const firstPendingId = useMemo(
    () => steps.find((step) => !step.done)?.id ?? steps[0]?.id ?? null,
    [steps]
  );

  const activeStepId =
    selectedStepId && steps.some((step) => step.id === selectedStepId)
      ? selectedStepId
      : firstPendingId;

  const doneCount = useMemo(
    () => steps.filter((step) => step.done).length,
    [steps]
  );
  const totalCount = steps.length;
  const allDone = totalCount > 0 && doneCount === totalCount;
  const progressPct =
    totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const activeStep = steps.find((step) => step.id === activeStepId) ?? steps[0];

  const handleDismiss = () => {
    writeGuideState(storageKey, { dismissed: true, collapsed });
  };

  const handleReopen = () => {
    setSelectedStepId(firstPendingId);
    writeGuideState(storageKey, { dismissed: false, collapsed: false });
  };

  const handleToggleCollapse = () => {
    writeGuideState(storageKey, { dismissed, collapsed: !collapsed });
  };

  if (!hydrated || totalCount === 0) return null;

  if (dismissed) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleReopen}
          data-testid={`guide-reopen-${storageKey}`}
          className="inline-flex items-center gap-1.5 min-h-[38px] rounded-[10px] border border-[var(--ws-border-subtle)] bg-[var(--ws-surface)] px-3 text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:border-[var(--ws-border)] transition-colors"
        >
          <Compass size={14} aria-hidden="true" style={accentColor ? { color: accentColor } : undefined} />
          <span>{reopenLabel}</span>
          <span className="tabular-nums text-[var(--ws-text-muted)]">
            {doneCount}/{totalCount}
          </span>
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label={title}
      data-testid={`guide-panel-${storageKey}`}
      className="ws-card overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3.5 flex items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Compass
            size={18}
            className="shrink-0 mt-0.5"
            style={{ color: accentColor || "var(--ws-primary)" }}
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="text-sm font-semibold text-[var(--ws-text)] leading-snug">
                {title}
              </h2>
              <span
                className="text-xs font-medium tabular-nums"
                style={{
                  color: allDone
                    ? "var(--status-success)"
                    : accentColor || "var(--ws-text-muted)",
                }}
              >
                {allDone ? "Semua langkah siap" : `${doneCount}/${totalCount} selesai`}
              </span>
            </div>
            {subtitle && !collapsed ? (
              <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Buka panduan" : "Lipat panduan"}
            className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-[9px] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
          >
            {collapsed ? (
              <ChevronDown size={16} aria-hidden="true" />
            ) : (
              <ChevronUp size={16} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup panduan"
            title="Tutup panduan"
            className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-[9px] text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] transition-colors"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtle progress bar */}
      <div className="h-[3px] w-full bg-[var(--ws-soft)]">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${progressPct}%`,
            backgroundColor: allDone
              ? "var(--status-success)"
              : accentColor || "var(--ws-primary)",
          }}
        />
      </div>

      {!collapsed && activeStep ? (
        <div className="p-4 sm:p-5 space-y-4">
          <div
            role="tablist"
            aria-label={`Langkah ${title}`}
            className={`grid grid-cols-1 gap-2 ${
              steps.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {steps.map((step, index) => {
              const isSelected = step.id === activeStep.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedStepId(step.id)}
                  className={`min-h-[44px] rounded-[11px] border px-3 py-2 text-left flex items-center gap-2.5 transition-colors min-w-0 ${
                    isSelected
                      ? "border-[var(--ws-primary)] bg-[var(--ws-soft)]/70"
                      : "border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] hover:border-[var(--ws-border)]"
                  }`}
                  style={
                    isSelected && accentColor
                      ? { borderColor: accentColor }
                      : undefined
                  }
                >
                  {step.done ? (
                    <CheckCircle2
                      size={16}
                      className="shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="h-5 w-5 rounded-full text-[11px] font-semibold inline-flex items-center justify-center shrink-0 tabular-nums"
                      style={{
                        backgroundColor: isSelected
                          ? accentColor || "var(--ws-primary)"
                          : "var(--ws-soft)",
                        color: isSelected ? "#ffffff" : "var(--ws-text-secondary)",
                      }}
                    >
                      {index + 1}
                    </span>
                  )}
                  <span
                    className={`text-xs leading-snug truncate ${
                      isSelected
                        ? "font-semibold text-[var(--ws-text)]"
                        : "font-medium text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    {step.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-[12px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--ws-text)]">
                {activeStep.title}
              </p>
              <p className="text-xs leading-relaxed text-[var(--ws-text-secondary)] max-w-[65ch]">
                {activeStep.description}
              </p>
            </div>

            {activeStep.actionLabel && activeStep.actionHref ? (
              <Link
                href={activeStep.actionHref}
                className="ws-btn-primary !min-h-[42px] !px-4 !text-xs shrink-0 whitespace-nowrap w-full sm:w-auto justify-center"
                style={accentColor ? { backgroundColor: accentColor, borderColor: accentColor } : undefined}
              >
                <span>{activeStep.actionLabel}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ) : activeStep.actionLabel && activeStep.onAction ? (
              <button
                type="button"
                onClick={activeStep.onAction}
                className="ws-btn-primary !min-h-[42px] !px-4 !text-xs shrink-0 whitespace-nowrap w-full sm:w-auto justify-center"
                style={accentColor ? { backgroundColor: accentColor, borderColor: accentColor } : undefined}
              >
                <span>{activeStep.actionLabel}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
