-- ============================================================================
-- Migration 019: Enforce NOT NULL & Tenant-Scoped Uniqueness
-- ============================================================================
-- STATUS: RUN ONLY AFTER:
--   1. Migration 018 succeeded with zero NULL invitation_id rows anywhere.
--   2. Application code writing `invitation_id` on every INSERT is deployed.
--
-- ROLLBACK:
--   alter table public.guest_links alter column invitation_id drop not null;
--   alter table public.rsvp_guests alter column invitation_id drop not null;
--   alter table public.wishes alter column invitation_id drop not null;
--   alter table public.photobooth_photos alter column invitation_id drop not null;
--   alter table public.rundown_items alter column invitation_id drop not null;
--   alter table public.game_scores alter column invitation_id drop not null;
--   -- (Before dropping composite PK on game_scores, ensure no duplicate name_key exist)
-- ============================================================================

do $$
declare
  v_nulls bigint;
begin
  select
    (select count(*) from public.guest_links where invitation_id is null) +
    (select count(*) from public.rsvp_guests where invitation_id is null) +
    (select count(*) from public.wishes where invitation_id is null) +
    (select count(*) from public.photobooth_photos where invitation_id is null) +
    (select count(*) from public.rundown_items where invitation_id is null) +
    (select count(*) from public.game_scores where invitation_id is null)
  into v_nulls;

  if v_nulls > 0 then
    raise exception 'Cannot enforce NOT NULL: found % rows with NULL invitation_id. Complete migration 018 backfill first.', v_nulls;
  end if;
end $$;

alter table public.guest_links alter column invitation_id set not null;
alter table public.rsvp_guests alter column invitation_id set not null;
alter table public.wishes alter column invitation_id set not null;
alter table public.photobooth_photos alter column invitation_id set not null;
alter table public.rundown_items alter column invitation_id set not null;
alter table public.game_scores alter column invitation_id set not null;

-- Tenant-scoped slug uniqueness for guest_links (keep global uniqueness on access_token)
create unique index if not exists guest_links_invitation_slug_key
  on public.guest_links (invitation_id, slug);

-- Note: Only drop the legacy global slug unique constraint AFTER all callers
-- scope queries by invitation_id:
--   alter table public.guest_links drop constraint if exists guest_links_slug_key;

-- Tenant-scoped composite PK for game_scores
alter table public.game_scores drop constraint if exists game_scores_pkey;
alter table public.game_scores add primary key (invitation_id, name_key);
