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

  it("keeps Personal editor components free of legacy tier badges, editing-time paywall copy, and Studio links", () => {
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
    expect(personalization).toContain("Add-on Opsional");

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
    expect(workspace).toContain("const needsPublishCheckout =");
    expect(workspace).toContain(
      "const effectivePhotoBoothEntitled = detail.entitlements.photoBooth;"
    );
  });

  it("keeps Personal dashboard and onboarding free of Premium/Gratis discovery pressure", () => {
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
  });

  it("scopes media storage checks strictly per invitation rather than workspace-wide", () => {
    const mediaRoute = readFileSync(
      "app/api/dashboard/invitations/[id]/media/route.ts",
      "utf8"
    );
    expect(mediaRoute).toContain('.eq("invitation_id", id)');
    expect(mediaRoute).not.toContain('.eq("workspace_id", invRow.workspace_id)');
  });

  it("preserves package prices, legacy compatibility helpers, and per-invitation publish copy", () => {
    expect(DEFAULT_PACKAGES.find((p) => p.code === "basic")?.priceIdr).toBe(49000);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "premium")?.priceIdr).toBe(89000);
    expect(DEFAULT_PACKAGES.find((p) => p.code === "renewal-12m")?.priceIdr).toBe(29000);

    const free = mergeEntitlements([]);
    expect(checkCanPublish(free, false).allowed).toBe(true);
    expect(checkCanCreateInvitation(free, 5, false).allowed).toBe(true);
    expect(checkCanAddGuests(free, 5000, 10, true).allowed).toBe(true);
    expect(checkCanUseFeature(free, "backgroundMusic", "Musik", true).allowed).toBe(true);

    const doc = structuredClone(nadiaDimasDocument);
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
    const conflict = evaluatePremiumPublishConflicts(doc, free);
    expect(conflict.allowed).toBe(false);
    expect(conflict.message).not.toContain("Tingkatkan");
    expect(conflict.message).toContain("paket Premium");
  });
});
