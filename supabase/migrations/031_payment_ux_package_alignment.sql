-- 031_payment_ux_package_alignment.sql
-- Additive, idempotent migration aligning customer packages with the refined
-- per-invitation UX & entitlement model:
--   1. Removes `maxGuests` differentiation from `basic` and `premium` (`null` = unlimited)
--   2. Keeps pricing intact (Basic Rp49.000, Premium Rp89.000, Perpanjangan Rp29.000, Custom Domain Rp129.000)
--   3. Ensures Basic & Premium descriptions reflect only genuinely implemented features
--   4. Soft-deactivates `addon-photobooth-wall` (Rp99.000) because PhotoBooth is already
--      included in Basic & Premium and PhotoWall is already included in Premium (Rp89.000).
--      Historical orders/entitlements rows remain untouched.
--   5. Clarifies `addon-custom-domain` as optional and separate from publication validity.

-- 1) Update canonical `basic` plan (Rp49.000 / 12 months from first publish)
update public.packages
set
  tagline = 'Terbitkan undangan 12 bulan dengan tamu tak terbatas, musik latar, galeri, RSVP, PhotoBooth, dan bebas edit.',
  entitlements = jsonb_build_object(
    'maxInvitations', 1,
    'maxGuests', null,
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
  price_version = greatest(coalesce(price_version, 1), 3),
  updated_at = now()
where code = 'basic';

-- 2) Update canonical `premium` plan (Rp89.000 / 12 months from first publish)
update public.packages
set
  tagline = 'Semua fitur Basic plus template premium, lirik tersinkron, Mini Game, PhotoWall venue, tanpa label KalaNikah, dan ruang media 1.000 MB.',
  entitlements = jsonb_build_object(
    'maxInvitations', 1,
    'maxGuests', null,
    'maxStorageMb', 1000,
    'canPublish', true,
    'photoBooth', true,
    'photoWall', true,
    'whatsappBlast', false,
    'removeBranding', true,
    'premiumTemplates', true,
    'customDomain', false,
    'backgroundMusic', true,
    'syncedLyrics', true,
    'miniGame', true
  ),
  price_version = greatest(coalesce(price_version, 1), 3),
  updated_at = now()
where code = 'premium';

-- 3) Update `free-draft` description & remove guest quota limit
update public.packages
set
  tagline = 'Buat dan ubah konsep undangan gratis tanpa batas waktu sebelum diterbitkan.',
  entitlements = jsonb_build_object(
    'maxInvitations', 1,
    'maxGuests', null,
    'maxStorageMb', 25,
    'canPublish', false,
    'photoBooth', false,
    'photoWall', false,
    'whatsappBlast', false,
    'removeBranding', false,
    'premiumTemplates', false,
    'customDomain', false,
    'backgroundMusic', true,
    'syncedLyrics', false,
    'miniGame', false
  ),
  updated_at = now()
where code = 'free-draft';

-- 4) Soft-deactivate confusing Rp99k `addon-photobooth-wall` without deleting historical data
update public.packages
set
  is_active = false,
  updated_at = now()
where code = 'addon-photobooth-wall';

-- 5) Clarify `addon-custom-domain` (optional, separate from invitation publication plan)
update public.packages
set
  tagline = 'Opsional — pakai domain pribadi sendiri (tidak menggantikan paket publikasi, aktif 1 tahun terpisah).',
  updated_at = now()
where code = 'addon-custom-domain';
