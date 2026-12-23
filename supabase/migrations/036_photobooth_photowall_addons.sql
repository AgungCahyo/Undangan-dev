-- ============================================================================
-- Migration 036: Paid PhotoBooth & PhotoWall Add-ons (Personal & Reseller)
-- ============================================================================
-- NON-DESTRUCTIVE & IDEMPOTENT:
--   1. Protects ALL existing Personal customers (basic/premium/standard/legacy)
--      by backfilling any missing `entitlements` rows from historical paid orders
--      BEFORE updating `public.packages` for NEW customers.
--   2. Protects ALL existing already-published Reseller invitations by granting
--      a non-expiring legacy entitlement (`reseller-legacy-photo`) carrying
--      `photoBooth: true` and `photoWall: true`.
--   3. Updates `basic` (Rp49.000) and `premium` (Rp89.000) package templates
--      for NEW Personal purchases only (`photoBooth: false, photoWall: false`).
--      Prices and 12-month durations are NOT changed.
--   4. Seeds 3 Personal add-on SKUs (`addon-photobooth`, `addon-photowall`,
--      `addon-photobooth-bundle`) as INACTIVE (`is_active = false`, `price_idr = 0`)
--      awaiting owner price approval.
--   5. Adds `public.reseller_addon_configs` for admin-configurable Reseller
--      point add-ons (`photobooth`, `photowall`, `photobooth_bundle`), seeded
--      as INACTIVE (`is_active = false`, `point_cost = 0`) awaiting approval.
--      NO separate reseller add-on balance is created (uses existing points).
-- ============================================================================

-- 1) Protect legacy Personal paid orders (only insert if missing; NEVER overwrite)
insert into public.entitlements (
  workspace_id,
  invitation_id,
  source_type,
  source_order_id,
  package_code,
  features,
  expires_at,
  is_active
)
select
  o.workspace_id,
  o.invitation_id,
  'order',
  o.id,
  o.package_code,
  case
    when o.package_code = 'premium' then
      '{"maxInvitations":1,"maxGuests":null,"maxStorageMb":1000,"canPublish":true,"photoBooth":true,"photoWall":true,"whatsappBlast":false,"removeBranding":true,"premiumTemplates":true,"customDomain":false,"backgroundMusic":true,"syncedLyrics":true,"miniGame":true}'::jsonb
    when o.package_code = 'addon-photobooth-wall' then
      '{"photoBooth":true,"photoWall":true,"maxStorageMb":500}'::jsonb
    when o.package_code = 'standard' then
      '{"maxInvitations":1,"maxGuests":300,"maxStorageMb":200,"canPublish":true,"photoBooth":true,"photoWall":false,"whatsappBlast":false,"removeBranding":false,"premiumTemplates":false,"customDomain":false,"backgroundMusic":true,"syncedLyrics":false,"miniGame":false}'::jsonb
    else
      '{"maxInvitations":1,"maxGuests":null,"maxStorageMb":200,"canPublish":true,"photoBooth":true,"photoWall":false,"whatsappBlast":false,"removeBranding":false,"premiumTemplates":false,"customDomain":false,"backgroundMusic":true,"syncedLyrics":false,"miniGame":false}'::jsonb
  end,
  null,
  true
from public.orders o
where o.status = 'paid'
  and o.package_code in ('basic', 'premium', 'standard', 'addon-photobooth-wall')
  and not exists (
    select 1 from public.entitlements e
    where e.source_order_id = o.id
  );

-- 2) Ensure existing reseller legacy photo entitlements are preserved cleanly
--    for every reseller/whitelabel invitation already published before this change.
insert into public.entitlements (
  workspace_id,
  invitation_id,
  source_type,
  package_code,
  features,
  expires_at,
  is_active,
  source_ref
)
select
  i.workspace_id,
  i.id,
  'legacy',
  'reseller-legacy-photo',
  '{"photoBooth":true,"photoWall":true}'::jsonb,
  null,
  true,
  'reseller-legacy-photo:' || i.id::text
from public.invitations i
join public.workspaces w on w.id = i.workspace_id
where w.tenant_type in ('reseller', 'whitelabel')
  and i.is_legacy_root = false
  and i.status = 'published'
  and not exists (
    select 1 from public.entitlements e
    where e.invitation_id = i.id
      and e.source_ref = 'reseller-legacy-photo:' || i.id::text
  );

-- 3) Update `basic` and `premium` package catalog definitions for NEW Personal purchases ONLY.
--    Prices (Rp49.000 / Rp89.000) and 12-month lifecycle remain unchanged.
--    Existing rows in `public.entitlements` and `public.orders` are NOT touched.
update public.packages
set
  tagline = 'Terbitkan undangan 12 bulan dengan tamu tak terbatas, musik latar, galeri, RSVP, dan bebas edit. PhotoBooth & PhotoWall tersedia sebagai add-on.',
  entitlements = coalesce(entitlements, '{}'::jsonb) || '{"photoBooth":false,"photoWall":false}'::jsonb,
  price_version = coalesce(price_version, 1) + 1,
  updated_at = now()
where code = 'basic';

update public.packages
set
  tagline = 'Semua fitur Basic plus template premium, lirik tersinkron, Mini Game, tanpa label KalaNikah, dan ruang media 1.000 MB. PhotoBooth & PhotoWall tersedia sebagai add-on.',
  entitlements = coalesce(entitlements, '{}'::jsonb) || '{"photoBooth":false,"photoWall":false}'::jsonb,
  price_version = coalesce(price_version, 1) + 1,
  updated_at = now()
where code = 'premium';

-- 4) Seed Personal PhotoBooth & PhotoWall add-on SKUs (INACTIVE until owner approves pricing)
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
values
  (
    'addon-photobooth',
    'Add-on PhotoBooth',
    'Aktifkan kamera PhotoBooth tamu untuk undangan ini. Mengikuti masa aktif publikasi undangan.',
    'addon',
    0,
    'one_time',
    '{"photoBooth":true}'::jsonb,
    false,
    false,
    42,
    1
  ),
  (
    'addon-photowall',
    'Add-on PhotoWall',
    'Aktifkan layar Live PhotoWall untuk venue acara. Mengikuti masa aktif publikasi undangan.',
    'addon',
    0,
    'one_time',
    '{"photoWall":true}'::jsonb,
    false,
    false,
    44,
    1
  ),
  (
    'addon-photobooth-bundle',
    'Bundel PhotoBooth & PhotoWall',
    'Aktifkan PhotoBooth tamu dan Live PhotoWall sekaligus. Mengikuti masa aktif publikasi undangan.',
    'addon',
    0,
    'one_time',
    '{"photoBooth":true,"photoWall":true}'::jsonb,
    false,
    false,
    46,
    1
  )
on conflict (code) do nothing;

-- 5) Admin-configurable Reseller Point Add-ons (uses existing `reseller_point_accounts` balance)
create table if not exists public.reseller_addon_configs (
  code          text primary key check (code in ('photobooth', 'photowall', 'photobooth_bundle')),
  name          text not null check (char_length(btrim(name)) between 2 and 80),
  description   text not null default '',
  features      jsonb not null default '{}'::jsonb,
  point_cost    integer not null default 0 check (point_cost >= 0),
  is_active     boolean not null default false,
  sort_order    integer not null default 10,
  updated_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Seed INACTIVE draft rows (`point_cost = 0`, `is_active = false`) — owner sets approved costs later
insert into public.reseller_addon_configs (code, name, description, features, point_cost, is_active, sort_order)
values
  (
    'photobooth',
    'Add-on PhotoBooth',
    'Aktifkan fitur kamera PhotoBooth tamu untuk satu undangan klien. Tetap aktif saat undangan diaktifkan ulang.',
    '{"photoBooth":true}'::jsonb,
    0,
    false,
    10
  ),
  (
    'photowall',
    'Add-on PhotoWall',
    'Aktifkan layar Live PhotoWall venue untuk satu undangan klien. Tetap aktif saat undangan diaktifkan ulang.',
    '{"photoWall":true}'::jsonb,
    0,
    false,
    20
  ),
  (
    'photobooth_bundle',
    'Bundel PhotoBooth & PhotoWall',
    'Aktifkan PhotoBooth dan PhotoWall sekaligus untuk satu undangan klien. Tetap aktif saat undangan diaktifkan ulang.',
    '{"photoBooth":true,"photoWall":true}'::jsonb,
    0,
    false,
    30
  )
on conflict (code) do nothing;

alter table public.reseller_addon_configs enable row level security;

drop policy if exists "reseller_addon_configs_read" on public.reseller_addon_configs;
create policy "reseller_addon_configs_read"
  on public.reseller_addon_configs for select to authenticated
  using (
    public.is_platform_admin()
    or (
      is_active = true
      and exists (
        select 1
        from public.workspace_members wm
        join public.workspaces w on w.id = wm.workspace_id
        where wm.user_id = auth.uid()
          and w.tenant_type in ('reseller', 'whitelabel')
      )
    )
  );

drop policy if exists "reseller_addon_configs_admin_write" on public.reseller_addon_configs;
create policy "reseller_addon_configs_admin_write"
  on public.reseller_addon_configs for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

grant select on public.reseller_addon_configs to authenticated;
grant all on public.reseller_addon_configs to service_role;
