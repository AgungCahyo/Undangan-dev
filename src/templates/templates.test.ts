import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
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
import { shouldUseUnoptimizedImage } from "./shared/hooks";
import {
  buildStarterInvitationDocument,
  TEMPLATE_CATALOG,
} from "@/src/modules/invitations/starter";
import { validateInvitationDocument } from "@/src/modules/invitations/schema";
import { buildDocumentSectionStylesheet } from "@/src/modules/invitations/styles";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { ThemeProvider } from "@/src/hooks/useTheme";
import { Opening } from "@/src/components/Opening";
import { Couple } from "@/src/components/Couple";
import { Quote } from "@/src/components/Quote";
import { EventDetails } from "@/src/components/EventDetails";
import { Countdown } from "@/src/components/Countdown";
import { ImageBreak } from "@/src/components/ImageBreak";
import { Story } from "@/src/components/Story";
import { Gallery } from "@/src/components/Gallery";
import { RSVP } from "@/src/components/RSVP";
import { Wishes } from "@/src/components/Wishes";
import { DigitalGift } from "@/src/components/DigitalGift";
import { Closing } from "@/src/components/Closing";
import { Footer } from "@/src/components/Footer";
import { FloatingMusicWidget } from "@/src/components/FloatingMusicWidget";
import { FloatingBar } from "@/src/components/FloatingBar";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";

describe("Independent template design systems", () => {
  it("registers all 15 catalog templates with unique IDs, namespaces, capabilities, and distinct archetypes", () => {
    expect(TEMPLATE_DESIGN_SYSTEM_LIST.length).toBe(15);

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
      expect(ds.capabilities?.identitySummary.length).toBeGreaterThan(10);
      expect(ds.capabilities?.coverLayouts.length).toBe(3);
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
    expect(publicCss).toContain("botanical-sage@2.0.0");
    expect(publicCss).toContain(".kn-tpl-botanical-sage-v2");
    expect(publicCss).toContain("@media (max-width: 640px)");
    expect(publicCss).not.toContain(".kn-tpl-coastal-navy");
    expect(publicCss).not.toContain(".kn-tpl-classic-burgundy");

    const editorDesktopCss = buildTemplateStylesheet(botanical, {
      mode: "editor",
      renderMode: "editor",
      previewViewport: "desktop",
    });
    expect(editorDesktopCss).toContain(botanical.baseCss);
    expect(editorDesktopCss).toContain('[data-inv-render-mode="editor"]');
    expect(editorDesktopCss).not.toContain('@media (max-width: 640px)');

    const editorMobileCss = buildTemplateStylesheet(botanical, {
      mode: "editor",
      renderMode: "editor",
      previewViewport: "mobile",
    });
    expect(editorMobileCss).toContain('[data-inv-viewport="mobile"]');

    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const tplEditorCss = buildTemplateStylesheet(tpl, {
        mode: "editor",
        renderMode: "editor",
        previewViewport: "desktop",
      });
      expect(tplEditorCss).toContain(`.${tpl.namespace}[data-inv-render-mode="editor"]`);
      expect(tplEditorCss).toContain("animation: none !important");
    }
  });

  it("resolves template design systems cleanly for explicit, legacy, and unknown docs", () => {
    expect(
      resolveTemplateDesignSystem({
        template: { id: "coastal-navy", version: "1.0.0" },
        theme: { name: "gold", allowGuestThemeSwitch: false },
      }).id
    ).toBe("coastal-navy");

    expect(
      resolveTemplateDesignSystem({
        template: undefined,
        theme: { name: "burgundy", allowGuestThemeSwitch: false },
      }).id
    ).toBe("classic-burgundy");

    expect(
      resolveTemplateDesignSystem({
        template: { id: "removed-future-template", version: "9.0.0" },
        theme: { name: "champagne", allowGuestThemeSwitch: false },
      }).id
    ).toBe("editorial-gold");
  });

  it("provides 15 independent React components per template with zero shared references or legacy reuse", () => {
    const legacySlots = {
      opening: Opening,
      couple: Couple,
      quote: Quote,
      events: EventDetails,
      countdown: Countdown,
      imageBreak: ImageBreak,
      story: Story,
      gallery: Gallery,
      rsvp: RSVP,
      wishes: Wishes,
      digitalGift: DigitalGift,
      closing: Closing,
      footer: Footer,
      musicWidget: FloatingMusicWidget,
      floatingBar: FloatingBar,
    } as const;

    const slotNames = Object.keys(legacySlots) as (keyof typeof legacySlots)[];
    const templateIds = TEMPLATE_DESIGN_SYSTEM_LIST.map((t) => t.id);

    for (const slot of slotNames) {
      const seenForSlot = new Set<unknown>();
      for (const id of templateIds) {
        const comp = getTemplateComponentOverrides(id)[slot];
        expect(comp, `Missing ${slot} in ${id}`).toBeTypeOf("function");
        expect(
          comp,
          `Template ${id}.${slot} must not reuse legacy Agung & Tika component`
        ).not.toBe(legacySlots[slot]);
        expect(
          seenForSlot.has(comp),
          `Duplicate component reference for ${slot} on ${id}`
        ).toBe(false);
        seenForSlot.add(comp);
      }
      expect(seenForSlot.size).toBe(15);
    }
  });

  it("renders identical canonical document differently across all 7 templates via DocumentRenderer", () => {
    const bodyHtmlByTemplate = new Map<string, string>();

    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const doc = applyTemplateToDocument(nadiaDimasDocument, tpl.id, {
        syncThemePalette: true,
      });

      const bodyHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: doc,
            invitationSlug: "nadia-dimas",
            renderMode: "editor",
            mode: "editor",
            skipOpening: true,
            applyDocumentTheme: true,
          })
        )
      );

      expect(bodyHtml).toContain(`data-kn-template="${tpl.id}"`);
      expect(bodyHtml).toContain('data-inv-editor-floating-layer="true"');
      expect(bodyHtml).not.toContain("<audio");
      expect(bodyHtml).toContain("Nadia");
      expect(bodyHtml).toContain("Dimas");
      bodyHtmlByTemplate.set(tpl.id, bodyHtml);
    }

    // Verify all 7 produce distinct component DOM markers and floating chrome
    expect(bodyHtmlByTemplate.get("botanical-sage")).toContain('data-kn-role="botanical-couple-grid"');
    expect(bodyHtmlByTemplate.get("botanical-sage")).toContain('data-kn-template-component="botanical-floating-bar"');
    expect(bodyHtmlByTemplate.get("editorial-gold")).toContain('data-kn-role="editorial-plate"');
    expect(bodyHtmlByTemplate.get("editorial-gold")).toContain('data-kn-template-component="editorial-floating-bar"');
    expect(bodyHtmlByTemplate.get("minimal-ivory")).toContain('data-kn-role="modern-couple-grid"');
    expect(bodyHtmlByTemplate.get("minimal-ivory")).toContain('data-kn-template-component="minimal-floating-bar"');
    expect(bodyHtmlByTemplate.get("rose-terracotta")).toContain('data-kn-role="romantic-couple-grid"');
    expect(bodyHtmlByTemplate.get("rose-terracotta")).toContain('data-kn-template-component="rose-floating-bar"');
    expect(bodyHtmlByTemplate.get("coastal-navy")).toContain('data-kn-role="gala-couple-grid"');
    expect(bodyHtmlByTemplate.get("coastal-navy")).toContain('data-kn-template-component="coastal-floating-bar"');
    expect(bodyHtmlByTemplate.get("classic-burgundy")).toContain('data-kn-role="luxury-couple-grid"');
    expect(bodyHtmlByTemplate.get("classic-burgundy")).toContain('data-kn-template-component="burgundy-floating-bar"');
    expect(bodyHtmlByTemplate.get("classic-signature")).toContain('data-kn-role="signature-couple-grid"');
    expect(bodyHtmlByTemplate.get("classic-signature")).toContain('data-kn-template-component="signature-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-heritage")).toContain('data-kn-role="heritage-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-heritage")).toContain('data-kn-template-component="heritage-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-magazine")).toContain('data-kn-role="magazine-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-magazine")).toContain('data-kn-template-component="magazine-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-garden")).toContain('data-kn-role="garden-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-garden")).toContain('data-kn-template-component="garden-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-riviera")).toContain('data-kn-role="riviera-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-riviera")).toContain('data-kn-template-component="riviera-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-letter")).toContain('data-kn-role="letter-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-letter")).toContain('data-kn-template-component="letter-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-atelier")).toContain('data-kn-role="atelier-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-atelier")).toContain('data-kn-template-component="atelier-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-noir")).toContain('data-kn-role="noir-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-noir")).toContain('data-kn-template-component="noir-floating-bar"');
    expect(bodyHtmlByTemplate.get("the-celebration")).toContain('data-kn-role="celebration-couple-grid"');
    expect(bodyHtmlByTemplate.get("the-celebration")).toContain('data-kn-template-component="celebration-floating-bar"');
  });

  it("switches template design systems without losing user content, music, photos, or Visual Studio overrides", () => {
    const customDoc = structuredClone(nadiaDimasDocument);
    customDoc.couple.displayPair = "Laras & Bima";
    customDoc.cover.image = "/images/custom-cover.jpg";
    customDoc.audio = {
      src: "/audio/wedding3.mp3",
      sourceType: "library",
      libraryTrackId: "wedding-3",
      title: "Melodi Senja",
      artist: "KalaNikah Ensemble",
      autoplayOnOpen: true,
      loop: true,
      volume: 0.6,
      startAtSec: 12,
      playerPosition: "bottom-right",
      playerStyle: "editorial-card",
    };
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
    expect(switched.cover.image).toBe("/images/custom-cover.jpg");
    expect(switched.audio?.src).toBe("/audio/wedding3.mp3");
    expect(switched.audio?.title).toBe("Melodi Senja");
    expect(switched.audio?.startAtSec).toBe(12);
    expect(switched.sections[0]?.style?.backgroundColor).toBe("#112233");
    expect(switched.sections[0]?.style?.paddingTop).toBe(96);
    expect(switched.sections[0]?.responsive?.mobile?.paddingTop).toBe(40);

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

  it("detects unoptimized image sources safely for data URIs and external URLs", () => {
    expect(shouldUseUnoptimizedImage("data:image/png;base64,AAA")).toBe(true);
    expect(shouldUseUnoptimizedImage("blob:https://example.com/123")).toBe(true);
    expect(shouldUseUnoptimizedImage("https://images.unsplash.com/photo-1")).toBe(true);
    expect(shouldUseUnoptimizedImage("https://abc.supabase.co/storage/v1/object/public/x.jpg")).toBe(false);
    expect(shouldUseUnoptimizedImage("/images/couple-1.jpg")).toBe(false);
    expect(shouldUseUnoptimizedImage("/uploads/custom.jpg")).toBe(true);
  });

  it("preserves preview-vs-production parity for contained mobile/tablet viewports across all 7 templates", () => {
    const docWithOverlay = structuredClone(nadiaDimasDocument);
    docWithOverlay.sections[1] = {
      ...docWithOverlay.sections[1]!,
      style: {
        paddingTop: 72,
      },
      responsive: {
        mobile: {
          paddingTop: 32,
        },
        tablet: {
          paddingTop: 48,
        },
        hiddenOn: {
          mobile: true,
        },
      },
    };

    const mobileOverrideCss = buildDocumentSectionStylesheet(docWithOverlay, {
      scopeId: "simMobile",
      mode: "public",
      previewViewport: "mobile",
    });
    expect(mobileOverrideCss).toContain(
      '[data-inv-scope="simMobile"][data-inv-viewport="mobile"]'
    );
    expect(mobileOverrideCss).toContain("padding-top: 32px !important");
    expect(mobileOverrideCss).toContain("display: none !important");

    const tabletOverrideCss = buildDocumentSectionStylesheet(docWithOverlay, {
      scopeId: "simTablet",
      mode: "public",
      previewViewport: "tablet",
    });
    expect(tabletOverrideCss).toContain(
      '[data-inv-scope="simTablet"][data-inv-viewport="tablet"]'
    );
    expect(tabletOverrideCss).toContain("padding-top: 48px !important");

    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const tplDoc = applyTemplateToDocument(nadiaDimasDocument, tpl.id, {
        syncThemePalette: true,
      });

      const containedPreviewHtml = renderToStaticMarkup(
        createElement(DocumentRenderer, {
          document: tplDoc,
          invitationSlug: "nadia-dimas",
          renderMode: "preview",
          isPreview: true,
          previewViewport: "mobile",
          containedInFrame: true,
          applyDocumentTheme: true,
        })
      );

      const publishedHtml = renderToStaticMarkup(
        createElement(DocumentRenderer, {
          document: tplDoc,
          invitationSlug: "nadia-dimas",
          renderMode: "published",
          applyDocumentTheme: true,
        })
      );

      expect(containedPreviewHtml).toContain(`data-kn-template="${tpl.id}"`);
      expect(containedPreviewHtml).toContain('data-inv-viewport="mobile"');
      expect(containedPreviewHtml).toContain('data-inv-contained="true"');
      expect(containedPreviewHtml).toContain('data-inv-render-mode="preview"');
      expect(containedPreviewHtml).not.toContain('data-inv-cover-editor="true"');
      expect(containedPreviewHtml).not.toContain("data-editor-quickbar");

      expect(publishedHtml).toContain(`data-kn-template="${tpl.id}"`);
      expect(publishedHtml).toContain('data-inv-render-mode="published"');
      expect(publishedHtml).not.toContain('data-inv-contained="true"');
    }
  });

  it("handles dynamic events, short monogram names, multiple bank/ewallet accounts, custom images, and empty states across all 7 templates", () => {
    const dynamicDoc = structuredClone(nadiaDimasDocument);
    dynamicDoc.couple.bride = {
      ...dynamicDoc.couple.bride,
      name: "Al",
      displayName: "Al",
      fullName: "Al",
      monogramInitial: "",
      parents: [],
      socialLinks: { instagram: "" },
      photo: "https://images.unsplash.com/photo-1519741497674-611481863552",
    };
    dynamicDoc.couple.groom = {
      ...dynamicDoc.couple.groom,
      name: "Bo",
      displayName: "Bo",
      fullName: "Bo",
      monogramInitial: "",
      parents: [],
      socialLinks: undefined,
      photo: "https://images.unsplash.com/photo-1519741497674-611481863552",
    };
    dynamicDoc.cover.image = "https://images.unsplash.com/photo-1519741497674-611481863552";
    dynamicDoc.cover.showMonogram = true;

    dynamicDoc.sections = dynamicDoc.sections.map((section) => {
      if (section.type === "events") {
        return {
          ...section,
          props: {
            ...section.props,
            items: [
              {
                id: "ev-1",
                title: "Pemberkatan",
                dateISO: "2026-12-20",
                dayName: "Minggu",
                times: [{ label: "Pagi", value: "08:00 WIB" }],
                venue: "Chapel A",
                address: "Jl. Mawar 1",
                mapsUrl: "https://maps.google.com/?q=Chapel+A",
                rsvpEnabled: true,
              },
              {
                id: "ev-2",
                title: "Resepsi Siang",
                dateISO: "2026-12-20",
                dayName: "Minggu",
                times: [{ label: "Siang", value: "11:00 WIB" }],
                venue: "Hall B",
                address: "Jl. Mawar 2",
                mapsUrl: "",
                rsvpEnabled: true,
              },
              {
                id: "ev-3",
                title: "After Party",
                dateISO: "2026-12-20",
                dayName: "Minggu",
                times: [],
                venue: "Rooftop C",
                address: "",
                mapsUrl: "",
                rsvpEnabled: false,
              },
              {
                id: "ev-4",
                title: "Sesi Foto Keluarga",
                dateISO: "2026-12-20",
                dayName: "Minggu",
                times: [{ label: "Sore", value: "16:30 WIB" }],
                venue: "Garden D",
                address: "Jl. Mawar 4",
                mapsUrl: "",
                rsvpEnabled: false,
              },
            ],
          },
        };
      }
      if (section.type === "gallery") {
        return {
          ...section,
          props: {
            ...section.props,
            items: [
              { id: "g1", src: "https://images.unsplash.com/photo-1", alt: "Foto Satu", aspect: "tall" as const },
              { id: "g2", src: "https://images.unsplash.com/photo-2", alt: "Foto Dua", aspect: "square" as const },
            ],
          },
        };
      }
      if (section.type === "closing") {
        return {
          ...section,
          props: {
            ...section.props,
            familyNote: "",
          },
        };
      }
      return section;
    });

    dynamicDoc.sections.push({
      id: "gift-nd",
      type: "digital_gift",
      visible: true,
      props: {
        sectionLabel: "Hadiah Digital",
        note: "Terima kasih atas perhatian Anda.",
        revealedSubtitle: "Silakan pilih rekening di bawah.",
        methods: [
          { id: "b1", owner: "groom", type: "bank", label: "Bank Mandiri", accountNumber: "900111222", accountHolder: "Bo" },
          { id: "b2", owner: "groom", type: "bank", label: "Bank BNI", accountNumber: "800333444", accountHolder: "Bo" },
          { id: "e1", owner: "groom", type: "ewallet", label: "GoPay", accountNumber: "0812999888", accountHolder: "Bo" },
        ],
      },
    });

    const emptyDoc = structuredClone(dynamicDoc);
    emptyDoc.sections = emptyDoc.sections.map((section) => {
      if (section.type === "events") {
        return { ...section, props: { ...section.props, items: [] } };
      }
      if (section.type === "story") {
        return { ...section, props: { ...section.props, items: [] } };
      }
      if (section.type === "gallery") {
        return { ...section, props: { ...section.props, items: [] } };
      }
      if (section.type === "digital_gift") {
        return { ...section, props: { ...section.props, methods: [] } };
      }
      if (section.type === "quote") {
        return { ...section, props: { ...section.props, text: "", translation: "", reference: "" } };
      }
      return section;
    });

    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const tplDynamic = applyTemplateToDocument(dynamicDoc, tpl.id, { syncThemePalette: true });
      // Render cover first to assert AB monogram fix and external URL unoptimized image rendering
      const coverHtml = renderToStaticMarkup(
        createElement(DocumentRenderer, {
          document: tplDynamic,
          invitationSlug: "nadia-dimas",
          renderMode: "preview",
          isPreview: true,
          applyDocumentTheme: true,
        })
      );
      expect(coverHtml).toContain("AB");
      expect(coverHtml).toContain("https://images.unsplash.com/photo-1519741497674-611481863552");

      // Render sections (skipOpening + editor mode reveals Gift immediately)
      const sectionsHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: tplDynamic,
            invitationSlug: "nadia-dimas",
            renderMode: "editor",
            mode: "editor",
            skipOpening: true,
            applyDocumentTheme: true,
          })
        )
      );
      expect(sectionsHtml).toContain("Pemberkatan");
      expect(sectionsHtml).toContain("Resepsi Siang");
      expect(sectionsHtml).toContain("After Party");
      expect(sectionsHtml).toContain("Sesi Foto Keluarga");
      // All 3 gift methods for groom auto-selected & rendered dynamically
      expect(sectionsHtml).toContain("900111222");
      expect(sectionsHtml).toContain("800333444");
      expect(sectionsHtml).toContain("0812999888");
      // Gallery with 2 items should NOT trigger 3+ lead hero span on rendered photo buttons
      expect(sectionsHtml).not.toMatch(/<button[^>]*data-kn-hero="true"/);

      // Render completely empty optional arrays cleanly
      const tplEmpty = applyTemplateToDocument(emptyDoc, tpl.id, { syncThemePalette: true });
      const emptyHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: tplEmpty,
            invitationSlug: "nadia-dimas",
            renderMode: "editor",
            mode: "editor",
            skipOpening: true,
            applyDocumentTheme: true,
          })
        )
      );
      expect(emptyHtml).toContain(`data-kn-template="${tpl.id}"`);
    }
  });

  it("renders completely clean blank starter drafts across all 7 templates without NaN, Invalid Date, empty img src, or demo leakage", () => {
    const forbiddenDemoStrings = ["Nadia", "Dimas", "Ardian", "Kirana", "0000000001"];

    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const cleanBlank = buildStarterInvitationDocument({
        starterKey: tpl.id,
        title: "",
      });

      const coverHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: cleanBlank,
            invitationSlug: "draft-kosong",
            renderMode: "preview",
            isPreview: true,
            containedInFrame: true,
            applyDocumentTheme: true,
          })
        )
      );

      const bodyHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: cleanBlank,
            invitationSlug: "draft-kosong",
            renderMode: "preview",
            isPreview: true,
            skipOpening: true,
            containedInFrame: true,
            applyDocumentTheme: true,
          })
        )
      );

      for (const html of [coverHtml, bodyHtml]) {
        expect(html).toContain(`data-kn-template="${tpl.id}"`);
        expect(html).not.toContain('src=""');
        expect(html).not.toContain("Invalid Date");
        expect(html).not.toContain("NaN");
        for (const demo of forbiddenDemoStrings) {
          expect(html, `Demo string "${demo}" leaked into ${tpl.id}`).not.toContain(demo);
        }
      }

      // Partially filled draft (only couple nickname + partial event without venue/date)
      const partial = buildStarterInvitationDocument({
        starterKey: tpl.id,
        title: "Draft Rina",
        brideName: "Rina",
      });
      const partialHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: partial,
            invitationSlug: "draft-rina",
            renderMode: "editor",
            mode: "editor",
            skipOpening: true,
            applyDocumentTheme: true,
          })
        )
      );
      expect(partialHtml).toContain("Rina");
      expect(partialHtml).not.toContain('src=""');
      expect(partialHtml).not.toContain("Invalid Date");
      expect(partialHtml).not.toContain("NaN");
    }
  });
});
