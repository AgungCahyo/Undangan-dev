/**
 * Ref-counted body scroll lock safe for stacked/repeated modals.
 * Preserves and restores original overflow, paddingRight, and scroll position.
 */
interface ScrollLockSnapshot {
  overflow: string;
  paddingRight: string;
  overscrollBehavior: string;
  scrollX: number;
  scrollY: number;
}

let activeLocks = 0;
let snapshot: ScrollLockSnapshot | null = null;

export function getActiveScrollLockCount(): number {
  return activeLocks;
}

export function acquireBodyScrollLock(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  if (activeLocks === 0) {
    const { body, documentElement } = document;
    const scrollbarWidth = Math.max(0, window.innerWidth - documentElement.clientWidth);
    snapshot = {
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
      overscrollBehavior: body.style.overscrollBehavior,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
    };

    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    if (scrollbarWidth > 0) {
      const currentPadding = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
  }

  activeLocks += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);

    if (activeLocks === 0 && snapshot) {
      const { body } = document;
      body.style.overflow = snapshot.overflow;
      body.style.paddingRight = snapshot.paddingRight;
      body.style.overscrollBehavior = snapshot.overscrollBehavior;
      const restoreX = snapshot.scrollX;
      const restoreY = snapshot.scrollY;
      snapshot = null;
      if (window.scrollX !== restoreX || window.scrollY !== restoreY) {
        window.scrollTo(restoreX, restoreY);
      }
    }
  };
}

/** Test-only reset helper ensuring deterministic state across isolated cases. */
export function __resetScrollLockForTests(): void {
  activeLocks = 0;
  snapshot = null;
}
