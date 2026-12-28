# 26 — Remaining Blockers & Follow-Ups

## 1. Pre-Existing Failing Vitest Unit Tests (4 tests in 3 files)
These failures existed in the baseline prior to this UI/UX renaissance and remain intentionally untouched to avoid fabricating assets or mutating template/billing test contracts:
1. `src/templates/baseline-contract.test.ts` — `STARTER_TEMPLATE_OPTIONS[classic-burgundy]` references missing `/images/templates/balai-keraton/pendopo-arch.jpg`.
2. `src/templates/p0-stability.test.ts` — `public/images/templates/balai-keraton/pendopo-arch.jpg` must exist on disk.
3. `src/templates/p0-stability.test.ts` — `src/templates/classic-burgundy-v2/components/BalaiOpening.tsx` references missing `/images/templates/balai-keraton/pendopo-arch.jpg`.
4. `src/modules/billing/legacy-cleanup.test.ts` — expects literal string `'Add-on Opsional'` inside `BuilderPersonalizationStep.tsx`.

## 2. Environment & Verification Limits
- **Non-Git Workspace**: `.git` is not present; authoritative commit history and automated `git diff` rollback snapshots are unavailable.
- **`next build` Timeout on Embedded TypeScript Phase**: `next build` compiled successfully via Turbopack in `26.8s`, emitted a warning about a non-standard `NODE_ENV`, and timed out during its internal `Running TypeScript ...` phase. Run `NODE_ENV=production npm run build` in a normal CI runner to confirm final production bundle output.
- **No Live Services Verified**: Live Supabase database operations (migrations, RLS, storage uploads), Midtrans sandbox payments/webhooks, and delegated client tokens were not executed.
- **No Headless Browser Screenshot Run**: Visual regression screenshots and live keyboard/screen-reader checks remain pending.

## 3. Recommended Next Follow-Ups (Outside This Safe Pass)
- Resolve the missing `balai-keraton/pendopo-arch.jpg` asset or template reference, and reconcile the `'Add-on Opsional'` wording expectation in `legacy-cleanup.test.ts`.
- Audit and scope root Google Fonts loading so template-only fonts do not slow down platform pages.
- Optionally scrub remaining `migrasi [0-9]` / `Supabase` wording inside internal `platform-admin/*` views and API fallback messages when preparing operator docs.
- Run Playwright E2E and visual checks on desktop (`1440px`) and mobile (`390px`) against a staging Supabase + Midtrans sandbox environment.
