# 23 — Next Actions (Recommended Phase 2I)

1. **Restore `public/images/templates/balai-keraton/` assets** (`pendopo-arch.jpg`, `silk-burgundy.jpg`, `bone-paper.jpg`) to eliminate the only broken images across all 15 active templates.
2. **Fix the Opening `reducedMotion` hydration warning** inside `<AnimatePresence>` so all 15 templates run with `0` console warnings/errors under `reducedMotion: "reduce"`.
3. **Run `NODE_ENV=production npm run build` in CI (8 GB+ RAM)** to complete the production build gate and capture real per-route JS bundle sizes.
4. **Execute live staging Supabase E2E verification** for RSVP, Wishes, PhotoBooth uploads, PhotoWall live feed, and tenant isolation.
5. **Benchmark dynamic lazy loading** for `src/templates/registry.ts` once CI route-chunk baselines are recorded.
6. **Optional:** Clean up the 3 pre-existing ESLint warnings (`qa-and-artifacts-the-garden.mjs`, `BuilderE2EHarness.tsx`, `PhotoWall.tsx`).
