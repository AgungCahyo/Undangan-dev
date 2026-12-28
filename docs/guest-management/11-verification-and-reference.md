# Verification Results & Remaining Blockers

- **Timestamp (UTC):** `2026-12-28T09:36:05Z`
- **Workspace:** `/app/applet` (unverified non-Git workspace)

## Executed Checks (Post-Restore)

| Check | Command | Exit Code | Result |
| --- | --- | --- | --- |
| TypeScript | `npx --no-install tsc --noEmit` | `0` | Clean (no errors) |
| ESLint (all 19 Guest Management files) | `npx --no-install eslint <19 files>` | `0` | 0 errors, 0 warnings |
| Unit Tests | `npx --no-install vitest run src/modules/guests src/lib/guest-management.test.ts src/modules/reseller` | `0` | **7/7 files passed, 65/65 tests passed** |

> Expected stderr during mocked reseller tests: `Missing Supabase credentials. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local`.

## Not Executed / Environment Blockers

- **Live Supabase database & migration `047_unified_guest_management.sql`:** Credentials unavailable; migration `047` has **not** been executed on live Supabase. Extended fields (`phone`, `companion_allowance`, `share_state`, `copied_at`, `shared_at`, `attended_at`, `guest_message_template`, `rsvp_settings`) gracefully fall back with a clear migration-047 message when absent.
- **Full Next.js production build (`npm run build`):** Intentionally not re-run via `run_command` because an earlier run hung on Next.js's built-in TypeScript step and hit the 15-minute container timeout, triggering a sandbox reset.
- **Playwright Chromium browser verification:** Binary unavailable in container.
- **Live Midtrans / WhatsApp delivery webhooks:** Unavailable. Sharing remains strictly manual (`wa.me` + honest `not_shared` / `copied` / `marked_shared` states; no automated WhatsApp delivery claims).
- **Direct `.xlsx` import:** Not added to avoid unnecessary dependencies; users save Excel sheets as **CSV UTF-8** (`,` or `;` auto-detected).
- **Authoritative Git provenance:** `/app/applet` has no `.git` directory; production readiness cannot be claimed from this workspace alone.
- **Pre-reset `/tmp` backup tarball:** Wiped when the container reset.

## Route & API Surface Summary

| Endpoint | Role / Auth | Notes |
| --- | --- | --- |
| `GET/POST/PATCH/DELETE /api/dashboard/invitations/[id]/guests` | Owner/Editor/Moderator (per method) | Thin controller delegating to `src/modules/guests/service.ts` |
| `GET/DELETE /api/dashboard/invitations/[id]/rsvp` | Owner/Editor/Moderator (per method) | Thin controller delegating to `service.ts` |
| `GET/PATCH /api/dashboard/invitations/[id]/guest-settings` | Owner/Editor | `messageTemplate` + `rsvpSettings` |
| `GET/POST/PATCH/DELETE /api/share/edit/[token]/guests` | Token + granular scope | Strips RSVP data without `rsvp_read`; `private, no-store`, `noindex, nofollow` |
| `GET /api/share/edit/[token]/rsvp` | Token + `rsvp_read` | Read-only RSVP summary & responses |
| `GET/PATCH /api/share/edit/[token]/guest-settings` | Token + `message_edit` | `PATCH` restricted to `messageTemplate` only |
| `POST /api/business/edit-links` | Reseller workspace owner | Accepts optional `scopes[]`, backward-compatible with `allowMedia` |
| `POST /api/admin/guest-links` | Platform admin | Derives encoded `slug` from `name` when omitted |
| `POST /api/guest-view` | Public guest link | Requires verified `accessToken` to increment open counters |
| `POST /api/rsvp` | Public guest link | Enforces `rsvp_settings` + `companion_allowance` with pre-047 fallback |

## Permission Matrix (`/share/edit/[token]`)

| Scope | Effect |
| --- | --- |
| `content` | Edit couple, parents, event schedule, venue, quotes |
| `media` | Upload cover, couple photos, and gallery photos (max 5 MB) |
| `guests_read` | View guest list (auto-implied by any other `guests_*` scope) |
| `guests_write` | Add and edit guest entries |
| `guests_delete` | Delete guest entries |
| `guests_import_export` | Import CSV and export guest CSV |
| `guests_share` | Copy links, open manual `wa.me`, mark shared |
| `rsvp_read` | Read-only RSVP summary and responses |
| `message_edit` | Edit invitation message template (never RSVP settings) |

> Reseller points, pricing, billing, publishing, and other clients' invitations are never exposed on `/share/edit/[token]`.
