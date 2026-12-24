# Phase 2B Report — Balai Keraton (`classic-burgundy@2.0.0`)

**Status:** Complete & Verified Locally (live Supabase DB verification remains **pending** — `.env.local` credentials absent in workspace).  
**Preserved Baseline:** All 14 Phase 1 audit reports (`docs/template-renaissance/`) and all 10 Phase 2A deliverables (`docs/template-renaissance/phase-2/`) remain untouched.

---

## 1. Architecture & Coexistence Verification

- **Active Default (`classic-burgundy@2.0.0` — "Balai Keraton"):**
  - Implemented in `src/templates/classic-burgundy-v2/` (`template.config.ts`, `styles.ts`, `index.ts`, `components/{index,BalaiMotifs,BalaiOpening,BalaiSectionsA,BalaiSectionsB,BalaiChrome}.tsx`).
  - Unique typography triple: **Playfair Display** (`displayFontName`), **Source Serif 4** (`bodyFontName`), **Marcellus** (`accentFontStack`).
  - Visual system: alternating dark lacquer burgundy silk (`#260C11`) & warm bone handmade paper (`#F6EFE4` / `#EDE3D3`) with antique *sogan* gold (`#C8A25A` / `#7D5C24`), bespoke vector *Gunungan* crest & *Kawung* divider motifs, symmetrical pendopo doorway cover (`pendopo-arch.jpg` photo-less fallback), asymmetrical vertical couple diptych, full-width ceremonial timeline ledger (`events`), museum tapestry gallery grid, and dark silk closing hall.
  - Strict CSS scoping verified under `.kn-tpl-classic-burgundy-v2` (zero global selector or `.kn-tpl-classic-burgundy` v1 leakage).
- **Frozen Historical Version (`classic-burgundy@1.0.0` — `status: "archived"`):**
  - Kept intact in `src/templates/classic-burgundy/` and registered in `TEMPLATE_VERSION_ENTRIES` under `"classic-burgundy@1.0.0"` with `status: "archived"` and `versionStatus: "archived"`.
  - Existing invitations pinned to `1.0.0` resolve cleanly to `kn-tpl-classic-burgundy` across editor, preview, and public routes; catalog picker (`getCatalogVisibleTemplates()`) exposes only the 15 default active templates (`classic-burgundy@2.0.0`).
- **Relational Draft & Publish Version Sync (`src/modules/invitations/supabase-repository.ts`):**
  - Added `resolveTemplateDbVersionIds()` so `saveInvitationDraft()` and `publishInvitationDraft()` synchronize `invitations.template_id` and `invitations.template_version_id` with `doc.template` (`id` + `version_key`), degrading gracefully when migration `046` `version_key` (`42703`) or catalog tables are not yet present.

---

## 2. Files Created & Modified

### Created
- `public/images/templates/balai-keraton/silk-burgundy.jpg`
- `public/images/templates/balai-keraton/bone-paper.jpg`
- `public/images/templates/balai-keraton/pendopo-arch.jpg`
- `src/templates/classic-burgundy-v2/template.config.ts`
- `src/templates/classic-burgundy-v2/styles.ts`
- `src/templates/classic-burgundy-v2/index.ts`
- `src/templates/classic-burgundy-v2/components/index.ts`
- `src/templates/classic-burgundy-v2/components/BalaiMotifs.tsx`
- `src/templates/classic-burgundy-v2/components/BalaiOpening.tsx`
- `src/templates/classic-burgundy-v2/components/BalaiSectionsA.tsx`
- `src/templates/classic-burgundy-v2/components/BalaiSectionsB.tsx`
- `src/templates/classic-burgundy-v2/components/BalaiChrome.tsx`
- `docs/template-renaissance/phase-2b/telemetry.json`
- `docs/template-renaissance/phase-2b/screenshots/*.jpg`
- `docs/template-renaissance/phase-2b/BALAI_KERATON_REPORT.md`

### Modified
- `src/templates/registry.ts`
- `src/modules/invitations/templates-catalog.ts`
- `src/modules/invitations/template-options.ts`
- `src/modules/invitations/supabase-repository.ts`
- `src/templates/phase2-foundation.test.ts`
- `tests/e2e/floating-elements.spec.ts`

---

## 3. Verification Results

- **TypeScript (`npx tsc --noEmit`):** Exit 0 (verified clean; re-run post-polish).
- **Unit & Integration Suite (`npm test`):** `41/41` files passed, `332/332` tests passed (including v1 archived / v2 default coexistence, editor vs public parity, photo-less `pendopo-arch.jpg` fallback, strict CSS scoping, and 3-layout variant parity).
- **ESLint (`npm run lint`):** 0 errors (3 pre-existing warnings in unrelated scripts/components).
- **Production Build (`NODE_ENV=production npm run build`):** Exit 0.
- **Playwright Multi-Viewport Inspection (`/e2e/template-compare?template=classic-burgundy&mode=published` & `/templates/classic-burgundy`):**
  - `320×568`: `overflowX: false`, `bodyOverflowX: false`, `coverHeight: 568`, `h1Opacity: 1`, `ctaVisible: true`, `brokenCoverImgCount: 0`, `consoleErrors: []`.
  - `375×812`: `overflowX: false`, `bodyOverflowX: false`, `coverHeight: 812`, `h1Opacity: 1`, `ctaVisible: true`, `brokenCoverImgCount: 0`, `consoleErrors: []`.
  - `768×1024`: `overflowX: false`, `bodyOverflowX: false`, `coverHeight: 1024`, `h1Opacity: 1`, `ctaVisible: true`, `brokenCoverImgCount: 0`, `consoleErrors: []`.
  - `1440×900`: `overflowX: false`, `bodyOverflowX: false`, `coverHeight: 900`, `h1Opacity: 1`, `ctaVisible: true`, `brokenCoverImgCount: 0`, `consoleErrors: []`.
  - `/templates/classic-burgundy` (`1440×900`): `templateVersion: "2.0.0"`, `coverHeight: 900`, `overflowX: false`.

---

## 4. Visual Inspection Fixes Applied During Verification

1. Removed `position: relative` from `.bk-surface-silk` so `fixed inset-0 z-50` on published `BalaiOpening` covers 100% of the viewport height without exposing underlying content.
2. Scoped `--text-primary` / `--foreground` / `--accent` overrides on `burgundy-floating-bar` and `burgundy-music-widget` so shared toolbar controls (`AutoScroll`, `MusicPlayer`, `ThemeMenuButton`) render crisp ivory `#F5ECDF` icons on dark burgundy silk.
3. Tightened mobile arch doorway width (`w-[156px]`) so the `375×812` cover CTA sits completely above the fold.
4. Locked paired `BalaiGallery` grid frames to uniform `4:5` aspect ratios and increased footer bottom clearance above the floating bar.

---

## 5. Pending Staging Step

- Apply `supabase/migrations/046_template_version_semver_and_pinning.sql` in staging/production Supabase (and seed/promote `classic-burgundy@2.0.0` in `template_versions` / `templates.active_version_id`, keeping `1.0.0` status as `archived`), then run live integration verification against Supabase credentials.
