# Security Remediation Plan (Milestone 1A Preparation)

**Status:** **PLAN ONLY — DO NOT APPLY TO PRODUCTION.**  
**Scope:** Exact remediation design for all 8 approved investigation areas, preserving backward compatibility with Agung & Ayu live routes (`/`, `/[guest]`, `/admin`, `/booth`, `/photowall`).

---

## Summary Priority Matrix

| Priority | Item | Root Cause | Blocking Multi-Tenancy? |
| --- | --- | --- | --- |
| **P0** | `photobooth_photos` & `storage.objects` `authenticated` policies | `roles: {authenticated}`, `qual: true` + duplicate DELETE policy | **YES — must fix BEFORE enabling Auth signup** |
| **P0** | Conflicting `photobooth_photos` INSERT policies | Legacy `status = 'approved'` policy still active alongside `status = 'pending'` | **YES** (moderation bypass) |
| **P0** | `rsvp_guests` public `SELECT` | Orphaned legacy policy (`qual: true`) | **YES** (PII leak) |
| **P0** | `guest_links` public `SELECT` / `INSERT` / `UPDATE` | Orphaned legacy write policies + wide `SELECT` | **YES** (enumeration & defacement) |
| **P0** | Shared admin PIN auth & `NEXT_PUBLIC_ADMIN_PIN` | Single secret, no users/roles/tenant context, weak 600ms delay | **YES** |
| **P1** | `wishes` public `SELECT` & client-controlled `INSERT` | `qual: true` leaks hidden wishes; client sets `status` | **YES** |
| **P1** | Public upload endpoint validation & rate limiting | `/api/photobooth/submit` trusts caller path; no rate limit on public writes | **YES** |
| **P1** | Trigger & column-grant drift on `guest_links` | `guest_links_protect_category()` redefined 4×; `010` grant hazard | **YES** |

---

## 1. `rsvp_guests` Public Access

- **Current flaw:** `"Allow public select rsvp"` (`SELECT`, `{public}`, `qual: true`) exposes every guest's RSVP name, attendance, guest count, and message to anyone with the anon key. `"Allow public insert rsvp"` (`INSERT`, `{public}`, `with_check: true`) also allows bypassing `/api/rsvp` validation!
- **Compatibility verification:** Current app submits RSVPs via `POST /api/rsvp` (service role) and reads RSVPs via `GET /api/admin/rsvp` (service role). **Zero** client code calls `supabase.from("rsvp_guests")` directly.
- **Remediation (Draft SQL — DO NOT RUN):**
  ```sql
  -- Step 1: Drop orphaned public policies (safe immediately after confirming zero anon callers)
  drop policy if exists "Allow public select rsvp" on public.rsvp_guests;
  drop policy if exists "Allow public insert rsvp" on public.rsvp_guests;

  -- Step 2 (Milestone 1B+ after invitation_id & Auth):
  -- Admin/owner reads only their own invitation's RSVPs
  create policy "rsvp_guests_tenant_read"
    on public.rsvp_guests for select to authenticated
    using (public.owns_invitation(invitation_id, array['owner','editor','moderator','viewer']));
  ```
- **Rollback:** Recreate the dropped policies from `pg_policies.json` only if an unexpected legacy client fails (none exist in current repo).
- **Regression check:** `tests/e2e/tenant-isolation.spec.ts` → `anon cannot SELECT rsvp_guests rows`.

---

## 2. `guest_links` Public Access

- **Current flaw:** `pg_policies.json` has public `SELECT`, `INSERT`, and `UPDATE` (`qual: true`, `with_check: true`). Although migrations `010`–`013` revoke `SELECT` on `access_token` (and trigger-protect 8 fields), an anon caller can still:
  - Enumerate every guest's `slug`, `name`, `relation`, `personal_note`, `view_count`, and `is_featured`.
  - Spam fake rows into `guest_links`.
  - Overwrite `relation`, `personal_note`, `is_featured`, or `view_count` of any guest!
- **Compatibility note:** Current `app/[guest]/page.tsx` calls `fetchGuestLinkBySlug(slug)` and `recordGuestView(slug)` via the anon Supabase client (`src/lib/guest-link-service.ts`). All admin operations already go through `/api/admin/guest-links` (service role).
- **Ordered Remediation (Zero-Downtime):**
  1. **Deploy code first:** Add server endpoints `GET /api/guest-profile?guest=<segment>` (returns `{ name, relation, personal_note }` **without** allowing enumeration; prefer requiring matching token or returning only display fields with rate limit) and `POST /api/guest-view` (or secure `record_guest_view(p_slug, p_invitation_id)` RPC). Switch `app/[guest]/page.tsx` to call the server route.
  2. **Then apply DB migration (Draft SQL):**
     ```sql
     drop policy if exists "Allow public insert guest_links" on public.guest_links;
     drop policy if exists "Allow public update guest_links" on public.guest_links;
     drop policy if exists "Allow public select guest_links" on public.guest_links;
     revoke insert, update, delete, select on public.guest_links from anon;
     ```
  3. **Milestone 1B+:** Grant tenant-scoped CRUD policy to `authenticated` via `public.owns_invitation(invitation_id, array['owner','editor'])`, and consolidate all protected columns into a single versioned trigger (fixing DRIFT-07).
  4. **Verify live column grants (DRIFT-08):** Ensure `access_token`, `phone`, `wa_message`, `wa_status`, `wa_sent_at`, `wa_message_id`, `wa_error`, and `side` are never readable by `anon`.
- **Rollback:** Re-apply `SELECT` policy for `anon` (explicit column grant excluding private columns) and temporarily revert `fetchGuestLinkBySlug`.

---

## 3. `wishes` Visibility & Writes

- **Current flaw:** `"Allow public select wishes"` (`qual: true`) leaks `pending` and `hidden` wishes via anon REST API. `"Allow public insert wishes"` (`with_check: true`) lets anon callers insert `status = 'approved'` or `is_pinned = true` regardless of moderation settings, with no length checks.
- **Ordered Remediation:**
  1. **Deploy code first:** Add `POST /api/wishes` (service role) that validates `name` (1–60 chars), `message` (1–300 chars), rate-limits per IP/invitation, and computes `status` + `is_pinned = false` **server-side** (ignoring any client-supplied status). Update `src/lib/wishes-service.ts` `saveWish()` to call `/api/wishes`.
  2. **Then apply DB migration (Draft SQL):**
     ```sql
     drop policy if exists "Allow public select wishes" on public.wishes;
     drop policy if exists "Allow public insert wishes" on public.wishes;

     create policy "wishes_public_read_approved"
       on public.wishes for select to anon, authenticated
       using (status = 'approved');
     -- (In Milestone 1B+, also require parent invitation status = 'published')
     ```
  3. **DB constraint hardening (optional additive):** Add `check (char_length(btrim(name)) between 1 and 60)` and `check (char_length(btrim(message)) between 1 and 300)` only after checking live rows satisfy the bounds.
- **Rollback:** Recreate `"Allow public insert wishes"` with `with_check: (status = 'pending' and is_pinned = false)` and restore `saveWish()` if needed.

---

## 4. `photobooth_photos` Permissions & Conflicting INSERT Policies

- **Current flaws:**
  1. Two conflicting INSERT policies (`status = 'pending'` AND `status = 'approved'`) allow moderation bypass!
  2. `authenticated` policies grant **global** `SELECT`/`UPDATE`/`DELETE` (`qual: true`) — catastrophic once customer accounts exist!
  3. Public approved read applies to `{anon}` only (logged-in customers on another wall would be broken if admin read is restricted).
- **Remediation (Draft SQL — run step 1 before ANY Auth signup):**
  ```sql
  -- Remove conflicting anon INSERT policies (all writes go via /api/photobooth/submit)
  drop policy if exists "Guests can insert pending photos" on public.photobooth_photos;
  drop policy if exists "photobooth guests can insert with consent" on public.photobooth_photos;
  drop policy if exists "Guests can insert consented photos" on public.photobooth_photos;

  -- Remove global authenticated admin policies BEFORE enabling Supabase Auth!
  drop policy if exists "photobooth admin reads all" on public.photobooth_photos;
  drop policy if exists "photobooth admin updates" on public.photobooth_photos;
  drop policy if exists "photobooth admin deletes" on public.photobooth_photos;

  -- Recreate safe approved-only read for BOTH anon and authenticated
  drop policy if exists "photobooth public reads approved" on public.photobooth_photos;
  create policy "photobooth_public_read_approved"
    on public.photobooth_photos for select to anon, authenticated
    using (status = 'approved');
  -- (Note: existing /api/admin/photos uses service-role, so it keeps working immediately!)

  -- Milestone 1B+ tenant admin policies:
  -- SELECT/UPDATE/DELETE to authenticated USING (owns_invitation(invitation_id, array['owner','editor','moderator']))
  ```
- **Rollback:** Restore previous policies only if Auth signup remains completely disabled. (Note: `/api/admin/photos` uses service role and is unaffected by dropping `authenticated` policies.)

---

## 5. `storage.objects` Policies (`photobooth` Bucket)

- **Current flaws:**
  1. Duplicate `DELETE` policies (`"photobooth admin delete files"` and `"photobooth admin deletes files"`) grant any `authenticated` user DELETE across the entire bucket.
  2. Direct anon upload (`bucket_id = 'photobooth' AND name ~ '^[0-9a-f-]{36}\.jpg$'`) has no tenant folder prefix, no server-issued upload token, and no quota check.
- **Remediation:**
  1. **Immediate (before enabling Auth signup):** Drop both duplicate `authenticated` DELETE policies! `/api/admin/photos` already deletes via service role, so zero breakage occurs.
     ```sql
     drop policy if exists "photobooth admin delete files" on storage.objects;
     drop policy if exists "photobooth admin deletes files" on storage.objects;
     ```
  2. **Phase 1B / 3 (signed uploads + tenant prefixes):**
     - Add `POST /api/photobooth/upload-url` which verifies the target invitation exists, has `photobooth` enabled & within quota, applies rate limiting, allocates a UUID, and returns a Supabase **signed upload URL** for `invitations/{invitation_id}/photos/{uuid}.jpg` (short TTL, `image/jpeg`).
     - Restrict bucket `file_size_limit` (e.g. `5242880` bytes = 5 MB) and `allowed_mime_types` (`['image/jpeg']`).
     - Drop direct anon `INSERT` policy (`"photobooth guests upload"`) once signed upload flow is live.
     - Add tenant-scoped `DELETE` policy checking `(storage.foldername(name))[1] = 'invitations'` AND `owns_invitation((storage.foldername(name))[2]::uuid, array['owner','editor','moderator'])`.
- **Rollback:** Re-enable `"photobooth guests upload"` if signed upload URL rollout has issues; never restore broad `authenticated` DELETE.

---

## 6. Shared Admin PIN Authentication

- **Current flaws:** Single shared secret (`ADMIN_PIN`), dangerous `NEXT_PUBLIC_ADMIN_PIN` fallback, raw PIN stored in `sessionStorage`, 600ms sleep instead of rate limiting, zero actor identity, zero tenant isolation.
- **Remediation Path (Phased — Do NOT remove PIN until Phase 3 cutover is verified):**
  1. **Milestone 1B (immediate hardening without breaking login):**
     - Remove `NEXT_PUBLIC_ADMIN_PIN` fallback from `src/server/admin-guard.ts` once confirmed `ADMIN_PIN` is set in production env.
     - Add sliding-window rate limiting + temporary IP lockout on `POST /api/admin/auth`.
     - Optionally exchange validated PIN for an `HttpOnly`, `SameSite=Lax`, `Secure` signed session cookie instead of storing raw PIN in `sessionStorage`.
  2. **Phase 1B–3 (target):**
     - Add Supabase Auth (`@supabase/ssr`, HTTP-only cookie sessions) with `profiles`, `workspaces`, `workspace_members`.
     - Protect all new `/api/studio/*` routes with `supabase.auth.getUser()` + `requireWorkspaceRole(invitationId, minRole)`.
     - Protect `/api/platform/*` with `requirePlatformAdmin()`.
     - Migrate Agung & Ayu owner to a real Supabase Auth account; retire `/api/admin/*` PIN auth only after parity verification.
- **Rollback:** Feature flag `LEGACY_ADMIN_PIN_ENABLED` allows emergency fallback during transition only.

---

## 7. Public Upload Endpoint Validation & Rate Limiting

### `POST /api/photobooth/submit`
- Verify `invitationId` / `slug` resolves to a published invitation with PhotoBooth enabled (defaulting to legacy root only when omitted during transition).
- Validate `storage_path` strictly matches server-allocated pattern (`invitations/{invitation_id}/photos/{uuid}.jpg` or legacy `{uuid}.jpg` during transition). Reject any `..`, slashes outside pattern, or mismatched UUID.
- **Server-side object verification:** Before inserting DB row, verify object exists via Storage metadata check (`db.storage.from("photobooth").list(...)` or `info()`), confirm `contentType === 'image/jpeg'`, confirm byte size `<= 5 MB`, and verify JPEG magic bytes (`FF D8 FF`) if reading header range.
- Verify no duplicate DB row exists for the same `id` / `storage_path` (handle `23505` cleanly as `409 Conflict`).
- Derive `status` strictly from server-side `invitations.settings.photobooth.autoApprove`.

### Rate Limiting Matrix (All Public Write Endpoints)

| Endpoint | Key(s) | Suggested Limit | Abuse Mitigated |
| --- | --- | --- | --- |
| `POST /api/admin/auth` | IP + global burst | 5 attempts / 15 min / IP | PIN brute force |
| `POST /api/rsvp` | IP + invitationId | 10 / 10 min / IP | RSVP spam |
| `POST /api/wishes` | IP + invitationId | 5 / 10 min / IP | Wish wall flooding |
| `POST /api/photobooth/upload-url` | IP + invitationId | 10 / 10 min / IP | Storage exhaustion |
| `POST /api/photobooth/submit` | IP + invitationId | 10 / 10 min / IP | DB/moderation queue spam |
| `POST /api/game-scores` | IP + name_key | 20 / 10 min / IP | Leaderboard stuffing |
| `GET /api/events` / guest lookup | IP | 60 / min / IP | Token guessing / scraping |

Implementation note: Start with an atomic Postgres token-bucket table or Upstash Redis (preferred once multi-instance serverless scales). Never rely solely on in-memory `Map` in serverless deployments.

---

## 8. `record_guest_view()` & Trigger Consolidation

1. Inspect live `record_guest_view()` definition via `live-database-baseline.md` query #3.
2. Ensure `SECURITY DEFINER` functions include `SET search_path = public` and validate inputs (`char_length(guest_slug) <= 200`).
3. Replace the 4× redefined `guest_links_protect_category()` trigger with a single documented, idempotent trigger function protecting all server-managed columns (`invitation_id`, `category`, `category_key`, `access_token`, `qr_token`, `phone`, `wa_*`, `side`, `checked_in_*`).
