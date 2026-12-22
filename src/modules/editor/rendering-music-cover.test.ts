import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Opening } from "@/src/components/Opening";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import {
  resolveInvitationRenderMode,
  type InvitationRenderMode,
} from "@/src/context/InvitationRuntimeContext";
import { MusicProvider } from "@/src/context/MusicContext";
import {
  claimActiveAudio,
  getActiveAudioElement,
  releaseActiveAudio,
  stopAllActiveAudio,
} from "@/src/lib/audio-coordinator";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import { agungTikaDocument } from "@/src/modules/invitations/seeds/agung-tika";
import { validateInvitationDocument } from "@/src/modules/invitations/schema";
import {
  TEMPLATE_DESIGN_SYSTEM_LIST,
  applyTemplateToDocument,
  getTemplateComponentOverrides,
} from "@/src/templates/registry";

const MusicProviderForCreateElement = MusicProvider as unknown as ComponentType<{
  audioSrc?: string | null;
  renderMode?: InvitationRenderMode;
  children?: ReactNode;
}>;

describe("Explicit invitation rendering modes", () => {
  it("resolves explicit renderMode first and falls back cleanly for legacy props", () => {
    expect(resolveInvitationRenderMode({ renderMode: "editor" })).toBe("editor");
    expect(resolveInvitationRenderMode({ renderMode: "preview" })).toBe("preview");
    expect(resolveInvitationRenderMode({ renderMode: "published" })).toBe("published");
    expect(resolveInvitationRenderMode({ mode: "editor" })).toBe("editor");
    expect(resolveInvitationRenderMode({ isPreview: true })).toBe("preview");
    expect(resolveInvitationRenderMode({})).toBe("published");
  });

  it("never mounts background <audio> in editor mode while preserving it in preview and published", () => {
    const editorMarkup = renderToStaticMarkup(
      createElement(
        MusicProviderForCreateElement,
        {
          audioSrc: "/audio/wedding3.mp3",
          renderMode: "editor",
        },
        createElement("span", null, "Editor Child")
      )
    );
    expect(editorMarkup).not.toContain("<audio");

    const previewMarkup = renderToStaticMarkup(
      createElement(
        MusicProviderForCreateElement,
        {
          audioSrc: "/audio/wedding3.mp3",
          renderMode: "preview",
        },
        createElement("span", null, "Preview Child")
      )
    );
    expect(previewMarkup).toContain("<audio");
    expect(previewMarkup).toContain("/audio/wedding3.mp3");

    const publishedMarkup = renderToStaticMarkup(
      createElement(
        MusicProviderForCreateElement,
        {
          audioSrc: "/audio/wedding3.mp3",
          renderMode: "published",
        },
        createElement("span", null, "Published Child")
      )
    );
    expect(publishedMarkup).toContain("<audio");
    expect(publishedMarkup).toContain("/audio/wedding3.mp3");
  });

  it("coordinates single active audio instance without overlapping playback", () => {
    stopAllActiveAudio();

    const pauseA = vi.fn();
    const stopCallbackA = vi.fn();
    const audioA = { pause: pauseA, currentTime: 12 } as unknown as HTMLAudioElement;

    const pauseB = vi.fn();
    const stopCallbackB = vi.fn();
    const audioB = { pause: pauseB, currentTime: 5 } as unknown as HTMLAudioElement;

    claimActiveAudio(audioA, stopCallbackA);
    expect(getActiveAudioElement()).toBe(audioA);

    // Claiming B preempts and pauses A
    claimActiveAudio(audioB, stopCallbackB);
    expect(stopCallbackA).toHaveBeenCalledTimes(1);
    expect(pauseA).toHaveBeenCalledTimes(1);
    expect(getActiveAudioElement()).toBe(audioB);

    // Releasing stale A does not disturb active B
    releaseActiveAudio(audioA);
    expect(getActiveAudioElement()).toBe(audioB);

    // Stop all clears B cleanly
    stopAllActiveAudio();
    expect(stopCallbackB).toHaveBeenCalledTimes(1);
    expect(pauseB).toHaveBeenCalledTimes(1);
    expect(getActiveAudioElement()).toBeNull();
  });

  it("renders legacy Opening inline without fixed overlay in editor mode, and fixed overlay in preview/published", () => {
    const coverProps = {
      guestName: "Budi Santoso",
      onEnter: () => {},
      cover: {
        ...nadiaDimasDocument.cover,
        layoutVariant: "centered" as const,
        showMonogram: false,
        showFlourish: false,
        showCornerFrame: false,
        fontFamily: "playfair" as const,
        textColor: "#4a2c2a",
      },
      bride: { name: "Nadia Larasati", displayName: "Nadia", monogramInitial: "N" },
      groom: { name: "Dimas Pratama", displayName: "Dimas", monogramInitial: "D" },
      displayDate: "28 November 2026",
      isSelectedInEditor: true,
    };

    const renderOpening = (renderMode: "editor" | "preview" | "published") =>
      renderToStaticMarkup(
        createElement(
          MusicProviderForCreateElement,
          { audioSrc: "/audio/wedding3.mp3", renderMode },
          createElement(Opening, { ...coverProps, renderMode })
        )
      );

    const editorHtml = renderOpening("editor");
    expect(editorHtml).toContain('data-inv-render-mode="editor"');
    expect(editorHtml).toContain('data-inv-cover-editor="true"');
    expect(editorHtml).toContain('data-inv-cover-layout="centered"');
    expect(editorHtml).toContain("Nadia");
    expect(editorHtml).toContain("Dimas");
    expect(editorHtml).toContain("#4a2c2a");
    expect(editorHtml).not.toContain("fixed inset-0 z-50");
    expect(editorHtml).not.toContain('data-inv-cover-monogram="true"');

    const previewHtml = renderOpening("preview");
    expect(previewHtml).toContain('data-inv-render-mode="preview"');
    expect(previewHtml).toContain("fixed inset-0 z-50");

    const publishedHtml = renderOpening("published");
    expect(publishedHtml).toContain('data-inv-render-mode="published"');
    expect(publishedHtml).toContain("fixed inset-0 z-50");
  });

  it("propagates rendering context through all 6 templates (including all 6 independent Openings) and preserves Agung & Tika compatibility", () => {
    for (const tpl of TEMPLATE_DESIGN_SYSTEM_LIST) {
      const tplOpening = getTemplateComponentOverrides(tpl.id).opening;
      const tplEditorCoverHtml = renderToStaticMarkup(
        createElement(
          MusicProviderForCreateElement,
          { audioSrc: "/audio/wedding3.mp3", renderMode: "editor" },
          createElement(tplOpening, {
            renderMode: "editor",
            onEnter: () => {},
            cover: nadiaDimasDocument.cover,
            bride: nadiaDimasDocument.couple.bride,
            groom: nadiaDimasDocument.couple.groom,
            displayDate: nadiaDimasDocument.wedding.displayDate,
          })
        )
      );
      expect(tplEditorCoverHtml).toContain('data-inv-render-mode="editor"');
      expect(tplEditorCoverHtml).toContain('data-inv-cover-editor="true"');
      expect(tplEditorCoverHtml).not.toContain("<audio");
      expect(tplEditorCoverHtml).not.toContain("fixed inset-0 z-50");

      const doc = applyTemplateToDocument(nadiaDimasDocument, tpl.id, {
        syncThemePalette: true,
      });

      const editorHtml = renderToStaticMarkup(
        createElement(DocumentRenderer, {
          document: doc,
          invitationSlug: "nadia-dimas",
          renderMode: "editor",
          mode: "editor",
          skipOpening: false,
          applyDocumentTheme: true,
        })
      );
      expect(editorHtml).toContain(`kn-tpl-${tpl.id}`);
      expect(editorHtml).toContain('data-inv-render-mode="editor"');
      expect(editorHtml).toContain('data-inv-cover-editor="true"');
      expect(editorHtml).not.toContain("<audio");
      expect(editorHtml).not.toContain("fixed inset-0 z-50");

      const previewHtml = renderToStaticMarkup(
        createElement(DocumentRenderer, {
          document: doc,
          invitationSlug: "nadia-dimas",
          renderMode: "preview",
          isPreview: true,
          applyDocumentTheme: true,
        })
      );
      expect(previewHtml).toContain(`kn-tpl-${tpl.id}`);
      expect(previewHtml).toContain('data-inv-render-mode="preview"');
      expect(previewHtml).toContain("fixed inset-0 z-50");
      expect(previewHtml).toContain("<audio");

      const publishedHtml = renderToStaticMarkup(
        createElement(DocumentRenderer, {
          document: doc,
          invitationSlug: "nadia-dimas",
          renderMode: "published",
          applyDocumentTheme: true,
        })
      );
      expect(publishedHtml).toContain('data-inv-render-mode="published"');
      expect(publishedHtml).toContain("fixed inset-0 z-50");
      expect(publishedHtml).toContain("<audio");
    }

    // Legacy Agung & Tika document compatibility + cover schema backward compatibility
    expect(validateInvitationDocument(agungTikaDocument).ok).toBe(true);
    const legacyPublished = renderToStaticMarkup(
      createElement(DocumentRenderer, {
        document: agungTikaDocument,
        invitationSlug: "agung-tika",
        renderMode: "published",
        applyDocumentTheme: true,
      })
    );
    expect(legacyPublished).toContain("Ardian");
    expect(legacyPublished).toContain("fixed inset-0 z-50");
  });
});
