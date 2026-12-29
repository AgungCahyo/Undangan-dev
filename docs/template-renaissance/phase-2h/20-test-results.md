# 20 — Test Results (Phase 2H)

All heavy commands were executed **sequentially** to avoid container OOM.

| Command | Result | Duration | Status |
|---|---|---|---|
| `npx vitest run src/templates/phase2h-rollout.test.ts` | `7/7` passed | `6.53s` | `PASS` |
| `npx tsc --noEmit` | Exit `0`, `0` errors | ~`7s` (warm) | `PASS` |
| `npm run lint` | Exit `0`, `0` errors, `3` pre-existing warnings | ~`59s` | `PASS` |
| `npm test` | `43/43` files, `348/348` tests passed | `26.42s` | `PASS` |
| Playwright Batch 1 (`390x844`, 8 templates + RSVP/Wishes sim) | HTTP `200`, `missingIds: []`, `overflowX: false`, sim guards `PASS` | ~`43s` | `PASS` (note: `classic-burgundy` 3 missing assets; dev hydration warning) |
| Playwright Batch 2 (`390x844`, 7 templates) | HTTP `200`, `navCount: 12`, `dupTargets: 0`, `missingIds: []`, `overflowX: false`, `brokenImgs: []` | ~`26s` | `PASS` |
| Playwright Batch 3 (`320x568` + `360/768/1280/1440` matrix) | All `navCount: 12`, `dupTargets: 0`, `overflowX: false` | ~`42s` | `PASS` |
| `npm run build` | `✓ Compiled successfully in 30.8s`; stalled at `Running TypeScript ...` | RPC timeout | `BLOCKED` |
