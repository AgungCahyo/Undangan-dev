# 00 — Environment & Baseline Verification

**Audit Phase:** MC0 — Authoritative Audit (Before Code Changes)  
**Date:** 2026-12-28  
**Platform:** KalaNikah (`kalanikah` v0.1.0)

## Runtime & Stack
- **Framework:** Next.js `16.3.1` (App Router), React `19.2.8`, TypeScript `^5`
- **Styling:** Tailwind CSS `^4` (`@tailwindcss/postcss`), custom CSS tokens in `app/globals.css`
- **State / Backend:** Supabase SSR (`@supabase/ssr`), Zod `^4.6.7`, Vitest `^3.2.7`, Playwright `^1.66.1`
- **Animations / Media:** `motion`, `gsap`, `lucide-react`, `jszip`, `date-fns`
- **Workspace Root:** `/app/applet` (non-Git workspace; no `.git` metadata inspected or fabricated)
- **Dev Server:** `http://localhost:3000` (HTTP `200` confirmed before edits)

## Baseline Automated Checks
- **Total source files scanned (excl. tests):** `491` files across `app/`, `src/components/`, `src/features/`, `src/templates/`
- **App Router pages discovered:** `35` `page.tsx` routes
- **Active invitation templates:** `15` default templates in `src/templates/registry.ts`
- **Archived legacy v1 templates:** `4` (`botanical-sage`, `classic-burgundy`, `classic-signature`, `rose-terracotta` at `1.0.0`)
- **Known baseline Vitest failure (pre-existing):** `src/modules/billing/legacy-cleanup.test.ts:55` expects string `"Add-on Opsional"` inside `src/components/dashboard/builder/BuilderPersonalizationStep.tsx`, whereas line `1134` currently renders `"Tambahan Opsional"`.
- **Headless Browser Verification Status in MC0:** A Playwright headless Chromium audit script attempted against `http://localhost:3000` hit sandbox container timeout (`RPC::DEADLINE_EXCEEDED`) before completing full screenshot export. Therefore, MC0 findings are strictly grounded in **authoritative static & code-level trace** across all actual rendered routes and components, and live Playwright metrics are explicitly marked `Blocked (container timeout)` for MC0 rather than fabricated.

## Constraints Preserved
- Existing Product UI/UX Renaissance and Unified Guest Management preserved intact.
- Commercial rules unchanged: Personal 1-plan + optional PhotoBooth/PhotoWall + 12 months + Midtrans; Reseller 1 point = 6 months + point reservation/ledger; Client RBAC (`share/edit/[token]`) hides reseller points, wholesale pricing, and admin controls.
- Single builder engine (`InvitationBuilder` / `GuidedWeddingStudio`); no duplicate mobile builder engine introduced.
