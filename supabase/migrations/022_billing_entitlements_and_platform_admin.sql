-- ============================================================================
-- Migration 022: Commercialization, Billing, Entitlements & Platform Admin
-- ============================================================================
-- STATUS: READY FOR STAGING (additive only; zero impact on legacy `/` routes).
-- PREREQUISITE: Migrations 016–021 applied.
-- ============================================================================

-- 1) Packages catalog (`free`, `standard`, `premium`, add-ons)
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

-- Seed canonical launch packages idempotently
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

-- 2) Orders (server-priced; never trusted from client payload)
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
  updated_at        timestamptz not null default now()
);

create index if not exists orders_workspace_created_idx
  on public.orders (workspace_id, created_at desc);

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

-- 3) Append-only webhook/order events (idempotency guard via provider_event_id unique)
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

-- 4) Materialized workspace entitlements (derived exclusively from paid orders or platform overrides)
create table if not exists public.entitlements (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  invitation_id   uuid references public.invitations (id) on delete cascade,
  source_type     text not null check (source_type in ('order', 'override', 'legacy')),
  source_order_id uuid references public.orders (id) on delete set null,
  package_code    text not null,
  features        jsonb not null default '{}'::jsonb,
  expires_at      timestamptz,
  is_active       boolean not null default true,
  granted_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create unique index if not exists entitlements_source_order_unique_idx
  on public.entitlements (source_order_id)
  where source_order_id is not null;

create index if not exists entitlements_workspace_active_idx
  on public.entitlements (workspace_id, is_active);

-- 5) Optional custom-domain verification metadata on invitations
alter table public.invitations
  add column if not exists custom_domain_verified_at timestamptz,
  add column if not exists custom_domain_verification_token text;

-- 6) Row-Level Security policies
alter table public.packages enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.entitlements enable row level security;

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

drop policy if exists "orders_owner_insert_pending" on public.orders;
create policy "orders_owner_insert_pending"
  on public.orders for insert to authenticated
  with check (
    status = 'pending'
    and verified_by is null
    and paid_at is null
    and public.has_workspace_role(workspace_id, array['owner', 'editor'])
  );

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

drop policy if exists "audit_logs_platform_admin_read" on public.audit_logs;
create policy "audit_logs_platform_admin_read"
  on public.audit_logs for select to authenticated
  using (public.is_platform_admin());

drop policy if exists "audit_logs_platform_admin_insert" on public.audit_logs;
create policy "audit_logs_platform_admin_insert"
  on public.audit_logs for insert to authenticated
  with check (public.is_platform_admin());

-- 7) Explicit table & sequence privileges (prevents 42501 permission denied)
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.packages,
  public.orders,
  public.order_events,
  public.entitlements,
  public.audit_logs
to service_role;

grant usage, select on all sequences in schema public to service_role;

grant select on public.packages to anon;
grant select, insert, update, delete on public.packages to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_events to authenticated;
grant select, insert, update, delete on public.entitlements to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant usage, select on all sequences in schema public to authenticated;

