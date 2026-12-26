import type {
  FilterExportParameters,
  PhotoboothFilterId,
  PhotoboothFilterPreset,
} from "../types";

/**
 * Single source of truth converting normalized filter parameters into a CSS
 * filter string used identically by live <video> preview and Canvas 2D export.
 */
export function buildCssFilterString(params: FilterExportParameters): string {
  const parts: string[] = [];
  if (params.brightness !== 1) parts.push(`brightness(${params.brightness.toFixed(3)})`);
  if (params.contrast !== 1) parts.push(`contrast(${params.contrast.toFixed(3)})`);
  if (params.saturate !== 1) parts.push(`saturate(${params.saturate.toFixed(3)})`);
  if (params.sepia > 0) parts.push(`sepia(${params.sepia.toFixed(3)})`);
  if (params.grayscale > 0) parts.push(`grayscale(${params.grayscale.toFixed(3)})`);
  if (params.hueRotate !== 0) parts.push(`hue-rotate(${params.hueRotate.toFixed(1)}deg)`);
  if (params.blur > 0) parts.push(`blur(${params.blur.toFixed(2)}px)`);
  return parts.length > 0 ? parts.join(" ") : "none";
}

function makePreset(
  preset: Omit<PhotoboothFilterPreset, "previewFilter">
): PhotoboothFilterPreset {
  return {
    ...preset,
    previewFilter: buildCssFilterString(preset.parameters),
  };
}

export const PHOTOBOOTH_FILTER_PRESETS: readonly PhotoboothFilterPreset[] = [
  makePreset({
    id: "original",
    label: "Original",
    shortLabel: "Normal",
    description: "Warna alami kamera tanpa penyesuaian tambahan.",
    parameters: {
      brightness: 1,
      contrast: 1,
      saturate: 1,
      sepia: 0,
      grayscale: 0,
      hueRotate: 0,
      blur: 0,
    },
    swatchGradient: "linear-gradient(135deg, #d6cec4 0%, #8f8479 52%, #4c4540 100%)",
  }),
  makePreset({
    id: "soft-wedding",
    label: "Soft Wedding",
    shortLabel: "Soft",
    description: "Cahaya lembut, kontras halus, dan kulit tampak natural.",
    parameters: {
      brightness: 1.07,
      contrast: 0.93,
      saturate: 0.94,
      sepia: 0.08,
      grayscale: 0,
      hueRotate: 0,
      blur: 0,
      overlayColor: "rgba(255, 248, 240, 0.09)",
      fadeAlpha: 0.04,
    },
    swatchGradient: "linear-gradient(135deg, #faf3eb 0%, #e7d5c8 50%, #c8b2a3 100%)",
  }),
  makePreset({
    id: "warm-film",
    label: "Warm Film",
    shortLabel: "Warm",
    description: "Nuansa film analog hangat dengan bayangan keemasan.",
    parameters: {
      brightness: 1.03,
      contrast: 1.08,
      saturate: 1.12,
      sepia: 0.22,
      grayscale: 0,
      hueRotate: -4,
      blur: 0,
      overlayColor: "rgba(218, 158, 92, 0.11)",
      vignette: 0.18,
    },
    swatchGradient: "linear-gradient(135deg, #f3d2a4 0%, #c48753 55%, #5b3b28 100%)",
  }),
  makePreset({
    id: "cool-editorial",
    label: "Cool Editorial",
    shortLabel: "Editorial",
    description: "Tone sejuk modern bergaya majalah mode dengan kontras tegas.",
    parameters: {
      brightness: 1.01,
      contrast: 1.12,
      saturate: 0.82,
      sepia: 0.04,
      grayscale: 0,
      hueRotate: 12,
      blur: 0,
      overlayColor: "rgba(130, 155, 185, 0.10)",
      vignette: 0.12,
    },
    swatchGradient: "linear-gradient(135deg, #dce5ee 0%, #7d93a8 52%, #2b3847 100%)",
  }),
  makePreset({
    id: "black-white",
    label: "Black & White",
    shortLabel: "B&W",
    description: "Monokrom klasik abadi dengan rentang gelap-terang dramatis.",
    parameters: {
      brightness: 1.03,
      contrast: 1.22,
      saturate: 0,
      sepia: 0,
      grayscale: 1,
      hueRotate: 0,
      blur: 0,
      vignette: 0.22,
    },
    swatchGradient: "linear-gradient(135deg, #f0f0f0 0%, #7a7a7a 52%, #181818 100%)",
  }),
  makePreset({
    id: "vintage-fade",
    label: "Vintage Fade",
    shortLabel: "Vintage",
    description: "Sentuhan nostalgia pudar dengan highlight krem lembut.",
    parameters: {
      brightness: 1.06,
      contrast: 0.86,
      saturate: 0.78,
      sepia: 0.32,
      grayscale: 0,
      hueRotate: -6,
      blur: 0,
      overlayColor: "rgba(220, 200, 168, 0.14)",
      vignette: 0.24,
      fadeAlpha: 0.1,
    },
    swatchGradient: "linear-gradient(135deg, #e5dac5 0%, #b19c7e 54%, #615241 100%)",
  }),
  makePreset({
    id: "rose-blush",
    label: "Rose Blush",
    shortLabel: "Blush",
    description: "Rona merah muda romantis untuk potret hangat dan intim.",
    parameters: {
      brightness: 1.05,
      contrast: 0.98,
      saturate: 1.08,
      sepia: 0.1,
      grayscale: 0,
      hueRotate: -10,
      blur: 0,
      overlayColor: "rgba(226, 152, 162, 0.14)",
      vignette: 0.12,
    },
    swatchGradient: "linear-gradient(135deg, #f8dce0 0%, #d58e98 54%, #6e3d46 100%)",
  }),
  makePreset({
    id: "golden-hour",
    label: "Golden Hour",
    shortLabel: "Golden",
    description: "Sinar sore keemasan yang kaya dan penuh kehangatan.",
    parameters: {
      brightness: 1.08,
      contrast: 1.06,
      saturate: 1.24,
      sepia: 0.24,
      grayscale: 0,
      hueRotate: -7,
      blur: 0,
      overlayColor: "rgba(244, 180, 92, 0.15)",
      vignette: 0.16,
    },
    swatchGradient: "linear-gradient(135deg, #fce0a2 0%, #e09d45 50%, #6d3d18 100%)",
  }),
];

export function getFilterPreset(id: PhotoboothFilterId | string): PhotoboothFilterPreset {
  return (
    PHOTOBOOTH_FILTER_PRESETS.find((preset) => preset.id === id) ??
    PHOTOBOOTH_FILTER_PRESETS[0]
  );
}
