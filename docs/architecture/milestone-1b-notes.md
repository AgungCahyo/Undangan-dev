# Milestone 1B — Implementation Notes

Status: **Implemented in repository; SQL migrations `016`–`020` NOT executed against production or staging** (no live Supabase credentials are present in this container).

## 1. What Was Implemented

### Incremental SQL Migrations (`supabase/migrations/`)
All migrations are idempotent where applicable and include rollback notes inside each file.

- **`016_core_tenancy_and_invitations.sql`**
  - Creates core multi-tenant tables: `profiles`, `workspaces`, `workspace_members`, `invitations` (with partial unique `is_legacy_root`), `invitation_revisions`, `guest_categories`, `invitation_events`, `invitation_assets`, `audit_logs`.
  - Adds `profiles_protect_platform_role()` trigger preventing users from self-escalating `platform_role`.
  - Adds `SECURITY DEFINER` RBAC helpers: `is_platform_admin()`, `is_workspace_member()`, `has_workspace_role()`, `owns_invitation()`.
  - Enables RLS on all 9 new tables.
- **`017_add_invitation_id_nullable.sql`**
  - Adds nullable `invitation_id` + indexes to `guest_links`, `rsvp_guests`, `wishes`, `photobooth_photos`, `rundown_items`, and `game_scores`.
  - Adds `category_key`, `qr_token`, `checked_in_at`, `checked_in_by`, `max_guests` to `guest_links`, and `event_id`/`group_label` to `rundown_items`.
- **`018_backfill_legacy_invitation_id.sql`**
  - Seeds deterministic UUIDs for the reference Agung & Ayu workspace (`00000000-0000-4000-8000-000000000001`) and invitation (`00000000-0000-4000-8000-000000000002`) once at least one owner `profiles` row exists.
  - Seeds `kudus`/`wonogiri` categories and `akad-resepsi`/`ngunduh-mantu` events, and backfills `invitation_id`, `category_key`, `qr_token`, and `group_label`.
- **`019_enforce_not_null_and_scoped_uniques.sql`**
  - Guards against any remaining `NULL` `invitation_id`, enforces `NOT NULL`, adds unique `(invitation_id, slug)` on `guest_links`, and updates `game_scores` primary key to `(invitation_id, name_key)`.
- **`020_harden_rls_and_storage_policies.sql`**
  - Drops orphaned public read/write policies on `rsvp_guests`, `guest_links`, and `wishes`.
  - Drops conflicting `photobooth_photos` INSERT policies, global `authenticated` admin policies, and duplicate `storage.objects` DELETE policies.
  - Adds consolidated `guest_links_protect_server_fields()` trigger and tenant-scoped RLS across legacy and core tenancy tables.
  - Adds `photobooth_public_read_approved` for both `anon` and `authenticated` roles.

### Auth SSR & Security Foundation
- Installed `@supabase/ssr` and `zod` (minimal targeted dependencies).
- **`src/lib/supabase/browser.ts`** — `createBrowserSupabaseClient()` returning `null` when env vars are unset.
- **`src/lib/supabase/server.ts`** — `createServerSupabaseClient()` using HTTP-only cookies (`Secure; SameSite=None; Partitioned` in production for iframe preview compatibility; `SameSite=Lax` in local dev).
- **`src/server/auth.ts`** — `getAuthenticatedUser()`, `requireUser()`, `requireWorkspaceRole()`, `requirePlatformAdmin()` verifying sessions via `supabase.auth.getUser()`.
- **`src/server/rate-limit.ts`** — Sliding-window per-instance rate limiter (`clientIp`, `checkRateLimit`, `enforceRateLimit` returning `429` + `Retry-After`). Note: upgrade to a shared store (Redis/Postgres) before scaling horizontally.
- **`src/lib/validation/public-inputs.ts`** — Zod schemas for wishes, guest links, guest view tracking, strict legacy/tenant photo path verification, and safe URL checks.
- **`src/server/admin-guard.ts`** — Added per-IP rate limiting (5 failed attempts / 15 min → `429` + `Retry-After`), constant-time compare, and one-time deprecation warning if legacy `NEXT_PUBLIC_ADMIN_PIN` fallback is used.
- **`next.config.ts`** — Added iframe-compatible security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`). Intentionally omitted `X-Frame-Options` to preserve embedded previews.

### Hardened & New API Routes (Backward Compatible)
- **`POST /api/wishes`** (new) — Rate limited (`5 / 10 min`), validated with `wishInputSchema`, always derives `status` and `is_pinned: false` server-side.
- **`GET /api/guest-profile`** (new) — Rate limited (`60 / min`), returns only `{ name, relation, personal_note, is_featured }` with `Cache-Control: private, no-store`.
- **`POST /api/guest-view`** (new) — Rate limited (`30 / min`), validates slug and wraps `record_guest_view` RPC via service role.
- **`POST /api/photobooth/submit`** — Rate limited (`10 / 10 min`), validates both legacy (`<uuid>.jpg`) and tenant (`invitations/<invUuid>/photos/<uuid>.jpg`) paths, verifies object existence in Storage, and maps unique conflicts (`23505`) to `409`.
- **`GET /api/events`** — Rate limited (`60 / min`).
- **`POST /api/rsvp`** — Rate limited (`10 / 10 min`).
- **`GET/POST /api/game-scores`** — Rate limited (`60 / min` read, `20 / 10 min` write).
- **`POST/PATCH /api/admin/guest-links`** — Validates bulk create items and personalization updates via shared Zod schemas.
- **`src/lib/wishes-service.ts`** & **`src/lib/guest-link-service.ts`** — Switched `saveWish`, `fetchGuestLinkBySlug`, and `recordGuestView` from direct anon DB/RPC calls to the new server routes. `fetchWishes` continues reading `approved` rows via anon RLS.

## 2. Staging Rollout Order (Critical)
Do **not** apply `020` before deploying the updated application code, or public wish submission, guest personalization, and view tracking will stop working.

1. Run the read-only live discovery queries from `docs/architecture/live-database-baseline.md` on staging/production first (confirm exact SQL types for `wishes.id`, `rsvp_guests.id`, `guest_links.id`, and inspect `record_guest_view()`).
2. Create the initial owner account in Supabase Auth so `profiles` has at least one row.
3. Apply migrations **`016` → `017` → `018`** on staging and verify row counts match pre-migration counts with zero orphaned `NULL` rows.
4. **Deploy the updated Next.js application** (containing `/api/wishes`, `/api/guest-profile`, `/api/guest-view`, hardened `/api/photobooth/submit`, etc.).
5. Smoke-test `/`, `/[guest]`, `/admin`, `/booth`, `/photowall`, and `/calendar.ics` against staging.
6. Apply migration **`019`** (NOT NULL + scoped uniques) and verify.
7. Apply migration **`020`** (RLS + Storage hardening) **before** enabling public customer registration in Supabase Auth.
8. Run the staging Playwright suite in `tests/e2e/tenant-isolation.spec.ts` with two test accounts (`STAGING_BASE_URL` + tenant creds) to confirm zero cross-tenant leaks.

## 3. Open External Prerequisites Before Phase 2
- **Live DB snapshot:** Export base migrations `001`–`003`, `record_guest_view()`, and active column-level grants from Supabase so `016`–`020` match live column types 1:1.
- **Missing legacy assets:** Recover `/images/tanpabg/{cover,groom,bride,1,2,3}.png` from the original host or confirm replacement artwork; also replace SVG-disguised `public/og-image.jpg` and verify commercial licensing for `SymphonieCalligraphyDEMO-Regular.otf`.
- **Shared rate-limit store:** Plan Redis/Upstash or Postgres-backed limiter before multi-instance production launch.
- **Next milestone (Phase 2):** Define versioned `InvitationDocumentV1` schema, decouple hardcoded Agung & Ayu copy from components, and remove global `<ThemeSwitcher />` before building the template renderer and visual editor.
