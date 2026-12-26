import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  DEFAULT_TEMPLATE_VERSIONS,
  makeTemplateVersionKey,
  resolveTemplateVersion,
  TEMPLATE_DESIGN_SYSTEM_LIST,
  TEMPLATE_VERSION_ENTRIES,
} from "./registry";
import {
  buildAllTemplateManifests,
  findUnsupportedFeatures,
  resolveTemplateCapabilities,
  TEMPLATE_FEATURE_CAPABILITIES,
} from "./shared/capabilities";
import {
  buildInvitationNavigationRegistry,
  normalizeNavigationSections,
} from "./shared/navigation";
import {
  normalizeEventsList,
  normalizeInvitationRuntimeData,
} from "./shared/normalization";
import {
  createEditorReadOnlyAdapter,
  createPreviewSimulationAdapter,
  createPublishedFeatureAdapter,
  resolveFeatureAdapter,
} from "./shared/feature-adapters";
import { getTemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { ThemeProvider } from "@/src/hooks/useTheme";
import { assertCssIsStrictlyScoped } from "./types";
import type { EventItemData, InvitationDocumentV1 } from "@/src/modules/invitations/schema";

function makeEvent(
  id: string,
  overrides: Partial<EventItemData> = {}
): EventItemData {
  return {
    id,
    title: "Akad Nikah",
    dateISO: "2027-06-12",
    dayName: "Sabtu",
    times: [{ label: "Sesi", value: "09:00 WIB" }],
    venue: "Pendopo Agung",
    address: "Jl. Merdeka No. 1, Jakarta",
    mapsUrl: "https://maps.google.com/?q=-6.2,106.8",
    rsvpEnabled: true,
    ...overrides,
  };
}

function makeDoc(slug: string, overrides?: Partial<InvitationDocumentV1>): InvitationDocumentV1 {
  const base = getTemplateCatalogItem(slug)?.document;
  if (!base) throw new Error(`Missing catalog document for ${slug}`);
  return { ...base, ...overrides };
}

describe("Phase 2H — Universal Feature Rollout & Preview Parity", () => {
  it("preserves unique CSS namespaces and strict scoping across all 15 active templates", () => {
    const namespaces = new Set<string>();
    for (const ds of TEMPLATE_DESIGN_SYSTEM_LIST) {
      expect(namespaces.has(ds.namespace)).toBe(false);
      namespaces.add(ds.namespace);
      const baseAudit = assertCssIsStrictlyScoped(ds.baseCss, ds.namespace);
      expect(baseAudit.ok, `${ds.id} baseCss violations: ${baseAudit.violations.join(", ")}`).toBe(
        true
      );
      expect(findUnsupportedFeatures(ds.id, ds.version)).toEqual([]);
    }
    expect(namespaces.size).toBe(15);
  });

  it("keeps manifest parity across all 19 versions and pins archived v1 templates safely", () => {
    const manifests = buildAllTemplateManifests();
    expect(manifests.length).toBe(Object.keys(TEMPLATE_VERSION_ENTRIES).length);
    expect(manifests.filter((m) => m.status === "active")).toHaveLength(15);
    expect(manifests.filter((m) => m.status === "archived")).toHaveLength(4);

    for (const slug of [
      "botanical-sage",
      "rose-terracotta",
      "classic-burgundy",
      "classic-signature",
    ] as const) {
      const resolved = resolveTemplateVersion({
        template: { id: slug, version: "1.0.0" },
        theme: { name: "gold", allowGuestThemeSwitch: false },
      });
      expect(resolved.ok).toBe(true);
      if (!resolved.ok) continue;
      expect(resolved.isArchivedVersion).toBe(true);
      expect(resolved.resolutionSource).toBe("pinned-version");
      expect(TEMPLATE_FEATURE_CAPABILITIES[makeTemplateVersionKey(slug, "1.0.0")].floatingBar).toBe(
        false
      );
      expect(
        TEMPLATE_FEATURE_CAPABILITIES[makeTemplateVersionKey(slug, DEFAULT_TEMPLATE_VERSIONS[slug])]
          .floatingBar
      ).toBe(true);
    }
  });

  it("handles capability-to-navigation resolution for full, partial, and disabled capabilities", () => {
    const fullDoc = makeDoc("classic-signature");
    const fullNav = buildInvitationNavigationRegistry(fullDoc)!;
    expect(fullNav[0]?.targetId).toBe("top");
    expect(fullNav.length).toBeGreaterThanOrEqual(11);
    expect(new Set(fullNav.map((n) => n.targetId)).size).toBe(fullNav.length);
    expect(fullNav.some((n) => n.type === "image_break")).toBe(false);
    expect(fullNav.some((n) => n.type === "custom")).toBe(false);

    // Partial: hide game + wishes + gallery
    const partialDoc = makeDoc("classic-signature", {
      sections: fullDoc.sections.map((s) =>
        s.type === "catch_the_love" || s.type === "wishes" || s.type === "gallery"
          ? { ...s, visible: false }
          : s
      ),
    });
    const partialNav = buildInvitationNavigationRegistry(partialDoc)!;
    expect(partialNav.some((n) => n.type === "catch_the_love")).toBe(false);
    expect(partialNav.some((n) => n.type === "wishes")).toBe(false);
    expect(partialNav.some((n) => n.type === "gallery")).toBe(false);

    // All optional sections hidden
    const minimalDoc = makeDoc("classic-signature", {
      sections: fullDoc.sections.map((s) =>
        s.type === "closing" ? s : { ...s, visible: false }
      ),
    });
    const minimalNav = buildInvitationNavigationRegistry(minimalDoc)!;
    expect(minimalNav.map((n) => n.targetId)).toEqual(["top", "closing"]);

    // Explicitly gated game button overrides raw input
    const gated = normalizeNavigationSections(
      [
        { id: "events", type: "events", label: "Acara", targetId: "events" },
        { id: "game", type: "catch_the_love", label: "Game", targetId: "game" },
      ],
      { showGameButton: false }
    );
    expect(gated.some((n) => n.type === "catch_the_love")).toBe(false);
  });

  it("normalizes 0, 1, 2, 3, 5, and 10 events cleanly without fabricating published data", () => {
    expect(normalizeEventsList([])).toEqual([]);
    expect(normalizeEventsList([makeEvent("e1")])).toHaveLength(1);
    expect(normalizeEventsList([makeEvent("e1"), makeEvent("e2")])).toHaveLength(2);
    expect(
      normalizeEventsList([makeEvent("e1"), makeEvent("e2"), makeEvent("e3")])
    ).toHaveLength(3);
    expect(
      normalizeEventsList(Array.from({ length: 5 }, (_, i) => makeEvent(`e-${i}`)))
    ).toHaveLength(5);

    const tenEvents = normalizeEventsList(
      Array.from({ length: 10 }, (_, i) =>
        makeEvent(i % 2 === 0 ? "dup" : `ev-${i}`, {
          title:
            i === 0
              ? ""
              : i === 1
                ? "Resepsi Grand Ballroom Dengan Judul Sangat Panjang Untuk Pengujian Mobile 320px"
                : "Resepsi",
          dateISO: i === 2 ? "" : `2027-06-${String(10 + (i % 4)).padStart(2, "0")}`,
          times: i === 3 ? [] : [{ label: "Waktu", value: "10:00 WIB" }],
          venue: i === 4 ? "" : "Hotel Heritage",
          address: i === 4 ? "" : "Jl. Asia Afrika No. 8",
          mapsUrl: i === 5 ? "" : "https://maps.google.com/?q=1,1",
        })
      )
    );
    expect(tenEvents).toHaveLength(10);
    expect(new Set(tenEvents.map((e) => e.id)).size).toBe(10);
    expect(tenEvents.some((e) => !e.hasDate)).toBe(true);
    expect(tenEvents.some((e) => !e.hasTime)).toBe(true);
    expect(tenEvents.some((e) => !e.hasLocation)).toBe(true);
    expect(tenEvents.some((e) => e.displayTitle === "Acara 1")).toBe(true);

    const doc = makeDoc("editorial-gold");
    const norm = normalizeInvitationRuntimeData(doc, "published");
    expect(norm.containsSyntheticData).toBe(false);
  });

  it("enforces editor read-only, preview simulation, and published persistence policies across RSVP, Wishes, and CatchTheLove", async () => {
    const saveRSVPResponse = vi.fn(async () => ({ success: true as const, data: null }));
    const fetchWishes = vi.fn(async () => ({ success: true as const, data: [] }));
    const saveWish = vi.fn(async () => ({
      success: true as const,
      data: {
        id: 1,
        name: "Tamu",
        message: "Selamat!",
        created_at: "2026-12-25T00:00:00.000Z",
        status: "approved" as const,
        is_pinned: false,
      },
    }));
    const fetchLeaderboard = vi.fn(async () => [{ name: "Tamu", score: 120 }]);
    const submitScore = vi.fn(async () => ({
      isNewBest: true,
      scores: [{ name: "Tamu", score: 150 }],
    }));

    const formData = {
      name: "Budi",
      attendance: "attending" as const,
      guestCount: "2",
      message: "Semoga bahagia",
      eventResponses: {},
    };

    const editor = createEditorReadOnlyAdapter();
    expect((await editor.submitRsvp({ formData, invitationSlug: "demo" })).ok).toBe(false);
    expect((await editor.loadWishes("demo")).status).toBe("skipped");
    expect((await editor.submitWish({ name: "A", message: "B", invitationSlug: "demo" })).ok).toBe(
      false
    );
    expect((await editor.loadLeaderboard("demo")).status).toBe("skipped");
    expect(
      (await editor.submitGameScore({ playerName: "A", score: 50, invitationSlug: "demo" })).ok
    ).toBe(false);

    const preview = createPreviewSimulationAdapter();
    const pRsvp = await preview.submitRsvp({ formData, invitationSlug: "demo" });
    expect(pRsvp.ok).toBe(false);
    expect(pRsvp.simulated).toBe(true);
    expect((await preview.loadWishes("demo")).status).toBe("skipped");
    const pWish = await preview.submitWish({ name: "A", message: "B", invitationSlug: "demo" });
    expect(pWish.simulated).toBe(true);
    expect((await preview.loadLeaderboard("demo")).status).toBe("skipped");
    const pScore = await preview.submitGameScore({
      playerName: "A",
      score: 99,
      invitationSlug: "demo",
    });
    expect(pScore.ok).toBe(false);
    expect(pScore.simulated).toBe(true);

    // Zero published backend invocations across editor & preview
    const previewResolved = resolveFeatureAdapter({
      renderMode: "published",
      isPreview: true,
      publishedHandlers: { saveRSVPResponse, fetchWishes, saveWish, fetchLeaderboard, submitScore },
    });
    await previewResolved.submitGameScore({ playerName: "A", score: 10 });
    expect(saveRSVPResponse).not.toHaveBeenCalled();
    expect(fetchWishes).not.toHaveBeenCalled();
    expect(saveWish).not.toHaveBeenCalled();
    expect(fetchLeaderboard).not.toHaveBeenCalled();
    expect(submitScore).not.toHaveBeenCalled();

    // Published mode delegates properly
    const published = createPublishedFeatureAdapter({
      saveRSVPResponse,
      fetchWishes,
      saveWish,
      fetchLeaderboard,
      submitScore,
    });
    expect((await published.submitRsvp({ formData, invitationSlug: "demo" })).ok).toBe(true);
    expect((await published.loadWishes("demo")).status).toBe("ok");
    expect((await published.submitWish({ name: "Tamu", message: "Selamat!" })).ok).toBe(true);
    expect((await published.loadLeaderboard("demo")).status).toBe("ok");
    const scoreRes = await published.submitGameScore({ playerName: "Tamu", score: 150 });
    expect(scoreRes.ok).toBe(true);
    expect(saveRSVPResponse).toHaveBeenCalledTimes(1);
    expect(fetchWishes).toHaveBeenCalledTimes(1);
    expect(saveWish).toHaveBeenCalledTimes(1);
    expect(fetchLeaderboard).toHaveBeenCalledTimes(1);
    expect(submitScore).toHaveBeenCalledTimes(1);
  });

  it("separates entitlement, runtime, and mode availability cleanly", () => {
    const doc = makeDoc("the-noir");
    const denied = resolveTemplateCapabilities({
      templateId: "the-noir",
      document: doc,
      renderMode: "published",
      entitlements: { photoBooth: false, photoWall: false },
      environment: { backendConfigured: false, hasCameraSupport: false },
    });
    expect(denied.photobooth.reason).toBe("entitlement_required");
    expect(denied.photoWall.reason).toBe("entitlement_required");
    expect(denied.rsvp.reason).toBe("environment_unavailable");
    expect(denied.wishes.reason).toBe("environment_unavailable");
  });

  it("maintains preview and published section content parity across representative templates", () => {
    const requiredIds = [
      'id="quote"',
      'id="couple"',
      'id="countdown"',
      'id="events"',
      'id="image-break"',
      'id="story"',
      'id="gallery"',
      'id="rsvp"',
      'id="wishes"',
      'id="gift"',
      'id="closing"',
    ];
    for (const slug of [
      "classic-signature",
      "classic-burgundy",
      "botanical-sage",
      "rose-terracotta",
      "the-noir",
      "editorial-gold",
    ]) {
      const doc = makeDoc(slug);
      const previewHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: doc,
            renderMode: "preview",
            skipOpening: true,
          })
        )
      );
      const publishedHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: doc,
            renderMode: "published",
            skipOpening: true,
          })
        )
      );
      for (const marker of requiredIds) {
        expect(previewHtml, `${slug} preview missing ${marker}`).toContain(marker);
        expect(publishedHtml, `${slug} published missing ${marker}`).toContain(marker);
      }
      expect(previewHtml).toContain("data-kn-floating-nav-trigger");
      expect(publishedHtml).toContain("data-kn-floating-nav-trigger");
    }
  });
});
