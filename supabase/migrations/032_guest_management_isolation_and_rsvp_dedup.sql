-- =============================================================================
-- Migration 032: Guest Management Isolation, RSVP Linking & Scoped View RPC
-- =============================================================================
-- Purpose:
--   1. Drop legacy global unique constraint `guest_links_slug_key` so different
--      invitations can each invite a guest with the same name/slug (e.g. "Budi").
--   2. Add nullable `rsvp_guests.guest_link_id` foreign key so RSVPs submitted
--      from a verified guest link (`<slug>~<token>`) stay linked to that guest
--      and repeated submissions update the existing RSVP instead of duplicating.
--   3. Add invitation-scoped `record_guest_view_scoped(p_invitation_id, p_guest_slug)`
--      RPC restricted to `service_role`.
--
-- Safety:
--   - Purely additive / non-destructive to historical rows.
--   - Does NOT delete existing guest links or RSVP rows.
-- =============================================================================

-- 1) Ensure per-invitation unique index exists and drop legacy global unique.
create unique index if not exists guest_links_invitation_slug_key
  on public.guest_links (invitation_id, slug);

alter table public.guest_links
  drop constraint if exists guest_links_slug_key;

drop index if exists public.guest_links_slug_key;

-- 2) Link RSVP submissions to the verified guest_links record (nullable for walk-ins).
alter table public.rsvp_guests
  add column if not exists guest_link_id uuid
  references public.guest_links(id) on delete set null;

create index if not exists rsvp_guests_invitation_guest_link_idx
  on public.rsvp_guests (invitation_id, guest_link_id)
  where guest_link_id is not null;

create index if not exists rsvp_guests_invitation_lower_name_idx
  on public.rsvp_guests (invitation_id, lower(name));

-- 3) Invitation-scoped atomic view counter (prevents cross-invitation collision).
create or replace function public.record_guest_view_scoped(
  p_invitation_id uuid,
  p_guest_slug text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  if p_invitation_id is null or coalesce(trim(p_guest_slug), '') = '' then
    return false;
  end if;

  update public.guest_links
     set views = coalesce(views, 0) + 1,
         first_viewed_at = coalesce(first_viewed_at, now()),
         last_viewed_at = now()
   where invitation_id = p_invitation_id
     and slug = p_guest_slug;

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

revoke all on function public.record_guest_view_scoped(uuid, text) from public, anon, authenticated;
grant execute on function public.record_guest_view_scoped(uuid, text) to service_role;

-- 4) Confirm RLS remains enabled and locked to tenant scope.
alter table public.guest_links enable row level security;
alter table public.rsvp_guests enable row level security;
