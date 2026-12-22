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
--    Dynamically match the actual data type of public.guest_links.id (e.g. bigint vs uuid).
do $$
declare
  v_pk_type text;
  v_existing_type text;
  v_non_null_count bigint;
begin
  select format_type(a.atttypid, a.atttypmod)
    into v_pk_type
    from pg_attribute a
   where a.attrelid = 'public.guest_links'::regclass
     and a.attname = 'id'
     and not a.attisdropped;

  if v_pk_type is null then
    raise exception 'Column public.guest_links.id not found';
  end if;

  select format_type(a.atttypid, a.atttypmod)
    into v_existing_type
    from pg_attribute a
   where a.attrelid = 'public.rsvp_guests'::regclass
     and a.attname = 'guest_link_id'
     and not a.attisdropped;

  if v_existing_type is null then
    execute format(
      'alter table public.rsvp_guests add column guest_link_id %s',
      v_pk_type
    );
  elsif v_existing_type <> v_pk_type then
    execute 'select count(*) from public.rsvp_guests where guest_link_id is not null'
      into v_non_null_count;
    if v_non_null_count > 0 then
      raise exception 'Cannot alter non-empty rsvp_guests.guest_link_id from % to %',
        v_existing_type, v_pk_type;
    end if;
    alter table public.rsvp_guests drop constraint if exists rsvp_guests_guest_link_id_fkey;
    execute format(
      'alter table public.rsvp_guests alter column guest_link_id type %s using null::%s',
      v_pk_type,
      v_pk_type
    );
  end if;

  if not exists (
    select 1
      from pg_constraint
     where conname = 'rsvp_guests_guest_link_id_fkey'
       and conrelid = 'public.rsvp_guests'::regclass
  ) then
    alter table public.rsvp_guests
      add constraint rsvp_guests_guest_link_id_fkey
      foreign key (guest_link_id) references public.guest_links(id) on delete set null;
  end if;
end $$;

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
