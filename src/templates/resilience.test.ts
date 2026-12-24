import { createElement } from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  applyTemplateToDocument,
} from "./registry";
import { assertCssIsStrictlyScoped } from "./types";
import { TEMPLATE_MOTION_PRESETS } from "./shared/motion-presets";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { ThemeProvider } from "@/src/hooks/useTheme";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";

describe("Template overhaul data resilience & hygiene", () => {
  it("exports 14 distinct compositor-safe motion presets", () => {
    const personalities = Object.keys(TEMPLATE_MOTION_PRESETS);
    expect(personalities.length).toBe(14);

    const signatures = new Set<string>();
    for (const key of personalities) {
      const preset =
        TEMPLATE_MOTION_PRESETS[key as keyof typeof TEMPLATE_MOTION_PRESETS];
      expect(preset.duration).toBeGreaterThan(0.2);
      expect(preset.duration).toBeLessThanOrEqual(1.2);
      expect(preset.scaleFrom).toBeGreaterThanOrEqual(0.95);
      expect(preset.scaleFrom).toBeLessThanOrEqual(1);
      const sig = `${preset.duration}|${preset.yOffset}|${preset.scaleFrom}|${preset.ease.join(",")}`;
      expect(signatures.has(sig), `Duplicate motion curve on ${key}`).toBe(false);
      signatures.add(sig);
    }
  });

  it("removes DEMO font references and enforces complete typography roles across all 7 templates", () => {
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const configPath = resolve(
        process.cwd(),
        `src/templates/${tpl.id}/template.config.ts`
      );
      const stylesPath = resolve(
        process.cwd(),
        `src/templates/${tpl.id}/styles.ts`
      );
      const configContent = readFileSync(configPath, "utf8");
      const stylesContent = readFileSync(stylesPath, "utf8");

      expect(configContent, `SymphonieCalligraphy in ${tpl.id} config`).not.toContain(
        "SymphonieCalligraphy"
      );
      expect(stylesContent, `SymphonieCalligraphy in ${tpl.id} styles`).not.toContain(
        "SymphonieCalligraphy"
      );

      expect(tpl.typography.namesFontStack?.length ?? 0).toBeGreaterThan(5);
      expect(tpl.typography.namesLineHeight?.length ?? 0).toBeGreaterThan(1);
      expect(tpl.typography.bodyLineHeight?.length ?? 0).toBeGreaterThan(1);

      expect(assertCssIsStrictlyScoped(tpl.baseCss, tpl.namespace).violations).toEqual([]);
      expect(assertCssIsStrictlyScoped(tpl.responsiveCss, tpl.namespace).violations).toEqual([]);
    }

    const botanicalSectionsA = readFileSync(
      resolve(
        process.cwd(),
        "src/templates/botanical-sage/components/BotanicalSectionsA.tsx"
      ),
      "utf8"
    );
    expect(botanicalSectionsA).toContain("useGuestEvents");
  });

  it("assigns distinct display font pairings across all 7 templates", () => {
    const pairings = new Set<string>();
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const pair = `${tpl.typography.displayFontName}|${tpl.typography.bodyFontName}|${tpl.typography.namesFontStack}`;
      expect(pairings.has(pair), `Duplicate font pairing on ${tpl.id}: ${pair}`).toBe(false);
      pairings.add(pair);
    }
    expect(pairings.size).toBe(14);
  });

  it("renders long Indonesian names, special characters, custom events, and zero wireframe clutter across all 7 templates", () => {
    const longBride = "Raden Ajeng Siti Khadijah Élodie";
    const longGroom = "Muhammad Alexander O'Connor Prasetyo";
    const longGuest = "Dr. H. Bambang Soedirman & Keluarga Besar di Jakarta Selatan";

    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const baseDoc = structuredClone(
        applyTemplateToDocument(nadiaDimasDocument, tpl.id, {
          syncThemePalette: true,
        })
      );
      baseDoc.couple = {
        ...baseDoc.couple,
        bride: {
          ...baseDoc.couple.bride,
          shortName: longBride,
          fullName: `${longBride}, S.Psi., M.Sc.`,
        },
        groom: {
          ...baseDoc.couple.groom,
          shortName: longGroom,
          fullName: `${longGroom}, S.T., M.B.A.`,
        },
      };
      baseDoc.sections = baseDoc.sections.map((section) => {
        if (section.type === "events") {
          return {
            ...section,
            props: {
              ...section.props,
              items: [
                {
                  id: "evt-1",
                  title: "Pemberkatan & Doa Bersama",
                  dateISO: "2027-08-14",
                  dayName: "Sabtu",
                  times: [{ label: "Sesi Pagi", value: "08:00 – 10:00 WIB" }],
                  venue: "Gedung Serbaguna Taman Anggrek Lantai 3",
                  address: "Jl. Jenderal Sudirman Kav. 52–53\nJakarta Selatan 12190",
                  mapsUrl: "",
                  rsvpEnabled: true,
                },
                {
                  id: "evt-2",
                  title: "Jamuan Makan Malam",
                  dateISO: "2027-08-14",
                  dayName: "Sabtu",
                  times: [{ label: "Malam", value: "19:00 – 22:00 WIB" }],
                  venue: "Ballroom Senayan",
                  address: "Jl. Asia Afrika No. 8",
                  mapsUrl: "https://maps.google.com/?q=Senayan",
                  rsvpEnabled: true,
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
        return section;
      });

      const coverHtml = renderToStaticMarkup(
        createElement(DocumentRenderer, {
          document: baseDoc,
          invitationSlug: "stress-test",
          guestName: longGuest,
          renderMode: "preview",
          isPreview: true,
          applyDocumentTheme: true,
        })
      );

      const sectionsHtml = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: baseDoc,
            invitationSlug: "stress-test",
            guestName: longGuest,
            renderMode: "published",
            mode: "public",
            skipOpening: true,
            applyDocumentTheme: true,
          })
        )
      );

      const combined = coverHtml + sectionsHtml;
      expect(combined).toContain(longBride);
      expect(combined).toContain("Pemberkatan &amp; Doa Bersama");
      expect(combined).toContain("Jamuan Makan Malam");
      expect(combined).not.toContain("Invalid Date");
      expect(combined).not.toContain("NaN");
      expect(combined).not.toContain("00 / COVER");
      expect(combined).not.toContain("// Modern Grid");
      expect(combined).not.toContain("[ QUOTE ]");
      expect(combined).not.toContain("[ CAPTION ]");
      expect(sectionsHtml).not.toMatch(/<(?:button|figure|div)[^>]*data-kn-hero="true"/);
      if (tpl.id === "coastal-navy") {
        expect(coverHtml).not.toContain("Formal Gala Reception");
      }
    }
  });

  it("handles single-word names and empty gallery without crashes or stale Agung & Tika copy", () => {
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const minimalDoc = structuredClone(
        applyTemplateToDocument(nadiaDimasDocument, tpl.id, {
          syncThemePalette: true,
        })
      );
      minimalDoc.couple = {
        ...minimalDoc.couple,
        bride: { ...minimalDoc.couple.bride, shortName: "Rara", fullName: "Rara", parents: [] },
        groom: { ...minimalDoc.couple.groom, shortName: "Bima", fullName: "Bima", parents: [] },
      };
      minimalDoc.sections = minimalDoc.sections.map((section) => {
        if (section.type === "gallery") {
          return { ...section, props: { ...section.props, items: [] } };
        }
        return section;
      });

      const html = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          null,
          createElement(DocumentRenderer, {
            document: minimalDoc,
            invitationSlug: "rara-bima",
            renderMode: "editor",
            mode: "editor",
            skipOpening: true,
            applyDocumentTheme: true,
          })
        )
      );

      expect(html).toContain("Rara");
      expect(html).toContain("Bima");
      expect(html).not.toContain("<audio");
      expect(html).not.toContain("Agung");
      expect(html).not.toContain("Tika");
      expect(html).not.toContain('src=""');
    }
  });
});
