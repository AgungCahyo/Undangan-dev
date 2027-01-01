"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

export type CoachmarkStatus = "active" | "skipped" | "completed";
export type CoachmarkCategory = "core" | "optional" | "conditional";

export interface CoachmarkState {
  status: CoachmarkStatus;
  step: number;
}

export interface CoachmarkStep {
  id: string;
  title: string;
  /** CSS selector(s); first visible matching element is spotlighted. */
  selector: string;
  message: string;
  /** Distinction so users always know what is core vs optional vs conditional. */
  category?: CoachmarkCategory;
  /** Optional builder step ID where this coachmark belongs. */
  whenBuilderStep?: string;
  /** Optional guided section card inside the `content` builder step. */
  whenSection?: "couple" | "parents" | "events" | "closing" | "story" | "gift";
  /** Optional modal that must be open for this step. */
  whenModal?: "quick-features";
  /** How user advances: manual Next/Prev buttons (default) or clicking the real target button. */
  advanceOn?: "manual" | "click";
}

export const PERSONAL_EDITOR_COACHMARK_KEY = "kalanikah:coachmark:personal-editor:v2";

const DEFAULT_STATE: CoachmarkState = { status: "active", step: 0 };
const SSR_SENTINEL = "__ssr__";
const SPOTLIGHT_PAD = 6;
const TOOLTIP_GAP = 12;
const VIEWPORT_PAD = 12;

const CATEGORY_LABELS: Record<CoachmarkCategory, string> = {
  core: "Utama",
  optional: "Opsional",
  conditional: "Jika tersedia",
};

const listeners = new Map<string, Set<() => void>>();

function subscribeCoachmark(storageKey: string, onChange: () => void): () => void {
  let set = listeners.get(storageKey);
  if (!set) {
    set = new Set();
    listeners.set(storageKey, set);
  }
  set.add(onChange);

  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) onChange();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return () => {
    set?.delete(onChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function readCoachmarkRaw(storageKey: string): string {
  if (typeof window === "undefined") return SSR_SENTINEL;
  try {
    return window.localStorage.getItem(storageKey) ?? "";
  } catch {
    return "";
  }
}

function parseCoachmarkState(raw: string): CoachmarkState {
  if (!raw || raw === SSR_SENTINEL) return DEFAULT_STATE;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return DEFAULT_STATE;
    const obj = parsed as Record<string, unknown>;
    const status =
      obj.status === "skipped" || obj.status === "completed" || obj.status === "active"
        ? obj.status
        : "active";
    const step =
      typeof obj.step === "number" && Number.isInteger(obj.step) && obj.step >= 0
        ? obj.step
        : 0;
    return { status, step };
  } catch {
    return DEFAULT_STATE;
  }
}

export function writeCoachmarkState(storageKey: string, next: CoachmarkState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  const set = listeners.get(storageKey);
  if (set) {
    for (const cb of set) cb();
  }
}

export function resetCoachmark(storageKey: string): void {
  writeCoachmarkState(storageKey, { status: "active", step: 0 });
}

function findVisibleTarget(selector: string): HTMLElement | null {
  if (typeof document === "undefined") return null;
  // Evaluate comma-separated selectors in explicit priority order (NOT DOM order),
  // so primary content anchors always win over earlier fallback tab buttons.
  const parts = selector
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  for (const part of parts) {
    let nodes: NodeListOf<Element>;
    try {
      nodes = document.querySelectorAll(part);
    } catch {
      continue;
    }
    for (const node of nodes) {
      if (!(node instanceof HTMLElement)) continue;
      const style = window.getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        continue;
      }
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return node;
      }
    }
  }
  return null;
}

function selectorExistsInDom(selector: string): boolean {
  if (typeof document === "undefined") return false;
  try {
    return document.querySelector(selector) !== null;
  } catch {
    return false;
  }
}

function isElementDisabled(el: HTMLElement): boolean {
  if (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) {
    return el.disabled;
  }
  return el.getAttribute("aria-disabled") === "true" || el.hasAttribute("disabled");
}

interface BoxMetrics {
  rect: { top: number; left: number; width: number; height: number };
  vpTop: number;
  vpLeft: number;
  vpWidth: number;
  vpHeight: number;
  safeTop: number;
  safeBottom: number;
  targetInsideBottomBar: boolean;
  targetInsideHeader: boolean;
  targetInsideModal: boolean;
  targetDisabled: boolean;
}

function measureBox(target: HTMLElement): BoxMetrics {
  const r = target.getBoundingClientRect();
  const vv = window.visualViewport;
  const vpTop = vv ? vv.offsetTop : 0;
  const vpLeft = vv ? vv.offsetLeft : 0;
  const vpWidth = vv ? vv.width : window.innerWidth;
  const vpHeight = vv ? vv.height : window.innerHeight;
  const vpBottom = vpTop + vpHeight;

  const modal = target.closest('[data-testid="personal-quick-features-modal"]');
  const targetInsideModal = Boolean(modal);

  const header = document.querySelector(".kn-workspace > header");
  const targetInsideHeader = Boolean(header && header.contains(target));
  let safeTop = vpTop;
  if (!targetInsideHeader && !targetInsideModal && header instanceof HTMLElement) {
    const hRect = header.getBoundingClientRect();
    if (
      hRect.height > 0 &&
      hRect.top <= vpTop + 4 &&
      hRect.bottom > safeTop &&
      hRect.bottom < vpBottom - 80
    ) {
      safeTop = hRect.bottom;
    }
  }

  const stickyBar = document.querySelector('[data-testid="builder-sticky-bar"]');
  const targetInsideBottomBar = Boolean(stickyBar && stickyBar.contains(target));
  let safeBottom = vpBottom;
  if (!targetInsideBottomBar && !targetInsideModal && stickyBar instanceof HTMLElement) {
    const barStyle = window.getComputedStyle(stickyBar);
    const barRect = stickyBar.getBoundingClientRect();
    if (barStyle.display !== "none" && barRect.height > 0 && barRect.top < vpBottom) {
      safeBottom = Math.min(safeBottom, barRect.top);
    }
  }

  if (targetInsideModal && modal instanceof HTMLElement) {
    const modalFooter = modal.querySelector("footer");
    if (modalFooter instanceof HTMLElement) {
      const fRect = modalFooter.getBoundingClientRect();
      if (fRect.height > 0 && fRect.top < safeBottom) {
        safeBottom = Math.min(safeBottom, fRect.top);
      }
    }
    const modalHeader = modal.querySelector("header");
    if (modalHeader instanceof HTMLElement) {
      const mhRect = modalHeader.getBoundingClientRect();
      if (mhRect.height > 0 && mhRect.bottom > safeTop && mhRect.bottom < safeBottom - 100) {
        safeTop = mhRect.bottom;
      }
    }
  }

  return {
    rect: { top: r.top, left: r.left, width: r.width, height: r.height },
    vpTop,
    vpLeft,
    vpWidth,
    vpHeight,
    safeTop,
    safeBottom,
    targetInsideBottomBar,
    targetInsideHeader,
    targetInsideModal,
    targetDisabled: isElementDisabled(target),
  };
}

interface SpotlightCoachmarkProps {
  storageKey: string;
  steps: readonly CoachmarkStep[];
  currentBuilderStep: string;
  /** Currently open modal identifier, if any. */
  activeModal?: "quick-features" | null;
  /** Invoked directly on Next/Prev clicks so React prepares the step, section, or modal. */
  onRequestStep?: (step: CoachmarkStep) => void;
  /** Disable rendering (e.g., reseller workspace or read-only mode). */
  disabled?: boolean;
}

export function SpotlightCoachmark({
  storageKey,
  steps,
  currentBuilderStep,
  activeModal = null,
  onRequestStep,
  disabled = false,
}: SpotlightCoachmarkProps) {
  const raw = useSyncExternalStore(
    (onChange) => subscribeCoachmark(storageKey, onChange),
    () => readCoachmarkRaw(storageKey),
    () => SSR_SENTINEL
  );
  const hydrated = raw !== SSR_SENTINEL;
  const state = parseCoachmarkState(raw);
  const [resolved, setResolved] = useState<{
    stepId: string;
    builderStep: string;
    modalKey: string;
    el: HTMLElement;
    metrics: BoxMetrics;
  } | null>(null);
  const [tooltipSize, setTooltipSize] = useState<{ width: number; height: number }>({
    width: 280,
    height: 128,
  });
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const scrolledStepRef = useRef<string | null>(null);

  const safeIndex = steps.length > 0 ? Math.min(state.step, steps.length - 1) : 0;
  const activeStep =
    !disabled && hydrated && state.status === "active" && steps.length > 0 && state.step < steps.length
      ? steps[safeIndex]!
      : null;
  const modalKey = activeModal ?? "";

  const isExpectedContext = Boolean(
    activeStep &&
      (!activeStep.whenBuilderStep || activeStep.whenBuilderStep === currentBuilderStep) &&
      (activeStep.whenModal ?? "") === modalKey
  );

  const targetEl =
    activeStep &&
    isExpectedContext &&
    resolved &&
    resolved.stepId === activeStep.id &&
    resolved.builderStep === currentBuilderStep &&
    resolved.modalKey === modalKey
      ? resolved.el
      : null;
  const metrics = targetEl && resolved ? resolved.metrics : null;

  const goToStepIndex = useCallback(
    (targetIndex: number) => {
      scrolledStepRef.current = null;
      if (targetIndex >= steps.length) {
        writeCoachmarkState(storageKey, { status: "completed", step: steps.length });
        return;
      }
      const clamped = Math.max(0, targetIndex);
      const nextStep = steps[clamped];
      if (nextStep) {
        onRequestStep?.(nextStep);
      }
      writeCoachmarkState(storageKey, { status: "active", step: clamped });
    },
    [onRequestStep, steps, storageKey]
  );

  const advance = useCallback(
    (fromIndex: number) => {
      goToStepIndex(fromIndex + 1);
    },
    [goToStepIndex]
  );

  const goBack = useCallback(
    (fromIndex: number) => {
      if (fromIndex > 0) {
        goToStepIndex(fromIndex - 1);
      }
    },
    [goToStepIndex]
  );

  const handleSkip = useCallback(() => {
    scrolledStepRef.current = null;
    writeCoachmarkState(storageKey, { status: "skipped", step: 0 });
  }, [storageKey]);

  // Allow Escape key to close the coachmark cleanly without interfering with modals unless active.
  useEffect(() => {
    if (!activeStep || !targetEl) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        handleSkip();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [activeStep, handleSkip, targetEl]);

  // Resolve visible DOM element for the active step using MutationObserver + safe retries.
  // Never spotlight before target exists; if element is temporarily hidden (e.g. mobile sticky bar
  // while keyboard closes or dynamic modal loading), wait instead of skipping.
  useEffect(() => {
    if (!activeStep || !isExpectedContext) return;

    let cancelled = false;
    let rafId = 0;
    let waitingTimer = 0;
    let absentAttempts = 0;
    const maxAbsentAttempts = activeStep.whenModal ? 120 : 30;

    const resolveTarget = () => {
      if (cancelled) return;
      const found = findVisibleTarget(activeStep.selector);
      if (found) {
        let box = measureBox(found);
        if (scrolledStepRef.current !== activeStep.id) {
          scrolledStepRef.current = activeStep.id;
          const activeInsideTarget =
            document.activeElement instanceof Node && found.contains(document.activeElement);
          const usableH = Math.max(120, box.safeBottom - box.safeTop);
          const needsScroll =
            !box.targetInsideBottomBar &&
            !box.targetInsideHeader &&
            !activeInsideTarget &&
            (box.rect.top < box.safeTop + 8 ||
              box.rect.top + box.rect.height > box.safeBottom - 12 ||
              (box.rect.height > 260 && box.rect.top - box.safeTop > 28 && box.safeBottom - (box.rect.top + box.rect.height) < 175));
          if (needsScroll) {
            if (box.targetInsideModal) {
              found.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "center" });
            } else {
              const targetPageY = window.scrollY + box.rect.top;
              const desiredTopOffset =
                box.rect.height > usableH * 0.45
                  ? box.safeTop + 10
                  : Math.max(box.safeTop + 16, box.safeTop + Math.round((usableH - box.rect.height) * 0.25));
              window.scrollTo({
                top: Math.max(0, targetPageY - desiredTopOffset),
                behavior: "instant" as ScrollBehavior,
              });
            }
            box = measureBox(found);
          }
        }
        setResolved({
          stepId: activeStep.id,
          builderStep: currentBuilderStep,
          modalKey,
          el: found,
          metrics: box,
        });
        return;
      }

      if (selectorExistsInDom(activeStep.selector)) {
        setResolved(null);
        waitingTimer = window.setTimeout(resolveTarget, 120);
        return;
      }

      absentAttempts += 1;
      if (absentAttempts < maxAbsentAttempts) {
        waitingTimer = window.setTimeout(resolveTarget, activeStep.whenModal ? 60 : 50);
      } else {
        setResolved(null);
        advance(safeIndex);
      }
    };

    const scheduleResolve = () => {
      if (cancelled) return;
      if (waitingTimer) window.clearTimeout(waitingTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(resolveTarget);
    };

    const observer =
      typeof MutationObserver === "function"
        ? new MutationObserver(scheduleResolve)
        : null;
    observer?.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "aria-selected", "data-testid", "data-coachmark-target"],
    });

    rafId = window.requestAnimationFrame(resolveTarget);
    window.addEventListener("resize", scheduleResolve);
    window.visualViewport?.addEventListener("resize", scheduleResolve);
    document.addEventListener("focusout", scheduleResolve);

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      if (waitingTimer) window.clearTimeout(waitingTimer);
      window.removeEventListener("resize", scheduleResolve);
      window.visualViewport?.removeEventListener("resize", scheduleResolve);
      document.removeEventListener("focusout", scheduleResolve);
    };
  }, [activeStep, advance, currentBuilderStep, isExpectedContext, modalKey, safeIndex]);

  // Keep spotlight & tooltip synchronized with scroll, resize, and mobile keyboard (visualViewport).
  useEffect(() => {
    if (!targetEl || !activeStep) return;
    let rafId = 0;

    const sync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        if (!targetEl.isConnected) {
          const replacement = findVisibleTarget(activeStep.selector);
          if (replacement) {
            setResolved({
              stepId: activeStep.id,
              builderStep: currentBuilderStep,
              modalKey,
              el: replacement,
              metrics: measureBox(replacement),
            });
          } else {
            setResolved(null);
          }
          return;
        }
        const style = window.getComputedStyle(targetEl);
        const r = targetEl.getBoundingClientRect();
        if (style.display === "none" || style.visibility === "hidden" || r.width === 0 || r.height === 0) {
          setResolved(null);
          return;
        }
        setResolved({
          stepId: activeStep.id,
          builderStep: currentBuilderStep,
          modalKey,
          el: targetEl,
          metrics: measureBox(targetEl),
        });
      });
    };

    window.addEventListener("scroll", sync, true);
    window.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", sync, true);
      window.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
    };
  }, [targetEl, activeStep, currentBuilderStep, modalKey]);

  // Complete/advance when the user clicks the real target button on click-advance steps (e.g., Terbitkan).
  useEffect(() => {
    if (!targetEl || !activeStep || activeStep.advanceOn !== "click") return;
    const onClick = () => {
      if (isElementDisabled(targetEl)) return;
      window.setTimeout(() => advance(safeIndex), 0);
    };
    targetEl.addEventListener("click", onClick);
    return () => targetEl.removeEventListener("click", onClick);
  }, [targetEl, activeStep, advance, safeIndex]);

  // Measure rendered tooltip size accurately with ResizeObserver so clamping always keeps >=12px margin.
  useLayoutEffect(() => {
    const node = tooltipRef.current;
    if (!node || !targetEl) return;

    const updateSize = () => {
      const r = node.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setTooltipSize((prev) =>
          Math.abs(prev.width - r.width) > 0.5 || Math.abs(prev.height - r.height) > 0.5
            ? { width: r.width, height: r.height }
            : prev
        );
      }
    };

    updateSize();
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(updateSize);
      ro.observe(node);
      return () => ro.disconnect();
    }
    return undefined;
  }, [activeStep?.id, activeStep?.message, activeStep?.title, targetEl, metrics?.targetDisabled]);

  if (!activeStep || !targetEl || !metrics) return null;

  const spotTop = Math.max(metrics.vpTop + 4, metrics.rect.top - SPOTLIGHT_PAD);
  const spotLeft = Math.max(metrics.vpLeft + 4, metrics.rect.left - SPOTLIGHT_PAD);
  const rawSpotWidth = Math.min(metrics.vpWidth - 8, metrics.rect.width + SPOTLIGHT_PAD * 2);
  const spotWidth = Math.max(24, rawSpotWidth);
  const rawSpotHeight = metrics.rect.height + SPOTLIGHT_PAD * 2;
  const maxVisibleSpotH = Math.max(48, metrics.vpTop + metrics.vpHeight - spotTop - 8);
  const spotHeight = Math.min(rawSpotHeight, maxVisibleSpotH);
  const spotBottom = spotTop + spotHeight;

  const tooltipW = Math.min(304, Math.max(220, metrics.vpWidth - VIEWPORT_PAD * 2));
  const effTooltipH = tooltipSize.height;

  const usableTop = metrics.targetInsideHeader
    ? metrics.vpTop + VIEWPORT_PAD
    : metrics.safeTop + VIEWPORT_PAD;
  const usableBottom = metrics.targetInsideBottomBar
    ? metrics.vpTop + metrics.vpHeight - VIEWPORT_PAD
    : metrics.safeBottom - VIEWPORT_PAD;

  const spaceBelow = usableBottom - spotBottom - TOOLTIP_GAP;
  const spaceAbove = spotTop - usableTop - TOOLTIP_GAP;

  const spotRight = spotLeft + spotWidth;
  const minLeft = metrics.vpLeft + VIEWPORT_PAD;
  const maxLeft = Math.max(minLeft, metrics.vpLeft + metrics.vpWidth - tooltipW - VIEWPORT_PAD);
  const minTop =
    usableBottom - usableTop >= effTooltipH + 24 ? usableTop : metrics.vpTop + VIEWPORT_PAD;
  const maxTop = Math.max(minTop, usableBottom - effTooltipH);

  const canFitRight = spotRight + TOOLTIP_GAP + tooltipW <= metrics.vpLeft + metrics.vpWidth - VIEWPORT_PAD;
  const canFitLeft = spotLeft - TOOLTIP_GAP - tooltipW >= minLeft;

  let tooltipTop: number;
  let tooltipLeft: number;

  if (metrics.targetInsideBottomBar) {
    tooltipTop = Math.min(Math.max(spotTop - TOOLTIP_GAP - effTooltipH, minTop), maxTop);
    tooltipLeft = Math.min(Math.max(spotLeft + spotWidth / 2 - tooltipW / 2, minLeft), maxLeft);
  } else if (metrics.targetInsideHeader) {
    tooltipTop = Math.min(Math.max(spotBottom + TOOLTIP_GAP, minTop), maxTop);
    tooltipLeft = Math.min(Math.max(spotLeft + spotWidth / 2 - tooltipW / 2, minLeft), maxLeft);
  } else if (spaceBelow >= effTooltipH) {
    tooltipTop = Math.min(Math.max(spotBottom + TOOLTIP_GAP, minTop), maxTop);
    tooltipLeft = Math.min(Math.max(spotLeft + spotWidth / 2 - tooltipW / 2, minLeft), maxLeft);
  } else if (spaceAbove >= effTooltipH) {
    tooltipTop = Math.min(Math.max(spotTop - TOOLTIP_GAP - effTooltipH, minTop), maxTop);
    tooltipLeft = Math.min(Math.max(spotLeft + spotWidth / 2 - tooltipW / 2, minLeft), maxLeft);
  } else if (canFitRight) {
    tooltipLeft = spotRight + TOOLTIP_GAP;
    tooltipTop = Math.min(Math.max(spotTop + Math.min(24, Math.max(0, (spotHeight - effTooltipH) / 2)), minTop), maxTop);
  } else if (canFitLeft) {
    tooltipLeft = spotLeft - TOOLTIP_GAP - tooltipW;
    tooltipTop = Math.min(Math.max(spotTop + Math.min(24, Math.max(0, (spotHeight - effTooltipH) / 2)), minTop), maxTop);
  } else {
    const placeAbove = spaceAbove > spaceBelow;
    tooltipTop = placeAbove
      ? Math.min(Math.max(spotTop - TOOLTIP_GAP - effTooltipH, minTop), maxTop)
      : Math.min(Math.max(spotBottom + TOOLTIP_GAP, minTop), maxTop);
    tooltipLeft = Math.min(Math.max(spotLeft + spotWidth / 2 - tooltipW / 2, minLeft), maxLeft);
  }

  const isFirstStep = safeIndex === 0;
  const isLastStep = safeIndex === steps.length - 1;
  const category = activeStep.category ?? "core";
  const categoryLabel = CATEGORY_LABELS[category];

  return (
    <div
      data-testid="coachmark-overlay"
      aria-live="polite"
      className="fixed inset-0 z-[75] pointer-events-none"
    >
      {/* Dimmed cutout spotlight — pointer-events: none keeps real inputs/buttons tappable */}
      <div
        data-testid="coachmark-spotlight"
        style={{
          position: "fixed",
          top: spotTop,
          left: spotLeft,
          width: spotWidth,
          height: spotHeight,
          borderRadius: 12,
          boxShadow: "0 0 0 9999px rgba(20, 16, 12, 0.52)",
          border: "2px solid var(--ws-primary)",
          transition: "top 180ms ease, left 180ms ease, width 180ms ease, height 180ms ease",
          pointerEvents: "none",
        }}
      />

      {/* Compact accessible tooltip card */}
      <div
        ref={tooltipRef}
        role="dialog"
        aria-label={`Panduan langkah ${safeIndex + 1} dari ${steps.length}: ${activeStep.title}`}
        data-testid={`coachmark-step-${activeStep.id}`}
        style={{
          position: "fixed",
          top: tooltipTop,
          left: tooltipLeft,
          width: tooltipW,
          transition: "top 180ms ease, left 180ms ease",
        }}
        className="pointer-events-auto rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 py-2.5 shadow-xl text-[var(--ws-text)]"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <span className="text-[var(--ws-accent)] tabular-nums">
                {safeIndex + 1}/{steps.length}
              </span>
              <span className="text-[var(--ws-text-muted)]" aria-hidden="true">
                ·
              </span>
              <span
                className={
                  category === "core"
                    ? "text-[var(--ws-primary)]"
                    : "text-[var(--ws-text-secondary)]"
                }
              >
                {categoryLabel}
              </span>
            </div>
            <p className="text-[13px] font-semibold leading-snug text-[var(--ws-text)]">
              {activeStep.title}
            </p>
            <p className="text-xs leading-snug text-[var(--ws-text-secondary)]">
              {activeStep.message}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Lewati panduan"
            className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] -mr-1.5 -mt-1 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] shrink-0"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2 pt-1.5 border-t border-[var(--ws-border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-medium text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] underline underline-offset-4 min-h-[36px] inline-flex items-center shrink-0"
          >
            Lewati
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirstStep && (
              <button
                type="button"
                data-testid="coachmark-prev-btn"
                onClick={() => goBack(safeIndex)}
                className="min-h-[36px] px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-canvas)] text-xs font-medium text-[var(--ws-text)] hover:bg-[var(--ws-soft)] inline-flex items-center gap-1 shrink-0"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                Kembali
              </button>
            )}
            <button
              type="button"
              data-testid="coachmark-next-btn"
              onClick={() => advance(safeIndex)}
              className="min-h-[36px] px-3 rounded-lg bg-[var(--ws-primary)] text-white text-xs font-semibold hover:opacity-90 inline-flex items-center gap-1 shrink-0"
            >
              <span>{isLastStep ? "Selesai" : "Lanjut"}</span>
              {!isLastStep && <ArrowRight size={13} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
