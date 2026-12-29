# Phase 2I — Phase 2G / 2H Reconciliation & Evidence Audit

> **CRITICAL FINDING:** While the Phase 2G → Phase 2H test count delta (`392 → 348`) reconciles cleanly, **14 of 15 screenshots** in `docs/template-renaissance/phase-2h/screenshots/` are **INVALID** (stale Next.js Turbopack Build Error overlay) and contradict Phase 2H's visual regression report.

## 1. Test Count Reconciliation (`392 → 348`, delta `-44`)

- `vitest.config.ts` was not narrowed (`include: ["src/**/*.test.ts"]`, `environment: "node"`).
- `find src -name "*.test.ts"` returns `43` files (matching Phase 2H's `43/43` report).
- Exact arithmetic:
  - Phase 2G baseline: `392` tests
  - Externally deleted `src/templates/phase2g-contract.test.ts` (confirmed **MISSING** on disk): **`-51` tests**
  - Added `src/templates/phase2h-rollout.test.ts` (confirmed **PRESENT**, 345 lines, `9a847aa36c69`): **`+7` tests**
  - Expected total: `392 - 51 + 7 = 348`
  - Actual Phase 2H reported total: **`348`** (exact match — zero hidden test losses in the remaining 42 test files).
- Note: `docs/template-renaissance/phase-2g/` also remains **MISSING** on disk. The 4 deleted shared runtime modules (`capabilities.ts`, `navigation.ts`, `normalization.ts`, `feature-adapters.ts`) were restored during Phase 2H and verified present on disk.

## 2. Phase 2H Screenshot Evidence Forensic Audit

All 15 PNGs in `docs/template-renaissance/phase-2h/screenshots/` (654,184 bytes total) were SHA-256 hashed and checked against `docs/template-renaissance/phase-2h/playwright-summary.json`.

### Hash Groups
| SHA-256 | Size (bytes) | Count | Files | Validity |
|---|---|---|---|---|
| `0b7c073051e72b9226700db915699b00ee1d484ed376bc734c0607fd775ea1bf` | `41,993` | **12** | `botanical-sage-390-{cover,nav}.png`, `classic-burgundy-390-{cover,nav}.png`, `classic-signature-390-{cover,nav}.png`, `editorial-gold-390-{cover,nav}.png`, `rose-terracotta-390-{cover,nav}.png`, `the-noir-390-{cover,nav}.png` | **INVALID** — identical stale Turbopack Build Error overlay (`Module not found: Can't resolve './feature-adapters'`) |
| `c81798d1389073de94ab3f9501ccf74eef4fbc64881e7ff4e51c6b8449977ce2` | `82,299` | **1** | `classic-signature-1280-nav.png` | **INVALID** — stale Turbopack Build Error overlay |
| `de5f7da28cac8efd0ae385210924b1844c5e0cfda686fe229f563a32e214eb1a` | `27,958` | **1** | `classic-signature-320-nav.png` | **INVALID** — stale Turbopack Build Error overlay |
| `75b4e0087213a28ee549d0e698bd453189a911c8bedddd4e41437b3a8e1750d5` | `40,011` | **1** | `the-noir-320-nav.png` | **VALID** — real rendered UI screenshot showing The Noir's mobile navigation drawer open |

### Cross-Check with `playwright-summary.json`
`docs/template-renaissance/phase-2h/playwright-summary.json` records `navCount: 0` for all 6 templates captured during that post-timeout screenshot run (`classic-signature`, `classic-burgundy`, `botanical-sage`, `rose-terracotta`, `the-noir`, `editorial-gold`), confirming that the screenshot capture hit the stale Turbopack error overlay rather than the rendered app.

- **Visual regression claim verdict:** Phase 2H's visual screenshot evidence is **INVALID (14/15 corrupt error-overlay frames; only 1/15 valid UI screenshot)**. All Phase 2H PNGs were preserved untouched for forensic traceability.

## 3. Separate Earlier Playwright JSON Logs (Non-Screenshot)

Unlike `playwright-summary.json`, the three earlier JSON run logs on disk capture real template runs:

- **`playwright-batch1.json`** (8 templates: `classic-signature`, `classic-burgundy`, `botanical-sage`, `rose-terracotta`, `the-noir`, `editorial-gold`, `minimal-ivory`, `coastal-navy`):
  - HTTP `200` on all 8; `hasNav: true`, `dupTargets: 0`, `missingIds: []`, `overflowX: false`, `brokenImgs: []` on all 8.
  - `navCount: 12` recorded for `classic-burgundy` and `botanical-sage`; `0` on the other 6 in this initial batch log.
  - `classic-burgundy`: 3 failed assets (`/images/templates/balai-keraton/silk-burgundy.jpg` 404, `/_next/image?...pendopo-arch.jpg...` 400, `/images/templates/balai-keraton/bone-paper.jpg` 404).
  - Hydration warning recorded in `sampleError` on 6 of 8 templates (`classic-signature`, `rose-terracotta`, `the-noir`, `editorial-gold`, `minimal-ivory`, `coastal-navy`).
- **`playwright-batch2.json`** (7 templates: `the-heritage`, `the-magazine`, `the-garden`, `the-riviera`, `the-letter`, `the-atelier`, `the-celebration`):
  - HTTP `200`, `hasNav: true`, `navCount: 12`, `dupTargets: 0`, `missingIds: []`, `overflowX: false`, `brokenImgs: []`, `failedAssets: []`, `pageErrors: 0` on all 7.
  - `hydrationWarning: true` (`consoleErrors: 1`) on 6 of 7; `the-celebration` had `consoleErrors: 0`, `hydrationWarning: false`.
- **`playwright-batch3.json`** (re-check of batch-1 nav + viewport matrix):
  - All 8 batch-1 templates: `hasNav: true`, `navCount: 12`, `dupTargets: 0`, `overflow320: false`.
  - Viewport matrix (`360x800`, `768x1024`, `1280x800`, `1440x900`): `overflowX: false` on all 4 viewports.

## 4. Summary Reconciliation Table

| Claim from Phase 2H | Phase 2I Forensic Verdict |
|---|---|
| Shared runtime files restored (`capabilities`, `navigation`, `normalization`, `feature-adapters`) | **CONFIRMED** present on disk (line counts + SHA-256 recorded) |
| `348` passing tests (down from `392`) | **RECONCILED** (`392 - 51 + 7 = 348`; `phase2g-contract.test.ts` missing) |
| `15/15` active templates nav/overflow JSON checks | **CONFIRMED** in `playwright-batch{1,2,3}.json` (note: hydration warnings on 12/15 and 3 missing assets on `classic-burgundy`) |
| 14 valid cover/nav screenshots in `phase-2h/screenshots/` | **REFUTED / INVALID** (14/15 show stale Turbopack error overlay; only `the-noir-320-nav.png` is valid UI) |
| Production build (`npm run build`) | **BLOCKED** (compiled cleanly in 30.8s, stalled at `Running TypeScript ...`) |
| Live Supabase staging | **NOT VERIFIED** (`.env.local` absent) |
