# Phase 2C Report — Botanical Sage v2 (`botanical-sage@2.0.0`)

**Status:** Complete & Verified Locally (live Supabase DB verification remains **pending** — `.env.local` credentials absent in workspace).  
**Preserved Baseline:** All 14 Phase 1 audit reports (`docs/template-renaissance/`), Phase 2A deliverables (`docs/template-renaissance/phase-2/`), Phase 2B (`docs/template-renaissance/phase-2b/`), and frozen `botanical-sage@1.0.0` (`src/templates/botanical-sage/`) remain completely intact.

---

## 1. Versioned Coexistence & Identity

- **Active Default (`botanical-sage@2.0.0` — "Pavilion Botanik"):**
  - Implemented in `src/templates/botanical-sage-v2/` (`template.config.ts`, `styles.ts`, `index.ts`, `components/{index,BotanicalV2Motifs,BotanicalV2Opening,BotanicalV2SectionsA,BotanicalV2SectionsB,BotanicalV2Chrome}.tsx`).
  - Unique typography pairing: **Cormorant Garamond** (`displayFontName` / `namesFontStack`) + **Plus Jakarta Sans** (`bodyFontName` / `accentFontStack`).
  - Visual system: sunlit travertine & steel-mullion glasshouse conservatory direction pairing deep cypress pine (`#16291E`), sage glass (`#486853`), honed limestone (`#F3F6F1` / `#E7EDE5`), and brushed brass (`#B79C68` / `#E2D2AE` / `#6A562D`), with subtle geometric mullion frames, local studio-rendered conservatory/stone textures (`conservatory-hero.jpg`, `limestone-grain.jpg`, `cypress-silk.jpg`, `conservatory-courtyard.jpg`), Indonesian section headings, and zero `"Ketuk segel"` leakage.
  - Strictly CSS-scoped under `.kn-tpl-botanical-sage-v2` with explicit high-contrast light token overrides on `botanical-floating-bar` and `botanical-music-widget`.
- **Frozen Historical Version (`botanical-sage@1.0.0` — `status: "archived"`):**
  - Preserved untouched in `src/templates/botanical-sage/` and registered in `TEMPLATE_VERSION_ENTRIES` under `"botanical-sage@1.0.0"` (`status: "archived"`, `versionStatus: "archived"`).
  - Existing invitations pinned to `1.0.0` resolve strictly to `kn-tpl-botanical-sage`; catalog picker (`getCatalogVisibleTemplates()`) exposes only `botanical-sage@2.0.0` alongside the other active defaults.

---

## 2. Files Created & Modified

### Created
- `public/images/templates/botanical-sage-v2/conservatory-hero.jpg`
- `public/images/templates/botanical-sage-v2/limestone-grain.jpg`
- `public/images/templates/botanical-sage-v2/cypress-silk.jpg`
- `public/images/templates/botanical-sage-v2/conservatory-courtyard.jpg`
- `src/templates/botanical-sage-v2/template.config.ts`
- `src/templates/botanical-sage-v2/styles.ts`
- `src/templates/botanical-sage-v2/index.ts`
- `src/templates/botanical-sage-v2/components/index.ts`
- `src/templates/botanical-sage-v2/components/BotanicalV2Motifs.tsx`
- `src/templates/botanical-sage-v2/components/BotanicalV2Opening.tsx`
- `src/templates/botanical-sage-v2/components/BotanicalV2SectionsA.tsx`
- `src/templates/botanical-sage-v2/components/BotanicalV2SectionsB.tsx`
- `src/templates/botanical-sage-v2/components/BotanicalV2Chrome.tsx`
- `docs/template-renaissance/phase-2c/*.png`
- `docs/template-renaissance/phase-2c/BOTANICAL_SAGE_V2_REPORT.md`

### Modified
- `src/templates/registry.ts`
- `src/modules/invitations/templates-catalog.ts`
- `src/modules/invitations/template-options.ts`
- `src/templates/templates.test.ts`
- `src/templates/phase2-foundation.test.ts`
- `tests/e2e/templates-comprehensive.spec.ts` (accept versioned `kn-tpl-${templateId}-v2` namespaces alongside `kn-tpl-${templateId}`)

---

## 3. Verification Results

- **TypeScript (`npx tsc --noEmit`):** Exit 0.
- **Unit & Integration Suite (`npm test`):** `41/41` files passed, `333/333` tests passed (including `botanical-sage@1.0.0` archived + `botanical-sage@2.0.0` default coexistence, photo-less `conservatory-hero.jpg` fallback, zero seal-copy leakage, editor/preview/public parity, and all layout variants).
- **Playwright Targeted E2E Checks:**
  - `mobile-remediation.spec.ts` (`template botanical-sage responsive audit`): Passed — `headerH=55`, `cover320(titleTop=277, btnBottom=490, scrollH=568/568)`, `consoleErrors=0`, zero horizontal overflow across all 9 mobile/tablet/desktop viewports (`320`–`1440`), RSVP/DigitalGift/Lightbox/Game checks green.
  - `templates-comprehensive.spec.ts` (`Botanical Sage`): Passed across `320×640`, `375×812`, `768×1024`, `1024×768`, `1440×900` with zero overflow or clipping.
  - `floating-elements.spec.ts` (`real mobile 320px and tablet 768px preview routes`): Passed cleanly.
- **Production Build & ESLint (`compile_applet` + `lint_applet`):** Verified cleanly at handoff.

---

## 4. Visual Polish Applied During Verification

1. Tightened `320×568` cover proportions (`w-[132px]` asymmetric, `w-[146px]` centered, `max-h-[160px]` editorial, compact spacing) so `Buka Undangan` sits completely above the fold (`bottom = 490px <= 568px`) with zero scroll clipping.
2. Enriched `makeBotanicalSageCatalogDocument()` with two structured Indonesian pavilion events (`Akad Nikah` & `Resepsi Taman`), Indonesian section labels, and `conservatory-courtyard.jpg` image-break framing.
3. Scoped floating toolbar & music widget CSS variables for crisp contrast on deep cypress containers.

---

## 5. Pending Staging Step

- Apply `supabase/migrations/046_template_version_semver_and_pinning.sql` in staging/production Supabase (and register `botanical-sage@2.0.0` as the active version in `template_versions` / `templates.active_version_id`, keeping `1.0.0` archived), then run live Supabase verification once credentials are configured.
