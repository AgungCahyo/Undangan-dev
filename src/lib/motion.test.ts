import { describe, expect, it } from "vitest";
import {
  SHEET_SNAP_FRACTIONS,
  computePopoverPosition,
  getDrawerVariants,
  resolveSheetSnapTarget,
} from "./motion";

describe("SHEET_SNAP_FRACTIONS", () => {
  it("orders compact < expanded < fullscreen strictly ascending", () => {
    expect(SHEET_SNAP_FRACTIONS.compact).toBeLessThan(SHEET_SNAP_FRACTIONS.expanded);
    expect(SHEET_SNAP_FRACTIONS.expanded).toBeLessThan(SHEET_SNAP_FRACTIONS.fullscreen);
  });
});

describe("resolveSheetSnapTarget", () => {
  const snaps = ["compact", "expanded", "fullscreen"] as const;

  it("dismisses on fast downward flick when dismissible", () => {
    const decision = resolveSheetSnapTarget({
      currentSnap: "expanded",
      dragOffsetPx: 64,
      velocityPxPerSec: 820,
      viewportHeight: 800,
      snapPoints: snaps,
      dismissible: true,
    });
    expect(decision).toEqual({ action: "dismiss" });
  });

  it("never dismisses when dismissible is false even on fast downward flick", () => {
    const decision = resolveSheetSnapTarget({
      currentSnap: "compact",
      dragOffsetPx: 300,
      velocityPxPerSec: 1200,
      viewportHeight: 800,
      snapPoints: snaps,
      dismissible: false,
    });
    expect(decision.action).toBe("snap");
    if (decision.action === "snap") {
      expect(decision.snap).toBe("compact");
    }
  });

  it("dismisses on slow drag past 68% of the lowest snap point", () => {
    // viewportHeight = 800, lowest = compact (0.56 -> 448px), 68% = 304.64px
    // dragOffset = 180 -> projectedHeight = 268px (0.335 < 0.3808)
    const decision = resolveSheetSnapTarget({
      currentSnap: "compact",
      dragOffsetPx: 180,
      velocityPxPerSec: 100,
      viewportHeight: 800,
      snapPoints: snaps,
      dismissible: true,
    });
    expect(decision).toEqual({ action: "dismiss" });
  });

  it("steps down one snap point on moderate downward flick", () => {
    const decision = resolveSheetSnapTarget({
      currentSnap: "expanded",
      dragOffsetPx: 45,
      velocityPxPerSec: 420,
      viewportHeight: 800,
      snapPoints: snaps,
      dismissible: true,
    });
    expect(decision).toEqual({
      action: "snap",
      snap: "compact",
      fraction: SHEET_SNAP_FRACTIONS.compact,
    });
  });

  it("steps up one snap point on moderate upward flick", () => {
    const decision = resolveSheetSnapTarget({
      currentSnap: "compact",
      dragOffsetPx: -45,
      velocityPxPerSec: -420,
      viewportHeight: 800,
      snapPoints: snaps,
      dismissible: true,
    });
    expect(decision).toEqual({
      action: "snap",
      snap: "expanded",
      fraction: SHEET_SNAP_FRACTIONS.expanded,
    });
  });

  it("snaps to nearest fraction when released slowly without flick velocity", () => {
    // current expanded = 0.86 * 800 = 688px; drag -70px -> projected 758px (0.9475 -> fullscreen 0.96)
    const decision = resolveSheetSnapTarget({
      currentSnap: "expanded",
      dragOffsetPx: -70,
      velocityPxPerSec: -80,
      viewportHeight: 800,
      snapPoints: snaps,
      dismissible: true,
    });
    expect(decision).toEqual({
      action: "snap",
      snap: "fullscreen",
      fraction: SHEET_SNAP_FRACTIONS.fullscreen,
    });
  });

  it("handles empty snapPoints safely", () => {
    expect(
      resolveSheetSnapTarget({
        currentSnap: "expanded",
        dragOffsetPx: 200,
        velocityPxPerSec: 0,
        viewportHeight: 800,
        snapPoints: [],
        dismissible: true,
      })
    ).toEqual({ action: "dismiss" });

    expect(
      resolveSheetSnapTarget({
        currentSnap: "expanded",
        dragOffsetPx: 10,
        velocityPxPerSec: 0,
        viewportHeight: 800,
        snapPoints: [],
        dismissible: false,
      })
    ).toEqual({
      action: "snap",
      snap: "expanded",
      fraction: SHEET_SNAP_FRACTIONS.expanded,
    });
  });
});

describe("computePopoverPosition", () => {
  it("places popover below trigger when there is sufficient space", () => {
    const pos = computePopoverPosition({
      triggerRect: { top: 60, bottom: 100, left: 40, right: 160, width: 120, height: 40 },
      popoverWidth: 220,
      popoverHeight: 180,
      viewportWidth: 1024,
      viewportHeight: 768,
      preferredSide: "bottom",
      align: "start",
      offset: 8,
      padding: 12,
    });
    expect(pos.side).toBe("bottom");
    expect(pos.top).toBe(108);
    expect(pos.left).toBe(40);
    expect(pos.transformOrigin).toBe("top left");
  });

  it("flips to top when space below is insufficient and space above is larger", () => {
    const pos = computePopoverPosition({
      triggerRect: { top: 660, bottom: 700, left: 40, right: 160, width: 120, height: 40 },
      popoverWidth: 220,
      popoverHeight: 180,
      viewportWidth: 1024,
      viewportHeight: 768,
      preferredSide: "bottom",
      align: "start",
      offset: 8,
      padding: 12,
    });
    expect(pos.side).toBe("top");
    expect(pos.top).toBe(660 - 8 - 180);
    expect(pos.transformOrigin).toBe("bottom left");
  });

  it("clamps horizontal position inside viewport padding on narrow screens", () => {
    const pos = computePopoverPosition({
      triggerRect: { top: 100, bottom: 140, left: 300, right: 350, width: 50, height: 40 },
      popoverWidth: 240,
      popoverHeight: 160,
      viewportWidth: 360,
      viewportHeight: 740,
      align: "start",
      padding: 12,
    });
    // maxLeft = 360 - 240 - 12 = 108
    expect(pos.left).toBe(108);
  });

  it("supports center and end alignments with matching transformOrigin", () => {
    const endPos = computePopoverPosition({
      triggerRect: { top: 80, bottom: 120, left: 200, right: 320, width: 120, height: 40 },
      popoverWidth: 200,
      popoverHeight: 140,
      viewportWidth: 800,
      viewportHeight: 600,
      align: "end",
    });
    expect(endPos.left).toBe(120);
    expect(endPos.transformOrigin).toBe("top right");

    const centerPos = computePopoverPosition({
      triggerRect: { top: 80, bottom: 120, left: 200, right: 320, width: 120, height: 40 },
      popoverWidth: 200,
      popoverHeight: 140,
      viewportWidth: 800,
      viewportHeight: 600,
      align: "center",
    });
    expect(centerPos.left).toBe(160);
    expect(centerPos.transformOrigin).toBe("top center");
  });
});

describe("getDrawerVariants", () => {
  it("returns directional slide offsets for all four sides", () => {
    expect(getDrawerVariants("left").hidden).toEqual({ x: "-100%", y: 0 });
    expect(getDrawerVariants("right").hidden).toEqual({ x: "100%", y: 0 });
    expect(getDrawerVariants("top").hidden).toEqual({ x: 0, y: "-100%" });
    expect(getDrawerVariants("bottom").hidden).toEqual({ x: 0, y: "100%" });

    for (const side of ["left", "right", "top", "bottom"] as const) {
      const variants = getDrawerVariants(side);
      expect(variants.visible).toMatchObject({ x: 0, y: 0 });
      expect(variants.exit).toMatchObject(variants.hidden as Record<string, unknown>);
    }
  });
});
