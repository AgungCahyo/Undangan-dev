import { describe, expect, it } from "vitest";
import { invitation } from "@/src/data/invitation";
import {
  INVITATION_SCHEMA_VERSION,
  validateInvitationDocument,
} from "./schema";
import { getCoupleMonogram, getPersonShortName, getVisibleSections } from "./derive";
import {
  InMemoryInvitationRepository,
  createSeededInvitationRepository,
} from "./repository";
import { agungTikaDocument } from "./seeds/agung-tika";
import { nadiaDimasDocument } from "./seeds/nadia-dimas";
import { hasSectionDefinition, REGISTERED_SECTION_TYPES } from "./registry";
import {
  buildStarterInvitationDocument,
  INVITATION_SLUG_RE,
  STARTER_TEMPLATES,
} from "./starter";
import { safeRedirectPath } from "@/src/lib/safe-redirect";

describe("InvitationDocumentV1 schema & seeds", () => {
  it("validates seeded Agung & Ayu document faithfully against legacy data", () => {
    const res = validateInvitationDocument(agungTikaDocument);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.document.schemaVersion).toBe(INVITATION_SCHEMA_VERSION);
    expect(res.document.couple.groom.name).toBe(invitation.couple.groom.name);
    expect(res.document.couple.bride.name).toBe(invitation.couple.bride.name);
    expect(res.document.wedding.date).toBe(invitation.wedding.date);
    expect(res.document.cover.image).toBe(invitation.cover.image);
    expect(res.document.sections.length).toBe(12);
  });

  it("validates independent Nadia & Dimas document with distinct theme and order", () => {
    const res = validateInvitationDocument(nadiaDimasDocument);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.document.theme.name).toBe("sage");
    expect(res.document.theme.allowGuestThemeSwitch).toBe(false);
    expect(res.document.couple.displayPair).toBe("Nadia & Dimas");
    expect(res.document.sections[0]?.type).toBe("quote");
    expect(res.document.features.photoBooth).toBe(false);
  });

  it("rejects wrong schemaVersion, invalid theme, duplicate section IDs, and unsafe URLs", () => {
    const badVersion = { ...nadiaDimasDocument, schemaVersion: 2 };
    expect(validateInvitationDocument(badVersion).ok).toBe(false);

    const badTheme = {
      ...nadiaDimasDocument,
      theme: { ...nadiaDimasDocument.theme, name: "neon-purple" },
    };
    expect(validateInvitationDocument(badTheme).ok).toBe(false);

    const dupIds = {
      ...nadiaDimasDocument,
      sections: [
        nadiaDimasDocument.sections[0],
        { ...nadiaDimasDocument.sections[1], id: nadiaDimasDocument.sections[0].id },
      ],
    };
    const dupRes = validateInvitationDocument(dupIds);
    expect(dupRes.ok).toBe(false);
    if (!dupRes.ok) {
      expect(dupRes.errors.some((e) => e.includes("duplikat"))).toBe(true);
    }

    const unsafeCover = {
      ...nadiaDimasDocument,
      cover: { ...nadiaDimasDocument.cover, image: "javascript:alert(1)" },
    };
    expect(validateInvitationDocument(unsafeCover).ok).toBe(false);

    const protocolRelativeCover = {
      ...nadiaDimasDocument,
      cover: { ...nadiaDimasDocument.cover, image: "//evil.example/cover.jpg" },
    };
    expect(validateInvitationDocument(protocolRelativeCover).ok).toBe(false);
  });

  it("rejects invalid date format and unknown IANA timezone", () => {
    const badDate = {
      ...nadiaDimasDocument,
      wedding: { ...nadiaDimasDocument.wedding, date: "14-02-2027" },
    };
    expect(validateInvitationDocument(badDate).ok).toBe(false);

    const badTz = {
      ...nadiaDimasDocument,
      wedding: { ...nadiaDimasDocument.wedding, timezone: "Mars/Olympus_Mons" },
    };
    expect(validateInvitationDocument(badTz).ok).toBe(false);
  });
});

describe("derive helpers & component registry", () => {
  it("computes monograms and short names safely without brittle string offsets", () => {
    expect(
      getCoupleMonogram(agungTikaDocument.couple.bride, agungTikaDocument.couple.groom)
    ).toBe("TA");
    expect(
      getCoupleMonogram(nadiaDimasDocument.couple.bride, nadiaDimasDocument.couple.groom)
    ).toBe("ND");
    expect(getPersonShortName(nadiaDimasDocument.couple.bride)).toBe("Nadia");
  });

  it("registers every section type used in both seeded documents", () => {
    expect(REGISTERED_SECTION_TYPES.length).toBe(12);
    for (const sec of [...agungTikaDocument.sections, ...nadiaDimasDocument.sections]) {
      expect(hasSectionDefinition(sec.type)).toBe(true);
    }
    expect(hasSectionDefinition("non_existent_widget")).toBe(false);
  });

  it("filters hidden sections cleanly", () => {
    const modified = {
      ...nadiaDimasDocument,
      sections: nadiaDimasDocument.sections.map((s, idx) =>
        idx === 0 ? { ...s, visible: false } : s
      ),
    };
    expect(getVisibleSections(modified).length).toBe(nadiaDimasDocument.sections.length - 1);
  });
});

describe("InMemoryInvitationRepository (draft/published separation & versioning)", () => {
  it("seeds both agung-tika and nadia-dimas as published invitations", () => {
    const repo = createSeededInvitationRepository();
    expect(repo.listSlugs()).toEqual(["agung-tika", "nadia-dimas"]);
    expect(repo.getPublishedDocument("agung-tika")?.couple.displayPair).toBe("Agung & Tika");
    expect(repo.getPublishedDocument("nadia-dimas")?.couple.displayPair).toBe("Nadia & Dimas");
    expect(repo.getPublishedDocument("unknown-slug")).toBeNull();
  });

  it("never exposes unpublished drafts through getPublishedDocument", () => {
    const repo = new InMemoryInvitationRepository();
    const created = repo.createDraft("new-couple", nadiaDimasDocument, { actor: "owner-1" });
    expect(created.ok).toBe(true);
    expect(repo.getPublishedDocument("new-couple")).toBeNull();
    expect(repo.getDraftDocument("new-couple")).not.toBeNull();
  });

  it("keeps published snapshot unchanged when draft is edited and supports revert", () => {
    const repo = new InMemoryInvitationRepository([
      { slug: "demo", document: nadiaDimasDocument, publishImmediately: true },
    ]);

    const publishedBefore = repo.getPublishedDocument("demo");
    expect(publishedBefore?.meta.title).toBe("Nadia & Dimas Wedding");

    const updatedDraft = structuredClone(nadiaDimasDocument);
    updatedDraft.meta.title = "Nadia & Dimas — Draft Baru";

    const saveRes = repo.saveDraft("demo", updatedDraft, {
      actor: "editor-1",
      expectedDraftVersion: 1,
    });
    expect(saveRes.ok).toBe(true);

    // Draft updated, published remains untouched
    expect(repo.getDraftDocument("demo")?.meta.title).toBe("Nadia & Dimas — Draft Baru");
    expect(repo.getPublishedDocument("demo")?.meta.title).toBe("Nadia & Dimas Wedding");

    // Stale optimistic lock rejected
    const staleRes = repo.saveDraft("demo", updatedDraft, { expectedDraftVersion: 1 });
    expect(staleRes.ok).toBe(false);
    if (!staleRes.ok) expect(staleRes.code).toBe("CONFLICT");

    // Revert draft back to v1 keeps published untouched
    const revertRes = repo.revertDraftToRevision("demo", 1);
    expect(revertRes.ok).toBe(true);
    expect(repo.getDraftDocument("demo")?.meta.title).toBe("Nadia & Dimas Wedding");
    expect(repo.getPublishedDocument("demo")?.meta.title).toBe("Nadia & Dimas Wedding");

    // Publishing promotes draft into published v2
    const updatedAgain = structuredClone(nadiaDimasDocument);
    updatedAgain.meta.title = "Nadia & Dimas — Published v2";
    expect(repo.saveDraft("demo", updatedAgain).ok).toBe(true);
    const pubRes = repo.publishDraft("demo", { actor: "owner-1" });
    expect(pubRes.ok).toBe(true);
    if (pubRes.ok) {
      expect(pubRes.data.publishedVersion).toBe(2);
      expect(repo.getPublishedDocument("demo")?.meta.title).toBe("Nadia & Dimas — Published v2");
    }
  });

  it("defensively clones returned documents so external mutation cannot corrupt state", () => {
    const repo = createSeededInvitationRepository();
    const doc = repo.getPublishedDocument("nadia-dimas");
    expect(doc).not.toBeNull();
    if (!doc) return;

    doc.meta.title = "MUTATED EXTERNALLY";
    expect(repo.getPublishedDocument("nadia-dimas")?.meta.title).toBe("Nadia & Dimas Wedding");
  });
});

describe("Starter templates & auth redirect safety", () => {
  it("clones each starter into a valid independent InvitationDocumentV1", () => {
    for (const tpl of STARTER_TEMPLATES) {
      const built = buildStarterInvitationDocument({
        starterKey: tpl.key,
        title: "Rina & Bagas Wedding",
        brideName: "Rina",
        groomName: "Bagas",
        weddingDate: "2027-06-20",
      });
      const res = validateInvitationDocument(built);
      expect(res.ok).toBe(true);
      expect(built.meta.title).toBe("Rina & Bagas Wedding");
      expect(built.couple.displayPair).toBe("Rina & Bagas");
      expect(built.couple.bride.monogramInitial).toBe("R");
      expect(built.couple.groom.monogramInitial).toBe("B");
      expect(built.wedding.date).toBe("2027-06-20");
    }
  });

  it("enforces migration 016 slug constraints", () => {
    expect(INVITATION_SLUG_RE.test("rina-bagas")).toBe(true);
    expect(INVITATION_SLUG_RE.test("a")).toBe(false);
    expect(INVITATION_SLUG_RE.test("-bad-slug")).toBe(false);
    expect(INVITATION_SLUG_RE.test("Rina-Bagas")).toBe(false);
  });

  it("sanitizes post-login redirects to prevent open redirects", () => {
    expect(safeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/dashboard/123?tab=couple")).toBe("/dashboard/123?tab=couple");
    expect(safeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(safeRedirectPath(undefined)).toBe("/dashboard");
  });
});
