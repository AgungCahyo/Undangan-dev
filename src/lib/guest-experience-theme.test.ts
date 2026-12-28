import { describe, expect, it } from "vitest";
import { TEMPLATE_DESIGN_SYSTEMS } from "@/src/templates/registry";
import type { TemplateId } from "@/src/templates/types";
import { resolveGuestExperienceTheme } from "./guest-experience-theme";

const ALL_TEMPLATE_IDS = Object.keys(TEMPLATE_DESIGN_SYSTEMS) as TemplateId[];

const ARCHIVED_V1_CASES: Array<{ id: TemplateId; version: string }> = [
  { id: "botanical-sage", version: "1.0.0" },
  { id: "classic-burgundy", version: "1.0.0" },
  { id: "rose-terracotta", version: "1.0.0" },
  { id: "classic-signature", version: "1.0.0" },
];

const DARK_TEMPLATES: TemplateId[] = [
  "coastal-navy",
  "classic-burgundy",
  "the-noir",
];

const SHARP_TEMPLATES: TemplateId[] = [
  "editorial-gold",
  "minimal-ivory",
  "classic-signature",
  "the-magazine",
  "the-atelier",
  "the-noir",
];

describe("resolveGuestExperienceTheme", () => {
  it("covers all 15 active templates with distinct composition kinds and complete portal CSS vars", () => {
    expect(ALL_TEMPLATE_IDS.length).toBe(15);

    const compositions = new Set<string>();
    for (const id of ALL_TEMPLATE_IDS) {
      const theme = resolveGuestExperienceTheme({ templateId: id });
      expect(theme.templateId).toBe(id);
      expect(theme.eyebrowLabel.length).toBeGreaterThan(0);
      expect(theme.fontDisplay.length).toBeGreaterThan(0);
      expect(theme.fontBody.length).toBeGreaterThan(0);
      expect(theme.portalCssVars).toBeDefined();

      const vars = theme.portalCssVars as Record<string, string>;
      expect(vars["--ge-bg"]).toBe(theme.bg);
      expect(vars["--ge-surface"]).toBe(theme.surface);
      expect(vars["--ge-ink"]).toBe(theme.ink);
      expect(vars["--ge-accent"]).toBe(theme.accent);
      expect(vars["--ge-accent-ink"]).toBe(theme.accentInk);
      expect(vars["--ge-overlay-bg"]).toBe(theme.overlayBg);
      expect(vars["--ge-overlay-ink"]).toBe(theme.overlayInk);
      expect(vars["--ge-error"]).toBe(theme.errorColor);
      expect(vars["--ge-row-tint"]).toBe(theme.subtleRowTint);

      compositions.add(theme.compositionKind);
    }

    expect(compositions.size).toBe(15);
  });

  it("preserves archived v1 template versions cleanly", () => {
    for (const item of ARCHIVED_V1_CASES) {
      const theme = resolveGuestExperienceTheme({
        templateId: item.id,
        templateVersion: item.version,
      });
      expect(theme.templateId).toBe(item.id);
      expect(theme.templateVersion).toBe(item.version);
    }
  });

  it("falls back safely to editorial-gold for unknown or empty template IDs", () => {
    const emptyTheme = resolveGuestExperienceTheme({});
    const unknownTheme = resolveGuestExperienceTheme({
      templateId: "non-existent-template",
      templateVersion: "9.9.9",
    });
    expect(emptyTheme.templateId).toBe("editorial-gold");
    expect(unknownTheme.templateId).toBe("editorial-gold");
    expect(unknownTheme.templateVersion).toBe("9.9.9");
  });

  it("provides dark polarity tokens and visible non-black row highlights for dark templates", () => {
    for (const id of DARK_TEMPLATES) {
      const theme = resolveGuestExperienceTheme({ templateId: id });
      expect(theme.polarity).toBe("dark");
      expect(theme.subtleRowTint).not.toBe("rgba(0,0,0,0.04)");
      expect(theme.errorColor.toLowerCase()).toMatch(/^#f/);
    }
  });

  it("assigns sharp radii to editorial/minimal/atelier/noir templates and rounded radii to arch/poster templates", () => {
    for (const id of SHARP_TEMPLATES) {
      const theme = resolveGuestExperienceTheme({ templateId: id });
      expect(["0px", "2px"]).toContain(theme.dialogRadius);
      expect(["0px", "2px"]).toContain(theme.controlRadius);
    }

    const poster = resolveGuestExperienceTheme({ templateId: "the-celebration" });
    expect(poster.hardShadow).toBe(true);
    expect(poster.borderWidth).toBe("2px");

    const botanical = resolveGuestExperienceTheme({ templateId: "botanical-sage" });
    expect(botanical.dialogRadius).toBe("18px");

    const postcard = resolveGuestExperienceTheme({ templateId: "the-riviera" });
    expect(postcard.ornamentKind).toBe("postcard-dash");
  });
});
