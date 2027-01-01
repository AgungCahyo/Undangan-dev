import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Personal editor spotlight coachmark & mobile collapsed guide", () => {
  it("folds InteractiveGuidePanel by default on mobile (<640px) while keeping user preference", () => {
    const src = readFileSync("src/components/ui/InteractiveGuidePanel.tsx", "utf8");

    expect(src).toContain('window.matchMedia("(max-width: 639px)")');
    expect(src).toContain("stored.collapsed ?? (defaultCollapsed || isMobile)");
  });

  it("keeps SpotlightCoachmark non-blocking, keyboard-aware, skip-safe, and localStorage persisted", () => {
    const src = readFileSync("src/components/dashboard/builder/SpotlightCoachmark.tsx", "utf8");

    expect(src).toContain("pointer-events-none");
    expect(src).toContain("pointerEvents: \"none\"");
    expect(src).toContain("window.visualViewport");
    expect(src).toContain('[data-testid="builder-sticky-bar"]');
    expect(src).toContain("Lewati");
    expect(src).toContain("useSyncExternalStore");
    expect(src).toContain("advance(activeStepIndex)");
  });

  it("wires the 3 exact personal coachmark steps, Bantuan replay, and disables for reseller", () => {
    const src = readFileSync("src/components/dashboard/builder/InvitationBuilder.tsx", "utf8");

    expect(src).toContain("#g-bride-short, #g-groom-short");
    expect(src).toContain("Mulai isi di sini");
    expect(src).toContain('[data-testid="builder-next-step"]');
    expect(src).toContain("Lanjut untuk tambah foto");
    expect(src).toContain('[data-testid="builder-publish-btn"], [data-testid="builder-publish-btn-mobile"]');
    expect(src).toContain("Bayar hanya saat mau disebar");
    expect(src).toContain('data-testid="builder-coachmark-replay"');
    expect(src).toContain('aria-label="Bantuan"');
    expect(src).toContain("disabled={isResellerWorkspace || !canEdit}");
  });
});
