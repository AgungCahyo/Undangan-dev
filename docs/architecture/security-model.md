# Security Model & RLS Requirements

This document records verified security gaps in the current repository and defines the target multi-tenant security architecture.

---

## 1. Verified Current-State Security Findings

| Severity | Finding | Verified Source | Risk in Multi-Tenant SaaS |
| --- | --- | --- | --- |
| **CRITICAL** | **No user authentication; single shared PIN** | `src/server/admin-guard.ts`, `src/components/AdminAuth.tsx` | Cannot isolate tenants, identify actors, revoke individual access, or audit actions. |
| **CRITICAL** | **Public `SELECT` on `rsvp_guests`** | `supabase/snapshots/pg_policies.json` (`qual: true`) | Any holder of the public anon key can dump every guest's RSVP status, name, guest count, and message. |
| **CRITICAL** | **Public `SELECT`, `INSERT`, `UPDATE` on `guest_links`** | `supabase/snapshots/pg_policies.json` (`qual: true`, `with_check: true`) | Anyone can enumerate guest lists, view personalization notes, or spam rows/view counts (even though migrations `010`–`013` revoke `access_token`/`phone`/`wa_*`/`side` SELECT and add protective triggers). |
| **CRITICAL** | **Any `authenticated` user becomes global PhotoBooth admin** | `supabase/snapshots/pg_policies.json` (`photobooth admin reads all/updates/deletes` + 2 duplicate `storage.objects` DELETE policies with `roles: {authenticated}`, `qual: true`) | **The moment Supabase Auth is enabled for customers, every signed-up customer could view, moderate, and delete EVERY other tenant's photos and storage objects!** |
| **HIGH** | **Conflicting `photobooth_photos` INSERT policies** | `pg_policies.json`: `"Guests can insert pending photos"` AND `"photobooth guests can insert with consent"` (`status = 'approved'`) | Because Postgres ORs permissive policies, guests can bypass moderation and insert directly as `approved` via the anon key. |
| **HIGH** | **Public `SELECT` on `wishes` exposes hidden/pending wishes** | `pg_policies.json` (`qual: true`) | Moderation hiding is only enforced client-side (`.eq("status", "approved")`); anon API reads expose all rows. |
| **HIGH** | **`NEXT_PUBLIC_ADMIN_PIN` fallback** | `src/server/admin-guard.ts:13` | If set in deployment env, the admin PIN is baked into client JavaScript bundles. |
| **HIGH** | **PIN brute-force & plaintext `sessionStorage`** | `src/server/admin-guard.ts:18`, `src/components/AdminAuth.tsx:50` | 600ms delay does not stop concurrent brute-force attempts; raw PIN persists in `sessionStorage` and is sent on every header. |
| **MEDIUM** | **No server verification of uploaded PhotoBooth object** | `app/api/photobooth/submit/route.ts` | Caller can register arbitrary UUIDs without uploading a file, or register unvalidated content. |
| **MEDIUM** | **Unauthenticated public endpoints lack rate limiting / abuse protection** | `/api/rsvp`, `/api/photobooth/submit`, `/api/game-scores`, `wishes` anon INSERT | Spam, storage exhaustion, leaderboard stuffing, and DoS risk once hosting multiple paying tenants. |
| **MEDIUM** | **Missing input length/type bounds on `guest-links` `POST` / `PATCH`** | `app/api/admin/guest-links/route.ts` | `relation`, `personal_note`, `slug`, and `name` lack strict server-side length/character validation. |
| **MEDIUM** | **Client-supplied `status` on `wishes` insert** | `src/lib/wishes-service.ts:30` | Anon clients can insert `status = 'approved'` directly even if moderation is later turned on. |
| **LOW** | **Unvalidated `mapsUrl` / `src` URL schemes in future user-authored content** | Future editor/document inputs | Risk of `javascript:` URLs in href/img/audio fields once users control content. |

> **Mandatory Prerequisite Before Enabling Signup:** Fix the `authenticated` policies on `photobooth_photos` and `storage.objects` **before** opening Supabase Auth registration to any external user.

---

## 2. Target Identity & RBAC Model

### Authentication
- **Supabase Auth** with SSR HTTP-only cookies (`@supabase/ssr`), PKCE flow, no tokens in `localStorage`/`sessionStorage`.
- Remove shared PIN and `NEXT_PUBLIC_ADMIN_PIN` completely after legacy cutover.

### Role Hierarchy

| Role | Scope | Permissions |
| --- | --- | --- |
| `anon` (Public Guest) | Single published invitation via slug / guest token | Read published revision, read approved wishes & approved photos, read invitation events allowed by server-verified guest token, submit RSVP/wish/photo/score through server routes with rate limits. |
| `viewer` | Assigned `workspace_id` | Read invitations, guests, RSVPs, analytics. No edits or deletes. |
| `moderator` | Assigned `workspace_id` | `viewer` + moderate wishes/photos and check in guests via QR. |
| `editor` | Assigned `workspace_id` | `moderator` + edit drafts, manage guest links, rundown, media, publish (if enabled). |
| `owner` | Assigned `workspace_id` | Full workspace control: billing/orders, custom domains, member management, WhatsApp broadcast, archive/delete. |
| `support` | Platform-wide (audited) | Read-only tenant diagnostics (no access to secret guest tokens/payment secrets without audited break-glass). |
| `platform_admin` | Platform-wide (audited) | Manage templates, packages, orders, tenant suspension, platform settings, audit logs. |

---

## 3. Multi-Tenant RLS Policy Matrix

All helper functions use `SECURITY DEFINER` with `SET search_path = public` and check `auth.uid()` directly (never trusting user-editable `user_metadata`):

- `public.is_workspace_member(ws_id uuid) returns boolean`
- `public.has_workspace_role(ws_id uuid, allowed text[]) returns boolean`
- `public.owns_invitation(inv_id uuid, allowed text[]) returns boolean`
- `public.is_platform_admin() returns boolean`

| Table | `anon` | `authenticated` (Tenant Member) | `platform_admin` |
| --- | --- | --- | --- |
| `profiles` | None | `SELECT`/`UPDATE` own row (cannot alter `platform_role`) | `SELECT` all |
| `workspaces`, `workspace_members` | None | `SELECT` member rows; `owner` manages members | Full (audited) |
| `invitations` | `SELECT` **only** where `status = 'published'` (via server view/RPC excluding private settings) | `SELECT`/`INSERT`/`UPDATE`/`DELETE` via `has_workspace_role(workspace_id, ...)` | Full (audited) |
| `invitation_revisions` | None (server serves published snapshot using service role / scoped view) | `SELECT`/`INSERT` via `owns_invitation(invitation_id, ['owner','editor'])` (immutable: no UPDATE/DELETE) | `SELECT` all |
| `invitation_events` | None (always filtered server-side by guest token in `/api/events`, `/calendar.ics`) | CRUD via `owns_invitation` | Full |
| `guest_categories` | None | CRUD via `owns_invitation` | Full |
| `guest_links` | **No direct anon table access** (all guest lookup/tracking moves to server route or strict token-verified RPC!) | CRUD via `owns_invitation` | `SELECT` (no bulk token export) |
| `rsvp_guests` | **No direct SELECT**; insert via `/api/rsvp` server route | `SELECT` / export / `DELETE` via `owns_invitation` | `SELECT` count/support |
| `wishes` | `SELECT` **only** where `status = 'approved'` AND parent invitation is `published`; insert via `/api/wishes` | `SELECT` all, `UPDATE` moderation/pin, `DELETE` via `owns_invitation(['owner','editor','moderator'])` | Moderate (takedown) |
| `photobooth_photos` | `SELECT` **only** where `status = 'approved'` AND parent invitation is `published`; **no direct anon INSERT** | `SELECT` all, `UPDATE` status, `DELETE` via `owns_invitation(['owner','editor','moderator'])` | Moderate (takedown) |
| `rundown_items` | None | CRUD via `owns_invitation` | `SELECT` |
| `game_scores` | Read/write **only** via `/api/game-scores` | `SELECT`/`DELETE` via `owns_invitation` | `SELECT` |
| `templates`, `template_versions` | `SELECT` where `status = 'published'` | `SELECT` published | Full |
| `packages` | `SELECT` where `is_active = true` | `SELECT` active | Full |
| `orders`, `order_events`, `entitlements` | None | `SELECT` own workspace (`orders`, `entitlements`); **all writes server-side only** | `SELECT` + manual refund/verify (audited) |
| `audit_logs` | None | `SELECT` own workspace (`owner` only) | `SELECT` all; append-only |

---

## 4. Storage Security Model

Move from flat bucket paths to **tenant-prefixed paths** and enforce MIME + byte limits:

| Asset Type | Bucket | Visibility | Path Convention | Write Policy |
| --- | --- | --- | --- | --- |
| Guest Photobooth uploads | `photobooth` | Public read (approved only via obscured UUID + optional signed URL option) | `invitations/{invitation_id}/photos/{uuid}.jpg` | Upload via **signed upload URL** minted by server after checking `photobooth` entitlement + rate limit; delete restricted to `owns_invitation` or service role. |
| Couple & Editorial Media | `invitation-media` | Public read (published) / workspace read | `workspaces/{workspace_id}/invitations/{invitation_id}/{asset_id}.{ext}` | Authenticated `owner`/`editor` with workspace storage quota check; allowlisted MIME (`image/jpeg`, `image/png`, `image/webp`, `audio/mpeg`, `text/plain` for `.lrc`). SVG **disallowed** (XSS vector). |
| Template Assets | `template-assets` | Public read | `templates/{template_id}/v{version}/{file}` | `platform_admin` / service role only. |

**Mandatory Photobooth hardening:**
- Server route `POST /api/photobooth/submit` must verify the object exists in Storage at `invitations/{invitation_id}/photos/{uuid}.jpg`, check file size/content-type, and derive `status` exclusively from `invitations.settings.photobooth.autoApprove`.
- Realtime subscriptions for PhotoWall should migrate to **Supabase Realtime Broadcast** or tenant-filtered `postgres_changes` (`filter: "invitation_id=eq.{id}"`) with public read restricted to `approved` rows.

---

## 5. Application-Level Security Controls

1. **Tenant resolution:** Every `/api/studio/*` route derives `user` from `supabase.auth.getUser()` (server-verified, **never** `getSession()`), then verifies workspace membership for the requested `invitationId` — never trusting a client-supplied `workspace_id` or `role`.
2. **Document validation:** Every draft save, publish, and template update validates the full `InvitationDocumentV1` through Zod, rejecting unknown node types, malformed URLs (allowlist `https:`, `http:`, relative `/`), oversized strings/arrays, and SVG/HTML injection payloads. No `dangerouslySetInnerHTML` for user-supplied content.
3. **Payment webhooks:** Verify HMAC signature with `timingSafeEqual`, enforce idempotency via unique `order_events.provider_event_id`, verify paid amount matches `orders.amount_idr`, and grant entitlements inside a single DB transaction.
4. **Secret handling:** WhatsApp credentials (Meta/Fonnte/WAHA) stay server-side. If tenants bring their own gateway credentials in the future, encrypt at rest with KMS/envelope encryption and never return plaintext keys to the browser.
5. **Rate limiting & anti-abuse:** Apply per-IP + per-invitation rate limits (Redis/Upstash or edge/DB token bucket) to `/api/rsvp`, `/api/wishes`, `/api/photobooth/upload-url`, `/api/photobooth/submit`, `/api/game-scores`, and guest token lookup endpoints.
6. **Guest link confidentiality:** Move `fetchGuestLinkBySlug` behind a server endpoint/action returning only `{ relation, personal_note, is_featured, guestName }` when validated, preventing bulk enumeration of guest names and notes.
7. **QR check-in security:** Use a dedicated high-entropy `qr_token` (separate from slug), single-use/idempotent check-in endpoint gated by `moderator`+ role, recording `checked_in_at` and `checked_in_by`.
8. **CSP & Security Headers:** Add `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `frame-ancestors` (allowing self-origin iframe for the editor preview only).
9. **Audit logging:** Log publish, rollback, member role changes, order status transitions, WhatsApp blasts, domain changes, and platform admin actions into append-only `audit_logs`.
