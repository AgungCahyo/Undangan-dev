-- Migration 044: Standardize templates, synced lyrics, background music, and Catch the Love
-- across active Personal package definitions WITHOUT modifying historical orders,
-- granted customer entitlements, legacy `standard` archive, package prices, or
-- separate PhotoBooth/PhotoWall add-ons.

update public.packages
set entitlements = coalesce(entitlements, '{}'::jsonb) || jsonb_build_object(
  'backgroundMusic', true,
  'premiumTemplates', true,
  'syncedLyrics', true,
  'miniGame', true
)
where code in ('free-draft', 'basic', 'premium');

update public.packages
set tagline = 'Terbitkan undangan 12 bulan dengan semua template, tamu tak terbatas, musik latar, lirik tersinkron, Mini Game, galeri, RSVP, dan bebas edit. Ruang media 200 MB. PhotoBooth & PhotoWall tersedia sebagai add-on.'
where code = 'basic';

update public.packages
set tagline = 'Semua fitur Basic dengan ruang media 1.000 MB dan tanpa label KalaNikah di kaki undangan. PhotoBooth & PhotoWall tersedia sebagai add-on.'
where code = 'premium';
