import { describe, expect, it } from "vitest";
import { TEMPLATE_DESIGN_SYSTEM_LIST } from "@/src/templates/registry";
import { resolvePhotoWallTemplate } from "./photowall-theme";

describe("resolvePhotoWallTemplate", () => {
  it("resolves every registered template with valid polarity, cssVars, and Indonesian copy", () => {
    const templateIds = TEMPLATE_DESIGN_SYSTEM_LIST.map((t) => t.id);
    expect(templateIds.length).toBeGreaterThanOrEqual(15);

    const frameKinds = new Set<string>();
    const ornamentKinds = new Set<string>();
    const polarities = new Set<string>();

    for (const id of templateIds) {
      const cfg = resolvePhotoWallTemplate({ templateId: id });
      expect(cfg.templateId).toBe(id);
      expect(["light", "dark"]).toContain(cfg.polarity);
      expect(cfg.displayName.length).toBeGreaterThan(0);

      const vars = cfg.cssVars as Record<string, string>;
      expect(vars["--pw-bg"]).toBeTruthy();
      expect(vars["--pw-surface"]).toBeTruthy();
      expect(vars["--pw-ink"]).toBeTruthy();
      expect(vars["--pw-accent"]).toBeTruthy();
      expect(vars["--pw-font-display"]).toBeTruthy();
      expect(vars["--pw-font-body"]).toBeTruthy();

      expect(cfg.copy.boothCta).toBe("Buka PhotoBooth");
      expect(cfg.copy.invitationCta).toBe("Kembali ke Undangan");
      expect(cfg.copy.capturedByLabel).toBeTruthy();

      frameKinds.add(cfg.frameKind);
      ornamentKinds.add(cfg.ornamentKind);
      polarities.add(cfg.polarity);
    }

    expect(polarities).toEqual(new Set(["light", "dark"]));
    expect(frameKinds.size).toBeGreaterThanOrEqual(6);
    expect(ornamentKinds.size).toBeGreaterThanOrEqual(6);
  });

  it("maps dark templates to dark polarity and light templates to light polarity", () => {
    expect(resolvePhotoWallTemplate({ templateId: "the-noir" }).polarity).toBe("dark");
    expect(resolvePhotoWallTemplate({ templateId: "coastal-navy" }).polarity).toBe("dark");
    expect(resolvePhotoWallTemplate({ templateId: "classic-burgundy" }).polarity).toBe("dark");

    expect(resolvePhotoWallTemplate({ templateId: "the-magazine" }).polarity).toBe("light");
    expect(resolvePhotoWallTemplate({ templateId: "the-celebration" }).polarity).toBe("light");
    expect(resolvePhotoWallTemplate({ templateId: "the-heritage" }).polarity).toBe("light");
    expect(resolvePhotoWallTemplate({ templateId: "the-riviera" }).polarity).toBe("light");
  });

  it("gives distinct structural styles across major archetypes", () => {
    const noir = resolvePhotoWallTemplate({ templateId: "the-noir" });
    const celebration = resolvePhotoWallTemplate({ templateId: "the-celebration" });
    const magazine = resolvePhotoWallTemplate({ templateId: "the-magazine" });
    const garden = resolvePhotoWallTemplate({ templateId: "the-garden" });
    const riviera = resolvePhotoWallTemplate({ templateId: "the-riviera" });

    expect(noir.frameKind).toBe("cinema");
    expect(noir.showIndexNumbers).toBe(true);
    expect(noir.showTilt).toBe(false);

    expect(celebration.frameKind).toBe("poster");
    expect(celebration.showTilt).toBe(true);

    expect(magazine.frameKind).toBe("sharp-grid");
    expect(magazine.ornamentKind).toBe("masthead-bar");

    expect(garden.frameKind).toBe("arch");
    expect(garden.ornamentKind).toBe("botanical-sprig");

    expect(riviera.frameKind).toBe("postcard");
    expect(riviera.galleryCardStyle).toBe("postcard-stamp");
  });

  it("falls back safely for missing or unknown template IDs", () => {
    const empty = resolvePhotoWallTemplate();
    expect(empty.templateId).toBe("editorial-gold");

    const unknown = resolvePhotoWallTemplate({ templateId: "unknown-template-xyz" });
    expect(unknown.templateId).toBe("editorial-gold");
  });

  it("preserves templateVersion when provided and normalizes case", () => {
    const cfg = resolvePhotoWallTemplate({
      templateId: " THE-NOIR ",
      templateVersion: "2.4.0",
    });
    expect(cfg.templateId).toBe("the-noir");
    expect(cfg.templateVersion).toBe("2.4.0");
  });
});
