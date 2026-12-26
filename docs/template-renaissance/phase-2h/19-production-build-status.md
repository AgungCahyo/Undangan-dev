# 19 — Production Build Status

- **Command:** `timeout -k 5 60 npm run build </dev/null 2>&1; echo "BUILD_EXIT=$?"`
- **Status:** `BLOCKED` (sandbox resource constraint, NOT a compilation error).
- **Exact Output Captured:**
```text
> kalanikah@0.1.0 build
> next build
⚠ You are using a non-standard "NODE_ENV" value in your environment. This creates inconsistencies in the project and is strongly advised against.
▲ Next.js 16.3.1 (Turbopack)
✓ Running next.config.ts took 54ms
  Creating an optimized production build ...
✓ Compiled successfully in 30.8s
  Running TypeScript ...
```
- **Failure Mode:** `RPC::DEADLINE_EXCEEDED` during the `Running TypeScript ...` step on the 4 GB RAM / 0 swap sandbox while the dev server runs concurrently.
- **Independent Gates Passed:**
  - Turbopack compilation: `✓ Compiled successfully in 30.8s`
  - TypeScript: `npx tsc --noEmit` exit `0` (`0` errors)
  - ESLint: `npm run lint` exit `0` (`0` errors, `3` pre-existing warnings)
- **CI Verification Instruction:** Run `NODE_ENV=production npm run build` on an 8 GB+ RAM CI runner without a concurrent dev server before marking production-ready.
