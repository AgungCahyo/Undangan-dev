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
  deleteDocumentSection,
  duplicateDocumentSection,
  moveDocumentSectionByOffset,
  reorderDocumentSections,
  toggleDocumentSectionVisibility,
} from "./document-ops";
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
});
