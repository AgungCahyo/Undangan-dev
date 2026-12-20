import { describe, expect, it } from "vitest";
import {
  COALESCE_WINDOW_MS,
  MAX_HISTORY_STEPS,
  canRedo,
  canUndo,
  commitEditorHistory,
  createEditorHistory,
  redoEditorHistory,
  resetEditorHistory,
  undoEditorHistory,
} from "./history";
import {
  addDocumentSection,
  clearSectionResponsiveOverrides,
  clearSectionStyleKey,
  deleteDocumentSection,
  duplicateDocumentSection,
  getNextSelectedIdAfterDelete,
  getSectionDisplaySubtitle,
  moveDocumentSectionByOffset,
  reorderDocumentSections,
  resetDocumentSectionStyle,
  toggleDocumentSectionLock,
  toggleDocumentSectionVisibility,
  updateSectionHiddenOn,
  updateSectionStyle,
} from "./document-ops";
import {
  buildDocumentSectionStylesheet,
  buildMediaStyleCss,
  getStyleOverrideKeys,
  isSectionHiddenOnViewport,
  resolveEffectiveSectionStyle,
} from "@/src/modules/invitations/styles";
import {
  TEMPLATE_KEYS,
  buildStarterInvitationDocument,
} from "@/src/modules/invitations/starter";
import {
  validateInvitationDocument,
  type InvitationSectionType,
} from "@/src/modules/invitations/schema";

const ALL_SECTION_TYPES: readonly InvitationSectionType[] = [
  "couple",
  "quote",
  "events",
  "countdown",
  "image_break",
  "story",
  "gallery",
  "rsvp",
  "wishes",
  "catch_the_love",
  "digital_gift",
  "closing",
];

function makeTestDoc() {
  return buildStarterInvitationDocument({
    starterKey: TEMPLATE_KEYS[0],
    title: "Test Undangan",
    brideName: "Nadia",
    groomName: "Dimas",
    weddingDate: "2026-10-18",
  });
}

describe("editor history", () => {
  it("supports undo, redo, branch future clearing, and reset", () => {
    let state = createEditorHistory({ count: 0 });
    expect(canUndo(state)).toBe(false);
    expect(canRedo(state)).toBe(false);

    state = commitEditorHistory(state, { count: 1 }, { now: 1000 });
    state = commitEditorHistory(state, { count: 2 }, { now: 2000 });
    expect(state.present.count).toBe(2);
    expect(canUndo(state)).toBe(true);

    state = undoEditorHistory(state);
    expect(state.present.count).toBe(1);
    expect(canRedo(state)).toBe(true);

    state = redoEditorHistory(state);
    expect(state.present.count).toBe(2);
    expect(canRedo(state)).toBe(false);

    state = undoEditorHistory(state);
    state = commitEditorHistory(state, { count: 99 }, { now: 3000 });
    expect(canRedo(state)).toBe(false);
    expect(state.present.count).toBe(99);

    state = resetEditorHistory({ count: 500 });
    expect(state.past).toHaveLength(0);
    expect(state.future).toHaveLength(0);
    expect(state.present.count).toBe(500);
  });

  it("coalesces repeated edits with the same coalesceKey within 650ms window", () => {
    let state = createEditorHistory({ text: "a" });
    state = commitEditorHistory(state, { text: "ab" }, { coalesceKey: "title", now: 1000 });
    expect(state.past).toHaveLength(1);

    state = commitEditorHistory(
      state,
      { text: "abc" },
      { coalesceKey: "title", now: 1000 + COALESCE_WINDOW_MS - 100 }
    );
    expect(state.past).toHaveLength(1);
    expect(state.present.text).toBe("abc");

    // Outside sliding window pushes a new undo frame
    state = commitEditorHistory(
      state,
      { text: "abcd" },
      { coalesceKey: "title", now: 1000 + COALESCE_WINDOW_MS * 2 }
    );
    expect(state.past).toHaveLength(2);
    expect(state.present.text).toBe("abcd");
  });

  it("caps past stack at MAX_HISTORY_STEPS (50)", () => {
    let state = createEditorHistory({ step: 0 });
    for (let i = 1; i <= MAX_HISTORY_STEPS + 12; i++) {
      state = commitEditorHistory(state, { step: i }, { now: i * 1000 });
    }
    expect(state.past).toHaveLength(MAX_HISTORY_STEPS);
    expect(state.present.step).toBe(MAX_HISTORY_STEPS + 12);
    expect(state.past[0]?.step).toBe(12);
  });
});

describe("editor document ops", () => {
  it("reorders, moves by offset, toggles visibility, duplicates, and deletes safely", () => {
    const doc = makeTestDoc();
    const firstId = doc.sections[0]!.id;
    const secondId = doc.sections[1]!.id;

    const reordered = reorderDocumentSections(doc, firstId, secondId);
    expect(reordered.sections[0]!.id).toBe(secondId);
    expect(reordered.sections[1]!.id).toBe(firstId);
    expect(doc.sections[0]!.id).toBe(firstId);

    const movedBack = moveDocumentSectionByOffset(reordered, firstId, -1);
    expect(movedBack.sections[0]!.id).toBe(firstId);

    const hidden = toggleDocumentSectionVisibility(doc, firstId);
    expect(hidden.sections[0]!.visible).toBe(!doc.sections[0]!.visible);

    const duped = duplicateDocumentSection(doc, firstId);
    expect(duped.createdId).toBeTruthy();
    expect(duped.document.sections).toHaveLength(doc.sections.length + 1);
    expect(validateInvitationDocument(duped.document).ok).toBe(true);

    const afterDelete = deleteDocumentSection(duped.document, duped.createdId!);
    expect(afterDelete.sections).toHaveLength(doc.sections.length);

    // Enforces minimum 1 remaining section
    const singleSectionDoc = { ...doc, sections: [doc.sections[0]!] };
    const stillOne = deleteDocumentSection(singleSectionDoc, singleSectionDoc.sections[0]!.id);
    expect(stillOne.sections).toHaveLength(1);
  });

  it("adds every section type and produces a schema-valid InvitationDocumentV1", () => {
    let doc = makeTestDoc();
    for (const type of ALL_SECTION_TYPES) {
      const result = addDocumentSection(doc, type, doc.sections[0]?.id);
      expect(result.createdId, `Failed adding section type ${type}`).toBeTruthy();
      const validated = validateInvitationDocument(result.document);
      expect(validated.ok, `Invalid doc after adding ${type}: ${validated.ok ? "" : validated.errors.join("; ")}`).toBe(
        true
      );
      doc = result.document;
    }
  });

  it("protects locked sections when respectLock is true and unlocks duplicated copies", () => {
    const doc = makeTestDoc();
    const targetId = doc.sections[0]!.id;
    const secondId = doc.sections[1]!.id;

    const lockedDoc = toggleDocumentSectionLock(doc, targetId);
    expect(lockedDoc.sections[0]!.locked).toBe(true);
    expect(validateInvitationDocument(lockedDoc).ok).toBe(true);

    expect(deleteDocumentSection(lockedDoc, targetId, { respectLock: true }).sections).toHaveLength(
      lockedDoc.sections.length
    );
    expect(
      reorderDocumentSections(lockedDoc, targetId, secondId, { respectLock: true }).sections[0]!.id
    ).toBe(targetId);
    expect(
      moveDocumentSectionByOffset(lockedDoc, targetId, 1, { respectLock: true }).sections[0]!.id
    ).toBe(targetId);

    const duped = duplicateDocumentSection(lockedDoc, targetId);
    expect(duped.createdId).toBeTruthy();
    const dupedSection = duped.document.sections.find((s) => s.id === duped.createdId);
    expect(dupedSection?.locked).toBe(false);
  });

  it("regenerates unique nested item IDs when duplicating events/story/gallery/gift sections", () => {
    const doc = makeTestDoc();
    const eventsSection = doc.sections.find((s) => s.type === "events");
    expect(eventsSection).toBeTruthy();

    const duped = duplicateDocumentSection(doc, eventsSection!.id);
    const copy = duped.document.sections.find((s) => s.id === duped.createdId);
    expect(copy?.type).toBe("events");
    if (eventsSection?.type === "events" && copy?.type === "events") {
      expect(copy.props.items[0]!.id).not.toBe(eventsSection.props.items[0]!.id);
    }
  });

  it("selects adjacent section after deletion and generates descriptive layer subtitles", () => {
    const doc = makeTestDoc();
    const first = doc.sections[0]!;
    const second = doc.sections[1]!;
    expect(getNextSelectedIdAfterDelete(doc.sections, first.id)).toBe(second.id);
    expect(getNextSelectedIdAfterDelete(doc.sections, second.id)).toBe(doc.sections[2]!.id);
    expect(typeof getSectionDisplaySubtitle(first)).toBe("string");
  });
});

describe("section styling, responsive overrides, and stylesheet builder", () => {
  it("cascades desktop -> tablet -> mobile overrides and resets cleanly", () => {
    const baseDoc = makeTestDoc();
    const secId = baseDoc.sections[0]!.id;

    let doc = updateSectionStyle(
      baseDoc,
      secId,
      { paddingTop: 120, textAlign: "center", backgroundColor: "#fdf6ec" },
      "desktop"
    );
    doc = updateSectionStyle(doc, secId, { paddingTop: 80 }, "tablet");
    doc = updateSectionStyle(doc, secId, { paddingTop: 40, fontSize: 15 }, "mobile");
    doc = updateSectionHiddenOn(doc, secId, "mobile", true);

    expect(validateInvitationDocument(doc).ok).toBe(true);

    const sec = doc.sections[0]!;
    expect(resolveEffectiveSectionStyle(sec, "desktop").paddingTop).toBe(120);
    expect(resolveEffectiveSectionStyle(sec, "tablet").paddingTop).toBe(80);
    expect(resolveEffectiveSectionStyle(sec, "tablet").textAlign).toBe("center");
    expect(resolveEffectiveSectionStyle(sec, "mobile").paddingTop).toBe(40);
    expect(resolveEffectiveSectionStyle(sec, "mobile").fontSize).toBe(15);
    expect(getStyleOverrideKeys(sec, "tablet")).toEqual(["paddingTop"]);
    expect(isSectionHiddenOnViewport(sec, "desktop")).toBe(false);
    expect(isSectionHiddenOnViewport(sec, "mobile")).toBe(true);

    const clearedKey = clearSectionStyleKey(doc, secId, "fontSize", "mobile");
    expect(clearedKey.sections[0]!.responsive?.mobile?.fontSize).toBeUndefined();

    const clearedMobile = clearSectionResponsiveOverrides(clearedKey, secId, "mobile");
    expect(clearedMobile.sections[0]!.responsive?.mobile).toBeUndefined();
    expect(resolveEffectiveSectionStyle(clearedMobile.sections[0]!, "mobile").paddingTop).toBe(80);

    const reset = resetDocumentSectionStyle(clearedMobile, secId);
    expect(reset.sections[0]!.style).toBeUndefined();
    expect(reset.sections[0]!.responsive).toBeUndefined();
  });

  it("emits @media rules in public mode and resolved styles in editor preview mode", () => {
    const baseDoc = makeTestDoc();
    const secId = baseDoc.sections[0]!.id;
    let doc = updateSectionStyle(baseDoc, secId, { backgroundColor: "#112233" }, "desktop");
    doc = updateSectionStyle(doc, secId, { paddingTop: 64 }, "tablet");
    doc = updateSectionStyle(doc, secId, { paddingTop: 32 }, "mobile");

    const publicCss = buildDocumentSectionStylesheet(doc, {
      scopeId: "test-scope",
      mode: "public",
    });
    expect(publicCss).toContain('[data-inv-scope="test-scope"]');
    expect(publicCss).toContain("background-color: #112233");
    expect(publicCss).toContain("@media (max-width: 1024px)");
    expect(publicCss).toContain("@media (max-width: 640px)");

    const editorMobileCss = buildDocumentSectionStylesheet(doc, {
      scopeId: "test-scope",
      mode: "editor",
      previewViewport: "mobile",
    });
    expect(editorMobileCss).not.toContain("@media");
    expect(editorMobileCss).toContain("padding-top: 32px !important");
    expect(editorMobileCss).toContain("background-color: #112233");
  });

  it("rejects unsafe color and gradient injection payloads at schema boundary", () => {
    const baseDoc = makeTestDoc();
    const badColorDoc = structuredClone(baseDoc);
    badColorDoc.sections[0]!.style = { backgroundColor: "red; } body { display: none" };
    expect(validateInvitationDocument(badColorDoc).ok).toBe(false);

    const badGradDoc = structuredClone(baseDoc);
    badGradDoc.sections[0]!.style = {
      backgroundGradient: "linear-gradient(red, url(javascript:alert(1)))",
    };
    expect(validateInvitationDocument(badGradDoc).ok).toBe(false);
  });

  it("builds media CSS properties cleanly for crop, focal point, aspect ratio, and filters", () => {
    const css = buildMediaStyleCss({
      objectFit: "contain",
      objectPosition: "30% 70%",
      aspectRatio: "16/9",
      borderRadius: 16,
      brightness: 1.1,
      contrast: 1.05,
    });
    expect(css.hasAspectOverride).toBe(true);
    expect(css.imgStyle.objectFit).toBe("contain");
    expect(css.imgStyle.objectPosition).toBe("30% 70%");
    expect(css.imgStyle.filter).toBe("brightness(1.1) contrast(1.05)");
    expect(css.containerStyle.aspectRatio).toBe("16 / 9");
    expect(css.containerStyle.borderRadius).toBe("16px");
  });
});

