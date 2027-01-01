# KalaNikah Template Renaissance — Visual Similarity Matrix & Experiments

**Audit Date:** 2026-12-24  
**Comparison Dataset:** Identical `nadiaDimasDocument` rendered at `1440×900` (desktop cover), `1280×720` (desktop body bands), and `390×844` (mobile cover) via `/e2e/template-compare`.  
**Scoring Scale (Qualitative Expert Rating, 1 = Completely Distinct → 5 = Near-Twin / Virtually Interchangeable):**

| Score | Meaning |
|---|---|
| `1` | Completely independent visual language, silhouette, polarity, and mood |
| `2` | Clearly distinct; only minor shared platform conventions |
| `3` | Moderate overlap in structure, typography, or motif (noticeable side-by-side) |
| `4` | High similarity; looks like a sibling theme/variation when color is neutralized |
| `5` | Near-twin; macro wireframe and section cadence are practically interchangeable |

---

## 1. Visual Isolation Experiments (Evidence Sheets)

All sheets generated under `docs/template-renaissance/artifacts/sheets/`:

1. **`sheet-covers-desktop.jpg`** (color, `1440×900`) — Immediate read: `the-noir` pops as the sole dark canvas; `the-celebration` pops via neo-brutalist color/ticket energy; `the-heritage` pops as a centered photo-less stationery card; `the-letter` pops via envelope + tilted Polaroid. **Meanwhile 3 legacy templates cluster into an identical frame (`rose-terracotta`, `coastal-navy`, `classic-burgundy`), and 2 new templates mirror each other almost line-for-line (`the-garden`, `the-riviera`).**
2. **`sheet-covers-grayscale.jpg`** (color removed) — Removing color **immediately collapses** `rose-terracotta`, `coastal-navy`, and `classic-burgundy` into one template. `the-garden` and `the-riviera` become **visually indistinguishable twins** except for a tiny lemon vs fern sprig! Even `the-atelier` and `the-magazine` share strong grayscale visual weight (bold black sans/serif left + dark block right).
3. **`sheet-covers-silhouette.jpg`** (blurred `0×16` + contrast, testing pure macro composition) — **The single most damning experiment.** Three unmistakable silhouette clusters emerge:
   - **Cluster A — "Tiny Top-Center Photo + Centered Stack + Bottom Bar"**: `rose-terracotta`, `coastal-navy`, `classic-burgundy` (3/7 legacy = identical blob!).
   - **Cluster B — "Left Text Column + Right Arched/Rect Photo Frame"**: `the-magazine`, `the-garden`, `the-riviera`, `the-atelier`, `the-noir`, `the-celebration` (**6 of 8 new templates share the exact same desktop macro geometry!**).
   - **Cluster C — "Full-Bleed Ghosted Photo"**: `editorial-gold`, `classic-signature` (2/7 legacy; `classic-signature` was mid-fade/blank at 700ms!).
   - **Outliers (genuinely unique cover silhouettes):** `the-heritage` (centered square card), `the-letter` (dual tilted cards), `minimal-ivory` (left-photo / right-text card — inverted split!), `botanical-sage` (left-shifted white card due to centering bug!).
4. **`sheet-covers-font-neutral.jpg`** (isolated Playwright CSS override forcing `Arial, sans-serif` on all elements — zero production edits!) — Confirms typography is doing heavy lifting for perceived difference:
   - Neutralizing fonts drops `editorial-gold` and `classic-signature` into near-generic pale hero banners.
   - `rose-terracotta`, `coastal-navy`, and `classic-burgundy` become **100% indistinguishable clone layouts**.
   - `the-garden` and `the-riviera` become **identical layout templates**.
   - **`the-heritage`, `the-letter`, `the-atelier`, `the-noir`, `the-celebration`, and `the-magazine` (masthead!) SURVIVE font neutralization** with intact identity — proving their differentiation is structural/compositional, not merely typographic!
5. **`sheet-covers-mobile.jpg`** (`390×844` mobile) — Mobile compresses everyone into vertical stacks, revealing:
   - Top-photo → copy → button stack: `botanical-sage`, `minimal-ivory`, `rose-terracotta`, `coastal-navy`, `classic-burgundy`, `the-garden`, `the-riviera`, `the-letter`, `the-noir` (9/15!).
   - Copy → button → bottom-clipped-photo stack: `the-magazine`, `the-atelier`, `the-celebration` (3/15 — fresh ordering!).
   - Full-bleed photo behind centered copy: `editorial-gold`, `classic-signature` (2/15 — both have legibility issues!).
   - Centered photo-less stationery card: `the-heritage` (1/15 — uniquely calm on mobile!).

---

## 2. Full 15×15 Macro Visual Similarity Matrix

*(Abbreviated IDs: BS=`botanical-sage`, EG=`editorial-gold`, MI=`minimal-ivory`, RT=`rose-terracotta`, CN=`coastal-navy`, CB=`classic-burgundy`, CS=`classic-signature`, TH=`the-heritage`, TM=`the-magazine`, TG=`the-garden`, TR=`the-riviera`, TL=`the-letter`, TA=`the-atelier`, TN=`the-noir`, TC=`the-celebration`.)*

| | BS | EG | MI | RT | CN | CB | CS | TH | TM | TG | TR | TL | TA | TN | TC |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **BS** | — | 2 | 3 | 3 | 2 | 2 | 2 | 2 | 2 | 3 | 2 | 2 | 2 | 1 | 1 |
| **EG** | 2 | — | 2 | 2 | 2 | 2 | **4** | 2 | **3** | 2 | 2 | 2 | 1 | 1 | 1 |
| **MI** | 3 | 2 | — | 2 | 3 | 2 | 2 | 2 | 3 | 2 | 2 | 1 | 2 | 1 | 1 |
| **RT** | 3 | 2 | 2 | — | **4** | **5** | 2 | 3 | 1 | 3 | 2 | 3 | 1 | 1 | 1 |
| **CN** | 2 | 2 | 3 | **4** | — | **4** | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 1 |
| **CB** | 2 | 2 | 2 | **5** | **4** | — | 2 | 3 | 1 | 2 | 2 | 2 | 1 | 1 | 1 |
| **CS** | 2 | **4** | 2 | 2 | 2 | 2 | — | 3 | 1 | 2 | 2 | 2 | 1 | 1 | 1 |
| **TH** | 2 | 2 | 2 | 3 | 2 | 3 | 3 | — | 2 | 2 | 2 | 2 | 1 | 1 | 1 |
| **TM** | 2 | **3** | 3 | 1 | 2 | 1 | 1 | 2 | — | 3 | 3 | 2 | **3** | 2 | 2 |
| **TG** | 3 | 2 | 2 | 3 | 2 | 2 | 2 | 2 | 3 | — | **4** | 3 | 3 | 2 | 2 |
| **TR** | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 3 | **4** | — | 2 | 3 | 2 | 2 |
| **TL** | 2 | 2 | 1 | 3 | 2 | 2 | 2 | 2 | 2 | 3 | 2 | — | 2 | 1 | 1 |
| **TA** | 2 | 1 | 2 | 1 | 2 | 1 | 1 | 1 | **3** | 3 | 3 | 2 | — | 2 | 2 |
| **TN** | 1 | 1 | 1 | 1 | 2 | 1 | 1 | 1 | 2 | 2 | 2 | 1 | 2 | — | 1 |
| **TC** | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 1 | 2 | 1 | — |

---

## 3. High-Risk Similarity Pairs (Score `4` or `5`)

| Pair | Score | Root Cause | Evidence |
|---|---|---|---|
| `rose-terracotta` ↔ `classic-burgundy` | **5** | Virtually identical cover wireframe, quote card, 2-col events, closing card; differs primarily by color & serif font. | `sheet-covers-silhouette.jpg`, `sheet-covers-font-neutral.jpg`, `sheet-bands-closing.jpg` |
| `rose-terracotta` ↔ `coastal-navy` | **4** | Identical legacy cover formula (centered portrait + stack + bordered guest box + bottom bar CTA). Saved mainly by navy's horizontal events & dark closing. | `sheet-covers-grayscale.jpg`, `sheet-covers-font-neutral.jpg` |
| `coastal-navy` ↔ `classic-burgundy` | **4** | Same centered formal double-bordered cover template; navy feels like burgundy in blue. | `sheet-covers-desktop.jpg`, `sheet-covers-silhouette.jpg` |
| `editorial-gold` ↔ `classic-signature` | **4** | Both use full-bleed pale ghosted photo covers, gold wax seals, hairline dividers, and pale minimal bodies with zero bespoke assets. | `covers-desktop/editorial-gold.jpg`, `covers-desktop/classic-signature-settled.jpg` |
| `the-garden` ↔ `the-riviera` | **4** | **Surprise finding among new cohort!** Identical desktop cover geometry (top eyebrow bar, left stack + button + italic hint, right arched photo + bottom-right botanical/lemon branch + mono caption). | `covers-desktop/the-garden.jpg` vs `covers-desktop/the-riviera.jpg`, `sheet-covers-silhouette.jpg` |

---

## 4. Most Visually Independent Anchors

1. **`the-noir`** — Avg similarity `1.36` (lowest in catalog; sole dark-mode cinematic world).
2. **`the-celebration`** — Avg similarity `1.36` (unmistakable neo-brutalist party energy, ticker, vermilion/yellow/emerald).
3. **`the-atelier`** — Avg similarity `1.93` (royal cobalt exhibition spine, brutalist quote band, sculptural closing).
4. **`the-heritage`** — Avg similarity `2.00` (sole photo-less engraved cotton stationery card + oval portraits).
5. **`the-letter`** — Avg similarity `1.93` (sole dual-card envelope + tilted Polaroid cover).

**Bottom line:** The 8 new explorations **dramatically elevated KalaNikah's upper ceiling** — 5 of them break cleanly away from legacy minimalism — **but a new template-skeleton habit ("left text + right arched photo + mono eyebrow + 2-col events") quietly emerged across the newer cohort**, especially linking `the-garden` and `the-riviera`.
