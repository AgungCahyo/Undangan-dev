"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { acquireBodyScrollLock } from "@/src/features/photobooth/utils/scroll-lock";

/**
 * Lightweight global overlay stack so nested modals, drawers, and popovers
 * handle Escape from topmost layer downward without accidentally closing parents.
 */
const overlayStack: string[] = [];

export function isTopOverlay(id: string): boolean {
  return overlayStack.length === 0 || overlayStack[overlayStack.length - 1] === id;
}

export function getOverlayStackDepth(): number {
  return overlayStack.length;
}

export function registerOverlay(id: string): () => void {
  if (!overlayStack.includes(id)) {
    overlayStack.push(id);
  }
  return () => {
    const idx = overlayStack.indexOf(id);
    if (idx >= 0) overlayStack.splice(idx, 1);
  };
}

export function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hasAttribute("aria-hidden") && el.offsetParent !== null);
}

/**
 * Unified overlay accessibility hook:
 * - Ref-counted body scroll lock (when lockScroll is true)
 * - Focus trap (Tab / Shift+Tab)
 * - Focus restore to triggering element upon close
 * - Stack-aware Escape handling
 */
export function useOverlayBehavior(options: {
  open: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  dismissible?: boolean;
  busy?: boolean;
  lockScroll?: boolean;
  trapFocus?: boolean;
  autoFocus?: boolean;
}) {
  const {
    open,
    containerRef,
    onClose,
    dismissible = true,
    busy = false,
    lockScroll = true,
    trapFocus = true,
    autoFocus = true,
  } = options;

  const overlayId = useId();
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const unregister = registerOverlay(overlayId);
    const releaseScrollLock = lockScroll ? acquireBodyScrollLock() : () => {};

    const focusTimer = autoFocus
      ? window.setTimeout(() => {
          const panel = containerRef.current;
          if (!panel) return;
          if (panel.contains(document.activeElement)) return;
          const focusables = getFocusableElements(panel);
          if (focusables.length > 0) {
            focusables[0]!.focus({ preventScroll: true });
          } else {
            panel.focus({ preventScroll: true });
          }
        }, 16)
      : null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isTopOverlay(overlayId)) return;

      if (e.key === "Escape") {
        if (dismissible && !busy) {
          e.preventDefault();
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (trapFocus && e.key === "Tab") {
        const panel = containerRef.current;
        if (!panel) return;
        const focusables = getFocusableElements(panel);
        if (focusables.length === 0) {
          e.preventDefault();
          panel.focus({ preventScroll: true });
          return;
        }
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey) {
          if (document.activeElement === first || !panel.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !panel.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      if (focusTimer !== null) window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      unregister();
      releaseScrollLock();
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        window.setTimeout(() => prev.focus({ preventScroll: true }), 0);
      }
    };
  }, [open, overlayId, dismissible, busy, lockScroll, trapFocus, autoFocus, containerRef]);

  return overlayId;
}

/**
 * SSR-safe media query hook using useSyncExternalStore.
 */
export function useMediaQuery(query: string, serverDefault = false): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return () => {};
      }
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onStoreChange);
      return () => mql.removeEventListener("change", onStoreChange);
    },
    () => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return serverDefault;
      }
      return window.matchMedia(query).matches;
    },
    () => serverDefault
  );
}

/**
 * Tracks mobile viewport breakpoint (< 640px by default) safely across SSR/hydration.
 */
export function useIsMobileViewport(breakpointPx = 640): boolean {
  return useMediaQuery(`(max-width: ${breakpointPx - 1}px)`, false);
}

/**
 * Tracks visual viewport height so mobile bottom sheets resize naturally
 * when the on-screen virtual keyboard opens on iOS Safari / Android Chrome.
 */
export function useVisualViewportHeight(active: boolean): number {
  const subscribe = (onChange: () => void) => {
    if (!active || typeof window === "undefined") return () => {};
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", onChange);
      vv.addEventListener("scroll", onChange);
    }
    window.addEventListener("resize", onChange);
    return () => {
      if (vv) {
        vv.removeEventListener("resize", onChange);
        vv.removeEventListener("scroll", onChange);
      }
      window.removeEventListener("resize", onChange);
    };
  };

  const getSnapshot = () => {
    if (typeof window === "undefined") return 760;
    return Math.round(window.visualViewport?.height ?? window.innerHeight ?? 760);
  };

  return useSyncExternalStore(subscribe, getSnapshot, () => 760);
}

/**
 * SSR-safe hydration flag for client-only portals (createPortal to document.body).
 */
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}
