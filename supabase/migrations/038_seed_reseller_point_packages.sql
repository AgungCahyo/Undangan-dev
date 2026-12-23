-- ============================================================================
-- Migration 038: Seed Active Reseller Prepaid Point Top-up Packages
-- ============================================================================
-- Inserts 4 tiered prepaid point packages into `public.reseller_point_packages`
-- based on infrastructure cost audit (~Rp850rb/month baseline) and wholesale
-- positioning relative to Personal retail pricing:
--   - poin-5  :  5 poin — Rp125.000 (Rp25.000/poin) — Paket Pemula
--   - poin-10 : 10 poin — Rp220.000 (Rp22.000/poin) — Paket Berkembang
--   - poin-25 : 25 poin — Rp475.000 (Rp19.000/poin) — Paket Studio
--   - poin-50 : 50 poin — Rp800.000 (Rp16.000/poin) — Paket Agensi
--
-- Safe & idempotent:
--   - Uses `on conflict (code) do nothing` so any manual edits already made by
--     a platform admin in `/platform-admin` are NEVER overwritten.
-- ============================================================================

insert into public.reseller_point_packages (
  code,
  name,
  description,
  points,
  price_idr,
  is_active,
  sort_order
)
values
  (
    'poin-5',
    'Paket Pemula',
    'Cocok untuk mulai menawarkan undangan digital. Setara Rp25.000 per poin.',
    5,
    125000,
    true,
    10
  ),
  (
    'poin-10',
    'Paket Berkembang',
    'Hemat 12% untuk WO dan freelancer aktif. Setara Rp22.000 per poin.',
    10,
    220000,
    true,
    20
  ),
  (
    'poin-25',
    'Paket Studio',
    'Hemat 24% untuk vendor rutin bulanan. Setara Rp19.000 per poin.',
    25,
    475000,
    true,
    30
  ),
  (
    'poin-50',
    'Paket Agensi',
    'Hemat 36% untuk volume tinggi dan tim besar. Setara Rp16.000 per poin.',
    50,
    800000,
    true,
    40
  )
on conflict (code) do nothing;
