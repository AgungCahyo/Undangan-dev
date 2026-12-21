-- 029_commercial_pricing_and_publication_duration.sql
-- Additive, idempotent migration implementing OD-01, OD-02, OD-03, and OD-07 baseline:
--   1. Adds `basic` (Rp49.000, 12 months from first publish)
--   2. Updates `premium` (Rp89.000, removes bundled `customDomain`)
--   3. Soft-deactivates legacy `standard` (`is_active = false`) without deleting rows
--      so historical `orders` snapshots remain intact
--   4. Adds `price_version` columns to `packages` and `orders`
--   5. Adds publication lifecycle columns to `invitations` (reusing existing `expires_at`
--      from migration 016) with additive indexes for future expiration/renewal jobs
--
-- SAFE BY DESIGN: Does NOT auto-expire or archive any existing live invitation.

-- 1) Optional price versioning columns (backward compatible)
alter table public.packages
  add column if not exists price_version integer not null default 1 check (price_version >= 1);

alter table public.orders
  add column if not exists price_version integer check (price_version is null or price_version >= 1);

-- 2) Soft-deactivate legacy `standard` SKU (preserve row for historic FKs/snapshots)
update public.packages
set
  is_active = false,
  updated_at = now()
where code = 'standard';

-- 3) Upsert canonical `basic` plan (Rp49.000, 12 months from first publish)
insert into public.packages (
  code,
  name,
  tagline,
  kind,
  price_idr,
  billing_cycle,
  entitlements,
  is_active,
  is_featured,
  sort_order,
  price_version
)
values (
  'basic',
  'Basic',
  'Template gratis, musik latar, galeri, RSVP, dan edit selama 12 bulan sejak terbit.',
  'plan',
  49000,
  'annual',
  jsonb_build_object(
    'maxInvitations', 1,
    'maxGuests', 300,
    'maxStorageMb', 200,
    'canPublish', true,
    'photoBooth', true,
    'photoWall', false,
    'whatsappBlast', false,
    'removeBranding', false,
    'premiumTemplates', false,
    'customDomain', false,
    'backgroundMusic', true,
    'syncedLyrics', false,
    'miniGame', false
  ),
  true,
  false,
  20,
  2
)
on conflict (code) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  kind = excluded.kind,
  price_idr = excluded.price_idr,
  billing_cycle = excluded.billing_cycle,
  entitlements = excluded.entitlements,
  is_active = excluded.is_active,
  is_featured = excluded.is_featured,
  sort_order = excluded.sort_order,
  price_version = excluded.price_version,
  updated_at = now();

-- 4) Update `premium` plan (Rp89.000, 12 months from first publish, NO bundled customDomain)
insert into public.packages (
  code,
  name,
  tagline,
  kind,
  price_idr,
  billing_cycle,
  entitlements,
  is_active,
  is_featured,
  sort_order,
  price_version
)
values (
  'premium',
  'Premium',
  'Semua fitur Basic ditambah template premium, lirik tersinkronisasi, dan mini game.',
  'plan',
  89000,
  'annual',
  jsonb_build_object(
    'maxInvitations', 1,
    'maxGuests', 1500,
    'maxStorageMb', 1000,
    'canPublish', true,
    'photoBooth', true,
    'photoWall', true,
    'whatsappBlast', true,
    'removeBranding', true,
    'premiumTemplates', true,
    'customDomain', false,
    'backgroundMusic', true,
    'syncedLyrics', true,
    'miniGame', true
  ),
  true,
  true,
  30,
  2
)
on conflict (code) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  kind = excluded.kind,
  price_idr = excluded.price_idr,
  billing_cycle = excluded.billing_cycle,
  entitlements = excluded.entitlements,
  is_active = excluded.is_active,
  is_featured = excluded.is_featured,
  sort_order = excluded.sort_order,
  price_version = excluded.price_version,
  updated_at = now();

-- 5) Publication lifecycle columns on `invitations` (reuses `expires_at` from migration 016)
alter table public.invitations
  add column if not exists first_published_at timestamptz,
  add column if not exists grace_ends_at      timestamptz,
  add column if not exists archived_at        timestamptz,
  add column if not exists renewal_count      integer not null default 0 check (renewal_count >= 0);

-- Backfill `first_published_at` ONLY from existing `published_at` without setting forced expiry
-- on legacy invitations so nothing live is unexpectedly affected.
update public.invitations
set first_published_at = published_at
where first_published_at is null
  and published_at is not null;

create index if not exists invitations_status_expires_idx
  on public.invitations (status, expires_at)
  where expires_at is not null;

create index if not exists invitations_status_grace_idx
  on public.invitations (status, grace_ends_at)
  where grace_ends_at is not null;

-- Keep least-privilege security posture intact:
-- `packages` and `orders` stay read-only to anon/authenticated; writes stay server/service_role only.
revoke insert, update, delete on public.packages from anon, authenticated;
revoke insert, update, delete on public.orders from anon, authenticated;
