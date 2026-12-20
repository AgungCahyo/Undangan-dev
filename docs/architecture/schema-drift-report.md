# Schema Drift & Consistency Report

**Date:** 2026-12-19  
**Comparison Scope:** Repository migrations (`004`–`015`), `supabase/snapshots/pg_policies.json` (identical to root `table.json`), older audit reports (`AUDIT-FULL-CODEBASE-2026-11.md`), and live application code (`app/`, `src/`).  
**Note:** Live production introspection was unavailable in this environment (no DB credentials). All items marked **NEEDS LIVE VERIFICATION** must be confirmed using the SQL script in `live-database-baseline.md`.

---

## 1. Confirmed Drift & Contradictions

| ID | Area | Drift / Mismatch Description | Evidence | Risk |
| --- | --- | --- | --- | --- |
| **DRIFT-01** | Missing baseline migrations | `001`–`003` do not exist in `supabase/migrations/`. Fresh DB setup cannot reproduce `wishes`, `rsvp_guests`, `guest_links`, `photobooth_photos`, `storage.buckets`, or `record_guest_view()`. | `find supabase/migrations` lists `004`–`015` only. | **HIGH** — Blocks reproducible staging DB & safe multi-tenant migration testing. |
| **DRIFT-02** | Stale audit doc vs current code (`guest_links` & `rsvp_guests` writes) | `AUDIT-FULL-CODEBASE-2026-11.md` states `upsertGuestLinks`, `updateGuestLinkDetails`, `fetchRSVPResponses`, and `getRSVPStats` use the **anon key** directly. **Current source code** already routes all four through PIN-protected `/api/admin/*` (service role). Thus the public RLS policies in `pg_policies.json` are **orphaned/stale**, not required by the app. | `src/lib/guest-link-service.ts:24-46,82-93`, `src/lib/rsvp-service.ts:44-73`, `pg_policies.json:90-129`. | **CRITICAL (Security)** — Unnecessarily leaves PII & guest lists exposed to anon key. |
| **DRIFT-03** | Conflicting `photobooth_photos` INSERT policies | Snapshot contains **both** `"Guests can insert pending photos"` (`status = 'pending'`) AND legacy `"photobooth guests can insert with consent"` (`status = 'approved'`). Migration `007` only dropped `"Guests can insert consented photos"` (wrong policy name!). | `007_photobooth_pending_insert.sql:8`, `pg_policies.json:19-25,59-65`. | **HIGH** — Anon clients can bypass moderation by inserting `status = 'approved'`. |
| **DRIFT-04** | Duplicate `storage.objects` DELETE policies | Snapshot shows two nearly identical policies: `"photobooth admin delete files"` and `"photobooth admin deletes files"` — both granting any `authenticated` user DELETE across the whole `photobooth` bucket. | `pg_policies.json:67-81`. | **CRITICAL (Multi-tenant)** — Must both be dropped before enabling Auth signup. |
| **DRIFT-05** | Missing `authenticated` read for approved photos | `"photobooth public reads approved"` applies to `{anon}` only, while `"photobooth admin reads all"` applies to `{authenticated}` with `qual: true`. When multi-tenant RLS replaces `"admin reads all"`, logged-in customers visiting *another* couple's `/photowall` won't see approved photos unless the public policy includes `{anon, authenticated}`. | `pg_policies.json:43-57`. | **MEDIUM** — Functional regression risk on PhotoWall after RLS hardening. |
| **DRIFT-06** | Duplicate snapshot file at root | `/table.json` is byte-for-byte identical to `/supabase/snapshots/pg_policies.json`. | `diff -q` returned identical. | **LOW** — Maintenance confusion; canonical copy should live only in `supabase/snapshots/`. |
| **DRIFT-07** | Order-sensitive trigger redefinition | `guest_links_protect_category()` is redefined in 4 separate migrations (`009`, `010`, `011`, `013`). Running an older migration after `013` silently removes protection for `side`, `phone`, `wa_*`, and `access_token`! Name also misleads (it protects 8 columns, not just `category`). | `009:32`, `010:44`, `011:25`, `013:21`. | **HIGH** — Re-running scripts out of order silently introduces privilege escalation. |
| **DRIFT-08** | Migration `010` column-grant maintenance hazard | Migration `010` revokes table `SELECT` on `guest_links` and grants per-column `SELECT` excluding `access_token`. Future `ALTER TABLE guest_links ADD COLUMN ...` columns are invisible to `anon` unless explicitly granted (good default for private fields, easy to forget for public ones). Also **needs live verification** that `010` was actually executed after `011` or vice versa (if `010` ran *after* `011`/`013`, `phone`, `wa_*`, and `side` would have been mistakenly GRANTED to `anon`!). | `010_guest_link_access_token.sql:27-40`. | **CRITICAL** — Run query #4 in `live-database-baseline.md` to confirm `phone`, `wa_message`, `wa_status`, `side`, and `access_token` are NOT granted to `anon`. |
| **DRIFT-09** | `wishes` moderation enforced client-side only | `pg_policies.json` allows public `SELECT` with `qual: true`. Only the frontend query adds `.eq("status", "approved")`. | `pg_policies.json:2-9`, `src/lib/wishes-service.ts:65`. | **HIGH** — Hidden/pending wishes leak via direct anon REST calls. |
| **DRIFT-10** | `rundown_items` migration `014` vs `015` | `014` was updated to already include `side`, making `015` a no-op for fresh installs, while older production DBs required `015`. | `014_rundown_items.sql:12`, `015_rundown_item_side.sql:3`. | **LOW** — Both are idempotent (`if not exists`). |

---

## 2. Type & Constraint Alignment Checks (Code vs Schema)

| Table / Field | TypeScript Type | SQL Schema / Check | Status / Mismatch |
| --- | --- | --- | --- |
| `wishes.id` | `number \| string` (`api/admin/wishes/route.ts:6`), `number` (`WishRecord`) | Unverified (`001`–`003` missing) | **NEEDS LIVE VERIFICATION** (assume `bigint` or `serial`, not `uuid`). |
| `guest_links.id` | `number` (`src/types/guest.ts:8`) | Unverified (`001`–`003` missing) | **NEEDS LIVE VERIFICATION**. |
| `rsvp_guests.guest_count` | `string` in form, validated `1..20` integer in `api/rsvp/route.ts:36`, UI only offers `1..5` (`RSVP.tsx:246`) | Unverified (`001`–`003` missing) | Minor UI/API max divergence (`5` vs `20`). |
| `photobooth_photos.id` | `string` (UUID v1–8 regex in `api/photobooth/submit/route.ts:15`) | Unverified (`uuid` likely) | Verify `storage.objects` regex `^[0-9a-f-]{36}\.jpg$` matches exact path convention. |
| `photobooth_photos.status` | `ModerationStatus` (`"pending"\|"approved"\|"hidden"`) | Migration `006` notes default may still be `'approved'` | **NEEDS LIVE VERIFICATION**. |
| `game_scores.score` | `0..MAX_SCORE` (`catch-love.ts`), step of `5` | `check (score between 0 and 2000)` (`012_game_scores.sql:12`) | **Verify `MAX_SCORE <= 2000`** so valid high scores don't hit DB check constraint. |
| `guest_links.access_token` | 16 hex chars (`SEGMENT_RE = /^(.+)~([0-9a-f]{16})$/i`) | `substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)` | Consistent (64 bits entropy — adequate for link hiding; consider 32 hex chars for new multi-tenant `qr_token`). |
| `guest_links.wa_status` | `"pending"\|"sending"\|"sent"\|"failed"` | `check (wa_status in ('pending','sending','sent','failed'))` (`011`) | Consistent. |
| `guest_links.category` | `"kudus"\|"wonogiri"` | `check (category in ('kudus','wonogiri'))` (`009`) | Must be replaced by dynamic `guest_categories` FK in multi-tenant schema. |
| `rundown_items.side` | `"groom"\|"bride"` | `check (side in ('groom','bride'))` (`014`/`015`) | Consistent today; generalize in Phase 2/3. |
| `app_settings` | `boolean` JSON value | `jsonb not null` (`008`) | Consistent; tenant settings move to `invitations.settings`. |
| `wishes.message` / `name` | `NAME_MAX = 60`, `MESSAGE_MAX = 300` (client only) | No DB check verified | No server-side enforcement since inserts go directly from anon browser! |

---

## 3. Recommended Baseline Reconciliation (Before Milestone 1B)

1. Run the discovery script in `docs/architecture/live-database-baseline.md`.
2. Commit the verified live baseline as `supabase/migrations/000_live_baseline_snapshot.sql` (marked `-- REFERENCE ONLY: do not replay on production`).
3. Verify `MAX_SCORE` vs `game_scores_score_check` (`<= 2000`).
4. Confirm exact column grants on `guest_links` (DRIFT-08).
5. Remove duplicate root `/table.json` during cleanup (or keep documented) once snapshot is verified.
