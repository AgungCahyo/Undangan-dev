import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PHOTOBOOTH_FILTER_PRESETS,
  buildCssFilterString,
  getFilterPreset,
} from "./presets/filter-presets";
import { PHOTOBOOTH_FRAME_PRESETS, getFramePreset } from "./presets/frame-presets";
import { PHOTOBOOTH_LAYOUT_PRESETS, getLayoutPreset } from "./presets/layout-presets";
import {
  DEFAULT_PHOTOBOOTH_TEMPLATE_VERSIONS,
  REGISTERED_PHOTOBOOTH_ARCHIVED_KEYS,
  REGISTERED_PHOTOBOOTH_TEMPLATE_IDS,
  buildPhotoboothMetadata,
  extractCoupleMonogram,
  resolveEffectiveFrameId,
  resolvePhotoboothTheme,
} from "./presets/template-presets";
import { resolvePhotoboothModalChrome } from "./presets/modal-chrome";
import {
  buildCameraConstraintsList,
  buildCameraError,
  classifyCameraError,
  shouldMirrorStream,
} from "./engine/camera";
import { computeCoverCrop } from "./engine/capture";
import { resolveActiveCompositionId, resolveFramePalette } from "./engine/frames";
import {
  buildPhotoboothFilename,
  formatFilenameTimestamp,
  sanitizeSlugForFilename,
} from "./engine/export";
import { upsertCapturedSlot } from "./hooks/usePhotoboothCapture";
import type { CapturedSlot } from "./types";

const ROOT = process.cwd();

describe("KalaNikah Photobooth Studio — Presets & Contracts", () => {
  it("provides at least 8 unique real filters with matching CSS preview strings", () => {
    expect(PHOTOBOOTH_FILTER_PRESETS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(PHOTOBOOTH_FILTER_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(PHOTOBOOTH_FILTER_PRESETS.length);

    for (const preset of PHOTOBOOTH_FILTER_PRESETS) {
      expect(preset.label.trim().length).toBeGreaterThan(0);
      expect(preset.previewFilter).toBe(buildCssFilterString(preset.parameters));
      expect(preset.parameters.brightness).toBeGreaterThan(0.5);
      expect(preset.parameters.brightness).toBeLessThan(1.6);
      expect(preset.parameters.contrast).toBeGreaterThan(0.5);
      expect(preset.parameters.contrast).toBeLessThan(1.6);
    }

    expect(getFilterPreset("original").previewFilter).toBe("none");
    expect(getFilterPreset("black-white").previewFilter).toContain("grayscale(1.000)");
    expect(getFilterPreset("non-existent-id").id).toBe("original");
  });

  it("provides at least 6 unique procedural frames with valid palettes", () => {
    expect(PHOTOBOOTH_FRAME_PRESETS.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(PHOTOBOOTH_FRAME_PRESETS.map((f) => f.id));
    expect(ids.size).toBe(PHOTOBOOTH_FRAME_PRESETS.length);

    const sampleTheme = resolvePhotoboothTheme({ templateId: "botanical-sage" });
    for (const frame of PHOTOBOOTH_FRAME_PRESETS) {
      expect(frame.label.trim().length).toBeGreaterThan(0);
      const palette = resolveFramePalette(frame, sampleTheme);
      expect(palette.background).toBeTruthy();
      expect(palette.ink).toBeTruthy();
      expect(palette.accent).toBeTruthy();
    }

    expect(getFramePreset("editorial-magazine").surfacePolarity).toBe("noir");
    expect(getFramePreset("missing").id).toBe("clean-minimal");
  });

  it("provides 4 layouts with exact slot geometry inside canvas bounds", () => {
    expect(PHOTOBOOTH_LAYOUT_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(getLayoutPreset("single").slotCount).toBe(1);
    expect(getLayoutPreset("photostrip").slotCount).toBe(4);
    expect(getLayoutPreset("duo").slotCount).toBe(2);
    expect(getLayoutPreset("collage").slotCount).toBe(4);

    for (const layout of PHOTOBOOTH_LAYOUT_PRESETS) {
      expect(layout.slots).toHaveLength(layout.slotCount);
      expect(layout.canvasWidth).toBeGreaterThanOrEqual(1000);
      expect(layout.canvasHeight).toBeGreaterThanOrEqual(1200);
      expect(layout.slotAspect).toBeGreaterThan(0.5);
      for (const slot of layout.slots) {
        expect(slot.x).toBeGreaterThanOrEqual(0);
        expect(slot.y).toBeGreaterThanOrEqual(0);
        expect(slot.x + slot.width).toBeLessThanOrEqual(layout.canvasWidth);
        expect(slot.y + slot.height).toBeLessThanOrEqual(layout.canvasHeight);
      }
    }
  });

  it("maps all 15 active and versioned templates to distinct themed presets without hardcoded names", () => {
    expect(REGISTERED_PHOTOBOOTH_TEMPLATE_IDS.length).toBe(15);
    const activeDefaultFrames = new Set<string>();

    for (const id of REGISTERED_PHOTOBOOTH_TEMPLATE_IDS) {
      const theme = resolvePhotoboothTheme({ templateId: id, templateVersion: "2.0.0" });
      expect(theme.templateId).toBe(id);
      expect(theme.accentColor).toMatch(/^#/);
      activeDefaultFrames.add(theme.defaultFrame);

      // Archived version keys like classic-burgundy@1.0.0 resolve cleanly.
      const versioned = resolvePhotoboothTheme({ templateId: `${id}@1.0.0` });
      expect(versioned.templateId).toBe(id);
    }

    expect(activeDefaultFrames.size).toBeGreaterThanOrEqual(5);

    const metadata = buildPhotoboothMetadata({});
    expect(metadata.coupleNames).toBe("KalaNikah Moments");
    expect(extractCoupleMonogram("Alya & Raka")).toBe("A&R");
    expect(extractCoupleMonogram("Nadia dan Dimas")).toBe("N&D");
    expect(extractCoupleMonogram("KalaNikah")).toBe("KA");
  });

  it("distinguishes exact-version, default-version, legacy-v1, and fallback resolution sources", () => {
    // All 4 archived v1 snapshots resolve with legacy-v1 provenance.
    expect(REGISTERED_PHOTOBOOTH_ARCHIVED_KEYS).toHaveLength(4);
    for (const archivedKey of REGISTERED_PHOTOBOOTH_ARCHIVED_KEYS) {
      const legacy = resolvePhotoboothTheme({ templateId: archivedKey });
      expect(legacy.resolutionSource).toBe("legacy-v1");
      expect(legacy.templateVersion).toBe("1.0.0");
      expect(legacy.themeName).toContain("(v1)");
    }

    // Active v2 default matches exact-version and differs from legacy v1 metadata.
    const sageV2 = resolvePhotoboothTheme({
      templateId: "botanical-sage",
      templateVersion: "2.0.0",
    });
    const sageV1 = resolvePhotoboothTheme({
      templateId: "botanical-sage",
      templateVersion: "1.0.0",
    });
    expect(sageV2.resolutionSource).toBe("exact-version");
    expect(sageV2.templateVersion).toBe("2.0.0");
    expect(sageV2.themeName).not.toBe(sageV1.themeName);

    // Unversioned lookup resolves to the registered default version.
    const unversioned = resolvePhotoboothTheme({ templateId: "classic-burgundy" });
    expect(unversioned.resolutionSource).toBe("default-version");
    expect(unversioned.templateVersion).toBe(
      DEFAULT_PHOTOBOOTH_TEMPLATE_VERSIONS["classic-burgundy"]
    );

    // Unknown template IDs safely fall back to Editorial Gold skin.
    const unknown = resolvePhotoboothTheme({ templateId: "non-existent-template" });
    expect(unknown.resolutionSource).toBe("fallback");
    expect(unknown.themeName).toBe("Editorial Gold");
  });

  it("prevents stale default frame selection when switching templates while preserving manual overrides", () => {
    const manualOnGold = {
      templateKey: "editorial-gold@1.0.0",
      frameId: "editorial-magazine" as const,
    };

    // Staying on the same template preserves the user's manual choice.
    expect(
      resolveEffectiveFrameId({
        selection: manualOnGold,
        currentTemplateKey: "editorial-gold@1.0.0",
        defaultFrame: "classic-monogram",
      })
    ).toBe("editorial-magazine");

    // Switching template or version updates cleanly to the new template's defaultFrame.
    expect(
      resolveEffectiveFrameId({
        selection: manualOnGold,
        currentTemplateKey: "botanical-sage@2.0.0",
        defaultFrame: "botanical-floral",
      })
    ).toBe("botanical-floral");

    expect(
      resolveEffectiveFrameId({
        selection: {
          templateKey: "botanical-sage@1.0.0",
          frameId: "clean-minimal",
        },
        currentTemplateKey: "botanical-sage@2.0.0",
        defaultFrame: "botanical-floral",
      })
    ).toBe("botanical-floral");
  });

  it("assigns 15 unique bespoke compositionIds and mastheads across all registered templates", () => {
    const compositionIds = new Set<string>();
    const mastheads = new Set<string>();

    for (const id of REGISTERED_PHOTOBOOTH_TEMPLATE_IDS) {
      const theme = resolvePhotoboothTheme({ templateId: id });
      expect(theme.compositionId).toBeTruthy();
      expect(theme.mastheadLabel?.trim().length).toBeGreaterThan(0);
      expect(theme.compositionSummary?.trim().length).toBeGreaterThan(0);
      compositionIds.add(theme.compositionId!);
      mastheads.add(theme.mastheadLabel!);

      const defaultPreset = getFramePreset(theme.defaultFrame);
      expect(resolveActiveCompositionId(defaultPreset, theme)).toBe(theme.compositionId);

      // Manual frame override to a different family falls back to generic frame style.
      const altId =
        theme.defaultFrame === "clean-minimal" ? "classic-monogram" : "clean-minimal";
      const altPreset = getFramePreset(altId);
      expect(resolveActiveCompositionId(altPreset, theme)).toBeNull();
    }

    expect(compositionIds.size).toBe(15);
    expect(mastheads.size).toBe(15);
  });

  it("keeps inline BuilderPhotoboothPreview free of camera, upload, and localStorage calls", () => {
    const previewSrc = readFileSync(
      path.join(ROOT, "src/components/dashboard/builder/BuilderPhotoboothPreview.tsx"),
      "utf8"
    );
    expect(previewSrc).not.toContain("getUserMedia");
    expect(previewSrc).not.toContain("localStorage");
    expect(previewSrc).not.toContain("uploadPhoto");
    expect(previewSrc).not.toContain("supabase.storage");
    expect(previewSrc).toContain("resolvePhotoboothTheme");
  });

  it("adapts modal chrome tokens and eyebrow masthead for all 15 templates", () => {
    const distinctOrnaments = new Set<string>();
    const distinctRadii = new Set<string>();

    for (const id of REGISTERED_PHOTOBOOTH_TEMPLATE_IDS) {
      const theme = resolvePhotoboothTheme({ templateId: id });
      const chrome = resolvePhotoboothModalChrome(theme);
      expect(chrome.compositionId).toBe(theme.compositionId);
      expect(chrome.eyebrowLabel).toBe(theme.mastheadLabel);
      expect(chrome.backdropColor).toContain("rgba(");
      distinctOrnaments.add(chrome.cornerOrnament);
      distinctRadii.add(chrome.dialogBorderRadius);
    }

    expect(distinctOrnaments.size).toBeGreaterThanOrEqual(6);
    expect(distinctRadii.size).toBeGreaterThanOrEqual(4);
  });

  it("matches Photobooth polarity and Celebration poster colors to the actual invitation design systems", () => {
    const celebration = resolvePhotoboothTheme({ templateId: "the-celebration" });
    expect(celebration.isDarkTheme).toBe(false);
    expect(celebration.backgroundColor.toUpperCase()).toBe("#FFF6E0");
    expect(celebration.surfaceColor.toUpperCase()).toBe("#FFFDF7");
    expect(celebration.textColor.toUpperCase()).toBe("#1C1815");
    expect(celebration.accentColor.toUpperCase()).toBe("#E03E1A");
    expect(celebration.headingFont).toContain("--font-unbounded");
    expect(celebration.bodyFont).toContain("--font-chivo");

    const darkExpected = new Set(["coastal-navy", "classic-burgundy", "the-noir"]);
    for (const id of REGISTERED_PHOTOBOOTH_TEMPLATE_IDS) {
      const theme = resolvePhotoboothTheme({ templateId: id });
      expect(theme.isDarkTheme).toBe(darkExpected.has(id));
    }
  });
});

describe("KalaNikah Photobooth Studio — Camera, Geometry & Export", () => {
  it("builds safe fallback getUserMedia constraints with audio disabled", () => {
    const high = buildCameraConstraintsList("user", "high");
    const low = buildCameraConstraintsList("environment", "low");
    expect(high.length).toBeGreaterThanOrEqual(3);
    expect(low.length).toBeGreaterThanOrEqual(3);

    for (const c of [...high, ...low]) {
      expect(c.audio).toBe(false);
      expect(c.video).toBeTruthy();
    }

    expect(shouldMirrorStream("user")).toBe(true);
    expect(shouldMirrorStream("environment")).toBe(false);
  });

  it("classifies Web Camera errors into user-friendly actionable error states", () => {
    expect(classifyCameraError({ name: "NotAllowedError" })).toBe("permission-denied");
    expect(classifyCameraError({ name: "SecurityError" })).toBe("permission-denied");
    expect(classifyCameraError({ name: "NotFoundError" })).toBe("camera-unavailable");
    expect(classifyCameraError({ name: "OverconstrainedError" })).toBe("camera-unavailable");
    expect(classifyCameraError({ name: "NotReadableError" })).toBe("camera-busy");
    expect(classifyCameraError(new Error("boom"))).toBe("unknown");

    const denied = buildCameraError("permission-denied", true);
    expect(denied.canRetry).toBe(true);
    expect(denied.canUploadFallback).toBe(true);
    expect(denied.hint).toBeTruthy();

    const insecure = buildCameraError("insecure-context", false);
    expect(insecure.canRetry).toBe(false);
    expect(insecure.canUploadFallback).toBe(true);
  });

  it("calculates exact cover-crop rectangles matching object-fit: cover", () => {
    // Wide landscape source cropped into portrait 3:4 slot
    const wide = computeCoverCrop(1920, 1080, 3 / 4);
    expect(wide.sh).toBe(1080);
    expect(wide.sw).toBe(810);
    expect(wide.sx).toBe(555);
    expect(wide.sy).toBe(0);

    // Tall portrait source cropped into square 1:1 slot
    const tall = computeCoverCrop(1080, 1920, 1);
    expect(tall.sw).toBe(1080);
    expect(tall.sh).toBe(1080);
    expect(tall.sx).toBe(0);
    expect(tall.sy).toBe(420);
  });

  it("sanitizes export filenames and prevents unsafe characters", () => {
    const fixedTs = new Date(2026, 11, 25, 14, 30, 45).getTime();
    expect(formatFilenameTimestamp(fixedTs)).toBe("20261225-143045");
    expect(sanitizeSlugForFilename("Alya & Raka / Jakarta!!")).toBe("alya-raka-jakarta");
    expect(sanitizeSlugForFilename("   ")).toBe("invitation");
    expect(buildPhotoboothFilename("Alya & Raka", fixedTs, "png")).toBe(
      "kalanikah-photobooth-alya-raka-20261225-143045.png"
    );
  });

  it("merges and replaces individual captured slots deterministically", () => {
    const makeSlot = (slotIndex: number, tag: string): CapturedSlot => ({
      slotIndex,
      previewUrl: `data:image/jpeg;base64,${tag}`,
      width: 900,
      height: 1200,
      mirrored: true,
      filterId: "original",
      source: "camera",
      capturedAt: 1,
    });

    const initial = [makeSlot(0, "a"), makeSlot(2, "c")];
    const withMiddle = upsertCapturedSlot(initial, makeSlot(1, "b"));
    expect(withMiddle.map((s) => s.slotIndex)).toEqual([0, 1, 2]);

    const retaken = upsertCapturedSlot(withMiddle, makeSlot(1, "b2"));
    expect(retaken).toHaveLength(3);
    expect(retaken[1].previewUrl).toContain("b2");
  });
});

describe("KalaNikah Photobooth Studio — Architecture & Privacy Guarantees", () => {
  it("lazy-loads PhotoboothModal with SSR disabled and never auto-uploads or stores photos in localStorage", () => {
    const lazyLoader = readFileSync(path.join(ROOT, "src/components/PhotoBooth.tsx"), "utf8");
    expect(lazyLoader).toContain("dynamic(");
    expect(lazyLoader).toContain("ssr: false");

    const modalAdapter = readFileSync(
      path.join(ROOT, "src/components/photobooth/PhotoBoothModal.tsx"),
      "utf8"
    );
    expect(modalAdapter).toContain("PhotoboothStudio");
    expect(modalAdapter).not.toContain("uploadPhoto");

    const studioSrc = readFileSync(
      path.join(ROOT, "src/features/photobooth/components/PhotoboothStudio.tsx"),
      "utf8"
    );
    expect(studioSrc).not.toContain("localStorage");
    expect(studioSrc).not.toContain("uploadPhoto");
    expect(studioSrc).not.toContain("supabase.storage");
    expect(studioSrc).toContain("submitPhotoboothToWall");
    expect(studioSrc).toContain("wallSubmitLockRef");
    expect(studioSrc).toContain("useState(false)"); // wallConsent defaults unchecked

    const cameraHookSrc = readFileSync(
      path.join(ROOT, "src/features/photobooth/hooks/usePhotoboothCamera.ts"),
      "utf8"
    );
    // Must NEVER auto-call getUserMedia inside useEffect on mount.
    expect(cameraHookSrc).not.toContain("queueMicrotask(() => void start");
    expect(cameraHookSrc).toContain("visibilitychange");
    expect(cameraHookSrc).toContain("stopMediaStream");
  });

  it("uses zero external template asset paths inside procedural frame engine", () => {
    const framesSrc = readFileSync(
      path.join(ROOT, "src/features/photobooth/engine/frames.ts"),
      "utf8"
    );
    expect(framesSrc).not.toContain("/images/templates/");
    expect(framesSrc).not.toContain("balai-keraton");
    expect(framesSrc).not.toContain("cotton-vellum");
  });
});

describe("KalaNikah Photobooth Studio — Modal Rendering Refinement", () => {
  it("supports ref-counted body scroll lock and idempotent release with scroll restoration", async () => {
    const {
      acquireBodyScrollLock,
      getActiveScrollLockCount,
      __resetScrollLockForTests,
    } = await import("./utils/scroll-lock");

    __resetScrollLockForTests();

    let scrollX = 0;
    let scrollY = 420;
    const bodyStyle = { overflow: "auto", paddingRight: "0px", overscrollBehavior: "" };

    const origWindow = globalThis.window;
    const origDocument = globalThis.document;

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        innerWidth: 1280,
        scrollX,
        scrollY,
        scrollTo: (x: number, y: number) => {
          scrollX = x;
          scrollY = y;
        },
        getComputedStyle: () => ({ paddingRight: bodyStyle.paddingRight }),
      },
    });
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        body: { style: bodyStyle },
        documentElement: { clientWidth: 1265 },
      },
    });

    try {
      const release1 = acquireBodyScrollLock();
      expect(getActiveScrollLockCount()).toBe(1);
      expect(bodyStyle.overflow).toBe("hidden");
      expect(bodyStyle.paddingRight).toBe("15px");

      const release2 = acquireBodyScrollLock();
      expect(getActiveScrollLockCount()).toBe(2);

      // Releasing once must keep body locked while second modal is open.
      release1();
      expect(getActiveScrollLockCount()).toBe(1);
      expect(bodyStyle.overflow).toBe("hidden");

      // Double-release must be idempotent.
      release1();
      expect(getActiveScrollLockCount()).toBe(1);

      // Simulate scroll shift before final release.
      (globalThis.window as { scrollY: number }).scrollY = 0;
      release2();
      expect(getActiveScrollLockCount()).toBe(0);
      expect(bodyStyle.overflow).toBe("auto");
      expect(bodyStyle.paddingRight).toBe("0px");
      expect(scrollY).toBe(420);
    } finally {
      Object.defineProperty(globalThis, "window", { configurable: true, value: origWindow });
      Object.defineProperty(globalThis, "document", { configurable: true, value: origDocument });
      __resetScrollLockForTests();
    }
  });

  it("renders modal via portal with safe-area support, AnimatePresence transitions, and stable video key", () => {
    const studioSrc = readFileSync(
      path.join(ROOT, "src/features/photobooth/components/PhotoboothStudio.tsx"),
      "utf8"
    );
    expect(studioSrc).toContain("createPortal(");
    expect(studioSrc).toContain("acquireBodyScrollLock()");
    expect(studioSrc).toContain("safe-area-inset-top");
    expect(studioSrc).toContain("AnimatePresence");
    expect(studioSrc).toContain("100dvh");
    expect(studioSrc).toContain("md:w-[min(94vw,960px)]");

    const cameraSrc = readFileSync(
      path.join(ROOT, "src/features/photobooth/components/PhotoboothCamera.tsx"),
      "utf8"
    );
    expect(cameraSrc).toContain('key="photobooth-live-video"');
    expect(cameraSrc).toContain("photobooth-camera-placeholder");
    expect(cameraSrc).toContain("photobooth-composing-overlay");
    expect(cameraSrc).toContain("object-cover");
  });

  it("adapts standalone /booth, tenant booth canvas, and remaining booth controls to template identity", () => {
    const boothPageSrc = readFileSync(path.join(ROOT, "app/booth/page.tsx"), "utf8");
    expect(boothPageSrc).toContain("resolvePhotoboothTheme");
    expect(boothPageSrc).toContain("resolvePhotoboothModalChrome");
    expect(boothPageSrc).toContain('params.get("template")');
    expect(boothPageSrc).toContain('params.get("version")');
    expect(boothPageSrc).toContain("templateId={templateId}");
    expect(boothPageSrc).toContain("templateVersion={templateVersion}");
    expect(boothPageSrc).toContain('data-testid="standalone-booth-canvas"');

    const tenantBoothSrc = readFileSync(
      path.join(ROOT, "src/components/invitation/TenantBoothClient.tsx"),
      "utf8"
    );
    expect(tenantBoothSrc).toContain("resolvePhotoboothTheme");
    expect(tenantBoothSrc).toContain("resolvePhotoboothModalChrome");
    expect(tenantBoothSrc).toContain('data-testid="tenant-booth-canvas"');

    for (const rel of [
      "src/features/photobooth/components/PhotoboothLayoutPicker.tsx",
      "src/features/photobooth/components/PhotoboothFilterPicker.tsx",
      "src/features/photobooth/components/PhotoboothSlotStrip.tsx",
    ]) {
      const src = readFileSync(path.join(ROOT, rel), "utf8");
      expect(src).toContain("resolvePhotoboothModalChrome");
      expect(src).toContain("chrome.controlBorderRadius");
    }

    const countdownSrc = readFileSync(
      path.join(ROOT, "src/features/photobooth/components/PhotoboothCountdown.tsx"),
      "utf8"
    );
    expect(countdownSrc).toContain("getSealBorderRadius");
    expect(countdownSrc).toContain("controlBorderRadius");
  });
});
