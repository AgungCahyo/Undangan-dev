import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import type { EventItemData, InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import {
  getFeatureStateForSectionType,
  PLATFORM_FEATURE_KEYS,
  resolveTemplateCapabilities,
} from "./shared/capabilities";
import {
  buildInvitationNavigationRegistry,
  normalizeNavigationSections,
} from "./shared/navigation";
import {
  normalizeEventsList,
  normalizeInvitationRuntimeData,
} from "./shared/normalization";
import { resolveFeatureAdapter } from "./shared/feature-adapters";

const ROOT = process.cwd();

function getSampleDoc(): InvitationDocumentV1 {
  const sample = TEMPLATE_CATALOG.find((item) => item.slug === "editorial-gold") ?? TEMPLATE_CATALOG[0];
  return JSON.parse(JSON.stringify(sample.document)) as InvitationDocumentV1;
}

describe("Phase 2J — Universal Runtime Integration & Experience Parity", () => {
  it("never escalates an explicit unknown templateVersion to the default version", () => {
    const resolved = resolveTemplateCapabilities({
      templateId: "botanical-sage",
      templateVersion: "9.9.9",
      renderMode: "published",
    });

    for (const key of PLATFORM_FEATURE_KEYS) {
      expect(resolved[key].supported, `feature ${key} must not escalate`).toBe(false);
      expect(resolved[key].visible, `feature ${key} must remain hidden`).toBe(false);
      expect(resolved[key].interactive, `feature ${key} must remain non-interactive`).toBe(false);
      expect(resolved[key].reason).toBe("template_unsupported");
    }
  });

  it("separates support, configuration, entitlement, mode, and environment readiness", () => {
    const doc = getSampleDoc();
    doc.features = {
      ...doc.features,
      photoBooth: true,
      backgroundMusic: true,
      lyricsRail: true,
      floatingBar: true,
    };
    doc.audio = {
      src: "/audio/sample.mp3",
      volume: 0.75,
      startAtSec: 0,
      loop: true,
      autoplayOnOpen: true,
      playerPosition: "floating-bar",
      playerStyle: "minimal",
      lyricsText: "[00:01.00] Hello world",
    };

    const unentitledPublished = resolveTemplateCapabilities({
      templateId: "editorial-gold",
      templateVersion: "1.0.0",
      document: doc,
      renderMode: "published",
      entitlements: { photoBooth: false, photoWall: false },
      environment: { hasAudioAsset: false, backendConfigured: false },
    });

    expect(unentitledPublished.photobooth.supported).toBe(true);
    expect(unentitledPublished.photobooth.enabled).toBe(true);
    expect(unentitledPublished.photobooth.entitled).toBe(false);
    expect(unentitledPublished.photobooth.visible).toBe(false);
    expect(unentitledPublished.photobooth.reason).toBe("entitlement_required");

    expect(unentitledPublished.music.enabled).toBe(false);
    expect(unentitledPublished.lyrics.enabled).toBe(false);

    expect(unentitledPublished.rsvp.supported).toBe(true);
    expect(unentitledPublished.rsvp.visible).toBe(true);
    expect(unentitledPublished.rsvp.runtimeAvailable).toBe(false);
    expect(unentitledPublished.rsvp.interactive).toBe(false);
    expect(unentitledPublished.rsvp.reason).toBe("environment_unavailable");

    const previewResolved = resolveTemplateCapabilities({
      templateId: "editorial-gold",
      templateVersion: "1.0.0",
      document: doc,
      renderMode: "preview",
      entitlements: { photoBooth: false },
      bypassEntitlementInPreview: true,
    });
    expect(previewResolved.photobooth.entitled).toBe(true);
    expect(previewResolved.rsvp.interactive).toBe(false);
    expect(previewResolved.rsvp.reason).toBe("preview_simulation");

    const editorResolved = resolveTemplateCapabilities({
      templateId: "editorial-gold",
      templateVersion: "1.0.0",
      document: doc,
      renderMode: "editor",
    });
    expect(editorResolved.rsvp.modeAvailable).toBe(false);
    expect(editorResolved.floatingBar.modeAvailable).toBe(false);
  });

  it("wires canonical capability resolution at DocumentRenderer boundary and consumes it in shell/bar", () => {
    const rendererSrc = readFileSync(
      path.join(ROOT, "src/components/invitation/DocumentRenderer.tsx"),
      "utf8"
    );
    const shellSrc = readFileSync(
      path.join(ROOT, "src/components/invitation/InvitationShell.tsx"),
      "utf8"
    );
    const barSrc = readFileSync(
      path.join(ROOT, "src/templates/shared/FloatingBarNav.tsx"),
      "utf8"
    );

    expect(rendererSrc).toContain("resolveTemplateCapabilities(");
    expect(rendererSrc).toContain("normalizeInvitationRuntimeData(");
    expect(rendererSrc).toContain("capabilities={capabilities}");
    expect(rendererSrc).toContain("isArchivedTemplateVersion={isArchivedTemplateVersion}");
    expect(shellSrc).toContain("runtime.capabilities");
    expect(shellSrc).toContain("preserveLegacyArchivedBar");
    expect(barSrc).toContain("triggerRef.current?.focus()");
    expect(barSrc).toContain("capabilities.photoWall.visible");
  });

  it("preserves archived v1 floatingBar capability distinction without dropping legacy bars", () => {
    const archivedIds = [
      "botanical-sage",
      "rose-terracotta",
      "classic-burgundy",
      "classic-signature",
    ] as const;

    for (const id of archivedIds) {
      const archivedCaps = resolveTemplateCapabilities({
        templateId: id,
        templateVersion: "1.0.0",
        renderMode: "published",
      });
      const activeV2Caps = resolveTemplateCapabilities({
        templateId: id,
        templateVersion: "2.0.0",
        renderMode: "published",
      });

      expect(archivedCaps.floatingBar.supported).toBe(false);
      expect(archivedCaps.floatingBar.reason).toBe("template_unsupported");
      expect(activeV2Caps.floatingBar.supported).toBe(true);
    }
  });

  it("filters navigation items by capabilities and deduplicates duplicate ids and targetIds", () => {
    const doc = getSampleDoc();
    const caps = resolveTemplateCapabilities({
      templateId: "editorial-gold",
      templateVersion: "1.0.0",
      document: doc,
      renderMode: "published",
    });

    caps.miniGame = { ...caps.miniGame, visible: false, interactive: false };
    caps.gallery = { ...caps.gallery, visible: false, interactive: false };

    const nav = buildInvitationNavigationRegistry(doc, { capabilities: caps }) ?? [];
    expect(nav.some((item) => item.type === "catch_the_love")).toBe(false);
    expect(nav.some((item) => item.type === "gallery")).toBe(false);

    const deduped = normalizeNavigationSections([
      { id: "dup", type: "events", label: "Events A", targetId: "events" },
      { id: "dup", type: "couple", label: "Couple", targetId: "couple" },
      { id: "dup-2", type: "events", label: "Events B", targetId: "events" },
    ]);
    const ids = deduped.map((i) => i.id);
    const targets = deduped.map((i) => i.targetId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(targets).size).toBe(targets.length);

    expect(getFeatureStateForSectionType(caps, "gallery")?.visible).toBe(false);
    expect(getFeatureStateForSectionType(caps, "cover")?.visible).toBe(true);
  });

  it("normalizes 0, 1, 2, 3, and 5+ events deterministically without synthetic fallback", () => {
    const makeEvent = (n: number): EventItemData => ({
      id: `ev-${n}`,
      title: `Acara ${n}`,
      dateISO: n % 2 === 0 ? "2027-06-12" : "2027-06-13",
      dayName: "",
      times: [{ label: "Waktu", value: "10:00 WIB" }],
      venue: `Gedung ${n}`,
      address: `Jalan ${n}`,
      mapsUrl: "",
      rsvpEnabled: true,
    });

    for (const count of [0, 1, 2, 3, 6]) {
      const input = Array.from({ length: count }, (_, idx) => makeEvent(idx + 1));
      const normalized = normalizeEventsList(input);
      expect(normalized).toHaveLength(count);
    }

    const doc = getSampleDoc();
    doc.sections = doc.sections.map((s) =>
      s.type === "events" ? { ...s, props: { ...s.props, items: [] } } : s
    );
    const runtimeData = normalizeInvitationRuntimeData(doc, "preview");
    expect(runtimeData.events).toHaveLength(0);
    expect(runtimeData.containsSyntheticData).toBe(false);

    const hooksSrc = readFileSync(path.join(ROOT, "src/templates/shared/hooks.tsx"), "utf8");
    expect(hooksSrc).not.toContain('title: "Akad Nikah & Resepsi"');
  });

  it("prevents side effects in editor/preview adapters and delegates published calls", async () => {
    const editor = resolveFeatureAdapter({ renderMode: "editor" });
    const preview = resolveFeatureAdapter({ renderMode: "preview" });

    const rsvpEd = await editor.submitRsvp({ formData: {} as never, invitationSlug: "demo" });
    const wishEd = await editor.submitWish({ name: "A", message: "Hi", invitationSlug: "demo" });
    const gameEd = await editor.submitGameScore({ playerName: "A", score: 10, invitationSlug: "demo" });
    expect(rsvpEd.ok).toBe(false);
    expect(wishEd.ok).toBe(false);
    expect(gameEd.ok).toBe(false);
    expect((await editor.loadWishes("demo")).status).toBe("skipped");

    const rsvpPr = await preview.submitRsvp({ formData: {} as never, invitationSlug: "demo" });
    const wishPr = await preview.submitWish({ name: "A", message: "Hi", invitationSlug: "demo" });
    const gamePr = await preview.submitGameScore({ playerName: "A", score: 10, invitationSlug: "demo" });
    expect(rsvpPr.ok).toBe(false);
    expect(rsvpPr.simulated).toBe(true);
    expect(wishPr.simulated).toBe(true);
    expect(gamePr.simulated).toBe(true);
    expect((await preview.loadWishes("demo")).status).toBe("skipped");

    const saveRSVPResponse = vi.fn().mockResolvedValue(undefined);
    const saveWish = vi.fn().mockResolvedValue({ success: true });
    const published = resolveFeatureAdapter({
      renderMode: "published",
      publishedHandlers: { saveRSVPResponse, saveWish },
    });
    expect((await published.submitRsvp({ formData: {} as never, invitationSlug: "real" })).ok).toBe(true);
    expect((await published.submitWish({ name: "A", message: "Hi", invitationSlug: "real" })).ok).toBe(true);
    expect(saveRSVPResponse).toHaveBeenCalledTimes(1);
    expect(saveWish).toHaveBeenCalledTimes(1);
  });
});
