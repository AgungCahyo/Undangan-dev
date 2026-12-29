import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_ROOT = path.join(ROOT, "public", "assets", "wedding");
const SOCIAL_DIR = path.join(OUT_ROOT, "social");

const TEMPLATES = [
  {
    id: "botanical-sage",
    label: "Botanical Sage",
    couple: "Nadia & Dimas",
    subtitle: "Glass Conservatory Wedding",
    accentHex: "#4E6352",
    bgHex: "#1E2820",
    master: "src/assets/images/wedding_botanical_sage_1798513162126.jpg",
    crops: {
      closeup: { left: 0.18, top: 0.22, width: 0.64, height: 0.50 },
      bride: { left: 0.24, top: 0.24, width: 0.34, height: 0.44 },
      groom: { left: 0.42, top: 0.22, width: 0.36, height: 0.44 },
      wide: { left: 0.04, top: 0.20, width: 0.92, height: 0.48 },
      square: { left: 0.14, top: 0.24, width: 0.72, height: 0.54 },
    },
    plannedSecondaryPrompts: [
      "Detail close-up of white garden roses, olive leaves, and wedding rings on sage linen paper, natural morning light",
      "Wide shot of intimate glass conservatory reception long table with sage linen napkins and tapered ivory candles",
      "Candid portrait of bride walking along stone garden path holding organic white bouquet",
    ],
  },
  {
    id: "editorial-gold",
    label: "Editorial Gold",
    couple: "Laras & Ardian",
    subtitle: "Neoclassical Ballroom Edition",
    accentHex: "#B5935A",
    bgHex: "#1F1A14",
    master: "src/assets/images/wedding_editorial_gold_1798513162625.jpg",
    crops: {
      closeup: { left: 0.14, top: 0.20, width: 0.72, height: 0.52 },
      bride: { left: 0.18, top: 0.22, width: 0.38, height: 0.46 },
      groom: { left: 0.44, top: 0.20, width: 0.38, height: 0.46 },
      wide: { left: 0.02, top: 0.18, width: 0.96, height: 0.48 },
      square: { left: 0.10, top: 0.20, width: 0.80, height: 0.60 },
    },
    plannedSecondaryPrompts: [
      "Editorial flatlay of cream letterpress invitation suite, wax seal, calla lilies, and gold wedding bands on marble",
      "Grand ballroom dining table with antique gold flatware, crystal stemware, and soft candlelight",
      "Wide black-and-white style candid moment of couple walking down limestone staircase",
    ],
  },
  {
    id: "minimal-ivory",
    label: "Minimal Ivory",
    couple: "Clara & Reza",
    subtitle: "Warm Limewash Studio",
    accentHex: "#8C8273",
    bgHex: "#24211D",
    master: "src/assets/images/wedding_minimal_ivory_1798513163156.jpg",
    crops: {
      closeup: { left: 0.16, top: 0.34, width: 0.68, height: 0.48 },
      bride: { left: 0.20, top: 0.34, width: 0.36, height: 0.44 },
      groom: { left: 0.38, top: 0.34, width: 0.36, height: 0.44 },
      wide: { left: 0.04, top: 0.32, width: 0.92, height: 0.46 },
      square: { left: 0.12, top: 0.30, width: 0.76, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Minimalist still life of two gold rings on travertine stone beside ivory sheer linen curtain",
      "Close-up of hands holding modest ivory silk bridal bouquet against limewash plaster wall",
      "Serene quiet studio table with single ceramic vase and white ranunculus",
    ],
  },
  {
    id: "rose-terracotta",
    label: "Rose Terracotta",
    couple: "Amara & Bima",
    subtitle: "Sunset Courtyard Arch",
    accentHex: "#B56E5C",
    bgHex: "#2C1D18",
    master: "src/assets/images/wedding_rose_terracotta_1798513164508.jpg",
    crops: {
      closeup: { left: 0.18, top: 0.28, width: 0.64, height: 0.48 },
      bride: { left: 0.24, top: 0.28, width: 0.34, height: 0.44 },
      groom: { left: 0.44, top: 0.26, width: 0.34, height: 0.44 },
      wide: { left: 0.04, top: 0.22, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.24, width: 0.76, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Outdoor sunset courtyard dinner table with terracotta linen runner, dusty roses, and ceramic vessels",
      "Flatlay of hand-torn cotton paper invitation, dried olive sprig, and dusty rose silk ribbon",
      "Warm golden hour close-up of peach ranunculus bridal bouquet on limestone steps",
    ],
  },
  {
    id: "coastal-navy",
    label: "Coastal Navy",
    couple: "Dina & Kevin",
    subtitle: "Bali Cliffside Twilight",
    accentHex: "#3C5E85",
    bgHex: "#101B2B",
    master: "src/assets/images/wedding_coastal_navy_1798513165274.jpg",
    crops: {
      closeup: { left: 0.18, top: 0.30, width: 0.64, height: 0.46 },
      bride: { left: 0.24, top: 0.30, width: 0.34, height: 0.44 },
      groom: { left: 0.40, top: 0.28, width: 0.34, height: 0.44 },
      wide: { left: 0.04, top: 0.24, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.26, width: 0.76, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Twilight cliffside reception table with deep navy napkins, hurricane glass lanterns, and white orchids",
      "Detail shot of navy wax-sealed stationery resting beside sea breeze curtains overlooking ocean",
      "Wide horizon silhouette of limestone terrace arches at blue hour dusk in Bali",
    ],
  },
  {
    id: "classic-burgundy",
    label: "Classic Burgundy",
    couple: "Sekar & Raden Arya",
    subtitle: "Balai Keraton Pendopo",
    accentHex: "#8C3B43",
    bgHex: "#211114",
    master: "src/assets/images/wedding_classic_burgundy_1798513165612.jpg",
    crops: {
      closeup: { left: 0.18, top: 0.26, width: 0.64, height: 0.48 },
      bride: { left: 0.22, top: 0.26, width: 0.34, height: 0.46 },
      groom: { left: 0.44, top: 0.26, width: 0.34, height: 0.46 },
      wide: { left: 0.04, top: 0.22, width: 0.92, height: 0.48 },
      square: { left: 0.12, top: 0.24, width: 0.76, height: 0.56 },
    },
    plannedSecondaryPrompts: [
      "Close-up of Javanese jasmine melati ronce garland, gold keris ornament, and batik jarik silk fabric",
      "Grand antique carved teakwood pendopo evening reception with glowing hanging brass lamps",
      "Still life of burgundy velvet ring box and antique gold wedding bands on carved wood tray",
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

async function saveCrop(srcPath, destPath, meta, frac, resizeOpts, quality = 82) {
  const left = Math.max(0, Math.round(meta.width * frac.left));
  const top = Math.max(0, Math.round(meta.height * frac.top));
  const width = Math.min(meta.width - left, Math.max(100, Math.round(meta.width * frac.width)));
  const height = Math.min(meta.height - top, Math.max(100, Math.round(meta.height * frac.height)));

  await sharp(srcPath)
    .extract({ left, top, width, height })
    .resize(resizeOpts.width, resizeOpts.height, { fit: "cover", position: "attention" })
    .webp({ quality })
    .toFile(destPath);
}

async function buildOgCard({ srcPath, destPath, badge, title, subtitle, accentHex, bgHex }) {
  const overlay = makeOgOverlaySvg({ badge, title, subtitle, accentHex });
  await sharp(srcPath)
    .resize(1200, 630, { fit: "cover", position: "attention" })
    .flatten({ background: bgHex })
    .composite([{ input: overlay, left: 0, top: 0 }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(destPath);
}

async function main() {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  fs.mkdirSync(SOCIAL_DIR, { recursive: true });

  const manifestEntries = [];

  for (const tpl of TEMPLATES) {
    const srcPath = path.join(ROOT, tpl.master);
    const tplDir = path.join(OUT_ROOT, tpl.id);
    fs.mkdirSync(tplDir, { recursive: true });

    const meta = await sharp(srcPath).metadata();
    if (!meta.width || !meta.height) {
      throw new Error(`Invalid metadata for ${tpl.master}`);
    }

    // 1. Master JPEG copy
    const masterOut = path.join(tplDir, "master-hero.jpg");
    fs.copyFileSync(srcPath, masterOut);

    // 2. Optimized hero WebP
    const heroOut = path.join(tplDir, "hero.webp");
    await sharp(srcPath)
      .resize(960, 1280, { fit: "cover", position: "centre" })
      .webp({ quality: 84 })
      .toFile(heroOut);

    // 3. Art-directed derived crops
    await saveCrop(srcPath, path.join(tplDir, "portrait-closeup.webp"), meta, tpl.crops.closeup, { width: 760, height: 950 });
    await saveCrop(srcPath, path.join(tplDir, "portrait-bride.webp"), meta, tpl.crops.bride, { width: 640, height: 800 });
    await saveCrop(srcPath, path.join(tplDir, "portrait-groom.webp"), meta, tpl.crops.groom, { width: 640, height: 800 });
    await saveCrop(srcPath, path.join(tplDir, "moment-wide.webp"), meta, tpl.crops.wide, { width: 1200, height: 760 });
    await saveCrop(srcPath, path.join(tplDir, "detail-square.webp"), meta, tpl.crops.square, { width: 800, height: 800 });

    // 4. OG card
    const ogOut = path.join(SOCIAL_DIR, `og-${tpl.id}.jpg`);
    await buildOgCard({
      srcPath,
      destPath: ogOut,
      badge: tpl.label,
      title: tpl.couple,
      subtitle: tpl.subtitle,
      accentHex: tpl.accentHex,
      bgHex: tpl.bgHex,
    });

    const baseWeb = `/assets/wedding/${tpl.id}`;
    manifestEntries.push({
      templateId: tpl.id,
      label: tpl.label,
      fictionalCouple: tpl.couple,
      sourceMaster: tpl.master,
      assets: {
        masterHero: { path: `${baseWeb}/master-hero.jpg`, source: "ai_generated_master", width: meta.width, height: meta.height },
        hero: { path: `${baseWeb}/hero.webp`, source: "ai_generated_master", width: 960, height: 1280 },
        portraitCloseup: { path: `${baseWeb}/portrait-closeup.webp`, source: "derived_crop", width: 760, height: 950 },
        portraitBride: { path: `${baseWeb}/portrait-bride.webp`, source: "derived_crop", width: 640, height: 800 },
        portraitGroom: { path: `${baseWeb}/portrait-groom.webp`, source: "derived_crop", width: 640, height: 800 },
        momentWide: { path: `${baseWeb}/moment-wide.webp`, source: "derived_crop", width: 1200, height: 760 },
        detailSquare: { path: `${baseWeb}/detail-square.webp`, source: "derived_crop", width: 800, height: 800 },
        ogCard: { path: `/assets/wedding/social/og-${tpl.id}.jpg`, source: "derived_crop", width: 1200, height: 630 },
      },
      plannedSecondaryPrompts: tpl.plannedSecondaryPrompts,
    });
  }

  // Platform default OG image (1200x630 real JPEG replacing legacy SVG-as-JPG)
  const defaultSrc = path.join(ROOT, TEMPLATES[1].master);
  const defaultSocialOut = path.join(SOCIAL_DIR, "kalanikah-og-default.jpg");
  await buildOgCard({
    srcPath: defaultSrc,
    destPath: defaultSocialOut,
    badge: "Undangan Pernikahan Digital",
    title: "KalaNikah",
    subtitle: "Desain editorial hangat untuk momen bahagia Anda",
    accentHex: "#B5935A",
    bgHex: "#1F1A14",
  });
  fs.copyFileSync(defaultSocialOut, path.join(ROOT, "public", "og-image.jpg"));

  const preservedAssets = [
    "/images/templates/botanical-sage-v2/conservatory-hero.jpg",
    "/images/templates/botanical-sage-v2/conservatory-courtyard.jpg",
    "/images/templates/rose-terracotta-v2/courtyard-arch.jpg",
    "/images/templates/balai-keraton/pendopo-arch.jpg",
    "/images/templates/classic-signature-v2/atelier-still.jpg",
    "/images/templates/riviera-amalfi-villa.webp",
    "/images/templates/noir-cinema-still.webp",
    "/images/templates/celebration-bouquet.webp",
    "/images/templates/celebration-cake.webp",
    "/images/templates/celebration-party-toast.webp",
  ].filter((webPath) => fs.existsSync(path.join(ROOT, "public", webPath.replace(/^\//, ""))));

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    generationNote:
      "6 unique fictional Indonesian wedding hero photographs were generated via generate_image (tool rate-limit cap of 6 calls per request). Art-directed crops and OG cards are honestly labeled source: 'derived_crop'. Secondary scene prompts are saved under plannedSecondaryPrompts for a future batch.",
    platformDefaultOg: {
      path: "/og-image.jpg",
      backupPath: "/assets/wedding/social/kalanikah-og-default.jpg",
      width: 1200,
      height: 630,
      format: "jpeg",
      source: "derived_crop",
    },
    templates: manifestEntries,
    preservedExistingTemplateAssets: preservedAssets.map((p) => ({
      path: p,
      source: "existing_template_asset",
    })),
  };

  fs.writeFileSync(path.join(OUT_ROOT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(`Built ${TEMPLATES.length} template suites, ${TEMPLATES.length + 2} OG JPEG files, and manifest.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
