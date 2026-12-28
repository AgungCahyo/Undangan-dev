# 06 — Data Model & Schema Audit

- **`public.guest_links`**:
  - Core columns: `id`, `invitation_id`, `slug`, `name`, `access_token`, `qr_token`, `view_count` (and legacy `views`), `first_viewed_at`, `last_viewed_at`, `relation`, `personal_note`, `is_featured`, `category`, `category_key`, `side`, `created_at`.
  - Migration `011_guest_whatsapp.sql` added `phone`, `wa_message`, `wa_status`, `wa_sent_at`, `wa_message_id`, `wa_error`.
  - **Conflict Found**: `guest_links_protect_category()` in migration `011` overwrites `phone` and `wa_message` back to `OLD` for `authenticated` role, blocking workspace owners/editors from saving phone numbers via user-scoped Supabase client!
  - Missing columns needed for unified workflow: `companion_allowance`, `share_state` (`not_shared` / `copied` / `marked_shared`), `copied_at`, `shared_at`, `attended_at` (actual event attendance distinct from RSVP), `updated_at`.
- **`public.rsvp_guests`**:
  - Linked via nullable `guest_link_id` (FK `ON DELETE SET NULL`, migration 032).
  - Needs optional `updated_at` for honest edit tracking.
- **`public.invitations`**:
  - Missing `guest_message_template` (text, nullable) and `rsvp_settings` (jsonb, nullable) so message templates & RSVP controls persist independently across template switches and draft edits.
- **`public.invitation_edit_links`**:
  - `scopes` CHECK constraint in migration `027` currently allows only `['content', 'media']`. Must be extended additively to include granular guest/RSVP/message/share permissions while staying 100% backward-compatible.
