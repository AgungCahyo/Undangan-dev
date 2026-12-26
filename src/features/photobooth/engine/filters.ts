import { buildCssFilterString, getFilterPreset } from "../presets/filter-presets";
import type { PhotoboothFilterId, PhotoboothFilterPreset } from "../types";
import { supportsCanvasFilter } from "./camera";

export { buildCssFilterString };

/**
 * Paints non-CSS atmospheric layers (color wash, matte fade, vignette) onto a
 * Canvas 2D rect using the exact filter preset parameters.
 */
export function applyFilterPostEffects(
  ctx: CanvasRenderingContext2D,
  preset: PhotoboothFilterPreset,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  const { overlayColor, vignette, fadeAlpha } = preset.parameters;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  if (overlayColor) {
    ctx.fillStyle = overlayColor;
    ctx.fillRect(x, y, width, height);
  }

  if (fadeAlpha && fadeAlpha > 0) {
    ctx.fillStyle = `rgba(248, 243, 234, ${Math.min(0.2, fadeAlpha).toFixed(3)})`;
    ctx.fillRect(x, y, width, height);
  }

  if (vignette && vignette > 0) {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const innerR = Math.min(width, height) * 0.34;
    const outerR = Math.hypot(width, height) * 0.56;
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, `rgba(12, 10, 8, ${Math.min(0.45, vignette).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, width, height);
  }

  ctx.restore();
}

/**
 * Applies the selected filter's Canvas 2D CSS filter string safely, returning a
 * restore callback so caller never leaks filter state across frames.
 */
export function beginCanvasFilter(
  ctx: CanvasRenderingContext2D,
  filterId: PhotoboothFilterId
): { preset: PhotoboothFilterPreset; supported: boolean } {
  const preset = getFilterPreset(filterId);
  const supported = supportsCanvasFilter(ctx);
  if (supported) {
    ctx.filter = preset.previewFilter;
  }
  return { preset, supported };
}

export function endCanvasFilter(ctx: CanvasRenderingContext2D): void {
  if (supportsCanvasFilter(ctx)) {
    ctx.filter = "none";
  }
}

/**
 * Fallback pixel transform for browsers where CanvasRenderingContext2D.filter is unavailable.
 */
export function applySoftwareFilterFallback(
  ctx: CanvasRenderingContext2D,
  preset: PhotoboothFilterPreset,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  if (preset.id === "original") return;
  try {
    const imageData = ctx.getImageData(
      Math.round(x),
      Math.round(y),
      Math.round(width),
      Math.round(height)
    );
    const data = imageData.data;
    const { brightness, contrast, saturate, sepia, grayscale } = preset.parameters;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      r *= brightness;
      g *= brightness;
      b *= brightness;

      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;

      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = luma + (r - luma) * saturate;
      g = luma + (g - luma) * saturate;
      b = luma + (b - luma) * saturate;

      if (grayscale > 0) {
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        r = r + (gray - r) * grayscale;
        g = g + (gray - g) * grayscale;
        b = b + (gray - b) * grayscale;
      }

      if (sepia > 0) {
        const sr = 0.393 * r + 0.769 * g + 0.189 * b;
        const sg = 0.349 * r + 0.686 * g + 0.168 * b;
        const sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r = r + (sr - r) * sepia;
        g = g + (sg - g) * sepia;
        b = b + (sb - b) * sepia;
      }

      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }

    ctx.putImageData(imageData, Math.round(x), Math.round(y));
  } catch {
    /* ignore tainted canvas or memory constraints */
  }
}
