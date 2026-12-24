# KalaNikah Template Renaissance — Redesign Priority Matrix

**Audit Date:** 2026-12-24  
**Scoring Scale:** Relative `1` (Low) to `5` (Critical / Highest Strategic Leverage). Clearly separated between **Quick Surgical Bugfixes** (hours, low risk) and **Full Creative Redesigns** (weeks, high differentiation ROI).

---

## Track 0 — Immediate Pre-Redesign Surgical Fixes (Do Before Any Major Redesign)

| Fix ID | Target | Issue Verified | Effort | Risk |
|---|---|---|---|---|
| **FIX-1** | `classic-signature` | Cover text & wax seal button stuck at `opacity: 0` behind `0.25s–0.85s` sequential `motion.div` delays (`SignatureOpening.tsx:241–377`), causing blank/ghost first paint! | Very Low | Very Low |
| **FIX-2** | `botanical-sage` | Desktop cover white card pinned left with ~35% blank void right (`BotanicalOpening.tsx:37,184` missing `items-center` / `mx-auto`). | Very Low | Very Low |
| **FIX-3** | `coastal-navy` | Desktop cover running footer clips vertically at `900px` edge; catalog category mislabeled `"minimal"`. | Very Low | Very Low |
| **FIX-4** | Global schema/copy | Hardcoded `"Ketuk segel untuk membuka"` leaks onto 7 non-seal templates (`the-celebration`, `the-atelier`, `the-noir`, `the-garden`, `the-riviera`, `the-magazine`, `botanical-sage`, `the-heritage`). | Low | Low |
| **FIX-5** | `the-letter` (mobile) | Two competing open buttons stacked on mobile cover (`BUKA SURAT` seal + full-width `BUKA UNDANGAN`). | Very Low | Very Low |
| **FIX-6** | `templates-catalog.ts` | Remove `editorial-gold` runtime dependency on `agungTikaDocument` (`line 1778`). | Very Low | Very Low |

---

## Track 1 — Creative Redesign / Reimagination Priority Matrix

| Rank | Template | Current Severity | Market Demand (ID) | Differentiation Gain | Clone Elimination | Polarity/Cultural Gap Filled | Complexity (5=Easy) | **Total Score (/30)** | Decision |
|---|---|---|---|---|---|---|---|---|---|
| **#1** | **`classic-burgundy`** | **5** (clone `5/5` w/ `RT`, zero cultural craft despite *"seremonial adat"* promise!) | **5** (Indonesia's largest segment: formal/adat *Akad & Resepsi*) | **5** | **5** (breaks `RT`/`CN`/`CB` clone triangle!) | **5** (0/15 authentic Indonesian ceremonial template today!) | **3** (new bespoke motifs/layout) | **28 / 30** | **PRIMARY NEXT REDESIGN CANDIDATE** |
| **#2** | **`classic-signature`** | **5** (face-collision, sparse body, `Pinyon` overlap w/ `TH`) | **4** (iconic KalaNikah flagship!) | **4** | **3** | **3** (elevates personal calligraphy heritage) | **3** | **22 / 30** | **2nd Priority (Versioned `2.0.0`)** |
| **#3** | **`the-garden` / `the-riviera`** *(cover split)* | **3** (cover wireframe twinship `4/5`) | **4** | **4** | **4** (fixes new-cohort formula!) | **2** | **4** (targeted cover+events redesign) | **21 / 30** | **3rd Priority (Targeted refinement)** |
| **#4** | **`rose-terracotta`** | **5** (identical `5/5` clone of `CB`, wrong label `"Rose Gold"`) | **4** (Bali/boho/terracotta outdoor!) | **4** | **5** | **3** | **3** | **24 / 30** *(wait until after #1!)* | **Soft-Archive first; later revive as Bali Boho!** |
| **#5** | **`botanical-sage`** | **4** (overshadowed by `the-garden`) | **3** | **3** | **3** | **2** | **3** | **18 / 30** | **Fix now (FIX-2); reposition later** |
| **#6** | **`coastal-navy`** | **3** (generic cover, strong body/closing) | **3** | **3** | **3** | **2** (black-tie gala) | **4** | **18 / 30** | **Fix now (FIX-3); cover refresh later** |
| **#7** | **`minimal-ivory`** | **2** (cleanest legacy layout!) | **4** (entry free tier) | **2** | **1** | **1** | **5** | **15 / 30** | **Light polish only** |
| **#8** | **`editorial-gold`** | **4** (redundant) | **1** (covered by `TM`+`TH`) | **1** | **3** | **1** | **5** (archive) | **15 / 30** | **Soft-Archive (Strategy C)** |

---

## Why `classic-burgundy` Must Be #1 (Single Primary Candidate)

1. **Solves the single biggest commercial & cultural hole in KalaNikah:** Zero of 15 templates offer an authentic, dignified Indonesian ceremonial/adat aesthetic — even though `classic-burgundy`'s own tagline already promises `"Mewah & seremonial adat"`.
2. **Shatters the worst clone cluster (`5/5` similarity):** Reimagining `classic-burgundy` immediately breaks up the `rose-terracotta` / `coastal-navy` / `classic-burgundy` triple-clone visible in `sheet-covers-silhouette.jpg` and `sheet-covers-font-neutral.jpg`.
3. **Balances catalog polarity:** Deep burgundy/crimson-sogan warmth with gold leaf accents adds rich **dark-jewel / heirloom gravity** without copying `the-noir`'s obsidian black or `the-heritage`'s pale cream European cotton!
4. **Proves the Renaissance methodology:** Unlike fixing a single bug, reimagining `classic-burgundy` forces KalaNikah to invent **new section structures** (no default left-text/right-arch cover, no default 2-col card events, no `IBM Plex Mono` micro-labels!) and authentic bespoke decorative assets.
5. **Respects scope discipline:** `classic-signature` gets its critical P0 `opacity: 0` fade fix immediately (FIX-1, low risk), then receives its full artistic `2.0.0` redesign as Priority #2 right after `classic-burgundy`.
