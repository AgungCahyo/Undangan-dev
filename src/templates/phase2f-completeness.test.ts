import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  TEMPLATE_VERSION_ENTRIES,
  applyTemplateToDocument,
  resolveTemplateVersion,
} from "./registry";
import { assertCssIsStrictlyScoped } from "./types";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { ThemeProvider } from "@/src/hooks/useTheme";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";

const REQUIRED_COMPONENT_KEYS = [
  "opening",
  "couple",
  "quote",
  "events",
  "countdown",
  "imageBreak",
  "story",
  "gallery",
  "rsvp",
  "wishes",
  "digitalGift",
  "closing",
  "footer",
  "musicWidget",
  "floatingBar",
] as const;

const ARCHIVED_V1_KEYS = [
  "botanical-sage@1.0.0",
  "classic-burgundy@1.0.0",
  "rose-terracotta@1.0.0",
  "classic-signature@1.0.0",
] as const;

function buildDocWithEventsAndGallery(
  templateId: string,
  eventCount: number,
  galleryCount: number,
  options?: {
    hideGame?: boolean;
    hideStory?: boolean;
    hideMaker?: boolean;
  }
) {
  const doc = structuredClone(
    applyTemplateToDocument(
      nadiaDimasDocument,
      templateId as Parameters<typeof applyTemplateToDocument>[1],
      { syncThemePalette: true }
    )
  );

  doc.sections = doc.sections.map((section) => {
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          items: Array.from({ length: eventCount }, (_, idx) => ({
            id: `evt-p2f-${idx + 1}`,
            title: `Acara ${idx + 1}`,
            dateISO: "2027-09-18",
            dayName: "Sabtu",
            times: [{ label: "Sesi", value: `${8 + idx}:00 WIB` }],
            venue: `Hall Utama ${idx + 1}`,
            address: `Jl. Merdeka No. ${idx + 10}, Jakarta`,
            mapsUrl: "https://maps.google.com",
            rsvpEnabled: true,
          })),
        },
      };
    }
    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          items: Array.from({ length: galleryCount }, (_, idx) => ({
            id: `gal-p2f-${idx + 1}`,
            src: `/images/gallery-${(idx % 3) + 1}.jpg`,
            alt: `Foto galeri ${idx + 1}`,
            aspect: (idx % 3 === 0 ? "tall" : idx % 3 === 1 ? "wide" : "square") as
              | "tall"
              | "square"
              | "wide",
          })),
        },
      };
    }
    if (options?.hideGame && section.type === "catch_the_love") {
      return { ...section, visible: false };
    }
    if (options?.hideStory && section.type === "story") {
      return { ...section, visible: false };
    }
    return section;
  });

  if (options?.hideMaker) {
    delete doc.maker;
  } else {
    doc.maker = { name: "KalaNikah Studio", url: "https://kalanikah.test" };
  }

  return doc;
}

describe("Phase 2F — Universal Template Completeness", () => {
  it("registers 15 active templates and 4 archived v1 versions (19 total)", () => {
    const entries = Object.values(TEMPLATE_VERSION_ENTRIES);
    const activeEntries = entries.filter((e) => e.status === "active");
    const archivedEntries = entries.filter((e) => e.status === "archived");

    expect(TEMPLATE_DESIGN_SYSTEM_LIST.length).toBe(15);
    expect(entries.length).toBe(19);
    expect(activeEntries.length).toBe(15);
    expect(archivedEntries.length).toBe(4);

    for (const key of ARCHIVED_V1_KEYS) {
      expect(TEMPLATE_VERSION_ENTRIES[key]?.status, `${key} must remain archived`).toBe(
        "archived"
      );
    }
  });

  it("wires all 15 platform component overrides and strictly scoped CSS across all 19 versions", () => {
    for (const [key, entry] of Object.entries(TEMPLATE_VERSION_ENTRIES)) {
      const ds = entry.designSystem;
      const overrides = entry.components;
      for (const compKey of REQUIRED_COMPONENT_KEYS) {
        expect(
          typeof overrides?.[compKey],
          `${key} missing component override: ${compKey}`
        ).toBe("function");
      }
      expect(
        assertCssIsStrictlyScoped(ds.baseCss, ds.namespace).violations,
        `${key} baseCss scoping violations`
      ).toEqual([]);
      expect(
        assertCssIsStrictlyScoped(ds.responsiveCss, ds.namespace).violations,
        `${key} responsiveCss scoping violations`
      ).toEqual([]);
    }
  });

  it("renders FloatingBar with universal nav trigger in BOTH preview (contained) and published modes for all 15 active templates", () => {
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const doc = buildDocWithEventsAndGallery(tpl.id, 3, 4);

      const previewHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: doc,
            renderMode: "preview",
            skipOpening: true,
            containedInFrame: true,
          })
        )
      );

      expect(previewHtml, `${tpl.id} preview FloatingBar toolbar`).toContain('role="toolbar"');
      expect(previewHtml, `${tpl.id} preview nav trigger`).toContain(
        'data-kn-floating-nav-trigger="true"'
      );
      expect(previewHtml, `${tpl.id} preview contained marker`).toContain(
        'data-inv-contained="true"'
      );
      expect(previewHtml, `${tpl.id} preview maker branding`).toContain("KalaNikah Studio");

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

      expect(publishedHtml, `${tpl.id} published FloatingBar toolbar`).toContain(
        'role="toolbar"'
      );
      expect(publishedHtml, `${tpl.id} published nav trigger`).toContain(
        'data-kn-floating-nav-trigger="true"'
      );
    }
  });

  it("handles multiple events (1, 3, 5), dynamic gallery (0, 1, 5), hidden sections, and absent maker cleanly across all 15 active templates", () => {
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const minimalDoc = buildDocWithEventsAndGallery(tpl.id, 1, 0, {
        hideGame: true,
        hideStory: true,
        hideMaker: true,
      });
      const minimalHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: minimalDoc,
            renderMode: "preview",
            skipOpening: true,
            containedInFrame: true,
          })
        )
      );
      expect(minimalHtml, `${tpl.id} minimal render has toolbar`).toContain('role="toolbar"');
      expect(minimalHtml, `${tpl.id} omits hidden game button`).not.toContain(
        'aria-label="Ke permainan'
      );
      expect(minimalHtml, `${tpl.id} omits maker when undefined`).not.toContain(
        "KalaNikah Studio"
      );

      const fullDoc = buildDocWithEventsAndGallery(tpl.id, 5, 5);
      const fullHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: fullDoc,
            renderMode: "published",
            skipOpening: true,
          })
        )
      );
      expect(fullHtml, `${tpl.id} renders 5th event`).toContain("Acara 5");
      expect(fullHtml, `${tpl.id} renders 5th gallery item`).toContain("Foto galeri 5");
    }
  });

  it("preserves exact version pinning for all 4 archived v1 templates and never silently upgrades them to v2", () => {
    for (const key of ARCHIVED_V1_KEYS) {
      const [templateId, version] = key.split("@");
      const doc = buildDocWithEventsAndGallery(templateId, 3, 2);
      doc.template = { ...doc.template, id: templateId, version };

      const resolved = resolveTemplateVersion(doc);
      expect(resolved.ok, `${key} resolves cleanly`).toBe(true);
      if (resolved.ok) {
        expect(resolved.resolvedVersion, `${key} keeps pinned version`).toBe(version);
        expect(resolved.isArchivedVersion, `${key} reports archived status`).toBe(true);
        expect(resolved.resolutionSource, `${key} resolves via pinned-version`).toBe(
          "pinned-version"
        );
      }

      const html = renderToStaticMarkup(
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
      expect(html, `${key} published FloatingBar renders`).toContain('role="toolbar"');
      expect(html, `${key} renders multiple events`).toContain("Acara 3");
    }
  });

  it("includes all 12 canonical visible sections, photoBooth, and floatingBar in every TEMPLATE_CATALOG preview document", () => {
    const expectedSectionTypes = [
      "quote",
      "couple",
      "countdown",
      "events",
      "image_break",
      "story",
      "gallery",
      "rsvp",
      "wishes",
      "catch_the_love",
      "digital_gift",
      "closing",
    ];

    const expectedDomIds = [
      "quote",
      "couple",
      "countdown",
      "events",
      "image-break",
      "story",
      "gallery",
      "rsvp",
      "wishes",
      "game",
      "gift",
      "closing",
    ];

    expect(TEMPLATE_CATALOG).toHaveLength(15);
    for (const item of TEMPLATE_CATALOG) {
      expect(item.document.features.photoBooth, `${item.slug} photoBooth enabled`).toBe(true);
      expect(item.document.features.floatingBar, `${item.slug} floatingBar enabled`).toBe(true);

      const visibleTypes = item.document.sections
        .filter((s) => s.visible)
        .map((s) => s.type);

      for (const requiredType of expectedSectionTypes) {
        expect(visibleTypes, `${item.slug} missing visible ${requiredType}`).toContain(
          requiredType
        );
      }

      const previewHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: item.document,
            renderMode: "preview",
            skipOpening: true,
            isPreview: true,
          })
        )
      );

      for (const domId of expectedDomIds) {
        expect(previewHtml, `${item.slug} preview HTML missing id="${domId}"`).toContain(
          `id="${domId}"`
        );
      }
      expect(previewHtml, `${item.slug} preview missing FloatingBar nav trigger`).toContain(
        'data-kn-floating-nav-trigger="true"'
      );
      expect(previewHtml, `${item.slug} preview missing PhotoBooth button`).toMatch(
        /PhotoBooth|Photo Booth/i
      );
    }
  });
});
