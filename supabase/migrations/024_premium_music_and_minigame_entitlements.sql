-- ============================================================================
-- Migration 024: Premium Music & Mini Game Entitlements + Audio Bucket Support
-- ============================================================================
-- STATUS: ADDITIVE & IDEMPOTENT (safe on existing databases).
-- PREREQUISITE: Migrations 021 & 022 applied.
-- ============================================================================

-- 1) Keep backgroundMusic available for all plans; gate syncedLyrics and miniGame as Premium.
--    Remove any earlier combined `musicLyrics` key if migration 024 was run previously.
update public.packages
set
  entitlements = (coalesce(entitlements, '{}'::jsonb) - 'musicLyrics')
    || '{"backgroundMusic": true, "syncedLyrics": false, "miniGame": false}'::jsonb,
  updated_at = now()
where code in ('free-draft', 'standard');

update public.packages
set
  tagline = 'Untuk perayaan lengkap dengan Lirik Tersinkron, Mini Game, PhotoWall, dan WA Blast.',
  entitlements = (coalesce(entitlements, '{}'::jsonb) - 'musicLyrics')
    || '{"backgroundMusic": true, "syncedLyrics": true, "miniGame": true}'::jsonb,
  updated_at = now()
where code = 'premium';

-- 2) Allow audio uploads inside `invitation-media` bucket alongside invitation photos.
update storage.buckets
set
  file_size_limit = 15728800,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac'
  ]
where id = 'invitation-media';
