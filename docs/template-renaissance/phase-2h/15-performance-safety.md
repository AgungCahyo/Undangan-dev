# 15 — Performance Safety

- **Lazy boundary improved (Phase 2H):** `src/components/PhotoBooth.tsx` now loads `PhotoBoothModal` dynamically via `next/dynamic(..., { ssr: false })` instead of eagerly bundling camera/canvas code on every invitation route.
- **No heavy dependencies added:** Zero new npm packages installed.
- **Eager template registry (known limitation):** `src/templates/registry.ts` still statically imports all 19 template versions. Per-route bundle savings are **not** claimed because `npm run build` stalled in `Running TypeScript ...` inside the 4 GB RAM sandbox.
- **Event normalization overhead:** `useResolvedEvents()` memoizes `normalizeEventsList()` inside `useMemo`.
- **Verified timings:**
  - Turbopack compile inside `next build`: `✓ Compiled successfully in 30.8s`
  - `npx tsc --noEmit`: exit `0` (~`7s` warm)
  - `npm test` (`43` files / `348` tests): `26.42s`
