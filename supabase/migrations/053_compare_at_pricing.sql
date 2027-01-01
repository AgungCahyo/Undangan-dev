-- ============================================================================
-- Migration 053: Compare-At (Harga Coret) Pricing & Personal Price Alignment
-- ============================================================================
-- Additive, idempotent migration (does NOT modify migrations 001–052, does NOT
-- touch `orders`, `entitlements`, `BILLING_ENFORCEMENT`, `PUBLICATION_EXPIRY_ENFORCED`,
-- or any RPC from migration 052).
--
-- IMPORTANT:
--   - `price_idr` remains the SOLE charged amount used by checkout & Midtrans.
--   - `compare_at_price_idr` is display-only (strikethrough anchor price), shown
--     ONLY when `compare_at_price_idr > price_idr`.
--   - Raising Personal prices aligns retail vs wholesale positioning and
--     eliminates the `poin-5` reseller price inversion WITHOUT changing any
--     existing reseller point balance, package price, or ledger entry.
-- ============================================================================

-- 1) Add optional display-only anchor price columns
alter table public.packages
  add column if not exists compare_at_price_idr integer
  check (compare_at_price_idr is null or compare_at_price_idr >= 0);

alter table public.reseller_point_packages
  add column if not exists compare_at_price_idr bigint
  check (compare_at_price_idr is null or compare_at_price_idr >= 0);

-- 2) Update active Personal packages with approved retail & compare-at prices
--    (historical orders remain untouched because orders snapshot final_amount_idr).
update public.packages
set
  price_idr = 79000,
  compare_at_price_idr = 129000,
  price_version = coalesce(price_version, 1) + 1,
  updated_at = now()
where code = 'basic';

update public.packages
set
  price_idr = 49000,
  compare_at_price_idr = 69000,
  price_version = coalesce(price_version, 1) + 1,
  updated_at = now()
where code = 'addon-photobooth';

update public.packages
set
  price_idr = 39000,
  compare_at_price_idr = 59000,
  price_version = coalesce(price_version, 1) + 1,
  updated_at = now()
where code = 'addon-photowall';

-- Bundle compare-at is the genuine sum of individual add-on prices (49k + 39k = 88k).
update public.packages
set
  price_idr = 69000,
  compare_at_price_idr = 88000,
  price_version = coalesce(price_version, 1) + 1,
  updated_at = now()
where code = 'addon-photobooth-bundle';

update public.packages
set
  price_idr = 39000,
  compare_at_price_idr = 59000,
  price_version = coalesce(price_version, 1) + 1,
  updated_at = now()
where code = 'renewal-12m';

-- 3) Seed genuine undiscounted compare-at prices for tiered reseller point packs
--    based on `poin-5` base unit rate (Rp25.000/poin). Does NOT change `price_idr`
--    or `points` of any reseller package!
update public.reseller_point_packages
set
  compare_at_price_idr = points * 25000,
  updated_at = now()
where code in ('poin-10', 'poin-25', 'poin-50')
  and price_idr < points * 25000
  and compare_at_price_idr is null;
