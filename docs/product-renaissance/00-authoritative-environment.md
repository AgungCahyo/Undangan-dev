# 00 — Authoritative Environment & Baseline Inventory

Date: 2026-12-28
Workspace Type: Non-Git authorized workspace (no `.git` directory present in workspace root)

## Stack & Runtime
- **Framework**: Next.js `16.3.1` (App Router, `app/` directory)
- **UI**: React `19.2.8`, Tailwind CSS `v4` (`@import "tailwindcss";` in `app/globals.css`), `lucide-react` `^1.31.0`, `motion` `^13.1.0`, `gsap` `^3.15.1`
- **Backend / Data**: Supabase (`@supabase/ssr` `^0.12.7`, `@supabase/supabase-js` `^2.112.3`), Midtrans Snap client (`src/components/dashboard/billing/midtrans-client.ts`)
- **Validation & Testing**: `zod` `^4.6.7`, `vitest` `^3.2.7`, `@playwright/test` `^1.66.1`, `eslint` `^9`

## Preservation Constraints Verified
- Midtrans payment integration and webhook/idempotency routes preserved untouched.
- Reseller points model (`RESELLER_POINT_POLICY`) preserved untouched.
- All 19 wedding invitation templates (`src/templates/*`) isolated from platform UI token changes.
- Published invitation routes (`/i/[slug]`, `/i/[slug]/[guest]`, `/agung-tika`, `/[guest]`, `/tenant/[hostname]`) preserved untouched.
- Unified Guest Management (`src/components/guests/UnifiedGuestWorkspace.tsx`) preserved and reused.

## Baseline Test Suite (Before Changes)
Command: `npm test` (Vitest)
- **Test Files**: 50 passed, 3 failed (53 total)
- **Tests**: 419 passed, 4 failed (423 total)
- **Pre-existing Failures** (recorded honestly, unrelated to redesign):
  1. `src/templates/baseline-contract.test.ts` — missing `public/images/templates/balai-keraton/pendopo-arch.jpg`
  2. `src/templates/p0-stability.test.ts` — missing `public/images/templates/balai-keraton/pendopo-arch.jpg`
  3. `src/templates/p0-stability.test.ts` — `BalaiOpening.tsx` references missing `/images/templates/balai-keraton/pendopo-arch.jpg`
  4. `src/modules/billing/legacy-cleanup.test.ts` — expects literal string `"Add-on Opsional"` inside `BuilderPersonalizationStep.tsx`

## Limitations & Unavailable Verification Targets
- No `.git` history available in this workspace.
- No live Supabase credentials, Midtrans sandbox, or interactive browser runner verified in this audit session; production readiness cannot be claimed from static inspection and unit tests alone.
