-- =============================================================================
-- Migration 034: Comprehensive Database Schema, Constraint, Privilege & RLS Audit Fixes
-- =============================================================================
-- Purpose:
--   Idempotent repair migration safe on BOTH:
--     a) Legacy incremental databases (migrations 004..033)
--     b) Fresh databases initialized from `supabase/init_kalanikah_full.sql`
--
-- Fixes included:
--   1. `guest_links` schema & privilege parity:
--      - Adds `view_count`, `category_key`, `qr_token` if missing
--      - Backfills `view_count <-> views` and attaches conditional sync trigger if
--        legacy `views` column exists so old & new code stay consistent
--      - Re-creates per-invitation unique `(invitation_id, slug)` & drops global `guest_links_slug_key`
--      - Updates `record_guest_view(text)` & `record_guest_view_scoped(uuid, text)`
--        so they work seamlessly regardless of whether `views` or `view_count` is canonical
--      - Restores table-level `GRANT SELECT, INSERT, UPDATE, DELETE ON guest_links TO authenticated`
--        (replaces legacy column-level grants from migration 010 that caused 42501 errors)
--   2. `rsvp_guests.guest_link_id` parity:
--      - Ensures `rsvp_guests.guest_link_id` exists with exact type matching `guest_links.id`
--        + FK `rsvp_guests_guest_link_id_fkey` and lookup indexes
--   3. `entitlements` non-partial unique indexes:
--      - Replaces partial unique indexes on `source_order_id` and `source_ref` with
--        standard non-partial unique indexes so PostgREST `.upsert(..., { onConflict })`
--        never fails with PostgreSQL `42P10`
--   4. `invitation_assets.mime_type` CHECK & `invitation-media` bucket parity:
--      - Allows `.wav`, `.ogg`, `.mp4`, `.m4a`, `.aac`, `.mp3` audio MIME types in
--        `public.invitation_assets` matching `storage.buckets` (`invitation-media`)
--   5. Missing RLS policies on sequential `016..033` databases:
--      - Adds `workspaces_owner_update`, `guest_categories_tenant_read`,
--        `invitation_events_tenant_read`, and `invitation_assets_tenant_read`
--   6. Explicit least-privilege `GRANT` / `REVOKE` sweep across all application tables
--
-- Safety:
--   - Purely additive / idempotent. Does NOT delete any tables, rows, or migrations.
-- =============================================================================

-- ── 1) `guest_links` schema parity, view-counter sync & scoped RPCs ───────────
alter table public.guest_links
  add column if not exists category_key text,
  add column if not exists qr_token text,
  add column if not exists view_count integer not null default 0;

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'guest_links_view_count_check'
       and conrelid = 'public.guest_links'::regclass
  ) then
    alter table public.guest_links
      add constraint guest_links_view_count_check
      check (view_count >= 0);
  end if;
end $$;

update public.guest_links
   set qr_token = replace(gen_random_uuid()::text, '-', '')
 where qr_token is null or btrim(qr_token) = '';

alter table public.guest_links
  alter column qr_token set default replace(gen_random_uuid()::text, '-', '');

alter table public.guest_links
  drop constraint if exists guest_links_slug_key;

drop index if exists public.guest_links_slug_key;

create unique index if not exists guest_links_invitation_slug_key
  on public.guest_links (invitation_id, slug);

create unique index if not exists guest_links_access_token_key
  on public.guest_links (access_token);

create unique index if not exists guest_links_qr_token_key
  on public.guest_links (qr_token)
  where qr_token is not null;

-- Keep legacy `views` column and canonical `view_count` column synchronized ONLY
-- when legacy `views` exists on this database (avoids referencing nonexistent
-- fields on fresh `init_kalanikah_full.sql` installs).
do $$
begin
  if exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'guest_links'
       and column_name = 'views'
  ) then
    execute $sql$
      update public.guest_links
         set view_count = greatest(coalesce(view_count, 0), coalesce(views, 0)),
             views      = greatest(coalesce(views, 0), coalesce(view_count, 0))
       where coalesce(view_count, 0) <> coalesce(views, 0)
    $sql$;

    execute $sql$
      create or replace function public.guest_links_sync_views_columns()
      returns trigger
      language plpgsql
      set search_path = public
      as $fn$
      begin
        if tg_op = 'INSERT' then
          new.view_count := greatest(coalesce(new.view_count, 0), coalesce(new.views, 0));
          new.views := new.view_count;
        else
          if new.view_count is distinct from old.view_count
             and new.views is not distinct from old.views then
            new.views := coalesce(new.view_count, 0);
          elsif new.views is distinct from old.views
             and new.view_count is not distinct from old.view_count then
            new.view_count := coalesce(new.views, 0);
          else
            new.view_count := greatest(coalesce(new.view_count, 0), coalesce(new.views, 0));
            new.views := new.view_count;
          end if;
        end if;
        return new;
      end;
      $fn$;
    $sql$;

    execute 'drop trigger if exists guest_links_sync_views_columns on public.guest_links';
    execute 'create trigger guest_links_sync_views_columns before insert or update on public.guest_links for each row execute function public.guest_links_sync_views_columns()';
  end if;
end $$;

create or replace function public.record_guest_view(guest_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_legacy_id uuid;
begin
  if guest_slug is null or btrim(guest_slug) = '' or char_length(guest_slug) > 200 then
    return;
  end if;

  select id into v_legacy_id
    from public.invitations
   where is_legacy_root = true
   limit 1;

  if v_legacy_id is null then
    return;
  end if;

  update public.guest_links
     set view_count = coalesce(view_count, 0) + 1,
         first_viewed_at = coalesce(first_viewed_at, now()),
         last_viewed_at = now()
   where invitation_id = v_legacy_id
     and slug = btrim(guest_slug);
end;
$$;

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
     set view_count = coalesce(view_count, 0) + 1,
         first_viewed_at = coalesce(first_viewed_at, now()),
         last_viewed_at = now()
   where invitation_id = p_invitation_id
     and slug = btrim(p_guest_slug);

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

revoke all on function public.record_guest_view(text) from public, anon, authenticated;
grant execute on function public.record_guest_view(text) to service_role;

revoke all on function public.record_guest_view_scoped(uuid, text) from public, anon, authenticated;
grant execute on function public.record_guest_view_scoped(uuid, text) to service_role;

-- ── 2) `rsvp_guests.guest_link_id` type-safe parity & FK ──────────────────────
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

-- ── 3) `entitlements` non-partial unique indexes (fixes PostgREST 42P10) ──────
alter table public.entitlements
  add column if not exists source_ref text;

drop index if exists public.entitlements_source_order_unique_idx;
create unique index if not exists entitlements_source_order_unique_idx
  on public.entitlements (source_order_id);

drop index if exists public.entitlements_source_ref_unique_idx;
create unique index if not exists entitlements_source_ref_unique_idx
  on public.entitlements (source_ref);

-- ── 4) `invitation_assets.mime_type` CHECK & `invitation-media` bucket ────────
do $$
declare
  v_con_name text;
begin
  for v_con_name in
    select c.conname
      from pg_constraint c
     where c.conrelid = 'public.invitation_assets'::regclass
       and c.contype = 'c'
       and pg_get_constraintdef(c.oid) ilike '%mime_type%'
  loop
    execute format(
      'alter table public.invitation_assets drop constraint if exists %I',
      v_con_name
    );
  end loop;

  alter table public.invitation_assets
    add constraint invitation_assets_mime_type_check
    check (
      mime_type in (
        'image/jpeg',
        'image/png',
        'image/webp',
        'audio/mpeg',
        'audio/mp3',
        'audio/wav',
        'audio/x-wav',
        'audio/ogg',
        'audio/mp4',
        'audio/x-m4a',
        'audio/aac',
        'text/plain'
      )
    );
end $$;

do $$
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets
       set file_size_limit = 15728800,
           allowed_mime_types = array[
             'image/jpeg',
             'image/png',
             'image/webp',
             'audio/mpeg',
             'audio/mp3',
             'audio/wav',
             'audio/x-wav',
             'audio/ogg',
             'audio/mp4',
             'audio/x-m4a',
             'audio/aac'
           ]
     where id = 'invitation-media';
  end if;
end $$;

-- ── 5) Missing RLS policies on incremental 016..033 databases ─────────────────
drop policy if exists "workspaces_owner_update" on public.workspaces;
create policy "workspaces_owner_update"
  on public.workspaces for update to authenticated
  using (public.has_workspace_role(id, array['owner']))
  with check (public.has_workspace_role(id, array['owner']));

drop policy if exists "guest_categories_tenant_read" on public.guest_categories;
create policy "guest_categories_tenant_read"
  on public.guest_categories for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "invitation_events_tenant_read" on public.invitation_events;
create policy "invitation_events_tenant_read"
  on public.invitation_events for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "invitation_assets_tenant_read" on public.invitation_assets;
create policy "invitation_assets_tenant_read"
  on public.invitation_assets for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

-- ── 6) Comprehensive least-privilege GRANT / REVOKE sweep ─────────────────────
grant usage on schema public to anon, authenticated, service_role;

do $$
declare
  v_tbl text;
  v_all_tables text[] := array[
    'profiles',
    'workspaces',
    'workspace_members',
    'templates',
    'template_versions',
    'invitations',
    'invitation_revisions',
    'guest_categories',
    'invitation_events',
    'invitation_assets',
    'guest_links',
    'rsvp_guests',
    'wishes',
    'photobooth_photos',
    'rundown_items',
    'game_scores',
    'app_settings',
    'packages',
    'orders',
    'order_events',
    'entitlements',
    'audit_logs',
    'domains',
    'slug_redirects',
    'customers',
    'reseller_orders',
    'invitation_edit_links',
    'tenant_template_settings',
    'invitation_publication_periods',
    'reseller_credit_accounts',
    'reseller_credit_ledger',
    'reseller_applications'
  ];
begin
  foreach v_tbl in array v_all_tables loop
    if to_regclass(format('public.%I', v_tbl)) is not null then
      execute format('revoke all on public.%I from anon, authenticated', v_tbl);
      execute format('grant select, insert, update, delete on public.%I to service_role', v_tbl);
    end if;
  end loop;
end $$;

-- Anonymous public reads only (further filtered by RLS)
grant select on
  public.templates,
  public.template_versions,
  public.packages,
  public.wishes,
  public.photobooth_photos
to anon;

-- Authenticated user privileges aligned with RLS policies & server guards
grant select, update on public.profiles to authenticated;
grant select, update on public.workspaces to authenticated;
grant select, insert, update, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.templates to authenticated;
grant select, insert, update, delete on public.template_versions to authenticated;
grant select, insert, update, delete on public.invitations to authenticated;
grant select, insert on public.invitation_revisions to authenticated;
grant select, insert, update, delete on public.guest_categories to authenticated;
grant select, insert, update, delete on public.invitation_events to authenticated;
grant select, insert, update, delete on public.invitation_assets to authenticated;
grant select, insert, update, delete on public.guest_links to authenticated;
grant select, delete on public.rsvp_guests to authenticated;
grant select, update, delete on public.wishes to authenticated;
grant select, update, delete on public.photobooth_photos to authenticated;
grant select, insert, update, delete on public.rundown_items to authenticated;
grant select on public.game_scores to authenticated;
grant select on public.packages to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_events to authenticated;
grant select on public.entitlements to authenticated;
grant select, insert on public.audit_logs to authenticated;

do $$
begin
  if to_regclass('public.domains') is not null then
    grant select on public.domains to anon, authenticated;
  end if;
  if to_regclass('public.customers') is not null then
    grant select, insert, update, delete on public.customers to authenticated;
  end if;
  if to_regclass('public.reseller_orders') is not null then
    grant select, insert, update, delete on public.reseller_orders to authenticated;
  end if;
  if to_regclass('public.invitation_edit_links') is not null then
    grant select, insert, update, delete on public.invitation_edit_links to authenticated;
  end if;
  if to_regclass('public.tenant_template_settings') is not null then
    grant select on public.tenant_template_settings to anon, authenticated;
    grant insert, update, delete on public.tenant_template_settings to authenticated;
  end if;
  if to_regclass('public.invitation_publication_periods') is not null then
    grant select on public.invitation_publication_periods to authenticated;
  end if;
  if to_regclass('public.reseller_credit_accounts') is not null then
    grant select on public.reseller_credit_accounts to authenticated;
  end if;
  if to_regclass('public.reseller_credit_ledger') is not null then
    grant select on public.reseller_credit_ledger to authenticated;
  end if;
  if to_regclass('public.reseller_applications') is not null then
    grant select on public.reseller_applications to authenticated;
  end if;
end $$;

grant usage, select on all sequences in schema public to authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
