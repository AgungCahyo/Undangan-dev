import { extractCoupleMonogram } from "../presets/template-presets";
import type {
  PhotoboothFramePreset,
  PhotoboothLayoutPreset,
  PhotoboothMetadata,
  PhotoboothThemeTokens,
} from "../types";

export interface ResolvedFramePalette {
  background: string;
  ink: string;
  muted: string;
  accent: string;
  hairline: string;
}

export function resolveFramePalette(
  frame: PhotoboothFramePreset,
  theme: PhotoboothThemeTokens
): ResolvedFramePalette {
  if (frame.surfacePolarity === "ivory") {
    return {
      background: "#FCFAF6",
      ink: "#1E1B18",
      muted: "#6B655D",
      accent: theme.frameAccentColor,
      hairline: "rgba(30, 27, 24, 0.18)",
    };
  }
  if (frame.surfacePolarity === "noir") {
    return {
      background: "#121213",
      ink: "#F6F3EC",
      muted: "#ABA49A",
      accent: theme.accentColor,
      hairline: "rgba(246, 243, 236, 0.24)",
    };
  }
  return {
    background: theme.frameBackgroundColor,
    ink: theme.frameInkColor,
    muted: theme.frameMutedColor,
    accent: theme.frameAccentColor,
    hairline: withAlpha(theme.frameInkColor, 0.2),
  };
}

function withAlpha(hexOrColor: string, alpha: number): string {
  const clean = hexOrColor.trim();
  const match = /^#([0-9a-f]{6})$/i.exec(clean);
  if (!match) return hexOrColor;
  const intVal = parseInt(match[1], 16);
  const r = (intVal >> 16) & 255;
  const g = (intVal >> 8) & 255;
  const b = intVal & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawBotanicalSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rotationRad: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = withAlpha(color, 0.18);
  ctx.lineWidth = 2;

  // Stem curve
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(38, -22, 86, -42);
  ctx.stroke();

  // Four symmetric leaves along stem
  const leaves: Array<[number, number, number, number]> = [
    [22, -11, -0.8, 1],
    [38, -19, 0.55, 0.92],
    [54, -27, -0.65, 0.84],
    [70, -35, 0.45, 0.72],
  ];
  for (const [lx, ly, angle, size] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14, -14, 30, -4);
    ctx.quadraticCurveTo(14, 12, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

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
  ctx.lineWidth = 2.4;

  // Stepped classical corner bracket
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, size * 0.28);
  ctx.lineTo(size * 0.28, size * 0.28);
  ctx.lineTo(size * 0.28, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();

  // Inner diamond flourish
  ctx.fillStyle = color;
  ctx.beginPath();
  const cx = size * 0.14;
  const cy = size * 0.14;
  const r = size * 0.08;
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawTerracottaArch(
  ctx: CanvasRenderingContext2D,
  layout: PhotoboothLayoutPreset,
  color: string
) {
  const { canvasWidth, canvasHeight } = layout;
  const inset = Math.round(canvasWidth * 0.032);
  ctx.save();
  ctx.strokeStyle = withAlpha(color, 0.55);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const radius = Math.min(48, Math.round(canvasWidth * 0.04));
  ctx.roundRect(inset, inset, canvasWidth - inset * 2, canvasHeight - inset * 2, radius);
  ctx.stroke();

  ctx.fillStyle = withAlpha(color, 0.11);
  ctx.beginPath();
  ctx.arc(canvasWidth - inset * 1.1, canvasHeight - inset * 0.6, canvasWidth * 0.11, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(inset * 1.1, inset * 0.8, canvasWidth * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Paints the base frame surface (before photos are placed into slots).
 */
export function paintFrameBackground(
  ctx: CanvasRenderingContext2D,
  layout: PhotoboothLayoutPreset,
  frame: PhotoboothFramePreset,
  theme: PhotoboothThemeTokens
): ResolvedFramePalette {
  const palette = resolveFramePalette(frame, theme);
  const { canvasWidth: w, canvasHeight: h } = layout;

  ctx.save();
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fiber grain via lightweight horizontal hairlines (zero external asset needed).
  if (frame.ornamentStyle !== "editorial") {
    ctx.strokeStyle = withAlpha(palette.ink, 0.018);
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  if (frame.ornamentStyle === "terracotta") {
    drawTerracottaArch(ctx, layout, palette.accent);
  }

  ctx.restore();
  return palette;
}

/**
 * Paints slot borders, corner ornaments, monogram seal, and dynamic wedding metadata
 * after photos are drawn into the layout slots.
 */
export function paintFrameOverlay(
  ctx: CanvasRenderingContext2D,
  layout: PhotoboothLayoutPreset,
  frame: PhotoboothFramePreset,
  theme: PhotoboothThemeTokens,
  metadata: PhotoboothMetadata,
  palette: ResolvedFramePalette
): void {
  const { canvasWidth: w, canvasHeight: h, slots, paddingTop, paddingBottom } = layout;
  const lineW = Math.max(1.5, Math.round(w * frame.borderRatio));
  const outerInset = Math.round(w * 0.028);

  ctx.save();

  // Frame border treatment per style
  if (frame.ornamentStyle === "monogram") {
    ctx.strokeStyle = withAlpha(palette.accent, 0.65);
    ctx.lineWidth = lineW;
    ctx.strokeRect(outerInset, outerInset, w - outerInset * 2, h - outerInset * 2);
    const inner = outerInset + 10;
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(inner, inner, w - inner * 2, h - inner * 2);
  } else if (frame.ornamentStyle === "heritage") {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = lineW;
    ctx.strokeRect(outerInset, outerInset, w - outerInset * 2, h - outerInset * 2);
    const cornerSize = Math.round(w * 0.068);
    drawHeritageCorner(ctx, outerInset + 12, outerInset + 12, cornerSize, 1, 1, palette.accent);
    drawHeritageCorner(ctx, w - outerInset - 12, outerInset + 12, cornerSize, -1, 1, palette.accent);
    drawHeritageCorner(ctx, outerInset + 12, h - outerInset - 12, cornerSize, 1, -1, palette.accent);
    drawHeritageCorner(
      ctx,
      w - outerInset - 12,
      h - outerInset - 12,
      cornerSize,
      -1,
      -1,
      palette.accent
    );
  } else if (frame.ornamentStyle === "botanical") {
    ctx.strokeStyle = withAlpha(palette.accent, 0.36);
    ctx.lineWidth = 2;
    ctx.strokeRect(outerInset, outerInset, w - outerInset * 2, h - outerInset * 2);
    const scale = w / 1100;
    drawBotanicalSprig(ctx, outerInset + 8, outerInset + 48 * scale, scale, -0.1, palette.accent);
    drawBotanicalSprig(
      ctx,
      w - outerInset - 8,
      outerInset + 48 * scale,
      scale,
      Math.PI + 0.1,
      palette.accent
    );
    drawBotanicalSprig(
      ctx,
      outerInset + 12,
      h - outerInset - 44 * scale,
      scale * 0.92,
      -0.3,
      palette.accent
    );
    drawBotanicalSprig(
      ctx,
      w - outerInset - 12,
      h - outerInset - 44 * scale,
      scale * 0.92,
      Math.PI + 0.3,
      palette.accent
    );
  } else if (frame.ornamentStyle === "editorial") {
    // Bold hairline rules top and bottom like an editorial spread
    ctx.strokeStyle = withAlpha(palette.ink, 0.25);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(layout.paddingX, paddingTop - 22);
    ctx.lineTo(w - layout.paddingX, paddingTop - 22);
    ctx.moveTo(layout.paddingX, h - paddingBottom + 24);
    ctx.lineTo(w - layout.paddingX, h - paddingBottom + 24);
    ctx.stroke();
  } else if (frame.ornamentStyle === "minimal") {
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(outerInset, outerInset, w - outerInset * 2, h - outerInset * 2);
  }

  // Subtle inset edge around every photo slot
  ctx.strokeStyle = withAlpha(palette.ink, frame.ornamentStyle === "editorial" ? 0.18 : 0.12);
  ctx.lineWidth = frame.ornamentStyle === "editorial" ? 1.5 : 2;
  for (const slot of slots) {
    ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);
  }

  // Header caption inside paddingTop
  if (frame.showHeaderMeta) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const headerY = Math.round(paddingTop * 0.56);
    if (frame.ornamentStyle === "editorial") {
      ctx.font = `600 ${Math.round(w * 0.017)}px ${theme.bodyFont}`;
      ctx.fillStyle = palette.accent;
      ctx.fillText("SPECIAL EDITION  ·  PHOTOBOOTH STUDIO", w / 2, headerY - 4);
    } else {
      ctx.font = `500 ${Math.round(w * 0.0155)}px ${theme.bodyFont}`;
      ctx.fillStyle = palette.muted;
      ctx.fillText("THE WEDDING CELEBRATION", w / 2, headerY);
    }
  }

  // Footer typography zone
  const footerTop = h - paddingBottom;
  const footerCenterY = footerTop + Math.round(paddingBottom * 0.5);
  const monogram = extractCoupleMonogram(metadata.coupleNames);

  if (frame.showMonogram) {
    const badgeR = Math.round(Math.min(w, paddingBottom) * 0.14);
    const badgeY = footerTop + Math.round(paddingBottom * 0.23);
    ctx.beginPath();
    ctx.arc(w / 2, badgeY, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = palette.background;
    ctx.fill();
    ctx.strokeStyle = withAlpha(palette.accent, 0.72);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.round(badgeR * 0.66)}px ${theme.headingFont}`;
    ctx.fillStyle = palette.accent;
    ctx.fillText(monogram, w / 2, badgeY + 1);
  }

  const namesY = frame.showMonogram
    ? footerTop + Math.round(paddingBottom * 0.54)
    : footerCenterY - Math.round(paddingBottom * 0.1);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const maxTextWidth = w - layout.paddingX * 2;
  const nameFontSize = Math.round(
    Math.max(30, Math.min(52, w * (frame.ornamentStyle === "editorial" ? 0.044 : 0.042)))
  );
  ctx.font =
    frame.ornamentStyle === "editorial"
      ? `600 ${nameFontSize}px ${theme.headingFont}`
      : `italic 500 ${nameFontSize}px ${theme.headingFont}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText(metadata.coupleNames, w / 2, namesY, maxTextWidth);

  const metaLine = [metadata.displayDate, metadata.guestName ? `Tamu: ${metadata.guestName}` : ""]
    .filter(Boolean)
    .join("  ·  ");

  if (metaLine) {
    ctx.font = `500 ${Math.round(Math.max(15, w * 0.0155))}px ${theme.bodyFont}`;
    ctx.fillStyle = palette.muted;
    ctx.fillText(metaLine.toUpperCase(), w / 2, footerTop + Math.round(paddingBottom * 0.73), maxTextWidth);
  }

  // Discreet single-line studio signature near bottom edge
  ctx.font = `500 ${Math.round(Math.max(11, w * 0.0105))}px ${theme.bodyFont}`;
  ctx.fillStyle = withAlpha(palette.muted, 0.72);
  ctx.fillText(metadata.watermarkLabel.toUpperCase(), w / 2, h - Math.round(paddingBottom * 0.1));

  ctx.restore();
}
