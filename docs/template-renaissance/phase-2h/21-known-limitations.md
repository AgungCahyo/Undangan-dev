# 21 — Known Limitations

1. **Missing `balai-keraton/` image directory (`classic-burgundy@2.0.0`):** `pendopo-arch.jpg`, `silk-burgundy.jpg`, and `bone-paper.jpg` return HTTP 400/404.
2. **Production build (`npm run build`):** Compiles in `30.8s` via Turbopack but stalls in `Running TypeScript ...` on the 4 GB RAM sandbox (`BLOCKED`).
3. **Live Supabase verification:** Absent `.env.local` means real DB writes/reads, PhotoWall feed, and real-time updates remain `NOT VERIFIED`.
4. **Dev-mode React hydration warning:** Triggered inside Opening `<AnimatePresence mode="wait">` when `reducedMotion: "reduce"` is active on several templates.
5. **Eager template registry imports:** `src/templates/registry.ts` statically imports all 19 template versions; dynamic lazy loading requires CI bundle benchmarks first.
6. **3 pre-existing ESLint warnings:** `scripts/qa-and-artifacts-the-garden.mjs`, `src/components/e2e/BuilderE2EHarness.tsx`, and `src/components/photobooth/PhotoWall.tsx`.
7. **Git unavailable in sandbox:** `fatal: not a git repository` — baseline snapshots rely on workspace file inspection.
