# Regression Results — Phase 2A

All visual checks ran against `/e2e/template-compare` using `nadiaDimasDocument` at `http://127.0.0.1:3000`. Before/after screenshots are stored under `docs/template-renaissance/phase-2/screenshots/before/` and `docs/template-renaissance/phase-2/screenshots/after/`. Raw telemetry is stored in `before-telemetry.json` and `after-telemetry.json`.

---

## 1. Visual & Functional Regression Matrix (7 Templates × 4 Viewports)

| Template | Viewport | `h1` Opacity (FP) | `btn` Opacity (FP) | Cover Buttons | Overflow X | Broken Imgs | Console Errors | `segel` Copy | Key Measurement |
|---|---|---|---|---|---|---|---|---|---|
| `classic-signature` *(fixed)* | `320×568` | `1` *(was `1`)* | **`1`** *(was `0`)* | `1` | No | `0` | `0` | `true` *(valid)* | `stage: 0..320` |
| `classic-signature` *(fixed)* | `375×812` | `1` | **`1`** *(was `0`)* | `1` | No | `0` | `0` | `true` *(valid)* | `stage: 0..375` |
| `classic-signature` *(fixed)* | `768×1024` | `1` | **`1`** *(was `0`)* | `1` | No | `0` | `0` | `true` *(valid)* | `stage: 0..768` |
| `classic-signature` *(fixed)* | `1440×900` | `1` | **`1`** *(was `0`)* | `1` | No | `0` | `0` | `true` *(valid)* | `stage: 0..1440` |
| `botanical-sage` *(fixed)* | `320×568` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `left/gap: 12 / 12` |
| `botanical-sage` *(fixed)* | `375×812` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `left/gap: 12 / 12` |
| `botanical-sage` *(fixed)* | `768×1024` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `left/gap: 32 / 32` |
| `botanical-sage` *(fixed)* | `1024×*` | `1` | `1` | `1` | No | `0` | `0` | `false` | **`left/gap: 64 / 64` (`w: 896`)** |
| `botanical-sage` *(fixed)* | `1440×900` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | **`left/gap: 272 / 272`** *(was `32 / 512`)* |
| `coastal-navy` *(fixed)* | `320×568` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `bRule: 677 / 568` *(scrollable)* |
| `coastal-navy` *(fixed)* | `375×812` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `bRule: 784 / 812` *(+28px clear)* |
| `coastal-navy` *(fixed)* | `768×1024` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `bRule: 984 / 1024` *(+40px clear)* |
| `coastal-navy` *(fixed)* | `1440×900` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `bRule: 860 / 900` *(+40px clear)* |
| `the-letter` *(fixed)* | `320×568` | `1` | `1` | **`1`** *(was `2`)* | No | `0` | `0` | `true` *(valid)* | Single accessible CTA |
| `the-letter` *(fixed)* | `375×812` | `1` | `1` | **`1`** *(was `2`)* | No | `0` | `0` | `true` *(valid)* | Single accessible CTA |
| `the-letter` *(fixed)* | `768×1024` | `1` | `1` | **`1`** *(was `2`)* | No | `0` | `0` | `true` *(valid)* | Single accessible CTA |
| `the-letter` *(fixed)* | `1440×900` | `1` | `1` | **`1`** *(was `2`)* | No | `0` | `0` | `true` *(valid)* | Single accessible CTA |
| `editorial-gold` *(seal control)* | `320–1440` | `1` | `1` | `1` | No | `0` | `0` | `true` *(valid)* | `1440`: `stage 144..1296` |
| `the-noir` *(control)* | `320–1440` | `1` | `1` | `1` | No | `0` | `0` | **`false`** *(was `true`)* | `"Ketuk untuk memulai pemutaran"` |
| `the-celebration` *(control)* | `320–1440` | `1` | `1` | `1` | No | `0` | `0` | `false` | `"Sobek tiket untuk masuk"` |

*(Note: In the before-script, `the-celebration` used `data-kn-template-component="celebration-opening"` rather than `data-inv-cover=""`, which caused null telemetry selectors; after-telemetry queried the proper cover selector cleanly.)*

---

## 2. Opening Interaction & Reduced-Motion Verification

- `classic-signature` (`prefers-reduced-motion: reduce`): `btnOpacity: "1"`, `h1Opacity: "1"`
- `classic-signature` opening click: `sigOpened: true`
- `the-letter` opening click: `letterOpened: true`
- All 7 templates emitted `tplVer: "1.0.0"` matching their `tplId` with zero console errors and zero broken images.

---

## 3. Automated Test & Build Results

| Check | Result | Notes |
|---|---|---|
| `npm run lint` | **Exit `0`** | 0 errors, 3 pre-existing warnings (`scripts/qa-and-artifacts-the-garden.mjs`, `BuilderE2EHarness.tsx`, `PhotoWall.tsx`); zero warnings in modified files |
| `npx tsc --noEmit` | **Exit `0`** | Clean TypeScript check |
| `npm test` (Vitest) | **Exit `0`** | **41/41 test files, 331/331 tests passed** *(baseline was 40 files / 317 tests; +14 new tests in `src/templates/phase2-foundation.test.ts`)* |
| `NODE_ENV=production npm run build` | **Exit `0`** | Compiled in `5.8s`, TypeScript finished in `36.3s`, `15/15` static pages generated (Next.js 16.3.1 Turbopack) |
| Playwright baseline (`templates-independence.spec.ts`) | **3 passed, 2 pre-existing failures** | Pre-existing failures untouched (line 105 gallery lightbox timeout; line 118 `/e2e/studio` `[data-inv-render-mode="editor"]` timeout). Live post-edit verification performed via `/e2e/template-compare` telemetry + screenshots across all 7 templates. |

---

## 4. Visual Inspection Notes & Unresolved Minor Issue

- Visually inspected before/after screenshots for `classic-signature-1440x900`, `botanical-sage-1440x900`, `coastal-navy-1440x900`, `the-letter-375x812`, plus after screenshots for `coastal-navy-320x568` and `the-celebration-1440x900`.
- **Minor unresolved layout note:** On ultra-short `320×568` (`coastal-navy`), the `Buka Undangan` CTA sits below the `568px` fold (`bottomRuleBottom: 677`, vertically scrollable, zero horizontal overflow). Standard mobile `375×812` (`784/812`), tablet `768×1024` (`984/1024`), and desktop `1440×900` (`860/900`) all fit cleanly inside the frame border.
- **No pixel-perfect parity claim:** Measurements reflect computed DOM opacity, bounding rects, overflow, image completeness, and visual screenshot review.
