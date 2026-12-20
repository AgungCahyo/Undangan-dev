import { describe, expect, it } from "vitest";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  TEMPLATE_DESIGN_SYSTEMS,
  applyTemplateToDocument,
  getTemplateComponentOverrides,
  isRegisteredTemplateId,
  resolveTemplateDesignSystem,
} from "./registry";
import { assertCssIsStrictlyScoped, buildTemplateStylesheet } from "./types";
import {
  buildStarterInvitationDocument,
  TEMPLATE_CATALOG,
} from "@/src/modules/invitations/starter";
import { validateInvitationDocument } from "@/src/modules/invitations/schema";
import { buildDocumentSectionStylesheet } from "@/src/modules/invitations/styles";
import { Couple } from "@/src/components/Couple";
import { Gallery } from "@/src/components/Gallery";
import { EventDetails } from "@/src/components/EventDetails";
import { Closing } from "@/src/components/Closing";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";

describe("Independent template design systems", () => {
  it("registers all 6 catalog templates with unique IDs, namespaces, and distinct layout archetypes", () => {
    expect(TEMPLATE_DESIGN_SYSTEM_LIST.length).toBe(6);

    const ids = new Set<string>();
    const namespaces = new Set<string>();
    const archetypes = new Set<string>();

    for (const item of TEMPLATE_CATALOG) {
      expect(isRegisteredTemplateId(item.key)).toBe(true);
      const ds = TEMPLATE_DESIGN_SYSTEMS[item.key];
      expect(ds.id).toBe(item.key);
      expect(ids.has(ds.id)).toBe(false);
      expect(namespaces.has(ds.namespace)).toBe(false);
      expect(archetypes.has(ds.archetype)).toBe(false);
      ids.add(ds.id);
      namespaces.add(ds.namespace);
      archetypes.add(ds.archetype);

      expect(ds.baseCss.trim().length).toBeGreaterThan(100);
      expect(ds.responsiveCss.trim().length).toBeGreaterThan(60);
      expect(ds.typography.displayFontStack.length).toBeGreaterThan(5);
      expect(ds.typography.bodyFontStack.length).toBeGreaterThan(5);
      expect(item.document.template?.id).toBe(item.key);
    }
  });

  it("enforces strict CSS scoping and zero cross-template leakage across every template", () => {
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const baseAudit = assertCssIsStrictlyScoped(tpl.baseCss, tpl.namespace);
      expect(
        baseAudit.violations,
        `Base CSS violations in ${tpl.id}: ${baseAudit.violations.join("; ")}`
      ).toEqual([]);

      const respAudit = assertCssIsStrictlyScoped(
        tpl.responsiveCss,
        tpl.namespace
      );
      expect(
        respAudit.violations,
        `Responsive CSS violations in ${tpl.id}: ${respAudit.violations.join("; ")}`
      ).toEqual([]);

      // Ensure responsive CSS supports both real @media and editor viewport hooks
      expect(tpl.responsiveCss).toContain("@media (max-width: 1024px)");
      expect(tpl.responsiveCss).toContain("@media (max-width: 640px)");
      expect(tpl.responsiveCss).toContain('[data-inv-viewport="tablet"]');
      expect(tpl.responsiveCss).toContain('[data-inv-viewport="mobile"]');
    }
  });

  it("detects global selector leakage, unscoped keyframes, and cross-template references", () => {
    const leakyGlobal = `body { background: red; } .kn-tpl-demo h1 { color: black; }`;
    expect(assertCssIsStrictlyScoped(leakyGlobal, "kn-tpl-demo").ok).toBe(false);

    const leakyButton = `button { border-radius: 99px; }`;
    expect(assertCssIsStrictlyScoped(leakyButton, "kn-tpl-demo").ok).toBe(false);

    const crossTemplate = `.kn-tpl-demo .kn-tpl-editorial-gold { color: gold; }`;
    expect(assertCssIsStrictlyScoped(crossTemplate, "kn-tpl-demo").ok).toBe(false);

    const badKeyframe = `@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`;
    expect(assertCssIsStrictlyScoped(badKeyframe, "kn-tpl-demo").ok).toBe(false);

    const badImport = `@import url("https://evil.example/a.css");`;
    expect(assertCssIsStrictlyScoped(badImport, "kn-tpl-demo").ok).toBe(false);
  });

  it("builds isolated per-template CSS only for the active template", () => {
    const botanical = TEMPLATE_DESIGN_SYSTEMS["botanical-sage"];
    const publicCss = buildTemplateStylesheet(botanical, { mode: "public" });
    expect(publicCss).toContain("botanical-sage@1.0.0");
    expect(publicCss).toContain(".kn-tpl-botanical-sage");
    expect(publicCss).toContain("@media (max-width: 640px)");
    expect(publicCss).not.toContain(".kn-tpl-coastal-navy");
    expect(publicCss).not.toContain(".kn-tpl-classic-burgundy");

    const editorDesktopCss = buildTemplateStylesheet(botanical, {
      mode: "editor",
      previewViewport: "desktop",
    });
    expect(editorDesktopCss).toContain(botanical.baseCss);
    expect(editorDesktopCss).not.toContain('@media (max-width: 640px)');

    const editorMobileCss = buildTemplateStylesheet(botanical, {
      mode: "editor",
      previewViewport: "mobile",
    });
    expect(editorMobileCss).toContain('[data-inv-viewport="mobile"]');
  });

  it("resolves template design systems cleanly for explicit, legacy, and unknown docs", () => {
    expect(
      resolveTemplateDesignSystem({
        template: { id: "coastal-navy", version: "1.0.0" },
        theme: { name: "gold", allowGuestThemeSwitch: false },
      }).id
    ).toBe("coastal-navy");

    // Legacy doc without `template` metadata falls back via theme name
    expect(
      resolveTemplateDesignSystem({
        template: undefined,
        theme: { name: "burgundy", allowGuestThemeSwitch: false },
      }).id
    ).toBe("classic-burgundy");

    // Unknown future template ID falls back safely without throwing
    expect(
      resolveTemplateDesignSystem({
        template: { id: "removed-future-template", version: "9.0.0" },
        theme: { name: "champagne", allowGuestThemeSwitch: false },
      }).id
    ).toBe("editorial-gold");
  });

  it("provides independent React section component variants per template archetype", () => {
    const editorialOverrides = getTemplateComponentOverrides("editorial-gold");
    expect(editorialOverrides.couple).toBe(Couple);
    expect(editorialOverrides.gallery).toBe(Gallery);
    expect(editorialOverrides.events).toBe(EventDetails);
    expect(editorialOverrides.closing).toBe(Closing);

    for (const id of [
      "botanical-sage",
      "minimal-ivory",
      "rose-terracotta",
      "coastal-navy",
      "classic-burgundy",
    ] as const) {
      const overrides = getTemplateComponentOverrides(id);
      expect(overrides.couple).not.toBe(Couple);
      expect(overrides.gallery).not.toBe(Gallery);
      expect(overrides.events).not.toBe(EventDetails);
      expect(overrides.closing).not.toBe(Closing);
    }

    // Distinct templates do not share the same section implementation
    expect(getTemplateComponentOverrides("botanical-sage").couple).not.toBe(
      getTemplateComponentOverrides("minimal-ivory").couple
    );
    expect(getTemplateComponentOverrides("coastal-navy").events).not.toBe(
      getTemplateComponentOverrides("classic-burgundy").events
    );
  });

  it("switches template design systems without losing user content or Visual Studio overrides", () => {
    const customDoc = structuredClone(nadiaDimasDocument);
    customDoc.couple.displayPair = "Laras & Bima";
    customDoc.sections[0] = {
      ...customDoc.sections[0]!,
      style: {
        backgroundColor: "#112233",
        paddingTop: 96,
      },
      responsive: {
        mobile: {
          paddingTop: 40,
        },
      },
    };

    const switched = applyTemplateToDocument(customDoc, "coastal-navy", {
      syncThemePalette: true,
      resetGlobalFonts: true,
    });

    expect(validateInvitationDocument(switched).ok).toBe(true);
    expect(switched.template).toEqual({ id: "coastal-navy", version: "1.0.0" });
    expect(switched.theme.name).toBe("navy");
    expect(switched.theme.fonts).toBeUndefined();
    expect(switched.couple.displayPair).toBe("Laras & Bima");
    expect(switched.sections[0]?.style?.backgroundColor).toBe("#112233");
    expect(switched.sections[0]?.style?.paddingTop).toBe(96);
    expect(switched.sections[0]?.responsive?.mobile?.paddingTop).toBe(40);

    // Override stylesheet still scopes cleanly to document overrides
    const overrideCss = buildDocumentSectionStylesheet(switched, {
      scopeId: "testScope",
      mode: "public",
    });
    expect(overrideCss).toContain('[data-inv-scope="testScope"]');
    expect(overrideCss).toContain("background-color: #112233");
    expect(overrideCss).toContain("padding-top: 96px !important");
    expect(overrideCss).toContain("padding-top: 40px !important");
  });

  it("forks templates independently with template version metadata", () => {
    const forkA = buildStarterInvitationDocument({
      starterKey: "minimal-ivory",
      title: "Couple A",
      brideName: "Ayu",
      groomName: "Raka",
    });
    const forkB = buildStarterInvitationDocument({
      starterKey: "minimal-ivory",
      title: "Couple B",
      brideName: "Sinta",
      groomName: "Rama",
    });

    expect(forkA.template?.id).toBe("minimal-ivory");
    expect(forkA.template?.version).toBe("1.0.0");
    forkA.sections[0]!.style = { backgroundColor: "#abcdef" };

    expect(forkB.sections[0]?.style).toBeUndefined();
    const catalogEntry = TEMPLATE_CATALOG.find((t) => t.key === "minimal-ivory");
    expect(catalogEntry?.document.sections[0]?.style).toBeUndefined();
  });
});
