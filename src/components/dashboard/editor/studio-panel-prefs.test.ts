import { describe, expect, it } from "vitest";
import {
  COLLAPSED_RAIL_WIDTH,
  DEFAULT_STUDIO_PANEL_PREFS,
  LEFT_PANEL_MAX,
  LEFT_PANEL_MIN,
  MIN_CANVAS_WIDTH,
  RESIZE_HANDLE_WIDTH,
  RIGHT_PANEL_MAX,
  RIGHT_PANEL_MIN,
  STUDIO_PANEL_STORAGE_KEY,
  clampLeftWidth,
  clampRightWidth,
  computeEffectivePanelWidths,
  loadStudioPanelPrefs,
  parseStudioPanelPrefs,
  saveStudioPanelPrefs,
} from "./studio-panel-prefs";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe("studio-panel-prefs", () => {
  it("clamps left and right widths strictly within allowed min/max bounds", () => {
    expect(clampLeftWidth(50)).toBe(LEFT_PANEL_MIN);
    expect(clampLeftWidth(999)).toBe(LEFT_PANEL_MAX);
    expect(clampLeftWidth(Number.NaN)).toBe(DEFAULT_STUDIO_PANEL_PREFS.leftWidth);
    expect(clampLeftWidth(300.4)).toBe(300);

    expect(clampRightWidth(100)).toBe(RIGHT_PANEL_MIN);
    expect(clampRightWidth(999)).toBe(RIGHT_PANEL_MAX);
    expect(clampRightWidth(Number.POSITIVE_INFINITY)).toBe(
      DEFAULT_STUDIO_PANEL_PREFS.rightWidth
    );
    expect(clampRightWidth(380.6)).toBe(381);
  });

  it("falls back safely on missing, malformed, or partial JSON", () => {
    expect(parseStudioPanelPrefs(null)).toEqual(DEFAULT_STUDIO_PANEL_PREFS);
    expect(parseStudioPanelPrefs("{not-json")).toEqual(DEFAULT_STUDIO_PANEL_PREFS);
    expect(parseStudioPanelPrefs("[]")).toEqual(DEFAULT_STUDIO_PANEL_PREFS);
    expect(parseStudioPanelPrefs(JSON.stringify({ leftWidth: 100 }))).toEqual({
      leftWidth: LEFT_PANEL_MIN,
      rightWidth: DEFAULT_STUDIO_PANEL_PREFS.rightWidth,
      leftCollapsed: false,
      rightCollapsed: false,
    });
  });

  it("persists and reloads normalized panel widths and collapsed state", () => {
    const storage = createMemoryStorage();
    saveStudioPanelPrefs(
      {
        leftWidth: 340,
        rightWidth: 999,
        leftCollapsed: true,
        rightCollapsed: false,
      },
      storage
    );

    expect(storage.getItem(STUDIO_PANEL_STORAGE_KEY)).toBeTruthy();
    expect(loadStudioPanelPrefs(storage)).toEqual({
      leftWidth: 340,
      rightWidth: RIGHT_PANEL_MAX,
      leftCollapsed: true,
      rightCollapsed: false,
    });
  });

  it("preserves exact user widths on 1440px desktop when canvas has ample room", () => {
    const result = computeEffectivePanelWidths(1440, {
      leftWidth: 320,
      rightWidth: 420,
      leftCollapsed: false,
      rightCollapsed: false,
    });
    expect(result).toEqual({ left: 320, right: 420 });
    const remaining = 1440 - result.left - result.right - RESIZE_HANDLE_WIDTH * 2;
    expect(remaining).toBeGreaterThanOrEqual(MIN_CANVAS_WIDTH);
  });

  it("shrinks sidebars proportionally on 1024px desktop to preserve minimum canvas width", () => {
    const result = computeEffectivePanelWidths(1024, {
      leftWidth: LEFT_PANEL_MAX,
      rightWidth: RIGHT_PANEL_MAX,
      leftCollapsed: false,
      rightCollapsed: false,
    });
    const remaining = 1024 - result.left - result.right - RESIZE_HANDLE_WIDTH * 2;
    expect(remaining).toBeGreaterThanOrEqual(MIN_CANVAS_WIDTH);
    expect(result.left).toBeGreaterThan(0);
    expect(result.right).toBeGreaterThan(0);
  });

  it("returns zero width for collapsed panels and accounts for collapsed rail width", () => {
    const bothCollapsed = computeEffectivePanelWidths(1024, {
      leftWidth: 320,
      rightWidth: 420,
      leftCollapsed: true,
      rightCollapsed: true,
    });
    expect(bothCollapsed).toEqual({ left: 0, right: 0 });

    const leftCollapsed = computeEffectivePanelWidths(1024, {
      leftWidth: 320,
      rightWidth: 460,
      leftCollapsed: true,
      rightCollapsed: false,
    });
    expect(leftCollapsed.left).toBe(0);
    const remaining =
      1024 - COLLAPSED_RAIL_WIDTH - RESIZE_HANDLE_WIDTH - leftCollapsed.right;
    expect(remaining).toBeGreaterThanOrEqual(MIN_CANVAS_WIDTH);
  });
});
