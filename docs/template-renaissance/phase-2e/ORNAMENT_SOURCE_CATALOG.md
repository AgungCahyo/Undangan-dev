# Ornamental Source Catalog — `classic-signature@2.0.0` ("The Art of Monogram")

This catalog documents every visual asset, parametric SVG motif, and texture inspected, retained, created, or excluded during Phase 2E. Prioritization strictly followed: **1) Existing repository assets -> 2) Parametric / custom SVG -> 3) Targeted bespoke raster assets only where repository imagery could not represent bespoke French-atelier stationery textures.**

---

## 1. Integrated Parametric & Inline Vector Motifs (`SignatureV2Motifs.tsx`)

All ornamental line work renders via deterministic inline `<svg>` paths bound directly to palette inks (`#171513` obsidian, `#9f7e48`/`#d2b47c` champagne gold, `#f7f1e6` ivory), achieving infinite Retina/print sharpness with zero external network requests.

| Motif / Generator | Source | Technical Specification | Purpose in Template |
|---|---|---|---|
| `buildGuillocheWavePath()` (`GUILLOCHE_OUTER_WAVE`, `GUILLOCHE_INNER_WAVE`, `GUILLOCHE_INNER_ROSETTE`) | Original mathematics (`cx=120, cy=120`, 28-lobe & 16-lobe sinusoidal epitrochoid paths) | Closed deterministic `<path d="...">` + cardinal diamond compass ticks animated pass-by-pass with GSAP `DrawSVGPlugin` | Frames the live couple initials (`S&D`) on Cover (`centered`, `asymmetric`, `editorial`) and Closing colophon (`GsapMonogramEngraving.tsx`) |
| `SignatureV2EngravedCorners` | Original copperplate bevel SVG (`viewBox="0 0 48 48"`) | Mitered 45° inner/outer hairline corners + solid diamond keystone | Frames stationery borders on Cover, RSVP formal card, Quote & ImageBreak plaques |
| `SignatureV2EngravedDivider` | Original symmetric hairline rule (`viewBox="0 0 110 14"`) | Tapered blade rule with calligraphic vesica-piscis loop & central lozenge | Establishes cover sub-headline cadence & formal Closing colophon pause |
| `MonogramCornerBracket` | Original architectural horizontal plaque divider (`viewBox="0 0 280 20"`) | Split hairline rule bracketing a central diamond crest | Terminates every `SignatureV2SectionHeader` consistently across light & dark surfaces |

---

## 2. Integrated Raster Assets (`public/images/templates/classic-signature-v2/`)

| File Path | Format & Size | Dimensions | Source / Provenance | Visual Role | Loading Strategy |
|---|---|---|---|---|---|
| `/public/images/templates/classic-signature-v2/cotton-vellum.webp` | Lossless/high-efficiency WebP (**`12 KB`**) | Seamless `512×512` tile | Bespoke studio generation via KalaNikah image asset pipeline (`generate_image` / pipeline converted & verified locally) | Tactile subtle cold-press cotton-rag fiber surface layered over `.cs2-surface-vellum` & `.cs2-surface-vellum-warm` | CSS `background-image` repeat-tile cached once across all vellum sections |
| `/public/images/templates/classic-signature-v2/atelier-still.jpg` | Progressive JPEG (**`166 KB`**) | `3:4` portrait (`1024×1365`) | Bespoke studio editorial photography asset saved locally | Fallback portrait image when a couple creates a blank / photo-less invitation (cover chamfered plate & editorial still frame) | `next/image` optimized (`priority` on Cover fallback only; `atelier-still` never competes on photo-populated sections) |

---

## 3. Existing Repository Assets & External Sources Inspected and Excluded

| Source / Asset Audited | Size / Origin | Why Excluded from `classic-signature@2.0.0` |
|---|---|---|
| `src/components/ui/WaxSeal.tsx` & v1 gold metallic seal | Existing repo (`classic-signature@1.0.0`) | Preserved solely for archived `v1.0.0`; replaced in `v2.0.0` with vector guilloché crest + obsidian seal button so v2 rises cleanly above generic metallic PNG seals |
| `/images/templates/heritage-cotton-paper.jpg` (`64 KB`), `/images/templates/letter-linen-texture.webp` | Existing repo (`the-heritage` / `rose-terracotta-v2`) | Avoided reusing identical paper grain so `classic-signature@2.0.0` carries a lighter, cleaner **12 KB** cotton-rag surface distinct in warmth (`#f7f1e6`) |
| `/images/gallery-6.jpg` fallback default (`v1`) | Shared sample photo | Kept out of blank/photo-less fallbacks (`atelier-still.jpg` replaces stock couple photo on blank invitations, preventing stranger-couple leakage) |
| **Iconify UI Glyphs** (`iconoven:fleur-de-lis`, `tabler:laurel-wreath`, `game-icons:*`) | External open-source SVG packs | Inspected in Prototype 2; constant thick `1.5px` strokes looked clumsy beside delicate `0.6px` Didone typography |
| **Wikimedia Commons Heraldic Vectors** (e.g. `CC-BY-SA-4.0` flourishes) | Public web repositories | **Excluded** due to ShareAlike copyleft incompatibility with proprietary SaaS template bundling |
| **William Ingall 1899 Calligraphy Public-Domain Scans** | Historical archive bitmap scans | **Rejected** — auto-traced bitmaps produce jagged path node counts (`> 1500` anchor points) incompatible with clean GSAP `DrawSVG` stroke sequencing |
| **LottieFiles Community Swashes** | Marketplace Lottie JSON | Excluded due to mixed free-with-attribution restrictions and heavy player footprint (~95 KB+) |
