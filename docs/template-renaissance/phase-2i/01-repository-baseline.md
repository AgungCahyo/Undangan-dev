# Phase 2I — Repository & Environment Baseline (Read-Only)

> **Scope:** Read-only baseline captured under Section 0 hard stop. No build, dependency, or source modifications were made during Phase 2I.

## 1. Runtime & Sandbox Environment

| Metric | Value |
|---|---|
| Working directory | `/app/applet` |
| Node.js | `v22.24.0` |
| npm | `10.9.9` |
| Total RAM | `4.0Gi` |
| Available RAM | `2.2Gi` |
| Swap | `0B` |
| `.env.local` | **ABSENT** (only `.env.example`, 553 bytes, present) |
| Test files matching `src/**/*.test.ts` | `43` files |

## 2. Key Configuration Summary

- **`vitest.config.ts`** (8 lines):
  - `resolve.alias`: `{ "@": path.resolve(__dirname) }`
  - `test.environment`: `"node"`
  - `test.include`: `["src/**/*.test.ts"]`
- **`next.config.ts`** (63 lines):
  - `output: "standalone"` when `process.env.VERCEL` is not set.
  - `allowedDevOrigins`: `["localhost", "127.0.0.1", "**.run.app"]`.
  - `images.localPatterns`: `/images/**` with `?v=20260820` and empty search string `""`.
  - `images.remotePatterns`: `https://*.supabase.co/storage/v1/object/public/**` (plus dynamic `NEXT_PUBLIC_SUPABASE_URL` hostname when set).
  - Security headers set on `/(.*)`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.
- **`package.json` key versions** (from prior Phase 2H/2I baseline inspection):
  - `next`: `16.3.1`
  - `react`: `19.2.8`
  - `vitest`: `^3.2.7`
  - `@playwright/test`: `^1.66.1`
  - `gsap`: `^3.15.1`
  - `motion`: `^13.1.0`

## 3. Asset & Lyrics Verification (Read-Only)

### Missing `balai-keraton/` Assets
Case-insensitive search across `public/` for `balai`, `pendopo`, `silk`, or `bone` returned **only**:
- `public/images/templates/botanical-sage-v2/cypress-silk.jpg`
- `public/images/templates/noir-silk-shadow.webp`

The three files referenced by `classic-burgundy` / Balai Keraton do **NOT** exist anywhere under `public/`:
1. `public/images/templates/balai-keraton/pendopo-arch.jpg` — causes HTTP `400` via `/_next/image?url=%2Fimages%2Ftemplates%2Fbalai-keraton%2Fpendopo-arch.jpg&w=256&q=75` (recorded in `playwright-batch1.json`).
2. `public/images/templates/balai-keraton/silk-burgundy.jpg` — causes HTTP `404` (recorded in `playwright-batch1.json`).
3. `public/images/templates/balai-keraton/bone-paper.jpg` — causes HTTP `404` (recorded in `playwright-batch1.json`).

Recovery from Git history is **blocked** because `/app/applet` has no `.git` repository. Replacement assets were NOT fabricated due to the Section 0 hard stop.

### Synchronized Lyrics Assets
- `public/lyrics/wedding3.lrc` is **PRESENT** (`1981` bytes), paired with `/audio/wedding3.mp3` (`kalanikah-you-and-me`).
- `wedding.mp3` and `wedding2.mp3` are instrumental (`hasSyncedLyrics: false` by design; no `.lrc` file expected).

## 4. Open Defects & Carried-Forward Verification Status

| Area | Status | Details |
|---|---|---|
| TypeScript (`npx tsc --noEmit`) | Prior Phase 2H `PASS` (not re-run in 2I) | 0 errors reported in Phase 2H. |
| ESLint (`npm run lint`) | Prior Phase 2H `PASS` with 3 warnings (not re-run in 2I) | 3 pre-existing warnings: `scripts/qa-and-artifacts-the-garden.mjs:1:36` (unused `readFileSync`), `src/components/e2e/BuilderE2EHarness.tsx:187:19` (`no-img-element`), `src/components/photobooth/PhotoWall.tsx:483:27` (`no-img-element`). |
| Vitest (`npm test`) | Prior Phase 2H `PASS` (`43/43` files, `348/348` tests) | Reconciled against Phase 2G's `392` in `02-phase2g-2h-reconciliation.md`. |
| Production build (`npm run build`) | **BLOCKED** | Previously compiled via Turbopack (`✓ Compiled successfully in 30.8s`), then stalled at `Running TypeScript ...` (`RPC::DEADLINE_EXCEEDED`) in the 4 GiB RAM / 0 swap sandbox alongside the running dev server. Not re-run in Phase 2I due to Section 0 hard stop. |
| Opening reduced-motion hydration warning | **OPEN** | Recorded across 12/15 templates in `playwright-batch1.json` (6/8: `classic-signature`, `rose-terracotta`, `the-noir`, `editorial-gold`, `minimal-ivory`, `coastal-navy`) and `playwright-batch2.json` (6/7: `the-heritage`, `the-magazine`, `the-garden`, `the-riviera`, `the-letter`, `the-atelier`). Pre-existing mismatch inside `<AnimatePresence mode="wait">` on Opening cover under `reducedMotion: "reduce"`. Untouched due to hard stop. |
| Live Supabase staging | **NOT VERIFIED** | `.env.local` is absent in this sandbox. |
