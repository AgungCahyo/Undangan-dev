-- ============================================================================
-- KalaNikah — Full Consolidated Supabase Initialization SQL
-- ============================================================================
-- File      : supabase/init_kalanikah_full.sql
-- Purpose   : Initialize a BRAND-NEW, EMPTY Supabase PostgreSQL database from
--             scratch for KalaNikah (no dependency on missing migrations
--             001–003 or prior incremental migrations 004–022).
-- Scope     : Multi-tenant SaaS schema + legacy Agung & Tika compatibility,
--             Auth profile trigger, RLS policies, protective triggers,
--             RPC (`record_guest_view`), Storage buckets & policies,
--             Realtime publication, and safe canonical seed data.
-- Idempotent: Safe to re-run (`IF NOT EXISTS`, `CREATE OR REPLACE`,
--             `DROP ... IF EXISTS`, `ON CONFLICT`).
-- Security  :
--   - NO PII, NO credentials, NO hardcoded admin UUIDs or production secrets.
--   - `platform_role` is ALWAYS forced to 'user' on signup and protected from
--     client modification (promote to 'platform_admin' only via SQL Editor /
--     service_role).
--   - Billing writes (`orders`, `order_events`, `entitlements`) are restricted
--     to server-side `service_role` (or `platform_admin`) so prices cannot be
--     tampered with from browser clients.
--   - Direct anonymous access to `guest_links` and `rsvp_guests` is revoked.
--   - Multi-tenant isolation is enforced via `workspace_id` and
--     `invitation_id` RLS helper functions (`SET search_path = public`).
--
-- IMPORTANT : Review `docs/SUPABASE_SETUP.md` for Auth settings, environment
--             variables, optional legacy Agung & Tika root seed, and known
--             source-code column/table mismatches discovered during audit.
-- ============================================================================

-- ── 0) Extensions ───────────────────────────────────────────────────────────
create extension if not exists pgcrypto;

-- ── 1) Shared Utility Trigger Function ──────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ── 2) Core Multi-Tenancy, Profiles & Workspaces ────────────────────────────
create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text not null default '',
  avatar_url     text,
  platform_role  text not null default 'user'
    check (platform_role in ('user', 'support', 'platform_admin')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (id) on delete restrict,
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists workspaces_owner_idx
  on public.workspaces (owner_id);

create table if not exists public.workspace_members (
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  role          text not null check (role in ('owner', 'editor', 'moderator', 'viewer')),
  created_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index if not exists workspace_members_user_idx
  on public.workspace_members (user_id);

-- ── 3) Versioned Template Catalog ───────────────────────────────────────────
create table if not exists public.templates (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  name               text not null check (char_length(btrim(name)) between 1 and 120),
  tagline            text not null default '',
  description        text not null default '',
  category           text not null default 'editorial'
    check (category in ('editorial', 'botanical', 'minimal', 'classic')),
  theme_name         text not null default 'sage',
  preview_image      text not null default '/images/gallery-0.jpg',
  is_featured        boolean not null default false,
  status             text not null default 'published'
    check (status in ('draft', 'published', 'archived')),
  active_version_id  uuid,
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.template_versions (
  id              uuid primary key default gen_random_uuid(),
  template_id     uuid not null references public.templates (id) on delete cascade,
  version_number  integer not null check (version_number >= 1),
  schema_version  integer not null default 1 check (schema_version >= 1),
  document        jsonb not null,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (template_id, version_number)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'templates_active_version_fk') then
    alter table public.templates
      add constraint templates_active_version_fk
      foreign key (active_version_id) references public.template_versions (id) on delete set null;
  end if;
end $$;

-- ── 4) Invitations & Immutable Revision History ─────────────────────────────
create table if not exists public.invitations (
  id                                uuid primary key default gen_random_uuid(),
  workspace_id                      uuid not null references public.workspaces (id) on delete cascade,
  slug                              text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  custom_domain                     text unique,
  custom_domain_verified_at         timestamptz,
  custom_domain_verification_token  text,
  status                            text not null default 'draft'
    check (status in ('draft', 'published', 'archived', 'suspended')),
  is_legacy_root                    boolean not null default false,
  title                             text not null check (char_length(btrim(title)) between 1 and 160),
  event_timezone                    text not null default 'Asia/Jakarta',
  primary_event_date                date,
  template_id                       uuid references public.templates (id) on delete set null,
  template_version_id               uuid references public.template_versions (id) on delete set null,
  draft_revision_id                 uuid,
  published_revision_id             uuid,
  published_at                      timestamptz,
  expires_at                        timestamptz,
  settings                          jsonb not null default '{}'::jsonb,
  created_at                        timestamptz not null default now(),
  updated_at                        timestamptz not null default now()
);

-- At most one invitation may serve legacy root `/`, `/[guest]`, `/booth`, `/photowall`.
create unique index if not exists invitations_single_legacy_root_idx
  on public.invitations (is_legacy_root)
  where is_legacy_root = true;

create index if not exists invitations_workspace_idx
  on public.invitations (workspace_id);

create index if not exists invitations_status_idx
  on public.invitations (status);

create table if not exists public.invitation_revisions (
  id               uuid primary key default gen_random_uuid(),
  invitation_id    uuid not null references public.invitations (id) on delete cascade,
  revision_number  integer not null check (revision_number >= 1),
  schema_version   integer not null default 1 check (schema_version >= 1),
  document         jsonb not null,
  kind             text not null default 'autosave'
    check (kind in ('autosave', 'checkpoint', 'published', 'template_fork')),
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  unique (invitation_id, revision_number)
);

create index if not exists invitation_revisions_inv_num_idx
  on public.invitation_revisions (invitation_id, revision_number desc);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'invitations_draft_rev_fk') then
    alter table public.invitations
      add constraint invitations_draft_rev_fk
      foreign key (draft_revision_id) references public.invitation_revisions (id) on delete set null;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'invitations_published_rev_fk') then
    alter table public.invitations
      add constraint invitations_published_rev_fk
      foreign key (published_revision_id) references public.invitation_revisions (id) on delete set null;
  end if;
end $$;

-- ── 5) Tenant-Scoped Guest Categories, Events & Media Assets ────────────────
create table if not exists public.guest_categories (
  id             uuid primary key default gen_random_uuid(),
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  key            text not null check (key ~ '^[a-z0-9][a-z0-9_-]{0,40}$'),
  label          text not null check (char_length(btrim(label)) between 1 and 80),
  is_default     boolean not null default false,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  unique (invitation_id, key)
);

create table if not exists public.invitation_events (
  id                     uuid primary key default gen_random_uuid(),
  invitation_id          uuid not null references public.invitations (id) on delete cascade,
  key                    text not null check (key ~ '^[a-z0-9][a-z0-9_-]{0,60}$'),
  title                  text not null check (char_length(btrim(title)) between 1 and 120),
  event_type             text not null default 'custom',
  date_iso               date not null,
  day_name               text not null default '',
  time_label             text not null default '',
  end_time_label         text,
  venue                  text not null default '',
  address                text not null default '',
  maps_url               text check (maps_url is null or maps_url ~ '^https?://'),
  is_main                boolean not null default false,
  requires_rsvp          boolean not null default false,
  allowed_category_keys  text[],
  sort_order             integer not null default 0,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  unique (invitation_id, key)
);

create index if not exists invitation_events_order_idx
  on public.invitation_events (invitation_id, sort_order);

create table if not exists public.invitation_assets (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  invitation_id  uuid references public.invitations (id) on delete cascade,
  storage_path   text not null unique,
  mime_type      text not null
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'text/plain')),
  byte_size      bigint not null check (byte_size > 0),
  width          integer,
  height         integer,
  blur_data_url  text,
  alt_text       text not null default '',
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists invitation_assets_invitation_idx
  on public.invitation_assets (invitation_id, created_at desc);

-- ── 6) Operational Wedding Modules (Scoped by invitation_id NOT NULL) ───────

-- 6.1) Guest links, personalized notes, tokens, QR check-in & WhatsApp status
create table if not exists public.guest_links (
  id               bigint generated always as identity primary key,
  invitation_id    uuid not null references public.invitations (id) on delete cascade,
  slug             text not null check (char_length(btrim(slug)) between 1 and 200),
  name             text not null check (char_length(btrim(name)) between 1 and 120),
  relation         text,
  personal_note    text,
  is_featured      boolean not null default false,
  category         text not null default 'kudus'
    check (category in ('kudus', 'wonogiri')),
  category_key     text,
  side             text check (side is null or side in ('groom', 'bride')),
  access_token     text not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16),
  qr_token         text not null default replace(gen_random_uuid()::text, '-', ''),
  checked_in_at    timestamptz,
  checked_in_by    uuid references public.profiles (id) on delete set null,
  max_guests       integer check (max_guests is null or max_guests between 1 and 20),
  phone            text,
  wa_message       text,
  wa_status        text not null default 'pending'
    check (wa_status in ('pending', 'sending', 'sent', 'failed')),
  wa_sent_at       timestamptz,
  wa_message_id    text,
  wa_error         text,
  first_viewed_at  timestamptz,
  last_viewed_at   timestamptz,
  view_count       integer not null default 0 check (view_count >= 0),
  created_at       timestamptz not null default now()
);

create unique index if not exists guest_links_invitation_slug_key
  on public.guest_links (invitation_id, slug);

create unique index if not exists guest_links_access_token_key
  on public.guest_links (access_token);

create unique index if not exists guest_links_qr_token_key
  on public.guest_links (qr_token)
  where qr_token is not null;

create index if not exists guest_links_invitation_idx
  on public.guest_links (invitation_id, created_at desc);

-- 6.2) RSVP responses
create table if not exists public.rsvp_guests (
  id               bigint generated always as identity primary key,
  invitation_id    uuid not null references public.invitations (id) on delete cascade,
  name             text not null check (char_length(btrim(name)) between 1 and 120),
  attendance       text not null check (attendance in ('attending', 'not-attending')),
  guest_count      integer check (guest_count is null or guest_count between 1 and 20),
  message          text check (message is null or char_length(message) <= 1000),
  event_responses  jsonb,
  created_at       timestamptz not null default now()
);

create index if not exists rsvp_guests_invitation_idx
  on public.rsvp_guests (invitation_id, created_at desc);

-- 6.3) Guest wishes & moderation
create table if not exists public.wishes (
  id             bigint generated always as identity primary key,
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  name           text not null check (char_length(btrim(name)) between 1 and 60),
  message        text not null check (char_length(btrim(message)) between 1 and 300),
  status         text not null default 'pending'
    check (status in ('pending', 'approved', 'hidden')),
  is_pinned      boolean not null default false,
  created_at     timestamptz not null default now()
);

create index if not exists wishes_invitation_status_idx
  on public.wishes (invitation_id, status, is_pinned desc, created_at desc);

-- 6.4) PhotoBooth & PhotoWall photos
create table if not exists public.photobooth_photos (
  id             uuid primary key default gen_random_uuid(),
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  guest_name     text not null default 'Tamu'
    check (char_length(btrim(guest_name)) between 1 and 60),
  storage_path   text not null unique,
  consent        boolean not null default false check (consent = true),
  status         text not null default 'pending'
    check (status in ('pending', 'approved', 'hidden')),
  created_at     timestamptz not null default now()
);

create index if not exists photobooth_photos_invitation_status_idx
  on public.photobooth_photos (invitation_id, status, created_at desc);

-- 6.5) Event rundown items
create table if not exists public.rundown_items (
  id             bigint generated always as identity primary key,
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  event_id       uuid references public.invitation_events (id) on delete set null,
  group_label    text,
  side           text not null default 'groom' check (side in ('groom', 'bride')),
  time_label     text not null check (char_length(btrim(time_label)) between 1 and 20),
  title          text not null check (char_length(btrim(title)) between 1 and 120),
  note           text not null default '' check (char_length(note) <= 300),
  sort_order     integer not null default 0 check (sort_order >= 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists rundown_items_invitation_order_idx
  on public.rundown_items (invitation_id, side, sort_order, id);

-- 6.6) Mini-game "Catch the Love" leaderboard (composite PK scoped per invitation)
create table if not exists public.game_scores (
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  name_key       text not null,
  name           text not null check (char_length(name) between 1 and 40),
  score          integer not null check (score between 0 and 2000),
  plays          integer not null default 1 check (plays >= 1),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (invitation_id, name_key)
);

create index if not exists game_scores_invitation_rank_idx
  on public.game_scores (invitation_id, score desc, updated_at asc);

-- 6.7) Legacy server-only key/value settings (`photobooth_auto_approve`)
create table if not exists public.app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

-- ── 7) Commercial Billing, Orders, Entitlements & Audit Logs ────────────────
create table if not exists public.packages (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique check (code ~ '^[a-z0-9][a-z0-9_-]{1,50}$'),
  name           text not null check (char_length(btrim(name)) between 1 and 120),
  tagline        text not null default '',
  kind           text not null default 'plan' check (kind in ('plan', 'addon')),
  price_idr      integer not null check (price_idr >= 0),
  billing_cycle  text not null default 'one_time' check (billing_cycle in ('one_time', 'annual')),
  entitlements   jsonb not null default '{}'::jsonb,
  is_active      boolean not null default true,
  is_featured    boolean not null default false,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  order_code        text not null unique,
  workspace_id      uuid not null references public.workspaces (id) on delete cascade,
  invitation_id     uuid references public.invitations (id) on delete set null,
  package_id        uuid not null references public.packages (id) on delete restrict,
  package_code      text not null,
  package_name      text not null,
  amount_idr        integer not null check (amount_idr >= 0),
  discount_idr      integer not null default 0 check (discount_idr >= 0),
  final_amount_idr  integer not null check (final_amount_idr >= 0),
  status            text not null default 'pending'
    check (status in ('pending', 'paid', 'expired', 'failed', 'refunded')),
  payment_provider  text not null default 'manual'
    check (payment_provider in ('manual', 'midtrans', 'xendit', 'webhook')),
  provider_ref      text unique,
  payment_note      text,
  paid_at           timestamptz,
  created_by        uuid references public.profiles (id) on delete set null,
  verified_by       uuid references public.profiles (id) on delete set null,
  metadata          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (discount_idr <= amount_idr),
  check (final_amount_idr = amount_idr - discount_idr)
);

create index if not exists orders_workspace_created_idx
  on public.orders (workspace_id, created_at desc);

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

create table if not exists public.order_events (
  id                 bigint generated always as identity primary key,
  order_id           uuid references public.orders (id) on delete cascade,
  provider           text not null,
  provider_event_id  text not null unique,
  event_type         text not null,
  payload            jsonb not null default '{}'::jsonb,
  received_at        timestamptz not null default now()
);

create index if not exists order_events_order_idx
  on public.order_events (order_id, received_at desc);

create table if not exists public.entitlements (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces (id) on delete cascade,
  invitation_id    uuid references public.invitations (id) on delete cascade,
  source_type      text not null check (source_type in ('order', 'override', 'legacy')),
  source_order_id  uuid references public.orders (id) on delete set null,
  package_code     text not null,
  features         jsonb not null default '{}'::jsonb,
  expires_at       timestamptz,
  is_active        boolean not null default true,
  granted_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create unique index if not exists entitlements_source_order_unique_idx
  on public.entitlements (source_order_id)
  where source_order_id is not null;

create index if not exists entitlements_workspace_active_idx
  on public.entitlements (workspace_id, is_active);

create table if not exists public.audit_logs (
  id             bigint generated always as identity primary key,
  actor_user_id  uuid references public.profiles (id) on delete set null,
  workspace_id   uuid references public.workspaces (id) on delete set null,
  invitation_id  uuid references public.invitations (id) on delete set null,
  action         text not null,
  target_type    text not null,
  target_id      text not null,
  diff           jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

create index if not exists audit_logs_workspace_time_idx
  on public.audit_logs (workspace_id, created_at desc);

create index if not exists audit_logs_created_idx
  on public.audit_logs (created_at desc);

-- ── 8) Security-Definer Authorization Helpers ───────────────────────────────
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and platform_role = 'platform_admin'
  );
$$;

create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws_id and user_id = auth.uid()
  );
$$;

create or replace function public.has_workspace_role(ws_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws_id
      and user_id = auth.uid()
      and role = any(allowed_roles)
  );
$$;

create or replace function public.owns_invitation(inv_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.invitations i
    join public.workspace_members m on m.workspace_id = i.workspace_id
    where i.id = inv_id
      and m.user_id = auth.uid()
      and m.role = any(allowed_roles)
  );
$$;

-- Restrict helper execution to authenticated/service roles (not anon where unnecessary)
revoke execute on function public.is_platform_admin() from public, anon;
revoke execute on function public.is_workspace_member(uuid) from public, anon;
revoke execute on function public.has_workspace_role(uuid, text[]) from public, anon;
revoke execute on function public.owns_invitation(uuid, text[]) from public, anon;

grant execute on function public.is_platform_admin() to authenticated, service_role;
grant execute on function public.is_workspace_member(uuid) to authenticated, service_role;
grant execute on function public.has_workspace_role(uuid, text[]) to authenticated, service_role;
grant execute on function public.owns_invitation(uuid, text[]) to authenticated, service_role;

-- ── 9) Auth Signup Trigger & Protective Triggers ────────────────────────────

-- 9.1) Auto-create public.profiles row on Supabase Auth signup (ALWAYS role='user')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
begin
  v_full_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    ''
  );

  insert into public.profiles (id, full_name, platform_role)
  values (new.id, left(v_full_name, 120), 'user')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 9.2) Block self-escalation of `profiles.platform_role`
create or replace function public.profiles_protect_platform_role()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.platform_role := 'user';
    elsif new.platform_role is distinct from old.platform_role then
      raise exception 'platform_role cannot be modified directly';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_platform_role on public.profiles;
create trigger profiles_protect_platform_role
  before insert or update on public.profiles
  for each row execute function public.profiles_protect_platform_role();

-- 9.3) Prevent workspace owners from reassigning `owner_id` or `slug` directly
create or replace function public.workspaces_protect_immutable_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'workspace owner_id cannot be modified directly';
    end if;
    if new.slug is distinct from old.slug then
      raise exception 'workspace slug cannot be modified directly';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists workspaces_protect_immutable_fields on public.workspaces;
create trigger workspaces_protect_immutable_fields
  before update on public.workspaces
  for each row execute function public.workspaces_protect_immutable_fields();

-- 9.4) Protect server-controlled fields on `invitations`
create or replace function public.invitations_protect_server_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.is_legacy_root := false;
      new.custom_domain_verified_at := null;
      new.custom_domain_verification_token := null;
      if new.status = 'suspended' then
        raise exception 'status suspended can only be set by platform administrators';
      end if;
    else
      if new.is_legacy_root is distinct from old.is_legacy_root then
        raise exception 'is_legacy_root cannot be modified directly';
      end if;
      if new.workspace_id is distinct from old.workspace_id then
        raise exception 'workspace_id cannot be modified directly';
      end if;
      if new.custom_domain_verified_at is distinct from old.custom_domain_verified_at
         or new.custom_domain_verification_token is distinct from old.custom_domain_verification_token then
        raise exception 'custom domain verification fields are server-managed';
      end if;
      if new.status = 'suspended' or (old.status = 'suspended' and new.status is distinct from old.status) then
        raise exception 'suspended invitations can only be changed by platform administrators';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists invitations_protect_server_fields on public.invitations;
create trigger invitations_protect_server_fields
  before insert or update on public.invitations
  for each row execute function public.invitations_protect_server_fields();

-- 9.5) Protect server-managed fields on `guest_links`
create or replace function public.guest_links_protect_server_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'anon' then
    raise exception 'Direct anonymous writes to guest_links are not permitted';
  end if;

  if tg_op = 'INSERT' then
    if new.access_token is null or btrim(new.access_token) = '' then
      new.access_token := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
    end if;
    if new.qr_token is null or btrim(new.qr_token) = '' then
      new.qr_token := replace(gen_random_uuid()::text, '-', '');
    end if;
    if current_user = 'authenticated' then
      new.wa_status := 'pending';
      new.wa_sent_at := null;
      new.wa_message_id := null;
      new.wa_error := null;
      new.first_viewed_at := null;
      new.last_viewed_at := null;
      new.view_count := 0;
    end if;
  elsif current_user = 'authenticated' then
    new.access_token := old.access_token;
    new.qr_token := old.qr_token;
    new.wa_status := old.wa_status;
    new.wa_sent_at := old.wa_sent_at;
    new.wa_message_id := old.wa_message_id;
    new.wa_error := old.wa_error;
    new.first_viewed_at := old.first_viewed_at;
    new.last_viewed_at := old.last_viewed_at;
    new.view_count := old.view_count;
  end if;
  return new;
end;
$$;

drop trigger if exists guest_links_protect_category on public.guest_links;
drop trigger if exists guest_links_protect_server_fields on public.guest_links;
create trigger guest_links_protect_server_fields
  before insert or update on public.guest_links
  for each row execute function public.guest_links_protect_server_fields();

-- 9.6) Prevent anon/authenticated tampering with `rsvp_guests.event_responses`
create or replace function public.rsvp_guests_protect_event_responses()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    new.event_responses := null;
  end if;
  return new;
end;
$$;

drop trigger if exists rsvp_guests_protect_event_responses on public.rsvp_guests;
create trigger rsvp_guests_protect_event_responses
  before insert or update on public.rsvp_guests
  for each row execute function public.rsvp_guests_protect_event_responses();

-- 9.7) Auto-maintain `updated_at` timestamps
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists workspaces_set_updated_at on public.workspaces;
create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

drop trigger if exists templates_set_updated_at on public.templates;
create trigger templates_set_updated_at
  before update on public.templates
  for each row execute function public.set_updated_at();

drop trigger if exists invitations_set_updated_at on public.invitations;
create trigger invitations_set_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

drop trigger if exists invitation_events_set_updated_at on public.invitation_events;
create trigger invitation_events_set_updated_at
  before update on public.invitation_events
  for each row execute function public.set_updated_at();

drop trigger if exists rundown_items_set_updated_at on public.rundown_items;
create trigger rundown_items_set_updated_at
  before update on public.rundown_items
  for each row execute function public.set_updated_at();

drop trigger if exists game_scores_set_updated_at on public.game_scores;
create trigger game_scores_set_updated_at
  before update on public.game_scores
  for each row execute function public.set_updated_at();

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

drop trigger if exists packages_set_updated_at on public.packages;
create trigger packages_set_updated_at
  before update on public.packages
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists entitlements_set_updated_at on public.entitlements;
create trigger entitlements_set_updated_at
  before update on public.entitlements
  for each row execute function public.set_updated_at();

-- ── 10) Server-Only RPC Used by `/api/guest-view` ───────────────────────────
-- Preserves exact parameter signature `{ guest_slug }` called in
-- `app/api/guest-view/route.ts` and restricts execution to `service_role`.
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
     set view_count = view_count + 1,
         first_viewed_at = coalesce(first_viewed_at, now()),
         last_viewed_at = now()
   where invitation_id = v_legacy_id
     and slug = btrim(guest_slug);
end;
$$;

revoke execute on function public.record_guest_view(text) from public, anon, authenticated;
grant execute on function public.record_guest_view(text) to service_role;

-- ── 11) Enable Row Level Security (RLS) on Every Public Table ───────────────
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.templates enable row level security;
alter table public.template_versions enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_revisions enable row level security;
alter table public.guest_categories enable row level security;
alter table public.invitation_events enable row level security;
alter table public.invitation_assets enable row level security;
alter table public.guest_links enable row level security;
alter table public.rsvp_guests enable row level security;
alter table public.wishes enable row level security;
alter table public.photobooth_photos enable row level security;
alter table public.rundown_items enable row level security;
alter table public.game_scores enable row level security;
alter table public.app_settings enable row level security;
alter table public.packages enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.entitlements enable row level security;
alter table public.audit_logs enable row level security;

-- ── 11.1) Explicit Schema, Table & Sequence Privileges ─────────────────────
-- PostgreSQL evaluates GRANT privileges BEFORE RLS policies. Explicitly grant
-- least-privilege access so fresh Supabase projects never hit 42501
-- ("permission denied for table ...") even when default privileges are strict.
grant usage on schema public to anon, authenticated, service_role;

-- Reset broad privileges on all application tables before applying exact grants
revoke all on
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.templates,
  public.template_versions,
  public.invitations,
  public.invitation_revisions,
  public.guest_categories,
  public.invitation_events,
  public.invitation_assets,
  public.guest_links,
  public.rsvp_guests,
  public.wishes,
  public.photobooth_photos,
  public.rundown_items,
  public.game_scores,
  public.app_settings,
  public.packages,
  public.orders,
  public.order_events,
  public.entitlements,
  public.audit_logs
from anon, authenticated;

-- Server-side service_role: full DML (bypasses RLS) + sequences
grant select, insert, update, delete on
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.templates,
  public.template_versions,
  public.invitations,
  public.invitation_revisions,
  public.guest_categories,
  public.invitation_events,
  public.invitation_assets,
  public.guest_links,
  public.rsvp_guests,
  public.wishes,
  public.photobooth_photos,
  public.rundown_items,
  public.game_scores,
  public.app_settings,
  public.packages,
  public.orders,
  public.order_events,
  public.entitlements,
  public.audit_logs
to service_role;

grant usage, select on all sequences in schema public to service_role;

-- Anonymous public reads only (further filtered by RLS policies below)
grant select on
  public.templates,
  public.template_versions,
  public.packages,
  public.wishes,
  public.photobooth_photos
to anon;

-- Authenticated users: least-privilege DML matching RLS policies & app code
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
grant select, insert, update, delete on public.packages to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_events to authenticated;
grant select, insert, update, delete on public.entitlements to authenticated;
grant select, insert on public.audit_logs to authenticated;

-- Identity/serial sequences needed for authenticated inserts (e.g. guest_links,
-- rundown_items, audit_logs); RLS still restricts every table write.
grant usage, select on all sequences in schema public to authenticated;

-- Keep future tables/sequences accessible to service_role
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;


-- ── 12) RLS Policies ────────────────────────────────────────────────────────

-- 12.1) profiles
drop policy if exists "profiles_self_read" on public.profiles;
create policy "profiles_self_read"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_platform_admin());

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 12.2) workspaces & workspace_members
drop policy if exists "workspaces_member_read" on public.workspaces;
create policy "workspaces_member_read"
  on public.workspaces for select to authenticated
  using (public.is_workspace_member(id) or public.is_platform_admin());

drop policy if exists "workspaces_owner_update" on public.workspaces;
create policy "workspaces_owner_update"
  on public.workspaces for update to authenticated
  using (public.has_workspace_role(id, array['owner']))
  with check (public.has_workspace_role(id, array['owner']));

drop policy if exists "workspace_members_read" on public.workspace_members;
create policy "workspace_members_read"
  on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists "workspace_members_owner_manage" on public.workspace_members;
create policy "workspace_members_owner_manage"
  on public.workspace_members for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner']))
  with check (public.has_workspace_role(workspace_id, array['owner']));

-- 12.3) templates & template_versions
drop policy if exists "templates_public_read_published" on public.templates;
create policy "templates_public_read_published"
  on public.templates for select to anon, authenticated
  using (status = 'published' or public.is_platform_admin());

drop policy if exists "templates_platform_admin_write" on public.templates;
create policy "templates_platform_admin_write"
  on public.templates for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "template_versions_public_read_published" on public.template_versions;
create policy "template_versions_public_read_published"
  on public.template_versions for select to anon, authenticated
  using (
    public.is_platform_admin()
    or exists (
      select 1 from public.templates t
      where t.id = template_versions.template_id and t.status = 'published'
    )
  );

drop policy if exists "template_versions_platform_admin_write" on public.template_versions;
create policy "template_versions_platform_admin_write"
  on public.template_versions for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- 12.4) invitations & invitation_revisions
drop policy if exists "invitations_member_read" on public.invitations;
create policy "invitations_member_read"
  on public.invitations for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists "invitations_owner_editor_write" on public.invitations;
create policy "invitations_owner_editor_write"
  on public.invitations for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']));

drop policy if exists "invitation_revisions_editor_read" on public.invitation_revisions;
create policy "invitation_revisions_editor_read"
  on public.invitation_revisions for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']) or public.is_platform_admin());

drop policy if exists "invitation_revisions_editor_insert" on public.invitation_revisions;
create policy "invitation_revisions_editor_insert"
  on public.invitation_revisions for insert to authenticated
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

-- 12.5) guest_categories, invitation_events, invitation_assets
drop policy if exists "guest_categories_tenant_read" on public.guest_categories;
create policy "guest_categories_tenant_read"
  on public.guest_categories for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "guest_categories_tenant_all" on public.guest_categories;
create policy "guest_categories_tenant_all"
  on public.guest_categories for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

drop policy if exists "invitation_events_tenant_read" on public.invitation_events;
create policy "invitation_events_tenant_read"
  on public.invitation_events for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "invitation_events_tenant_all" on public.invitation_events;
create policy "invitation_events_tenant_all"
  on public.invitation_events for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

drop policy if exists "invitation_assets_tenant_read" on public.invitation_assets;
create policy "invitation_assets_tenant_read"
  on public.invitation_assets for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists "invitation_assets_tenant_all" on public.invitation_assets;
create policy "invitation_assets_tenant_all"
  on public.invitation_assets for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']));

-- 12.6) guest_links (NO anon access; tenant-scoped for authenticated users)
drop policy if exists "guest_links_tenant_select" on public.guest_links;
create policy "guest_links_tenant_select"
  on public.guest_links for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "guest_links_tenant_write" on public.guest_links;
create policy "guest_links_tenant_write"
  on public.guest_links for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

-- 12.7) rsvp_guests (INSERT strictly via POST /api/rsvp using service_role)
drop policy if exists "rsvp_guests_tenant_read" on public.rsvp_guests;
create policy "rsvp_guests_tenant_read"
  on public.rsvp_guests for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "rsvp_guests_tenant_delete" on public.rsvp_guests;
create policy "rsvp_guests_tenant_delete"
  on public.rsvp_guests for delete to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']));

-- 12.8) wishes (INSERT strictly via POST /api/wishes using service_role)
drop policy if exists "wishes_public_read_approved" on public.wishes;
create policy "wishes_public_read_approved"
  on public.wishes for select to anon, authenticated
  using (
    status = 'approved'
    and exists (
      select 1 from public.invitations i
      where i.id = wishes.invitation_id and i.status = 'published'
    )
  );

drop policy if exists "wishes_tenant_read" on public.wishes;
create policy "wishes_tenant_read"
  on public.wishes for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "wishes_tenant_moderate" on public.wishes;
create policy "wishes_tenant_moderate"
  on public.wishes for update to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

drop policy if exists "wishes_tenant_delete" on public.wishes;
create policy "wishes_tenant_delete"
  on public.wishes for delete to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

-- 12.9) photobooth_photos (INSERT strictly via POST /api/photobooth/submit)
drop policy if exists "photobooth_public_read_approved" on public.photobooth_photos;
create policy "photobooth_public_read_approved"
  on public.photobooth_photos for select to anon, authenticated
  using (
    status = 'approved'
    and exists (
      select 1 from public.invitations i
      where i.id = photobooth_photos.invitation_id and i.status = 'published'
    )
  );

drop policy if exists "photobooth_tenant_read" on public.photobooth_photos;
create policy "photobooth_tenant_read"
  on public.photobooth_photos for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "photobooth_tenant_moderate" on public.photobooth_photos;
create policy "photobooth_tenant_moderate"
  on public.photobooth_photos for update to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

drop policy if exists "photobooth_tenant_delete" on public.photobooth_photos;
create policy "photobooth_tenant_delete"
  on public.photobooth_photos for delete to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

-- 12.10) rundown_items & game_scores
drop policy if exists "rundown_tenant_read" on public.rundown_items;
create policy "rundown_tenant_read"
  on public.rundown_items for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "rundown_tenant_write" on public.rundown_items;
create policy "rundown_tenant_write"
  on public.rundown_items for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

drop policy if exists "game_scores_tenant_read" on public.game_scores;
create policy "game_scores_tenant_read"
  on public.game_scores for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

-- `app_settings`: intentionally zero policies (service_role only)

-- 12.11) packages, orders, order_events, entitlements (server-validated billing)
drop policy if exists "packages_public_read_active" on public.packages;
create policy "packages_public_read_active"
  on public.packages for select to anon, authenticated
  using (is_active = true or public.is_platform_admin());

drop policy if exists "packages_platform_admin_write" on public.packages;
create policy "packages_platform_admin_write"
  on public.packages for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "orders_member_select" on public.orders;
create policy "orders_member_select"
  on public.orders for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

-- Order creation goes through server endpoint (`service_role`) to guarantee
-- authoritative package pricing; no direct client INSERT policy is granted.
drop policy if exists "orders_platform_admin_update" on public.orders;
create policy "orders_platform_admin_update"
  on public.orders for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "order_events_platform_admin_read" on public.order_events;
create policy "order_events_platform_admin_read"
  on public.order_events for select to authenticated
  using (public.is_platform_admin());

drop policy if exists "entitlements_member_select" on public.entitlements;
create policy "entitlements_member_select"
  on public.entitlements for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists "entitlements_platform_admin_write" on public.entitlements;
create policy "entitlements_platform_admin_write"
  on public.entitlements for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- 12.12) audit_logs (append-only via service_role or platform_admin)
drop policy if exists "audit_logs_owner_read" on public.audit_logs;
create policy "audit_logs_owner_read"
  on public.audit_logs for select to authenticated
  using (
    public.is_platform_admin()
    or (workspace_id is not null and public.has_workspace_role(workspace_id, array['owner']))
  );

drop policy if exists "audit_logs_platform_admin_insert" on public.audit_logs;
create policy "audit_logs_platform_admin_insert"
  on public.audit_logs for insert to authenticated
  with check (public.is_platform_admin());

-- ── 13) Storage Buckets & Policies ──────────────────────────────────────────

-- 13.1) `photobooth` bucket (guest JPEG uploads + public wall display)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'photobooth',
  'photobooth',
  true,
  5242880,
  array['image/jpeg']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg'];

-- 13.2) `invitation-media` bucket (tenant Visual Studio images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invitation-media',
  'invitation-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Clean legacy duplicate policies if present
drop policy if exists "photobooth admin delete files" on storage.objects;
drop policy if exists "photobooth admin deletes files" on storage.objects;
drop policy if exists "photobooth guests upload" on storage.objects;

-- `photobooth` SELECT (public display for PhotoWall)
drop policy if exists "photobooth_public_read" on storage.objects;
create policy "photobooth_public_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'photobooth');

-- `photobooth` INSERT (supports tenant `invitations/<uuid>/photos/<uuid>.jpg`
-- and legacy root `<uuid>.jpg` ONLY when a published target invitation exists)
drop policy if exists "photobooth_guest_upload" on storage.objects;
create policy "photobooth_guest_upload"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'photobooth'
    and (
      case
        when name ~ '^invitations/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/photos/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$'
          then exists (
            select 1 from public.invitations i
            where i.id = ((storage.foldername(name))[2])::uuid
              and i.status = 'published'
          )
        when name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$'
          then exists (
            select 1 from public.invitations i
            where i.is_legacy_root = true
              and i.status = 'published'
          )
        else false
      end
    )
  );

-- `photobooth` DELETE (tenant moderators/editors/owners only)
drop policy if exists "photobooth_tenant_delete_files" on storage.objects;
create policy "photobooth_tenant_delete_files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'photobooth'
    and case
      when (storage.foldername(name))[1] = 'invitations'
       and (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        then public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor', 'moderator'])
      else false
    end
  );

-- `invitation-media` SELECT, INSERT, DELETE
drop policy if exists "invitation_media_public_read" on storage.objects;
create policy "invitation_media_public_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'invitation-media');

drop policy if exists "invitation_media_tenant_upload" on storage.objects;
create policy "invitation_media_tenant_upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'invitation-media'
    and case
      when (storage.foldername(name))[1] = 'invitations'
       and (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        then public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor'])
      else false
    end
  );

drop policy if exists "invitation_media_tenant_delete" on storage.objects;
create policy "invitation_media_tenant_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'invitation-media'
    and case
      when (storage.foldername(name))[1] = 'invitations'
       and (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        then public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor'])
      else false
    end
  );

-- ── 14) Supabase Realtime Publication ───────────────────────────────────────
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.photobooth_photos;
    exception
      when duplicate_object then null;
    end;
  end if;
end $$;

-- ── 15) Safe Idempotent Seed Data (NO PII / NO Credentials) ─────────────────

-- 15.1) Default PhotoBooth moderation setting (manual review by default)
insert into public.app_settings (key, value)
values ('photobooth_auto_approve', 'false'::jsonb)
on conflict (key) do nothing;

-- 15.2) Canonical launch packages (matches src/modules/billing/packages-catalog.ts)
insert into public.packages (code, name, tagline, kind, price_idr, billing_cycle, entitlements, is_active, is_featured, sort_order)
values
  (
    'free-draft',
    'Draft Gratis',
    'Untuk mencoba editor & menyusun konsep undangan.',
    'plan',
    0,
    'one_time',
    '{
      "maxInvitations": 1,
      "maxGuests": 25,
      "maxStorageMb": 25,
      "canPublish": false,
      "photoBooth": false,
      "photoWall": false,
      "whatsappBlast": false,
      "removeBranding": false,
      "premiumTemplates": false,
      "customDomain": false
    }'::jsonb,
    true,
    false,
    10
  ),
  (
    'standard',
    'Standard',
    'Untuk pasangan yang ingin segera menerbitkan undangan elegan.',
    'plan',
    149000,
    'one_time',
    '{
      "maxInvitations": 1,
      "maxGuests": 300,
      "maxStorageMb": 200,
      "canPublish": true,
      "photoBooth": true,
      "photoWall": false,
      "whatsappBlast": false,
      "removeBranding": false,
      "premiumTemplates": false,
      "customDomain": false
    }'::jsonb,
    true,
    false,
    20
  ),
  (
    'premium',
    'Premium',
    'Untuk perayaan lengkap dengan PhotoWall, WA Blast, dan semua template.',
    'plan',
    299000,
    'one_time',
    '{
      "maxInvitations": 3,
      "maxGuests": 1500,
      "maxStorageMb": 1000,
      "canPublish": true,
      "photoBooth": true,
      "photoWall": true,
      "whatsappBlast": true,
      "removeBranding": true,
      "premiumTemplates": true,
      "customDomain": true
    }'::jsonb,
    true,
    true,
    30
  ),
  (
    'addon-photobooth-wall',
    'Add-on PhotoBooth & Wall',
    'Aktifkan PhotoBooth dan layar PhotoWall realtime di venue.',
    'addon',
    99000,
    'one_time',
    '{
      "photoBooth": true,
      "photoWall": true,
      "maxStorageMb": 500
    }'::jsonb,
    true,
    false,
    40
  ),
  (
    'addon-custom-domain',
    'Add-on Custom Domain',
    'Gunakan domain pribadi (mis. nama-pasangan.id) untuk undangan.',
    'addon',
    129000,
    'annual',
    '{
      "customDomain": true
    }'::jsonb,
    true,
    false,
    50
  )
on conflict (code) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  kind = excluded.kind,
  price_idr = excluded.price_idr,
  billing_cycle = excluded.billing_cycle,
  entitlements = excluded.entitlements,
  sort_order = excluded.sort_order,
  updated_at = now();

-- ============================================================================
-- 16) OPTIONAL MANUAL STEPS (DO NOT AUTO-EXECUTE WITH PLACEHOLDERS)
-- ============================================================================
-- See `docs/SUPABASE_SETUP.md` for:
--   A) Promoting an existing Supabase Auth user to `platform_admin`.
--   B) Seeding the legacy Agung & Tika root invitation (`is_legacy_root = true`)
--      with its `kudus`/`wonogiri` guest categories and `akad-resepsi` /
--      `ngunduh-mantu` events ONLY after creating the real owner account.
-- ============================================================================
