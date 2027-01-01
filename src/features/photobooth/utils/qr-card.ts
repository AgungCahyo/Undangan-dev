import QRCode from "qrcode";
import { BRAND_DEFAULT_URL } from "@/src/config/brand";
import {
  extractCoupleMonogram,
  resolvePhotoboothTheme,
} from "../presets/template-presets";
import {
  resolveQrTemplateRasterAssets,
  type QrCardCornerLayout,
  type QrCardFrameStyle,
} from "../presets/qr-template-assets";
import type { PhotoboothThemeTokens } from "../types";

export type QrCardFormat = "poster-a5" | "table-card";

export interface QrCardDimensions {
  id: QrCardFormat;
  width: number;
  height: number;
  label: string;
  shortLabel: string;
  printSizeLabel: string;
  pageCssSize: string;
}

export interface QrCardRenderOptions {
  invitationSlug: string;
  coupleNames?: string;
  displayDate?: string;
  templateId?: string;
  templateVersion?: string;
  format: QrCardFormat;
  origin?: string;
  headline?: string;
  instruction?: string;
}

export interface ResolvedQrCardPalette {
  background: string;
  innerSurface: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  border: string;
  qrBoxBackground: string;
  qrBoxBorder: string;
  qrDarkColor: string;
  qrLightColor: string;
  isDarkCard: boolean;
}

export const QR_CARD_FORMATS: Record<QrCardFormat, QrCardDimensions> = {
  "poster-a5": {
    id: "poster-a5",
    width: 1480,
    height: 2100,
    label: "Poster Standee (A5)",
    shortLabel: "Poster A5",
    printSizeLabel: "148 × 210 mm",
    pageCssSize: "A5 portrait",
  },
  "table-card": {
    id: "table-card",
    width: 1200,
    height: 1200,
    label: "Kartu Meja (1:1)",
    shortLabel: "Kartu Meja",
    printSizeLabel: "100 × 100 mm",
    pageCssSize: "100mm 100mm",
  },
};

export const DEFAULT_QR_HEADLINE = "Abadikan Momen";
export const DEFAULT_QR_INSTRUCTION =
  "Arahkan kamera ponsel ke kode QR ini untuk berfoto & tampil di layar acara.";

const DEFAULT_FALLBACK_ORIGIN = BRAND_DEFAULT_URL;
const rasterImageCache = new Map<string, Promise<HTMLImageElement | null>>();

export function getQrCardDimensions(format: QrCardFormat): QrCardDimensions {
  return QR_CARD_FORMATS[format];
}

export function buildPhotoboothPublicUrl(slug: string, origin?: string): string {
  const cleanSlug = slug.trim().replace(/^\/+|\/+$/g, "");
  const envOrigin =
    typeof process !== "undefined" ? process.env?.NEXT_PUBLIC_SITE_URL : undefined;
  const runtimeOrigin =
    origin?.trim() ||
    (typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : envOrigin?.trim() || DEFAULT_FALLBACK_ORIGIN);
  const normalizedOrigin = runtimeOrigin.replace(/\/+$/, "");
  return `${normalizedOrigin}/i/${encodeURIComponent(cleanSlug)}/booth`;
}

export function formatReadableBoothUrl(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

export function buildQrFilename(
  slug: string,
  format: QrCardFormat,
  extension: "png" = "png",
  suffix?: string
): string {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "undangan";
  const safeSuffix = suffix
    ? `-${suffix.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`
    : "";
  return `qr-photobooth-${safeSlug}-${format}${safeSuffix}.${extension}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim();
  const match = /^#([0-9a-f]{6})$/i.exec(clean);
  if (!match) return null;
  const value = parseInt(match[1], 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function withAlpha(color: string, alpha: number): string {
  const rgb = hexToRgb(color);
  if (!rgb) return color;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function getRelativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

function isDarkHex(hex: string): boolean {
  const lum = getRelativeLuminance(hex);
  return lum !== null && lum < 0.35;
}

/**
 * Resolves a scannable, print-faithful palette for the QR sign from the
 * active invitation template theme. Dark templates keep their signature rich
 * canvas while placing the QR matrix inside a high-contrast light quiet zone.
 */
export function resolveQrPalette(theme: PhotoboothThemeTokens): ResolvedQrCardPalette {
  const isDarkCard = theme.isDarkTheme;
  const background = isDarkCard ? theme.backgroundColor : theme.frameBackgroundColor;
  const innerSurface = theme.surfaceColor;
  const ink = isDarkCard ? theme.textColor : theme.frameInkColor;
  const muted = isDarkCard ? theme.mutedTextColor : theme.frameMutedColor;
  const accent = isDarkCard ? theme.accentColor : theme.frameAccentColor;
  const accentSoft = theme.accentSoftColor;
  const border =
    theme.compositionId === "magazine-cover-issue" ||
    theme.compositionId === "celebration-confetti-arch"
      ? theme.borderColor
      : withAlpha(accent, isDarkCard ? 0.52 : 0.42);

  // Pick a deep dark foreground for the QR modules so scanning succeeds reliably
  // under warm/dim wedding venue lighting.
  const qrDarkColor = isDarkCard
    ? theme.compositionId === "burgundy-crest-velvet"
      ? "#3B131C"
      : theme.compositionId === "navy-maritime-crest"
        ? "#0E2235"
        : "#121112"
    : isDarkHex(theme.frameInkColor)
      ? theme.frameInkColor
      : "#1A1816";

  return {
    background,
    innerSurface,
    ink,
    muted,
    accent,
    accentSoft,
    border,
    qrBoxBackground: "#FFFFFF",
    qrBoxBorder: isDarkCard ? withAlpha(accent, 0.72) : withAlpha(accent, 0.35),
    qrDarkColor,
    qrLightColor: "#FFFFFF",
    isDarkCard,
  };
}

/**
 * Converts CSS variable font declarations (e.g. `var(--font-bodoni), Georgia, serif`)
 * into concrete font families that HTML5 Canvas 2D can render reliably.
 */
export function resolveCanvasFontStack(cssFontValue: string): string {
  const parts = cssFontValue
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const resolved: string[] = [];
  const docStyle =
    typeof window !== "undefined" && typeof document !== "undefined"
      ? window.getComputedStyle(document.documentElement)
      : null;

  for (const part of parts) {
    const varMatch = /^var\((--[^,)]+)(?:,\s*(.+))?\)$/.exec(part);
    if (varMatch) {
      const varName = varMatch[1].trim();
      const computed = docStyle?.getPropertyValue(varName).trim();
      if (computed) {
        resolved.push(computed);
      } else if (varMatch[2]) {
        resolved.push(varMatch[2].trim());
      }
      continue;
    }
    resolved.push(part);
  }

  return resolved.length > 0 ? resolved.join(", ") : "Georgia, serif";
}

/**
 * Generates a clean high-resolution raster PNG blob containing only the
 * scannable QR code on a solid light quiet zone (for custom layout / printing).
 */
export async function generateQrPngBlob(
  url: string,
  options?: { darkColor?: string; lightColor?: string; margin?: number; width?: number }
): Promise<Blob> {
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, url, {
    errorCorrectionLevel: "H",
    margin: options?.margin ?? 2,
    width: options?.width ?? 1200,
    color: {
      dark: options?.darkColor ?? "#1A1816",
      light: options?.lightColor ?? "#FFFFFF",
    },
  });
  return canvasToPngBlob(qrCanvas);
}

function loadRasterImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src || typeof window === "undefined" || typeof Image === "undefined") {
    return Promise.resolve(null);
  }
  const existing = rasterImageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        rasterImageCache.delete(src);
        resolve(null);
      }
    };
    img.onerror = () => {
      rasterImageCache.delete(src);
      resolve(null);
    };
    img.src = src;
  });

  rasterImageCache.set(src, promise);
  return promise;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  options?: { opacity?: number; blendMode?: GlobalCompositeOperation }
) {
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (srcRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else if (srcRatio < dstRatio) {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.save();
  if (options?.opacity !== undefined) ctx.globalAlpha = options.opacity;
  if (options?.blendMode) ctx.globalCompositeOperation = options.blendMode;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

function drawImageContainCentered(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  options?: {
    opacity?: number;
    blendMode?: GlobalCompositeOperation;
    flipX?: boolean;
    flipY?: boolean;
  }
) {
  const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;

  ctx.save();
  if (options?.opacity !== undefined) ctx.globalAlpha = options.opacity;
  if (options?.blendMode) ctx.globalCompositeOperation = options.blendMode;
  ctx.translate(cx, cy);
  if (options?.flipX || options?.flipY) {
    ctx.scale(options.flipX ? -1 : 1, options.flipY ? -1 : 1);
  }
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function drawCornerRaster(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  anchorX: number,
  anchorY: number,
  maxSize: number,
  flipX: boolean,
  flipY: boolean,
  opacity: number
) {
  const scale = Math.min(maxSize / img.naturalWidth, maxSize / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(anchorX, anchorY);
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  ctx.drawImage(img, 0, 0, drawW, drawH);
  ctx.restore();
}

function drawCornerOrnaments(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  pad: number,
  maxSize: number,
  layout: QrCardCornerLayout,
  opacity: number
) {
  if (layout === "none") return;

  if (layout === "four" || layout === "top" || layout === "diagonal") {
    // Top-left
    drawCornerRaster(ctx, img, pad, pad, maxSize, false, false, opacity);
  }
  if (layout === "four" || layout === "top") {
    // Top-right
    drawCornerRaster(ctx, img, w - pad, pad, maxSize, true, false, opacity);
  }
  if (layout === "four" || layout === "bottom") {
    // Bottom-left
    drawCornerRaster(ctx, img, pad, h - pad, maxSize, false, true, opacity);
  }
  if (layout === "four" || layout === "bottom" || layout === "diagonal") {
    // Bottom-right
    drawCornerRaster(ctx, img, w - pad, h - pad, maxSize, true, true, opacity);
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawArchPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topRadius: number,
  bottomRadius: number
) {
  const tr = Math.min(topRadius, w / 2, h * 0.45);
  const br = Math.min(bottomRadius, w / 2, h * 0.25);
  ctx.beginPath();
  ctx.moveTo(x + tr, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + br, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - br);
  ctx.lineTo(x, y + tr);
  ctx.quadraticCurveTo(x, y, x + tr, y);
  ctx.closePath();
}

/**
 * Draws only clean structural geometric borders matching the invitation template.
 * All visual ornaments (botanical sprays, corners, crests, wax seals, stamps,
 * paper textures, dividers) come exclusively from genuine raster template artwork.
 */
function drawStructuralFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frameStyle: QrCardFrameStyle,
  palette: ResolvedQrCardPalette,
  isPoster: boolean
) {
  const outerPad = Math.round(w * 0.055);
  const innerPad = outerPad + Math.round(w * 0.018);

  if (frameStyle === "none") return;

  ctx.save();
  switch (frameStyle) {
    case "arch": {
      const archTopR = isPoster ? w * 0.36 : w * 0.16;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2.4;
      drawArchPath(ctx, outerPad, outerPad, w - outerPad * 2, h - outerPad * 2, archTopR, 26);
      ctx.stroke();

      ctx.strokeStyle = withAlpha(palette.accent, palette.isDarkCard ? 0.28 : 0.22);
      ctx.lineWidth = 1.2;
      drawArchPath(
        ctx,
        innerPad,
        innerPad,
        w - innerPad * 2,
        h - innerPad * 2,
        Math.max(24, archTopR - 14),
        20
      );
      ctx.stroke();
      break;
    }

    case "postcard-dashed": {
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = withAlpha(palette.accent, 0.58);
      ctx.lineWidth = 2.8;
      drawRoundedRectPath(ctx, outerPad, outerPad, w - outerPad * 2, h - outerPad * 2, 18);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case "editorial-rule": {
      ctx.strokeStyle = palette.isDarkCard ? palette.border : withAlpha(palette.ink, 0.85);
      ctx.lineWidth = 3.2;
      ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

      ctx.fillStyle = palette.accent;
      ctx.fillRect(outerPad, outerPad, w - outerPad * 2, isPoster ? 14 : 10);
      break;
    }

    case "single-bold": {
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 5;
      drawRoundedRectPath(ctx, outerPad, outerPad, w - outerPad * 2, h - outerPad * 2, 34);
      ctx.stroke();

      ctx.strokeStyle = withAlpha(palette.accent, 0.65);
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, innerPad, innerPad, w - innerPad * 2, h - innerPad * 2, 24);
      ctx.stroke();
      break;
    }

    case "double-hairline":
    default: {
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

      ctx.strokeStyle = withAlpha(palette.accent, palette.isDarkCard ? 0.3 : 0.24);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);
      break;
    }
  }
  ctx.restore();
}

function drawFallbackMonogramCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  monogram: string,
  palette: ResolvedQrCardPalette,
  headingFont: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = withAlpha(palette.accent, 0.72);
  ctx.fillStyle = withAlpha(palette.accent, palette.isDarkCard ? 0.14 : 0.08);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(size * 0.34)}px ${headingFont}`;
  ctx.fillText(monogram, 0, 2);
  ctx.restore();
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  fontBuilder: (size: number) => string
) {
  let size = baseSize;
  ctx.font = fontBuilder(size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = fontBuilder(size);
  }
  ctx.fillText(text, x, y, maxWidth);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return y;
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        current = [current, ...words.slice(i + 1)].join(" ");
        break;
      }
    }
  }
  lines.push(current);

  let cursorY = y;
  for (const line of lines.slice(0, maxLines)) {
    ctx.fillText(line, x, cursorY, maxWidth);
    cursorY += lineHeight;
  }
  return cursorY;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  letterSpacing: number
) {
  const chars = Array.from(text);
  if (chars.length === 0) return;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, item) => sum + item, 0) + letterSpacing * Math.max(0, chars.length - 1);
  let cursorX = cx - totalWidth / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
  ctx.textAlign = prevAlign;
}

export async function renderPhotoboothQrCardToCanvas(
  canvas: HTMLCanvasElement,
  options: QrCardRenderOptions
): Promise<{ url: string; theme: PhotoboothThemeTokens }> {
  const dims = getQrCardDimensions(options.format);
  const w = dims.width;
  const h = dims.height;
  const isPoster = options.format === "poster-a5";

  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context tidak tersedia.");
  }

  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts if browser fonts fail to settle.
    }
  }

  const theme = resolvePhotoboothTheme({
    templateId: options.templateId,
    templateVersion: options.templateVersion,
  });
  const palette = resolveQrPalette(theme);
  const assets = resolveQrTemplateRasterAssets(theme.templateId);
  const compositionId = theme.compositionId ?? "gold-atelier-frame";
  const headingFont = resolveCanvasFontStack(theme.headingFont);
  const bodyFont = resolveCanvasFontStack(theme.bodyFont);

  const coupleNames = options.coupleNames?.trim() || "Momen Bahagia";
  const displayDate = options.displayDate?.trim() || "";
  const monogram = extractCoupleMonogram(coupleNames);
  const headline = options.headline?.trim() || DEFAULT_QR_HEADLINE;
  const instruction = options.instruction?.trim() || DEFAULT_QR_INSTRUCTION;
  const url = buildPhotoboothPublicUrl(options.invitationSlug, options.origin);
  const shortUrl = formatReadableBoothUrl(url);

  // Preload all template raster artwork in parallel before painting.
  const [
    paperImg,
    topCrownImg,
    crestImg,
    stampBadgeImg,
    dividerImg,
    cornerImg,
    leftFlourishImg,
    rightFlourishImg,
  ] = await Promise.all([
    loadRasterImage(assets.paperTextureUrl),
    loadRasterImage(assets.topCrownUrl),
    loadRasterImage(assets.crestImageUrl),
    loadRasterImage(assets.stampBadgeUrl),
    loadRasterImage(assets.dividerImageUrl),
    loadRasterImage(assets.cornerImageUrl),
    loadRasterImage(assets.leftFlourishUrl),
    loadRasterImage(assets.rightFlourishUrl),
  ]);

  const outerPad = Math.round(w * 0.055);
  const cx = w / 2;
  const contentMaxWidth = w * (isPoster ? 0.7 : 0.74);

  // 1. Base card background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, w, h);

  // 2. Real paper / silk / film texture overlay
  if (paperImg) {
    drawImageCover(ctx, paperImg, 0, 0, w, h, {
      opacity: assets.paperOpacity ?? 0.3,
      blendMode: assets.paperBlendMode ?? "multiply",
    });
  }

  // Soft ambient vignette to enhance print depth without muting the raster texture
  ctx.save();
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.35,
    w * 0.1,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.74
  );
  if (palette.isDarkCard) {
    grad.addColorStop(0, withAlpha(palette.accent, 0.08));
    grad.addColorStop(1, "rgba(0, 0, 0, 0.2)");
  } else {
    grad.addColorStop(0, "rgba(255, 255, 255, 0.32)");
    grad.addColorStop(1, withAlpha(palette.accent, 0.05));
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 3. Structural hairline/arch/editorial border
  drawStructuralFrame(ctx, w, h, assets.frameStyle, palette, isPoster);

  // 4. Genuine raster corner ornaments
  if (cornerImg) {
    const baseCornerSize = isPoster ? 200 : 140;
    const cornerSize = Math.round(baseCornerSize * (assets.cornerScale ?? 1));
    drawCornerOrnaments(
      ctx,
      cornerImg,
      w,
      h,
      outerPad + (isPoster ? 6 : 4),
      cornerSize,
      assets.cornerLayout ?? "four",
      assets.cornerOpacity ?? 0.75
    );
  }

  // 5. Symmetrical lower-flank raster floral sprays / botanicals / ribbons
  const flourishBaseW = isPoster ? 320 : 210;
  const flourishBaseH = isPoster ? 420 : 260;
  const flourishScale = assets.flourishScale ?? 1;
  const flourishOpacity = assets.flourishOpacity ?? 0.65;
  const flourishBlend = assets.flourishBlendMode;
  const flourishCenterY = h - outerPad - (isPoster ? 245 : 145);
  const sideInset = outerPad + (isPoster ? 112 : 76);

  if (leftFlourishImg) {
    drawImageContainCentered(
      ctx,
      leftFlourishImg,
      sideInset,
      flourishCenterY,
      flourishBaseW * flourishScale,
      flourishBaseH * flourishScale,
      { opacity: flourishOpacity, blendMode: flourishBlend }
    );
  }
  if (rightFlourishImg) {
    const mirrorRight =
      Boolean(assets.leftFlourishUrl) && assets.leftFlourishUrl === assets.rightFlourishUrl;
    drawImageContainCentered(
      ctx,
      rightFlourishImg,
      w - sideInset,
      flourishCenterY,
      flourishBaseW * flourishScale,
      flourishBaseH * flourishScale,
      { opacity: flourishOpacity, blendMode: flourishBlend, flipX: mirrorRight }
    );
  }

  // 6. Optional top-right raster postage stamp / seal / sparkle mark
  if (stampBadgeImg) {
    const stampSize = isPoster ? 148 : 98;
    drawImageContainCentered(
      ctx,
      stampBadgeImg,
      w - outerPad - (isPoster ? 108 : 74),
      outerPad + (isPoster ? 114 : 78),
      stampSize,
      stampSize,
      { opacity: 0.9 }
    );
  }

  // 7. Top crown artwork & focal raster crest/wax seal
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  let crestCenterY = isPoster ? 230 : 140;
  let crestMaxSize = isPoster ? 138 : 88;
  if (topCrownImg) {
    const crownMaxW = isPoster ? 250 : 168;
    const crownMaxH = isPoster ? 86 : 52;
    const crownY = isPoster ? 148 : 96;
    drawImageContainCentered(ctx, topCrownImg, cx, crownY, crownMaxW, crownMaxH, {
      opacity: 0.92,
    });
    crestCenterY = isPoster ? 268 : 166;
    crestMaxSize = isPoster ? 128 : 80;
  }

  if (crestImg) {
    drawImageContainCentered(ctx, crestImg, cx, crestCenterY, crestMaxSize, crestMaxSize, {
      opacity: 0.98,
      blendMode: assets.crestBlendMode,
    });
  } else {
    drawFallbackMonogramCircle(
      ctx,
      cx,
      crestCenterY,
      isPoster ? 104 : 68,
      monogram,
      palette,
      headingFont
    );
  }

  const crestBottomY = crestCenterY + crestMaxSize / 2;
  const eyebrowY = crestBottomY + (isPoster ? 44 : 26);
  const eyebrowText = (theme.mastheadLabel ?? "PHOTOBOOTH STUDIO").toUpperCase();
  ctx.fillStyle = palette.accent;
  ctx.font = `600 ${isPoster ? 24 : 17}px ${bodyFont}`;
  drawTrackedText(ctx, eyebrowText, cx, eyebrowY, isPoster ? 6 : 3.5);

  // 8. Headline
  const kickerY = eyebrowY + (isPoster ? 86 : 46);
  ctx.fillStyle = palette.ink;
  ctx.textAlign = "center";
  drawFittedText(
    ctx,
    headline,
    cx,
    kickerY,
    contentMaxWidth,
    isPoster ? 86 : 52,
    isPoster ? 48 : 30,
    (size) =>
      compositionId === "magazine-cover-issue" ||
      compositionId === "celebration-confetti-arch" ||
      compositionId === "atelier-proof-sheet"
        ? `700 ${size}px ${headingFont}`
        : `italic 500 ${size}px ${headingFont}`
  );

  // 9. Raster divider artwork (or minimal hairline rule if image absent)
  const dividerY = kickerY + (isPoster ? 66 : 36);
  if (dividerImg) {
    drawImageContainCentered(
      ctx,
      dividerImg,
      cx,
      dividerY,
      isPoster ? 380 : 230,
      isPoster ? 54 : 34,
      { opacity: 0.9 }
    );
  } else {
    ctx.save();
    ctx.strokeStyle = withAlpha(palette.accent, 0.45);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - (isPoster ? 110 : 72), dividerY);
    ctx.lineTo(cx + (isPoster ? 110 : 72), dividerY);
    ctx.stroke();
    ctx.restore();
  }

  // 10. High-contrast QR Code Panel
  const qrSize = isPoster ? 700 : 408;
  const qrPad = isPoster ? 46 : 24;
  const qrBoxSize = qrSize + qrPad * 2;
  const qrBoxX = cx - qrBoxSize / 2;
  const qrBoxY = dividerY + (isPoster ? 60 : 28);
  const boxRadius =
    compositionId === "magazine-cover-issue" ||
    compositionId === "atelier-proof-sheet" ||
    compositionId === "noir-cinema-frame"
      ? 4
      : compositionId === "sage-herbarium" ||
          compositionId === "garden-conservatory" ||
          compositionId === "terracotta-sun-arch" ||
          compositionId === "celebration-confetti-arch"
        ? 28
        : 14;

  // Soft elevation shadow for tactile print feel
  ctx.save();
  ctx.shadowColor = palette.isDarkCard
    ? "rgba(0, 0, 0, 0.42)"
    : "rgba(28, 22, 16, 0.09)";
  ctx.shadowBlur = isPoster ? 38 : 24;
  ctx.shadowOffsetY = isPoster ? 14 : 8;
  ctx.fillStyle = palette.qrBoxBackground;
  drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, boxRadius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = palette.qrBoxBorder;
  ctx.lineWidth = compositionId === "celebration-confetti-arch" ? 5 : 2.2;
  drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, boxRadius);
  ctx.stroke();
  ctx.restore();

  // Render crisp QR code onto an offscreen canvas then blit cleanly
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, url, {
    width: qrSize,
    margin: 1,
    errorCorrectionLevel: "H",
    color: {
      dark: palette.qrDarkColor,
      light: palette.qrLightColor,
    },
  });
  ctx.drawImage(qrCanvas, qrBoxX + qrPad, qrBoxY + qrPad, qrSize, qrSize);

  // Subtle pill badge centered on bottom edge of QR frame
  const badgeW = isPoster ? 290 : 204;
  const badgeH = isPoster ? 48 : 34;
  const badgeX = cx - badgeW / 2;
  const badgeY = qrBoxY + qrBoxSize - badgeH / 2;
  ctx.save();
  ctx.fillStyle = palette.accent;
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
  ctx.fill();
  ctx.fillStyle = palette.isDarkCard ? palette.background : "#FFFFFF";
  ctx.font = `700 ${isPoster ? 20 : 14}px ${bodyFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawTrackedText(ctx, "PINDAI DI SINI", cx, badgeY + badgeH / 2 + 1, isPoster ? 3 : 2);
  ctx.restore();

  // 11. Instruction Copy
  const instructionY = qrBoxY + qrBoxSize + (isPoster ? 88 : 44);
  ctx.fillStyle = palette.muted;
  ctx.textAlign = "center";
  ctx.font = `500 ${isPoster ? 29 : 19}px ${bodyFont}`;
  const afterInstructionY = drawWrappedText(
    ctx,
    instruction,
    cx,
    instructionY,
    contentMaxWidth,
    isPoster ? 42 : 26,
    2
  );

  // 12. Couple Names & Date Footer
  const namesY = isPoster
    ? Math.max(afterInstructionY + 76, 1700)
    : Math.max(afterInstructionY + 28, 936);

  ctx.fillStyle = palette.ink;
  ctx.textAlign = "center";
  drawFittedText(
    ctx,
    coupleNames,
    cx,
    namesY,
    contentMaxWidth,
    isPoster ? 72 : 44,
    isPoster ? 38 : 26,
    (size) =>
      compositionId === "magazine-cover-issue" || compositionId === "noir-cinema-frame"
        ? `600 ${size}px ${headingFont}`
        : `italic 500 ${size}px ${headingFont}`
  );

  if (displayDate) {
    const dateY = namesY + (isPoster ? 60 : 40);
    ctx.fillStyle = palette.muted;
    ctx.font = `600 ${isPoster ? 24 : 17}px ${bodyFont}`;
    drawTrackedText(ctx, displayDate.toUpperCase(), cx, dateY, isPoster ? 4 : 2.5);
  }

  // Readable URL footer line + discreet brand caption
  const urlFooterY = isPoster ? h - 208 : displayDate ? 1028 : 1006;
  ctx.fillStyle = palette.accent;
  ctx.font = `500 ${isPoster ? 22 : 16}px ${bodyFont}`;
  drawFittedText(
    ctx,
    shortUrl,
    cx,
    urlFooterY,
    w * 0.72,
    isPoster ? 22 : 16,
    isPoster ? 15 : 12,
    (size) => `500 ${size}px ${bodyFont}`
  );

  ctx.fillStyle = withAlpha(palette.muted, 0.72);
  ctx.font = `500 ${isPoster ? 17 : 13}px ${bodyFont}`;
  drawTrackedText(
    ctx,
    "KALANIKAH PHOTOBOOTH STUDIO",
    cx,
    isPoster ? h - 156 : 1068,
    isPoster ? 3.5 : 2.5
  );

  return { url, theme };
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Gagal membuat gambar PNG dari QR code."));
      }
    }, "image/png");
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
