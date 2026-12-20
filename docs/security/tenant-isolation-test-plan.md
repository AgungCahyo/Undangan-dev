# Tenant Isolation & Security Regression Test Plan

**Date:** 2026-12-19  
**Test Frameworks:**
- **Vitest** (`npm test`) — preserved untouched (61/61 unit tests passing).
- **Playwright** (`npm run test:e2e`) — added in Milestone 1A (`playwright.config.ts`, `tests/e2e/`).

**Safety Rule:** **Never** execute destructive or RLS-probing write tests against production Supabase. Always run `tests/e2e/tenant-isolation.spec.ts` against a dedicated **staging** Supabase project.

---

## 1. Test Environment Setup

| Suite | File | Env Required | Purpose |
| --- | --- | --- | --- |
| Route smoke tests | `tests/e2e/smoke.spec.ts` | Running app (`PLAYWRIGHT_BASE_URL` or auto-started `npm run dev`) | Verifies `/`, `/[guest]`, malformed URL encoding, `/admin`, `/booth`, `/photowall` (`noindex`). Runs on Desktop Chrome + Pixel 7. |
| API contract tests | `tests/e2e/api-contracts.spec.ts` | Running app | Verifies `/api/events` fail-closed behavior, `/calendar.ics` headers/body, `/api/admin/*` fail-closed auth, `/api/rsvp`, `/api/photobooth/submit`, `/api/game-scores` input rejection. |
| Anon RLS regression | `tests/e2e/tenant-isolation.spec.ts` | `TEST_SUPABASE_URL`, `TEST_SUPABASE_ANON_KEY` (staging) | Verifies anon key cannot dump `rsvp_guests`, `guest_links` secrets, hidden `wishes`, or self-approve photos. |
| Cross-tenant isolation | `tests/e2e/tenant-isolation.spec.ts` | Above + `TEST_TENANT_A_JWT`, `TEST_TENANT_B_JWT`, `TEST_TENANT_B_INVITATION_ID` (staging) | Verifies authenticated Tenant A cannot read/modify/delete Tenant B data or Storage objects. |

### Staging Fixture Requirements (for Milestone 1B+)
1. Two non-admin test users in Supabase Auth: `tenant-a@test.local` and `tenant-b@test.local`.
2. Two separate workspaces & invitations: `invA` (owned by Tenant A, published) and `invB` (owned by Tenant B, draft + published variant).
3. One `viewer` member and one `moderator` member inside Workspace A (for RBAC escalation tests).
4. Seeded rows under `invB`:
   - 1 `rsvp_guests` row
   - 1 `guest_links` row with `access_token`, `phone`, `category = 'wonogiri'`
   - 1 `wishes` row with `status = 'hidden'`, 1 with `status = 'approved'`
   - 1 `photobooth_photos` row with `status = 'pending'`, 1 with `status = 'approved'`
   - 1 `rundown_items` row
   - 1 `invitation_events` restricted row (`ngunduh-mantu`)
   - 1 Storage object at `invitations/{invB}/photos/{uuid}.jpg`

---

## 2. Regression Test Matrix

### A. Anonymous / Unauthenticated Access (`anon`)

| ID | Scenario | Expected Result | Automated? |
| --- | --- | --- | --- |
| **SEC-A01** | `GET /rest/v1/rsvp_guests?select=*` | `401`/`403` or `[]` (zero rows leaked) | Yes (`tenant-isolation.spec.ts`) |
| **SEC-A02** | `GET /rest/v1/guest_links?select=slug,access_token,phone` | `401`/`403` (column denied) | Yes (`tenant-isolation.spec.ts`) |
| **SEC-A03** | `POST /rest/v1/guest_links` / `PATCH /rest/v1/guest_links` | `401`/`403` (writes blocked) | Planned (1B) |
| **SEC-A04** | `GET /rest/v1/wishes?status=in.(pending,hidden)` | `401`/`403` or `[]` | Yes (`tenant-isolation.spec.ts`) |
| **SEC-A05** | `POST /rest/v1/photobooth_photos` with `status: 'approved'` | `401`/`403`/`400` (bypass blocked) | Yes (`tenant-isolation.spec.ts`) |
| **SEC-A06** | `GET /api/events?guest=Budi~0000000000000000` | `200`, main event only, `Cache-Control: private, no-store` | Yes (`api-contracts.spec.ts`) |
| **SEC-A07** | `GET /api/events?guest=KnownWonogiriSlug` (no token) | `200`, main event only (no restricted event leak) | Planned (1B) |
| **SEC-A08** | `POST /api/rsvp?guest=KudusToken` with `eventResponses: {"ngunduh-mantu":"attending"}` | `403` (unauthorized event ID rejected) | Planned (1B) |
| **SEC-A09** | `POST /api/photobooth/submit` with path traversal `../other/file.jpg` | `400` | Yes (`api-contracts.spec.ts`) |
| **SEC-A10** | `POST /api/photobooth/submit` with valid UUID but no uploaded Storage object | `400`/`404` (after Phase 1B hardening) | Planned (1B) |
| **SEC-A11** | `POST /api/game-scores` with impossible score `999999` | `400` | Yes (`api-contracts.spec.ts`) |
| **SEC-A12** | All `/api/admin/*` GET routes without auth header | `401` (never `200`) | Yes (`api-contracts.spec.ts`) |
| **SEC-A13** | `POST /api/wishes` with `status: "approved", is_pinned: true` | Stored as `is_pinned = false` and server-decided `status` | Planned (1B) |

### B. Cross-Tenant Isolation (`Tenant A -> Tenant B`)

| ID | Scenario | Expected Result | Automated? |
| --- | --- | --- | --- |
| **SEC-T01** | Tenant A `SELECT photobooth_photos` filtered to `invB` (incl. pending) | `403` or `[]` | Yes (`tenant-isolation.spec.ts`) |
| **SEC-T02** | Tenant A `UPDATE`/`DELETE photobooth_photos` row belonging to `invB` | `403` or 0 rows affected | Planned (1B) |
| **SEC-T03** | Tenant A `DELETE storage.objects` inside `invitations/{invB}/photos/*` | `400`/`403`/`404` | Yes (`tenant-isolation.spec.ts`) |
| **SEC-T04** | Tenant A `SELECT` on `rsvp_guests`, `guest_links`, `wishes`, `rundown_items` for `invB` | `403` or `[]` | Yes (`tenant-isolation.spec.ts`) |
| **SEC-T05** | Tenant A calls `PATCH /api/studio/invitations/{invB}/draft` | `403` | Planned (Phase 2) |
| **SEC-T06** | Tenant A calls `POST /api/studio/invitations/{invB}/guests` with spoofed `workspace_id: wsA` | `403` (server checks `invB`'s real workspace) | Planned (Phase 3) |
| **SEC-T07** | Tenant A uses `invA`'s valid guest token against `/i/{invB-slug}/events` | `200`, public events only (token scoped to `invitation_id`) | Planned (Phase 2) |
| **SEC-T08** | Tenant A submits `document` containing `javascript:` URL or invalid node type | `400` (Zod rejects) | Planned (Phase 2) |
| **SEC-T09** | Tenant A uploads `.svg` file to `invitation-media` | `400`/`415` (SVG rejected) | Planned (Phase 3) |
| **SEC-T10** | Tenant A subscribes to Realtime channel on `invB` photos/pending | Zero pending events delivered | Planned (Phase 3) |

### C. Vertical Privilege Escalation (RBAC)

| ID | Scenario | Expected Result |
| --- | --- | --- |
| **SEC-R01** | `viewer` tries to `PATCH` wishes/photos or create guest links | `403` |
| **SEC-R02** | `moderator` tries to edit invitation document, publish, or manage billing | `403` |
| **SEC-R03** | `editor` tries to delete workspace, modify `workspace_members` owner, or view invoices | `403` |
| **SEC-R04** | Any tenant user tries to `UPDATE profiles SET platform_role = 'platform_admin'` | `403` / column ignored |
| **SEC-R05** | Non-admin user calls `/api/platform/*` | `403` |
| **SEC-R06** | Unpaid workspace calls `POST /api/studio/invitations/{id}/publish` with premium template/module | `402`/`403` (server-side entitlement check) |
| **SEC-R07** | Replayed payment webhook with duplicate `provider_event_id` | Idempotent `200`, zero duplicate entitlement grants |

---

## 3. Running Tests

```bash
# Existing unit tests (always works offline)
npm test

# List Playwright tests without launching browser
npm run test:e2e:list

# Run smoke + API contract tests (requires Playwright Chromium installed locally)
npx playwright install chromium
npm run test:e2e

# Run RLS & cross-tenant suite against STAGING only
TEST_SUPABASE_URL="https://<staging>.supabase.co" \
TEST_SUPABASE_ANON_KEY="<staging-anon-key>" \
npx playwright test tests/e2e/tenant-isolation.spec.ts
```

Note: In this AI Studio container, Playwright Chromium binaries are **not** pre-installed (`@playwright/test` package is installed and `playwright test --list` verifies compilation). Installing Chromium (`npx playwright install chromium`) is left to local/CI execution to avoid bloating the ephemeral container disk.
