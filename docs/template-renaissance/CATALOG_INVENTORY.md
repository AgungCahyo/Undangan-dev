# KalaNikah Template Renaissance — Catalog Inventory

**Audit Date:** 2026-12-24  
**Scope:** Verified runtime & registry inventory (`src/templates/registry.ts`, `src/modules/invitations/templates-catalog.ts`, `src/components/templates/*`, `public/images/templates/`).  
**Method:** Direct inspection of source files and live `/e2e/template-compare` runtime captures. No templates were created, modified, removed, or renamed during this audit.

---

## 1. Verified Total Count

| Group | Count | Version Status | Tier Status |
|---|---|---|---|
| **Legacy Templates** | **7** | All `1.0.0` | All `free` |
| **New Independent Templates** | **8** | All `1.0.0` | All `free` |
| **Total Registered & Active** | **15** | **15/15 at `1.0.0`** | **15/15 `free` (0 monetized)** |

- **Confirmed non-template directories inside `src/templates/`:** `shared/` (3 files: `contracts.ts`, `hooks.tsx`, `motion-presets.tsx`) and `components/` (4 orphaned legacy files with zero live imports: `TemplateClosing.tsx`, `TemplateCouple.tsx`, `TemplateEventDetails.tsx`, `TemplateGallery.tsx`).
- **Database tables referencing templates (via migrations):** `public.templates`, `public.template_versions`, `public.tenant_template_settings` (used by white-label/reseller settings in `src/modules/whitelabel/supabase-whitelabel.ts`).

---

## 2. Complete Registered Template Catalog

| # | Canonical ID (`slug`) | Display Name | Cohort | Archetype | Catalog Category | Default Theme | CSS Lines | TSX Lines | Bespoke Assets | Inline SVGs | Clip/Mask | `capabilities` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `botanical-sage` | Botanical Sage | Legacy | `botanical` | `botanical` | `sage` | 298 | ~1,900 | **0** | 2 | 0 | Yes |
| 2 | `editorial-gold` | Editorial Gold | Legacy | `editorial` | `editorial` | `gold` | 230 | 1,921 | **0** | 0 | 0 | Yes |
| 3 | `minimal-ivory` | Minimal Ivory | Legacy | `modern` | `minimal` | `ivory` | 239 | 1,755 | **0** | 0 | 0 | Yes |
| 4 | `rose-terracotta` | **Rose Gold** *(mismatch)* | Legacy | `romantic` | `editorial` | `rose-gold` | 228 | 1,836 | **0** | 1 | 0 | Yes |
| 5 | `coastal-navy` | Coastal Navy | Legacy | `gala` | **`minimal`** *(mismatch)* | `navy` | 201 | 1,902 | **0** | 1 | 0 | Yes |
| 6 | `classic-burgundy` | Classic Burgundy | Legacy | `luxury` | `classic` | `burgundy` | 232 | 1,916 | **0** | 1 | 0 | Yes |
| 7 | `classic-signature` | Classic Signature | Legacy | `signature` | `classic` | `gold` | 288 | 2,561 | **0** | 0 | 0 | Yes |
| 8 | `the-heritage` | The Heritage | New | `heritage` | `classic` | `ivory` | 415 | 1,863 | 4 | 1 | 0 | Yes |
| 9 | `the-magazine` | The Magazine | New | `magazine` | `editorial` | `ivory` | 361 | 1,856 | **0** | 0 | 0 | Yes |
| 10 | `the-garden` | The Garden | New | `garden` | `botanical` | `forest` | 360 | 2,170 | 5 | 1 | 0 | Yes |
| 11 | `the-riviera` | The Riviera | New | `riviera` | `editorial` | `sapphire` | 381 | 2,309 | 4 | 2 | 0 | Yes |
| 12 | `the-letter` | The Letter | New | `letter` | `classic` | `rose-gold` | 405 | 2,441 | 4 | 2 | 1 | Yes |
| 13 | `the-atelier` | The Atelier | New | `atelier` | `editorial` | `ivory` | 426 | 2,281 | 4 | 0 | 1 | Yes |
| 14 | `the-noir` | The Noir | New | `noir` | `editorial` | `charcoal` | 782 | 1,981 | 4 | 0 | 0 | Yes |
| 15 | `the-celebration` | The Celebration | New | `celebration` | `editorial` | `ivory` | 655 | 2,057 | 4 | 3 | 0 | Yes |

*(Note: Every template has `previewImage: "/images/templates/thumb-<id>.jpg"` verified present in `public/images/templates/`.)*

---

## 3. Verified Metadata & Hygiene Anomalies

1. **ID vs Display Name mismatch:** `rose-terracotta` displays in catalog and UI as **"Rose Gold"** (`templates-catalog.ts:1794–1801`).
2. **Category distortion (4-bucket ceiling):** `TemplateDesignSystem["category"]` is hardcoded to `"editorial" | "botanical" | "minimal" | "classic"` (`src/templates/types.ts:213`). Consequently:
   - **7 of 15 templates (46.7%)** are dumped into `editorial` (`editorial-gold`, `rose-terracotta`, `the-magazine`, `the-riviera`, `the-atelier`, `the-noir`, `the-celebration`).
   - `coastal-navy` (formal gala navy) is misclassified as **`minimal`**.
   - `classic-burgundy`, `classic-signature`, `the-heritage`, and `the-letter` all compete under `classic`.
3. **Zero pricing differentiation:** All 15 templates carry `tier: "free"` in `templates-catalog.ts`. Neither the catalog metadata nor `TemplateCatalogBrowser` on public `/templates` surfaces free vs premium curation (though `showTierControls` exists for dashboard/internal views).
4. **Legacy seed dependency still active:**
   - `editorial-gold` in `src/modules/invitations/templates-catalog.ts:1778` still assigns `document: agungTikaDocument` (lines 377 and 425 also clone `agungTikaDocument`).
   - `agungTikaDocument` itself has been renamed inside to `"Ardian & Kirana"` (`invitations.test.ts:151`), but the symbol, file name (`src/modules/invitations/seeds/agung-tika.ts`), and hardcoded slug references in `src/components/admin/guests/GuestLinkGenerator.tsx:111,173` (`/agung-tika/`) still remain.
5. **Orphaned legacy components:** `src/templates/components/{TemplateClosing,TemplateCouple,TemplateEventDetails,TemplateGallery}.tsx` have **0 live imports** across `src/` and `app/`.
6. **Theme polarity skew:** Out of 15 templates, **14 use light/cream/paper root canvases**; only **`the-noir`** (`bgLuminance: 11.64`) is a dark-mode canvas.

---

## 4. Bespoke Visual Asset Footprint (`public/images/templates/`)

- **Total template decorative assets:** 29 files (`.webp`, `.png`, `.jpg`), distributed exclusively across **7 of the 8 new templates** (4–5 assets each).
- **Zero decorative image assets:** All 7 legacy templates (`botanical-sage`, `editorial-gold`, `minimal-ivory`, `rose-terracotta`, `coastal-navy`, `classic-burgundy`, `classic-signature`) + `the-magazine` (deliberately pure typographic Swiss editorial grid).
- **Total catalog thumbnails:** 15 files (`thumb-*.jpg`), all present on disk.

---

## 5. Runtime Font Footprint (Verified via `telemetry.json` & `app/layout.tsx`)

- **`app/layout.tsx` imports and attaches 27 Google Font variables globally to `<html>`** on every route (only 2 preloaded: `Cormorant Garamond`, `DM Sans`; remaining 25 have `preload: false`).
- **Observed font counts loaded at runtime on `/e2e/template-compare` (`body`):**
  - Legacy templates: 2–3 loaded families.
  - New templates: 3–4 loaded families (`the-heritage`, `the-letter`, `the-atelier`, `the-noir` load 4; `the-magazine`, `the-garden`, `the-riviera`, `the-celebration` load 3).
- **Confirmed font overlaps:**
  - `Bodoni Moda`: `editorial-gold` & `the-magazine`
  - `Cormorant Garamond`: `botanical-sage` & `classic-signature` (also body of `classic-burgundy` & secondary of `the-heritage`, `the-magazine`, `editorial-gold`)
  - `Pinyon Script`: `classic-signature` & `the-heritage` (both render hero `<h1>` names in `Pinyon Script`!)
  - `DM Sans`: `editorial-gold`, `minimal-ivory`, `coastal-navy`, `classic-signature`
  - `IBM Plex Mono`: `the-garden`, `the-riviera`, `the-letter`, `the-atelier`, `the-noir` (5 of 8 new templates!)
