# KalaNikah Template Renaissance — Section Repetition Audit

**Audit Date:** 2026-12-24  
**Evidence:** Rendered bands on `/e2e/template-compare` (`sheet-covers-desktop.jpg`, `sheet-covers-mobile.jpg`, `sheet-body-desktop-top.jpg`, `sheet-bands-couple.jpg`, `sheet-bands-events.jpg`, `sheet-bands-gallery.jpg`, `sheet-bands-closing.jpg`), `telemetry.json`, and source inspection across all 15 templates.

---

## 1. Cross-Template Section Variety Breakdown

| # | Section | Dominant Pattern & Count | Exceptions / Standouts | Diagnosis |
|---|---|---|---|---|
| 1 | **Cover / Opening** | **Left-text / Right-photo split:** 6/15 (`TM`, `TG`, `TR`, `TA`, `TN`, `TC`) + 1 inverted (`MI`)<br>**Centered small photo + bottom bar:** 3/15 (`RT`, `CN`, `CB`)<br>**Full-bleed ghost photo:** 2/15 (`EG`, `CS`) | `the-heritage` (photo-less engraved card), `the-letter` (envelope + tilted Polaroid), `botanical-sage` (bugged left-shifted card) | **HIGH REPETITION** inside both legacy (`RT/CN/CB`) and new (`TG/TR/TA`) clusters. Also **100% reuse `"THE CELEBRATION OF"`** micro-copy, and non-seal templates inherit **`"Ketuk segel untuk membuka"`**! |
| 2 | **Quote / Epigraph** | **Centered pale quote card / subtle band:** 10/15 (`BS`, `EG`, `RT`, `CN`, `CB`, `CS`, `TH`, `TG`, `TR`, `TL`) | `the-atelier` (full-bleed royal cobalt!), `the-celebration` (full-bleed vermilion neo-brutalist card!), `the-noir` (pitch-black widescreen!), `the-magazine` (left-aligned Swiss rule!), `minimal-ivory` (offset 2-col strip!) | **MODERATE-HIGH** — 10 templates render the same quiet centered serif quote block (`sheet-body-desktop-top.jpg`). |
| 3 | **Couple Profile** | **2-column side-by-side portrait pair:** **14/15**! (6 use arched portrait frames: `BS`, `RT`, `TG`, `TL`, `TR`, `TA`!) | Only `the-heritage` uses **oval gold portrait frames**; `the-magazine`/`the-riviera`/`the-letter` stagger vertical offset slightly (same 2-col split). | **CRITICAL REPETITION** — literally zero template tries stacked alternating editorial spreads, single panoramic portrait, or typographic dossier! |
| 4 | **Countdown** | Centered horizontal 4-unit numeric timer strip (`Hari · Jam · Menit · Detik`) styled in each template's borders/colors. | Styled with ticket/frame aesthetics on `the-celebration` & `the-noir`. | **MODERATE** — structurally uniform functional widget (`useCountdownTimer`). |
| 5 | **Events / Schedule** | **2-column side-by-side card pair:** **11/15** — **INCLUDING ALL 8 of 8 new templates!** (`BS`, `RT`, `CB`, `TH`, `TM`, `TG`, `TR`, `TL`, `TA`, `TN`, `TC`) | `editorial-gold` (vertical editorial rows), `minimal-ivory` (horizontal ruled index rows), `coastal-navy` (horizontal navy date-block rows), `classic-signature` (centered vertical single-column — very sparse!). | **CRITICAL REPETITION** — ironically, the **legacy cohort shows more events-layout diversity** than the new cohort! |
| 6 | **Our Story** | Vertical alternating/stacked timeline cards with year marker + title + narrative. | Minor visual shifts via paper textures, border radii, and monospace dates. | **MODERATE-HIGH** — predictable SaaS timeline cadence. |
| 7 | **Gallery / Moments** | **2-col asymmetric large-left / smaller-right:** 6/15 (`EG`, `TM`, `TR`, `TL`, `TN`, `TC`, plus `TA` arch-right)<br>**3-col portrait grid:** 5/15 (`MI`, `CN`, `CB`, `TH`, `TG`) | `botanical-sage` (large quarter-arch mosaic!), `classic-signature` (staggered split mosaic). | **HIGH REPETITION** — note shared carousel/lightbox primitives (`TemplateGalleryCarousel`, `TemplateGalleryLightbox`) enforce uniform controls across templates. |
| 8 | **RSVP** | Centered single-column form card (Name, Attendance toggle, Guest Count, Message, Submit). | Styled with brutalist borders on `the-celebration`, dark cinema card on `the-noir`, letter sheet on `the-letter`. | **MODERATE** — reasonable UX consistency for conversion, though zero split-column or interactive card-deck variations. |
| 9 | **Digital Gift** | Centered card grid showing Bank Name, Account Number, Copy button, Account Holder. | Consistent via `useDigitalGiftController`. | **LOW-MODERATE** — functional clarity matters most here (guests expect predictable copy-to-clipboard). |
| 10 | **Wishes & Prayers** | Input form stacked above auto-scrolling/vertical wish card list (`useWishesController`, `useAutoScrollingWishTrack`). | Styled container chrome only. | **MODERATE** — uniform vertical rhythm across catalog. |
| 11 | **Closing / Outro** | **Centered pale closing formula** (monogram + quote + `Nadia & Dimas` + family line): 6/15 (`BS`, `EG`, `RT`, `CB`, `CS`, `TH`, `TG`, `TL` = actually **8/15 pale centered!**) | **Dark closing bands:** `coastal-navy`, `the-magazine`, `the-atelier`, `the-noir`, `the-celebration` (5/15!). **Illustrated postcard:** `the-riviera`! | **HIGH** on legacy cohort; strong progress in new cohort (`TA`, `TM`, `TR`, `TN`, `TC`). |
| 12 | **Navigation / Floating Chrome** | Fixed bottom-center pill/bar (`Music` / `Sound` / `Musik`) + bottom-right triggers (`PhotoBooth` / `Game` / `Scroll`). | Custom button shapes per template (`the-celebration` black-bordered pill, `the-magazine` crisp rectangle, etc.). | **OBSERVATION:** In desktop mid-scroll captures (`sheet-bands-couple.jpg`, `sheet-bands-events.jpg`), the bottom floating pill overlaps body text/photo bottoms. |
| 13 | **Language & Micro-Copy** | **13 of 15 templates mix English & Indonesian headings** (`"The Couple"`, `"Moments"` right next to `"Jadwal Acara"`, `"Kepada Yth."`). | Only `the-noir` (`Dua Pemeran Utama`, `Jadwal Pemutaran`, `Potongan Frame`) and `the-celebration` (`Meet the Stars`, `The Party Lineup`, `The Good Times`) commit to unified voice! | **BRAND COHERENCE GAP** — default section labels leak straight from `nadia-dimas.ts` / shared hooks. |

---

## 2. Root-Cause Diagnosis: Why Repetition Persists

1. **Shared Schema & Copy Defaults Leak Across Every Template:**
   - `"Ketuk segel untuk membuka"` is hardcoded in `src/modules/invitations/schema.ts:661`, `src/templates/shared/hooks.tsx:130`, `src/modules/invitations/starter.ts:211`, and `src/modules/invitations/seeds/nadia-dimas.ts:32`. That leaks wax-seal metaphors onto templates with zero wax seals (including `the-celebration`!).
   - `"THE CELEBRATION OF"` appears verbatim on **15/15 covers** regardless of tone (sacred Javanese/Islamic akad, formal gala, avant-garde gallery, cinema noir, or playful party!).
2. **Legacy Cloning Pattern:** `rose-terracotta`, `coastal-navy`, and `classic-burgundy` clearly descend from the same legacy JSX wireframe, differing primarily in CSS tokens, outer borders, and font imports (`hasMotion: 3–4`, `whileInView: 5–8`, `AnimatePresence: 3`).
3. **Unintentional New-Cohort Formula ("Split-Arch Habit"):** While each of the 8 new templates wrote independent React bundles (`1,856–2,441` TSX lines each), **creative habits carried forward from one build to the next**:
   - Top running eyebrow header (`left label · hairline · right monogram/year`).
   - Desktop cover: Left text column + Right photo frame (6/8 new templates; 3 with arched photo + bottom-right illustration!).
   - Couple section: 2-column side-by-side cards (14/15 total!).
   - Events section: 2-column side-by-side cards (**8/8 new templates!**).
   - Mono uppercase micro-labels (`IBM Plex Mono` in 5/8 new templates!).
4. **Identical Motion Grammar:**
   - Zero templates (`0/15`) use scroll-linked choreography (`useScroll` / `useTransform`).
   - 6 legacy templates share nearly identical `whileInView` fade-up reveal boilerplate.
   - 7 new templates rely on near-uniform CSS reveal keyframes + IntersectionObserver (`the-celebration` has `0` `motion/react` imports).
