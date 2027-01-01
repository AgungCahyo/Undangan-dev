# Rose Terracotta v2 — Ornamental Library & Decorative Asset Inventory

**Date:** 2026-12-24  
**Strategy:** Ornamental Library First (Reuse Existing Installed Libraries & Repository Assets Before Inventing New Dependencies or Heavy Vector Collections)  
**Target Aesthetic:** Mediterranean Romance (*Sun-baked Tuscan / Andalusian Villa Courtyard — Travertine Limewash, Kiln-Fired Terracotta, Dusty Rose & Olive Leaf*)

---

## 1. Installed Dependencies Inspected (`package.json` & `bun.lock` / `node_modules`)

| Library | Installed Version | License | Bundle / Runtime Impact | Decorative / Functional Capabilities Available | Suitability for Mediterranean Romance | Decision & Recommended Usage |
|---|---|---|---|---|---|---|
| **`lucide-react`** | `1.96.0` | **ISC** | Tree-shaken per icon (~0.5–1.5 KB each) | Clean stroke icons: `Calendar`, `MapPin`, `Heart`, `Check`, `Copy`, `Music`, `Pause`, `Play`, `Disc3`, `Volume2`, `VolumeX`, `Camera`, `Gamepad2`, `ExternalLink`, `Pin`, `Compass`, `Sun` | **UI Chrome & Affordance Only** (matches modern functional UI; does not replace Mediterranean organic florals) | **REUSE** strictly for functional affordances, calendar/map buttons, floating control bar, and music widget. Zero new icon package needed. |
| **`motion`** (`motion/react`) | `13.5.1` | **MIT** | Already bundled in core app runtime | `motion`, `useReducedMotion`, `whileInView`, `TemplateReveal`, `TemplateDividerReveal` via `/src/templates/shared/motion-presets.tsx` | **High** — gentle Mediterranean warm settling (`artistic` preset: `0.78s`, compositor-only `transform` + `opacity`, disabled in `editor` & `prefers-reduced-motion`) | **REUSE** existing `useTemplateMotion("artistic")` / `TemplateReveal` / `TemplateDividerReveal`. Zero GSAP/Lottie needed. |
| **`tailwindcss`** | `4.3.5` | **MIT** | Zero JS overhead (CSS-only) | Gradients, `clip-path`, `mask-image`, keyframe motion, blend modes (`mix-blend-multiply`), optical balance | **High** — powers Mediterranean Roman/Tuscan arch masks (`border-radius` / `clip-path`), repeating tile bands, and hairline dividers | **REUSE** with strict `.kn-tpl-rose-terracotta-v2` scoping. |
| **`next/image` & Font Pipeline** | `16.3.1` | **MIT** | Native image optimization + `blur-placeholders.ts` | Supports local WebP/JPEG assets + 27 pre-configured Google Fonts in `app/layout.tsx` (`--font-eb-garamond`, `--font-lora`, `--font-la-belle`, `--font-marcellus`, etc.) | **High** — `--font-eb-garamond` + `--font-lora` + unused `--font-la-belle` deliver warm Renaissance/Mediterranean typography with **0 new npm packages and 0 extra Google Font declarations** | **REUSE** `EB Garamond` + `Lora` + `La Belle Aurore` directly from `app/layout.tsx`. |

**New NPM Dependencies Evaluated & Rejected:**
- `react-rough-notation`, `gsap`, `lottie-react`, `@heroicons/react`, `roughjs`, `canvas-confetti`: **Not installed** — redundant with `motion/react`, inline `<svg>`, and CSS masks already in the workspace, keeping bundle size minimal and dependencies untouched.

---

## 2. Existing Repository Decorative Components & Raster Assets Inspected

### A. Shared SVG Components (`src/components/ui/`)

| Component | Type | License / Ownership | Visual Style | Suitability for Mediterranean Romance | Decision |
|---|---|---|---|---|---|
| `CornerFrame.tsx` | Inline `<svg>` (`40×40` double L-bracket) | Internal repo asset | Crisp rectangular letterpress corner rule | Structural perimeter; too austere alone without arch/tile geometry | **Inspected only** — replaced inside isolated `RoseV2Motifs.tsx` by Mediterranean notched tile corner bracket (`RoseV2CornerBracket`) tailored to travertine & terracotta. |
| `Flourish.tsx` | Inline `<svg>` (`240×36` C-scroll + diamond) | Internal repo asset | Classic French-Victorian diamond scroll | Clashes gently with Mediterranean villa stonework (feels like `the-heritage` / `classic-signature`) | **Inspected only** — replaced with olive-branch & ceramic-rosette rule (`RoseV2OliveDivider`). |
| `Ornament.tsx` | Inline `<svg>` (`16×16` nested diamond) | Internal repo asset | Minimalist diamond jewel mark | Generic diamond silhouette already over-represented across legacy v1 templates | **Inspected only** — replaced by Mediterranean clay rosette mark. |
| `WaxSeal.tsx` | Inline `<svg>` monogram seal | Internal repo asset | Wax envelope seal (`classic-signature`) | Inappropriate for non-seal cover (Phase 2A prohibits seal leakage onto non-seal templates) | **Excluded** — `rose-terracotta` uses architectural archway reveal, zero seal copy/UI. |

### B. Existing Raster Assets (`/public/images/templates/`)

| Asset Path | File Size | Visual Content | Suitability for Mediterranean Romance | Decision |
|---|---|---|---|---|
| `/images/templates/letter-botanical-rose.webp` | `17 KB` | Transparent-alpha hand-painted dusty terracotta garden rose & muted sage leaves | **Excellent match** — exact dusty rose & muted olive palette; ultra-lightweight watercolor sprite | **REUSE DIRECTLY** — layered gently overflowing section/vignette boundaries (`RoseV2WatercolorRose`, lazy-loaded on body sections). |
| `/images/templates/heritage-cotton-paper.jpg` | `64 KB` | Warm fibrous tactile cotton-rag paper surface | **High match** — adds authentic fine-art cotton stationery grain beneath travertine limewash surfaces | **REUSE DIRECTLY** — subtle CSS surface texture under `.rt2-surface-limewash` and `.rt2-surface-sand`. |
| `/images/templates/letter-linen-texture.webp` | `4.4 KB` | Subtle warm woven linen surface | **Good match** — crisp lightweight card texture for RSVP / couple profile stationery cards | **REUSE DIRECTLY** — subtle backdrop blend on `.rt2-stationery-card`. |
| `/images/templates/riviera-majolica-tile.webp` | `135 KB` | Cobalt-blue & bright mustard Amalfi Vietri ceramic tile (`the-riviera`) | **Low** — heavy cobalt blue conflicts with warm terracotta/rose polarity and overlaps `the-riviera` | **Inspected & Skipped** — replaced by dedicated warm terracotta/olive Mediterranean ceramic tile. |
| `/images/templates/garden-herbarium-paper.webp`, `garden-fern-corner.webp`, `garden-pressed-sprig.webp` | `3.5–111 KB` | Pressed woodland botanicals (`the-garden`) | **Low** — cool northern woodland fern specimens, not Tuscan olive/rose | **Inspected & Skipped**. |

---

## 3. Targeted New Assets Created (Only Where Existing Inventory Had Gaps)

Because existing repo assets lacked a **warm terracotta/olive geometric tile band**, a **Mediterranean courtyard villa arch**, and an **olive-branch + dusty rose crest**, exactly **3 cohesive bespoke assets** were generated (paired with lightweight inline SVG architectural motifs):

| File Path | Format & Size | Composition Role | Why Custom Creation Was Necessary |
|---|---|---|---|
| `/public/images/templates/rose-terracotta-v2/courtyard-arch.jpg` | JPEG (`1.2 MB`, `3:4`) | Photo-less opening architectural doorway & atmospheric courtyard focal portrait | No existing repo asset portrays a warm Tuscan terracotta stone arch with olive trees & blush climbing roses (`riviera-amalfi-villa.webp` is coastal cliff/cobalt sea). |
| `/public/images/templates/rose-terracotta-v2/olive-rose-sprig.webp` | Transparent-alpha WebP (`102 KB`, extracted cleanly from `rt2_olive_sprig_crest`) | Delicate olive wreath & terracotta rose sprite extending past frame/crest boundaries | `letter-botanical-rose.webp` alone is a vertical single stem; a curved olive-and-rose crescent integrates authentically around monograms, quote cards, and couple headers. |
| `/public/images/templates/rose-terracotta-v2/terracotta-tile.jpg` | JPEG (`1.1 MB`, `1:1` seamless) | Architectural ceramic mosaic band (`height: 16px`) & subtle low-opacity section trim | Replaces `riviera-majolica-tile.webp`'s cobalt-yellow palette with fired terracotta, olive green, ochre clay, and chalk travertine. |
| Inline `<svg>` in `RoseV2Motifs.tsx` (`RoseV2ArchFrame`, `RoseV2TerracottaCorner`, `RoseV2OliveDivider`) | ~3 KB TS source | Mediterranean trefoil/round-arch silhouette overlays, stepped terracotta tile corner brackets, and delicate olive-leaf hairline rules using `currentColor` | Crisp DPI-independent structural frames that bind React theme tokens (`--rt2-terracotta`, `--rt2-olive`, `--rt2-clay-gold`) to section boundaries with zero extra HTTP requests. |

---

## 4. Compositional Map Across Rose Terracotta v2 Sections

1. **Opening (`RoseV2Opening`):** Split courtyard architectural cover (`asymmetric` default, plus `centered` & `editorial` variants) combining CSS/SVG **Tuscan arch portal frame**, **terracotta tile hairline frieze**, crisp `courtyard-arch.jpg` photo-less fallback, subtle stepped tile corners (`RoseV2TerracottaCorner`), and `olive-rose-sprig.webp` vignette tucked cleanly at the corner of the arch plate (overflowing slightly without overlapping text). Zero seal language.
2. **Quote / Editorial Manifesto (`RoseV2Quote`):** Deep kiln-fired terracotta (`#6E2F21`) warm band anchored by `terracotta-tile.jpg` frieze edge, `olive-rose-sprig.webp` silhouette watermark kept off body prose, and `La Belle Aurore` poetic attribution.
3. **Couple (`RoseV2Couple`):** `heritage-cotton-paper.jpg` textured travertine stage with **Roman/Mediterranean arch-masked portraits** (`data-kn-role="romantic-couple-grid"` preserved) connected across desktop by `letter-botanical-rose.webp` centered between the arched frames (reused existing repo sprite!) and clean stacked stationery cards below.
4. **Events (`RoseV2Events`):** Two-column architectural villa loggia schedule cards (`Akad Nikah` & `Resepsi Taman`) framed by arched date medallions (`splitEventDate`) and a full-bleed `terracotta-tile.jpg` thin geometric band between `Events` and `Countdown`.
5. **Countdown & ImageBreak (`RoseV2Countdown` / `RoseV2ImageBreak`):** High-contrast warm sienna countdown arches + courtyard loggia frame breather image.
6. **Story (`RoseV2Story`):** Alternating / timeline / stacked romance chronicle on `letter-linen-texture.webp` matte cards with subtle ceramic diamond chapter dots.
7. **Gallery (`RoseV2Gallery`):** Arched lead hero frame + square ceramic-bordered companion prints (`grid`, `masonry`, `carousel`) + lightbox.
8. **RSVP / Wishes / Digital Gift / Closing (`RoseV2SectionsB`):** Warm cotton paper stationery plates with Tuscan olive accent buttons (`>= 44px` touch targets), `olive-rose-sprig.webp` crowning the monogram lockup on the Closing dark-clay sanctuary hall.
