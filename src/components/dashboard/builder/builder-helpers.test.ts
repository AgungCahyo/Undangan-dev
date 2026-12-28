import { describe, expect, it } from "vitest";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import { mediaStyleSchema, validateInvitationDocument } from "@/src/modules/invitations/schema";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import { applyTemplateToDocument } from "@/src/templates/registry";
import {
  CONTENT_LIBRARY_ENTRIES,
  COPY_PACKS,
  applyContentEntryToDocument,
  applyCopyPackToDocument,
} from "@/src/modules/content-library/catalog";
import {
  buildBuilderTargetHref,
  buildWhatsAppShareUrl,
  formatIndonesianDayName,
  formatIndonesianDisplayDate,
  getFormSectionStatus,
  getPhotoAdjustmentSummary,
  initialFromName,
  isFormSectionComplete,
  mapReadinessKeyToTarget,
} from "./builder-helpers";
import {
  EVENT_PRESET_TEMPLATES,
  GIFT_METHOD_PRESETS,
  STORY_MILESTONE_PRESETS,
  buildCoupleDisplayFormatOptions,
  createEventItemFromPreset,
  createGiftMethodFromPreset,
  createStoryItemFromPreset,
} from "./guided-helpers";
import { buildStarterInvitationDocument } from "@/src/modules/invitations/starter";

describe("builder-helpers", () => {
  it("formats Indonesian display date and day name accurately", () => {
    expect(formatIndonesianDisplayDate("2026-10-17")).toMatch(/17.*Oktober.*2026/i);
    expect(formatIndonesianDayName("2026-10-17")).toMatch(/Sabtu/i);
    expect(formatIndonesianDisplayDate("invalid")).toBe("invalid");
    expect(formatIndonesianDayName("invalid")).toBe("");
  });

  it("extracts uppercase initial with fallback", () => {
    expect(initialFromName("nadia", "W")).toBe("N");
    expect(initialFromName("   ", "P")).toBe("P");
  });

  it("builds a valid WhatsApp share URL containing couple pair and public link", () => {
    const url = buildWhatsAppShareUrl(nadiaDimasDocument, "https://kalanikah.id/i/nadia-dimas");
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    const decoded = decodeURIComponent(url.replace("https://wa.me/?text=", ""));
    expect(decoded).toContain(nadiaDimasDocument.couple.displayPair);
    expect(decoded).toContain("https://kalanikah.id/i/nadia-dimas");
  });

  it("evaluates honest progress states for clean empty, partial, and complete drafts", () => {
    const clean = buildStarterInvitationDocument({
      starterKey: "classic-signature",
      title: "",
    });
    expect(getFormSectionStatus(clean, "couple")).toEqual({ state: "empty", label: "Belum diisi" });
    expect(getFormSectionStatus(clean, "parents")).toEqual({ state: "empty", label: "Belum diisi" });
    expect(getFormSectionStatus(clean, "events")).toEqual({ state: "empty", label: "Belum diisi" });
    expect(getFormSectionStatus(clean, "closing")).toEqual({ state: "empty", label: "Belum diisi" });
    expect(getFormSectionStatus(clean, "story")).toEqual({ state: "optional", label: "Opsional" });
    expect(getFormSectionStatus(clean, "gift")).toEqual({ state: "optional", label: "Opsional" });
    expect(getFormSectionStatus(clean, "rsvp")).toEqual({ state: "optional", label: "Opsional" });

    const partial = structuredClone(clean);
    partial.couple.bride.fullName = "Sari Melati";
    expect(getFormSectionStatus(partial, "couple")).toEqual({
      state: "partial",
      label: "Sebagian terisi",
    });

    const keys = [
      "couple",
      "parents",
      "events",
      "story",
      "gift",
      "rsvp",
      "closing",
    ] as const;
    for (const key of keys) {
      expect(typeof isFormSectionComplete(nadiaDimasDocument, key)).toBe("boolean");
    }
    expect(isFormSectionComplete(nadiaDimasDocument, "couple")).toBe(true);
    const incompleteDoc = structuredClone(nadiaDimasDocument);
    incompleteDoc.couple.bride.fullName = "";
    expect(isFormSectionComplete(incompleteDoc, "couple")).toBe(false);
  });

  it("summarizes photo adjustments including zoom, rotate, aspect ratio, and focal point", () => {
    expect(getPhotoAdjustmentSummary(undefined)).toBe("Otomatis");
    expect(
      getPhotoAdjustmentSummary({
        objectPosition: "50% 50%",
        scale: 1,
        rotate: 0,
        aspectRatio: "auto",
      })
    ).toBe("Otomatis");
    expect(
      getPhotoAdjustmentSummary({
        objectPosition: "25% 75%",
        scale: 1.35,
        rotate: 90,
        aspectRatio: "4/5",
      })
    ).toBe("Diperbesar · Diputar 90° · Bingkai 4:5 · Fokus disesuaikan");
  });

  it("maps readiness keys to the correct builder step and deep-link href", () => {
    expect(mapReadinessKeyToTarget("couple")).toEqual({ step: "content", section: "couple" });
    expect(mapReadinessKeyToTarget("date")).toEqual({ step: "content", section: "couple" });
    expect(mapReadinessKeyToTarget("cover")).toEqual({ step: "photos" });
    expect(mapReadinessKeyToTarget("event")).toEqual({ step: "content", section: "events" });
    expect(buildBuilderTargetHref("inv-1", "cover")).toBe("/dashboard/inv-1?step=photos");
    expect(buildBuilderTargetHref("inv-1", "event")).toBe(
      "/dashboard/inv-1?step=content&section=events"
    );
  });

  it("preserves user content when switching templates", () => {
    const custom = structuredClone(nadiaDimasDocument);
    custom.couple.displayPair = "Sari & Bima";
    custom.couple.bride.fullName = "Sari Melati";
    custom.wedding.date = "2027-02-14";

    const switched = applyTemplateToDocument(custom, "editorial-gold", {
      syncThemePalette: true,
      resetGlobalFonts: true,
    });
    expect(switched.template?.id).toBe("editorial-gold");
    expect(switched.couple.displayPair).toBe("Sari & Bima");
    expect(switched.couple.bride.fullName).toBe("Sari Melati");
    expect(switched.wedding.date).toBe("2027-02-14");
  });
});

describe("mediaStyleSchema & buildMediaStyleCss rotation", () => {
  it("validates rotate within [-360, 360] and rejects out-of-range values", () => {
    expect(mediaStyleSchema.safeParse({ rotate: 90 }).success).toBe(true);
    expect(mediaStyleSchema.safeParse({ rotate: -180 }).success).toBe(true);
    expect(mediaStyleSchema.safeParse({ rotate: 450 }).success).toBe(false);
  });

  it("combines scale and rotate into imgStyle.transform with overflow hidden on container", () => {
    const css = buildMediaStyleCss({
      objectPosition: "30% 40%",
      scale: 1.25,
      rotate: 90,
      aspectRatio: "4/5",
    });
    expect(css.imgStyle.objectPosition).toBe("30% 40%");
    expect(css.imgStyle.transform).toContain("scale(1.25)");
    expect(css.imgStyle.transform).toContain("rotate(90deg)");
    expect(css.containerStyle.overflow).toBe("hidden");
    expect(css.containerStyle.aspectRatio).toBe("4 / 5");
  });
});

describe("guided-helpers & canonical InvitationDocumentV1 roundtrip", () => {
  it("builds clickable visual couple display format options with initials and fallbacks", () => {
    const withInitials = buildCoupleDisplayFormatOptions(
      "Rina",
      "Rina Wulandari, S.Ds.",
      "Bagas",
      "Bagas Pratama, S.T."
    );
    expect(withInitials.map((o) => o.preview)).toEqual([
      "Rina & Bagas",
      "Bagas & Rina",
      "Rina W. & Bagas P.",
    ]);

    const fallback = buildCoupleDisplayFormatOptions("", "", "", "");
    expect(fallback[0]?.preview).toBe("Rina & Bagas");
    expect(fallback[2]?.preview).toBe("Rina dan Bagas");
  });

  it("creates preset events, story milestones, and digital gift methods that stay valid in canonical document", () => {
    let doc = buildStarterInvitationDocument({
      starterKey: "classic-signature",
      title: "Rina & Bagas Wedding",
    });

    const akad = createEventItemFromPreset(EVENT_PRESET_TEMPLATES[0]!, "2027-06-20", "001");
    const resepsi = createEventItemFromPreset(EVENT_PRESET_TEMPLATES[2]!, "2027-06-20", "002");
    const story = createStoryItemFromPreset(STORY_MILESTONE_PRESETS[0]!, "001");
    const gift = createGiftMethodFromPreset(
      GIFT_METHOD_PRESETS[0]!,
      "Rina Wulandari",
      "001"
    );

    doc = {
      ...doc,
      couple: {
        ...doc.couple,
        displayPair: "Rina & Bagas",
        bride: {
          ...doc.couple.bride,
          shortName: "Rina",
          fullName: "Rina Wulandari",
          parents: ["Bp. Budi", "Ibu Siti"],
        },
        groom: {
          ...doc.couple.groom,
          shortName: "Bagas",
          fullName: "Bagas Pratama",
          parents: ["Bp. Ahmad", "Ibu Rini"],
        },
      },
      wedding: {
        ...doc.wedding,
        date: "2027-06-20",
        displayDate: "20 Juni 2027",
      },
      sections: doc.sections.map((s) => {
        if (s.type === "events") return { ...s, visible: true, props: { ...s.props, items: [akad, resepsi] } };
        if (s.type === "story") return { ...s, visible: true, props: { ...s.props, items: [story] } };
        if (s.type === "digital_gift") return { ...s, visible: true, props: { ...s.props, methods: [gift] } };
        return s;
      }),
    };

    const quoteEntry = CONTENT_LIBRARY_ENTRIES.find((e) => e.category === "scripture")!;
    doc = applyContentEntryToDocument(doc, "openingQuote", {
      text: quoteEntry.text,
      source: quoteEntry.source,
    });
    doc = applyCopyPackToDocument(doc, COPY_PACKS[0]!);

    const validated = validateInvitationDocument(doc);
    expect(validated.ok).toBe(true);
    if (validated.ok) {
      expect(validated.document.couple.displayPair).toBe("Rina & Bagas");
      const switched = applyTemplateToDocument(validated.document, "editorial-gold", {
        syncThemePalette: true,
        resetGlobalFonts: false,
      });
      expect(validateInvitationDocument(switched).ok).toBe(true);
    }
  });
});

