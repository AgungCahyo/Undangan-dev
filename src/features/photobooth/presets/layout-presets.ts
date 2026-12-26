import type {
  LayoutSlotRect,
  PhotoboothLayoutId,
  PhotoboothLayoutPreset,
} from "../types";

function computeGridSlots(options: {
  canvasWidth: number;
  canvasHeight: number;
  paddingX: number;
  paddingTop: number;
  paddingBottom: number;
  gapX: number;
  gapY: number;
  columns: number;
  rows: number;
}): { slots: LayoutSlotRect[]; slotAspect: number } {
  const {
    canvasWidth,
    canvasHeight,
    paddingX,
    paddingTop,
    paddingBottom,
    gapX,
    gapY,
    columns,
    rows,
  } = options;
  const innerWidth = canvasWidth - paddingX * 2 - gapX * (columns - 1);
  const innerHeight = canvasHeight - paddingTop - paddingBottom - gapY * (rows - 1);
  const slotWidth = Math.floor(innerWidth / columns);
  const slotHeight = Math.floor(innerHeight / rows);

  const slots: LayoutSlotRect[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      slots.push({
        x: paddingX + col * (slotWidth + gapX),
        y: paddingTop + row * (slotHeight + gapY),
        width: slotWidth,
        height: slotHeight,
      });
    }
  }
  return { slots, slotAspect: slotWidth / slotHeight };
}

function makeLayout(config: {
  id: PhotoboothLayoutId;
  label: string;
  shortLabel: string;
  description: string;
  canvasWidth: number;
  canvasHeight: number;
  paddingX: number;
  paddingTop: number;
  paddingBottom: number;
  gapX: number;
  gapY: number;
  columns: number;
  rows: number;
}): PhotoboothLayoutPreset {
  const { slots, slotAspect } = computeGridSlots(config);
  return {
    id: config.id,
    label: config.label,
    shortLabel: config.shortLabel,
    description: config.description,
    slotCount: config.columns * config.rows,
    canvasWidth: config.canvasWidth,
    canvasHeight: config.canvasHeight,
    paddingX: config.paddingX,
    paddingTop: config.paddingTop,
    paddingBottom: config.paddingBottom,
    gapX: config.gapX,
    gapY: config.gapY,
    columns: config.columns,
    rows: config.rows,
    slots,
    slotAspect,
  };
}

export const PHOTOBOOTH_LAYOUT_PRESETS: readonly PhotoboothLayoutPreset[] = [
  makeLayout({
    id: "single",
    label: "Single Portrait",
    shortLabel: "1 Foto",
    description: "Potret tunggal klasik dengan ruang tipografi elegan.",
    canvasWidth: 1200,
    canvasHeight: 1600,
    paddingX: 84,
    paddingTop: 112,
    paddingBottom: 236,
    gapX: 0,
    gapY: 0,
    columns: 1,
    rows: 1,
  }),
  makeLayout({
    id: "photostrip",
    label: "Classic Photostrip",
    shortLabel: "Strip 4",
    description: "Empat pose vertikal ala studio photobox untuk kenangan seru.",
    canvasWidth: 1200,
    canvasHeight: 2400,
    paddingX: 112,
    paddingTop: 124,
    paddingBottom: 264,
    gapX: 0,
    gapY: 36,
    columns: 1,
    rows: 4,
  }),
  makeLayout({
    id: "duo",
    label: "Duo Portrait",
    shortLabel: "Duo 2",
    description: "Dua frame berurutan seimbang untuk pose pasangan atau sahabat.",
    canvasWidth: 1200,
    canvasHeight: 1600,
    paddingX: 84,
    paddingTop: 112,
    paddingBottom: 224,
    gapX: 0,
    gapY: 36,
    columns: 1,
    rows: 2,
  }),
  makeLayout({
    id: "collage",
    label: "Editorial Collage",
    shortLabel: "Grid 2×2",
    description: "Kolase empat foto 2×2 lapang seperti lembar majalah.",
    canvasWidth: 1600,
    canvasHeight: 2000,
    paddingX: 96,
    paddingTop: 132,
    paddingBottom: 256,
    gapX: 32,
    gapY: 32,
    columns: 2,
    rows: 2,
  }),
];

export function getLayoutPreset(id: PhotoboothLayoutId | string): PhotoboothLayoutPreset {
  return (
    PHOTOBOOTH_LAYOUT_PRESETS.find((layout) => layout.id === id) ??
    PHOTOBOOTH_LAYOUT_PRESETS[0]
  );
}
