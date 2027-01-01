import QRCode from "qrcode";
import {
  extractCoupleMonogram,
  resolvePhotoboothTheme,
} from "../presets/template-presets";
import { resolvePhotoboothModalChrome } from "../presets/modal-chrome";
import type { PhotoboothCompositionId, PhotoboothThemeTokens } from "../types";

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

const DEFAULT_FALLBACK_ORIGIN = "https://kalanikah.com";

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
  extension: "png" | "svg"
): string {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "undangan";
  return `qr-photobooth-${safeSlug}-${format}.${extension}`;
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
  const innerSurface = isDarkCard ? theme.surfaceColor : theme.surfaceColor;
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

export async function generateQrSvgMarkup(
  url: string,
  options?: { darkColor?: string; lightColor?: string; margin?: number; width?: number }
): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: options?.margin ?? 2,
    width: options?.width ?? 512,
    color: {
      dark: options?.darkColor ?? "#1A1816",
      light: options?.lightColor ?? "#FFFFFF",
    },
  });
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

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string
) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBotanicalSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rotationRad: number,
  color: string,
  alpha = 0.72
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);
  ctx.scale(scale, scale);
  ctx.strokeStyle = withAlpha(color, alpha);
  ctx.fillStyle = withAlpha(color, alpha * 0.2);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(38, -16, 86, -42);
  ctx.stroke();

  const leaves: Array<[number, number, number, number]> = [
    [18, -8, -0.78, 0.95],
    [36, -16, 0.52, 0.88],
    [54, -26, -0.64, 0.78],
    [70, -34, 0.44, 0.66],
  ];
  for (const [lx, ly, angle, size] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(13, -12, 28, -3);
    ctx.quadraticCurveTo(13, 10, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(88, -43, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, alpha * 0.85);
  ctx.fill();
  ctx.restore();
}

function drawShellCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = withAlpha(color, 0.9);
  ctx.fillStyle = withAlpha(color, 0.14);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  const fanSpan = Math.PI * 0.88;
  const startA = -Math.PI / 2 - fanSpan / 2;
  const endA = -Math.PI / 2 + fanSpan / 2;
  ctx.moveTo(0, r * 0.42);
  const lobes = 7;
  for (let i = 0; i <= lobes; i++) {
    const a = startA + (endA - startA) * (i / lobes);
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r + r * 0.25;
    if (i === 0) {
      ctx.lineTo(px, py);
    } else {
      const prevA = startA + (endA - startA) * ((i - 0.5) / lobes);
      const qx = Math.cos(prevA) * (r * 1.14);
      const qy = Math.sin(prevA) * (r * 1.14) + r * 0.25;
      ctx.quadraticCurveTo(qx, qy, px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 1.2;
  ctx.strokeStyle = withAlpha(color, 0.55);
  for (let i = 1; i < lobes; i++) {
    const a = startA + (endA - startA) * (i / lobes);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.42);
    ctx.lineTo(Math.cos(a) * (r * 0.94), Math.sin(a) * (r * 0.94) + r * 0.25);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, r * 0.58, Math.max(2.5, r * 0.12), 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, 0.92);
  ctx.fill();
  ctx.restore();
}

function drawHeritageCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  flipX: number,
  flipY: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, size * 0.28);
  ctx.lineTo(size * 0.28, size * 0.28);
  ctx.lineTo(size * 0.28, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();
  drawDiamond(ctx, size * 0.14, size * 0.14, size * 0.08, color);
  ctx.restore();
}

function drawCropMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  flipX: number,
  flipY: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, len);
  ctx.lineTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.restore();
}

function drawTemplateFrameDecoration(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  compositionId: PhotoboothCompositionId,
  palette: ResolvedQrCardPalette,
  displayDate: string,
  isPoster: boolean
) {
  const outerPad = Math.round(w * 0.055);
  const innerPad = outerPad + Math.round(w * 0.02);

  // Subtle paper ambient vignette for editorial depth
  ctx.save();
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.35,
    w * 0.1,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.72
  );
  if (palette.isDarkCard) {
    grad.addColorStop(0, withAlpha(palette.accent, 0.09));
    grad.addColorStop(1, "rgba(0, 0, 0, 0.22)");
  } else {
    grad.addColorStop(0, "rgba(255, 255, 255, 0.45)");
    grad.addColorStop(1, withAlpha(palette.accent, 0.06));
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  switch (compositionId) {
    case "sage-herbarium":
    case "garden-conservatory": {
      const archTopR = isPoster ? w * 0.34 : w * 0.18;
      ctx.save();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2.6;
      drawArchPath(ctx, outerPad, outerPad, w - outerPad * 2, h - outerPad * 2, archTopR, 28);
      ctx.stroke();

      ctx.strokeStyle = withAlpha(palette.accent, 0.25);
      ctx.lineWidth = 1.4;
      drawArchPath(
        ctx,
        innerPad,
        innerPad,
        w - innerPad * 2,
        h - innerPad * 2,
        archTopR - 14,
        22
      );
      ctx.stroke();
      ctx.restore();

      const sprigScale = isPoster ? 1.55 : 1.15;
      drawBotanicalSprig(ctx, outerPad + 28, h - outerPad - 24, sprigScale, -0.35, palette.accent, 0.65);
      drawBotanicalSprig(
        ctx,
        w - outerPad - 28,
        h - outerPad - 24,
        sprigScale,
        Math.PI + 0.35,
        palette.accent,
        0.65
      );
      drawBotanicalSprig(ctx, outerPad + 30, outerPad + 160, sprigScale * 0.72, 0.72, palette.accent, 0.45);
      drawBotanicalSprig(
        ctx,
        w - outerPad - 30,
        outerPad + 160,
        sprigScale * 0.72,
        Math.PI - 0.72,
        palette.accent,
        0.45
      );
      break;
    }

    case "ivory-gallery-mat": {
      ctx.save();
      ctx.strokeStyle = withAlpha(palette.accent, 0.45);
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, outerPad, outerPad, w - outerPad * 2, h - outerPad * 2, 16);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(palette.ink, 0.14);
      ctx.lineWidth = 1.2;
      drawRoundedRectPath(ctx, innerPad, innerPad, w - innerPad * 2, h - innerPad * 2, 10);
      ctx.stroke();
      ctx.restore();

      const sc = isPoster ? 1.2 : 0.9;
      drawBotanicalSprig(ctx, outerPad + 20, outerPad + 72, sc, -0.3, palette.accent, 0.42);
      drawBotanicalSprig(ctx, w - outerPad - 20, h - outerPad - 24, sc, Math.PI + 0.3, palette.accent, 0.42);
      break;
    }

    case "terracotta-sun-arch": {
      // Subtle sunlit dome behind top monogram area
      ctx.save();
      ctx.fillStyle = withAlpha(palette.accent, 0.11);
      ctx.beginPath();
      ctx.arc(w / 2, outerPad + (isPoster ? 290 : 170), isPoster ? 250 : 150, Math.PI, 0);
      ctx.fill();

      ctx.strokeStyle = withAlpha(palette.accent, 0.55);
      ctx.lineWidth = 3;
      drawArchPath(
        ctx,
        outerPad,
        outerPad,
        w - outerPad * 2,
        h - outerPad * 2,
        isPoster ? w * 0.42 : w * 0.2,
        36
      );
      ctx.stroke();

      ctx.strokeStyle = withAlpha(palette.accent, 0.26);
      ctx.lineWidth = 1.5;
      drawArchPath(
        ctx,
        innerPad,
        innerPad,
        w - innerPad * 2,
        h - innerPad * 2,
        isPoster ? w * 0.4 : w * 0.18,
        28
      );
      ctx.stroke();
      ctx.restore();
      break;
    }

    case "celebration-confetti-arch": {
      ctx.save();
      // Bold pop espresso frame + warm marigold inner border
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 6;
      drawRoundedRectPath(ctx, outerPad, outerPad, w - outerPad * 2, h - outerPad * 2, 40);
      ctx.stroke();

      ctx.strokeStyle = "#FFC928";
      ctx.lineWidth = 4;
      drawRoundedRectPath(ctx, innerPad, innerPad, w - innerPad * 2, h - innerPad * 2, 28);
      ctx.stroke();

      // Playful confetti accents tucked near corners
      const dots: Array<[number, number, number, string]> = [
        [outerPad + 54, outerPad + 58, 12, "#E03E1A"],
        [outerPad + 92, outerPad + 44, 7, "#FFC928"],
        [w - outerPad - 54, outerPad + 62, 11, "#FFC928"],
        [w - outerPad - 94, outerPad + 48, 7, "#E03E1A"],
        [outerPad + 60, h - outerPad - 54, 10, "#FFC928"],
        [outerPad + 98, h - outerPad - 44, 6, "#E03E1A"],
        [w - outerPad - 58, h - outerPad - 56, 12, "#E03E1A"],
        [w - outerPad - 96, h - outerPad - 42, 7, "#FFC928"],
      ];
      for (const [dx, dy, dr, color] of dots) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case "navy-maritime-crest": {
      ctx.save();
      ctx.strokeStyle = withAlpha(palette.accent, 0.72);
      ctx.lineWidth = 3;
      ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

      ctx.strokeStyle = withAlpha(palette.accent, 0.36);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);
      ctx.restore();

      const sc = isPoster ? 1.2 : 0.88;
      drawBotanicalSprig(ctx, outerPad + 22, outerPad + 68, sc, -0.25, palette.accent, 0.55);
      drawBotanicalSprig(ctx, w - outerPad - 22, outerPad + 68, sc, Math.PI + 0.25, palette.accent, 0.55);
      drawShellCrest(ctx, w / 2, outerPad + (isPoster ? 72 : 52), isPoster ? 28 : 20, palette.accent);
      break;
    }

    case "burgundy-crest-velvet":
    case "heritage-kawung-gold": {
      ctx.save();
      ctx.strokeStyle = withAlpha(palette.accent, 0.65);
      ctx.lineWidth = 2.8;
      ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

      ctx.strokeStyle = withAlpha(palette.accent, 0.32);
      ctx.lineWidth = 1.4;
      ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);
      ctx.restore();

      const cornerSize = isPoster ? 74 : 56;
      drawHeritageCorner(ctx, outerPad, outerPad, cornerSize, 1, 1, palette.accent);
      drawHeritageCorner(ctx, w - outerPad, outerPad, cornerSize, -1, 1, palette.accent);
      drawHeritageCorner(ctx, outerPad, h - outerPad, cornerSize, 1, -1, palette.accent);
      drawHeritageCorner(ctx, w - outerPad, h - outerPad, cornerSize, -1, -1, palette.accent);
      break;
    }

    case "riviera-postcard": {
      ctx.save();
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = withAlpha(palette.accent, 0.65);
      ctx.lineWidth = 3;
      drawRoundedRectPath(ctx, outerPad, outerPad, w - outerPad * 2, h - outerPad * 2, 20);
      ctx.stroke();
      ctx.setLineDash([]);

      // Postcard postage stamp badge at top-right
      const stampW = isPoster ? 116 : 86;
      const stampH = isPoster ? 136 : 98;
      const sx = w - outerPad - stampW - 28;
      const sy = outerPad + 28;
      ctx.strokeStyle = withAlpha(palette.accent, 0.72);
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, stampW, stampH);
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(sx - 6, sy - 6, stampW + 12, stampH + 12);
      ctx.setLineDash([]);

      const yearMatch = /\b(20\d{2})\b/.exec(displayDate);
      const stampYear = yearMatch ? yearMatch[1] : "RSVP";
      ctx.fillStyle = palette.accent;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${Math.round(stampW * 0.16)}px sans-serif`;
      ctx.fillText("AIR", sx + stampW / 2, sy + stampH * 0.34);
      ctx.font = `700 ${Math.round(stampW * 0.28)}px Georgia, serif`;
      ctx.fillText(stampYear, sx + stampW / 2, sy + stampH * 0.62);
      ctx.restore();
      break;
    }

    case "magazine-cover-issue": {
      ctx.save();
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

      // Bold accent masthead bar at very top
      ctx.fillStyle = palette.accent;
      ctx.fillRect(outerPad, outerPad, w - outerPad * 2, isPoster ? 20 : 14);
      ctx.restore();
      break;
    }

    case "atelier-proof-sheet": {
      const markLen = isPoster ? 62 : 44;
      drawCropMark(ctx, outerPad, outerPad, markLen, 1, 1, palette.ink);
      drawCropMark(ctx, w - outerPad, outerPad, markLen, -1, 1, palette.ink);
      drawCropMark(ctx, outerPad, h - outerPad, markLen, 1, -1, palette.ink);
      drawCropMark(ctx, w - outerPad, h - outerPad, markLen, -1, -1, palette.ink);

      ctx.save();
      ctx.strokeStyle = withAlpha(palette.ink, 0.22);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);
      ctx.restore();
      break;
    }

    case "noir-cinema-frame": {
      ctx.save();
      ctx.strokeStyle = withAlpha(palette.accent, 0.55);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(outerPad + 28, outerPad, w - (outerPad + 28) * 2, h - outerPad * 2);

      // Subtle 35mm film sprocket holes along both vertical edges
      const holeW = isPoster ? 22 : 16;
      const holeH = isPoster ? 32 : 24;
      const step = isPoster ? 78 : 60;
      ctx.fillStyle = withAlpha(palette.accent, 0.28);
      for (let y = outerPad + 24; y < h - outerPad - holeH; y += step) {
        drawRoundedRectPath(ctx, outerPad - 10, y, holeW, holeH, 5);
        ctx.fill();
        drawRoundedRectPath(ctx, w - outerPad - holeW + 10, y, holeW, holeH, 5);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case "letter-wax-seal":
    case "gold-atelier-frame":
    case "signature-estate":
    default: {
      ctx.save();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2.8;
      ctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

      ctx.strokeStyle = withAlpha(palette.accent, 0.28);
      ctx.lineWidth = 1.4;
      ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);
      ctx.restore();

      drawDiamond(ctx, outerPad, outerPad, 9, palette.accent);
      drawDiamond(ctx, w - outerPad, outerPad, 9, palette.accent);
      drawDiamond(ctx, outerPad, h - outerPad, 9, palette.accent);
      drawDiamond(ctx, w - outerPad, h - outerPad, 9, palette.accent);
      break;
    }
  }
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
        const rest = [current, ...words.slice(i + 1)].join(" ");
        current = rest;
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

function drawMonogramCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  monogram: string,
  palette: ResolvedQrCardPalette,
  sealShape: "circle" | "octagon" | "square" | "arch" | "wax",
  headingFont: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = palette.accent;
  ctx.fillStyle = palette.isDarkCard
    ? withAlpha(palette.accent, 0.14)
    : withAlpha(palette.accent, 0.08);
  ctx.lineWidth = 2.4;

  const half = size / 2;
  if (sealShape === "octagon") {
    const cut = size * 0.24;
    ctx.beginPath();
    ctx.moveTo(-half + cut, -half);
    ctx.lineTo(half - cut, -half);
    ctx.lineTo(half, -half + cut);
    ctx.lineTo(half, half - cut);
    ctx.lineTo(half - cut, half);
    ctx.lineTo(-half + cut, half);
    ctx.lineTo(-half, half - cut);
    ctx.lineTo(-half, -half + cut);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (sealShape === "square") {
    ctx.fillRect(-half, -half, size, size);
    ctx.strokeRect(-half, -half, size, size);
  } else if (sealShape === "arch") {
    drawArchPath(ctx, -half, -half, size, size, half, 10);
    ctx.fill();
    ctx.stroke();
  } else if (sealShape === "wax") {
    ctx.beginPath();
    ctx.arc(0, 0, half, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, half - 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, half, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = palette.accent;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(size * 0.34)}px ${headingFont}`;
  ctx.fillText(monogram, 0, 2);
  ctx.restore();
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
  const chrome = resolvePhotoboothModalChrome(theme);
  const palette = resolveQrPalette(theme);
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

  // 1. Base card background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, w, h);

  // 2. Template-specific decorative border & ornaments
  drawTemplateFrameDecoration(ctx, w, h, compositionId, palette, displayDate, isPoster);

  const cx = w / 2;
  const contentMaxWidth = w * (isPoster ? 0.72 : 0.76);

  // 3. Top Crest / Monogram & Eyebrow
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  const crestY = isPoster
    ? compositionId === "navy-maritime-crest"
      ? 265
      : 225
    : compositionId === "navy-maritime-crest"
      ? 152
      : 138;
  const crestSize = isPoster ? 104 : 68;
  drawMonogramCrest(ctx, cx, crestY, crestSize, monogram, palette, chrome.sealShape, headingFont);

  const eyebrowY = crestY + crestSize / 2 + (isPoster ? 58 : 32);
  const eyebrowText = (theme.mastheadLabel ?? "PHOTOBOOTH STUDIO").toUpperCase();
  ctx.fillStyle = palette.accent;
  ctx.font = `600 ${isPoster ? 24 : 17}px ${bodyFont}`;
  drawTrackedText(ctx, eyebrowText, cx, eyebrowY, isPoster ? 6 : 3.5);

  // 4. Headline & display title
  const kickerY = eyebrowY + (isPoster ? 92 : 48);
  ctx.fillStyle = palette.ink;
  ctx.textAlign = "center";
  drawFittedText(
    ctx,
    headline,
    cx,
    kickerY,
    contentMaxWidth,
    isPoster ? 88 : 52,
    isPoster ? 48 : 32,
    (size) =>
      compositionId === "magazine-cover-issue" ||
      compositionId === "celebration-confetti-arch" ||
      compositionId === "atelier-proof-sheet"
        ? `700 ${size}px ${headingFont}`
        : `italic 500 ${size}px ${headingFont}`
  );

  // Hairline divider under headline
  const dividerY = kickerY + (isPoster ? 72 : 38);
  ctx.save();
  ctx.strokeStyle = withAlpha(palette.accent, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - (isPoster ? 120 : 76), dividerY);
  ctx.lineTo(cx + (isPoster ? 120 : 76), dividerY);
  ctx.stroke();
  drawDiamond(ctx, cx, dividerY, isPoster ? 7 : 5, palette.accent);
  ctx.restore();

  // 5. High-contrast QR Code Panel
  const qrSize = isPoster ? 720 : 420;
  const qrPad = isPoster ? 46 : 26;
  const qrBoxSize = qrSize + qrPad * 2;
  const qrBoxX = cx - qrBoxSize / 2;
  const qrBoxY = isPoster ? dividerY + 76 : dividerY + 28;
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
    : "rgba(28, 22, 16, 0.08)";
  ctx.shadowBlur = isPoster ? 38 : 24;
  ctx.shadowOffsetY = isPoster ? 14 : 8;
  ctx.fillStyle = palette.qrBoxBackground;
  drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, boxRadius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = palette.qrBoxBorder;
  ctx.lineWidth = compositionId === "celebration-confetti-arch" ? 5 : 2.5;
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

  // Small subtle label badge centered on bottom edge of QR frame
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

  // 6. Instruction Copy
  const instructionY = qrBoxY + qrBoxSize + (isPoster ? 92 : 46);
  ctx.fillStyle = palette.muted;
  ctx.textAlign = "center";
  ctx.font = `500 ${isPoster ? 30 : 20}px ${bodyFont}`;
  const afterInstructionY = drawWrappedText(
    ctx,
    instruction,
    cx,
    instructionY,
    contentMaxWidth,
    isPoster ? 44 : 28,
    2
  );

  // 7. Couple Names & Date Footer
  const namesY = isPoster
    ? Math.max(afterInstructionY + 86, h - 380)
    : Math.max(afterInstructionY + 34, 944);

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
    const dateY = namesY + (isPoster ? 62 : 40);
    ctx.fillStyle = palette.muted;
    ctx.font = `600 ${isPoster ? 25 : 17}px ${bodyFont}`;
    drawTrackedText(ctx, displayDate.toUpperCase(), cx, dateY, isPoster ? 4 : 2.5);
  }

  // Readable URL footer line + discreet brand caption
  const urlFooterY = isPoster ? h - 204 : displayDate ? 1032 : 1012;
  ctx.fillStyle = palette.accent;
  ctx.font = `500 ${isPoster ? 23 : 16}px ${bodyFont}`;
  drawFittedText(
    ctx,
    shortUrl,
    cx,
    urlFooterY,
    w * 0.78,
    isPoster ? 23 : 16,
    isPoster ? 16 : 12,
    (size) => `500 ${size}px ${bodyFont}`
  );

  ctx.fillStyle = withAlpha(palette.muted, 0.72);
  ctx.font = `500 ${isPoster ? 17 : 13}px ${bodyFont}`;
  drawTrackedText(
    ctx,
    "KALANIKAH PHOTOBOOTH STUDIO",
    cx,
    isPoster ? h - 150 : 1068,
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
