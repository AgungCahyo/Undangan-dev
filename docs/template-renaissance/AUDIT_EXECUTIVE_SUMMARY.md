# KalaNikah Template Renaissance — Audit Executive Summary

**Audit Date:** 2026-12-24  
**Status:** Complete Audit & Strategy Deliverables (Zero production template changes made; zero new templates created).

---

## Executive Snapshot (Mapped to Sections A–M)

### A. Verified Catalog
- **15 total registered active templates** in `src/templates/registry.ts` (all `version: "1.0.0"`, all `tier: "free"`):
  - **7 Legacy:** `botanical-sage`, `editorial-gold`, `minimal-ivory`, `rose-terracotta` *(displayed as "Rose Gold"!)*, `coastal-navy` *(mislabeled `"minimal"`!)*, `classic-burgundy`, `classic-signature`.
  - **8 New Independent:** `the-heritage`, `the-magazine`, `the-garden`, `the-riviera`, `the-letter`, `the-atelier`, `the-noir`, `the-celebration`.
- 4 orphaned files inside `src/templates/components/` have **0 live imports**.

### B. Main Findings
1. **The 8 new templates dramatically raised KalaNikah's ceiling** (zero broken images, zero console errors, zero horizontal overflow across `320–1440px`, 100% editor/published parity on sampled templates), **yet did NOT fully cure structural repetition**.
2. **Legacy cloning remains severe:** `rose-terracotta`, `coastal-navy`, and `classic-burgundy` are effectively the same wireframe dressed in three colors.
3. **A new-cohort formula quietly emerged:** 6/8 new covers share left-text / right-photo-frame geometry, and **8/8 new templates** share a 2-column side-by-side event-card grid.
4. **Severe Indonesian market blind spot:** Zero of 15 templates deliver authentic Nusantara/Adat/Islamic ceremonial craft — even though `classic-burgundy` claims *"seremonial adat"*.
5. **Global polarity skew:** 14/15 templates are light/cream; only **`the-noir`** is a dark-mode canvas.

### C. Visual Similarity Findings (`VISUAL_SIMILARITY_MATRIX.md`)
- **Highest risk pairs:** `rose-terracotta ↔ classic-burgundy` (**5/5** near-twin), `rose-terracotta ↔ coastal-navy` (**4/5**), `coastal-navy ↔ classic-burgundy` (**4/5**), `editorial-gold ↔ classic-signature` (**4/5**), and **`the-garden ↔ the-riviera` (`4/5` — surprise new-cohort cover twin!)**.
- **Strongest independent anchors:** `the-noir` (avg `1.36`), `the-celebration` (`1.36`), `the-atelier` (`1.93`), `the-letter` (`1.93`), `the-heritage` (`2.00`) — all survive grayscale, silhouette/blur, and Arial font-neutral tests!

### D. Section Repetition Findings (`SECTION_REPETITION_AUDIT.md`)
- **Couple:** **14/15** use 2-col side-by-side portrait cards.
- **Events:** **11/15** (and **8/8 new templates!**) use 2-col side-by-side event cards.
- **Quote:** **10/15** use centered pale quote cards (standouts: `the-atelier` cobalt, `the-celebration` vermilion, `the-noir` pitch-black).
- **Copy leak:** **15/15** reuse `"THE CELEBRATION OF"`, and **7 non-seal templates** display `"Ketuk segel untuk membuka"` beside rectangular buttons!
- **Language mix:** **13/15** mix English headings (`The Couple`, `Moments`) with Indonesian (`Jadwal Acara`, `Kepada Yth.`).

### E. Legacy Template Classification (`LEGACY_TEMPLATE_REASSESSMENT.md`)
- **KEEP (as-is):** 0
- **REFINE (2):** `minimal-ivory`, `coastal-navy` (plus cover fix & category fix)
- **REDESIGN (2):** `classic-signature` (P0 fade bug + face-collision + sparse body), `botanical-sage` (P0 centering bug + reposition)
- **REIMAGINE (2):** `classic-burgundy` (**#1 candidate**), `rose-terracotta` (later Bali/boho or archive)
- **MERGE / SOFT-ARCHIVE (1):** `editorial-gold` (remove `agungTikaDocument` seed ref)

### F. New Template Independent Review (`NEW_TEMPLATE_QUALITY_REVIEW.md`)
- **Accepted (1):** `the-noir`
- **Accepted with refinements (5):** `the-heritage`, `the-magazine`, `the-letter`, `the-atelier`, `the-celebration`
- **Requires creative refinement (2):** `the-garden`, `the-riviera` *(break cover twinship)*
- **Requires technical remediation (0):** zero runtime/overflow/image errors across all 8.

### G. Architecture Limitations (`ARCHITECTURE_CAPABILITY_AUDIT.md`)
- Eager static imports of all 15 templates in `registry.ts` (no dynamic code-splitting).
- All 27 Google Fonts bound globally in `app/layout.tsx`.
- Hardcoded 4-bucket `category` union (`editorial` swallows 7/15 templates).
- Hardcoded `"Ketuk segel untuk membuka"` default in schema/hooks/seed.
- `SignatureOpening.tsx` disables fade delays in `editor` mode but keeps `0.25–0.85s` `opacity: 0` delays in preview/published (causes blank first paint!).

### H. Compatibility Recommendation (`COMPATIBILITY_STRATEGY.md`)
- **Hybrid Strategy B + C:** Apply tiny bugfixes (`FIX-1`..`FIX-6`) safely; use **versioned coexistence (`v1` frozen + `v2` default)** for `REDESIGN`/`REFINE` templates leveraging Supabase's existing `template_versions` table; use **soft-archive** (keep live in registry, hide from default picker) for `editorial-gold` and `rose-terracotta`. **Zero hard deletions.**

### I. Commercial Recommendation (`COMMERCIAL_POSITIONING.md`)
- Expand catalog taxonomy from 4 buckets to **6 meaningful collections** (`Adat & Budaya`, `Klasik & Heritage`, `Editorial & Modern`, `Malam & Gala`, `Botani & Destinasi`, `Romantis & Intim`, `Ekspresif & Pesta` — 6–7 buckets) + secondary filters (polarity, photo-dependence, tone, tier).
- Introduce a real **Free / Mid / Premium** tier ladder (`minimal-ivory` + `botanical-sage@2.0` as Free entry flagships) after validating pricing hypotheses.

### J. Recommended Next Template Redesign (Single Primary Candidate)
- **`classic-burgundy`** (reimagined into an authentic **Indonesian Ceremonial / Royal Nusantara Adat** wedding template — **28/30** in `REDESIGN_PRIORITY.md`).
- Execute immediate quick fixes `FIX-1`..`FIX-6` (especially `classic-signature`'s blank first-paint bug & `botanical-sage`'s left-shifted cover) first, then start `classic-burgundy` redesign.

### K. Creative Brief Summary (`NEXT_TEMPLATE_CREATIVE_BRIEF.md`)
- 3 materially different directions: **A. "Balai Keraton" *(Recommended)*** (lacquer burgundy + sogan gold + bone silk, ceremonial *gunungan/pendopo* arch gate, timeline ledger events), **B. "Tenun & Songket"** (horizontal textile tapestry cover, stepped geometric schedule), **C. "Gala Pelaminan"** (deep velvet dark-mode ballroom gala, menu-style event card).

### L. Visual Evidence & Artifacts
- Complete deliverable set under `docs/template-renaissance/` (14 Markdown reports).
- Screenshots & telemetry under `docs/template-renaissance/artifacts/` (`covers-desktop`, `covers-mobile`, `covers-font-neutral`, `body-desktop`, `body-bands`, `parity`, `sheets`, `telemetry.json`).
- **Packaged ZIP:** `docs/template-renaissance/template-renaissance-artifacts.zip`.

### M. Known Limitations
- Visual captures ran against local Next.js dev server (`127.0.0.1:3000`, Chromium headless) using the single shared `nadiaDimasDocument` seed (2 events, 3 story items, 5 photos) — edge cases with 0 photos, 6+ events, or ultra-long Arabic/regional titles were not re-captured visually in this pass.
- Font-neutral test used isolated Playwright CSS injection (`Arial, sans-serif`) without altering font-metric line breaks in production code.
- Bottom-left `"N"` badge in screenshots is the Next.js 16 dev indicator, not production template UI.
- Commercial tiering and Indonesian wedding demand statements are informed strategic hypotheses requiring live user/reseller validation.
- Pre-existing unrelated repo issues (`LayersPanel.tsx` `@dnd-kit/*` types, `legacy-cleanup.test.ts`) were intentionally left untouched.
