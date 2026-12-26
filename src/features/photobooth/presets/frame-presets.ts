import type { PhotoboothFrameId, PhotoboothFramePreset } from "../types";

export const PHOTOBOOTH_FRAME_PRESETS: readonly PhotoboothFramePreset[] = [
  {
    id: "clean-minimal",
    label: "Clean Minimal",
    description: "Bingkai bersih dengan garis tipis halus dan ruang lega.",
    ornamentStyle: "minimal",
    surfacePolarity: "ivory",
    borderRatio: 0.0022,
    showMonogram: false,
    showCornerOrnaments: false,
    showHeaderMeta: true,
  },
  {
    id: "classic-monogram",
    label: "Classic Monogram",
    description: "Lis ganda formal lengkap dengan monogram inisial pasangan.",
    ornamentStyle: "monogram",
    surfacePolarity: "theme",
    borderRatio: 0.0028,
    showMonogram: true,
    showCornerOrnaments: true,
    showHeaderMeta: true,
  },
  {
    id: "botanical-floral",
    label: "Botanical Floral",
    description: "Aksen ranting dan dedaunan vektor organik di sudut bingkai.",
    ornamentStyle: "botanical",
    surfacePolarity: "theme",
    borderRatio: 0.0024,
    showMonogram: true,
    showCornerOrnaments: true,
    showHeaderMeta: true,
  },
  {
    id: "editorial-magazine",
    label: "Editorial Magazine",
    description: "Gaya sampul majalah modern dengan garis aksen dan masthead tegas.",
    ornamentStyle: "editorial",
    surfacePolarity: "noir",
    borderRatio: 0.0025,
    showMonogram: false,
    showCornerOrnaments: false,
    showHeaderMeta: true,
  },
  {
    id: "romantic-terracotta",
    label: "Romantic Terracotta",
    description: "Lengkung lembut bernuansa hangat dengan detail garis lengkung halus.",
    ornamentStyle: "terracotta",
    surfacePolarity: "theme",
    borderRatio: 0.0026,
    showMonogram: true,
    showCornerOrnaments: true,
    showHeaderMeta: true,
  },
  {
    id: "heritage-ornamental",
    label: "Heritage Ornamental",
    description: "Ornamen sudut geometris klasik terinspirasi motif warisan Nusantara.",
    ornamentStyle: "heritage",
    surfacePolarity: "theme",
    borderRatio: 0.003,
    showMonogram: true,
    showCornerOrnaments: true,
    showHeaderMeta: true,
  },
];

export function getFramePreset(id: PhotoboothFrameId | string): PhotoboothFramePreset {
  return (
    PHOTOBOOTH_FRAME_PRESETS.find((frame) => frame.id === id) ??
    PHOTOBOOTH_FRAME_PRESETS[0]
  );
}
