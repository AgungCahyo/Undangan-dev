import type { Transition, Variants } from "motion/react";

/**
 * KalaNikah centralized motion tokens and pure gesture/positioning helpers.
 * Platform UI only — never overrides published invitation template motion.
 */

export const MOTION_DURATION = {
  instant: 0.12,
  fast: 0.18,
  base: 0.24,
  slow: 0.34,
  sheet: 0.32,
} as const;

export const MOTION_EASE = {
  /** Calm, grounded ease-out matching KalaNikah editorial feel. */
  standard: [0.22, 1, 0.36, 1] as const,
  /** Snappy exit curve so dismissing overlays feels immediate. */
  exit: [0.4, 0, 1, 1] as const,
  /** Expressive deceleration for drawer / sheet reveals. */
  emphasis: [0.16, 1, 0.3, 1] as const,
} as const;

export const MOTION_SPRING = {
  sheet: {
    type: "spring",
    stiffness: 380,
    damping: 36,
    mass: 0.9,
  } satisfies Transition,
  drawer: {
    type: "spring",
    stiffness: 400,
    damping: 38,
    mass: 0.85,
  } satisfies Transition,
  popover: {
    type: "spring",
    stiffness: 480,
    damping: 34,
    mass: 0.7,
  } satisfies Transition,
  tab: {
    type: "spring",
    stiffness: 460,
    damping: 36,
    mass: 0.75,
  } satisfies Transition,
  toast: {
    type: "spring",
    stiffness: 420,
    damping: 34,
    mass: 0.8,
  } satisfies Transition,
  control: {
    type: "spring",
    stiffness: 520,
    damping: 32,
    mass: 0.6,
  } satisfies Transition,
} as const;

export const MOTION_REDUCED_TRANSITION: Transition = {
  duration: MOTION_DURATION.instant,
  ease: "linear",
};

export const MODAL_TRANSITION: Transition = {
  duration: MOTION_DURATION.base,
  ease: MOTION_EASE.emphasis,
};

export const BACKDROP_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.standard },
  },
  exit: {
    opacity: 0,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
  },
};

export const DIALOG_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
  },
};

export const SHEET_VARIANTS: Variants = {
  hidden: { y: "100%" },
  visible: {
    y: 0,
    transition: MOTION_SPRING.sheet,
  },
  exit: {
    y: "100%",
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
  },
};

export const POPOVER_VARIANTS: Variants = {
  hidden: (side: "top" | "bottom" | "left" | "right" = "bottom") => ({
    opacity: 0,
    scale: 0.96,
    y: side === "top" ? 6 : side === "bottom" ? -6 : 0,
    x: side === "left" ? 6 : side === "right" ? -6 : 0,
  }),
  visible: {
    opacity: 1,
    scale: 1,
    x: 0,
    y: 0,
    transition: MOTION_SPRING.popover,
  },
  exit: (side: "top" | "bottom" | "left" | "right" = "bottom") => ({
    opacity: 0,
    scale: 0.97,
    y: side === "top" ? 4 : side === "bottom" ? -4 : 0,
    x: side === "left" ? 4 : side === "right" ? -4 : 0,
    transition: { duration: MOTION_DURATION.instant, ease: MOTION_EASE.exit },
  }),
};

export const TOAST_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: MOTION_SPRING.toast,
  },
  exit: {
    opacity: 0,
    x: 24,
    scale: 0.96,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
  },
};

export const PAGE_TRANSITION_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
  },
};

export type DrawerSide = "left" | "right" | "top" | "bottom";

export function getDrawerVariants(side: DrawerSide): Variants {
  const hiddenOffset =
    side === "left"
      ? { x: "-100%", y: 0 }
      : side === "right"
        ? { x: "100%", y: 0 }
        : side === "top"
          ? { x: 0, y: "-100%" }
          : { x: 0, y: "100%" };

  return {
    hidden: hiddenOffset,
    visible: {
      x: 0,
      y: 0,
      transition: MOTION_SPRING.drawer,
    },
    exit: {
      ...hiddenOffset,
      transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
    },
  };
}

export type SheetSnapPoint = "compact" | "expanded" | "fullscreen";

export const SHEET_SNAP_FRACTIONS: Record<SheetSnapPoint, number> = {
  compact: 0.56,
  expanded: 0.86,
  fullscreen: 0.96,
};

export type SheetSnapDecision =
  | { action: "dismiss" }
  | { action: "snap"; snap: SheetSnapPoint; fraction: number };

/**
 * Pure snap-point resolver for draggable mobile bottom sheets.
 * Combines current sheet height, drag displacement, and release velocity
 * so short flicks feel decisive while slow drags snap to the nearest stop.
 */
export function resolveSheetSnapTarget(input: {
  currentSnap: SheetSnapPoint;
  dragOffsetPx: number;
  velocityPxPerSec: number;
  viewportHeight: number;
  snapPoints: readonly SheetSnapPoint[];
  dismissible: boolean;
  dismissVelocityThreshold?: number;
  snapVelocityThreshold?: number;
}): SheetSnapDecision {
  const safeViewport = Math.max(320, input.viewportHeight || 720);
  const available = Array.from(new Set(input.snapPoints)).sort(
    (a, b) => SHEET_SNAP_FRACTIONS[a] - SHEET_SNAP_FRACTIONS[b]
  );

  if (available.length === 0) {
    return input.dismissible && input.dragOffsetPx > safeViewport * 0.2
      ? { action: "dismiss" }
      : { action: "snap", snap: "expanded", fraction: SHEET_SNAP_FRACTIONS.expanded };
  }

  const dismissVelocity = input.dismissVelocityThreshold ?? 650;
  const snapVelocity = input.snapVelocityThreshold ?? 360;
  const currentFraction = SHEET_SNAP_FRACTIONS[input.currentSnap];
  const currentIndex = Math.max(0, available.indexOf(input.currentSnap));
  const lowestSnap = available[0]!;
  const lowestFraction = SHEET_SNAP_FRACTIONS[lowestSnap];

  // Positive offset/velocity means dragging downward (toward closing).
  const currentHeightPx = currentFraction * safeViewport;
  const projectedHeightPx = currentHeightPx - input.dragOffsetPx;
  const projectedFraction = projectedHeightPx / safeViewport;

  // Fast downward flick dismisses immediately when dismissible.
  if (input.dismissible && input.velocityPxPerSec >= dismissVelocity && input.dragOffsetPx > 32) {
    return { action: "dismiss" };
  }

  // Slow drag past 68% of the lowest snap point dismisses if allowed.
  if (input.dismissible && projectedFraction < lowestFraction * 0.68) {
    return { action: "dismiss" };
  }

  // Moderate flick steps one snap point up or down.
  if (input.velocityPxPerSec >= snapVelocity && input.dragOffsetPx > 20) {
    if (currentIndex > 0) {
      const target = available[currentIndex - 1]!;
      return { action: "snap", snap: target, fraction: SHEET_SNAP_FRACTIONS[target] };
    }
    if (input.dismissible && input.dragOffsetPx > safeViewport * 0.14) {
      return { action: "dismiss" };
    }
  }

  if (input.velocityPxPerSec <= -snapVelocity && input.dragOffsetPx < -20) {
    const nextIndex = Math.min(available.length - 1, currentIndex + 1);
    const target = available[nextIndex]!;
    return { action: "snap", snap: target, fraction: SHEET_SNAP_FRACTIONS[target] };
  }

  // Otherwise snap to the closest configured fraction.
  let best = available[0]!;
  let bestDist = Math.abs(projectedFraction - SHEET_SNAP_FRACTIONS[best]);
  for (let i = 1; i < available.length; i++) {
    const candidate = available[i]!;
    const dist = Math.abs(projectedFraction - SHEET_SNAP_FRACTIONS[candidate]);
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }

  return {
    action: "snap",
    snap: best,
    fraction: SHEET_SNAP_FRACTIONS[best],
  };
}

export interface RectLike {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface ComputedPopoverPosition {
  top: number;
  left: number;
  side: "top" | "bottom";
  maxHeight: number;
  transformOrigin: string;
}

/**
 * Pure viewport collision & flip positioning helper for portal popovers,
 * dropdowns, selects, and tooltips.
 */
export function computePopoverPosition(input: {
  triggerRect: RectLike;
  popoverWidth: number;
  popoverHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  preferredSide?: "top" | "bottom";
  align?: "start" | "center" | "end";
  offset?: number;
  padding?: number;
}): ComputedPopoverPosition {
  const offset = input.offset ?? 8;
  const padding = input.padding ?? 12;
  const preferredSide = input.preferredSide ?? "bottom";
  const align = input.align ?? "start";

  const spaceBelow = Math.max(0, input.viewportHeight - input.triggerRect.bottom - offset - padding);
  const spaceAbove = Math.max(0, input.triggerRect.top - offset - padding);

  let side: "top" | "bottom" = preferredSide;
  if (preferredSide === "bottom" && spaceBelow < input.popoverHeight && spaceAbove > spaceBelow) {
    side = "top";
  } else if (preferredSide === "top" && spaceAbove < input.popoverHeight && spaceBelow > spaceAbove) {
    side = "bottom";
  }

  const maxHeight = Math.max(120, side === "bottom" ? spaceBelow : spaceAbove);
  const effectiveHeight = Math.min(input.popoverHeight, maxHeight);

  const rawTop =
    side === "bottom"
      ? input.triggerRect.bottom + offset
      : input.triggerRect.top - offset - effectiveHeight;

  const top = Math.max(
    padding,
    Math.min(rawTop, Math.max(padding, input.viewportHeight - effectiveHeight - padding))
  );

  let rawLeft = input.triggerRect.left;
  if (align === "center") {
    rawLeft = input.triggerRect.left + input.triggerRect.width / 2 - input.popoverWidth / 2;
  } else if (align === "end") {
    rawLeft = input.triggerRect.right - input.popoverWidth;
  }

  const maxLeft = Math.max(padding, input.viewportWidth - input.popoverWidth - padding);
  const left = Math.max(padding, Math.min(rawLeft, maxLeft));

  const originX = align === "center" ? "center" : align === "end" ? "right" : "left";
  const originY = side === "bottom" ? "top" : "bottom";

  return {
    top,
    left,
    side,
    maxHeight,
    transformOrigin: `${originY} ${originX}`,
  };
}

/* ── Legacy Invitation Template Motion Exports (kept stable for all 15 templates) ── */
export const viewportOnce = { once: true, amount: "some" as const };

export const easeOut: Transition = {
  duration: 0.7,
  ease: MOTION_EASE.standard,
};

export const easeOutSlow: Transition = {
  duration: 1.0,
  ease: MOTION_EASE.standard,
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1 },
};

export const lineReveal: Variants = {
  hidden: { scaleX: 0 },
  visible: { scaleX: 1 },
};

