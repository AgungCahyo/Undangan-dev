import { describe, expect, it } from "vitest";
import {
  CONTENT_CATEGORIES,
  CONTENT_LIBRARY_ENTRIES,
  COPY_PACKS,
  applyContentEntryToDocument,
  applyCopyPackToDocument,
  filterContentLibraryEntries,
} from "./catalog";
import { buildStarterInvitationDocument } from "@/src/modules/invitations/starter";

describe("content-library catalog", () => {
  it("covers all 9 required content categories", () => {
    const ids = CONTENT_CATEGORIES.map((c) => c.id);
    expect(ids).toEqual([
      "scripture",
      "prayer",
      "opening",
      "quote",
      "story",
      "event_intro",
      "thanks",
      "closing",
      "guest_info",
    ]);
    for (const cat of CONTENT_CATEGORIES) {
      expect(CONTENT_LIBRARY_ENTRIES.some((e) => e.category === cat.id)).toBe(true);
    }
  });

  it("includes explicit source and translation version for every scriptural entry", () => {
    const scriptural = CONTENT_LIBRARY_ENTRIES.filter((e) => e.category === "scripture");
    expect(scriptural.length).toBeGreaterThanOrEqual(3);
    for (const item of scriptural) {
      expect(item.source?.trim().length).toBeGreaterThan(0);
      expect(item.translationVersion?.trim().length).toBeGreaterThan(0);
    }
  });

  it("provides the 5 required Copy Packs", () => {
    const names = COPY_PACKS.map((p) => p.name);
    expect(names).toEqual([
      "Islami Elegan",
      "Islami Sederhana",
      "Modern Romantis",
      "Formal Keluarga",
      "Minimalis",
    ]);
  });

  it("filters by category, search query, and favorites", () => {
    const allQuran = filterContentLibraryEntries({ query: "ar-rum" });
    expect(allQuran.some((e) => e.id === "scr-arrum-21")).toBe(true);

    const favOnly = filterContentLibraryEntries({
      onlyFavorites: true,
      favoriteIds: new Set(["qte-minimalis"]),
    });
    expect(favOnly.map((e) => e.id)).toEqual(["qte-minimalis"]);
  });

  it("applies individual entries and Copy Packs without clobbering couple or event data", () => {
    const starter = buildStarterInvitationDocument({
      starterKey: "botanical-sage",
      title: "Nadia & Dimas",
      brideName: "Nadia Putri",
      groomName: "Dimas Pratama",
      weddingDate: "2027-05-15",
    });

    const single = applyContentEntryToDocument(starter, "openingQuote", {
      text: "Contoh kutipan khusus.",
      source: "QS. Ar-Rum [30]: 21",
    });
    const quoteSec = single.sections.find((s) => s.type === "quote");
    expect(quoteSec?.type === "quote" && quoteSec.props.text).toBe("Contoh kutipan khusus.");
    expect(quoteSec?.type === "quote" && quoteSec.props.reference).toBe("QS. Ar-Rum [30]: 21");
    expect(single.couple.bride.fullName).toBe("Nadia Putri");
    expect(single.wedding.date).toBe("2027-05-15");

    const packed = applyCopyPackToDocument(starter, COPY_PACKS[0]!);
    const packedQuote = packed.sections.find((s) => s.type === "quote");
    const packedClosing = packed.sections.find((s) => s.type === "closing");
    expect(packedQuote?.type === "quote" && packedQuote.props.reference).toBe("QS. Ar-Rum [30]: 21");
    expect(packedClosing?.type === "closing" && packedClosing.props.message).toContain(
      "Wassalamu'alaikum"
    );
    expect(packed.couple.groom.fullName).toBe("Dimas Pratama");
  });
});
