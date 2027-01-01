# Phase 2J — J9: Automated Test Results

## 1. TypeScript

- Command: `timeout 90 npx tsc --noEmit`
- Result: **EXIT 0 — 0 errors**.

## 2. ESLint

- Command: `timeout 120 npm run lint`
- Result: **EXIT 0 — 0 errors, 2 warnings** (reduced from 3).

## 3. Vitest Unit & Contract Suite

- Command: `timeout 120 npx vitest run`
- Duration: 25.24s
- **Test files**: 44 passed, 2 failed (**46 total**, up from 45 baseline).
- **Tests**: 362 passed, 3 failed (**365 total**, up from 358 baseline).
- **New suite**: `src/templates/phase2j-runtime.test.ts` — **7/7 passing**:
  1. Never escalates an explicit unknown `templateVersion` to default version.
  2. Separates `supported`, `enabled`, `entitled`, `modeAvailable`, `runtimeAvailable`, `visible`, `interactive` + `lyrics` aligned with `env.hasAudioAsset`.
  3. Confirms `DocumentRenderer` resolves capabilities and normalized runtime data once and `InvitationShell` / `FloatingBarNav` consume them (including `preserveLegacyArchivedBar` and focus return).
  4. Preserves archived v1 `floatingBar: false` capability distinction vs active v2 `true`.
  5. Filters navigation items by capabilities and deduplicates duplicate `id` and `targetId`.
  6. Normalizes 0, 1, 2, 3, and 6 events deterministically without synthetic preview fallback.
  7. Verifies editor/preview adapters cause zero side effects and published adapter delegates handler calls.

## 4. Pre-Existing Failing Tests (Not Masked or Weakened)

All 3 failures stem from the missing `public/images/templates/balai-keraton/` directory in this workspace snapshot:

1. `src/templates/baseline-contract.test.ts:233` — `STARTER_TEMPLATE_OPTIONS[classic-burgundy]` missing `/images/templates/balai-keraton/pendopo-arch.jpg`.
2. `src/templates/p0-stability.test.ts:17` — `public/images/templates/balai-keraton/pendopo-arch.jpg` does not exist on disk.
3. `src/templates/p0-stability.test.ts:40` — `src/templates/classic-burgundy-v2/components/BalaiOpening.tsx` references missing `/images/templates/balai-keraton/pendopo-arch.jpg`.

*(Note: `baseline-contract.test.ts` and `p0-stability.test.ts` were intentionally kept intact and NOT modified to fake passes.)*
