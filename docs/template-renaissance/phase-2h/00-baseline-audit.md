# 00 — Baseline Audit (Phase 2H)

- **Date:** 2026-12-25
- **Git status:** Not a git repository (`fatal: not a git repository`).
- **Environment:** Linux sandbox, 4 GB RAM / 0 swap, Next.js `16.3.1` (Turbopack) dev server active on `http://127.0.0.1:3000`.
- **Supabase credentials:** `.env.local` absent (`.env.example` present only).

## Critical Snapshot Finding

At the start of Phase 2H, five Phase 2G files had been deleted externally (`src/templates/shared/{capabilities,navigation,normalization,feature-adapters}.ts`, `src/templates/phase2g-contract.test.ts`, and `docs/template-renaissance/phase-2g/*`), leaving dangling imports in:
- `src/components/invitation/InvitationShell.tsx:20` (`buildInvitationNavigationRegistry`)
- `src/templates/shared/FloatingBarNav.tsx:39` (`normalizeNavigationSections`)
- `src/templates/shared/hooks.tsx:23` (`resolveFeatureAdapter`)

All four shared modules were restored and extended cleanly in Phase 2H.

## Additional Source-Code Audit Findings

1. **All 15 active templates** already import `FloatingBarNavButton`, `useRsvpController`, `useWishesController`, and `useResolvedEvents`.
2. **`useResolvedEvents`** in `src/templates/shared/hooks.tsx` previously returned `props.items ?? [demoFallback]` without running `normalizeEventsList()`. Fixed in Phase 2H.
3. **Legacy/fallback `RSVP.tsx` & `Wishes.tsx`** bypassed `feature-adapters.ts` and lacked `renderMode === "editor"` guards. Fixed in Phase 2H.
4. **`CatchTheLove.tsx`** bypassed `feature-adapters.ts`, lacked an `editor` mode guard, and did not pause on `visibilitychange`. Fixed in Phase 2H.
5. **`PhotoBooth.tsx`** eagerly imported `PhotoBoothModal`. Converted to `next/dynamic(..., { ssr: false })` in Phase 2H.
6. **`public/lyrics/wedding3.lrc` EXISTS** (`1981 bytes`) and maps to `kalanikah-you-and-me` (`/audio/wedding3.mp3`). Only instrumental tracks (`wedding.mp3`, `wedding2.mp3`) lack `.lrc` files by design.
7. **`public/images/templates/balai-keraton/` is missing** (`pendopo-arch.jpg`, `silk-burgundy.jpg`, `bone-paper.jpg` return 400/404).
