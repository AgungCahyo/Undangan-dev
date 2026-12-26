# Plan E — Prioritized Fix Roadmap (Risk & Multi-Template Impact Order)

> **HARD GATE (Rule 8):** Do **NOT** begin any new template design/implementation or PhotoBooth feature work until **P0, P1, and P2** stability gates are complete and verified.

## Priority 0 — User-Visible Breakage & Runtime Stability (Highest Impact)

1. **Fix Opening reduced-motion hydration mismatch (OI-02 — impacts 12/15 active templates):**
   - Inspect `src/components/Opening.tsx:86,144-152` and template-specific Opening components using `useReducedMotion()` during SSR render.
   - Defer reduced-motion branch or keep initial SSR/client attributes identical until hydration completes (preserving reduced-motion transition behavior post-mount).
   - **Exit check:** Zero hydration warnings across all 15 active templates in Playwright under `reducedMotion: "reduce"`.

2. **Recover/replace the 3 missing `balai-keraton/` assets (OI-01 — impacts `classic-burgundy` v2 + catalog previews):**
   - Obtain user-approved imagery or generate/author high-craft local assets matching the Balai Keraton palette (`pendopo-arch.jpg`, `silk-burgundy.jpg`, `bone-paper.jpg`) under `public/images/templates/balai-keraton/`.
   - Add an asset-existence test checking referenced local `/images/...` paths exist on disk (so string-only tests cannot hide missing files).
   - **Exit check:** HTTP `200` on all 3 URLs and zero `/_next/image` `400` or CSS `404` errors on `classic-burgundy`.

## Priority 1 — Verification Integrity & Clean Evidence

3. **Create a NEW universal template contract test suite (OI-05 — replaces coverage gap honestly):**
   - Write a clearly labeled new test file (e.g., `src/templates/baseline-contract.test.ts` — **never** masquerading as the lost original `phase2g-contract.test.ts`).
   - Cover all 15 active + 4 archived templates: registry lookup, canonical navigation uniqueness & targets, `resolveTemplateCapabilities()`, `normalizeEventsList()`, `resolveFeatureAdapter()` editor/preview/published guards, and local asset existence.

4. **Recapture clean Playwright visual evidence with preflight gate (OI-03):**
   - Ensure dev server is cleanly restarted and free of stale Turbopack build overlays.
   - Add a preflight check rejecting captures if Next.js error overlay exists, `navCount === 0`, HTTP status `>= 400`, or page is blank.
   - Store **new** screenshots in a fresh folder (`docs/template-renaissance/plan-e-baseline/evidence/`), leaving Phase 2H screenshots untouched.
   - **Exit check:** 15/15 active templates verified visually across mobile (`320`/`390`) and desktop (`1280`) with zero failed assets and zero hydration warnings.

5. **Verify production build (`npm run build`) (OI-04):**
   - Run `npm run build` in an environment/window without competing dev-server memory pressure (or tune/stage typecheck cleanly) so Next.js finishes both compilation and TypeScript validation.
   - **Exit check:** Exit code `0` for `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build`.

## Priority 2 — Architecture & Code Hygiene

6. **Wire `resolveTemplateCapabilities()` into runtime where appropriate (OI-06):**
   - Audit `BuilderPersonalizationStep.tsx`, `BuilderPhotosStep.tsx`, and `InvitationShell.tsx` so capability resolution goes through one consistent helper instead of scattering raw optional reads.
   - Avoid unnecessary churn in template presentation components.

7. **Clean up 3 pre-existing ESLint warnings (OI-07):**
   - Remove unused `readFileSync` in `scripts/qa-and-artifacts-the-garden.mjs:1:36`.
   - Address or intentionally document `no-img-element` warnings in `BuilderE2EHarness.tsx:187` and `PhotoWall.tsx:483`.

## Priority 3 — External Staging & Future Scope Gate

8. **Verify live Supabase staging (OI-08):**
   - Requires `.env.local` or staging environment access (not currently available in sandbox). Verify RSVP, Wishes, Catch the Love leaderboard, PhotoBooth upload, and lyrics API against real RLS/RPCs.

9. **Post-Gate Scope (Blocked Until P0–P2 Pass):**
   - New template creation.
   - PhotoBooth enhancements.
   - Reconnecting / initializing Git (only with separate explicit user approval).
