-- ============================================================================
-- Migration 016: Core Multi-Tenancy, Invitations, Revisions & Audit Schema
-- ============================================================================
-- STATUS: READY FOR STAGING (do NOT apply directly to production until
--         live schema discovery from docs/architecture/live-database-baseline.md
--         is verified and staging backup is taken).
--
-- ADDITIVE ONLY: Does NOT alter or lock any existing tables or routes.
-- PREREQUISITE: Supabase Auth enabled (`auth.users`) + `pgcrypto` (`gen_random_uuid`).
--
-- ROLLBACK (only before live multi-tenant data exists):
--   drop table if exists public.audit_logs cascade;
--   drop table if exists public.invitation_assets cascade;
--   drop table if exists public.guest_categories cascade;
--   drop table if exists public.invitation_events cascade;
--   alter table public.invitations drop constraint if exists invitations_draft_rev_fk;
--   alter table public.invitations drop constraint if exists invitations_published_rev_fk;
--   drop table if exists public.invitation_revisions cascade;
--   drop table if exists public.invitations cascade;
--   drop table if exists public.workspace_members cascade;
--   drop table if exists public.workspaces cascade;
--   drop table if exists public.profiles cascade;
--   drop function if exists public.owns_invitation(uuid, text[]);
--   drop function if exists public.has_workspace_role(uuid, text[]);
--   drop function if exists public.is_workspace_member(uuid);
--   drop function if exists public.is_platform_admin();
-- ============================================================================

create extension if not exists pgcrypto;

-- 1) User profiles linked to Supabase Auth
create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text not null default '',
  avatar_url     text,
  platform_role  text not null default 'user'
    check (platform_role in ('user', 'support', 'platform_admin')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Prevent users from self-escalating platform_role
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

-- 2) Workspaces & memberships (supports solo couples & wedding organizer teams)
create table if not exists public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (id) on delete restrict,
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  role          text not null check (role in ('owner', 'editor', 'moderator', 'viewer')),
  created_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index if not exists workspace_members_user_idx
  on public.workspace_members (user_id);

-- 3) Invitations & versioned immutable revisions
create table if not exists public.invitations (
  id                     uuid primary key default gen_random_uuid(),
  workspace_id           uuid not null references public.workspaces (id) on delete cascade,
  slug                   text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  custom_domain          text unique,
  status                 text not null default 'draft'
    check (status in ('draft', 'published', 'archived', 'suspended')),
  is_legacy_root         boolean not null default false,
  title                  text not null check (char_length(btrim(title)) between 1 and 160),
  event_timezone         text not null default 'Asia/Jakarta',
  primary_event_date     date,
  template_id            uuid,
  template_version_id    uuid,
  draft_revision_id      uuid,
  published_revision_id  uuid,
  published_at           timestamptz,
  expires_at             timestamptz,
  settings               jsonb not null default '{}'::jsonb,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

-- At most one invitation may serve legacy root `/` and `/[guest]` routes
create unique index if not exists invitations_single_legacy_root_idx
  on public.invitations (is_legacy_root)
  where is_legacy_root = true;

create index if not exists invitations_workspace_idx
  on public.invitations (workspace_id);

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

-- 4) Tenant-scoped guest categories (replaces hardcoded kudus/wonogiri)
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

-- 5) Tenant-scoped events (replaces hardcoded src/server/events.ts)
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

-- 6) Tenant-scoped uploaded media assets
create table if not exists public.invitation_assets (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  invitation_id  uuid references public.invitations (id) on delete cascade,
  storage_path   text not null unique,
  mime_type      text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'text/plain')),
  byte_size      bigint not null check (byte_size > 0),
  width          integer,
  height         integer,
  blur_data_url  text,
  alt_text       text not null default '',
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists invitation_assets_invitation_idx
  on public.invitation_assets (invitation_id);

-- 7) Append-only audit logs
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

-- 8) Security-definer authorization helpers (safe search_path)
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

-- Enable RLS on all new tables (policies applied in migration 020)
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_revisions enable row level security;
alter table public.guest_categories enable row level security;
alter table public.invitation_events enable row level security;
alter table public.invitation_assets enable row level security;
alter table public.audit_logs enable row level security;
