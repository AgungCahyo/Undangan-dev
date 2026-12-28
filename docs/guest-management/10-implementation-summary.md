# Unified Guest Management Renaissance — Implementation Summary

- **Timestamp (UTC):** `2026-12-28T09:36:05Z`
- **Workspace:** `/app/applet` (authorized controlled non-Git workspace; no `.git`, no remote/HEAD claimed)
- **Container Note:** An earlier `npm run build` invocation inside `run_command` timed out during Next.js's built-in TypeScript step and reset the container to the Batch 6 snapshot. All Guest Management files were restored on disk, re-wired, unit-tested, and verified via `tsc --noEmit`, `eslint`, and `vitest`. The pre-reset backup archive in `/tmp` is no longer present.

## What Was Unified

1. **Shared Domain Layer (`src/modules/guests/`)**:
   - `types.ts`: Canonical guest, RSVP, RSVP settings, share-state, and capability types + normalizers.
   - `slug.ts`: Collision-free slug allocation (`-2`, `-3`, …) and batch duplicate classifier.
   - `csv.ts`: Zero-dependency RFC-4180 CSV parser (UTF-8 BOM, `,`/`;` auto-detection, Indonesian/English headers, validation, duplicate preview) + formula-safe exporter (re-exported by `src/components/admin/shared/escapeCSV.ts`).
   - `message-template.ts`: Single multi-tenant invitation message engine with placeholder rendering, empty optional-line stripping, and manual `wa.me` link builder.
   - `service.ts`: Server-side Supabase service with paged reads, pre-migration-047 column fallbacks, cryptographically random 16-hex `access_token` generation (`node:crypto`), RSVP settings, and share-state tracking.
2. **Client-Safe Delegated Scopes (`src/modules/reseller/edit-link-scopes.ts`)**:
   - Pure client-safe module (no `node:crypto`) defining granular client-share permissions: `content`, `media`, `guests_read`, `guests_write`, `guests_delete`, `guests_import_export`, `guests_share`, `rsvp_read`, `message_edit`.
   - Re-exported by `src/modules/reseller/share-token.ts` for backward compatibility.
3. **Database Migration (`supabase/migrations/047_unified_guest_management.sql`)**:
   - Additive, idempotent migration (NOT yet executed on live Supabase).
   - Expands `invitation_edit_links.scopes` CHECK constraint, adds `invitations.guest_message_template` and `rsvp_settings`, adds guest tracking columns (`phone`, `wa_message`, `companion_allowance`, `share_state`, `copied_at`, `shared_at`, `attended_at`, `updated_at`), adds `rsvp_guests.updated_at`, and updates `guest_links_protect_category()` so authenticated RLS-gated updates succeed while `anon` stays blocked and token/automated-WA columns stay locked.
4. **Unified UI Components (`src/components/guests/`) & Consumers**:
   - `UnifiedGuestWorkspace.tsx`, `GuestImportModal.tsx`, `GuestMessagePanel.tsx`, `GuestDetailDrawer.tsx`, `GuestRsvpSettingsCard.tsx`.
   - Wired into `InvitationOperationsPanel.tsx` (`Tamu & Undangan` tab + RSVP settings + RSVP CSV export), `CustomerAssistedEditorClient.tsx` + `app/share/edit/[token]/page.tsx` (scope-gated delegated tabs), and `BusinessDashboardClient.tsx` (`Tamu` shortcut link + granular `Tautan Klien` scope checkboxes + formatted scope history).
5. **Security & RSVP Integrity**:
   - `/api/guest-view`: Requires verified `accessToken` before incrementing guest open counters.
   - `/api/rsvp`: Enforces `rsvp_settings.isOpen`, `deadlineDate`, `allowChanges`, `maxGuestsPerResponse`, and per-guest `companion_allowance` (gracefully degrades if migration 047 is absent).
   - `/api/share/edit/[token]/*`: Strict per-scope enforcement, strips RSVP fields when caller lacks `rsvp_read`, never leaks reseller points/billing/other clients, sends `noindex, nofollow` and `private, no-store`.
