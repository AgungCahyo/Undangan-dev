"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_STUDIO_PANEL_PREFS,
  clampLeftWidth,
  clampRightWidth,
  loadStudioPanelPrefs,
  saveStudioPanelPrefs,
  type StudioPanelPrefs,
} from "./studio-panel-prefs";

type Listener = () => void;

const listeners = new Set<Listener>();
let memorySnapshot: StudioPanelPrefs | null = null;

function ensureSnapshot(): StudioPanelPrefs {
  if (memorySnapshot === null) {
    memorySnapshot = loadStudioPanelPrefs();
  }
  return memorySnapshot;
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === "kalanikah:studio-panels:v1") {
      memorySnapshot = loadStudioPanelPrefs();
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getClientSnapshot(): StudioPanelPrefs {
  return ensureSnapshot();
}

function getServerSnapshot(): StudioPanelPrefs {
  return DEFAULT_STUDIO_PANEL_PREFS;
}

function commitPrefs(next: StudioPanelPrefs) {
  const normalized: StudioPanelPrefs = {
    leftWidth: clampLeftWidth(next.leftWidth),
    rightWidth: clampRightWidth(next.rightWidth),
    leftCollapsed: Boolean(next.leftCollapsed),
    rightCollapsed: Boolean(next.rightCollapsed),
  };
  memorySnapshot = normalized;
  saveStudioPanelPrefs(normalized);
  for (const listener of listeners) {
    listener();
  }
}

export function useStudioPanelPrefs() {
  const prefs = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const setLeftWidth = useCallback((width: number) => {
    const current = ensureSnapshot();
    commitPrefs({ ...current, leftWidth: width });
  }, []);

  const setRightWidth = useCallback((width: number) => {
    const current = ensureSnapshot();
    commitPrefs({ ...current, rightWidth: width });
  }, []);

  const setLeftCollapsed = useCallback((collapsed: boolean) => {
    const current = ensureSnapshot();
    commitPrefs({ ...current, leftCollapsed: collapsed });
  }, []);

  const setRightCollapsed = useCallback((collapsed: boolean) => {
    const current = ensureSnapshot();
    commitPrefs({ ...current, rightCollapsed: collapsed });
  }, []);

  const toggleLeftCollapsed = useCallback(() => {
    const current = ensureSnapshot();
    commitPrefs({ ...current, leftCollapsed: !current.leftCollapsed });
  }, []);

  const toggleRightCollapsed = useCallback(() => {
    const current = ensureSnapshot();
    commitPrefs({ ...current, rightCollapsed: !current.rightCollapsed });
  }, []);

  const resetPanelWidths = useCallback(() => {
    const current = ensureSnapshot();
    commitPrefs({
      ...current,
      leftWidth: DEFAULT_STUDIO_PANEL_PREFS.leftWidth,
      rightWidth: DEFAULT_STUDIO_PANEL_PREFS.rightWidth,
    });
  }, []);

  return {
    prefs,
    setLeftWidth,
    setRightWidth,
    setLeftCollapsed,
    setRightCollapsed,
    toggleLeftCollapsed,
    toggleRightCollapsed,
    resetPanelWidths,
  };
}

export type StudioBreakpoint = "mobile" | "tablet" | "desktop";

function subscribeBreakpoint(listener: Listener): () => void {
  if (typeof window === "undefined") return () => {};
  const mqLg = window.matchMedia("(min-width: 1024px)");
  const mqMd = window.matchMedia("(min-width: 768px)");
  mqLg.addEventListener("change", listener);
  mqMd.addEventListener("change", listener);
  return () => {
    mqLg.removeEventListener("change", listener);
    mqMd.removeEventListener("change", listener);
  };
}

function getBreakpointSnapshot(): StudioBreakpoint {
  if (typeof window === "undefined") return "desktop";
  if (window.innerWidth >= 1024) return "desktop";
  if (window.innerWidth >= 768) return "tablet";
  return "mobile";
}

function getBreakpointServerSnapshot(): StudioBreakpoint {
  return "desktop";
}

export function useStudioBreakpoint(): StudioBreakpoint {
  return useSyncExternalStore(
    subscribeBreakpoint,
    getBreakpointSnapshot,
    getBreakpointServerSnapshot
  );
}
