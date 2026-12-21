import { describe, expect, it } from "vitest";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import { mediaStyleSchema } from "@/src/modules/invitations/schema";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import { applyTemplateToDocument } from "@/src/templates/registry";
import {
  buildWhatsAppShareUrl,
  formatIndonesianDayName,
  formatIndonesianDisplayDate,
  getPhotoAdjustmentSummary,
  initialFromName,
  isFormSectionComplete,
  mapReadinessKeyToTarget,
} from "./builder-helpers";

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

  it("evaluates completion for all 10 form sections", () => {
    const keys = [
      "couple",
      "parents",
      "events",
      "couple_photos",
      "gallery",
      "story",
      "music",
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

  it("maps readiness keys to the correct builder step and form section", () => {
    expect(mapReadinessKeyToTarget("couple")).toEqual({ step: "content", section: "couple" });
    expect(mapReadinessKeyToTarget("date")).toEqual({ step: "content", section: "couple" });
    expect(mapReadinessKeyToTarget("cover")).toEqual({ step: "photos" });
    expect(mapReadinessKeyToTarget("event")).toEqual({ step: "content", section: "events" });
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
