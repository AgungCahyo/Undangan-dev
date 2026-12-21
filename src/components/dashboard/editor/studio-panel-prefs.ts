export const STUDIO_PANEL_STORAGE_KEY = "kalanikah:studio-panels:v1";

export const LEFT_PANEL_MIN = 220;
export const LEFT_PANEL_MAX = 400;
export const LEFT_PANEL_DEFAULT = 268;

export const RIGHT_PANEL_MIN = 300;
export const RIGHT_PANEL_MAX = 500;
export const RIGHT_PANEL_DEFAULT = 344;

export const MIN_CANVAS_WIDTH = 380;
export const COLLAPSED_RAIL_WIDTH = 36;
export const RESIZE_HANDLE_WIDTH = 6;

export interface StudioPanelPrefs {
  leftWidth: number;
  rightWidth: number;
  leftCollapsed: boolean;
  rightCollapsed: boolean;
}

export const DEFAULT_STUDIO_PANEL_PREFS: StudioPanelPrefs = {
  leftWidth: LEFT_PANEL_DEFAULT,
  rightWidth: RIGHT_PANEL_DEFAULT,
  leftCollapsed: false,
  rightCollapsed: false,
};

export function clampLeftWidth(width: number): number {
  if (!Number.isFinite(width)) return LEFT_PANEL_DEFAULT;
  return Math.round(Math.min(LEFT_PANEL_MAX, Math.max(LEFT_PANEL_MIN, width)));
}

export function clampRightWidth(width: number): number {
  if (!Number.isFinite(width)) return RIGHT_PANEL_DEFAULT;
  return Math.round(Math.min(RIGHT_PANEL_MAX, Math.max(RIGHT_PANEL_MIN, width)));
}

export function parseStudioPanelPrefs(raw: string | null): StudioPanelPrefs {
  if (!raw) return DEFAULT_STUDIO_PANEL_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<StudioPanelPrefs> | null;
    if (!parsed || typeof parsed !== "object") return DEFAULT_STUDIO_PANEL_PREFS;
    return {
      leftWidth:
        typeof parsed.leftWidth === "number"
          ? clampLeftWidth(parsed.leftWidth)
          : LEFT_PANEL_DEFAULT,
      rightWidth:
        typeof parsed.rightWidth === "number"
          ? clampRightWidth(parsed.rightWidth)
          : RIGHT_PANEL_DEFAULT,
      leftCollapsed: Boolean(parsed.leftCollapsed),
      rightCollapsed: Boolean(parsed.rightCollapsed),
    };
  } catch {
    return DEFAULT_STUDIO_PANEL_PREFS;
  }
}

export function loadStudioPanelPrefs(
  storage?: Pick<Storage, "getItem">
): StudioPanelPrefs {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return DEFAULT_STUDIO_PANEL_PREFS;
  try {
    return parseStudioPanelPrefs(target.getItem(STUDIO_PANEL_STORAGE_KEY));
  } catch {
    return DEFAULT_STUDIO_PANEL_PREFS;
  }
}

export function saveStudioPanelPrefs(
  prefs: StudioPanelPrefs,
  storage?: Pick<Storage, "setItem">
): void {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return;
  try {
    const normalized: StudioPanelPrefs = {
      leftWidth: clampLeftWidth(prefs.leftWidth),
      rightWidth: clampRightWidth(prefs.rightWidth),
      leftCollapsed: Boolean(prefs.leftCollapsed),
      rightCollapsed: Boolean(prefs.rightCollapsed),
    };
    target.setItem(STUDIO_PANEL_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

/**
 * Computes rendered left/right sidebar widths for a given desktop container
 * width so the center canvas always preserves at least MIN_CANVAS_WIDTH.
 */
export function computeEffectivePanelWidths(
  containerWidth: number,
  prefs: StudioPanelPrefs
): { left: number; right: number } {
  const rawLeft = prefs.leftCollapsed ? 0 : clampLeftWidth(prefs.leftWidth);
  const rawRight = prefs.rightCollapsed ? 0 : clampRightWidth(prefs.rightWidth);

  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return { left: rawLeft, right: rawRight };
  }

  const fixedChrome =
    (prefs.leftCollapsed ? COLLAPSED_RAIL_WIDTH : RESIZE_HANDLE_WIDTH) +
    (prefs.rightCollapsed ? COLLAPSED_RAIL_WIDTH : RESIZE_HANDLE_WIDTH);

  const maxSidebarsTotal = Math.max(0, containerWidth - fixedChrome - MIN_CANVAS_WIDTH);
  const desiredTotal = rawLeft + rawRight;

  if (desiredTotal <= maxSidebarsTotal) {
    return { left: rawLeft, right: rawRight };
  }

  if (rawLeft > 0 && rawRight > 0) {
    const ratio = maxSidebarsTotal / desiredTotal;
    const minL = Math.min(LEFT_PANEL_MIN, maxSidebarsTotal * 0.45);
    const minR = Math.min(RIGHT_PANEL_MIN, maxSidebarsTotal * 0.55);
    const left = Math.round(Math.max(minL, rawLeft * ratio));
    let right = Math.round(Math.max(minR, maxSidebarsTotal - left));
    if (left + right > maxSidebarsTotal) {
      right = Math.max(0, maxSidebarsTotal - left);
    }
    return { left, right };
  }

  if (rawLeft > 0) {
    return { left: Math.max(0, Math.min(rawLeft, maxSidebarsTotal)), right: 0 };
  }
  return { left: 0, right: Math.max(0, Math.min(rawRight, maxSidebarsTotal)) };
}
