# KalaNikah Template Renaissance — Legacy Template Reassessment

**Audit Date:** 2026-12-24  
**Scope:** All 7 legacy templates (`botanical-sage`, `editorial-gold`, `minimal-ivory`, `rose-terracotta`, `coastal-navy`, `classic-burgundy`, `classic-signature`).  
**Important:** Recommendations below do **NOT** delete IDs, break existing invitations, or alter DB schemas. See `COMPATIBILITY_STRATEGY.md` for safe migration mechanics.

---

## 1. Classification Matrix (All 7 Legacy Templates)

| Template ID | Display Name | Current Status | Classification | Overlap Threat | Core Rationale |
|---|---|---|---|---|---|
| `minimal-ivory` | Minimal Ivory | Technically clean, honest modern minimal; **no bespoke art** | **REFINE** | Low (sole pure-modern minimalist) | Strongest legacy layout (left-photo split cover, horizontal ruled event rows, crisp corner ticks, 7,935px length). Needs typographic/spacing polish + copy coherence — **do not rebuild from scratch**. |
| `classic-signature` | Classic Signature | Flagship personal calligraphy origin; **first-paint blank delay bug + face-collision + sparse body** | **REDESIGN** | Moderate (`the-heritage` shares `Pinyon Script`; `the-letter` has richer wax seal) | Irreplaceable brand story & interactive split wax seal! Must fix P0 `opacity: 0` delay bug, improve photo-overlay legibility/framing, and elevate interior sections from thin `editorial-gold` clone to a cohesive timeless heirloom calligraphy experience. |
| `coastal-navy` | Coastal Navy | Misclassified as `"minimal"`; generic cover, **strong horizontal navy events & dark closing**, clipped cover footer | **REFINE** *(or targeted cover REDESIGN)* | Low-Moderate (`the-riviera` is bright coastal summer, whereas navy is formal black-tie gala!) | Owns a distinct **Evening Black-Tie / Formal Ballroom Gala** niche no new template fills! Fix catalog category (`gala`/`formal`), fix clipped cover footer, and redesign the cloned legacy cover while preserving its standout horizontal events & navy closing. |
| `botanical-sage` | Botanical Sage | **Bugged left-shifted desktop cover!** Overshadowed by `the-garden` | **REDESIGN** *(or reposition as Clean Light Garden vs `the-garden`'s Vintage Herbarium)* | High (`the-garden` dominates botanical craft) | Two viable paths: fix centering bug + elevate into a **Modern Tropical / White-Green Greenhouse** (distinct from `the-garden`'s vintage dark parchment herbarium), **NOT** another pastel sage arch clone. |
| `classic-burgundy` | Classic Burgundy | Pitched as `"seremonial adat"` yet has **zero cultural/adat identity**; clone of `rose-terracotta` | **REIMAGINE** | High (`the-heritage` covers classic luxury; `rose-terracotta` clones wireframe) | **#1 strategic opportunity in entire catalog!** Indonesia's #1 wedding segment (Javanese/Sunda/Minang/Batak/Royal Adat & formal *Akad/Resepsi Gedung*) has **zero authentic template** right now. Reimagining `classic-burgundy` into an unmistakable ceremonial Indonesian heritage edition unlocks massive commercial value! |
| `editorial-gold` | Editorial Gold | Pale ghosted photo cover, weak wax seal contrast, overlaps `the-magazine` (`Bodoni Moda`) & `classic-signature` (`WaxSeal`), **still seeded from `agungTikaDocument`** | **MERGE / ARCHIVE (Soft Deprecate)** *(or REIMAGINE later)* | **Very High** (`the-magazine` + `the-heritage` + `classic-signature` cannibalize 100% of its positioning) | Offers zero unique visual or structural proposition left in the catalog. Remove `agungTikaDocument` seed dependency; keep ID alive for existing customer invitations, hide from default discovery *or* eventually reimagine as Warm Gold Luxury Banquet once higher priorities ship. |
| `rose-terracotta` | Rose Gold *(ID mismatch!)* | **Exact visual clone** of `classic-burgundy` (score **5/5**!), 10,032px bloated height, slug/name mismatch | **REIMAGINE** *(preferred)* or **ARCHIVE** | **Very High** (`classic-burgundy` & `the-letter` cover dusty-rose romance) | Keeping it as-is actively **damages perceived catalog quality** (makes KalaNikah look like color-swapped clones!). Either reimagine radically as **Warm Terracotta Bohemian / Desert Editorial / Bali Sunset** (breaking the centered-clone mold) OR sunset from public catalog while preserving ID for legacy invitations. |

---

## 2. Summary Count Across 7 Legacy Templates

| Action | Count | Templates |
|---|---|---|
| **KEEP (as-is)** | **0** | *(None — all 7 need at least targeted fixes or refinement)* |
| **REFINE** | **2** | `minimal-ivory`, `coastal-navy` (plus cover fix) |
| **REDESIGN** | **2** | `classic-signature` (P0 bug + elevation), `botanical-sage` (reposition + centering bug fix) |
| **REIMAGINE** | **2** | `classic-burgundy` (**Indonesian Royal/Adat Ceremonial — #1 candidate**), `rose-terracotta` (**Warm Bali/Terracotta Boho OR Sunset**) |
| **MERGE / SOFT-ARCHIVE** | **1** | `editorial-gold` (preserve ID for compatibility, retire from hero catalog discovery) |
| **HARD DELETE** | **0** | *(Never hard-delete registered IDs — violates customer data compatibility)* |

---

## 3. Overlap Check: Legacy vs New Cohort

| Legacy Template | Closest New Template | Verdict |
|---|---|---|
| `botanical-sage` | `the-garden` | Direct cannibalization unless `botanical-sage` pivots to crisp modern airy greenhouse/white floral. |
| `editorial-gold` | `the-magazine` + `the-heritage` | Fully cannibalized (`Bodoni Moda` stolen by `the-magazine`, gold warmth & heirloom tone surpassed by `the-heritage`). |
| `classic-burgundy` | `the-heritage` | Partial overlap — `the-heritage` is European engraved cotton stationery; `classic-burgundy` can claim **Indonesian Royal / Keraton / Adat & Formal Ballroom**. |
| `classic-signature` | `the-heritage` + `the-letter` | Shares `Pinyon Script` with `the-heritage` and wax seal with `the-letter`, yet owns the **full-bleed personal photo + calligraphy** emotional niche. |
| `coastal-navy` | `the-riviera` | Actually **NOT** redundant! `the-riviera` = bright Mediterranean summer daytime; `coastal-navy` = **black-tie evening gala / navy ballroom** (only the legacy name/copy makes it sound coastal!). |
| `rose-terracotta` | `the-letter` | Currently overlaps soft blush romance. A true **sun-baked terracotta / rattan / Bali outdoor** reimagination would carve a brand-new niche! |
| `minimal-ivory` | `the-magazine` | Complementary: `the-magazine` = bold fashion print editorial; `minimal-ivory` = quiet ultra-clean architectural minimal. |
