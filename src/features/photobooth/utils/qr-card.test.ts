import { describe, expect, it } from "vitest";
import {
  REGISTERED_PHOTOBOOTH_TEMPLATE_IDS,
  resolvePhotoboothTheme,
} from "../presets/template-presets";
import {
  QR_CARD_FORMATS,
  buildPhotoboothPublicUrl,
  buildQrFilename,
  formatReadableBoothUrl,
  generateQrSvgMarkup,
  getQrCardDimensions,
  resolveCanvasFontStack,
  resolveQrPalette,
} from "./qr-card";

describe("PhotoBooth QR card utilities", () => {
  it("builds properly encoded absolute PhotoBooth URLs", () => {
    expect(buildPhotoboothPublicUrl("nadia-dimas", "https://kalanikah.com/")).toBe(
      "https://kalanikah.com/i/nadia-dimas/booth"
    );
    expect(buildPhotoboothPublicUrl("/rina roni/", "https://example.id")).toBe(
      "https://example.id/i/rina%20roni/booth"
    );
    expect(formatReadableBoothUrl("https://kalanikah.com/i/nadia-dimas/booth/")).toBe(
      "kalanikah.com/i/nadia-dimas/booth"
    );
  });

  it("sanitizes downloadable PNG and SVG filenames", () => {
    expect(buildQrFilename("Nadia & Dimas!", "poster-a5", "png")).toBe(
      "qr-photobooth-nadia-dimas-poster-a5.png"
    );
    expect(buildQrFilename("  ", "table-card", "svg")).toBe(
      "qr-photobooth-undangan-table-card.svg"
    );
  });

  it("exposes print-ready dimensions for both Poster A5 and Kartu Meja", () => {
    const poster = getQrCardDimensions("poster-a5");
    const table = getQrCardDimensions("table-card");

    expect(poster.width).toBeGreaterThanOrEqual(1200);
    expect(poster.height).toBeGreaterThan(poster.width);
    expect(table.width).toBe(table.height);
    expect(table.width).toBeGreaterThanOrEqual(1000);
    expect(Object.keys(QR_CARD_FORMATS)).toEqual(["poster-a5", "table-card"]);
  });

  it("resolves distinct scannable palettes for all 15 registered templates", () => {
    const backgrounds = new Set<string>();
    const accents = new Set<string>();

    for (const templateId of REGISTERED_PHOTOBOOTH_TEMPLATE_IDS) {
      const theme = resolvePhotoboothTheme({ templateId });
      const palette = resolveQrPalette(theme);

      expect(palette.qrBoxBackground).toBe("#FFFFFF");
      expect(palette.qrLightColor).toBe("#FFFFFF");
      expect(palette.qrDarkColor).toMatch(/^#[0-9a-f]{6}$/i);
      expect(palette.qrDarkColor.toLowerCase()).not.toBe("#ffffff");
      expect(palette.isDarkCard).toBe(theme.isDarkTheme);

      backgrounds.add(palette.background);
      accents.add(palette.accent);
    }

    expect(REGISTERED_PHOTOBOOTH_TEMPLATE_IDS.length).toBe(15);
    expect(backgrounds.size).toBeGreaterThan(8);
    expect(accents.size).toBeGreaterThan(8);
  });

  it("keeps dark templates faithful while ensuring dark QR ink on white quiet zone", () => {
    for (const darkId of ["coastal-navy", "classic-burgundy", "the-noir"]) {
      const theme = resolvePhotoboothTheme({ templateId: darkId });
      const palette = resolveQrPalette(theme);
      expect(palette.isDarkCard).toBe(true);
      expect(palette.background).toBe(theme.backgroundColor);
      expect(palette.qrBoxBackground).toBe("#FFFFFF");
      expect(palette.qrDarkColor).not.toBe(palette.ink);
    }
  });

  it("strips unresolved CSS variables when producing canvas font stacks", () => {
    expect(
      resolveCanvasFontStack('var(--font-bodoni), "Cormorant Garamond", Georgia, serif')
    ).toBe('"Cormorant Garamond", Georgia, serif');
    expect(resolveCanvasFontStack("var(--unknown-font)")).toBe("Georgia, serif");
  });

  it("generates valid vector SVG markup for the PhotoBooth QR code", async () => {
    const url = buildPhotoboothPublicUrl("agung-tika", "https://kalanikah.com");
    const svg = await generateQrSvgMarkup(url, {
      darkColor: "#0E2235",
      lightColor: "#FFFFFF",
      width: 512,
    });

    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
    expect(svg).toContain("#0E2235");
  });
});
