# Plan E — P1 Verification Report

> **Scope:** Dev server health recovery check + P1 verification integrity tasks (new universal contract test suite + clean 15-template Playwright evidence).  
> **Provenance Notice:** `src/templates/baseline-contract.test.ts` is a **NEW** replacement contract suite authored under Plan E. It is **NOT** the original externally deleted `phase2g-contract.test.ts`. Phase 2H screenshots remain preserved untouched under `docs/template-renaissance/phase-2h/screenshots/`.

## 1. Dev Server Health Check (Following Restart)

- Running process: `next dev -p 3000 -H 0.0.0.0` (Next.js `16.3.1`, PIDs `64/65/77`).
- Available RAM: `2.5Gi` / `4.0Gi` (`0B` swap).
- Route checks:
  - `/` → **HTTP `200`**
  - `/templates/classic-signature` → **HTTP `200`**
  - `/templates/classic-burgundy` → **HTTP `200`**
  - `/images/templates/balai-keraton/pendopo-arch.jpg` → **HTTP `200`**
- Note on root-workspace runner mismatch: AI Studio's built-in `compile_applet` / `lint_applet` execute outside `/app/applet` and return `Script not found "build"` / `"lint"`. All checks in this report were run directly inside `/app/applet`.

## 2. Automated Checks (`/app/applet`)

| Check | Result | Status |
|---|---|---|
| `npx tsc --noEmit` | Exit `0` (0 errors) | **PASS** |
| `npm run lint` | Exit `0` (0 errors, 3 pre-existing warnings) | **PASS (with warnings)** |
| `src/templates/p0-stability.test.ts` | `3 passed (3)` | **PASS** |
| `src/templates/baseline-contract.test.ts` | `7 passed (7)` | **PASS** |
| Full `npx vitest run` | `45 passed (45)` files, `358 passed (358)` tests, `29.83s` | **PASS** |
| `npm run build` | Not re-run alongside live dev server in `4.0Gi` / `0B` swap sandbox (prior Phase 2H stalled at `Running TypeScript ...`) | **BLOCKED / UNVERIFIED** |
| Live Supabase staging | `.env.local` absent | **NOT VERIFIED** |

## 3. Clean Playwright Evidence (`docs/template-renaissance/plan-e-baseline/evidence/`)

Captured under `reducedMotion: "reduce"` with strict preflight rejecting HTTP `>= 400` or Next.js build-error overlays:

- **Templates captured:** `15/15` active templates (`capture-manifest.json`).
- **Screenshots saved:** `34` PNGs (`15` mobile `390x844` covers, `15` mobile `390x844` opened + nav drawer open, `4` desktop `1280x800` covers).
- **Unique cover SHA-256 hashes:** **`15/15`**.
- **Unique opened SHA-256 hashes:** **`15/15`**.
- **Navigation drawer (`navCount === 12` & `dupTargets === 0`):** **`15/15`**.
- **Horizontal overflow at `390x844`:** **`0/15`**.
- **Hydration errors:** **`0`**.
- **Console errors:** **`0`**.
- **Page errors:** **`0`**.
- **Failed asset requests (HTTP `>= 400`):** **`0`**.
- **Next.js build-error overlays:** **`0`**.

## 4. Open Items Remaining (Moving to P2/P3)

- **OI-04 (`BLOCKED`):** `npm run build` still requires a standalone build run without competing dev-server memory pressure (or >4 GiB RAM / swap).
- **OI-06 (`OPEN` — P2):** Wire `resolveTemplateCapabilities()` (`src/templates/shared/capabilities.ts:307`) into runtime where appropriate.
- **OI-07 (`OPEN` — P2):** Clean up 3 pre-existing ESLint warnings (`scripts/qa-and-artifacts-the-garden.mjs:1:36`, `src/components/e2e/BuilderE2EHarness.tsx:187:19`, `src/components/photobooth/PhotoWall.tsx:483:27`).
- **OI-08 (`NOT VERIFIED` — P3):** Live Supabase staging verification (`.env.local` absent).
- **OI-09 (`DEFERRED` — Plan E):** No Git repo / no `git init`.
