# 09 — Target Architecture (Unified Guest Management Renaissance)

## 1. Shared Domain Layer (`src/modules/guests/`)
- `csv.ts` — Zero-dependency RFC-4180 CSV parser (comma/semicolon auto-detect, UTF-8 BOM, header mapping, row validation, duplicate preview) + formula-injection-safe CSV exporter.
- `message-template.ts` — Single multi-tenant invitation message template engine supporting `{nama_tamu}`, `{nama_mempelai}`, `{tanggal_acara}`, `{link_undangan}` (plus legacy aliases `{nama}`, `{pengantin}`, `{link}`), preview generator, and manual `https://wa.me/...` link builder.
- `types.ts` — Canonical unified guest, RSVP, settings, status dimensions, and delegated permission types.
- `service.ts` — Single server-side invitation-scoped guest domain service parameterized by caller context (`supabase` client + `invitationId` + explicit capabilities):
  - `listInvitationGuests`, `createInvitationGuests`, `updateInvitationGuest`, `deleteInvitationGuests` (single & bulk by immutable `id` with `slug` fallback)
  - `listInvitationRsvps`, `deleteInvitationRsvp`
  - `getInvitationGuestSettings`, `updateInvitationGuestSettings` (message template + RSVP rules)
  - Schema-degradation fallbacks preserved for pre-032/pre-034/pre-047 DBs.

## 2. Granular Delegated Permissions (`src/modules/reseller/share-token.ts`)
- Extend `ALLOWED_EDIT_LINK_SCOPES`:
  `["content", "media", "guests_read", "guests_write", "guests_delete", "guests_import_export", "guests_share", "rsvp_read", "message_edit"]`
- Legacy links (`["content"]`, `["content", "media"]`) keep working identically with zero breaking changes.
- Server-enforced routes under `/api/share/edit/[token]/`:
  - `GET/POST/PATCH/DELETE /guests`
  - `GET /rsvp`
  - `GET/PATCH /settings`

## 3. Unified Platform UI (`UnifiedGuestWorkspace`)
- Reused identically by Personal owners, Resellers, and delegated Reseller Clients (tabs/actions dynamically filtered by server-returned permissions).
- Separates honest status dimensions:
  1. Status tautan (Draft vs Tayang vs Kedaluwarsa)
  2. Status berbagi (`Belum dibagikan`, `Tautan disalin`, `Ditandai sudah dibagikan` — never false "Terkirim")
  3. Aktivitas buka (`Belum dibuka` vs `N kali dibuka`)
  4. Status RSVP (`Belum konfirmasi`, `Hadir (N org)`, `Berhalangan`, plus separate walk-in count)
  5. Kehadiran aktual (`Belum check-in` vs `Sudah hadir`)
- Desktop compact table + mobile 44px touch cards; detail slide-over/drawer; zero native browser dialogs.

## 4. Additive Database Migration (`supabase/migrations/047_unified_guest_management.sql`)
- Strictly additive, idempotent, preserves all existing rows and RLS, updates `invitation_edit_links.scopes` check constraint, adds `invitations.guest_message_template`, `invitations.rsvp_settings`, and additive `guest_links` tracking fields (`companion_allowance`, `share_state`, `copied_at`, `shared_at`, `attended_at`, `updated_at`), and updates `guest_links_protect_category()` trigger to allow RLS-gated `authenticated` updates while keeping `anon` blocked.
