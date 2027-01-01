export type QrCardFrameStyle =
  | "double-hairline"
  | "arch"
  | "postcard-dashed"
  | "editorial-rule"
  | "single-bold"
  | "none";

export type QrCardCornerLayout = "four" | "top" | "bottom" | "diagonal" | "none";

export interface QrTemplateRasterAssets {
  paperTextureUrl?: string;
  paperOpacity?: number;
  paperBlendMode?: GlobalCompositeOperation;
  topCrownUrl?: string;
  crestImageUrl?: string;
  crestBlendMode?: GlobalCompositeOperation;
  stampBadgeUrl?: string;
  dividerImageUrl?: string;
  cornerImageUrl?: string;
  cornerLayout?: QrCardCornerLayout;
  cornerOpacity?: number;
  cornerScale?: number;
  leftFlourishUrl?: string;
  rightFlourishUrl?: string;
  flourishOpacity?: number;
  flourishScale?: number;
  flourishBlendMode?: GlobalCompositeOperation;
  frameStyle: QrCardFrameStyle;
}

/**
 * Maps every one of the 15 registered invitation templates to its authentic
 * raster textures, crests, floral sprays, corners, stamps, and dividers under `/public/images/templates/`.
 * Zero hand-drawn fake SVG ornaments are used on the printed QR cards.
 */
export const QR_TEMPLATE_RASTER_ASSETS: Record<string, QrTemplateRasterAssets> = {
  "botanical-sage": {
    paperTextureUrl: "/images/templates/botanical-sage-v2/limestone-grain.jpg",
    paperOpacity: 0.28,
    paperBlendMode: "multiply",
    topCrownUrl: "/images/templates/botanical-sage-v2/hero-crown.webp",
    crestImageUrl: "/images/templates/botanical-sage-v2/wreath-seal.webp",
    dividerImageUrl: "/images/templates/botanical-sage-v2/divider-garland.webp",
    leftFlourishUrl: "/images/templates/botanical-sage-v2/eucalyptus-left.webp",
    rightFlourishUrl: "/images/templates/botanical-sage-v2/sage-right.webp",
    flourishOpacity: 0.72,
    flourishScale: 1,
    frameStyle: "arch",
  },
  "editorial-gold": {
    paperTextureUrl: "/images/templates/editorial-gold/foil-mist.webp",
    paperOpacity: 0.3,
    paperBlendMode: "multiply",
    topCrownUrl: "/images/templates/editorial-gold/hero-crest.webp",
    crestImageUrl: "/images/templates/editorial-gold/wax-seal.webp",
    dividerImageUrl: "/images/templates/editorial-gold/divider-botanical.webp",
    cornerImageUrl: "/images/templates/editorial-gold/corner-deco.webp",
    cornerLayout: "four",
    cornerOpacity: 0.78,
    cornerScale: 1,
    frameStyle: "double-hairline",
  },
  "minimal-ivory": {
    paperTextureUrl: "/images/templates/classic-signature-v2/cotton-vellum.webp",
    paperOpacity: 0.32,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/minimal-ivory/botanical-seal.webp",
    cornerImageUrl: "/images/templates/minimal-ivory/jasmine-corner.webp",
    cornerLayout: "diagonal",
    cornerOpacity: 0.65,
    cornerScale: 1.05,
    leftFlourishUrl: "/images/templates/minimal-ivory/olive-sprig.webp",
    rightFlourishUrl: "/images/templates/minimal-ivory/eucalyptus-spray.webp",
    flourishOpacity: 0.56,
    flourishScale: 0.9,
    frameStyle: "double-hairline",
  },
  "rose-terracotta": {
    paperTextureUrl: "/images/templates/rose-terracotta-v2/plaster-cream.webp",
    paperOpacity: 0.36,
    paperBlendMode: "multiply",
    topCrownUrl: "/images/templates/rose-terracotta-v2/arch-crown.webp",
    crestImageUrl: "/images/templates/rose-terracotta-v2/sun-stamp.webp",
    dividerImageUrl: "/images/templates/rose-terracotta-v2/divider-olive.webp",
    cornerImageUrl: "/images/templates/rose-terracotta-v2/ceramic-corner.webp",
    cornerLayout: "four",
    cornerOpacity: 0.68,
    cornerScale: 0.92,
    leftFlourishUrl: "/images/templates/rose-terracotta-v2/olive-branch-left.webp",
    rightFlourishUrl: "/images/templates/rose-terracotta-v2/ranunculus-right.webp",
    flourishOpacity: 0.74,
    flourishScale: 0.95,
    frameStyle: "arch",
  },
  "coastal-navy": {
    topCrownUrl: "/images/templates/coastal-navy/shell-crest.webp",
    crestImageUrl: "/images/templates/coastal-navy/constellation-seal.webp",
    dividerImageUrl: "/images/templates/coastal-navy/wave-crest.webp",
    cornerImageUrl: "/images/templates/coastal-navy/shell-corner.webp",
    cornerLayout: "four",
    cornerOpacity: 0.72,
    cornerScale: 0.95,
    leftFlourishUrl: "/images/templates/coastal-navy/botanical-coral.webp",
    rightFlourishUrl: "/images/templates/coastal-navy/sea-fan-right.webp",
    flourishOpacity: 0.6,
    flourishScale: 0.9,
    frameStyle: "double-hairline",
  },
  "classic-burgundy": {
    paperTextureUrl: "/images/templates/balai-keraton/silk-burgundy.jpg",
    paperOpacity: 0.42,
    paperBlendMode: "soft-light",
    topCrownUrl: "/images/templates/classic-burgundy-v2/gunungan-crest.webp",
    crestImageUrl: "/images/templates/classic-burgundy-v2/wax-seal.webp",
    dividerImageUrl: "/images/templates/classic-burgundy-v2/divider-kawung.webp",
    cornerImageUrl: "/images/templates/classic-burgundy-v2/corner-ukiran.webp",
    cornerLayout: "four",
    cornerOpacity: 0.85,
    cornerScale: 1.02,
    leftFlourishUrl: "/images/templates/classic-burgundy-v2/melati-spray.webp",
    rightFlourishUrl: "/images/templates/classic-burgundy-v2/melati-spray.webp",
    flourishOpacity: 0.56,
    flourishScale: 0.84,
    frameStyle: "double-hairline",
  },
  "classic-signature": {
    paperTextureUrl: "/images/templates/classic-signature-v2/cotton-vellum.webp",
    paperOpacity: 0.42,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/classic-signature-v2/crest-wreath.webp",
    dividerImageUrl: "/images/templates/classic-signature-v2/divider-filigree.webp",
    cornerImageUrl: "/images/templates/classic-signature-v2/corner-miter.webp",
    cornerLayout: "four",
    cornerOpacity: 0.72,
    cornerScale: 0.92,
    leftFlourishUrl: "/images/templates/classic-signature-v2/jasmine-branch.webp",
    rightFlourishUrl: "/images/templates/classic-signature-v2/scroll-spray.webp",
    flourishOpacity: 0.62,
    flourishScale: 0.9,
    frameStyle: "double-hairline",
  },
  "the-heritage": {
    paperTextureUrl: "/images/templates/the-heritage/cotton-paper.webp",
    paperOpacity: 0.46,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/the-heritage/wreath-crest.webp",
    dividerImageUrl: "/images/templates/the-heritage/divider-baroque.webp",
    cornerImageUrl: "/images/templates/the-heritage/corner-scroll.webp",
    cornerLayout: "four",
    cornerOpacity: 0.82,
    cornerScale: 1.04,
    leftFlourishUrl: "/images/templates/the-heritage/acanthus-left.webp",
    rightFlourishUrl: "/images/templates/the-heritage/laurel-right.webp",
    flourishOpacity: 0.7,
    flourishScale: 0.92,
    frameStyle: "double-hairline",
  },
  "the-magazine": {
    paperTextureUrl: "/images/templates/the-magazine/linen-plate.webp",
    paperOpacity: 0.24,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/the-magazine/colophon-seal.webp",
    stampBadgeUrl: "/images/templates/the-magazine/oval-stamp.webp",
    dividerImageUrl: "/images/templates/the-magazine/divider-fleuron.webp",
    leftFlourishUrl: "/images/templates/the-magazine/rose-etching.webp",
    rightFlourishUrl: "/images/templates/the-magazine/poppy-etching.webp",
    flourishOpacity: 0.48,
    flourishScale: 0.85,
    frameStyle: "editorial-rule",
  },
  "the-garden": {
    paperTextureUrl: "/images/templates/garden-herbarium-paper.webp",
    paperOpacity: 0.34,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/garden-specimen-stamp.webp",
    dividerImageUrl: "/images/templates/the-garden/dried-petal-scatter.webp",
    cornerImageUrl: "/images/templates/garden-fern-corner.webp",
    cornerLayout: "four",
    cornerOpacity: 0.72,
    cornerScale: 1.05,
    leftFlourishUrl: "/images/templates/the-garden/olive-specimen.webp",
    rightFlourishUrl: "/images/templates/the-garden/wildflower-stem.webp",
    flourishOpacity: 0.72,
    flourishScale: 0.96,
    frameStyle: "arch",
  },
  "the-riviera": {
    paperTextureUrl: "/images/templates/classic-signature-v2/cotton-vellum.webp",
    paperOpacity: 0.3,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/riviera-sun-emblem.webp",
    stampBadgeUrl: "/images/templates/the-riviera/coastal-shell-stamp.webp",
    dividerImageUrl: "/images/templates/the-riviera/wave-crest-divider.webp",
    cornerImageUrl: "/images/templates/the-riviera/majolica-corner.webp",
    cornerLayout: "four",
    cornerOpacity: 0.76,
    cornerScale: 0.96,
    leftFlourishUrl: "/images/templates/riviera-lemon-branch.webp",
    rightFlourishUrl: "/images/templates/the-riviera/citrus-blossom-right.webp",
    flourishOpacity: 0.74,
    flourishScale: 0.96,
    frameStyle: "postcard-dashed",
  },
  "the-letter": {
    paperTextureUrl: "/images/templates/letter-linen-texture.webp",
    paperOpacity: 0.38,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/letter-wax-seal.webp",
    stampBadgeUrl: "/images/templates/letter-postage-stamp.webp",
    dividerImageUrl: "/images/templates/the-letter/ink-flourish.webp",
    leftFlourishUrl: "/images/templates/the-letter/rose-bud-spray.webp",
    rightFlourishUrl: "/images/templates/letter-botanical-rose.webp",
    flourishOpacity: 0.68,
    flourishScale: 0.92,
    frameStyle: "double-hairline",
  },
  "the-atelier": {
    paperTextureUrl: "/images/templates/atelier-paper-grain.webp",
    paperOpacity: 0.34,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/the-atelier/exhibition-seal.webp",
    stampBadgeUrl: "/images/templates/the-atelier/paper-fold-tape.webp",
    leftFlourishUrl: "/images/templates/the-atelier/cobalt-brush-arc.webp",
    rightFlourishUrl: "/images/templates/the-atelier/monolith-sketch.webp",
    flourishOpacity: 0.62,
    flourishScale: 0.9,
    frameStyle: "editorial-rule",
  },
  "the-noir": {
    paperTextureUrl: "/images/templates/noir-film-grain.webp",
    paperOpacity: 0.28,
    paperBlendMode: "screen",
    crestImageUrl: "/images/templates/the-noir/cinema-crest-seal.webp",
    dividerImageUrl: "/images/templates/the-noir/film-sprocket-mark.webp",
    cornerImageUrl: "/images/templates/the-noir/light-leak-corner.webp",
    cornerLayout: "diagonal",
    cornerOpacity: 0.52,
    cornerScale: 1.25,
    leftFlourishUrl: "/images/templates/the-noir/calla-silhouette.webp",
    rightFlourishUrl: "/images/templates/the-noir/silk-ribbon-swirl.webp",
    flourishOpacity: 0.58,
    flourishScale: 0.94,
    frameStyle: "double-hairline",
  },
  "the-celebration": {
    paperTextureUrl: "/images/templates/celebration-paper-grain.webp",
    paperOpacity: 0.3,
    paperBlendMode: "multiply",
    crestImageUrl: "/images/templates/the-celebration/starburst-badge.webp",
    stampBadgeUrl: "/images/templates/the-celebration/sparkle-mark.webp",
    dividerImageUrl: "/images/templates/the-celebration/champagne-ribbon.webp",
    leftFlourishUrl: "/images/templates/the-celebration/confetti-cluster.webp",
    rightFlourishUrl: "/images/templates/the-celebration/confetti-cluster.webp",
    flourishOpacity: 0.8,
    flourishScale: 0.95,
    frameStyle: "single-bold",
  },
};

export function resolveQrTemplateRasterAssets(templateId?: string): QrTemplateRasterAssets {
  const cleanId = (templateId ?? "editorial-gold").split("@")[0]?.trim().toLowerCase() || "editorial-gold";
  return QR_TEMPLATE_RASTER_ASSETS[cleanId] ?? QR_TEMPLATE_RASTER_ASSETS["editorial-gold"]!;
}

export function listReferencedQrAssetPaths(assets: QrTemplateRasterAssets): string[] {
  return [
    assets.paperTextureUrl,
    assets.topCrownUrl,
    assets.crestImageUrl,
    assets.stampBadgeUrl,
    assets.dividerImageUrl,
    assets.cornerImageUrl,
    assets.leftFlourishUrl,
    assets.rightFlourishUrl,
  ].filter((item): item is string => Boolean(item));
}
