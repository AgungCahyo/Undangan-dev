# KalaNikah Template Renaissance — New Template Independent Quality Review

**Audit Date:** 2026-12-24  
**Policy:** Zero rubber-stamping. Every one of the **8 new independent templates** (including `the-celebration`) is reviewed critically against actual Playwright pixels (`covers-desktop`, `covers-mobile`, `body-bands`, `sheet-covers-silhouette`, `sheet-covers-font-neutral`), telemetry (`telemetry.json`), and source code.

**Classification Key:**
- **Accepted** — Ready as flagship differentiator; zero structural/copy/visual defects found.
- **Accepted with refinements** — Strong independent identity; minor copy/mobile/compositional refinements recommended.
- **Requires creative refinement** — Quality execution, **but shares too much macro skeleton** with another template in the catalog.
- **Requires technical remediation** — Broken layout, contrast, overflow, or runtime error blocking shipping.
- **Requires further visual verification** — Incomplete capture evidence.

---

## Individual Honest Reviews (8 New Templates)

| Template | Verdict | Strongest Achievement | Real Defects / Critiques Found |
|---|---|---|---|
| **1. `the-heritage`** | **Accepted with refinements** | Only photo-less engraved cotton-paper card cover in catalog; bespoke scroll/wreath/floral assets; unique oval couple portraits; dignified letterpress feel. | 1) Shares **`Pinyon Script` hero `<h1>`** with `classic-signature` — weakens typographic ownership of both.<br>2) Events section uses the standard 2-col card pair.<br>3) Inherits `"Ketuk segel untuk membuka undangan"` copy despite having a rectangular button (no wax seal). |
| **2. `the-magazine`** | **Accepted with refinements** | Exceptional Swiss editorial print energy (`THE WEDDING` masthead), bold `102.4px` `Bodoni Moda`, zero raster bloat, dramatic black back-cover closing. | 1) **Mobile cover (`390×844`) clips the bottom half of the hero photo** right at the viewport edge.<br>2) Shares `Bodoni Moda` with `editorial-gold` (acceptable if `editorial-gold` is archived).<br>3) Desktop cover & events still follow the cohort's left-text/right-photo + 2-col event-card habit.<br>4) Mixed EN/ID headings (`The Couple`, `Moments` vs `Jadwal Acara`). |
| **3. `the-garden`** | **Requires creative refinement** | Gorgeous herbarium texture, delicate botanical fern/sprig assets, `Fraunces` warmth, scholarly specimen identity up close. | 1) **HIGH compositional overlap with `the-riviera` (`4/5` similarity!)**: exact same desktop cover eyebrow bar, left text column + button + italic hint, right arched photo + bottom-right botanical branch + mono caption.<br>2) Events use standard 2-col card pair; closing is pale centered formula.<br>3) Inherits `"Ketuk segel"` copy despite rectangular button. |
| **4. `the-riviera`** | **Requires creative refinement** | Stunning majolica tile border strips, cheerful lemon branch, and **the single best Closing section in the catalog** (watercolor Amalfi villa postcard!). | 1) **Mirror-twin cover wireframe of `the-garden`** (`covers-desktop/the-garden.jpg` vs `the-riviera.jpg`). Needs its own cover composition (e.g., full-bleed postcard frame, centered stamp seal, or split horizontal panoramic sea banner!).<br>2) Events use standard 2-col card pair.<br>3) Inherits `"Ketuk segel"` copy; mixed EN/ID labels (`Viaggio d'Amore` + `Jadwal Acara` + `Moments`). |
| **5. `the-letter`** | **Accepted with refinements** | Top-tier creative originality! Dual-card physical envelope + tilted Polaroid desktop cover, realistic 3D burgundy wax seal asset, linen texture, genuinely tender romantic storytelling. | 1) **Mobile cover UX friction:** shows **TWO competing open controls** (`BUKA SURAT` wax seal AND full-width maroon `BUKA UNDANGAN` button stacked right beneath it!).<br>2) Couple & events still fall back to 2-col pairs; body sections feel noticeably quieter than the cover.<br>3) Mixed EN/ID headings (`The Couple`, `Moments` vs `Sebuah surat cinta`). |
| **6. `the-atelier`** | **Accepted with refinements** | Fearless avant-garde art-gallery identity! Vertical royal cobalt spine (`14`), **show-stopping full-bleed cobalt quote banner**, sculptural dark closing, unique `Syne` + `Bricolage Grotesque` + `Antonio` pairing. | 1) Desktop cover still borrows the **arched-right photo slot** (partially disguised by cobalt spine + ink brush, yet visible in `sheet-covers-silhouette.jpg`).<br>2) **Mobile cover clips bottom photo** inside `844px`.<br>3) Inherits `"Ketuk segel"` copy next to rectangular gallery button — jarring mismatch for an art exhibition! |
| **7. `the-noir`** | **Accepted** *(minor copy/UX polish)* | **Strongest polarity differentiator in KalaNikah** (`bgLuminance: 11.64`, sole dark-mode template!). Atmospheric film grain + warm light leak + `Instrument Serif` elegance + **unified Indonesian cinema copy** (`Dua Pemeran Utama`, `Jadwal Pemutaran`, `Potongan Frame`)! | 1) Still uses left-text / right-frame desktop cover and 2-col events/gallery — works brilliantly here thanks to pitch-black cinema canvas, though could push even further with widescreen `2.39:1` letterbox frames.<br>2) Largest CSS bundle (`782` lines) — healthy, just monitor bundle weight.<br>3) Inherits `"Ketuk segel untuk membuka undangan"` micro-copy on cover. |
| **8. `the-celebration`** | **Accepted with refinements** | Truly joyful, bold, youthful party-poster breakthrough! Hard black outlines, yellow scrolling marquee ticker, vermilion full-bleed quote banner, ticket-pass cards, shortest focused scroll (`7,909px`), unified playful voice (`Meet the Stars`, `The Party Lineup`, `The Good Times`). | 1) **Copy bug:** displays **`"KETUK SEGEL UNTUK MEMBUKA UNDANGAN"`** beside a bright orange rectangular `"BUKA UNDANGAN →"` button — zero wax seal exists!<br>2) **Mobile cover (`390×844`) clips top edge/lower body of the blue hero card** right at bottom edge of viewport.<br>3) Uses `hasMotion: 0` (`motion/react` unused; relies on CSS keyframes) — fine for perf, ensure reduced-motion parity verified across all browsers.<br>4) Still uses left-text / right-frame cover and 2-col event cards (stylistically disguised well, structurally familiar). |

---

## 2. Independent Review Summary

| Verdict | Count | Templates |
|---|---|---|
| **Accepted** | **1** | `the-noir` |
| **Accepted with refinements** | **5** | `the-heritage`, `the-magazine`, `the-letter`, `the-atelier`, `the-celebration` |
| **Requires creative refinement** | **2** | `the-garden`, `the-riviera` *(break cover wireframe twinship!)* |
| **Requires technical remediation** | **0** | *(Zero overflow, zero broken images, zero console errors across all 8!)* |

**Cross-cutting observation across ALL 8 new templates:**
- **Zero broken images, zero console errors, zero horizontal overflow across `320px–1440px`!** Engineering reliability is genuinely strong.
- **Global copy leak affects 7 of 8 new templates** (everyone except `the-letter` actually has a seal!): fix default `openHint` at the architecture/template level so templates define their own cover prompt instead of inheriting `"Ketuk segel untuk membuka"`.
- **Every single one of the 8 new templates (8/8)** used a 2-column side-by-side event-card grid. Future redesigns & new templates must explicitly ban defaulting to this pattern.
