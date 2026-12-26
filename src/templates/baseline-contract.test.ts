import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_TEMPLATE_VERSIONS,
  getCatalogVisibleTemplates,
  makeTemplateVersionKey,
  resolveTemplateVersion,
  TEMPLATE_VERSION_ENTRIES,
} from "./registry";
import {
  PLATFORM_FEATURE_KEYS,
  resolveTemplateCapabilities,
  TEMPLATE_FEATURE_CAPABILITIES,
} from "./shared/capabilities";
import {
  buildInvitationNavigationRegistry,
  normalizeNavigationSections,
} from "./shared/navigation";
import { normalizeEventsList } from "./shared/normalization";
import { resolveFeatureAdapter } from "./shared/feature-adapters";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import { STARTER_TEMPLATE_OPTIONS } from "@/src/modules/invitations/template-options";
import { CURATED_MUSIC_LIBRARY } from "@/src/modules/invitations/music-library";
import type { EventItemData } from "@/src/modules/invitations/schema";

/**
 * NEW Plan E Universal Template Contract Test Suite.
 *
 * NOTE: This file is a newly authored replacement contract suite created under
 * Plan E. It is NOT the original externally deleted `phase2g-contract.test.ts`
 * and makes no claim to reproduce unavailable Git history.
 */

const ROOT = process.cwd();

function diskAssetExists(webPath: string): boolean {
  const clean = webPath.split("?")[0];
  const full = path.join(ROOT, "public", clean);
  return existsSync(full) && statSync(full).size > 0;
}

describe("Plan E Universal Template Contract (NEW replacement suite)", () => {
  it("exposes 15 active catalog defaults and 19 total versioned entries (4 archived v1)", () => {
    const visible = getCatalogVisibleTemplates();
    const versionKeys = Object.keys(TEMPLATE_VERSION_ENTRIES);
    const archivedEntries = Object.values(TEMPLATE_VERSION_ENTRIES).filter(
      (entry) => entry.status === "archived"
    );

    expect(visible).toHaveLength(15);
    expect(Object.keys(DEFAULT_TEMPLATE_VERSIONS)).toHaveLength(15);
    expect(versionKeys).toHaveLength(19);
    expect(archivedEntries).toHaveLength(4);
  });

  it("resolves every active and archived (id, version) pair deterministically and rejects invalid inputs", () => {
    for (const [key, entry] of Object.entries(TEMPLATE_VERSION_ENTRIES)) {
      const res = resolveTemplateVersion({
        theme: {
          name: entry.designSystem.appearance.defaultTheme,
          allowGuestThemeSwitch: false,
        },
        template: {
          id: entry.designSystem.id,
          version: entry.designSystem.version,
        },
      });
      expect(res.ok, `failed resolving ${key}`).toBe(true);
      if (res.ok) {
        expect(res.resolvedId).toBe(entry.designSystem.id);
        expect(res.resolvedVersion).toBe(entry.designSystem.version);
        expect(res.isArchivedVersion).toBe(entry.status === "archived");
      }
    }

    const unknownId = resolveTemplateVersion({
      theme: { name: "ivory", allowGuestThemeSwitch: false },
      template: { id: "does-not-exist", version: "1.0.0" },
    });
    expect(unknownId.ok).toBe(false);
    if (!unknownId.ok) expect(unknownId.code).toBe("UNKNOWN_TEMPLATE_ID");

    const badFormat = resolveTemplateVersion({
      theme: { name: "ivory", allowGuestThemeSwitch: false },
      template: { id: "classic-signature", version: "v2-beta" },
    });
    expect(badFormat.ok).toBe(false);
    if (!badFormat.ok) expect(badFormat.code).toBe("INVALID_VERSION_FORMAT");

    const missingVer = resolveTemplateVersion({
      theme: { name: "ivory", allowGuestThemeSwitch: false },
      template: { id: "classic-signature", version: "9.9.9" },
    });
    expect(missingVer.ok).toBe(false);
    if (!missingVer.ok) expect(missingVer.code).toBe("UNKNOWN_TEMPLATE_VERSION");
  });

  it("declares capability entries and resolves editor/preview/published modes for all 19 versions", () => {
    for (const [key, entry] of Object.entries(TEMPLATE_VERSION_ENTRIES)) {
      expect(
        TEMPLATE_FEATURE_CAPABILITIES[key],
        `missing capability table for ${key}`
      ).toBeDefined();

      const previewCaps = resolveTemplateCapabilities({
        templateId: entry.designSystem.id,
        templateVersion: entry.designSystem.version,
        renderMode: "preview",
      });
      const publishedCaps = resolveTemplateCapabilities({
        templateId: entry.designSystem.id,
        templateVersion: entry.designSystem.version,
        renderMode: "published",
        environment: { backendConfigured: false },
      });

      for (const feature of PLATFORM_FEATURE_KEYS) {
        expect(previewCaps[feature]).toBeDefined();
        expect(publishedCaps[feature]).toBeDefined();
      }
      expect(previewCaps.rsvp.reason).toBe("preview_simulation");
      expect(publishedCaps.rsvp.reason).toBe("environment_unavailable");
      expect(publishedCaps.wishes.reason).toBe("environment_unavailable");
    }
  });

  it("builds unique, non-empty canonical navigation for all 15 active catalog documents", () => {
    expect(TEMPLATE_CATALOG).toHaveLength(15);

    for (const item of TEMPLATE_CATALOG) {
      const nav = buildInvitationNavigationRegistry(item.document);
      expect(nav, `missing nav for ${item.slug}`).toBeDefined();
      expect(nav!.length).toBeGreaterThanOrEqual(8);
      expect(nav![0].targetId).toBe("top");

      const targets = nav!.map((n) => n.targetId);
      expect(new Set(targets).size, `duplicate nav targets in ${item.slug}`).toBe(
        targets.length
      );
      for (const n of nav!) {
        expect(
          n.label.trim().length,
          `empty nav label in ${item.slug}`
        ).toBeGreaterThan(0);
      }

      const noGameNav = buildInvitationNavigationRegistry(item.document, {
        showGameButton: false,
      });
      expect(noGameNav!.some((n) => n.type === "catch_the_love")).toBe(false);
    }

    const fallback = normalizeNavigationSections(undefined);
    expect(fallback[0].targetId).toBe("top");
    expect(new Set(fallback.map((n) => n.targetId)).size).toBe(fallback.length);
  });

  it("normalizes 0, 1, duplicate-ID, and multi-day events without fabricating synthetic rows", () => {
    expect(normalizeEventsList(undefined)).toEqual([]);
    expect(normalizeEventsList([])).toEqual([]);

    const raw: Array<Partial<EventItemData> & { id: string }> = [
      { id: "dup", title: "Resepsi", dateISO: "2027-08-29", venue: "Balai Agung" },
      { id: "dup", title: "Akad", dateISO: "2027-08-28", times: [{ label: "Pagi", value: "08:00" }] },
      { id: "undated", title: "", dateISO: "invalid" },
    ];
    const normalized = normalizeEventsList(raw);
    expect(normalized).toHaveLength(3);
    expect(normalized.map((e) => e.id)).toEqual(["dup-2", "dup", "undated"]);
    expect(normalized[0].hasDate).toBe(true);
    expect(normalized[0].hasTime).toBe(true);
    expect(normalized[1].hasLocation).toBe(true);
    expect(normalized[2].hasDate).toBe(false);
    expect(normalized[2].displayTitle).toBe("Acara 3");
  });

  it("enforces strict editor, preview, and published isolation in resolveFeatureAdapter()", async () => {
    const editor = resolveFeatureAdapter({ renderMode: "editor" });
    expect(editor.isEditor).toBe(true);
    const editorRsvp = await editor.submitRsvp({
      formData: {} as never,
      invitationSlug: "demo",
    });
    expect(editorRsvp.ok).toBe(false);
    if (!editorRsvp.ok) expect(editorRsvp.reason).toBe("editor_readonly");
    expect((await editor.loadWishes("demo")).status).toBe("skipped");
    expect((await editor.loadLeaderboard("demo")).status).toBe("skipped");

    const preview = resolveFeatureAdapter({ renderMode: "preview", isPreview: true });
    expect(preview.isPreview).toBe(true);
    const previewWish = await preview.submitWish({ name: "A", message: "Hi" });
    expect(previewWish.ok).toBe(false);
    if (!previewWish.ok) expect(previewWish.reason).toBe("preview_simulation");
    const previewScore = await preview.submitGameScore({ playerName: "A", score: 10 });
    expect(previewScore.ok).toBe(false);
    if (!previewScore.ok) expect(previewScore.reason).toBe("preview_simulation");

    const saveRSVPResponse = vi.fn().mockResolvedValue(undefined);
    const fetchWishes = vi.fn().mockResolvedValue({ success: true, data: [] });
    const saveWish = vi.fn().mockResolvedValue({ success: true });
    const fetchLeaderboard = vi.fn().mockResolvedValue([{ player_name: "A", score: 42 }]);
    const submitScore = vi.fn().mockResolvedValue({ scores: [{ player_name: "A", score: 42 }] });

    const published = resolveFeatureAdapter({
      renderMode: "published",
      publishedHandlers: {
        saveRSVPResponse,
        fetchWishes,
        saveWish,
        fetchLeaderboard,
        submitScore,
      },
    });
    expect((await published.submitRsvp({ formData: {} as never, invitationSlug: "s" })).ok).toBe(true);
    expect((await published.loadWishes("s")).status).toBe("ok");
    expect((await published.submitWish({ name: "A", message: "Hi", invitationSlug: "s" })).ok).toBe(true);
    expect((await published.loadLeaderboard("s")).status).toBe("ok");
    expect((await published.submitGameScore({ playerName: "A", score: 42, invitationSlug: "s" })).ok).toBe(true);
    expect(saveRSVPResponse).toHaveBeenCalledTimes(1);
    expect(fetchWishes).toHaveBeenCalledTimes(1);
    expect(saveWish).toHaveBeenCalledTimes(1);
    expect(fetchLeaderboard).toHaveBeenCalledTimes(1);
    expect(submitScore).toHaveBeenCalledTimes(1);
  });

  it("verifies all local preview images, audio tracks, and synced lyrics exist on disk", () => {
    for (const opt of STARTER_TEMPLATE_OPTIONS) {
      if (opt.previewImage?.startsWith("/")) {
        expect(
          diskAssetExists(opt.previewImage),
          `STARTER_TEMPLATE_OPTIONS[${opt.key}] missing ${opt.previewImage}`
        ).toBe(true);
      }
    }

    for (const item of TEMPLATE_CATALOG) {
      if (item.previewImage?.startsWith("/")) {
        expect(
          diskAssetExists(item.previewImage),
          `TEMPLATE_CATALOG[${item.slug}] missing ${item.previewImage}`
        ).toBe(true);
      }
      const coverImg = item.document.cover?.image;
      if (coverImg?.startsWith("/")) {
        expect(
          diskAssetExists(coverImg),
          `TEMPLATE_CATALOG[${item.slug}] cover missing ${coverImg}`
        ).toBe(true);
      }
    }

    for (const track of CURATED_MUSIC_LIBRARY) {
      expect(diskAssetExists(track.src), `missing audio ${track.src}`).toBe(true);
      if (track.hasSyncedLyrics) {
        expect(track.defaultLyricsSrc, `missing lyrics path for ${track.id}`).toBeTruthy();
        expect(
          diskAssetExists(track.defaultLyricsSrc!),
          `missing lyrics file ${track.defaultLyricsSrc}`
        ).toBe(true);
      }
    }

    for (const [id, ver] of Object.entries(DEFAULT_TEMPLATE_VERSIONS)) {
      expect(TEMPLATE_VERSION_ENTRIES[makeTemplateVersionKey(id, ver)]).toBeDefined();
    }
  });
});
