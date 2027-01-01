# Phase 2A Executive Summary — KalaNikah Template Renaissance

**Status:** **COMPLETE** (foundation & compatibility phase — STOP before Balai Keraton v2)  
**Readiness Verdict for `classic-burgundy` v2 ("Balai Keraton"):** **Technically safe to begin in the codebase** *(staging verification of migration `046` required before production rollout of v2)*.

---

## 1. Exact Changed & Created Files

### Surgical Fixes
- `src/templates/classic-signature/components/SignatureOpening.tsx`
- `src/templates/botanical-sage/components/BotanicalOpening.tsx`
- `src/templates/coastal-navy/components/CoastalOpening.tsx`
- `src/templates/the-letter/components/LetterOpening.tsx`

### Template Copy & Schema Leakage
- `src/templates/shared/default-copy.ts` *(created)*
- `src/templates/shared/hooks.tsx`
- `src/modules/invitations/schema.ts`
- `src/modules/invitations/starter.ts`
- `src/modules/invitations/seeds/nadia-dimas.ts`

### Versioned Template Foundation
- `src/templates/types.ts`
- `src/templates/registry.ts`
- `src/components/invitation/DocumentRenderer.tsx`
- `supabase/migrations/046_template_version_semver_and_pinning.sql` *(created)*

### Catalog Integrity
- `src/modules/invitations/templates-catalog.ts`
- `src/modules/invitations/template-options.ts`
- `src/templates/rose-terracotta/template.config.ts`
- `src/templates/rose-terracotta/components/RoseOpening.tsx`
- `src/templates/coastal-navy/template.config.ts`
- `tests/e2e/templates-independence.spec.ts`
- `tests/e2e/floating-elements.spec.ts`
- `tests/e2e/templates-comprehensive.spec.ts`

### Tests & Deliverables
- `src/templates/phase2-foundation.test.ts` *(created — 14 new unit tests)*
- `docs/template-renaissance/phase-2/*` (all 10 Markdown reports + `before-telemetry.json`, `after-telemetry.json`, `screenshots/before/*`, `screenshots/after/*`)

---

## 2. Intentionally NOT Changed

- No new template created; `classic-burgundy` v1 remains frozen (`1.0.0`) and untouched.
- No npm dependencies added.
- No speculative commercial tiering or final 6-category taxonomy filtering implemented.
- No template slugs hard-deleted or archived in production.
- No changes to Midtrans, reseller points, billing, packages, or invitation entitlements.
- No wholesale catalog, eager registry, or global font refactor performed (measured and proposed in `REGISTRY_AND_FONT_MEASUREMENTS.md`).
- Legacy `src/modules/invitations/seeds/agung-tika.ts` and `src/components/Opening.tsx` preserved intact.
- `"THE CELEBRATION OF"` in `nadia-dimas.ts` preserved (classified as document content; asserted by `tests/e2e/smoke.spec.ts:65`).
- Original 14 audit reports under `docs/template-renaissance/` preserved untouched.

---

## 3. Commands Executed & Outcomes

- `git status` → `fatal: not a git repository` (no `.git` directory in container)
- `npm run lint` → Exit `0` (0 errors, 3 pre-existing warnings)
- `npx tsc --noEmit` → Exit `0`
- `npm test` → Exit `0` (**41/41 files, 331/331 tests passed**)
- `npm run build` (shell `NODE_ENV=development`) → Exit `1` (baseline Next.js 16 dev-env prerender error on `/_global-error`)
- `NODE_ENV=production npm run build` → Exit `0` (Next.js 16.3.1 Turbopack; `5.8s` compile, `36.3s` TS, `15/15` static pages)
- `PLAYWRIGHT_SKIP_SERVER=1 npx playwright test tests/e2e/templates-independence.spec.ts --project=desktop-chromium` → baseline 3 passed / 2 pre-existing failures (line 105 lightbox, line 118 `/e2e/studio`)
- Playwright screenshot/telemetry sweeps on `/e2e/template-compare` (`before` + `after`) → Exit `0`

---

## 4. Compatibility Decisions & Assumptions

- **`resolveTemplateDesignSystem()`** stays backward-compatible for `templates.test.ts:160–165`, while **`DocumentRenderer`** uses strict **`resolveTemplateVersion()`** for editor/preview/public parity and explicit safe failure.
- **`duplicateInvitationTemplateRef()`** preserves the source invitation's exact pinned `(id, version)` until the user intentionally switches templates.
- **Custom user `cover.openHint`** values are always preserved verbatim by `resolveTemplateOpenHint()`.
- **Assumption:** Live staging Supabase matches repo migrations `001–045` prior to applying `046`.

---

## 5. Blockers & Unresolved Issues

- **Live Supabase verification pending:** `.env.local` credentials are absent; migration `046` SQL & RLS policy are validated structurally only.
- **DB column sync gap:** `saveInvitationDraft` and `publishInvitationDraft` do not yet sync relational `invitations.template_id` / `invitations.template_version_id` on template switch (runtime JSON pinning already works across editor/public).
- **Pre-existing Playwright failures (2):** `templates-independence.spec.ts` line 105 (gallery lightbox dialog timeout) and line 118 (`/e2e/studio` selector timeout) remain untouched as out of scope.
- **Minor compact-height polish:** On ultra-short `320×568`, `coastal-navy` CTA sits below the `568px` fold (`677px`, scrollable, zero horizontal overflow). `375×812`, `768×1024`, and `1440×900` fit cleanly inside the frame.
- **No `.git` metadata:** File change tracking relies on this report rather than `git diff`.

---

## 6. Rollback Summary

- Runtime code reverts cleanly by restoring modified files listed in Section 1.
- Version default rollback requires only pointing `DEFAULT_TEMPLATE_VERSIONS[slug]` back to `"1.0.0"` — existing pinned invitations remain renderable.
- Database rollback SQL for `046` is documented verbatim in `MIGRATION_AND_ROLLBACK.md`.

---

## 7. Next Phase — Concise Phase 2B Plan (Balai Keraton / `classic-burgundy` v2)

1. Apply and verify migration `046` in staging Supabase using the pre/post SQL in `MIGRATION_AND_ROLLBACK.md`, and sync `invitations.template_version_id` in `saveInvitationDraft` / `publishInvitationDraft`.
2. Register `classic-burgundy@1.0.0` as `versionStatus: "archived"` (still renderable for all pinned invitations) and add `classic-burgundy@2.0.0` ("Balai Keraton") alongside it in `TEMPLATE_VERSION_ENTRIES` and set it as default.
3. Wire `getCatalogVisibleTemplates()` into dashboard/catalog pickers so users see only `classic-burgundy@2.0.0` while existing v1 links remain untouched, then verify side-by-side v1/v2 coexistence on staging before considering Phase 2C (dynamic imports & route-scoped fonts).
