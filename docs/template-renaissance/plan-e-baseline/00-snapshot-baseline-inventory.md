# Plan E — Temporary Snapshot Baseline Inventory (`/app/applet`)

> **PROVENANCE NOTICE:** `/app/applet` is an **unversioned temporary snapshot baseline** approved under **PLAN E**.  
> It is **NOT** claimed to be the historical Git repository (`AgungCahyo/undangan` or any other remote).  
> No `git init`, remote origin, commit, push, source overwrite, or deletion of Phase 2H / 2I / 2I-R reports was performed.

## 1. Environment & Fresh Verification Results

| Metric / Check | Result | Status |
|---|---|---|
| Snapshot path | `/app/applet` (no `.git`) | BASELINE ONLY |
| Node / npm | `v22.24.0` / `10.9.9` | VERIFIED |
| Memory / swap | `4.0Gi` RAM / `0B` swap | VERIFIED |
| `public/` files | `76` files | VERIFIED |
| `supabase/migrations/*.sql` | `43` files (latest `046_template_version_semver_and_pinning.sql`) | VERIFIED |
| `src/**/*.test.ts` | `43` files | VERIFIED |
| `npx tsc --noEmit` | Exit `0` (0 errors) | **PASS** |
| `npm run lint` | Exit `0` (0 errors, 3 pre-existing warnings) | **PASS (with warnings)** |
| `npx vitest run --reporter=basic` | `43 passed (43)` files, `348 passed (348)` tests, `39.37s` | **PASS** |
| `npm run build` | Not re-run in Plan E baseline (prior Phase 2H stalled at `Running TypeScript ...`) | **UNVERIFIED / BLOCKED** |
| Playwright fresh screenshot run | Not re-run in Plan E baseline (14/15 Phase 2H PNGs remain invalid) | **OPEN / INVALID** |
| Live Supabase staging | `.env.local` absent | **NOT VERIFIED** |

## 2. Important File Inventory & SHA-256 Fingerprints

| File | Status | Lines | Bytes | SHA-256 (16 hex) |
|---|---|---:|---:|---|
| `src/templates/shared/capabilities.ts` | PRESENT | 415 | 12,370 | `5cc49ed4ea43e499` |
| `src/templates/shared/navigation.ts` | PRESENT | 113 | 3,611 | `882fc1bd5cdfda73` |
| `src/templates/shared/normalization.ts` | PRESENT | 159 | 4,760 | `d42980ca95809701` |
| `src/templates/shared/feature-adapters.ts` | PRESENT | 230 | 7,008 | `d92623afd192bc32` |
| `src/templates/shared/FloatingBarNav.tsx` | PRESENT | 617 | 20,982 | `10dbeeba0e82937b` |
| `src/templates/shared/hooks.tsx` | PRESENT | 1,137 | 39,410 | `9f2aec054c55b0e4` |
| `src/templates/registry.ts` | PRESENT | 511 | 18,926 | `d6edb24f3fe68295` |
| `src/templates/phase2g-contract.test.ts` | **MISSING** | — | — | — |
| `src/templates/phase2h-rollout.test.ts` | PRESENT | 345 | 13,331 | `9a847aa36c694cca` |
| `src/components/RSVP.tsx` | PRESENT | 384 | 12,850 | `2b14c1a70f8958ed` |
| `src/components/Wishes.tsx` | PRESENT | 434 | 15,993 | `fe41c74720f7f42f` |
| `src/components/CatchTheLove.tsx` | PRESENT | 1,098 | 35,652 | `41af59a10bdc52cc` |
| `src/components/PhotoBooth.tsx` | PRESENT | 46 | 1,089 | `1158eb1e5daec67a` |
| `src/components/Opening.tsx` | PRESENT | 548 | 19,215 | `fd7c7ec03844d774` |
| `src/components/invitation/InvitationShell.tsx` | PRESENT | 522 | 20,810 | `3f2a9b343805017e` |
| `src/components/invitation/FloatingBarNav.tsx` | NOT AT PATH | — | — | (Actual module is `src/templates/shared/FloatingBarNav.tsx`) |
| `src/templates/index.ts` | NOT AT PATH | — | — | (Registry entry is `src/templates/registry.ts`) |
| `package.json` | PRESENT | 41 | 998 | `599b5f5698f4f655` |
| `bun.lock` | PRESENT | 1,171 | 140,961 | `791d1baad948c193` |
| `next.config.ts` | PRESENT | 62 | 1,438 | `c8e41275feb007af` |
| `tsconfig.json` | PRESENT | 33 | 665 | `5220f526b8aca83d` |
| `vitest.config.ts` | PRESENT | 7 | 231 | `a5aa87bd1d2a937c` |
| `playwright.config.ts` | PRESENT | 42 | 1,163 | `31b00e2e4cf0e31e` |
| `eslint.config.mjs` | PRESENT | 18 | 465 | `870f1adccecf3051` |

## 3. Dependencies (`package.json`)

- **Runtime:** `@gsap/react ^2.1.2`, `@supabase/ssr ^0.12.7`, `@supabase/supabase-js ^2.112.3`, `date-fns ^4.4.0`, `gsap ^3.15.1`, `jszip ^3.10.2`, `lucide-react ^1.31.0`, `motion ^13.1.0`, `next 16.3.1`, `react 19.2.8`, `react-dom 19.2.8`, `server-only ^0.0.1`, `zod ^4.6.7`.
- **Dev:** `@playwright/test ^1.66.1`, `@tailwindcss/postcss ^4`, `@types/node ^20`, `@types/react ^19`, `@types/react-dom ^19`, `eslint ^9`, `eslint-config-next 16.3.1`, `tailwindcss ^4`, `typescript ^5`, `vitest ^3.2.7`.
- **Scripts:** `dev` (`next dev -p 3000 -H 0.0.0.0`), `build` (`next build`), `start` (`next start`), `lint` (`eslint`), `test` (`vitest run`), `test:e2e` (`playwright test`), `test:e2e:list` (`playwright test --list`).

## 4. Template Registry Baseline (`src/templates/registry.ts`)

### Active Default Templates (15)
| Template ID | Default Version | Active Directory | Archived Version Kept? |
|---|---|---|---|
| `botanical-sage` | `2.0.0` | `botanical-sage-v2` | Yes (`1.0.0` in `botanical-sage`) |
| `classic-burgundy` | `2.0.0` | `classic-burgundy-v2` | Yes (`1.0.0` in `classic-burgundy`) |
| `classic-signature` | `2.0.0` | `classic-signature-v2` | Yes (`1.0.0` in `classic-signature`) |
| `rose-terracotta` | `2.0.0` | `rose-terracotta-v2` | Yes (`1.0.0` in `rose-terracotta`) |
| `coastal-navy` | `1.0.0` | `coastal-navy` | No |
| `editorial-gold` | `1.0.0` | `editorial-gold` | No |
| `minimal-ivory` | `1.0.0` | `minimal-ivory` | No |
| `the-atelier` | `1.0.0` | `the-atelier` | No |
| `the-celebration` | `1.0.0` | `the-celebration` | No |
| `the-garden` | `1.0.0` | `the-garden` | No |
| `the-heritage` | `1.0.0` | `the-heritage` | No |
| `the-letter` | `1.0.0` | `the-letter` | No |
| `the-magazine` | `1.0.0` | `the-magazine` | No |
| `the-noir` | `1.0.0` | `the-noir` | No |
| `the-riviera` | `1.0.0` | `the-riviera` | No |

Total versioned entries in `TEMPLATE_VERSION_ENTRIES`: **19** (15 active + 4 frozen archived v1 snapshots).

## 5. Preserved Prior Reports

All existing reports remain untouched under `docs/template-renaissance/`:
- `phase-2h/` (24 `.md`, 4 `.json`, `screenshots/` with 15 PNGs)
- `phase-2i/` (`00-source-integrity-audit.md`, `01-repository-baseline.md`, `02-phase2g-2h-reconciliation.md`)
- `phase-2i-r/` (`00-authoritative-repository.md`)
