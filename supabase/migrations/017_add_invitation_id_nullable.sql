-- ============================================================================
-- Migration 017: Add Nullable invitation_id & Tenant Prep Columns
-- ============================================================================
-- STATUS: READY FOR STAGING (run AFTER 016).
-- ADDITIVE & NON-BREAKING: All new columns are nullable so live single-couple
-- code continues operating unchanged until backfill (018) and cutover (019).
--
-- WARNING: Verify exact PK types of `guest_links.id`, `wishes.id`, `rsvp_guests.id`
--          via docs/architecture/live-database-baseline.md before adding any
--          `guest_link_id` foreign key constraint.
--
-- ROLLBACK:
--   alter table public.guest_links drop column if exists invitation_id,
--     drop column if exists category_key, drop column if exists qr_token,
--     drop column if exists checked_in_at, drop column if exists checked_in_by,
--     drop column if exists max_guests;
--   alter table public.rsvp_guests drop column if exists invitation_id;
--   alter table public.wishes drop column if exists invitation_id;
--   alter table public.photobooth_photos drop column if exists invitation_id;
--   alter table public.rundown_items drop column if exists invitation_id,
--     drop column if exists event_id, drop column if exists group_label;
--   alter table public.game_scores drop column if exists invitation_id;
-- ============================================================================

-- 1) guest_links
alter table public.guest_links
  add column if not exists invitation_id uuid references public.invitations (id) on delete cascade,
  add column if not exists category_key text,
  add column if not exists qr_token text,
  add column if not exists checked_in_at timestamptz,
  add column if not exists checked_in_by uuid references public.profiles (id) on delete set null,
  add column if not exists max_guests integer check (max_guests is null or max_guests between 1 and 20);

create unique index if not exists guest_links_qr_token_key
  on public.guest_links (qr_token)
  where qr_token is not null;

create index if not exists guest_links_invitation_idx
  on public.guest_links (invitation_id, created_at desc);

-- 2) rsvp_guests
alter table public.rsvp_guests
  add column if not exists invitation_id uuid references public.invitations (id) on delete cascade;

create index if not exists rsvp_guests_invitation_idx
  on public.rsvp_guests (invitation_id, created_at desc);

-- 3) wishes
alter table public.wishes
  add column if not exists invitation_id uuid references public.invitations (id) on delete cascade;

create index if not exists wishes_invitation_status_idx
  on public.wishes (invitation_id, status, is_pinned desc, created_at desc);

-- 4) photobooth_photos
alter table public.photobooth_photos
  add column if not exists invitation_id uuid references public.invitations (id) on delete cascade;

create index if not exists photobooth_photos_invitation_status_idx
  on public.photobooth_photos (invitation_id, status, created_at desc);

-- 5) rundown_items
alter table public.rundown_items
  add column if not exists invitation_id uuid references public.invitations (id) on delete cascade,
  add column if not exists event_id uuid references public.invitation_events (id) on delete set null,
  add column if not exists group_label text;

create index if not exists rundown_items_invitation_order_idx
  on public.rundown_items (invitation_id, side, sort_order, id);

-- 6) game_scores
alter table public.game_scores
  add column if not exists invitation_id uuid references public.invitations (id) on delete cascade;

create index if not exists game_scores_invitation_rank_idx
  on public.game_scores (invitation_id, score desc, updated_at asc);
