import { existsSync } from "node:fs";
import path from "node:path";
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
  getTemplateCatalogItem,
  INVITATION_SLUG_RE,
  normalizeInvitationSlug,
  RESERVED_SLUGS,
  STARTER_TEMPLATES,
  TEMPLATE_CATALOG,
  validateInvitationSlug,
} from "./starter";
import { safeRedirectPath } from "@/src/lib/safe-redirect";
import { buildICSContent, getDocumentCalendarEvents } from "@/src/lib/calendar";
import {
  detectAudioMimeFromBytes,
  detectImageMimeFromBytes,
} from "@/src/lib/validation/media";
import {
  applyPlayerPresetToAudio,
  CURATED_MUSIC_LIBRARY,
  filterCuratedMusicTracks,
  MUSIC_CATEGORY_FILTERS,
  resolvePlayerPreset,
} from "./music-library";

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
    ).toBe("KA");
    expect(
      getCoupleMonogram(nadiaDimasDocument.couple.bride, nadiaDimasDocument.couple.groom)
    ).toBe("ND");
    expect(getPersonShortName(nadiaDimasDocument.couple.bride)).toBe("Nadia");
  });

  it("registers every section type used in both seeded documents plus custom section", () => {
    expect(REGISTERED_SECTION_TYPES.length).toBe(13);
    for (const sec of [...agungTikaDocument.sections, ...nadiaDimasDocument.sections]) {
      expect(hasSectionDefinition(sec.type)).toBe(true);
    }
    expect(hasSectionDefinition("custom")).toBe(true);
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
    expect(repo.getPublishedDocument("agung-tika")?.couple.displayPair).toBe("Ardian & Kirana");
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

  it("initializes clean customer drafts with empty user fields across all 7 templates without mutating catalog demos", () => {
    for (const tpl of TEMPLATE_CATALOG) {
      const clean = buildStarterInvitationDocument({
        starterKey: tpl.key,
        title: "",
      });

      expect(validateInvitationDocument(clean).ok).toBe(true);
      expect(clean.cover.image).toBe("");
      expect(clean.couple.displayPair).toBe("");
      expect(clean.couple.bride.fullName).toBe("");
      expect(clean.couple.bride.shortName).toBe("");
      expect(clean.couple.bride.parents).toEqual([]);
      expect(clean.couple.bride.photo).toBe("");
      expect(clean.couple.groom.fullName).toBe("");
      expect(clean.couple.groom.shortName).toBe("");
      expect(clean.couple.groom.parents).toEqual([]);
      expect(clean.couple.groom.photo).toBe("");
      expect(clean.wedding.date).toBe("");
      expect(clean.wedding.displayDate).toBe("");
      expect(clean.features.backgroundMusic).toBe(false);
      expect(clean.audio).toBeUndefined();

      const quote = clean.sections.find((s) => s.type === "quote");
      const events = clean.sections.find((s) => s.type === "events");
      const story = clean.sections.find((s) => s.type === "story");
      const gallery = clean.sections.find((s) => s.type === "gallery");
      const gift = clean.sections.find((s) => s.type === "digital_gift");
      const closing = clean.sections.find((s) => s.type === "closing");

      if (quote?.type === "quote") {
        expect(quote.props.text).toBe("");
        expect(quote.props.translation).toBe("");
      }
      if (events?.type === "events") expect(events.props.items).toEqual([]);
      if (story?.type === "story") expect(story.props.items).toEqual([]);
      if (gallery?.type === "gallery") expect(gallery.props.items).toEqual([]);
      if (gift?.type === "digital_gift") expect(gift.props.methods).toEqual([]);
      if (closing?.type === "closing") {
        expect(closing.props.message).toBe("");
        expect(closing.props.signatureHeading).toBe("");
        expect(closing.props.familyNote).toBe("");
      }

      // Catalog demo fixture itself must stay populated for public preview
      expect(tpl.document.couple.bride.fullName.length).toBeGreaterThan(0);
      expect(tpl.document.cover.image.length).toBeGreaterThan(0);
      expect(getDocumentCalendarEvents(clean)).toEqual([]);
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

  it("generates tenant-scoped iCalendar VEVENTs from any InvitationDocumentV1", () => {
    const events = getDocumentCalendarEvents(nadiaDimasDocument);
    expect(events.length).toBe(1);
    expect(events[0]?.title).toContain("Nadia & Dimas");
    expect(events[0]?.location).toContain("Gedung Serbaguna Taman Anggrek");

    const ics = buildICSContent(events);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("SUMMARY:Pemberkatan & Resepsi — Nadia & Dimas");
    expect(ics).toContain("END:VCALENDAR");

    const noVisibleEvents = {
      ...nadiaDimasDocument,
      sections: nadiaDimasDocument.sections.map((s) =>
        s.type === "events" ? { ...s, visible: false } : s
      ),
    };
    const fallbackEvents = getDocumentCalendarEvents(noVisibleEvents);
    expect(fallbackEvents.length).toBe(1);
    expect(fallbackEvents[0]?.title).toBe("Pernikahan Nadia & Dimas");
  });

  it("validates all 15 curated templates and synchronizes wedding date on fork", () => {
    expect(TEMPLATE_CATALOG.length).toBe(15);
    expect(getTemplateCatalogItem("minimal-ivory")?.theme).toBe("ivory");
    expect(getTemplateCatalogItem("classic-signature")?.category).toBe("classic");
    expect(getTemplateCatalogItem("the-heritage")?.category).toBe("classic");
    expect(getTemplateCatalogItem("the-magazine")?.category).toBe("editorial");
    expect(getTemplateCatalogItem("the-garden")?.category).toBe("botanical");
    expect(getTemplateCatalogItem("the-riviera")?.category).toBe("editorial");
    expect(getTemplateCatalogItem("the-letter")?.category).toBe("classic");
    expect(getTemplateCatalogItem("the-atelier")?.category).toBe("editorial");
    expect(getTemplateCatalogItem("the-noir")?.category).toBe("editorial");
    expect(getTemplateCatalogItem("the-celebration")?.category).toBe("editorial");
    expect(getTemplateCatalogItem("unknown-template")).toBeNull();

    for (const tpl of TEMPLATE_CATALOG) {
      expect(validateInvitationDocument(tpl.document).ok).toBe(true);
    }

    const forked = buildStarterInvitationDocument({
      starterKey: "coastal-navy",
      title: "Sari & Yoga",
      brideName: "Sari",
      groomName: "Yoga",
      weddingDate: "2027-10-10",
    });
    expect(validateInvitationDocument(forked).ok).toBe(true);
    expect(forked.theme.name).toBe("navy");
    expect(forked.wedding.date).toBe("2027-10-10");
    expect(forked.wedding.displayDate).toContain("2027");
    const eventsSec = forked.sections.find((s) => s.type === "events");
    if (eventsSec?.type === "events") {
      expect(eventsSec.props.items[0]?.dateISO).toBe("2027-10-10");
    }
  });

  it("verifies uploaded media image magic bytes and rejects non-image payloads", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const svgText = new TextEncoder().encode("<svg onload=alert(1)></svg>");

    expect(detectImageMimeFromBytes(jpeg)).toBe("image/jpeg");
    expect(detectImageMimeFromBytes(png)).toBe("image/png");
    expect(detectImageMimeFromBytes(webp)).toBe("image/webp");
    expect(detectImageMimeFromBytes(svgText)).toBeNull();
  });

  it("verifies uploaded audio magic bytes and rejects non-audio payloads", () => {
    const mp3Id3 = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
    const mp3Sync = new Uint8Array([0xff, 0xfb, 0x90, 0x64, 0, 0, 0, 0, 0, 0, 0, 0]);
    const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
    const ogg = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0, 0, 0, 0, 0, 0, 0, 0]);
    const m4a = new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]);
    const htmlPayload = new TextEncoder().encode("<script>alert(1)</script>");

    expect(detectAudioMimeFromBytes(mp3Id3)).toBe("audio/mpeg");
    expect(detectAudioMimeFromBytes(mp3Sync)).toBe("audio/mpeg");
    expect(detectAudioMimeFromBytes(wav)).toBe("audio/wav");
    expect(detectAudioMimeFromBytes(ogg)).toBe("audio/ogg");
    expect(detectAudioMimeFromBytes(m4a)).toBe("audio/mp4");
    expect(detectAudioMimeFromBytes(htmlPayload)).toBeNull();
  });

  it("validates custom music configuration and curated music + synced lyrics list", () => {
    expect(CURATED_MUSIC_LIBRARY.length).toBeGreaterThanOrEqual(3);
    const withLyrics = filterCuratedMusicTracks("with-lyrics");
    expect(withLyrics.length).toBeGreaterThanOrEqual(1);
    expect(withLyrics.every((t) => Boolean(t.defaultLyricsSrc))).toBe(true);

    const withMusic = {
      ...nadiaDimasDocument,
      features: { ...nadiaDimasDocument.features, backgroundMusic: true, lyricsRail: true },
      audio: {
        src: "/audio/wedding3.mp3",
        sourceType: "library" as const,
        libraryTrackId: "kalanikah-you-and-me",
        title: "You and Me",
        volume: 0.65,
        startAtSec: 15,
        loop: true,
        autoplayOnOpen: true,
        playerPosition: "bottom-right" as const,
        playerStyle: "editorial-card" as const,
        lyricsSrc: "/lyrics/wedding3.lrc",
      },
    };
    expect(validateInvitationDocument(withMusic).ok).toBe(true);

    const badVolume = {
      ...withMusic,
      audio: { ...withMusic.audio, volume: 2.5 },
    };
    expect(validateInvitationDocument(badVolume).ok).toBe(false);
  });

  it("supports wedding-friendly category filters and visual player presets", () => {
    expect(MUSIC_CATEGORY_FILTERS.map((f) => f.id)).toEqual([
      "all",
      "romantic",
      "classic",
      "instrumental",
      "modern",
      "traditional",
      "with-lyrics",
    ]);

    expect(filterCuratedMusicTracks("all").length).toBe(CURATED_MUSIC_LIBRARY.length);
    expect(filterCuratedMusicTracks("romantic").length).toBeGreaterThanOrEqual(2);
    expect(filterCuratedMusicTracks("classic").length).toBeGreaterThanOrEqual(1);
    expect(filterCuratedMusicTracks("instrumental").length).toBeGreaterThanOrEqual(2);
    expect(filterCuratedMusicTracks("modern").length).toBeGreaterThanOrEqual(1);
    expect(filterCuratedMusicTracks("traditional")).toEqual([]);

    // Default floating-bar maps cleanly to bottom-bar preset
    expect(
      resolvePlayerPreset({ playerStyle: "minimal", playerPosition: "floating-bar" })
    ).toBe("bottom-bar");

    // Selecting Vinyl from bottom-bar automatically docks to bottom-right so it renders
    const vinylApplied = applyPlayerPresetToAudio(
      { playerStyle: "hidden" as const, playerPosition: "floating-bar" as const },
      "vinyl"
    );
    expect(vinylApplied.playerStyle).toBe("vinyl");
    expect(vinylApplied.playerPosition).toBe("bottom-right");
    expect(resolvePlayerPreset(vinylApplied)).toBe("vinyl");

    // Switching from Vinyl at top-right to Editorial Card keeps top-right corner
    const cardApplied = applyPlayerPresetToAudio(
      { playerStyle: "vinyl" as const, playerPosition: "top-right" as const },
      "editorial-card"
    );
    expect(cardApplied.playerStyle).toBe("editorial-card");
    expect(cardApplied.playerPosition).toBe("top-right");
    expect(resolvePlayerPreset(cardApplied)).toBe("editorial-card");

    // Selecting Bottom Player docks inside FloatingBar
    const bottomBarApplied = applyPlayerPresetToAudio(cardApplied, "bottom-bar");
    expect(bottomBarApplied.playerStyle).toBe("hidden");
    expect(bottomBarApplied.playerPosition).toBe("floating-bar");
    expect(resolvePlayerPreset(bottomBarApplied)).toBe("bottom-bar");
  });

  it("normalizes slugs and blocks reserved platform routes", () => {
    expect(normalizeInvitationSlug("  Nadia & Dimas! 2027 ")).toBe("nadia-dimas-2027");
    expect(normalizeInvitationSlug("---Rina__&_Bagas---")).toBe("rina-bagas");
    expect(normalizeInvitationSlug("Ádît & Rîna")).toBe("adit-rina");

    expect(validateInvitationSlug("rina-bagas")).toEqual({ ok: true, slug: "rina-bagas" });
    expect(validateInvitationSlug("admin").ok).toBe(false);
    expect(validateInvitationSlug("dashboard").ok).toBe(false);
    expect(validateInvitationSlug("platform-admin").ok).toBe(false);
    expect(validateInvitationSlug("business").ok).toBe(false);
    expect(validateInvitationSlug("agung-tika").ok).toBe(false);
    expect(validateInvitationSlug("rina--bagas").ok).toBe(false);
    expect(validateInvitationSlug("rina-").ok).toBe(false);
    expect(validateInvitationSlug("a").ok).toBe(false);
    expect(RESERVED_SLUGS.has("api")).toBe(true);
    expect(RESERVED_SLUGS.has("templates")).toBe(true);
  });

  it("ensures each dedicated-couple template renders bride, groom, and og assets from its own folder", () => {
    const dedicatedTemplateIds = [
      "botanical-sage",
      "editorial-gold",
      "minimal-ivory",
      "rose-terracotta",
      "coastal-navy",
      "classic-burgundy",
      "classic-signature",
      "the-heritage",
      "the-magazine",
      "the-garden",
      "the-riviera",
      "the-letter",
      "the-atelier",
      "the-noir",
      "the-celebration",
    ] as const;

    for (const id of dedicatedTemplateIds) {
      const item = getTemplateCatalogItem(id);
      expect(item).not.toBeNull();
      if (!item) continue;

      const doc = item.document;
      const expectedBride = `/assets/wedding/${id}/bride.webp`;
      const expectedGroom = `/assets/wedding/${id}/groom.webp`;
      const expectedOg = `/assets/wedding/social/og-${id}.jpg`;

      expect(doc.couple.bride.photo).toBe(expectedBride);
      expect(doc.couple.groom.photo).toBe(expectedGroom);
      expect(doc.meta.ogImage).toBe(expectedOg);

      expect(existsSync(path.join(process.cwd(), "public", expectedBride))).toBe(true);
      expect(existsSync(path.join(process.cwd(), "public", expectedGroom))).toBe(true);
      expect(existsSync(path.join(process.cwd(), "public", expectedOg))).toBe(true);

      if (id !== "botanical-sage") {
        expect(doc.couple.bride.photo).not.toContain("/assets/wedding/botanical-sage/");
        expect(doc.couple.groom.photo).not.toContain("/assets/wedding/botanical-sage/");
        expect(JSON.stringify(doc.sections)).not.toContain("/assets/wedding/botanical-sage/");
        expect(JSON.stringify(doc.sections)).not.toContain("/images/templates/botanical-sage-v2/");
      }
    }
  });
});
