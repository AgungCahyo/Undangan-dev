"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";

export type CoachmarkStatus = "active" | "skipped" | "completed";

export interface CoachmarkState {
  status: CoachmarkStatus;
  step: number;
}

export interface CoachmarkStep {
  id: string;
  /** CSS selector(s); first visible matching element is spotlighted. */
  selector: string;
  message: string;
  /** Optional builder step ID where this coachmark is relevant. */
  whenBuilderStep?: string;
  /** How user advances: edit+blur/enter for inputs, click for buttons. */
  advanceOn: "input-commit" | "click";
}

export const PERSONAL_EDITOR_COACHMARK_KEY = "kalanikah:coachmark:personal-editor:v1";

const DEFAULT_STATE: CoachmarkState = { status: "active", step: 0 };
const SSR_SENTINEL = "__ssr__";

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
  let nodes: NodeListOf<Element>;
  try {
    nodes = document.querySelectorAll(selector);
  } catch {
    return null;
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
  return null;
}

interface BoxMetrics {
  rect: { top: number; left: number; width: number; height: number };
  vpTop: number;
  vpLeft: number;
  vpWidth: number;
  vpHeight: number;
  safeBottom: number;
  targetInsideBottomBar: boolean;
}

function measureBox(target: HTMLElement): BoxMetrics {
  const r = target.getBoundingClientRect();
  const vv = window.visualViewport;
  const vpTop = vv ? vv.offsetTop : 0;
  const vpLeft = vv ? vv.offsetLeft : 0;
  const vpWidth = vv ? vv.width : window.innerWidth;
  const vpHeight = vv ? vv.height : window.innerHeight;
  const vpBottom = vpTop + vpHeight;

  const stickyBar = document.querySelector('[data-testid="builder-sticky-bar"]');
  const targetInsideBottomBar = Boolean(stickyBar && stickyBar.contains(target));
  let safeBottom = vpBottom;
  if (stickyBar instanceof HTMLElement && !targetInsideBottomBar) {
    const barStyle = window.getComputedStyle(stickyBar);
    const barRect = stickyBar.getBoundingClientRect();
    if (barStyle.display !== "none" && barRect.height > 0 && barRect.top < vpBottom) {
      safeBottom = Math.min(safeBottom, barRect.top);
    }
  }

  return {
    rect: { top: r.top, left: r.left, width: r.width, height: r.height },
    vpTop,
    vpLeft,
    vpWidth,
    vpHeight,
    safeBottom,
    targetInsideBottomBar,
  };
}

interface SpotlightCoachmarkProps {
  storageKey: string;
  steps: readonly CoachmarkStep[];
  currentBuilderStep: string;
  /** Disable rendering (e.g., reseller workspace or read-only mode). */
  disabled?: boolean;
}

const SPOTLIGHT_PAD = 6;
const TOOLTIP_GAP = 12;
const VIEWPORT_PAD = 12;

export function SpotlightCoachmark({
  storageKey,
  steps,
  currentBuilderStep,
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
    el: HTMLElement;
    metrics: BoxMetrics;
  } | null>(null);
  const [tooltipSize, setTooltipSize] = useState<{ width: number; height: number }>({
    width: 248,
    height: 82,
  });
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const scrolledStepRef = useRef<string | null>(null);
  const editedRef = useRef(false);

  const activeStepIndex = state.step;
  const activeStep =
    !disabled && hydrated && state.status === "active" && activeStepIndex < steps.length
      ? steps[activeStepIndex]
      : null;

  const isExpectedStep = Boolean(
    activeStep &&
      (!activeStep.whenBuilderStep || activeStep.whenBuilderStep === currentBuilderStep)
  );
  const targetEl =
    activeStep &&
    isExpectedStep &&
    resolved &&
    resolved.stepId === activeStep.id &&
    resolved.builderStep === currentBuilderStep
      ? resolved.el
      : null;
  const metrics = targetEl && resolved ? resolved.metrics : null;

  const advance = useCallback(
    (fromIndex: number) => {
      const nextIndex = fromIndex + 1;
      editedRef.current = false;
      if (nextIndex >= steps.length) {
        writeCoachmarkState(storageKey, { status: "completed", step: nextIndex });
      } else {
        writeCoachmarkState(storageKey, { status: "active", step: nextIndex });
      }
    },
    [steps.length, storageKey]
  );

  const handleSkip = useCallback(() => {
    editedRef.current = false;
    writeCoachmarkState(storageKey, { status: "skipped", step: 0 });
  }, [storageKey]);

  // Resolve visible DOM element for active step; skip gracefully if missing on its expected builder step.
  useEffect(() => {
    if (!activeStep || !isExpectedStep) return;

    let cancelled = false;
    let rafId = 0;
    let attempts = 0;

    const resolveTarget = () => {
      if (cancelled) return;
      const found = findVisibleTarget(activeStep.selector);
      if (found) {
        const box = measureBox(found);
        setResolved({
          stepId: activeStep.id,
          builderStep: currentBuilderStep,
          el: found,
          metrics: box,
        });
        if (scrolledStepRef.current !== activeStep.id) {
          scrolledStepRef.current = activeStep.id;
          if (
            !box.targetInsideBottomBar &&
            document.activeElement !== found &&
            (box.rect.top < box.vpTop + 72 || box.rect.top + box.rect.height > box.safeBottom - 20)
          ) {
            found.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }
        return;
      }

      attempts += 1;
      // Give the DOM a short window after step transitions, then skip cleanly without error.
      if (attempts < 8) {
        rafId = window.requestAnimationFrame(resolveTarget);
      } else {
        setResolved(null);
        advance(activeStepIndex);
      }
    };

    rafId = window.requestAnimationFrame(resolveTarget);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeStep, activeStepIndex, advance, currentBuilderStep, isExpectedStep]);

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
              el: replacement,
              metrics: measureBox(replacement),
            });
          } else {
            setResolved(null);
          }
          return;
        }
        setResolved({
          stepId: activeStep.id,
          builderStep: currentBuilderStep,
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
  }, [targetEl, activeStep, currentBuilderStep]);

  // Advance step when the user performs the real action on the highlighted element.
  useEffect(() => {
    if (!targetEl || !activeStep) return;
    editedRef.current = false;

    if (activeStep.advanceOn === "click") {
      const onClick = () => {
        window.setTimeout(() => advance(activeStepIndex), 0);
      };
      targetEl.addEventListener("click", onClick);
      return () => targetEl.removeEventListener("click", onClick);
    }

    const onInput = () => {
      editedRef.current = true;
    };
    const onBlur = () => {
      if (editedRef.current) {
        advance(activeStepIndex);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        editedRef.current = true;
        advance(activeStepIndex);
      }
    };

    targetEl.addEventListener("input", onInput);
    targetEl.addEventListener("blur", onBlur);
    targetEl.addEventListener("keydown", onKeyDown);

    // If user directly clicks the next-step button while on step 1, advance immediately to avoid getting stuck.
    const nextBtn = document.querySelector('[data-testid="builder-next-step"]');
    const onNextClick = () => {
      window.setTimeout(() => advance(activeStepIndex), 0);
    };
    nextBtn?.addEventListener("click", onNextClick);

    return () => {
      targetEl.removeEventListener("input", onInput);
      targetEl.removeEventListener("blur", onBlur);
      targetEl.removeEventListener("keydown", onKeyDown);
      nextBtn?.removeEventListener("click", onNextClick);
    };
  }, [targetEl, activeStep, activeStepIndex, advance]);

  useLayoutEffect(() => {
    if (!tooltipRef.current || !targetEl) return;
    const rect = tooltipRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setTooltipSize((prev) =>
        Math.abs(prev.width - rect.width) > 1 || Math.abs(prev.height - rect.height) > 1
          ? { width: rect.width, height: rect.height }
          : prev
      );
    }
  }, [activeStep?.id, targetEl]);

  if (!activeStep || !targetEl || !metrics) return null;

  const spotTop = Math.max(metrics.vpTop + 4, metrics.rect.top - SPOTLIGHT_PAD);
  const spotLeft = Math.max(metrics.vpLeft + 4, metrics.rect.left - SPOTLIGHT_PAD);
  const spotWidth = Math.min(
    metrics.vpWidth - 8,
    metrics.rect.width + SPOTLIGHT_PAD * 2
  );
  const spotHeight = metrics.rect.height + SPOTLIGHT_PAD * 2;
  const spotBottom = spotTop + spotHeight;

  const maxTooltipW = Math.min(280, Math.max(200, metrics.vpWidth - VIEWPORT_PAD * 2));
  const effTooltipH = tooltipSize.height;
  const effTooltipW = Math.min(tooltipSize.width, maxTooltipW);

  const spaceBelow = metrics.safeBottom - spotBottom - TOOLTIP_GAP;
  const spaceAbove = spotTop - metrics.vpTop - TOOLTIP_GAP;

  let placeAbove = false;
  if (metrics.targetInsideBottomBar) {
    placeAbove = true;
  } else if (spaceBelow < effTooltipH + VIEWPORT_PAD && spaceAbove >= effTooltipH + VIEWPORT_PAD) {
    placeAbove = true;
  } else if (spaceBelow < spaceAbove) {
    placeAbove = true;
  }

  let tooltipTop = placeAbove
    ? spotTop - TOOLTIP_GAP - effTooltipH
    : spotBottom + TOOLTIP_GAP;

  // Clamp tooltip inside visible viewport (and above bottom bar unless target itself is inside the bar).
  const minTop = metrics.vpTop + VIEWPORT_PAD;
  const maxTop = Math.max(
    minTop,
    (metrics.targetInsideBottomBar ? metrics.vpTop + metrics.vpHeight : metrics.safeBottom) -
      effTooltipH -
      VIEWPORT_PAD
  );
  tooltipTop = Math.min(Math.max(tooltipTop, minTop), maxTop);

  const preferredLeft = spotLeft + spotWidth / 2 - effTooltipW / 2;
  const minLeft = metrics.vpLeft + VIEWPORT_PAD;
  const maxLeft = Math.max(minLeft, metrics.vpLeft + metrics.vpWidth - effTooltipW - VIEWPORT_PAD);
  const alignRightEdge = preferredLeft >= maxLeft;
  const tooltipLeft = Math.min(Math.max(preferredLeft, minLeft), maxLeft);

  return (
    <div
      data-testid="coachmark-overlay"
      aria-live="polite"
      className="fixed inset-0 z-[70] pointer-events-none"
    >
      {/* Dimmed cutout spotlight — pointer-events: none keeps the real target tappable */}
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

      {/* Compact interactive tooltip bubble */}
      <div
        ref={tooltipRef}
        role="dialog"
        aria-label={`Panduan langkah ${activeStepIndex + 1} dari ${steps.length}`}
        data-testid={`coachmark-step-${activeStep.id}`}
        style={{
          position: "fixed",
          top: tooltipTop,
          ...(alignRightEdge ? { right: VIEWPORT_PAD } : { left: tooltipLeft }),
          maxWidth: maxTooltipW,
          transition: "top 180ms ease, left 180ms ease, right 180ms ease",
        }}
        className="pointer-events-auto rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3.5 py-2.5 shadow-xl text-[var(--ws-text)]"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-semibold text-[var(--ws-accent)] tabular-nums">
              {activeStepIndex + 1}/{steps.length}
            </p>
            <p className="text-sm font-semibold leading-snug text-[var(--ws-text)]">
              {activeStep.message}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Lewati panduan sorot"
            className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] -mr-1 -mt-0.5 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-soft)] shrink-0"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-medium text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] underline underline-offset-4 min-h-[32px] inline-flex items-center"
          >
            Lewati
          </button>
          {activeStep.advanceOn === "input-commit" ? (
            <button
              type="button"
              onClick={() => advance(activeStepIndex)}
              className="text-xs font-semibold text-[var(--ws-primary)] hover:underline min-h-[32px] inline-flex items-center"
            >
              Berikutnya
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
