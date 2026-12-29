import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  isAllowedOgImageUrl,
  isTemplateSampleCoverImage,
  prepareCoverDataUriFromBuffer,
  renderInvitationOg,
  sanitizeGuestFallbackName,
} from "./invitation-og";

describe("invitation-og helpers", () => {
  it("flags empty, bundled, and template sample cover images", () => {
    expect(isTemplateSampleCoverImage("")).toBe(true);
    expect(isTemplateSampleCoverImage("   ")).toBe(true);
    expect(isTemplateSampleCoverImage(null)).toBe(true);
    expect(isTemplateSampleCoverImage("/assets/wedding/botanical-sage/cover.webp")).toBe(true);
    expect(isTemplateSampleCoverImage("/images/templates/botanical-sage-v2/conservatory-hero.jpg")).toBe(true);
    expect(isTemplateSampleCoverImage("/og-image.jpg")).toBe(true);
    expect(isTemplateSampleCoverImage("/relative/path.jpg")).toBe(true);
    expect(
      isTemplateSampleCoverImage("https://example.com/assets/wedding/botanical-sage/cover.webp")
    ).toBe(true);
    expect(
      isTemplateSampleCoverImage(
        "https://demo.supabase.co/storage/v1/object/public/invitation-media/couple/cover.jpg"
      )
    ).toBe(false);
  });

  it("allows only HTTPS public Supabase Storage URLs", () => {
    expect(
      isAllowedOgImageUrl(
        "https://xyzproject.supabase.co/storage/v1/object/public/media/inv/cover.webp"
      )
    ).toBe(true);
    expect(
      isAllowedOgImageUrl(
        "http://xyzproject.supabase.co/storage/v1/object/public/media/inv/cover.webp"
      )
    ).toBe(false);
    expect(
      isAllowedOgImageUrl(
        "https://evil.example.com/storage/v1/object/public/media/inv/cover.webp"
      )
    ).toBe(false);
    expect(
      isAllowedOgImageUrl("https://xyzproject.supabase.co/storage/v1/object/sign/media/a.jpg")
    ).toBe(false);
    expect(
      isAllowedOgImageUrl(
        "https://user:pass@xyzproject.supabase.co/storage/v1/object/public/media/a.jpg"
      )
    ).toBe(false);
    expect(
      isAllowedOgImageUrl(
        "https://xyzproject.supabase.co:8443/storage/v1/object/public/media/a.jpg"
      )
    ).toBe(false);
    expect(isAllowedOgImageUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(false);
    expect(isAllowedOgImageUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
  });

  it("strips duplicate suffixes and leaked tokens on fallback guest names only", () => {
    expect(sanitizeGuestFallbackName("Budi%20Santoso-2")).toBe("Budi Santoso");
    expect(sanitizeGuestFallbackName("Budi%20Santoso-12")).toBe("Budi Santoso");
    expect(sanitizeGuestFallbackName("Budi%20Santoso-1735456789012")).toBe("Budi Santoso");
    expect(sanitizeGuestFallbackName("Siti%20Aminah~0123456789abcdef")).toBe("Siti Aminah");
    expect(sanitizeGuestFallbackName("Budi%20Al-Farisi")).toBe("Budi Al-Farisi");
    expect(sanitizeGuestFallbackName("Budi%20Al-Farisi-2")).toBe("Budi Al-Farisi");
    expect(sanitizeGuestFallbackName("")).toBe("");
  });

  it("renders valid 1200x630 JPEG OG images under 300 KB across portrait, landscape, fallback, and long names", async () => {
    const portraitRaw = await readFile(
      path.join(process.cwd(), "public/assets/wedding/botanical-sage/cover.webp")
    );
    const landscapeRaw = await readFile(
      path.join(process.cwd(), "public/assets/wedding/botanical-sage/moment-wide.webp")
    );
    const portraitUri = await prepareCoverDataUriFromBuffer(portraitRaw);
    const landscapeUri = await prepareCoverDataUriFromBuffer(landscapeRaw);

    expect(portraitUri?.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(landscapeUri?.startsWith("data:image/jpeg;base64,")).toBe(true);

    const cases = [
      {
        label: "portrait",
        guest: "Budi Santoso & Keluarga",
        opts: {
          brideShort: "Nadia",
          groomShort: "Dimas",
          displayDate: "14 Februari 2027",
          themeName: "sage" as const,
          preloadedCoverDataUri: portraitUri,
          format: "jpeg" as const,
        },
      },
      {
        label: "landscape",
        guest: "Ibu Dewi Lestari",
        opts: {
          brideShort: "Nadia",
          groomShort: "Dimas",
          displayDate: "14 Februari 2027",
          themeName: "burgundy" as const,
          preloadedCoverDataUri: landscapeUri,
          format: "jpeg" as const,
        },
      },
      {
        label: "no-photo",
        guest: "Budi Santoso",
        opts: {
          brideShort: "Nadia",
          groomShort: "Dimas",
          displayDate: "14 Februari 2027",
          themeName: "navy" as const,
          coverImageUrl: "",
          format: "jpeg" as const,
        },
      },
      {
        label: "template-sample-fallback",
        guest: "Siti Aminah",
        opts: {
          brideShort: "Nadia",
          groomShort: "Dimas",
          displayDate: "14 Februari 2027",
          themeName: "terracotta" as const,
          coverImageUrl: "/assets/wedding/botanical-sage/cover.webp",
          format: "jpeg" as const,
        },
      },
      {
        label: "long-names",
        guest: "Dr. Ir. Hendrawan Kusumawardhana, M.Sc. & Keluarga Besar",
        opts: {
          brideShort: "Raden Ayu Kartikasari",
          groomShort: "Muhammad Fathurrahman",
          displayDate: "Sabtu, 28 Agustus 2027",
          themeName: "gold" as const,
          preloadedCoverDataUri: portraitUri,
          format: "jpeg" as const,
        },
      },
    ];

    for (const c of cases) {
      const res = await renderInvitationOg(c.guest, c.opts);
      expect(res.status, c.label).toBe(200);
      expect(res.headers.get("content-type"), c.label).toBe("image/jpeg");
      const buf = Buffer.from(await res.arrayBuffer());
      expect(buf.byteLength, `${c.label} size`).toBeGreaterThan(5000);
      expect(buf.byteLength, `${c.label} size < 300KB`).toBeLessThan(300 * 1024);
      const meta = await sharp(buf).metadata();
      expect(meta.width, `${c.label} width`).toBe(1200);
      expect(meta.height, `${c.label} height`).toBe(630);
    }
  });
});
