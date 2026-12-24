# Phase 2A Baseline Report

**Project:** KalaNikah Template Renaissance — Phase 2A (Foundation & Compatibility)  
**Baseline Date:** 2026-12-24  
**Reference Audit Package:** `docs/template-renaissance/` (all 14 reports reviewed and preserved untouched)

---

## 1. Repository & Git Status

- **`git status` result:** `fatal: not a git repository (or any of the parent directories): .git`
- **Impact:** No `.git` metadata directory is present in this container workspace, so dirty-tree diffs cannot be captured via `git diff`. No files outside the scoped Phase 2A surface were overwritten, reset, or discarded.
- **Unrelated Work Protection:** Existing audit reports in `docs/template-renaissance/`, legacy route/seed `src/modules/invitations/seeds/agung-tika.ts`, legacy `src/components/Opening.tsx`, Midtrans/reseller/billing code, and entitlements were left completely untouched.

---

## 2. Environment & Toolchain Snapshot

| Item | Value |
|---|---|
| Node.js | `v22.24.0` |
| npm | `10.9.9` |
| TypeScript | `5.9.3` |
| Next.js | `16.3.1` (Turbopack) |
| Shell `NODE_ENV` | `development` (important: production build requires `NODE_ENV=production`) |
| Supabase `.env.local` | **Absent** — live database verification is marked **pending** |
| Dev server | `http://127.0.0.1:3000` (HTTP 200 on `/e2e/template-compare`) |
| Playwright Chromium | `/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell` |
| Playwright suite inventory | `156 tests in 10 files` |

---

## 3. Baseline Template Registry & Selection Trace

Prior to Phase 2A edits:

- **Registry (`src/templates/registry.ts`):** Eagerly imported all 15 templates (`TEMPLATE_DESIGN_SYSTEMS`, `TEMPLATE_DESIGN_SYSTEM_LIST`, `TEMPLATE_COMPONENT_BUNDLES`). `resolveTemplateDesignSystem()` looked up `document.template.id` and **ignored `document.template.version` completely**, falling back silently to `THEME_FALLBACK_TEMPLATE_MAP` or `editorial-gold` for any unknown ID.
- **Public invitation rendering (`src/components/invitation/DocumentRenderer.tsx`):** Called `resolveTemplateDesignSystem(doc)` with no explicit error state for unknown or invalid versions.
- **Editor preview (`src/components/dashboard/builder/InvitationBuilder.tsx`, `BuilderPhotosStep.tsx`, `BuilderPersonalizationStep.tsx`):** Used `resolveTemplateDesignSystem(doc)` for active template metadata; rendered canvas via `DocumentRenderer`.
- **Template catalog preview (`src/components/templates/TemplatePreviewClient.tsx`):** Uses `resolveTemplateDesignSystem(document)` for preview shell metadata and `DocumentRenderer` for invitation canvas.
- **Dashboard template selection (`src/modules/invitations/templates-catalog.ts`, `template-options.ts`):** Reads static catalog list (`15` templates); does not filter by version status or `is_default` DB state.
- **Invitation creation (`src/modules/invitations/supabase-repository.ts:615` — `createWorkspaceInvitation`):** Queries `public.templates` for `id, active_version_id` (`lines 656–674`) and writes nullable `template_id` and `template_version_id` (`line 699`) onto `public.invitations` when DB catalog rows exist.
- **Invitation update (`src/modules/invitations/supabase-repository.ts:752` — `saveInvitationDraft`):** Saves draft JSON revision (`document.template.id` / `document.template.version`), does **not** sync relational `invitations.template_id` or `invitations.template_version_id` columns on template switch.
- **Publishing (`src/modules/invitations/supabase-repository.ts:886` — `publishInvitationDraft`):** Publishes draft JSON revision (invoked by direct publish and `src/modules/reseller/credits.ts:532`); does **not** sync relational `template_version_id` column.
- **Duplication (`src/modules/invitations/supabase-repository.ts:1306` — `duplicateWorkspaceInvitation`):** Selects and copies `template_id` and `template_version_id` directly from the source row (`lines 1314, 1357`).
- **Share/edit client flow (`/share/edit/[token]`, `/api/share/edit/[token]`):** Operates on the invitation document JSON and renders preview through `DocumentRenderer`.
- **Legacy invitation routes (`/agung-tika`, `/agung-tika/[guest]`, `/i/agung-tika`):** Continue using legacy seed `src/modules/invitations/seeds/agung-tika.ts` and `src/components/Opening.tsx`.

---

## 4. Baseline Database Schema & Migrations Snapshot

- **Highest existing migration before Phase 2A:** `045_single_personal_plan_and_split_photobooth_quota.sql`
- **Relevant migrations inspected:**
  - `016_core_tenancy_and_invitations.sql` (`line 99`): introduced nullable `invitations.template_version_id uuid`.
  - `021_templates_and_media_bucket.sql`: introduced `public.templates` (with `active_version_id uuid`, `status`), `public.template_versions` (with integer `version_number`, `document jsonb`, no semver `version_key`, no per-version `status`, no `is_default`), FK constraints (`on delete set null`), and RLS policy `template_versions_public_read_published` requiring parent `t.status = 'published'` (blocking archived template reads).
  - `023_grant_table_privileges.sql`: table grants on `public.template_versions`.
  - `034_database_audit_fixes.sql`: repeated/verified grants on `public.template_versions`.
  - `044_standardize_templates_lyrics_minigame.sql`: standardized template lyrics/minigame metadata.
  - `045_single_personal_plan_and_split_photobooth_quota.sql`: unrelated billing/photobooth quota migration.

---

## 5. Baseline Verification Commands & Results

| Command | Exit Code | Result |
|---|---|---|
| `npm run lint` | `0` | 0 errors, 3 pre-existing warnings (`scripts/qa-and-artifacts-the-garden.mjs`, `BuilderE2EHarness.tsx`, `PhotoWall.tsx`) |
| `npx tsc --noEmit` | `0` | Clean typecheck, 0 errors |
| `npm test` (Vitest) | `0` | **40 test files, 317 tests passed** |
| `npm run build` (shell `NODE_ENV=development`) | `1` | Failed prerendering `/_global-error`: `TypeError: Cannot read properties of null (reading 'useContext')` |
| `NODE_ENV=production npm run build` | `0` | Clean production build in ~15s (Next.js 16.3.1 Turbopack) |
| `PLAYWRIGHT_SKIP_SERVER=1 npx playwright test tests/e2e/templates-independence.spec.ts --project=desktop-chromium` | `1` | **3 passed, 2 pre-existing failures** (line 105 gallery lightbox dialog timeout; line 118 `/e2e/studio` `[data-inv-render-mode="editor"]` selector timeout) |

---

## 6. Baseline Artifacts Captured

- Telemetry: `docs/template-renaissance/phase-2/before-telemetry.json`
- Screenshots: `docs/template-renaissance/phase-2/screenshots/before/` (`classic-signature`, `botanical-sage`, `coastal-navy`, `the-letter`, `editorial-gold`, `the-noir`, `the-celebration` at `320×568`, `375×812`, `1440×900`)
- Baseline template client chunk size: `138b_jjojsskt.js` = `189.5 KB` (all 15 templates eager)
