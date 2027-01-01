import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Personal editor full spotlight coachmark & mobile collapsed guide", () => {
  it("folds InteractiveGuidePanel by default on mobile (<640px) while keeping user preference", () => {
    const src = readFileSync("src/components/ui/InteractiveGuidePanel.tsx", "utf8");

    expect(src).toContain('window.matchMedia("(max-width: 639px)")');
    expect(src).toContain("stored.collapsed ?? (defaultCollapsed || isMobile)");
  });

  it("keeps SpotlightCoachmark non-blocking, keyboard/header/modal-safe, MutationObserver + ResizeObserver powered, and supporting Prev/Next/Skip", () => {
    const src = readFileSync("src/components/dashboard/builder/SpotlightCoachmark.tsx", "utf8");

    expect(src).toContain("kalanikah:coachmark:personal-editor:v2");
    expect(src).toContain("pointer-events-none");
    expect(src).toContain('pointerEvents: "none"');
    expect(src).toContain("z-[75]");
    expect(src).toContain("window.visualViewport");
    expect(src).toContain("safeTop");
    expect(src).toContain('[data-testid="builder-sticky-bar"]');
    expect(src).toContain("personal-quick-features-modal");
    expect(src).toContain("MutationObserver");
    expect(src).toContain("ResizeObserver");
    expect(src).toContain("selectorExistsInDom");
    expect(src).toContain("onRequestStep");
    expect(src).toContain("coachmark-prev-btn");
    expect(src).toContain("coachmark-next-btn");
    expect(src).toContain("Kembali");
    expect(src).toContain("Lanjut");
    expect(src).toContain("Lewati");
    expect(src).toContain("Utama");
    expect(src).toContain("Opsional");
    expect(src).toContain("Jika tersedia");
    expect(src).toContain("useSyncExternalStore");
    expect(src).toContain('event.key === "Escape"');
  });

  it("maps every real personal editor area, distinguishes core/optional/conditional steps, and leaves reseller untouched", () => {
    const builderSrc = readFileSync("src/components/dashboard/builder/InvitationBuilder.tsx", "utf8");
    const guidedSrc = readFileSync("src/components/dashboard/builder/GuidedWeddingStudio.tsx", "utf8");
    const photosSrc = readFileSync("src/components/dashboard/builder/BuilderPhotosStep.tsx", "utf8");
    const modalSrc = readFileSync("src/components/dashboard/builder/PersonalQuickFeaturesModal.tsx", "utf8");

    // Non-visual semantic anchors exist in real DOM components.
    expect(guidedSrc).toContain('data-coachmark-target="couple-names"');
    expect(guidedSrc).toContain('data-coachmark-target="parents-intro"');
    expect(guidedSrc).toContain('data-coachmark-target="events-presets"');
    expect(guidedSrc).toContain('data-coachmark-target="words-tabs"');
    expect(guidedSrc).toContain('data-coachmark-target="story-presets"');
    expect(guidedSrc).toContain('data-coachmark-target="gift-toggles"');

    expect(photosSrc).toContain('data-coachmark-target="photos-cover-card"');
    expect(photosSrc).toContain('data-coachmark-target="photos-banner-header"');
    expect(photosSrc).toContain('data-coachmark-target="photos-gallery-activate"');

    expect(modalSrc).toContain('data-coachmark-target="quick-feature-music-header"');

    expect(builderSrc).toContain('data-testid="builder-stepper-nav"');
    expect(builderSrc).toContain('data-testid="builder-guests-btn"');
    expect(builderSrc).toContain('data-coachmark-target="preview-toolbar"');

    // Full personal step journey wired in InvitationBuilder.
    const expectedIds = [
      'id: "intro"',
      'id: "template"',
      'id: "couple"',
      'id: "parents"',
      'id: "events"',
      'id: "words"',
      'id: "story"',
      'id: "rsvp-gift"',
      'id: "photos"',
      'id: "photos-banner"',
      'id: "photos-gallery"',
      'id: "preview"',
      'id: "music-features"',
      'id: "modal-music"',
      'id: "modal-minigame"',
      'id: "modal-photobooth"',
      'id: "guests"',
      'id: "share-slug"',
      'id: "publish"',
    ];
    for (const id of expectedIds) {
      expect(builderSrc).toContain(id);
    }

    // Conditional guards and reseller isolation.
    expect(builderSrc).toContain("if (options.hasBannerSection)");
    expect(builderSrc).toContain("if (options.photoBoothEntitled)");
    expect(builderSrc).toContain("if (options.canEditSlug)");
    expect(builderSrc).toContain('activeModal={quickFeaturesOpen ? "quick-features" : null}');
    expect(builderSrc).toContain("onRequestStep={handleCoachmarkRequestStep}");
    expect(builderSrc).toContain('data-testid="builder-coachmark-replay"');
    expect(builderSrc).toContain("disabled={isResellerWorkspace || !canEdit}");
  });
});
