import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_DEFAULT_URL } from "@/src/config/brand";
import {
  REGISTERED_PHOTOBOOTH_TEMPLATE_IDS,
  resolvePhotoboothTheme,
} from "../presets/template-presets";
import {
  QR_TEMPLATE_RASTER_ASSETS,
  listReferencedQrAssetPaths,
  resolveQrTemplateRasterAssets,
} from "../presets/qr-template-assets";
import {
  QR_CARD_FORMATS,
  buildPhotoboothPublicUrl,
  buildQrFilename,
  formatReadableBoothUrl,
  getQrCardDimensions,
  resolveCanvasFontStack,
  resolveQrPalette,
} from "./qr-card";

describe("PhotoBooth QR card utilities", () => {
  it("builds properly encoded absolute PhotoBooth URLs using kalanikah.online by default", () => {
    const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    try {
      expect(buildPhotoboothPublicUrl("nadia-dimas")).toBe(
        `${BRAND_DEFAULT_URL}/i/nadia-dimas/booth`
      );
      expect(BRAND_DEFAULT_URL).toBe("https://kalanikah.online");
    } finally {
      if (previousSiteUrl === undefined) {
        delete process.env.NEXT_PUBLIC_SITE_URL;
      } else {
        process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
      }
    }

    expect(buildPhotoboothPublicUrl("nadia-dimas", "https://kalanikah.online/")).toBe(
      "https://kalanikah.online/i/nadia-dimas/booth"
    );
    expect(buildPhotoboothPublicUrl("/rina roni/", "https://example.id")).toBe(
      "https://example.id/i/rina%20roni/booth"
    );
    expect(formatReadableBoothUrl("https://kalanikah.online/i/nadia-dimas/booth/")).toBe(
      "kalanikah.online/i/nadia-dimas/booth"
    );
  });

  it("sanitizes downloadable PNG filenames", () => {
    expect(buildQrFilename("Nadia & Dimas!", "poster-a5", "png")).toBe(
      "qr-photobooth-nadia-dimas-poster-a5.png"
    );
    expect(buildQrFilename("  ", "table-card", "png", "qr-polos")).toBe(
      "qr-photobooth-undangan-table-card-qr-polos.png"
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

  it("maps every single one of the 15 registered templates to existing raster artwork on disk", () => {
    expect(REGISTERED_PHOTOBOOTH_TEMPLATE_IDS.length).toBe(15);

    for (const templateId of REGISTERED_PHOTOBOOTH_TEMPLATE_IDS) {
      const assets = QR_TEMPLATE_RASTER_ASSETS[templateId];
      expect(assets, `missing raster map for ${templateId}`).toBeDefined();
      const paths = listReferencedQrAssetPaths(assets);
      expect(paths.length, `expected raster assets for ${templateId}`).toBeGreaterThanOrEqual(3);

      for (const assetPath of paths) {
        const diskPath = path.join(process.cwd(), "public", assetPath.replace(/^\/+/, ""));
        expect(existsSync(diskPath), `missing asset file ${diskPath} for ${templateId}`).toBe(true);
      }
    }

    expect(resolveQrTemplateRasterAssets("classic-burgundy@2")).toEqual(
      QR_TEMPLATE_RASTER_ASSETS["classic-burgundy"]
    );
    expect(resolveQrTemplateRasterAssets("unknown-template")).toEqual(
      QR_TEMPLATE_RASTER_ASSETS["editorial-gold"]
    );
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
});
