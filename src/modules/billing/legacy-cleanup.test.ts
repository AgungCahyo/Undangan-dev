import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_PACKAGES } from "./packages-catalog";
import {
  checkCanAddGuests,
  checkCanCreateInvitation,
  checkCanPublish,
  checkCanUseFeature,
  mergeEntitlements,
} from "./entitlements";
import { evaluatePremiumPublishConflicts } from "./premium-features";
import { nadiaDimasDocument } from "../invitations/seeds/nadia-dimas";

import { TEMPLATE_CATALOG } from "../invitations/templates-catalog";
import { STARTER_TEMPLATE_OPTIONS } from "../invitations/template-options";
import { RESELLER_STANDARD_ENTITLEMENTS } from "../reseller/point-helpers";
import { RESELLER_POINT_POLICY } from "./packages-catalog";

describe("Personal legacy business model & Studio removal regressions", () => {
  it("removes the legacy Studio Editor files and keeps /e2e/studio redirecting cleanly", () => {
    const removedFiles = [
      "src/components/dashboard/editor/VisualEditorStudio.tsx",
      "src/components/dashboard/editor/LayersPanel.tsx",
      "src/components/dashboard/editor/PropertiesInspector.tsx",
      "src/components/dashboard/editor/GlobalInspectorPanel.tsx",
      "src/components/dashboard/editor/CustomSectionInspector.tsx",
      "src/components/dashboard/editor/studio-panel-prefs.ts",
      "src/components/dashboard/editor/studio-panel-prefs.test.ts",
      "src/components/dashboard/editor/useStudioPanelPrefs.ts",
      "src/components/e2e/StudioE2EHarness.tsx",
      "tests/e2e/studio-modes.spec.ts",
    ];
    for (const file of removedFiles) {
      expect(existsSync(file), `${file} should be deleted`).toBe(false);
    }

    const redirectRoute = readFileSync("app/e2e/studio/page.tsx", "utf8");
    expect(redirectRoute).toContain('redirect("/e2e/builder")');

    const pkg = readFileSync("package.json", "utf8");
    expect(pkg).not.toContain("@dnd-kit/");
  });

  it("keeps Personal editor, publish page, and API routes free of legacy Premium gating and Studio links", () => {
    const personalization = readFileSync(
      "src/components/dashboard/builder/BuilderPersonalizationStep.tsx",
      "utf8"
    );
    expect(personalization).not.toContain("Gratis untuk semua paket");
    expect(personalization).not.toContain("Premium · Aktif di Paket Anda");
    expect(personalization).not.toContain("memerlukan paket Premium");
    expect(personalization).not.toContain('tierLabel="Gratis"');
    expect(personalization).not.toContain("onOpenVisualStudio");
    expect(personalization).not.toContain("open-advanced-editor");
    expect(personalization).toContain("Tambahan Opsional");

    const musicStudio = readFileSync(
      "src/components/dashboard/editor/MusicStudioPanel.tsx",
      "utf8"
    );
    expect(musicStudio).not.toContain("Musik Gratis · Lirik Premium");
    expect(musicStudio).not.toContain("Lirik Premium");
    expect(musicStudio).not.toContain("Publikasi dengan lirik memerlukan paket Premium");
    expect(musicStudio).toContain("lyricsRail: Boolean(track.defaultLyricsSrc)");

    const musicLib = readFileSync("src/modules/invitations/music-library.ts", "utf8");
    expect(musicLib).not.toContain("Lirik Premium");
    expect(musicLib).toContain("Dengan Lirik");

    const builder = readFileSync(
      "src/components/dashboard/builder/InvitationBuilder.tsx",
      "utf8"
    );
    expect(builder).not.toContain("VisualEditorStudio");
    expect(builder).not.toContain("onOpenVisualStudio");
    expect(builder).not.toContain('? "Termasuk Reseller"');
    expect(builder).not.toContain("Tayangkan Tanpa Fitur Premium");
    expect(builder).not.toContain("Menggunakan item paket Premium");
    expect(builder).not.toContain("!premiumAllowed");
    expect(builder).not.toContain("Paket ${packageTierLabel}");

    const workspace = readFileSync(
      "src/components/dashboard/InvitationWorkspaceClient.tsx",
      "utf8"
    );
    expect(workspace).not.toContain("VisualEditorStudio");
    expect(workspace).not.toContain("onOpenVisualStudio");
    expect(workspace).not.toContain('viewMode === "visual"');
    expect(workspace).not.toContain("showReadiness && !premiumEval.allowed");
    expect(workspace).not.toContain("Draft menggunakan fitur Premium:");
    expect(workspace).not.toContain('"Draft Gratis"');
    expect(workspace).not.toContain("Pratinjau gratis; publikasi memerlukan paket Premium");
    expect(workspace).not.toContain("evaluatePremiumPublishConflicts");
    expect(workspace).not.toContain("PREMIUM_ENTITLEMENT_REQUIRED");
    expect(workspace).toContain("const needsPublishCheckout =");
    expect(workspace).toContain(
      "const effectivePhotoBoothEntitled = detail.entitlements.photoBooth;"
    );

    const publishApi = readFileSync(
      "app/api/dashboard/invitations/[id]/route.ts",
      "utf8"
    );
    expect(publishApi).not.toContain("evaluatePremiumPublishConflicts");
    expect(publishApi).not.toContain("PREMIUM_ENTITLEMENT_REQUIRED");
    expect(publishApi).toContain("checkCanPublish");

    const gameScoresApi = readFileSync("app/api/game-scores/route.ts", "utf8");
    expect(gameScoresApi).not.toContain("ensureMiniGameEntitled");
    expect(gameScoresApi).not.toContain("memerlukan paket Premium");

    const publishClient = readFileSync(
      "src/components/dashboard/billing/PublishConfirmationClient.tsx",
      "utf8"
    );
    expect(publishClient).not.toContain("Draft undangan memakai fitur Premium");
    expect(publishClient).not.toContain("effectivePremiumConflicts");
    expect(publishClient).not.toContain("Semua template desain Premium");

    const publishPage = readFileSync(
      "app/dashboard/[invitationId]/publish/page.tsx",
      "utf8"
    );
    expect(publishPage).not.toContain("evaluatePremiumPublishConflicts");
    expect(publishPage).not.toContain("premiumConflicts=");

    const resellerCredits = readFileSync("src/modules/reseller/credits.ts", "utf8");
    expect(resellerCredits).not.toContain("evaluatePremiumPublishConflicts");
    expect(resellerCredits).not.toContain("Draft memakai fitur Premium");
  });

  it("keeps Personal dashboard, onboarding, and public template browser free of Premium/Gratis pressure", () => {
    const dashboard = readFileSync(
      "src/components/dashboard/DashboardClient.tsx",
      "utf8"
    );
    expect(dashboard).not.toContain("getDashboardTierHint");
    expect(dashboard).toContain("showTierControls={false}");

    const onboarding = readFileSync(
      "src/components/onboarding/OnboardingClient.tsx",
      "utf8"
    );
    expect(onboarding).not.toContain('? "Premium" : "Gratis"');

    const browser = readFileSync(
      "src/components/templates/TemplateCatalogBrowser.tsx",
      "utf8"
    );
    expect(browser).toContain("showTierControls = false");
  });

  it("scopes media storage checks strictly per invitation rather than workspace-wide", () => {
    const mediaRoute = readFileSync(
      "app/api/dashboard/invitations/[id]/media/route.ts",
      "utf8"
    );
    expect(mediaRoute).toContain('.eq("invitation_id", id)');
    expect(mediaRoute).not.toContain('.eq("workspace_id", invRow.workspace_id)');
  });

  it("classifies all 7 standard templates including Editorial Gold as non-Premium and preserves prices, add-ons, and Reseller/Personal models", () => {
    expect(TEMPLATE_CATALOG.every((t) => t.tier === "free")).toBe(true);
    expect(STARTER_TEMPLATE_OPTIONS.every((t) => t.tier === "free")).toBe(true);
    expect(TEMPLATE_CATALOG.find((t) => t.key === "editorial-gold")?.tier).toBe("free");

    // Updated Personal retail pricing (migration 053) & historical standard archive untouched
    expect(DEFAULT_PACKAGES.find((p) => p.code === "basic")?.priceIdr).toBe(79000);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "basic")?.compareAtPriceIdr).toBe(129000);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "premium")?.priceIdr).toBe(89000);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "renewal-12m")?.priceIdr).toBe(39000);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "renewal-12m")?.compareAtPriceIdr).toBe(59000);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "standard")?.isActive).toBe(false);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "standard")?.priceIdr).toBe(149000);

    // Reseller uses Unified Prepaid KalaPoin Wallet (25 KalaPoin publish / 19 KalaPoin renewal / 6 months)
    expect(RESELLER_POINT_POLICY.pointsPerPublish).toBe(25);
    expect(RESELLER_POINT_POLICY.pointsPerReactivation).toBe(19);
    expect(RESELLER_POINT_POLICY.publicationMonths).toBe(6);
    expect(RESELLER_STANDARD_ENTITLEMENTS.premiumTemplates).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.syncedLyrics).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.miniGame).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.backgroundMusic).toBe(true);
    expect(RESELLER_STANDARD_ENTITLEMENTS.photoBooth).toBe(false);
    expect(RESELLER_STANDARD_ENTITLEMENTS.photoWall).toBe(false);

    // Personal Draft / Basic / Reseller allow Editorial Gold + synced lyrics + Catch the Love + background music
    const free = mergeEntitlements([]);
    expect(checkCanPublish(free, false).allowed).toBe(true);
    expect(checkCanPublish(free, true).allowed).toBe(false);
    expect(checkCanCreateInvitation(free, 5, false).allowed).toBe(true);
    expect(checkCanAddGuests(free, 5000, 10, true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "backgroundMusic", "Musik", true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "syncedLyrics", "Lirik", true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "miniGame", "Mini Game", true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "photoBooth", "PhotoBooth", true).allowed).toBe(false);
    expect(checkCanUseFeature(free, "photoWall", "PhotoWall", true).allowed).toBe(false);

    const doc = structuredClone(nadiaDimasDocument);
    doc.template = { id: "editorial-gold", version: doc.template?.version ?? "1.0.0" };
    doc.features.backgroundMusic = true;
    doc.features.lyricsRail = true;
    doc.audio = {
      src: "/audio/wedding3.mp3",
      sourceType: "library",
      libraryTrackId: "kalanikah-you-and-me",
      title: "You and Me",
      volume: 0.8,
      startAtSec: 0,
      loop: true,
      autoplayOnOpen: true,
      playerPosition: "bottom-right",
      playerStyle: "vinyl",
      lyricsSrc: "/lyrics/wedding3.lrc",
    };
    if (doc.sections.some((s) => s.type === "catch_the_love")) {
      doc.sections = doc.sections.map((s) =>
        s.type === "catch_the_love" ? { ...s, visible: true } : s
      );
    } else {
      doc.sections.push({
        id: "catch-the-love-1",
        type: "catch_the_love",
        visible: true,
        props: {},
      });
    }

    const res = evaluatePremiumPublishConflicts(doc, free);
    expect(res.allowed).toBe(true);
    expect(res.conflicts).toEqual([]);
    expect(res.message).toBe("");
  });
});
