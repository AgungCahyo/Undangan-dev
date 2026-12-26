# Phase 2J — J13: Known Gaps & Deferred Work

## 1. External / Environment Blockers

1. **Missing snapshot image assets (4 files)**:
   - `public/images/templates/balai-keraton/pendopo-arch.jpg`
   - `public/images/templates/balai-keraton/silk-burgundy.jpg`
   - `public/images/templates/balai-keraton/bone-paper.jpg`
   - `public/images/templates/classic-signature-v2/cotton-vellum.webp`
   - Impact: causes 3 pre-existing Vitest failures (`baseline-contract.test.ts:233`, `p0-stability.test.ts:17,40`) and HTTP 404 console errors on `classic-burgundy` (3×) and `classic-signature` (2×) in Playwright.
2. **Missing historical reports**:
   - `docs/template-renaissance/plan-e-baseline/`, `phase-2g/`, `phase-2h/`, `phase-2i/`, and `phase-2i-r/` are not present in this workspace snapshot.
3. **Production build environment**:
   - `next build` previously hit `RPC::DEADLINE_EXCEEDED` in the shared dev-server container and is marked `BLOCKED_ENVIRONMENT`.
4. **Live Supabase staging**:
   - Unverified (`LIVE_STAGING_NOT_VERIFIED`); requires staging env vars and real test tenant.

## 2. Intentionally Deferred Work

- **Photobooth architecture redesign**: deferred per Phase 2J constraints (existing lazy modal verified with `cameraCallsOnLoad: 0`).
- **New Catch the Love game architecture / scoring rules**: deferred; only capability gating and RAF visibility lifecycle fixes were applied.
- **Unused legacy `src/templates/components/TemplateEventDetails.tsx`**: left untouched to avoid unrelated refactoring.
- **2 justified ESLint `@next/next/no-img-element` warnings**: `BuilderE2EHarness.tsx:187:19` and `PhotoWall.tsx:483:27` intentionally use `resolvePreviewImageUrl(..., 384)`.
