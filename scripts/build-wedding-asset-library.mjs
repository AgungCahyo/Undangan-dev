import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_ROOT = path.join(ROOT, "public", "assets", "wedding");
const SOCIAL_DIR = path.join(OUT_ROOT, "social");

const REQUIRED_SLOTS = [
  "card.webp",
  "cover.webp",
  "bride.webp",
  "groom.webp",
  "couple.webp",
  "gallery-01.webp",
  "gallery-02.webp",
  "gallery-03.webp",
  "gallery-04.webp",
  "gallery-05.webp",
  "moment-wide.webp",
  "detail-square.webp",
];

const TEMPLATES = [
  {
    id: "botanical-sage",
    name: "Botanical Sage",
    couple: "Kinasih & Prakasa",
    subtitle: "Pavilion Botanik",
    accentHex: "#4E6352",
    bgHex: "#1E2820",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_botanical_sage_1798513162126.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.24,
    venueAlt: "public/images/templates/botanical-sage-v2/conservatory-courtyard.jpg",
    crops: {
      couple: { left: 0.16, top: 0.22, width: 0.68, height: 0.50 },
      bride: { left: 0.24, top: 0.24, width: 0.34, height: 0.44 },
      groom: { left: 0.42, top: 0.22, width: 0.36, height: 0.44 },
      wide: { left: 0.04, top: 0.20, width: 0.92, height: 0.48 },
      square: { left: 0.14, top: 0.24, width: 0.72, height: 0.54 },
      g1: { left: 0.08, top: 0.10, width: 0.84, height: 0.80 },
      g2: { left: 0.20, top: 0.40, width: 0.60, height: 0.42 },
      g3: { left: 0.10, top: 0.20, width: 0.80, height: 0.58 },
      g4: { left: 0.18, top: 0.22, width: 0.64, height: 0.62 },
    },
    plannedSecondaryPrompts: [
      "White garden roses, olive branches, and wedding rings on sage linen paper in morning glasshouse light",
      "Glass conservatory reception table with sage linen napkins and ivory tapered candles",
    ],
  },
  {
    id: "editorial-gold",
    name: "Editorial Gold",
    couple: "Ardian & Kirana",
    subtitle: "Neoclassical Ballroom Edition",
    accentHex: "#B5935A",
    bgHex: "#1F1A14",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_editorial_gold_1798513162625.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.22,
    crops: {
      couple: { left: 0.14, top: 0.20, width: 0.72, height: 0.52 },
      bride: { left: 0.18, top: 0.22, width: 0.38, height: 0.46 },
      groom: { left: 0.44, top: 0.20, width: 0.38, height: 0.46 },
      wide: { left: 0.02, top: 0.18, width: 0.96, height: 0.48 },
      square: { left: 0.10, top: 0.20, width: 0.80, height: 0.60 },
      g1: { left: 0.04, top: 0.04, width: 0.92, height: 0.86 },
      g2: { left: 0.26, top: 0.46, width: 0.48, height: 0.34 },
      g3: { left: 0.06, top: 0.12, width: 0.88, height: 0.52 },
      g4: { left: 0.18, top: 0.18, width: 0.66, height: 0.68 },
      g5: { left: 0.00, top: 0.00, width: 1.00, height: 0.62 },
    },
    plannedSecondaryPrompts: [
      "Flatlay of cream letterpress invitation suite, wax seal, calla lilies, and gold rings on marble",
      "Grand neoclassical ballroom reception table with antique gold flatware and crystal stemware",
    ],
  },
  {
    id: "minimal-ivory",
    name: "Minimal Ivory",
    couple: "Clara & Ardian",
    subtitle: "Warm Limewash Studio",
    accentHex: "#8C8273",
    bgHex: "#24211D",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_minimal_ivory_1798513163156.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.36,
    crops: {
      couple: { left: 0.16, top: 0.34, width: 0.68, height: 0.48 },
      bride: { left: 0.20, top: 0.34, width: 0.36, height: 0.44 },
      groom: { left: 0.38, top: 0.34, width: 0.36, height: 0.44 },
      wide: { left: 0.04, top: 0.32, width: 0.92, height: 0.46 },
      square: { left: 0.12, top: 0.30, width: 0.76, height: 0.56 },
      g1: { left: 0.06, top: 0.18, width: 0.88, height: 0.72 },
      g2: { left: 0.30, top: 0.56, width: 0.42, height: 0.24 },
      g3: { left: 0.10, top: 0.00, width: 0.88, height: 0.82 },
      g4: { left: 0.08, top: 0.42, width: 0.78, height: 0.46 },
      g5: { left: 0.22, top: 0.28, width: 0.58, height: 0.60 },
    },
    plannedSecondaryPrompts: [
      "Minimalist still life of gold wedding rings on travertine stone beside sheer ivory curtain",
      "Hands holding modest ivory silk bridal bouquet against warm limewash plaster wall",
    ],
  },
  {
    id: "rose-terracotta",
    name: "Rose Terracotta",
    couple: "Alya & Farhan",
    subtitle: "Villa Mediterania",
    accentHex: "#B56E5C",
    bgHex: "#2C1D18",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_rose_terracotta_1798513164508.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.28,
    venueAlt: "public/images/templates/rose-terracotta-v2/courtyard-arch.jpg",
    crops: {
      couple: { left: 0.18, top: 0.28, width: 0.64, height: 0.48 },
      bride: { left: 0.24, top: 0.28, width: 0.34, height: 0.44 },
      groom: { left: 0.44, top: 0.26, width: 0.34, height: 0.44 },
      wide: { left: 0.04, top: 0.22, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.24, width: 0.76, height: 0.56 },
      g1: { left: 0.08, top: 0.12, width: 0.84, height: 0.78 },
      g2: { left: 0.32, top: 0.48, width: 0.40, height: 0.24 },
      g3: { left: 0.04, top: 0.02, width: 0.92, height: 0.68 },
      g4: { left: 0.22, top: 0.30, width: 0.58, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Sunset terracotta courtyard dinner table with dusty roses and ceramic vessels",
      "Hand-torn cotton paper invitation with olive sprig and dusty rose silk ribbon",
    ],
  },
  {
    id: "coastal-navy",
    name: "Coastal Navy",
    couple: "Dina & Kevin",
    subtitle: "Bali Cliffside Twilight",
    accentHex: "#3C5E85",
    bgHex: "#101B2B",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_coastal_navy_1798513165274.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.30,
    crops: {
      couple: { left: 0.18, top: 0.30, width: 0.64, height: 0.46 },
      bride: { left: 0.24, top: 0.30, width: 0.34, height: 0.44 },
      groom: { left: 0.40, top: 0.28, width: 0.34, height: 0.44 },
      wide: { left: 0.04, top: 0.24, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.26, width: 0.76, height: 0.56 },
      g1: { left: 0.06, top: 0.10, width: 0.88, height: 0.82 },
      g2: { left: 0.22, top: 0.56, width: 0.48, height: 0.28 },
      g3: { left: 0.00, top: 0.08, width: 1.00, height: 0.56 },
      g4: { left: 0.14, top: 0.32, width: 0.74, height: 0.58 },
      g5: { left: 0.26, top: 0.28, width: 0.50, height: 0.52 },
    },
    plannedSecondaryPrompts: [
      "Twilight cliffside reception table with deep navy napkins, lanterns, and white orchids",
      "Navy wax-sealed stationery resting beside sea breeze curtains overlooking ocean",
    ],
  },
  {
    id: "classic-burgundy",
    name: "Classic Burgundy",
    couple: "Ratri & Mahendra",
    subtitle: "Balai Keraton Pendopo",
    accentHex: "#8C3B43",
    bgHex: "#211114",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_classic_burgundy_1798513165612.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.26,
    venueAlt: "public/images/templates/balai-keraton/pendopo-arch.jpg",
    crops: {
      couple: { left: 0.18, top: 0.26, width: 0.64, height: 0.48 },
      bride: { left: 0.22, top: 0.26, width: 0.34, height: 0.46 },
      groom: { left: 0.44, top: 0.26, width: 0.34, height: 0.46 },
      wide: { left: 0.04, top: 0.22, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.24, width: 0.76, height: 0.56 },
      g1: { left: 0.08, top: 0.08, width: 0.84, height: 0.84 },
      g2: { left: 0.28, top: 0.46, width: 0.44, height: 0.28 },
      g3: { left: 0.02, top: 0.02, width: 0.96, height: 0.64 },
      g4: { left: 0.20, top: 0.28, width: 0.60, height: 0.58 },
    },
    plannedSecondaryPrompts: [
      "Javanese jasmine melati ronce garland, gold keris ornament, and batik jarik silk fabric",
      "Carved teakwood pendopo evening reception with glowing hanging brass lamps",
    ],
  },
  {
    id: "classic-signature",
    name: "Classic Signature",
    couple: "Sekar & Damar",
    subtitle: "Timeless Heritage Salon",
    accentHex: "#8E6F3D",
    bgHex: "#1E1A16",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_classic_signature_1798516289863.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.28,
    venueAlt: "public/images/templates/classic-signature-v2/atelier-still.jpg",
    crops: {
      couple: { left: 0.18, top: 0.26, width: 0.66, height: 0.48 },
      bride: { left: 0.20, top: 0.26, width: 0.36, height: 0.44 },
      groom: { left: 0.46, top: 0.24, width: 0.36, height: 0.46 },
      wide: { left: 0.04, top: 0.24, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.26, width: 0.76, height: 0.54 },
      g1: { left: 0.08, top: 0.06, width: 0.84, height: 0.86 },
      g2: { left: 0.28, top: 0.46, width: 0.44, height: 0.30 },
      g3: { left: 0.04, top: 0.02, width: 0.92, height: 0.66 },
      g4: { left: 0.18, top: 0.26, width: 0.66, height: 0.60 },
    },
    plannedSecondaryPrompts: [
      "Classic cream letterpress invitation beside lily-of-the-valley stem and pearl earrings",
      "Library salon candlelight table setting with vintage crystal glasses",
    ],
  },
  {
    id: "the-heritage",
    name: "The Heritage",
    couple: "Arini & Pratama",
    subtitle: "Warisan Budaya & Tradisi",
    accentHex: "#7E5D3B",
    bgHex: "#241B14",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_heritage_1798516289279.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.30,
    crops: {
      couple: { left: 0.18, top: 0.30, width: 0.64, height: 0.46 },
      bride: { left: 0.24, top: 0.30, width: 0.32, height: 0.44 },
      groom: { left: 0.44, top: 0.28, width: 0.32, height: 0.44 },
      wide: { left: 0.04, top: 0.22, width: 0.92, height: 0.50 },
      square: { left: 0.12, top: 0.26, width: 0.76, height: 0.56 },
      g1: { left: 0.06, top: 0.08, width: 0.88, height: 0.84 },
      g2: { left: 0.28, top: 0.46, width: 0.44, height: 0.28 },
      g3: { left: 0.00, top: 0.02, width: 1.00, height: 0.62 },
      g4: { left: 0.18, top: 0.28, width: 0.64, height: 0.58 },
      g5: { left: 0.24, top: 0.34, width: 0.52, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Close-up of fresh white jasmine melati ronce garland on sogan Javanese batik cloth",
      "Historic colonial veranda decorated with brass oil lamps and tropical greenery",
    ],
  },
  {
    id: "the-magazine",
    name: "The Magazine",
    couple: "Sasha & Adrian",
    subtitle: "Wedding Issue",
    accentHex: "#8B2D2B",
    bgHex: "#151515",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_magazine_1798516290713.jpg",
    trimTop: 0.16, // remove generated masthead text completely so image is clean
    trimEdge: 0,
    ogTop: 0.30,
    crops: {
      couple: { left: 0.18, top: 0.20, width: 0.64, height: 0.52 },
      bride: { left: 0.24, top: 0.22, width: 0.34, height: 0.48 },
      groom: { left: 0.44, top: 0.18, width: 0.34, height: 0.48 },
      wide: { left: 0.04, top: 0.14, width: 0.92, height: 0.52 },
      square: { left: 0.12, top: 0.16, width: 0.76, height: 0.60 },
      g1: { left: 0.06, top: 0.02, width: 0.88, height: 0.90 },
      g2: { left: 0.28, top: 0.44, width: 0.40, height: 0.32 },
      g3: { left: 0.02, top: 0.00, width: 0.96, height: 0.66 },
      g4: { left: 0.14, top: 0.20, width: 0.72, height: 0.68 },
      g5: { left: 0.22, top: 0.16, width: 0.58, height: 0.60 },
    },
    plannedSecondaryPrompts: [
      "Minimalist monochrome editorial shot of single white orchid stem on travertine plinth",
      "Architectural gallery staircase shadowed by diagonal afternoon sunbeams",
    ],
  },
  {
    id: "the-garden",
    name: "The Garden",
    couple: "Arumi & Raka",
    subtitle: "Herbarium Pernikahan",
    accentHex: "#3C5642",
    bgHex: "#18241B",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_garden_1798516291202.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.32,
    venueAlt: "public/images/templates/garden-hero-specimen.webp",
    crops: {
      couple: { left: 0.18, top: 0.32, width: 0.64, height: 0.48 },
      bride: { left: 0.24, top: 0.34, width: 0.34, height: 0.44 },
      groom: { left: 0.46, top: 0.32, width: 0.32, height: 0.44 },
      wide: { left: 0.04, top: 0.26, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.28, width: 0.76, height: 0.56 },
      g1: { left: 0.06, top: 0.12, width: 0.88, height: 0.82 },
      g2: { left: 0.30, top: 0.50, width: 0.42, height: 0.26 },
      g3: { left: 0.02, top: 0.04, width: 0.96, height: 0.68 },
      g4: { left: 0.18, top: 0.34, width: 0.64, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Pressed botanical flowers beside hand-written garden wedding menu on deckle-edge cotton paper",
      "Lush outdoor wildflower garden table with white hydrangeas and linen runner at golden hour",
    ],
  },
  {
    id: "the-riviera",
    name: "The Riviera",
    couple: "Clarissa & Matteo",
    subtitle: "Edizione Amalfi",
    accentHex: "#2C4C78",
    bgHex: "#15253A",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_riviera_1798516291047.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.28,
    venueAlt: "public/images/templates/riviera-amalfi-villa.webp",
    crops: {
      couple: { left: 0.16, top: 0.26, width: 0.68, height: 0.50 },
      bride: { left: 0.22, top: 0.28, width: 0.34, height: 0.44 },
      groom: { left: 0.46, top: 0.26, width: 0.34, height: 0.44 },
      wide: { left: 0.02, top: 0.22, width: 0.96, height: 0.50 },
      square: { left: 0.10, top: 0.24, width: 0.80, height: 0.58 },
      g1: { left: 0.04, top: 0.08, width: 0.92, height: 0.86 },
      g2: { left: 0.02, top: 0.24, width: 0.46, height: 0.46 },
      g3: { left: 0.52, top: 0.16, width: 0.46, height: 0.52 },
      g4: { left: 0.14, top: 0.28, width: 0.72, height: 0.62 },
    },
    plannedSecondaryPrompts: [
      "Amalfi coast wedding table under lemon pergola with cobalt ceramic plates and white linen",
      "Fresh citrus blossoms and ivory wedding invitation flatlay on sunlit limestone terrace",
    ],
  },
  {
    id: "the-letter",
    name: "The Letter",
    couple: "Elena & Adrian",
    subtitle: "Surat Cinta",
    accentHex: "#7A5B49",
    bgHex: "#241B15",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_letter_1798516292891.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.38,
    crops: {
      couple: { left: 0.18, top: 0.34, width: 0.66, height: 0.48 },
      bride: { left: 0.24, top: 0.34, width: 0.34, height: 0.46 },
      groom: { left: 0.48, top: 0.36, width: 0.36, height: 0.46 },
      wide: { left: 0.04, top: 0.30, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.32, width: 0.76, height: 0.54 },
      g1: { left: 0.06, top: 0.14, width: 0.88, height: 0.78 },
      g2: { left: 0.00, top: 0.40, width: 0.42, height: 0.34 },
      g3: { left: 0.14, top: 0.02, width: 0.78, height: 0.68 },
      g4: { left: 0.34, top: 0.50, width: 0.36, height: 0.24 },
      g5: { left: 0.16, top: 0.36, width: 0.72, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Close-up of wax-sealed cream cotton love letter and vintage brass fountain pen on oak desk",
      "Soft sunlit window sill with antique lace curtains and tiny dried baby's breath bouquet",
    ],
  },
  {
    id: "the-atelier",
    name: "The Atelier",
    couple: "Sora & Kian",
    subtitle: "Pameran Seni Pernikahan",
    accentHex: "#6D6256",
    bgHex: "#1E1C19",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_atelier_1798525122042.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.28,
    venueAlt: "public/images/templates/classic-signature-v2/atelier-still.jpg",
    crops: {
      couple: { left: 0.22, top: 0.22, width: 0.58, height: 0.54 },
      bride: { left: 0.19, top: 0.23, width: 0.30, height: 0.285 },
      groom: { left: 0.502, top: 0.21, width: 0.30, height: 0.285 },
      wide: { left: 0.06, top: 0.20, width: 0.88, height: 0.50 },
      square: { left: 0.14, top: 0.20, width: 0.72, height: 0.58 },
      g1: { left: 0.12, top: 0.14, width: 0.78, height: 0.80 },
      g2: { left: 0.26, top: 0.38, width: 0.32, height: 0.28 },
      g3: { left: 0.02, top: 0.14, width: 0.96, height: 0.58 },
      g4: { left: 0.22, top: 0.22, width: 0.58, height: 0.58 },
    },
    plannedSecondaryPrompts: [
      "Minimalist travertine gallery plinths with white calla lily arrangement in soft north daylight",
    ],
  },
  {
    id: "the-noir",
    name: "The Noir",
    couple: "Freya & Julian",
    subtitle: "A Wedding Film",
    accentHex: "#A18E70",
    bgHex: "#111111",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_noir_1798525120825.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.32,
    venueAlt: "public/images/templates/noir-cinema-still.webp",
    crops: {
      couple: { left: 0.22, top: 0.27, width: 0.58, height: 0.52 },
      bride: { left: 0.21, top: 0.29, width: 0.275, height: 0.26 },
      groom: { left: 0.49, top: 0.265, width: 0.30, height: 0.285 },
      wide: { left: 0.04, top: 0.25, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.26, width: 0.76, height: 0.58 },
      g1: { left: 0.10, top: 0.16, width: 0.80, height: 0.80 },
      g2: { left: 0.28, top: 0.42, width: 0.34, height: 0.28 },
      g3: { left: 0.02, top: 0.18, width: 0.96, height: 0.56 },
      g4: { left: 0.22, top: 0.28, width: 0.58, height: 0.58 },
    },
    plannedSecondaryPrompts: [
      "Candlelit obsidian ballroom dinner table with crystal glassware and dark velvet drapery",
    ],
  },
  {
    id: "the-celebration",
    name: "The Celebration",
    couple: "Klara & Bagas",
    subtitle: "The Big Celebration",
    accentHex: "#D14933",
    bgHex: "#1F2A22",
    coupleStatus: "dedicated_ai_master",
    master: "src/assets/images/wedding_the_celebration_1798525121771.jpg",
    trimTop: 0,
    trimEdge: 0,
    ogTop: 0.26,
    venueAlt: "public/images/templates/celebration-party-toast.webp",
    crops: {
      couple: { left: 0.14, top: 0.19, width: 0.74, height: 0.56 },
      bride: { left: 0.16, top: 0.20, width: 0.33, height: 0.31 },
      groom: { left: 0.502, top: 0.18, width: 0.35, height: 0.33 },
      wide: { left: 0.04, top: 0.18, width: 0.92, height: 0.50 },
      square: { left: 0.12, top: 0.18, width: 0.76, height: 0.60 },
      g1: { left: 0.08, top: 0.10, width: 0.84, height: 0.86 },
      g2: { left: 0.12, top: 0.68, width: 0.34, height: 0.28 },
      g3: { left: 0.02, top: 0.12, width: 0.96, height: 0.58 },
      g4: { left: 0.14, top: 0.18, width: 0.74, height: 0.66 },
    },
    plannedSecondaryPrompts: [
      "Outdoor garden reception long table with citrus centerpieces and warm string lights at dusk",
    ],
  },
];

function escapeXml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function makeOgOverlaySvg({ badge, title, subtitle, accentHex }) {
  return Buffer.from(
    `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#111111" stop-opacity="0.90"/>
          <stop offset="56%" stop-color="#111111" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#111111" stop-opacity="0.22"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#fade)"/>
      <rect x="72" y="88" width="56" height="4" fill="${accentHex}"/>
      <text x="72" y="138" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" letter-spacing="4" fill="#E8DFD2">${escapeXml(badge.toUpperCase())}</text>
      <text x="72" y="295" font-family="DejaVu Serif, Georgia, serif" font-size="66" fill="#FAF6EF">${escapeXml(title)}</text>
      <text x="72" y="362" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" fill="#DED5C8">${escapeXml(subtitle)}</text>
      <text x="72" y="534" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" letter-spacing="3" fill="#CFC4B4">KALANIKAH.ID</text>
    </svg>`
  );
}

async function loadTrimmedBuffer(srcPath, trimTop = 0, trimEdge = 0) {
  const meta = await sharp(srcPath).metadata();
  if (!meta.width || !meta.height) throw new Error(`Invalid image metadata: ${srcPath}`);
  if (trimTop <= 0 && trimEdge <= 0) {
    return { buffer: fs.readFileSync(srcPath), width: meta.width, height: meta.height };
  }
  const dx = Math.round(meta.width * trimEdge);
  const dyTop = Math.round(meta.height * trimTop);
  const dyBottom = Math.round(meta.height * (trimEdge * 0.5));
  const width = meta.width - dx * 2;
  const height = meta.height - dyTop - dyBottom;
  const buffer = await sharp(srcPath).extract({ left: dx, top: dyTop, width, height }).toBuffer();
  return { buffer, width, height };
}

async function writeCrop(srcBuf, srcMeta, destPath, frac, size, quality = 82) {
  const left = Math.max(0, Math.round(srcMeta.width * frac.left));
  const top = Math.max(0, Math.round(srcMeta.height * frac.top));
  const width = Math.min(srcMeta.width - left, Math.max(80, Math.round(srcMeta.width * frac.width)));
  const height = Math.min(srcMeta.height - top, Math.max(80, Math.round(srcMeta.height * frac.height)));
  await sharp(srcBuf)
    .extract({ left, top, width, height })
    .resize(size.width, size.height, { fit: "cover", position: "centre" })
    .webp({ quality })
    .toFile(destPath);
}

async function writeFitWebp(srcPath, destPath, size, quality = 82, position = "centre") {
  await sharp(srcPath)
    .resize(size.width, size.height, { fit: "cover", position })
    .webp({ quality })
    .toFile(destPath);
}

async function buildOgCard({ srcBuf, srcMeta, ogTop, destPath, badge, title, subtitle, accentHex, bgHex }) {
  const targetRatio = 1200 / 630;
  let cropW = srcMeta.width;
  let cropH = Math.round(cropW / targetRatio);
  if (cropH > srcMeta.height) {
    cropH = srcMeta.height;
    cropW = Math.round(cropH * targetRatio);
  }
  const left = Math.max(0, Math.round((srcMeta.width - cropW) / 2));
  const top = Math.max(0, Math.min(srcMeta.height - cropH, Math.round(srcMeta.height * ogTop - cropH * 0.35)));
  const overlay = makeOgOverlaySvg({ badge, title, subtitle, accentHex });

  await sharp(srcBuf)
    .extract({ left, top, width: cropW, height: cropH })
    .resize(1200, 630, { fit: "cover" })
    .flatten({ background: bgHex })
    .composite([{ input: overlay, left: 0, top: 0 }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(destPath);
}

function recordAsset(baseWeb, filename, role, source, width, height) {
  return {
    role,
    path: `${baseWeb}/${filename}`,
    source,
    width,
    height,
    aspectRatio: `${width}:${height}`,
    verificationStatus: "generated_on_disk",
  };
}

async function main() {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  fs.mkdirSync(SOCIAL_DIR, { recursive: true });

  const manifestTemplates = [];

  for (const tpl of TEMPLATES) {
    const srcPath = path.join(ROOT, tpl.master);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing source asset for ${tpl.id}: ${tpl.master}`);
    }
    const tplDir = path.join(OUT_ROOT, tpl.id);
    if (fs.existsSync(tplDir)) {
      fs.rmSync(tplDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tplDir, { recursive: true });

    const trimmed = await loadTrimmedBuffer(srcPath, tpl.trimTop ?? 0, tpl.trimEdge ?? 0);
    const srcMeta = { width: trimmed.width, height: trimmed.height };
    const baseWeb = `/assets/wedding/${tpl.id}`;
    const assets = {};

    if (tpl.coupleStatus === "dedicated_ai_master") {
      await sharp(trimmed.buffer).jpeg({ quality: 92, mozjpeg: true }).toFile(path.join(tplDir, "master-hero.jpg"));
      await sharp(trimmed.buffer).resize(960, 1280, { fit: "cover", position: "centre" }).webp({ quality: 84 }).toFile(path.join(tplDir, "cover.webp"));
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "card.webp"), tpl.crops.wide, { width: 640, height: 480 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "couple.webp"), tpl.crops.couple, { width: 760, height: 950 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "bride.webp"), tpl.crops.bride, { width: 640, height: 800 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "groom.webp"), tpl.crops.groom, { width: 640, height: 800 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "moment-wide.webp"), tpl.crops.wide, { width: 1200, height: 760 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "detail-square.webp"), tpl.crops.square, { width: 800, height: 800 });

      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "gallery-01.webp"), tpl.crops.g1, { width: 900, height: 1200 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "gallery-02.webp"), tpl.crops.g2, { width: 800, height: 800 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "gallery-03.webp"), tpl.crops.g3, { width: 1200, height: 800 });
      await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "gallery-04.webp"), tpl.crops.g4, { width: 800, height: 1000 });

      let g5Source = "derived_crop";
      if (tpl.venueAlt && fs.existsSync(path.join(ROOT, tpl.venueAlt))) {
        await writeFitWebp(path.join(ROOT, tpl.venueAlt), path.join(tplDir, "gallery-05.webp"), { width: 900, height: 900 }, 82);
        g5Source = "existing_template_asset";
      } else {
        await writeCrop(trimmed.buffer, srcMeta, path.join(tplDir, "gallery-05.webp"), tpl.crops.g5, { width: 900, height: 900 });
      }

      assets["master-hero.jpg"] = recordAsset(baseWeb, "master-hero.jpg", "master", "ai_generated_master", srcMeta.width, srcMeta.height);
      assets["card.webp"] = recordAsset(baseWeb, "card.webp", "card", "derived_crop", 640, 480);
      assets["cover.webp"] = recordAsset(baseWeb, "cover.webp", "cover", "ai_generated_master", 960, 1280);
      assets["bride.webp"] = recordAsset(baseWeb, "bride.webp", "bride", "derived_crop", 640, 800);
      assets["groom.webp"] = recordAsset(baseWeb, "groom.webp", "groom", "derived_crop", 640, 800);
      assets["couple.webp"] = recordAsset(baseWeb, "couple.webp", "couple", "derived_crop", 760, 950);
      assets["moment-wide.webp"] = recordAsset(baseWeb, "moment-wide.webp", "moment-wide", "derived_crop", 1200, 760);
      assets["detail-square.webp"] = recordAsset(baseWeb, "detail-square.webp", "detail-square", "derived_crop", 800, 800);
      assets["gallery-01.webp"] = recordAsset(baseWeb, "gallery-01.webp", "gallery", "derived_crop", 900, 1200);
      assets["gallery-02.webp"] = recordAsset(baseWeb, "gallery-02.webp", "gallery", "derived_crop", 800, 800);
      assets["gallery-03.webp"] = recordAsset(baseWeb, "gallery-03.webp", "gallery", "derived_crop", 1200, 800);
      assets["gallery-04.webp"] = recordAsset(baseWeb, "gallery-04.webp", "gallery", "derived_crop", 800, 1000);
      assets["gallery-05.webp"] = recordAsset(baseWeb, "gallery-05.webp", "gallery", g5Source, 900, 900);
    } else {
      const extras = (tpl.extraLocalAssets ?? [])
        .map((p) => path.join(ROOT, p))
        .filter((p) => fs.existsSync(p));
      const pick = (i) => (extras.length > 0 ? extras[i % extras.length] : srcPath);

      await writeFitWebp(srcPath, path.join(tplDir, "cover.webp"), { width: 960, height: 1280 }, 84);
      await writeFitWebp(srcPath, path.join(tplDir, "card.webp"), { width: 640, height: 480 }, 82);
      await writeFitWebp(pick(0), path.join(tplDir, "bride.webp"), { width: 640, height: 800 }, 82, "attention");
      await writeFitWebp(pick(1), path.join(tplDir, "groom.webp"), { width: 640, height: 800 }, 82, "attention");
      await writeFitWebp(srcPath, path.join(tplDir, "couple.webp"), { width: 760, height: 950 }, 82, "attention");
      await writeFitWebp(srcPath, path.join(tplDir, "moment-wide.webp"), { width: 1200, height: 760 }, 82, "centre");
      await writeFitWebp(pick(0), path.join(tplDir, "detail-square.webp"), { width: 800, height: 800 }, 82, "centre");
      await writeFitWebp(srcPath, path.join(tplDir, "gallery-01.webp"), { width: 900, height: 1200 }, 82);
      await writeFitWebp(pick(0), path.join(tplDir, "gallery-02.webp"), { width: 800, height: 800 }, 82);
      await writeFitWebp(pick(1), path.join(tplDir, "gallery-03.webp"), { width: 1200, height: 800 }, 82);
      await writeFitWebp(pick(2), path.join(tplDir, "gallery-04.webp"), { width: 800, height: 1000 }, 82);
      await writeFitWebp(pick(3), path.join(tplDir, "gallery-05.webp"), { width: 900, height: 900 }, 82);

      const dims = {
        "card.webp": [640, 480],
        "cover.webp": [960, 1280],
        "bride.webp": [640, 800],
        "groom.webp": [640, 800],
        "couple.webp": [760, 950],
        "moment-wide.webp": [1200, 760],
        "detail-square.webp": [800, 800],
        "gallery-01.webp": [900, 1200],
        "gallery-02.webp": [800, 800],
        "gallery-03.webp": [1200, 800],
        "gallery-04.webp": [800, 1000],
        "gallery-05.webp": [900, 900],
      };
      for (const fname of REQUIRED_SLOTS) {
        const [w, h] = dims[fname];
        assets[fname] = {
          ...recordAsset(baseWeb, fname, fname.split(".")[0], "existing_template_asset", w, h),
          verificationStatus: "placeholder_pending_batch_2_couple",
        };
      }
    }

    const ogOut = path.join(SOCIAL_DIR, `og-${tpl.id}.jpg`);
    await buildOgCard({
      srcBuf: trimmed.buffer,
      srcMeta,
      ogTop: tpl.ogTop ?? 0.28,
      destPath: ogOut,
      badge: tpl.name,
      title: tpl.couple,
      subtitle: tpl.subtitle,
      accentHex: tpl.accentHex,
      bgHex: tpl.bgHex,
    });
    assets["ogCard"] = {
      role: "og",
      path: `/assets/wedding/social/og-${tpl.id}.jpg`,
      source: tpl.coupleStatus === "dedicated_ai_master" ? "derived_crop" : "existing_template_asset",
      width: 1200,
      height: 630,
      aspectRatio: "1200:630",
      verificationStatus: "generated_on_disk",
    };

    for (const slot of REQUIRED_SLOTS) {
      if (!fs.existsSync(path.join(tplDir, slot))) {
        throw new Error(`Missing required slot ${slot} for ${tpl.id}`);
      }
    }

    manifestTemplates.push({
      templateId: tpl.id,
      templateName: tpl.name,
      fictionalCouple: tpl.couple,
      coupleStatus: tpl.coupleStatus,
      folderPath: baseWeb,
      sourceMaster: tpl.master,
      requiredSlotCount: REQUIRED_SLOTS.length,
      assets,
      plannedSecondaryPrompts: tpl.plannedSecondaryPrompts,
    });
  }

  const edTrimmed = await loadTrimmedBuffer(path.join(ROOT, TEMPLATES[1].master), 0, 0);
  const defaultSocialOut = path.join(SOCIAL_DIR, "kalanikah-og-default.jpg");
  await buildOgCard({
    srcBuf: edTrimmed.buffer,
    srcMeta: { width: edTrimmed.width, height: edTrimmed.height },
    ogTop: 0.22,
    destPath: defaultSocialOut,
    badge: "Undangan Pernikahan Digital",
    title: "KalaNikah",
    subtitle: "Desain editorial hangat untuk momen bahagia Anda",
    accentHex: "#B5935A",
    bgHex: "#1F1A14",
  });
  fs.copyFileSync(defaultSocialOut, path.join(ROOT, "public", "og-image.jpg"));

  const manifest = {
    version: 2,
    generatedAt: new Date().toISOString(),
    summary: {
      totalTemplates: TEMPLATES.length,
      dedicatedAiCoupleMasters: TEMPLATES.filter((t) => t.coupleStatus === "dedicated_ai_master").length,
      pendingBatch2Couples: TEMPLATES.filter((t) => t.coupleStatus === "pending_batch_2").map((t) => t.id),
      requiredSlotsPerTemplate: REQUIRED_SLOTS.length,
      honestyNote:
        "All 15 templates now have their own exclusive, distinct fictional Indonesian couple AI master photograph. Primary master-hero and cover files are generated masters, while gallery, portrait, card, and backdrop variations inside each folder are derived crops or existing template detail artwork (honestly labeled in source).",
    },
    platformDefaultOg: {
      path: "/og-image.jpg",
      backupPath: "/assets/wedding/social/kalanikah-og-default.jpg",
      width: 1200,
      height: 630,
      format: "jpeg",
      source: "derived_crop",
    },
    templates: manifestTemplates,
  };

  fs.writeFileSync(path.join(OUT_ROOT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(
    `Built ${manifestTemplates.length} dedicated template folders (${manifest.summary.dedicatedAiCoupleMasters} unique AI couple masters, ${manifest.summary.pendingBatch2Couples.length} pending Batch 2), 16 OG JPEGs, and manifest.json v2`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
