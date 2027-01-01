import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Personal editor spotlight coachmark & mobile collapsed guide", () => {
  it("folds InteractiveGuidePanel by default on mobile (<640px) while keeping user preference", () => {
    const src = readFileSync("src/components/ui/InteractiveGuidePanel.tsx", "utf8");

    expect(src).toContain('window.matchMedia("(max-width: 639px)")');
    expect(src).toContain("stored.collapsed ?? (defaultCollapsed || isMobile)");
  });

  it("keeps SpotlightCoachmark non-blocking, keyboard/header-safe, ResizeObserver clamped, and wait-safe when target is hidden", () => {
    const src = readFileSync("src/components/dashboard/builder/SpotlightCoachmark.tsx", "utf8");

    expect(src).toContain("pointer-events-none");
    expect(src).toContain('pointerEvents: "none"');
    expect(src).toContain("window.visualViewport");
    expect(src).toContain("safeTop");
    expect(src).toContain('[data-testid="builder-sticky-bar"]');
    expect(src).toContain("selectorExistsInDom");
    expect(src).toContain("ResizeObserver");
    expect(src).toContain("focusout");
    expect(src).toContain("Lewati");
    expect(src).toContain("useSyncExternalStore");
    expect(src).toContain("advance(activeStepIndex)");
  });

  it("wires the 3 exact personal coachmark steps, full couple area target, Bantuan reset to couple, and disables for reseller", () => {
    const builderSrc = readFileSync("src/components/dashboard/builder/InvitationBuilder.tsx", "utf8");
    const guidedSrc = readFileSync("src/components/dashboard/builder/GuidedWeddingStudio.tsx", "utf8");

    expect(guidedSrc).toContain('data-coachmark-target="couple-names"');
    expect(builderSrc).toContain('[data-coachmark-target="couple-names"], #g-bride-short, #g-groom-short');
    expect(builderSrc).toContain("Mulai isi di sini");
    expect(builderSrc).toContain('[data-testid="builder-next-step"]');
    expect(builderSrc).toContain("Lanjut untuk tambah foto");
    expect(builderSrc).toContain('[data-testid="builder-publish-btn"], [data-testid="builder-publish-btn-mobile"]');
    expect(builderSrc).toContain("Bayar hanya saat mau disebar");
    expect(builderSrc).toContain('data-testid="builder-coachmark-replay"');
    expect(builderSrc).toContain('setOpenSection("couple")');
    expect(builderSrc).toContain("disabled={isResellerWorkspace || !canEdit}");
  });
});
