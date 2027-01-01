# KalaNikah Template Renaissance — Template DNA Audit

**Audit Date:** 2026-12-24  
**Data Basis:** Same `nadiaDimasDocument` rendered on `/e2e/template-compare`, Playwright telemetry (`telemetry.json`), source code (`src/templates/<id>/`), and pixel inspection of desktop/mobile covers and section bands.  
**Epistemic note:** Structural/technical traits (fonts, heights, assets, SVG counts, overflow, timings) are **verified facts**. Emotional/visual assessments are **expert qualitative evaluations**.

---

## DNA Summary Matrix (All 15 Templates)

### Legacy Cohort (7 Templates)

#### 1. `botanical-sage` — Botanical Sage
- **Identity DNA:** Intimate garden minimalism in soft sage-ivory. Currently feels like a clean SaaS starter rather than an atmospheric botanical keepsake.
- **Visual DNA:** Rounded arch photo frame (`999 999 18 18`), hairline sage borders, `Cormorant Garamond` display (`67.2px` cover H1) + `Lora` body, zero raster assets, 2 inline leaf SVGs. **Defect:** desktop cover white card is **left-aligned with ~35% empty void on the right** (`BotanicalOpening.tsx:37,184` lacks `items-center`/`mx-auto`).
- **Experience DNA:** Static split card cover, centered white quote box over pale faded photo, 2-col rounded couple arch cards, 2-col rounded event cards, asymmetric 4-photo mosaic gallery, centered pale closing. Body height: `8,020px` (11 sections).
- **Emotional DNA:** Calm, gentle, polite — lacks warmth, tactile paper richness, or memorable botanical craft (overshadowed by `the-garden`).
- **Technical DNA:** `298` CSS lines, `hasMotion: 3`, `whileInView` boilerplate, `0` overflow (`320–1440px`), `0` broken images, `2` loaded fonts.

#### 2. `editorial-gold` — Editorial Gold
- **Identity DNA:** Warm luxury editorial anchored to the legacy Agung & Tika lineage (`templates-catalog.ts:1778` still seeds from `agungTikaDocument`).
- **Visual DNA:** Full-bleed pale washed-out cover photo, sharp `0px` radii, `Bodoni Moda` display (`92px` cover H1) + `DM Sans` body + `Cormorant Garamond` secondary, zero raster assets, CSS hairline dividers with diamond glyph. **Defect:** pale white `ND` circle wax seal on bottom right has weak contrast over bright shirts/sky.
- **Experience DNA:** Full-bleed photo cover with bottom-left headline & bottom-right circle seal, clean vertical editorial event rows (a rare non-card-grid layout!), 2-col rectangular asymmetric couple photos, large-left/small-right gallery, pale centered closing. Body height: `9,486px`.
- **Emotional DNA:** Refined, understated, slightly washed out and dated next to `the-magazine` (which steals `Bodoni Moda` with far stronger Swiss contrast) and `the-heritage` (which delivers richer gold warmth).
- **Technical DNA:** `230` CSS lines, `1,921` TSX lines, `hasMotion: 4`, `whileInView: 8`, `0` overflow, `2` loaded fonts.

#### 3. `minimal-ivory` — Minimal Ivory
- **Identity DNA:** Clean contemporary architectural minimalism on warm ivory.
- **Visual DNA:** Crisp thin corner bracket marks, `Plus Jakarta Sans` display (`69.6px` cover H1) + `DM Sans` body, `2px/4px` radii, dark charcoal CTA block, zero raster assets, zero SVGs.
- **Experience DNA:** Split left-photo / right-copy cover card (one of the cleaner legacy covers!), asymmetric left-label quote strip, full-width 2-col rectangular couple grid with hairline top rules, **horizontal ruled event index rows** (strong differentiator!), 3-col rectangular gallery grid, left-aligned minimalist closing. Body height: `7,935px` (2nd shortest!).
- **Emotional DNA:** Honest, modern, uncluttered, breathable — arguably the **strongest and most coherent legacy template** functionally, though lacking a strong signature motif or texture.
- **Technical DNA:** `239` CSS lines, `1,755` TSX lines, `hasMotion: 3`, `whileInView: 5`, `0` overflow, `2` loaded fonts.

#### 4. `rose-terracotta` — displayed as "Rose Gold" *(mismatch)*
- **Identity DNA:** Soft romantic rose-copper invitation — **suffers identity confusion** between slug (`rose-terracotta`) and display name (`Rose Gold`).
- **Visual DNA:** Centered small rounded-arch portrait over ghost background photo, `Marcellus` display (`68px` cover H1) + `Lora` body + `Pinyon Script` accent, `10/12/6px` radii, full-width muted terracotta-rose bar CTA (`ND | KETUK SEGEL...`). Zero raster assets, 1 inline SVG.
- **Experience DNA:** Nearly **identical wireframe** to `coastal-navy` and `classic-burgundy` across Cover, Quote, Events (2-col cards), Gallery, and Closing! Body height: `10,032px` (longest template in catalog!).
- **Emotional DNA:** Gentle, safe, generic Indonesian SaaS wedding template — indistinguishable in silhouette from `coastal-navy` and `classic-burgundy`.
- **Technical DNA:** `228` CSS lines, `1,836` TSX lines, `hasMotion: 3`, `whileInView: 5`, `0` overflow, `2` loaded fonts.

#### 5. `coastal-navy` — Coastal Navy
- **Identity DNA:** Formal evening/gala navy stationery (misclassified in catalog as `minimal`!).
- **Visual DNA:** Top solid navy header bar, thin double outer frame, centered small rectangular portrait over ghost photo, `Libre Baskerville` display (`62.4px` cover H1) + `DM Sans` body + `Cinzel` caps, `0px` sharp radii, bottom full-width navy CTA bar. **Defect:** desktop cover clips bottom running label vertically right at `900px` edge.
- **Experience DNA:** Cover/Quote/Gallery/Couple mirror `rose-terracotta` and `classic-burgundy` closely; **Events (stacked horizontal navy date-block rows)** and **solid deep-navy Closing band** provide real visual relief! Body height: `8,702px`.
- **Emotional DNA:** Crisp, authoritative, trustworthy formal gala feel — let down by a cookie-cutter legacy cover and wrong `"minimal"` catalog label.
- **Technical DNA:** `201` CSS lines (smallest CSS in entire repo!), `1,902` TSX lines, `hasMotion: 3`, `whileInView: 6`, `0` overflow, `3` loaded fonts.

#### 6. `classic-burgundy` — Classic Burgundy
- **Identity DNA:** Ceremonial wine-burgundy formal invitation pitched as `"Mewah & seremonial adat"`.
- **Visual DNA:** Thin double burgundy outer border, centered small rectangular portrait over ghost photo, `Playfair Display` display (`69.6px` cover H1) + `Cormorant Garamond` body + `Cinzel` caps + `Pinyon Script` accent, `2px` radii, full-width burgundy bar CTA. Zero raster assets, 1 inline SVG.
- **Experience DNA:** **Clone of `rose-terracotta` and `coastal-navy`** on cover, quote card, 3-col gallery grid, and pale centered closing card. Promises *adat* ceremony in tagline, yet delivers **zero Indonesian/cultural ornament or structure**. Body height: `9,289px`.
- **Emotional DNA:** Safe, traditional, mildly luxurious solely through dark wine ink — completely devoid of heritage craft or cultural authenticity.
- **Technical DNA:** `232` CSS lines, `1,916` TSX lines, `hasMotion: 3`, `whileInView: 6`, `0` overflow, `3` loaded fonts.

#### 7. `classic-signature` — Classic Signature
- **Identity DNA:** KalaNikah's spiritual heritage flagship — personal calligraphic script over full-bleed photo with interactive split-half wax seal (`WaxSeal`).
- **Visual DNA:** Full-bleed ghosted couple photo, `Pinyon Script` calligraphic H1 (`85.6px` cover H1) + `Cormorant Garamond` secondary + `DM Sans` body, zero raster assets, split-seal button. **Severe defects:** (1) All copy & CTA start at `opacity: 0` with `0.25s–0.85s` staggered delays (`SignatureOpening.tsx:241–377`), rendering blank/ghost cover on first paint! (2) Script names slice directly across couple faces on desktop and shirts on mobile. (3) Weak hairline contrast on bright photos.
- **Experience DNA:** Magical seal-splitting iris reveal (`clipPath: circle()`), **but weak interior body** — faint ghost quote, single sparse vertical event stack, thin minimal borders resembling a stripped-down `editorial-gold`. Body height: `9,653px`.
- **Emotional DNA:** Sentimental and deeply personal **once settled**, yet feels incomplete, fragile, and commercially under-finished relative to the new cohort.
- **Technical DNA:** `288` CSS lines, `2,561` TSX lines (largest TSX in catalog!), `hasMotion: 1`, `0` overflow, `3` loaded fonts.

---

### New Independent Cohort (8 Templates)

#### 8. `the-heritage` — The Heritage
- **Identity DNA:** Engraved fine cotton-paper wedding suite — formal aristocratic heirloom stationery.
- **Visual DNA:** 4 bespoke raster assets (cotton paper texture, engraved corner scrolls, floral spray, monogram wreath). **Breaks the cover split mold** — pure centered stationery card with **zero hero photo**, sharp `0px` radii, `Pinyon Script` H1 (`73.6px`, **overlaps `classic-signature`!**) + `Cinzel` section headings + `Libre Baskerville` body + `Cormorant Garamond`.
- **Experience DNA:** Formal centered card cover, framed parchment quote card, **unique oval-framed couple portraits**, 2-col parchment event cards, 3-col portrait gallery with hairline captions, ornate framed closing card. Body height: `9,020px`.
- **Emotional DNA:** Dignified, timeless, tactile, genuinely ceremonial — closest thing in the catalog to real letterpress cotton invitation paper.
- **Technical DNA:** `415` CSS lines, `1,863` TSX lines, 4 assets, 1 SVG, `0` overflow, `4` loaded fonts.

#### 9. `the-magazine` — The Magazine
- **Identity DNA:** High-fashion Swiss editorial print magazine (`THE WEDDING`).
- **Visual DNA:** Pure typographic grid (zero raster assets, zero SVGs!), oversized `Bodoni Moda` display (`102.4px` — largest cover H1 in catalog, overlaps `editorial-gold`!) + `Plus Jakarta Sans` UI/body + `Cormorant Garamond` accents, strict `0px` corners, crisp hairline grids.
- **Experience DNA:** Bold masthead cover (left-text / right-photo split), black-and-white editorial quote spread, staggered 2-col couple spread, numbered `01 / 02` 2-col event cards, editorial asymmetric gallery, **dramatic solid-black back-cover closing**. Body height: `8,599px`.
- **Emotional DNA:** Sharp, fashion-forward, authoritative, photogenic — strong choice for urban studio/editorial prewedding shoots. Note: mobile cover clips the bottom photo edge inside `844px`.
- **Technical DNA:** `361` CSS lines, `1,856` TSX lines, `0` assets, `0` overflow, `3` loaded fonts.

#### 10. `the-garden` — The Garden
- **Identity DNA:** Botanical herbarium archival field journal (`PLATE 00 · SPECIMEN UNDANGAN`).
- **Visual DNA:** 5 bespoke raster assets (herbarium speckled paper, specimen fern, pressed sprig, specimen stamp, hero specimen). `Fraunces` display (`77.6px`) + `Source Serif 4` body + `IBM Plex Mono` metadata labels. Warm sage-parchment ground with deep forest green accents.
- **Experience DNA:** Left-text / right-arched-photo split cover (shares exact macro skeleton with `the-riviera`!), subtle herbarium quote band, asymmetric arched/rect couple frames with pressed botanicals, 2-col event cards, 3-col captioned contact-sheet gallery, botanical sprig closing. Body height: `8,759px`.
- **Emotional DNA:** Warm, scholarly, organic, deeply charming up close — weakened strategically only because its **macro cover wireframe is nearly cloned by `the-riviera`**.
- **Technical DNA:** `360` CSS lines, `2,170` TSX lines, 5 assets, 1 SVG, `0` overflow, `3` loaded fonts.

#### 11. `the-riviera` — The Riviera
- **Identity DNA:** Sun-drenched Amalfi coastal postcard (`CARTOLINA · AMALFI`, `VIAGGIO D'AMORE`).
- **Visual DNA:** 4 bespoke raster assets (majolica tile strip top/bottom border, watercolor lemon branch, sun emblem, stunning Amalfi villa closing postcard). `Italiana` display (`79.2px`) + `Outfit` body + `IBM Plex Mono` labels.
- **Experience DNA:** **Nearly identical cover skeleton to `the-garden`** (same eyebrow rule, same left stack + button + hint, same right arch frame + bottom-right illustration + `CARTOLINA` caption!). Staggered 2-col couple, 2-col event cards, large-left/small-right gallery, **standout Amalfi watercolor postcard closing**. Body height: `8,541px`.
- **Emotional DNA:** Breezy, sunlit, romantic destination wedding charm — strongest assets shine in the footer/closing and majolica strips; cover needs compositional separation from `the-garden`.
- **Technical DNA:** `381` CSS lines, `2,309` TSX lines, 4 assets, 2 SVGs, `0` overflow, `3` loaded fonts.

#### 12. `the-letter` — The Letter
- **Identity DNA:** Intimate handwritten love letter tucked inside a physical envelope with postage stamp, wax seal, and taped Polaroid photo.
- **Visual DNA:** 4 bespoke raster assets (linen texture, realistic burgundy 3D wax seal, postage stamp, pressed botanical rose). `Gilda Display` (`62.4px`) + `EB Garamond` body + `La Belle Aurore` script + `IBM Plex Mono`. **One of only 2 new templates breaking the cover split mold** via physical envelope + tilted Polaroid collage!
- **Experience DNA:** Envelope + Polaroid desktop cover (note: **mobile cover shows 2 redundant open controls** — `BUKA SURAT` seal AND `BUKA UNDANGAN` bar!), blush-linen quote band, staggered arch+rect couple photos, 2-col letter-sheet event cards, tilted Polaroid gallery, minimal rose + wax-seal closing. Body height: `8,865px`.
- **Emotional DNA:** Tender, nostalgic, tactile, intensely romantic — one of the most original and cohesive concepts in the entire catalog.
- **Technical DNA:** `405` CSS lines, `2,441` TSX lines, 4 assets, 2 SVGs, 1 clip/mask, `0` overflow, `4` loaded fonts.

#### 13. `the-atelier` — The Atelier
- **Identity DNA:** Contemporary art-gallery exhibition catalog (`KARYA UTAMA · 01`).
- **Visual DNA:** 4 bespoke raster assets (paper grain, bold ink brush stroke, minimalist sculpture photo, exhibition poster). `Syne` display (`77.6px`, distinctive geometric wide glyphs!) + `Bricolage Grotesque` body + `Antonio` condensed vertical rail + `IBM Plex Mono`. High-voltage royal cobalt blue (`#2338C2`-range) against stark gallery white & obsidian closing.
- **Experience DNA:** Poster-framed split cover with cobalt vertical spine (`14`), **show-stopping full-bleed cobalt quote banner**, crisp gallery-wall couple pair (arch + square), 2-col bold cobalt/black header event cards, geometric gallery cutout, **sculptural dark exhibition closing**. Body height: `9,345px`.
- **Emotional DNA:** Avant-garde, architectural, art-school confident — huge standout in `sheet-body-desktop-top.jpg` and `sheet-bands-closing.jpg`! Slightly echoes the arch-right cover pattern (partially disguised by cobalt spine & ink brush).
- **Technical DNA:** `426` CSS lines, `2,281` TSX lines, 4 assets, 0 SVGs, 1 clip/mask, `0` overflow, `4` loaded fonts.

#### 14. `the-noir` — The Noir
- **Identity DNA:** Moody romantic 35mm cinema premiere (`PREMIERE`, `Dua Pemeran Utama`, `Jadwal Pemutaran`, `Potongan Frame` — **consistent Indonesian copy!**).
- **Visual DNA:** **ONLY dark-mode canvas in entire 15-template catalog** (`bgLuminance: 11.64`)! 4 bespoke raster assets (film grain, warm crimson-amber light leak, cinema still, silk shadow). `Instrument Serif` display (`94.4px`) + `Manrope` body + `Oswald` condensed + `IBM Plex Mono`.
- **Experience DNA:** Cinema-poster split cover (dark film-frame corner ticks, wine CTA), atmospheric dark quote, dark diptych couple frames, dark ticket-style 2-col event cards, film-still gallery, brooding silk-shadow closing. Body height: `9,037px`.
- **Emotional DNA:** Magnetic, intimate, evening-luxury, unmistakably unique on first glance — the strongest visual polarity anchor in KalaNikah.
- **Technical DNA:** `782` CSS lines (largest CSS in entire repo!), `1,981` TSX lines, 4 assets, `0` SVGs, `0` overflow, `4` loaded fonts.

#### 15. `the-celebration` — The Celebration
- **Identity DNA:** Playful contemporary party poster & event pass (`SAVE THE DATE`, `Meet the Stars`, `The Party Lineup`, `The Good Times`).
- **Visual DNA:** 4 bespoke raster assets (speckled warm cream grain, playful toast clink illustration, painted bouquet, celebration cake). `Unbounded` chunky display (`78.4px`) + `Chivo` body + `Space Mono`. Bold black neo-brutalist outlines (`2px`), hard offset drop shadows, vermilion red + forest emerald + golden yellow marquee ticker!
- **Experience DNA:** Dynamic ticket-pass split cover with yellow scrolling marquee footer, **bold vermilion-red full-bleed quote banner**, colorful rounded-card couple pair, vibrant vermilion/emerald 2-col event tickets, expressive gallery, dark playful closing with starburst badge. Body height: `7,909px` (**shortest page in catalog!**). **Minor defect:** cover copy leaks legacy `"KETUK SEGEL UNTUK MEMBUKA UNDANGAN"` beside an un-sealed rectangular button!
- **Emotional DNA:** Joyful, youthful, energetic, unmistakably un-conventional — breaks the polite wedding-template mold harder than anything else in the catalog.
- **Technical DNA:** `655` CSS lines, `2,057` TSX lines, `hasMotion: 0` (pure CSS keyframes + IntersectionObserver), 4 assets, 3 SVGs, `0` overflow, `3` loaded fonts.
