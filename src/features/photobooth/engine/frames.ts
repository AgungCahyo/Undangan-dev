import { extractCoupleMonogram } from "../presets/template-presets";
import type {
  PhotoboothCompositionId,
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
    if (resolveActiveCompositionId(frame, theme) === "ivory-gallery-mat") {
      return {
        background: theme.frameBackgroundColor,
        ink: theme.frameInkColor,
        muted: theme.frameMutedColor,
        accent: theme.frameAccentColor,
        hairline: withAlpha(theme.frameAccentColor, 0.28),
      };
    }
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

/**
 * Resolves the active template-native composition ID when rendering the
 * template's default frame family, or returns null when the guest manually
 * selected a different frame family override.
 */
export function resolveActiveCompositionId(
  frame: PhotoboothFramePreset,
  theme: PhotoboothThemeTokens
): PhotoboothCompositionId | null {
  if (!theme.compositionId) return null;
  return frame.id === theme.defaultFrame ? theme.compositionId : null;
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
  leafCount = 4
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = withAlpha(color, 0.16);
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(40, -20, 88, -40);
  ctx.stroke();

  const leaves: Array<[number, number, number, number]> = [
    [20, -10, -0.82, 1],
    [36, -18, 0.56, 0.94],
    [52, -26, -0.68, 0.86],
    [68, -34, 0.48, 0.74],
    [82, -39, -0.22, 0.6],
  ];
  for (let i = 0; i < Math.min(leafCount, leaves.length); i++) {
    const [lx, ly, angle, size] = leaves[i];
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

function drawDelicateCornerSpray(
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
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";

  // Graceful curved twig
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(22, -6, 46, -22);
  ctx.stroke();

  // Three fine slender leaves tucked close to the margin
  const leaves: Array<[number, number, number, number]> = [
    [13, -4, -0.78, 0.82],
    [25, -10, 0.48, 0.72],
    [38, -18, -0.35, 0.62],
  ];
  for (const [lx, ly, angle, size] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(9, -7, 20, -1);
    ctx.quadraticCurveTo(9, 6, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Tiny bud at tip
  ctx.beginPath();
  ctx.arc(48, -23, 2, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, alpha * 0.8);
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
  ctx.strokeStyle = withAlpha(color, 0.88);
  ctx.fillStyle = withAlpha(color, 0.14);
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Scalloped fan outline
  ctx.beginPath();
  const fanSpan = Math.PI * 0.88;
  const startA = -Math.PI / 2 - fanSpan / 2;
  const endA = -Math.PI / 2 + fanSpan / 2;
  ctx.moveTo(0, r * 0.42);
  const lobes = 7;
  for (let i = 0; i <= lobes; i++) {
    const t0 = i / lobes;
    const a = startA + (endA - startA) * t0;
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

  // Radiating engraved ribs
  ctx.lineWidth = 1;
  ctx.strokeStyle = withAlpha(color, 0.55);
  for (let i = 1; i < lobes; i++) {
    const a = startA + (endA - startA) * (i / lobes);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.42);
    ctx.lineTo(Math.cos(a) * (r * 0.96), Math.sin(a) * (r * 0.96) + r * 0.25);
    ctx.stroke();
  }

  // Hinge wings + tiny pearl dot
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, r * 0.44);
  ctx.lineTo(r * 0.34, r * 0.44);
  ctx.strokeStyle = withAlpha(color, 0.78);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, r * 0.58, Math.max(2, r * 0.12), 0, Math.PI * 2);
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
  ctx.lineWidth = 2.4;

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

function drawKawungRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = withAlpha(color, 0.85);
  ctx.fillStyle = withAlpha(color, 0.16);
  ctx.lineWidth = 1.8;

  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
    ctx.beginPath();
    ctx.ellipse(r * 0.56, 0, r * 0.44, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const radius = i % 2 === 0 ? size : size * 0.26;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawOctagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawWaxSealPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  const lobes = 12;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const wobble = 1 + Math.sin(a * lobes) * 0.065;
    const px = cx + Math.cos(a) * r * wobble;
    const py = cy + Math.sin(a) * r * wobble;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawTerracottaArch(
  ctx: CanvasRenderingContext2D,
  layout: PhotoboothLayoutPreset,
  color: string,
  includeSunDisc: boolean
) {
  const { canvasWidth: w, canvasHeight: h } = layout;
  const inset = Math.round(w * 0.032);
  ctx.save();
  ctx.strokeStyle = withAlpha(color, 0.55);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const radius = Math.min(54, Math.round(w * 0.045));
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, radius);
  ctx.stroke();

  if (includeSunDisc) {
    ctx.fillStyle = withAlpha(color, 0.14);
    ctx.beginPath();
    ctx.arc(w - inset * 1.15, h - inset * 0.65, w * 0.125, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = withAlpha(color, 0.3);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w - inset * 1.15, h - inset * 0.65, w * 0.16, Math.PI * 0.9, Math.PI * 1.75);
    ctx.stroke();

    ctx.fillStyle = withAlpha(color, 0.11);
    ctx.beginPath();
    ctx.arc(inset * 1.15, inset * 0.85, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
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
  const compositionId = resolveActiveCompositionId(frame, theme);
  const { canvasWidth: w, canvasHeight: h } = layout;

  ctx.save();
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fiber grain for tactile wedding stationery templates.
  if (
    compositionId !== "magazine-cover-issue" &&
    compositionId !== "noir-cinema-frame" &&
    compositionId !== "atelier-proof-sheet" &&
    compositionId !== "navy-maritime-crest" &&
    frame.ornamentStyle !== "editorial"
  ) {
    const step = compositionId === "letter-wax-seal" ? 18 : 24;
    ctx.strokeStyle = withAlpha(palette.ink, compositionId === "letter-wax-seal" ? 0.028 : 0.016);
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  // Template-native background washes (always pure procedural Canvas 2D).
  if (compositionId === "navy-maritime-crest") {
    // Deep oceanic vignette with soft moonlight sheen near top center
    const depth = ctx.createRadialGradient(w * 0.5, h * 0.36, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    depth.addColorStop(0, "rgba(41, 76, 99, 0.42)");
    depth.addColorStop(0.55, "rgba(19, 43, 67, 0.25)");
    depth.addColorStop(1, "rgba(5, 11, 18, 0.55)");
    ctx.fillStyle = depth;
    ctx.fillRect(0, 0, w, h);

    // Subtle engraved horizon lines near bottom margin
    ctx.strokeStyle = withAlpha(palette.accent, 0.06);
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (compositionId === "ivory-gallery-mat") {
    // Warm cotton paper glow
    const cotton = ctx.createRadialGradient(w * 0.5, h * 0.28, w * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    cotton.addColorStop(0, "rgba(255, 255, 255, 0.42)");
    cotton.addColorStop(1, "rgba(200, 194, 175, 0.18)");
    ctx.fillStyle = cotton;
    ctx.fillRect(0, 0, w, h);
  } else if (compositionId === "terracotta-sun-arch") {
    drawTerracottaArch(ctx, layout, palette.accent, true);
  } else if (compositionId === "celebration-confetti-arch") {
    drawTerracottaArch(ctx, layout, palette.accent, false);
    const glow = ctx.createRadialGradient(w * 0.85, h * 0.08, 10, w * 0.85, h * 0.08, w * 0.34);
    glow.addColorStop(0, withAlpha(palette.accent, 0.14));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  } else if (compositionId === "noir-cinema-frame") {
    // 35mm cinema sprocket perforations subtly recessed into left/right margins
    const holeW = Math.round(w * 0.016);
    const holeH = Math.round(w * 0.024);
    const pitch = Math.round(w * 0.064);
    ctx.fillStyle = withAlpha(palette.ink, 0.08);
    for (let y = Math.round(h * 0.06); y < h - Math.round(h * 0.06); y += pitch) {
      ctx.beginPath();
      ctx.roundRect(Math.round(w * 0.018), y, holeW, holeH, 3);
      ctx.roundRect(w - Math.round(w * 0.018) - holeW, y, holeW, holeH, 3);
      ctx.fill();
    }
  } else if (compositionId === "riviera-postcard") {
    // Diagonal faint sun wash along top edge
    const sun = ctx.createLinearGradient(0, 0, w, h * 0.25);
    sun.addColorStop(0, withAlpha(palette.accent, 0.09));
    sun.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h * 0.28);
  } else if (compositionId === "burgundy-crest-velvet") {
    const matte = ctx.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, Math.max(w, h) * 0.72);
    matte.addColorStop(0, "rgba(255,255,255,0)");
    matte.addColorStop(1, withAlpha(palette.accent, 0.06));
    ctx.fillStyle = matte;
    ctx.fillRect(0, 0, w, h);
  } else if (!compositionId && frame.ornamentStyle === "terracotta") {
    drawTerracottaArch(ctx, layout, palette.accent, true);
  }

  ctx.restore();
  return palette;
}

function drawCompositionBorder(
  ctx: CanvasRenderingContext2D,
  layout: PhotoboothLayoutPreset,
  frame: PhotoboothFramePreset,
  palette: ResolvedFramePalette,
  compositionId: PhotoboothCompositionId | null,
  metadata: PhotoboothMetadata,
  theme: PhotoboothThemeTokens
) {
  const { canvasWidth: w, canvasHeight: h, slots, paddingX, paddingTop, paddingBottom } = layout;
  const lineW = Math.max(1.5, Math.round(w * frame.borderRatio));
  const outer = Math.round(w * 0.028);

  switch (compositionId) {
    case "sage-herbarium": {
      const topArchR = Math.round(w * 0.08);
      ctx.strokeStyle = withAlpha(palette.accent, 0.42);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(outer, outer, w - outer * 2, h - outer * 2, [topArchR, topArchR, 8, 8]);
      ctx.stroke();

      const scale = w / 1080;
      drawBotanicalSprig(ctx, outer + 10, outer + 58 * scale, scale * 1.04, -0.06, palette.accent, 5);
      drawBotanicalSprig(ctx, w - outer - 10, outer + 58 * scale, scale * 1.04, Math.PI + 0.06, palette.accent, 5);
      drawBotanicalSprig(ctx, outer + 14, h - outer - 40 * scale, scale * 0.85, -0.32, palette.accent, 4);
      drawBotanicalSprig(ctx, w - outer - 14, h - outer - 40 * scale, scale * 0.85, Math.PI + 0.32, palette.accent, 4);
      break;
    }

    case "gold-atelier-frame": {
      ctx.strokeStyle = withAlpha(palette.accent, 0.78);
      ctx.lineWidth = lineW;
      ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      const inner = outer + 11;
      ctx.strokeStyle = withAlpha(palette.accent, 0.42);
      ctx.lineWidth = 1.4;
      ctx.strokeRect(inner, inner, w - inner * 2, h - inner * 2);
      const pin = 7;
      for (const [px, py] of [
        [outer, outer],
        [w - outer, outer],
        [outer, h - outer],
        [w - outer, h - outer],
      ]) {
        drawDiamond(ctx, px, py, pin, palette.accent);
      }
      break;
    }

    case "ivory-gallery-mat": {
      // Soft organic rounded hairline border echoing Minimal Ivory atelier framing
      const archR = Math.round(w * 0.048);
      ctx.strokeStyle = withAlpha(palette.accent, 0.36);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(outer, outer, w - outer * 2, h - outer * 2, [archR, archR, 14, 14]);
      ctx.stroke();

      // Delicate inner mat hairline around each photo slot
      ctx.strokeStyle = withAlpha(palette.ink, 0.15);
      ctx.lineWidth = 1;
      for (const s of slots) {
        ctx.strokeRect(s.x - 8, s.y - 8, s.width + 16, s.height + 16);
      }

      // Fine botanical corner sprays tucked strictly outside the photo safe zone
      const sprayScale = Math.max(0.65, Math.min(1.05, w / 1180));
      drawDelicateCornerSpray(ctx, outer + 18, outer + 38 * sprayScale, sprayScale, 0.28, palette.accent, 0.62);
      drawDelicateCornerSpray(ctx, w - outer - 18, outer + 38 * sprayScale, sprayScale, Math.PI - 0.28, palette.accent, 0.62);
      drawDelicateCornerSpray(ctx, outer + 18, h - outer - 22 * sprayScale, sprayScale * 0.9, -0.32, palette.accent, 0.56);
      drawDelicateCornerSpray(ctx, w - outer - 18, h - outer - 22 * sprayScale, sprayScale * 0.9, Math.PI + 0.32, palette.accent, 0.56);
      break;
    }

    case "terracotta-sun-arch": {
      // Top arched line echoing Mediterranean courtyard framing
      const s0 = slots[0];
      if (s0 && slots.length === 1) {
        ctx.strokeStyle = withAlpha(palette.accent, 0.52);
        ctx.lineWidth = 2;
        ctx.strokeRect(s0.x - 10, s0.y - 10, s0.width + 20, s0.height + 20);
      }
      break;
    }

    case "navy-maritime-crest": {
      // Thin antique-gold double border
      ctx.strokeStyle = withAlpha(palette.accent, 0.82);
      ctx.lineWidth = 1.9;
      ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      const inner = outer + 10;
      ctx.strokeStyle = withAlpha(palette.accent, 0.42);
      ctx.lineWidth = 1;
      ctx.strokeRect(inner, inner, w - inner * 2, h - inner * 2);

      // Tiny gold compass diamond pins on outer corners
      for (const [px, py] of [
        [outer, outer],
        [w - outer, outer],
        [outer, h - outer],
        [w - outer, h - outer],
      ]) {
        drawDiamond(ctx, px, py, 5.5, palette.accent);
      }

      // Engraved scallop shell crest centered in top margin (outside photo safe area)
      const shellR = Math.max(14, Math.min(24, Math.round(paddingTop * 0.16)));
      const shellY = Math.round(paddingTop * 0.36);
      drawShellCrest(ctx, w / 2, shellY, shellR, palette.accent);

      // Fine flanking gold rules beside the shell crest
      const ruleGap = shellR * 1.65;
      const ruleLen = Math.min(Math.round(w * 0.16), Math.max(48, Math.round(w * 0.12)));
      ctx.strokeStyle = withAlpha(palette.accent, 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2 - ruleGap - ruleLen, shellY + shellR * 0.18);
      ctx.lineTo(w / 2 - ruleGap, shellY + shellR * 0.18);
      ctx.moveTo(w / 2 + ruleGap, shellY + shellR * 0.18);
      ctx.lineTo(w / 2 + ruleGap + ruleLen, shellY + shellR * 0.18);
      ctx.stroke();

      // Fine botanical corner sprays in antique gold strictly outside the photo safe zone
      const sprayScale = Math.max(0.62, Math.min(1.0, w / 1200));
      drawDelicateCornerSpray(ctx, inner + 12, inner + 32 * sprayScale, sprayScale, 0.25, palette.accent, 0.65);
      drawDelicateCornerSpray(ctx, w - inner - 12, inner + 32 * sprayScale, sprayScale, Math.PI - 0.25, palette.accent, 0.65);
      drawDelicateCornerSpray(ctx, inner + 12, h - inner - 20 * sprayScale, sprayScale * 0.9, -0.32, palette.accent, 0.58);
      drawDelicateCornerSpray(ctx, w - inner - 12, h - inner - 20 * sprayScale, sprayScale * 0.9, Math.PI + 0.32, palette.accent, 0.58);
      break;
    }

    case "burgundy-crest-velvet": {
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = lineW + 0.5;
      ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      ctx.strokeStyle = withAlpha(palette.accent, 0.36);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(outer + 9, outer + 9, w - (outer + 9) * 2, h - (outer + 9) * 2);
      const cs = Math.round(w * 0.068);
      drawHeritageCorner(ctx, outer + 14, outer + 14, cs, 1, 1, palette.accent);
      drawHeritageCorner(ctx, w - outer - 14, outer + 14, cs, -1, 1, palette.accent);
      drawHeritageCorner(ctx, outer + 14, h - outer - 14, cs, 1, -1, palette.accent);
      drawHeritageCorner(ctx, w - outer - 14, h - outer - 14, cs, -1, -1, palette.accent);
      break;
    }

    case "signature-estate": {
      ctx.strokeStyle = withAlpha(palette.accent, 0.55);
      ctx.lineWidth = 1.6;
      ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      const sq = 16;
      ctx.strokeRect(outer - 2, outer - 2, sq, sq);
      ctx.strokeRect(w - outer - sq + 2, outer - 2, sq, sq);
      ctx.strokeRect(outer - 2, h - outer - sq + 2, sq, sq);
      ctx.strokeRect(w - outer - sq + 2, h - outer - sq + 2, sq, sq);
      break;
    }

    case "heritage-kawung-gold": {
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      ctx.strokeStyle = withAlpha(palette.accent, 0.45);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(outer + 10, outer + 10, w - (outer + 10) * 2, h - (outer + 10) * 2);
      const rr = Math.round(w * 0.024);
      drawKawungRosette(ctx, outer + 24, outer + 24, rr, palette.accent);
      drawKawungRosette(ctx, w - outer - 24, outer + 24, rr, palette.accent);
      drawKawungRosette(ctx, outer + 24, h - outer - 24, rr, palette.accent);
      drawKawungRosette(ctx, w - outer - 24, h - outer - 24, rr, palette.accent);
      break;
    }

    case "magazine-cover-issue": {
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(paddingX, paddingTop - 20);
      ctx.lineTo(w - paddingX, paddingTop - 20);
      ctx.stroke();

      ctx.strokeStyle = withAlpha(palette.ink, 0.35);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(paddingX, h - paddingBottom + 20);
      ctx.lineTo(w - paddingX, h - paddingBottom + 20);
      ctx.stroke();

      // Editorial barcode ticks in lower right footer margin
      const bx = w - paddingX - 58;
      const by = h - Math.round(paddingBottom * 0.25);
      ctx.fillStyle = withAlpha(palette.ink, 0.55);
      for (let i = 0; i < 12; i++) {
        const bw = i % 3 === 0 ? 3 : 1.5;
        ctx.fillRect(bx + i * 5, by, bw, 18);
      }
      break;
    }

    case "garden-conservatory": {
      const archInset = outer;
      ctx.strokeStyle = withAlpha(palette.accent, 0.48);
      ctx.lineWidth = 2;
      ctx.strokeRect(archInset, archInset, w - archInset * 2, h - archInset * 2);
      ctx.strokeStyle = withAlpha(palette.accent, 0.24);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(archInset + 10, archInset + 10, w - (archInset + 10) * 2, h - (archInset + 10) * 2);

      // Glasshouse vertical mullion accent ticks along top & bottom edges
      ctx.strokeStyle = withAlpha(palette.accent, 0.32);
      for (const ratio of [0.25, 0.5, 0.75]) {
        const x = Math.round(w * ratio);
        ctx.beginPath();
        ctx.moveTo(x, archInset);
        ctx.lineTo(x, archInset + 10);
        ctx.moveTo(x, h - archInset - 10);
        ctx.lineTo(x, h - archInset);
        ctx.stroke();
      }
      const scale = w / 1080;
      drawBotanicalSprig(ctx, outer + 8, outer + 76 * scale, scale * 0.95, -0.45, palette.accent, 4);
      drawBotanicalSprig(ctx, w - outer - 8, h - outer - 54 * scale, scale * 0.95, Math.PI - 0.45, palette.accent, 4);
      break;
    }

    case "riviera-postcard": {
      ctx.save();
      ctx.setLineDash([12, 8]);
      ctx.strokeStyle = withAlpha(palette.accent, 0.6);
      ctx.lineWidth = 2;
      ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      ctx.restore();

      // Postage stamp box in upper right margin
      const stampW = Math.round(w * 0.088);
      const stampH = Math.round(w * 0.068);
      const sx = w - paddingX - stampW;
      const sy = Math.round((paddingTop - stampH) * 0.45);
      ctx.save();
      ctx.strokeStyle = withAlpha(palette.accent, 0.62);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, sy, stampW, stampH);
      ctx.setLineDash([]);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${Math.round(w * 0.01)}px ${theme.bodyFont}`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(metadata.displayDate ? metadata.displayDate.slice(-4) : "POST", sx + stampW / 2, sy + stampH / 2);
      ctx.restore();
      break;
    }

    case "letter-wax-seal": {
      ctx.strokeStyle = withAlpha(palette.accent, 0.44);
      ctx.lineWidth = 1.8;
      ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      ctx.strokeStyle = withAlpha(palette.ink, 0.14);
      ctx.lineWidth = 1;
      ctx.strokeRect(outer + 12, outer + 12, w - (outer + 12) * 2, h - (outer + 12) * 2);
      break;
    }

    case "atelier-proof-sheet": {
      // Fine-art darkroom registration crop marks around photo grid
      const len = Math.round(w * 0.036);
      const gap = 10;
      ctx.strokeStyle = withAlpha(palette.accent, 0.78);
      ctx.lineWidth = 1.8;
      for (const s of slots) {
        const l = s.x - gap;
        const r = s.x + s.width + gap;
        const t = s.y - gap;
        const b = s.y + s.height + gap;
        ctx.beginPath();
        ctx.moveTo(l, t + len);
        ctx.lineTo(l, t);
        ctx.lineTo(l + len, t);
        ctx.moveTo(r - len, t);
        ctx.lineTo(r, t);
        ctx.lineTo(r, t + len);
        ctx.moveTo(l, b - len);
        ctx.lineTo(l, b);
        ctx.lineTo(l + len, b);
        ctx.moveTo(r - len, b);
        ctx.lineTo(r, b);
        ctx.lineTo(r, b - len);
        ctx.stroke();
      }
      break;
    }

    case "noir-cinema-frame": {
      const insetX = Math.round(w * 0.05);
      ctx.strokeStyle = withAlpha(palette.accent, 0.52);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(insetX, outer, w - insetX * 2, h - outer * 2);
      break;
    }

    case "celebration-confetti-arch": {
      ctx.save();
      ctx.strokeStyle = "#1C1815";
      ctx.lineWidth = Math.max(4, Math.round(w * 0.008));
      ctx.beginPath();
      ctx.roundRect(outer, outer, w - outer * 2, h - outer * 2, Math.round(w * 0.032));
      ctx.stroke();
      ctx.restore();

      const sparkles: Array<[number, number, number, string]> = [
        [outer + 52, outer + 48, 15, "#FFC928"],
        [w - outer - 56, outer + 56, 13, "#E03E1A"],
        [outer + 96, outer + 28, 8, "#1B7A5C"],
        [w - outer - 110, h - paddingBottom * 0.65, 14, "#FFC928"],
        [outer + 88, h - paddingBottom * 0.58, 11, "#B8296B"],
      ];
      for (const [sx, sy, sr, color] of sparkles) {
        drawSparkle(ctx, sx, sy, sr, color);
      }
      break;
    }

    default: {
      if (frame.ornamentStyle === "monogram") {
        ctx.strokeStyle = withAlpha(palette.accent, 0.65);
        ctx.lineWidth = lineW;
        ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
        const inner = outer + 10;
        ctx.strokeStyle = palette.hairline;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(inner, inner, w - inner * 2, h - inner * 2);
      } else if (frame.ornamentStyle === "heritage") {
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = lineW;
        ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
        const cs = Math.round(w * 0.068);
        drawHeritageCorner(ctx, outer + 12, outer + 12, cs, 1, 1, palette.accent);
        drawHeritageCorner(ctx, w - outer - 12, outer + 12, cs, -1, 1, palette.accent);
        drawHeritageCorner(ctx, outer + 12, h - outer - 12, cs, 1, -1, palette.accent);
        drawHeritageCorner(ctx, w - outer - 12, h - outer - 12, cs, -1, -1, palette.accent);
      } else if (frame.ornamentStyle === "botanical") {
        ctx.strokeStyle = withAlpha(palette.accent, 0.36);
        ctx.lineWidth = 2;
        ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
        const scale = w / 1100;
        drawBotanicalSprig(ctx, outer + 8, outer + 48 * scale, scale, -0.1, palette.accent);
        drawBotanicalSprig(ctx, w - outer - 8, outer + 48 * scale, scale, Math.PI + 0.1, palette.accent);
        drawBotanicalSprig(ctx, outer + 12, h - outer - 44 * scale, scale * 0.92, -0.3, palette.accent);
        drawBotanicalSprig(ctx, w - outer - 12, h - outer - 44 * scale, scale * 0.92, Math.PI + 0.3, palette.accent);
      } else if (frame.ornamentStyle === "editorial") {
        ctx.strokeStyle = withAlpha(palette.ink, 0.25);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(paddingX, paddingTop - 22);
        ctx.lineTo(w - paddingX, paddingTop - 22);
        ctx.moveTo(paddingX, h - paddingBottom + 24);
        ctx.lineTo(w - paddingX, h - paddingBottom + 24);
        ctx.stroke();
      } else if (frame.ornamentStyle === "minimal") {
        ctx.strokeStyle = palette.hairline;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);
      }
    }
  }
}

function drawMonogramBadge(
  ctx: CanvasRenderingContext2D,
  w: number,
  footerTop: number,
  paddingBottom: number,
  monogram: string,
  palette: ResolvedFramePalette,
  theme: PhotoboothThemeTokens,
  compositionId: PhotoboothCompositionId | null
) {
  const badgeR = Math.round(Math.min(w, paddingBottom) * 0.14);
  const badgeY = footerTop + Math.round(paddingBottom * 0.23);

  ctx.save();
  if (compositionId === "gold-atelier-frame" || compositionId === "heritage-kawung-gold") {
    drawOctagonPath(ctx, w / 2, badgeY, badgeR * 1.06);
    ctx.fillStyle = palette.background;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawOctagonPath(ctx, w / 2, badgeY, badgeR * 0.88);
    ctx.strokeStyle = withAlpha(palette.accent, 0.45);
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (compositionId === "letter-wax-seal") {
    drawWaxSealPath(ctx, w / 2, badgeY, badgeR * 1.08);
    ctx.fillStyle = withAlpha(palette.accent, 0.92);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w / 2, badgeY, badgeR * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = withAlpha(palette.background, 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.round(badgeR * 0.62)}px ${theme.headingFont}`;
    ctx.fillStyle = palette.background;
    ctx.fillText(monogram, w / 2, badgeY + 1);
    ctx.restore();
    return;
  } else if (compositionId === "signature-estate") {
    // Open typographic monogram flanked by delicate diamond hairlines
    ctx.strokeStyle = withAlpha(palette.accent, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - badgeR * 2.8, badgeY);
    ctx.lineTo(w / 2 - badgeR * 1.1, badgeY);
    ctx.moveTo(w / 2 + badgeR * 1.1, badgeY);
    ctx.lineTo(w / 2 + badgeR * 2.8, badgeY);
    ctx.stroke();
    drawDiamond(ctx, w / 2 - badgeR * 2.8, badgeY, 3.5, palette.accent);
    drawDiamond(ctx, w / 2 + badgeR * 2.8, badgeY, 3.5, palette.accent);
  } else if (compositionId === "navy-maritime-crest") {
    ctx.beginPath();
    ctx.arc(w / 2, badgeY, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = palette.background;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Subtle compass cardinal ticks
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + dx * (badgeR - 4), badgeY + dy * (badgeR - 4));
      ctx.lineTo(w / 2 + dx * (badgeR + 6), badgeY + dy * (badgeR + 6));
      ctx.stroke();
    }
  } else {
    if (compositionId === "burgundy-crest-velvet") {
      ctx.strokeStyle = withAlpha(palette.accent, 0.5);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(w / 2 - badgeR * 3.1, badgeY);
      ctx.lineTo(w / 2 - badgeR * 1.25, badgeY);
      ctx.moveTo(w / 2 + badgeR * 1.25, badgeY);
      ctx.lineTo(w / 2 + badgeR * 3.1, badgeY);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(w / 2, badgeY, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = palette.background;
    ctx.fill();
    ctx.strokeStyle = withAlpha(palette.accent, 0.72);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font =
    compositionId === "signature-estate"
      ? `italic 600 ${Math.round(badgeR * 0.8)}px ${theme.headingFont}`
      : `600 ${Math.round(badgeR * 0.64)}px ${theme.headingFont}`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(monogram, w / 2, badgeY + 1);
  ctx.restore();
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
  const compositionId = resolveActiveCompositionId(frame, theme);

  ctx.save();
  drawCompositionBorder(ctx, layout, frame, palette, compositionId, metadata, theme);

  // Subtle inset edge around every photo slot
  ctx.strokeStyle =
    compositionId === "navy-maritime-crest"
      ? withAlpha(palette.accent, 0.42)
      : withAlpha(
          palette.ink,
          compositionId === "noir-cinema-frame" || frame.ornamentStyle === "editorial" ? 0.22 : 0.12
        );
  ctx.lineWidth = frame.ornamentStyle === "editorial" ? 1.5 : compositionId === "navy-maritime-crest" ? 1.5 : 2;
  for (const slot of slots) {
    ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);
  }

  // Header caption inside paddingTop
  if (frame.showHeaderMeta) {
    ctx.textBaseline = "middle";
    const headerY =
      compositionId === "navy-maritime-crest"
        ? Math.round(paddingTop * 0.72)
        : Math.round(paddingTop * 0.56);
    const mastheadText =
      (compositionId ? theme.mastheadLabel : undefined) ??
      (frame.ornamentStyle === "editorial"
        ? "SPECIAL EDITION  ·  PHOTOBOOTH STUDIO"
        : "THE WEDDING CELEBRATION");

    if (compositionId === "riviera-postcard") {
      ctx.textAlign = "left";
      ctx.font = `600 ${Math.round(w * 0.0145)}px ${theme.bodyFont}`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(mastheadText, layout.paddingX, headerY);
    } else if (compositionId === "magazine-cover-issue" || compositionId === "atelier-proof-sheet") {
      ctx.textAlign = "left";
      ctx.font = `600 ${Math.round(w * 0.0165)}px ${theme.bodyFont}`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(mastheadText, layout.paddingX, headerY - 4);
      ctx.textAlign = "right";
      ctx.font = `500 ${Math.round(w * 0.0125)}px ${theme.bodyFont}`;
      ctx.fillStyle = palette.muted;
      ctx.fillText("PHOTOBOOTH", w - layout.paddingX, headerY - 4);
    } else if (frame.ornamentStyle === "editorial") {
      ctx.textAlign = "center";
      ctx.font = `600 ${Math.round(w * 0.0165)}px ${theme.bodyFont}`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(mastheadText, w / 2, headerY - 4);
    } else {
      ctx.textAlign = "center";
      ctx.font = `500 ${Math.round(w * 0.0155)}px ${theme.bodyFont}`;
      ctx.fillStyle =
        compositionId === "ivory-gallery-mat" || compositionId === "navy-maritime-crest"
          ? palette.accent
          : palette.muted;
      ctx.fillText(mastheadText, w / 2, headerY);
    }
  }

  // Footer typography zone
  const footerTop = h - paddingBottom;
  const footerCenterY = footerTop + Math.round(paddingBottom * 0.5);
  const monogram = extractCoupleMonogram(metadata.coupleNames);

  if (frame.showMonogram) {
    drawMonogramBadge(ctx, w, footerTop, paddingBottom, monogram, palette, theme, compositionId);
  }

  const namesY = frame.showMonogram
    ? footerTop + Math.round(paddingBottom * 0.54)
    : footerCenterY - Math.round(paddingBottom * 0.1);

  const maxTextWidth = w - layout.paddingX * 2;
  const isLeftAligned = compositionId === "magazine-cover-issue";
  const textX = isLeftAligned ? layout.paddingX : w / 2;
  ctx.textAlign = isLeftAligned ? "left" : "center";
  ctx.textBaseline = "middle";

  const nameFontSize = Math.round(
    Math.max(
      30,
      Math.min(
        52,
        w *
          (compositionId === "magazine-cover-issue"
            ? 0.048
            : frame.ornamentStyle === "editorial"
              ? 0.044
              : 0.042)
      )
    )
  );

  ctx.font =
    compositionId === "magazine-cover-issue" || compositionId === "noir-cinema-frame"
      ? `600 ${nameFontSize}px ${theme.headingFont}`
      : `italic 500 ${nameFontSize}px ${theme.headingFont}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText(metadata.coupleNames, textX, namesY, maxTextWidth);

  const metaLine = [metadata.displayDate, metadata.guestName ? `Tamu: ${metadata.guestName}` : ""]
    .filter(Boolean)
    .join("  ·  ");

  if (metaLine) {
    ctx.font = `500 ${Math.round(Math.max(15, w * 0.0155))}px ${theme.bodyFont}`;
    ctx.fillStyle = palette.muted;
    ctx.fillText(
      metaLine.toUpperCase(),
      textX,
      footerTop + Math.round(paddingBottom * 0.73),
      maxTextWidth
    );
  }

  // Discreet single-line studio signature near bottom edge
  ctx.textAlign = isLeftAligned ? "left" : "center";
  ctx.font = `500 ${Math.round(Math.max(11, w * 0.0105))}px ${theme.bodyFont}`;
  ctx.fillStyle = withAlpha(palette.muted, 0.72);
  ctx.fillText(
    metadata.watermarkLabel.toUpperCase(),
    textX,
    h - Math.round(paddingBottom * 0.1)
  );

  ctx.restore();
}
