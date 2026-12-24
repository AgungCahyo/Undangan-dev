import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  getTemplateComponentOverrides,
} from "./registry";
import {
  buildStarterInvitationDocument,
  TEMPLATE_CATALOG,
} from "@/src/modules/invitations/starter";
import {
  validateInvitationDocument,
  type EventsLayoutVariant,
  type GalleryLayoutVariant,
  type InvitationDocumentV1,
  type StoryLayoutVariant,
} from "@/src/modules/invitations/schema";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { InvitationRuntimeProvider } from "@/src/context/InvitationRuntimeContext";
import { ThemeProvider } from "@/src/hooks/useTheme";
import { CATCH_LOVE_THEMES, resolveCatchLoveTheme } from "@/src/lib/catch-love-themes";

const CORE_SECTION_TYPES = [
  "quote",
  "couple",
  "story",
  "events",
  "gallery",
  "digital_gift",
  "rsvp",
  "wishes",
  "closing",
] as const;

function renderWithRuntime(
  element: React.ReactElement,
  renderMode: "editor" | "preview" | "published" = "published"
) {
  return renderToStaticMarkup(
    createElement(
      ThemeProvider,
      null,
      createElement(
        InvitationRuntimeProvider,
        {
          invitationSlug: "uji-paritas",
          isPreview: renderMode !== "published",
          renderMode,
        } as React.ComponentProps<typeof InvitationRuntimeProvider>,
        element
      )
    )
  );
}

describe("Template component completeness & parity", () => {
  it("includes every core invitation section in all 12 catalog preview documents", () => {
    expect(TEMPLATE_CATALOG).toHaveLength(12);

    for (const item of TEMPLATE_CATALOG) {
      const validation = validateInvitationDocument(item.document);
      expect(
        validation.ok,
        `${item.key} catalog doc invalid: ${validation.ok ? "" : validation.errors.join("; ")}`
      ).toBe(true);

      const types = new Set(item.document.sections.map((s) => s.type));
      for (const requiredType of CORE_SECTION_TYPES) {
        expect(
          types.has(requiredType),
          `${item.key} catalog doc missing core section "${requiredType}"`
        ).toBe(true);
      }

      const closingIdx = item.document.sections.findIndex((s) => s.type === "closing");
      const wishesIdx = item.document.sections.findIndex((s) => s.type === "wishes");
      const giftIdx = item.document.sections.findIndex((s) => s.type === "digital_gift");
      expect(wishesIdx, `${item.key} wishes should appear before closing`).toBeLessThan(closingIdx);
      expect(giftIdx, `${item.key} digital_gift should appear before closing`).toBeLessThan(closingIdx);
    }
  });

  it("preserves all core sections in buildStarterInvitationDocument without leaking demo content", () => {
    for (const item of TEMPLATE_CATALOG) {
      const starter = buildStarterInvitationDocument({
        starterKey: item.key,
        title: "Pernikahan Rani & Bima",
        brideName: "Rani Permata",
        groomName: "Bima Arya",
        weddingDate: "2027-08-17",
      });

      const validation = validateInvitationDocument(starter);
      expect(
        validation.ok,
        `${item.key} starter doc invalid: ${validation.ok ? "" : validation.errors.join("; ")}`
      ).toBe(true);

      const types = new Set(starter.sections.map((s) => s.type));
      for (const requiredType of CORE_SECTION_TYPES) {
        expect(
          types.has(requiredType),
          `${item.key} starter doc missing core section "${requiredType}"`
        ).toBe(true);
      }

      const json = JSON.stringify(starter);
      expect(json).not.toContain("Agung");
      expect(json).not.toContain("Tika");
      expect(json).not.toContain("Nadia");
      expect(json).not.toContain("Dimas");
    }
  });

  it("renders backdropImage and backdropPosition on both Quote and Story across all 7 templates", () => {
    const quoteBackdropUrl = "https://example.com/assets/quote-backdrop.jpg";
    const storyBackdropUrl = "https://example.com/assets/story-backdrop.jpg";

    for (const ds of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const comps = getTemplateComponentOverrides(ds.id);

      const quoteHtml = renderWithRuntime(
        createElement(comps.quote, {
          text: "QS. Ar-Rum",
          translation: "Terjemahan contoh",
          reference: "Ar-Rum: 21",
          backdropImage: quoteBackdropUrl,
          backdropPosition: "center 30%",
        })
      );
      expect(quoteHtml, `${ds.id} Quote missing backdropImage`).toContain(quoteBackdropUrl);

      const storyHtml = renderWithRuntime(
        createElement(comps.story, {
          sectionLabel: "Perjalanan Kami",
          backdropImage: storyBackdropUrl,
          backdropPosition: "center 40%",
          items: [
            { id: "s1", date: "2024", title: "Awal", description: "Pertemuan pertama." },
          ],
        })
      );
      expect(storyHtml, `${ds.id} Story missing backdropImage`).toContain(storyBackdropUrl);
    }
  });

  it("supports all 3 layoutVariant options on EventDetails, Story, and Gallery across all 7 templates", () => {
    const eventVariants: EventsLayoutVariant[] = ["cards", "timeline", "minimal"];
    const storyVariants: StoryLayoutVariant[] = ["timeline", "stacked", "alternating"];
    const galleryVariants: GalleryLayoutVariant[] = ["grid", "masonry", "carousel"];

    const sampleEvents = [
      {
        id: "ev-1",
        title: "Akad Nikah",
        dateISO: "2027-08-17",
        dayName: "Selasa",
        times: [{ label: "Pagi", value: "08:00 WIB" }],
        venue: "Gedung Serbaguna",
        address: "Jl. Merdeka No. 1",
        mapsUrl: "https://maps.google.com/?q=-6.2,106.8",
      },
      {
        id: "ev-2",
        title: "Ngunduh Mantu",
        dateISO: "2027-08-18",
        dayName: "Rabu",
        times: [{ label: "Siang", value: "11:00 WIB" }],
        venue: "Balai Budaya",
        address: "Jl. Pahlawan No. 2",
        mapsUrl: "https://maps.google.com/?q=-6.3,106.9",
      },
    ];

    const sampleStory = [
      { id: "st-1", date: "2022", title: "Pertemuan", description: "Berkenalan di kampus." },
      { id: "st-2", date: "2024", title: "Lamaran", description: "Keluarga bersatu." },
    ];

    const sampleGallery = [
      { id: "g1", src: "/images/gallery-1.jpg", alt: "Foto 1" },
      { id: "g2", src: "/images/gallery-2.jpg", alt: "Foto 2" },
      { id: "g3", src: "/images/gallery-3.jpg", alt: "Foto 3" },
    ];

    for (const ds of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const comps = getTemplateComponentOverrides(ds.id);

      const eventOutputs = eventVariants.map((variant) =>
        renderWithRuntime(
          createElement(comps.events, {
            sectionLabel: "Rangkaian Acara",
            layoutVariant: variant,
            items: sampleEvents,
          })
        )
      );
      expect(
        new Set(eventOutputs).size,
        `${ds.id} EventDetails should render distinct markup for cards/timeline/minimal`
      ).toBe(3);

      const storyOutputs = storyVariants.map((variant) =>
        renderWithRuntime(
          createElement(comps.story, {
            sectionLabel: "Kisah Kami",
            layoutVariant: variant,
            items: sampleStory,
          })
        )
      );
      expect(
        new Set(storyOutputs).size,
        `${ds.id} Story should render distinct markup for timeline/stacked/alternating`
      ).toBe(3);

      const galleryOutputs = galleryVariants.map((variant) =>
        renderWithRuntime(
          createElement(comps.gallery, {
            sectionLabel: "Galeri",
            layoutVariant: variant,
            items: sampleGallery,
          })
        )
      );
      expect(
        new Set(galleryOutputs).size,
        `${ds.id} Gallery should render distinct markup for grid/masonry/carousel`
      ).toBe(3);
    }
  });

  it("handles dynamic event counts, gallery sizes, and long couple names gracefully on all 7 templates", () => {
    const extraEvents = [
      {
        id: "ev-a",
        title: "Akad Nikah",
        dateISO: "2027-09-10",
        dayName: "Jumat",
        times: [{ label: "Sesi", value: "08:00 WIB" }],
        venue: "Masjid Raya",
        address: "Jl. Utama 1",
        mapsUrl: "https://maps.google.com/?q=1,1",
      },
      {
        id: "ev-b",
        title: "Resepsi Malam",
        dateISO: "2027-09-10",
        dayName: "Jumat",
        times: [{ label: "Malam", value: "19:00 WIB" }],
        venue: "Grand Ballroom",
        address: "Jl. Utama 2",
        mapsUrl: "https://maps.google.com/?q=2,2",
      },
      {
        id: "ev-c",
        title: "Ngunduh Mantu",
        dateISO: "2027-09-12",
        dayName: "Minggu",
        times: [{ label: "Siang", value: "11:00 WIB" }],
        venue: "Pendopo Keluarga",
        address: "Jl. Utama 3",
        mapsUrl: "https://maps.google.com/?q=3,3",
      },
    ];

    for (const ds of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const comps = getTemplateComponentOverrides(ds.id);

      const singleHtml = renderWithRuntime(
        createElement(comps.events, {
          items: [extraEvents[0]],
        })
      );
      expect(singleHtml).toContain("Akad Nikah");

      const multiHtml = renderWithRuntime(
        createElement(comps.events, {
          items: extraEvents,
        })
      );
      expect(multiHtml).toContain("Akad Nikah");
      expect(multiHtml).toContain("Resepsi Malam");
      expect(multiHtml).toContain("Ngunduh Mantu");

      for (const count of [0, 1, 2, 5]) {
        const items = Array.from({ length: count }, (_, i) => ({
          id: `g-${i}`,
          src: `/images/sample-${i + 1}.jpg`,
          alt: `Foto ${i + 1}`,
        }));
        const html = renderWithRuntime(createElement(comps.gallery, { items }));
        if (count <= 2) {
          expect(html).not.toMatch(/<(?:button|figure|div)[^>]*data-kn-hero="true"/);
        }
      }

      const longBride = "Raden Ajeng Kartika Sari Putri Maharani Kusumaningrum";
      const longGroom = "Muhammad Arya Pratama Putra Wijaya Kusumawardhana";
      const coupleHtml = renderWithRuntime(
        createElement(comps.couple, {
          bride: { name: longBride, photo: "", parents: ["Bapak Hendra Wijaya", "Ibu Sri Lestari"] },
          groom: { name: longGroom, photo: "", parents: ["Bapak Surya Pratama", "Ibu Dewi Kartika"] },
        })
      );
      expect(coupleHtml).toContain(longBride);
      expect(coupleHtml).toContain(longGroom);
    }
  });

  it("renders identical core section IDs in editor, preview, and published modes with no audio in editor", () => {
    const coreIds = ["couple", "events", "gallery", "story", "rsvp", "wishes", "gift"];

    for (const item of TEMPLATE_CATALOG) {
      const doc: InvitationDocumentV1 = {
        ...item.document,
        features: {
          ...item.document.features,
          backgroundMusic: true,
        },
        audio: {
          src: "https://example.com/music.mp3",
          title: "Lagu Pernikahan",
          volume: 0.7,
          startAtSec: 0,
          loop: true,
          autoplayOnOpen: true,
          playerPosition: "bottom-right",
          playerStyle: "minimal",
        },
      };

      const editorHtml = renderWithRuntime(
        createElement(DocumentRenderer, {
          document: doc,
          renderMode: "editor",
          mode: "editor",
          skipOpening: true,
          applyDocumentTheme: true,
        }),
        "editor"
      );
      const previewHtml = renderWithRuntime(
        createElement(DocumentRenderer, {
          document: doc,
          renderMode: "preview",
          mode: "public",
          skipOpening: true,
          applyDocumentTheme: true,
        }),
        "preview"
      );
      const publishedHtml = renderWithRuntime(
        createElement(DocumentRenderer, {
          document: doc,
          renderMode: "published",
          mode: "public",
          skipOpening: true,
          applyDocumentTheme: true,
        }),
        "published"
      );

      for (const id of coreIds) {
        expect(editorHtml, `${item.key} editor missing #${id}`).toContain(`id="${id}"`);
        expect(previewHtml, `${item.key} preview missing #${id}`).toContain(`id="${id}"`);
        expect(publishedHtml, `${item.key} published missing #${id}`).toContain(`id="${id}"`);
      }

      expect(editorHtml, `${item.key} editor should not render <audio>`).not.toContain("<audio");
    }
  });

  it("provides dedicated Catch the Love mini-game themes for all 12 templates", () => {
    expect(Object.keys(CATCH_LOVE_THEMES)).toHaveLength(TEMPLATE_DESIGN_SYSTEM_LIST.length);
    const seenLabels = new Set<string>();
    for (const ds of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const cfg = resolveCatchLoveTheme(ds.id);
      expect(cfg.id).toBe(ds.id);
      expect(cfg.title.length).toBeGreaterThan(2);
      expect(cfg.canvasBg.length).toBeGreaterThan(3);
      seenLabels.add(`${cfg.id}:${cfg.spriteStyle}:${cfg.catcherStyle}`);
    }
    expect(seenLabels.size).toBe(TEMPLATE_DESIGN_SYSTEM_LIST.length);
  });
});
