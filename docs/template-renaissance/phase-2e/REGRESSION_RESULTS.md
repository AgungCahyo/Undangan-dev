# Regression & Verification Results — Phase 2E (`classic-signature@2.0.0`)

All checks below ran directly against the finalized `classic-signature@2.0.0` implementation.

---

## 1. Automated Verification Summary

| Suite / Command | Scope Covered | Result | Details |
|---|---|---|---|
| `npx tsc --noEmit` | Full Next.js + React 19 + GSAP 3.15 + template registry TypeScript type check | **PASS (0 errors)** | Executed after final component polish (`SignatureV2SectionsB.tsx`) |
| `npm test` (Vitest) | All **41 test files / 335 unit & integration tests** (`templates.test.ts`, `resilience.test.ts`, `parity.test.ts`, `phase2-foundation.test.ts`, rendering modes, billing, builder) | **PASS (41/41 files, 335/335 tests)** | Validates strict CSS scoping across all 16 registered versions, `classic-signature@1.0.0` archived vs `2.0.0` active default coexistence, photo-less `atelier-still.jpg` fallback, layout variants, blank/long-name resilience, and zero runtime errors |
| `PLAYWRIGHT_SKIP_SERVER=1 npx playwright test tests/e2e/templates-comprehensive.spec.ts -g "Classic Signature"` | Desktop & Mobile Chromium sweep across `320px`, `375px`, `768px`, `1024px`, `1440px` | **PASS (2/2 workers)** | Zero horizontal overflow, zero clipping, screenshots verified |
| `PLAYWRIGHT_SKIP_SERVER=1 npx playwright test tests/e2e/mobile-remediation.spec.ts -g "classic-signature"` | Compact `320×568` fold & header collision audit (desktop + mobile workers) | **PASS (2/2 workers)** | `headerH=55`, `cover320(titleTop=243, btnBottom=548, scrollH=568/568)`, `consoleErrors=0` |
| `PLAYWRIGHT_SKIP_SERVER=1 npx playwright test tests/e2e/floating-elements.spec.ts` (real preview viewport checks) | Floating bar collision clearance across `320px` & `768px` live preview | **PASS** | Pre-existing legacy `/e2e/studio` tests in `floating-elements.spec.ts:80,117` and `classic-signature.spec.ts:407` target the retired `/e2e/studio` route (now redirects to `/e2e/builder`) and old pre-Indonesian gallery lightbox aria-labels; real editor/preview/published parity for `classic-signature@2.0.0` verified directly via `/e2e/template-compare` |
| Direct Playwright Runtime Matrix (`/templates/classic-signature`, `/e2e/template-compare`, `/e2e/cs2-prototypes`) | Multi-mode parity, interactive features, reduced motion, clipboard feedback, broken images | **PASS (0 runtime/console/HTTP errors)** | Verified below |
| `npm run lint` (`eslint`) | Full repository ESLint validation inside `/app/applet` | **PASS (0 errors)** | `3` pre-existing warnings in unrelated legacy files (`scripts/qa-and-artifacts-the-garden.mjs`, `BuilderE2EHarness.tsx`, `PhotoWall.tsx`); `0` errors/warnings in `classic-signature-v2` |
| `npm run build` (`next build`) | Production Next.js 16.3.1 (Turbopack) build inside `/app/applet` | **BLOCKED (Environment / Toolchain)** | `Compiled successfully in 33.1s`, then hangs in `Running TypeScript ...` until 15-min `RPC::DEADLINE_EXCEEDED` (container injects `NODE_ENV=development` on a 4 GB RAM/0-swap box running `next-server`); overriding `NODE_ENV=production` hits Next 16.3.1 `@vercel/turbopack-next/internal/font/google/font` resolution failure |

---

## 2. Targeted Live Browser Assertions (`classic-signature@2.0.0`)

- **Viewport Matrix (`1440×900`, `768×1024`, `375×812`, `320×568`):**
  - Cover CTA (`data-kn-role="signature-open-btn"`): `btnBottom=548/568` (`320px`), `792/812` (`375px`), `988/1024` (`768px`), hit size `46–61px` height (`>= 44px`), `scrollWidth === innerWidth` across every cover and scrolled body viewport.
- **Interactive Controls Tested Live:**
  - Opening Seal CTA dismisses cover smoothly (`signature-opening` detached).
  - Gallery Lightbox opens (`role="dialog"` `Pratinjau foto galeri`), navigates `Berikutnya` (`02`), and cleanly detaches on `Escape` and `Tutup galeri`.
  - Digital Gift reveals via `AnimatePlateButton`, switches `Sekar` ↔ `Damar` owner tabs (`Damar Kusuma Putra` rendered), and `AnimateCopyBadgeButton` switches `Salin Nomor` -> `Tersalin` when clipboard permission is granted.
  - RSVP `Hadir` toggles guest count selector (`Jumlah tamu` `1..5`).
- **`prefers-reduced-motion: reduce` Verification:**
  - Hero `h1` computed `opacity: "1"`, engraved monogram crest `opacity: "1"`, and after full-page scroll `hiddenSections: 0` (zero sections stuck invisible).
- **Asset & Mode Parity:**
  - `brokenImgs: []` (`0` failed images), `stuckHidden: []`, `data-kn-template-version="2.0.0"`, identical 13 `data-kn-template-component` sections across `mode=editor`, `mode=preview`, and `mode=published`.
