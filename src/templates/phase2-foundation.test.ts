import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  TEMPLATE_DESIGN_SYSTEMS,
  TEMPLATE_DESIGN_SYSTEM_LIST,
  applyTemplateToDocument,
  duplicateInvitationTemplateRef,
  getCatalogVisibleTemplates,
  getDefaultTemplateVersion,
  makeTemplateVersionKey,
  resolveTemplateVersion,
  type TemplateVersionRegistryState,
} from "./registry";
import {
  TEMPLATE_DEFAULT_COPY,
  getTemplateDefaultOpenHint,
  resolveTemplateOpenHint,
  templateHasSealInteraction,
} from "./shared/default-copy";
import {
  parseInvitationDocument,
  type InvitationDocumentV1,
} from "@/src/modules/invitations/schema";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import { buildStarterInvitationDocument } from "@/src/modules/invitations/starter";
import { getTemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { MusicProvider } from "@/src/context/MusicContext";

function buildMockVersionedRegistry(): {
  registry: TemplateVersionRegistryState;
  v1Id: string;
  v2Id: string;
} {
  const baseV1Bundle =
    resolveTemplateVersion({
      template: { id: "classic-burgundy", version: "1.0.0" },
      theme: { name: "burgundy", allowGuestThemeSwitch: false },
    });
  if (!baseV1Bundle.ok) {
    throw new Error("Expected classic-burgundy@1.0.0 to exist");
  }
  const baseV1 = baseV1Bundle.designSystem;

  const v2DesignSystem = {
    ...baseV1,
    version: "2.0.0",
    namespace: "kn-tpl-classic-burgundy-v2-test",
    displayName: "Classic Burgundy v2 (Test)",
    versionStatus: "active" as const,
  };

  const v1ArchivedDesignSystem = {
    ...baseV1,
    versionStatus: "archived" as const,
  };

  const registry: TemplateVersionRegistryState = {
    versions: {
      [makeTemplateVersionKey("classic-burgundy", "1.0.0")]: {
        designSystem: v1ArchivedDesignSystem,
        components: baseV1Bundle.components,
        status: "archived",
      },
      [makeTemplateVersionKey("classic-burgundy", "2.0.0")]: {
        designSystem: v2DesignSystem,
        components: baseV1Bundle.components,
        status: "active",
      },
      [makeTemplateVersionKey("minimal-ivory", "1.0.0")]: {
        designSystem: TEMPLATE_DESIGN_SYSTEMS["minimal-ivory"],
        components: baseV1Bundle.components,
        status: "active",
      },
    },
    defaultVersions: {
      "classic-burgundy": "2.0.0",
      "minimal-ivory": "1.0.0",
    },
  };

  return { registry, v1Id: "1.0.0", v2Id: "2.0.0" };
}

describe("Phase 2A — Template copy & schema leakage guards", () => {
  it("never injects seal-specific defaults into non-seal templates", () => {
    const nonSealTemplates = TEMPLATE_DESIGN_SYSTEM_LIST.filter(
      (t) => !templateHasSealInteraction(t.id)
    );
    expect(nonSealTemplates.length).toBe(12);

    for (const tpl of nonSealTemplates) {
      const hint = getTemplateDefaultOpenHint(tpl.id);
      expect(hint.toLowerCase(), tpl.id).not.toContain("segel");

      const starter = buildStarterInvitationDocument({
        starterKey: tpl.id,
        title: "Tes Undangan",
        brideName: "Ayu",
        groomName: "Budi",
      });
      expect(starter.cover.openHint.toLowerCase(), `starter:${tpl.id}`).not.toContain("segel");
      expect(starter.cover.openHint.trim().length, `starter-nonempty:${tpl.id}`).toBeGreaterThan(0);
    }
  });

  it("retains seal-specific defaults strictly on genuine seal templates", () => {
    const sealIds = Object.entries(TEMPLATE_DEFAULT_COPY)
      .filter(([, cfg]) => cfg.hasSealInteraction)
      .map(([id]) => id)
      .sort();

    expect(sealIds).toEqual(["classic-signature", "editorial-gold", "the-letter"]);

    for (const id of sealIds) {
      expect(getTemplateDefaultOpenHint(id).toLowerCase()).toContain("segel");
    }
  });

  it("leaves schema default openHint empty for legacy documents without explicit copy", () => {
    const raw = structuredClone(nadiaDimasDocument) as unknown as {
      cover: Record<string, unknown>;
    };
    delete raw.cover.openHint;

    const parsed = parseInvitationDocument(raw);
    expect(parsed.cover.openHint).toBe("");
    expect(resolveTemplateOpenHint("the-celebration", parsed.cover.openHint)).toBe(
      "Sobek tiket untuk masuk"
    );
    expect(resolveTemplateOpenHint("the-letter", parsed.cover.openHint)).toBe(
      "Ketuk segel lilin untuk membuka amplop"
    );
  });

  it("preserves explicit user-customized openHint verbatim across all templates", () => {
    const customText = "Silakan buka undangan keluarga kami";
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      expect(resolveTemplateOpenHint(tpl.id, customText)).toBe(customText);
    }
  });

  it("renders matching template-aware copy in editor and public modes", () => {
    const doc = applyTemplateToDocument(
      {
        ...structuredClone(nadiaDimasDocument),
        cover: { ...nadiaDimasDocument.cover, openHint: "" },
      },
      "the-celebration",
      { syncThemePalette: true }
    );

    const htmlEditor = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: doc,
          renderMode: "editor",
          mode: "editor",
        })
      )
    );
    const htmlPublic = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: doc,
          renderMode: "published",
          mode: "public",
        })
      )
    );

    expect(htmlEditor).toContain('data-kn-template="the-celebration"');
    expect(htmlPublic).toContain('data-kn-template="the-celebration"');
    expect(htmlEditor).toContain('data-kn-template-version="1.0.0"');
    expect(htmlPublic).toContain('data-kn-template-version="1.0.0"');
    expect(htmlPublic).not.toContain("Ketuk segel untuk membuka");
    expect(htmlPublic).toContain("Sobek tiket untuk masuk");
  });
});

describe("Phase 2A — Versioned template resolution foundation", () => {
  it("1. resolves an existing invitation pinned to archived v1 without breaking it", () => {
    const res = resolveTemplateVersion({
      template: { id: "classic-burgundy", version: "1.0.0" },
      theme: { name: "burgundy", allowGuestThemeSwitch: false },
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.resolvedId).toBe("classic-burgundy");
      expect(res.resolvedVersion).toBe("1.0.0");
      expect(res.resolutionSource).toBe("pinned-version");
      expect(res.isArchivedVersion).toBe(true);
      expect(res.designSystem.namespace).toBe("kn-tpl-classic-burgundy");
    }
  });

  it("2. keeps existing v1 invitation pinned even after default changes to v2", () => {
    const { registry, v1Id } = buildMockVersionedRegistry();
    const existingDoc: Pick<InvitationDocumentV1, "template" | "theme"> = {
      template: { id: "classic-burgundy", version: v1Id },
      theme: { name: "burgundy", allowGuestThemeSwitch: false },
    };
    const res = resolveTemplateVersion(existingDoc, registry);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.resolvedVersion).toBe("1.0.0");
      expect(res.isArchivedVersion).toBe(true);
    }
  });

  it("3. routes new invitations without pinned version to default v2", () => {
    const { registry, v2Id } = buildMockVersionedRegistry();
    expect(getDefaultTemplateVersion("classic-burgundy", registry)).toBe(v2Id);
    const res = resolveTemplateVersion(
      {
        template: { id: "classic-burgundy", version: "" },
        theme: { name: "burgundy", allowGuestThemeSwitch: false },
      },
      registry
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.resolvedVersion).toBe("2.0.0");
      expect(res.resolutionSource).toBe("default-version");
    }
  });

  it("4. editor and public renderers resolve the exact same version", () => {
    const doc = applyTemplateToDocument(structuredClone(nadiaDimasDocument), "classic-burgundy", {
      syncThemePalette: true,
    });
    const editorHtml = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: doc,
          renderMode: "editor",
          mode: "editor",
        })
      )
    );
    const publicHtml = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: doc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(editorHtml).toContain('data-kn-template="classic-burgundy"');
    expect(editorHtml).toContain('data-kn-template-version="2.0.0"');
    expect(editorHtml).toContain('data-kn-template-component="balai-opening"');
    expect(publicHtml).toContain('data-kn-template="classic-burgundy"');
    expect(publicHtml).toContain('data-kn-template-version="2.0.0"');
    expect(publicHtml).toContain('data-kn-template-component="balai-opening"');
  });

  it("5. exposes only default active versions in catalog picker while archived v1 stays renderable", () => {
    const { registry } = buildMockVersionedRegistry();
    const visible = getCatalogVisibleTemplates(registry);
    expect(visible.map((t) => `${t.id}@${t.version}`)).toEqual([
      "classic-burgundy@2.0.0",
      "minimal-ivory@1.0.0",
    ]);

    const archivedCheck = resolveTemplateVersion(
      {
        template: { id: "classic-burgundy", version: "1.0.0" },
        theme: { name: "burgundy", allowGuestThemeSwitch: false },
      },
      registry
    );
    expect(archivedCheck.ok).toBe(true);
    if (archivedCheck.ok) {
      expect(archivedCheck.isArchivedVersion).toBe(true);
    }
  });

  it("6. fails explicitly and visibly on invalid or unknown versions without silent fallback", () => {
    const unknownVer = resolveTemplateVersion({
      template: { id: "classic-burgundy", version: "9.9.9" },
      theme: { name: "burgundy", allowGuestThemeSwitch: false },
    });
    expect(unknownVer.ok).toBe(false);
    if (!unknownVer.ok) {
      expect(unknownVer.code).toBe("UNKNOWN_TEMPLATE_VERSION");
    }

    const badFormat = resolveTemplateVersion({
      template: { id: "classic-burgundy", version: "not-a-semver" },
      theme: { name: "burgundy", allowGuestThemeSwitch: false },
    });
    expect(badFormat.ok).toBe(false);
    if (!badFormat.ok) {
      expect(badFormat.code).toBe("INVALID_VERSION_FORMAT");
    }

    const unknownTpl = resolveTemplateVersion({
      template: { id: "non-existent-slug", version: "1.0.0" },
      theme: { name: "ivory", allowGuestThemeSwitch: false },
    });
    expect(unknownTpl.ok).toBe(false);
    if (!unknownTpl.ok) {
      expect(unknownTpl.code).toBe("UNKNOWN_TEMPLATE_ID");
    }

    const invalidDoc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "classic-burgundy", version: "9.9.9" },
    };
    const html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: invalidDoc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(html).toContain('data-kn-template-error="UNKNOWN_TEMPLATE_VERSION"');
    expect(html).toContain("Versi template tidak tersedia");
  });

  it("7. updates template version intentionally when switching templates", () => {
    const { registry } = buildMockVersionedRegistry();
    const docV1: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "minimal-ivory", version: "1.0.0" },
    };
    const switched = applyTemplateToDocument(docV1, "classic-burgundy", { registry });
    expect(switched.template).toEqual({ id: "classic-burgundy", version: "2.0.0" });
    expect(switched.couple.displayPair).toBe(docV1.couple.displayPair);
  });

  it("8. preserves pinned template id and version when duplicating an invitation", () => {
    const { registry } = buildMockVersionedRegistry();
    const sourceDoc: Pick<InvitationDocumentV1, "template" | "theme"> = {
      template: { id: "classic-burgundy", version: "1.0.0" },
      theme: { name: "burgundy", allowGuestThemeSwitch: false },
    };
    expect(duplicateInvitationTemplateRef(sourceDoc, registry)).toEqual({
      id: "classic-burgundy",
      version: "1.0.0",
    });
  });
});

describe("Phase 2A — Catalog integrity", () => {
  it("aligns rose-terracotta naming, coastal-navy classification, and removes agungTikaDocument from templates-catalog", () => {
    expect(TEMPLATE_DESIGN_SYSTEMS["rose-terracotta"].displayName).toBe("Rose Terracotta");
    expect(getTemplateCatalogItem("rose-terracotta")?.label).toBe("Rose Terracotta");

    expect(TEMPLATE_DESIGN_SYSTEMS["coastal-navy"].category).toBe("classic");
    expect(getTemplateCatalogItem("coastal-navy")?.category).toBe("classic");

    const catalogSrc = fs.readFileSync(
      path.join(process.cwd(), "src/modules/invitations/templates-catalog.ts"),
      "utf8"
    );
    expect(catalogSrc).not.toContain("agungTikaDocument");
  });

  it("coexists classic-burgundy@1.0.0 (archived) with Balai Keraton classic-burgundy@2.0.0 (default) in production registry", () => {
    expect(getDefaultTemplateVersion("classic-burgundy")).toBe("2.0.0");
    expect(TEMPLATE_DESIGN_SYSTEMS["classic-burgundy"].displayName).toBe("Balai Keraton");
    expect(getTemplateCatalogItem("classic-burgundy")?.label).toBe("Balai Keraton");

    const visible = getCatalogVisibleTemplates();
    expect(visible.length).toBe(15);
    const burgundyVisible = visible.filter((t) => t.id === "classic-burgundy");
    expect(burgundyVisible.map((t) => t.version)).toEqual(["2.0.0"]);

    // Photo-less Balai Keraton cover uses local pendopo-arch fallback without broken src
    const photolessDoc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "classic-burgundy", version: "2.0.0" },
      cover: {
        ...nadiaDimasDocument.cover,
        image: "",
        openHint: "",
        label: "",
      },
    };
    const v2Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: photolessDoc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v2Html).toContain('data-kn-template-version="2.0.0"');
    expect(v2Html).toContain("pendopo-arch.jpg");
    expect(v2Html).toContain("Buka Undangan");
    expect(v2Html.toLowerCase()).not.toContain("ketuk segel");
    expect(v2Html).not.toContain('src=""');

    // Legacy v1 doc remains untouched and renders its original namespace
    const v1Doc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "classic-burgundy", version: "1.0.0" },
    };
    const v1Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: v1Doc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v1Html).toContain('data-kn-template-version="1.0.0"');
    expect(v1Html).toContain("kn-tpl-classic-burgundy");
    expect(v1Html).not.toContain("kn-tpl-classic-burgundy-v2");
  });

  it("coexists botanical-sage@1.0.0 (archived) with Botanical Sage Pavilion v2 botanical-sage@2.0.0 (default)", () => {
    expect(getDefaultTemplateVersion("botanical-sage")).toBe("2.0.0");
    expect(TEMPLATE_DESIGN_SYSTEMS["botanical-sage"].displayName).toBe("Botanical Sage");
    expect(getTemplateCatalogItem("botanical-sage")?.document.template?.version).toBe("2.0.0");

    const visible = getCatalogVisibleTemplates();
    expect(visible.length).toBe(15);
    const sageVisible = visible.filter((t) => t.id === "botanical-sage");
    expect(sageVisible.map((t) => t.version)).toEqual(["2.0.0"]);

    // Photo-less Botanical Sage v2 cover uses conservatory-hero fallback without broken src or segel copy
    const photolessDoc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "botanical-sage", version: "2.0.0" },
      cover: {
        ...nadiaDimasDocument.cover,
        image: "",
        openHint: "",
        label: "",
      },
    };
    const v2Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: photolessDoc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v2Html).toContain('data-kn-template-version="2.0.0"');
    expect(v2Html).toContain("kn-tpl-botanical-sage-v2");
    expect(v2Html).toContain("conservatory-hero.jpg");
    expect(v2Html).toContain("Buka Undangan");
    expect(v2Html.toLowerCase()).not.toContain("ketuk segel");
    expect(v2Html).not.toContain('src=""');

    // Legacy botanical-sage@1.0.0 remains pinned, archived, and renders its original v1 namespace
    const v1Doc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "botanical-sage", version: "1.0.0" },
    };
    const v1Res = resolveTemplateVersion(v1Doc);
    expect(v1Res.ok).toBe(true);
    if (v1Res.ok) {
      expect(v1Res.resolvedVersion).toBe("1.0.0");
      expect(v1Res.isArchivedVersion).toBe(true);
      expect(v1Res.designSystem.namespace).toBe("kn-tpl-botanical-sage");
    }

    const v1Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: v1Doc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v1Html).toContain('data-kn-template-version="1.0.0"');
    expect(v1Html).toContain("kn-tpl-botanical-sage");
    expect(v1Html).not.toContain("kn-tpl-botanical-sage-v2");
  });

  it("coexists rose-terracotta@1.0.0 (archived) with Mediterranean Romance rose-terracotta@2.0.0 (default)", () => {
    expect(getDefaultTemplateVersion("rose-terracotta")).toBe("2.0.0");
    expect(TEMPLATE_DESIGN_SYSTEMS["rose-terracotta"].displayName).toBe("Rose Terracotta");
    expect(getTemplateCatalogItem("rose-terracotta")?.document.template?.version).toBe("2.0.0");

    const visible = getCatalogVisibleTemplates();
    expect(visible.length).toBe(15);
    const roseVisible = visible.filter((t) => t.id === "rose-terracotta");
    expect(roseVisible.map((t) => t.version)).toEqual(["2.0.0"]);

    // Photo-less Rose Terracotta v2 cover uses courtyard-arch fallback without broken src or segel copy
    const photolessDoc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "rose-terracotta", version: "2.0.0" },
      cover: {
        ...nadiaDimasDocument.cover,
        image: "",
        openHint: "",
        label: "",
      },
    };
    const v2Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: photolessDoc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v2Html).toContain('data-kn-template-version="2.0.0"');
    expect(v2Html).toContain("kn-tpl-rose-terracotta-v2");
    expect(v2Html).toContain("courtyard-arch.jpg");
    expect(v2Html).toContain("Buka Undangan");
    expect(v2Html.toLowerCase()).not.toContain("ketuk segel");
    expect(v2Html).not.toContain('src=""');

    // Legacy rose-terracotta@1.0.0 remains pinned, archived, and renders its original v1 namespace
    const v1Doc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "rose-terracotta", version: "1.0.0" },
    };
    const v1Res = resolveTemplateVersion(v1Doc);
    expect(v1Res.ok).toBe(true);
    if (v1Res.ok) {
      expect(v1Res.resolvedVersion).toBe("1.0.0");
      expect(v1Res.isArchivedVersion).toBe(true);
      expect(v1Res.designSystem.namespace).toBe("kn-tpl-rose-terracotta");
    }

    const v1Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: v1Doc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v1Html).toContain('data-kn-template-version="1.0.0"');
    expect(v1Html).toContain("kn-tpl-rose-terracotta");
    expect(v1Html).not.toContain("kn-tpl-rose-terracotta-v2");
  });

  it("coexists classic-signature@1.0.0 (archived) with Art of Monogram classic-signature@2.0.0 (default)", () => {
    expect(getDefaultTemplateVersion("classic-signature")).toBe("2.0.0");
    expect(TEMPLATE_DESIGN_SYSTEMS["classic-signature"].displayName).toBe("Classic Signature");
    expect(getTemplateCatalogItem("classic-signature")?.document.template?.version).toBe("2.0.0");

    const visible = getCatalogVisibleTemplates();
    expect(visible.length).toBe(15);
    const sigVisible = visible.filter((t) => t.id === "classic-signature");
    expect(sigVisible.map((t) => t.version)).toEqual(["2.0.0"]);

    // Photo-less Classic Signature v2 cover uses atelier-still.jpg fallback without broken src
    const photolessDoc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "classic-signature", version: "2.0.0" },
      cover: {
        ...nadiaDimasDocument.cover,
        image: "",
        openHint: "",
        label: "",
      },
    };
    const v2Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: photolessDoc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v2Html).toContain('data-kn-template-version="2.0.0"');
    expect(v2Html).toContain("kn-tpl-classic-signature-v2");
    expect(v2Html).toContain("atelier-still.jpg");
    expect(v2Html).toContain("monogram-engraved-crest");
    expect(v2Html).not.toContain('src=""');

    // Legacy classic-signature@1.0.0 remains pinned, archived, and renders its original v1 namespace
    const v1Doc: InvitationDocumentV1 = {
      ...structuredClone(nadiaDimasDocument),
      template: { id: "classic-signature", version: "1.0.0" },
    };
    const v1Res = resolveTemplateVersion(v1Doc);
    expect(v1Res.ok).toBe(true);
    if (v1Res.ok) {
      expect(v1Res.resolvedVersion).toBe("1.0.0");
      expect(v1Res.isArchivedVersion).toBe(true);
      expect(v1Res.designSystem.namespace).toBe("kn-tpl-classic-signature");
    }

    const v1Html = renderToStaticMarkup(
      createElement(
        MusicProvider,
        null,
        createElement(DocumentRenderer, {
          document: v1Doc,
          renderMode: "published",
          mode: "public",
        })
      )
    );
    expect(v1Html).toContain('data-kn-template-version="1.0.0"');
    expect(v1Html).toContain("kn-tpl-classic-signature");
    expect(v1Html).not.toContain("kn-tpl-classic-signature-v2");
  });
});
