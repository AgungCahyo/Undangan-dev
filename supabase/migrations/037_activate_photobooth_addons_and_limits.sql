-- ============================================================================
-- Migration 037: Activate Approved PhotoBooth & PhotoWall Add-on Pricing
-- ============================================================================
-- Activates owner-approved pricing after migration 036:
--   Personal (IDR, one_time, follows invitation publication lifecycle):
--     - addon-photobooth         : Rp29.000 (is_active = true)
--     - addon-photowall          : Rp25.000 (is_active = true)
--     - addon-photobooth-bundle  : Rp45.000 (is_active = true)
--   Reseller (prepaid points from existing `reseller_point_accounts` balance):
--     - photobooth               : 1 poin   (is_active = true)
--     - photowall                : 1 poin   (is_active = true)
--     - photobooth_bundle        : 2 poin   (is_active = true)
--
-- Non-destructive & idempotent:
--   - Does NOT touch `basic`, `premium`, `orders`, or legacy `entitlements`.
--   - Prices and active flags can still be adjusted anytime from Platform Admin.
-- ============================================================================

update public.packages
set
  price_idr = 29000,
  is_active = true,
  price_version = greatest(coalesce(price_version, 1), 2),
  updated_at = now()
where code = 'addon-photobooth';

update public.packages
set
  price_idr = 25000,
  is_active = true,
  price_version = greatest(coalesce(price_version, 1), 2),
  updated_at = now()
where code = 'addon-photowall';

update public.packages
set
  price_idr = 45000,
  is_active = true,
  price_version = greatest(coalesce(price_version, 1), 2),
  updated_at = now()
where code = 'addon-photobooth-bundle';

update public.reseller_addon_configs
set
  point_cost = 1,
  is_active = true,
  updated_at = now()
where code = 'photobooth';

update public.reseller_addon_configs
set
  point_cost = 1,
  is_active = true,
  updated_at = now()
where code = 'photowall';

update public.reseller_addon_configs
set
  point_cost = 2,
  is_active = true,
  updated_at = now()
where code = 'photobooth_bundle';
