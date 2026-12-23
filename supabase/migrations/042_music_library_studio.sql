-- ============================================================================
-- Migration 042: Centralized Admin Music Library & Lyrics Synchronization Studio
-- ============================================================================
-- STATUS: ADDITIVE & IDEMPOTENT (safe on existing databases).
-- PREREQUISITE: Migrations 021, 022, 023, 024 applied.
-- ============================================================================

create table if not exists public.music_tracks (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,80}$'),
  title               text not null check (char_length(btrim(title)) between 1 and 120),
  artist              text not null check (char_length(btrim(artist)) between 1 and 120),
  description         text not null default '',
  categories          text[] not null default array['romantic']::text[],
  category_label      text not null default '',
  mood                text not null default '',
  language            text not null default 'Indonesia',
  duration_seconds    numeric(10, 2) not null default 0 check (duration_seconds >= 0),
  audio_storage_path  text,
  audio_url           text not null check (char_length(btrim(audio_url)) > 0),
  audio_mime_type     text not null default 'audio/mpeg',
  audio_byte_size     bigint not null default 0 check (audio_byte_size >= 0),
  cover_storage_path  text,
  cover_url           text,
  lyrics_lrc          text not null default '',
  lyrics_lines        jsonb not null default '[]'::jsonb,
  lyrics_status       text not null default 'none'
    check (lyrics_status in ('none', 'draft', 'published')),
  lyrics_source_url   text,
  status              text not null default 'draft'
    check (status in ('draft', 'published', 'inactive')),
  license_name        text not null default 'Lisensi Kurasi KalaNikah',
  license_code        text not null default 'kalanikah-curated-lyrics',
  license_summary     text not null default '',
  usage_scope         text not null default '',
  sort_order          integer not null default 0,
  created_by          uuid references public.profiles (id) on delete set null,
  updated_by          uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists idx_music_tracks_status_order
  on public.music_tracks (status, sort_order asc, created_at desc);

create index if not exists idx_music_tracks_audio_url
  on public.music_tracks (audio_url);

alter table public.music_tracks enable row level security;

drop policy if exists "music_tracks_public_read_published" on public.music_tracks;
create policy "music_tracks_public_read_published"
  on public.music_tracks for select to anon, authenticated
  using (status = 'published' or public.is_platform_admin());

drop policy if exists "music_tracks_platform_admin_write" on public.music_tracks;
create policy "music_tracks_platform_admin_write"
  on public.music_tracks for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Explicit table privileges (PostgreSQL checks GRANT before RLS policies)
grant select on public.music_tracks to anon, authenticated;
grant insert, update, delete on public.music_tracks to authenticated;
grant select, insert, update, delete on public.music_tracks to service_role;

-- Ensure invitation-media bucket permits admin library uploads under library/*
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

drop policy if exists "invitation_media_admin_library_insert" on storage.objects;
create policy "invitation_media_admin_library_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'invitation-media'
    and (storage.foldername(name))[1] = 'library'
    and public.is_platform_admin()
  );

drop policy if exists "invitation_media_admin_library_update" on storage.objects;
create policy "invitation_media_admin_library_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'invitation-media'
    and (storage.foldername(name))[1] = 'library'
    and public.is_platform_admin()
  )
  with check (
    bucket_id = 'invitation-media'
    and (storage.foldername(name))[1] = 'library'
    and public.is_platform_admin()
  );

drop policy if exists "invitation_media_admin_library_delete" on storage.objects;
create policy "invitation_media_admin_library_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'invitation-media'
    and (storage.foldername(name))[1] = 'library'
    and public.is_platform_admin()
  );

-- Seed built-in curated tracks idempotently so existing invitations & slugs stay valid
insert into public.music_tracks (
  slug,
  title,
  artist,
  description,
  categories,
  category_label,
  mood,
  language,
  duration_seconds,
  audio_url,
  audio_mime_type,
  lyrics_lrc,
  lyrics_lines,
  lyrics_status,
  lyrics_source_url,
  status,
  license_name,
  license_code,
  license_summary,
  usage_scope,
  sort_order
)
values
(
  'kalanikah-you-and-me',
  'You and Me (Acoustic Ballad)',
  'Koleksi Kurasi KalaNikah',
  'Balada akustik romantis dengan lirik tersinkron otomatis untuk pembukaan dan momen inti undangan.',
  array['romantic', 'modern', 'with-lyrics'],
  'Romantis · Modern',
  'Romantis · Vokal Akustik',
  'Inggris',
  192,
  '/audio/wedding3.mp3',
  'audio/mpeg',
  $lrc$[00:00.00]♪ ... ♪
[00:07.00]♪ WHAT DAY IS IT ♪
[00:09.00]♪ AND IN WHAT MONTH ♪
[00:12.00]♪ THIS CLOCK NEVER SEEMED SO ALIVE ♪
[00:17.00]♪ I CAN'T KEEP UP, AND I CAN'T BACK DOWN ♪
[00:21.00]♪ I'VE BEEN LOSING SO MUCH TIME ♪
[00:30.00]♪ 'CAUSE IT'S YOU AND ME ♪
[00:33.00]♪ AND ALL OF THE PEOPLE WITH NOTHING TO DO ♪
[00:38.00]♪ NOTHING TO LOSE ♪
[00:40.00]♪ AND IT'S YOU AND ME ♪
[00:43.00]♪ AND ALL OF THE PEOPLE ♪
[00:46.00]♪ AND I DON'T KNOW WHY ♪
[00:48.00]♪ I CAN'T KEEP MY EYES OFF OF YOU ♪
[00:56.00]♪ WHAT ARE THE THINGS THAT I WANT TO SAY ♪
[01:01.00]♪ JUST AREN'T COMING OUT RIGHT ♪
[01:05.00]♪ I'M TRIPPING ON WORDS ♪
[01:09.00]♪ YOU GOT MY HEAD SPINNING ♪
[01:11.00]♪ I DON'T KNOW WHERE TO GO FROM HERE ♪
[01:19.00]♪ 'CAUSE IT'S YOU AND ME ♪
[01:22.00]♪ AND ALL OF THE PEOPLE WITH NOTHING TO DO ♪
[01:27.00]♪ NOTHING TO PROVE ♪
[01:29.00]♪ AND IT'S YOU AND ME ♪
[01:32.00]♪ AND ALL OF THE PEOPLE ♪
[01:35.00]♪ AND I DON'T KNOW WHY ♪
[01:37.00]♪ I CAN'T KEEP MY EYES OFF OF YOU ♪
[01:44.00]♪ THERE'S SOMETHING ABOUT YOU NOW ♪
[01:48.00]♪ THAT I CAN'T QUITE FIGURE OUT ♪
[01:53.00]♪ EVERYTHING SHE DOES IS BEAUTIFUL ♪
[01:58.00]♪ EVERYTHING SHE DOES IS RIGHT ♪
[02:05.00]♪ 'CAUSE IT'S YOU AND ME ♪
[02:08.00]♪ AND ALL OF THE PEOPLE WITH NOTHING TO DO ♪
[02:14.00]♪ NOTHING TO LOSE ♪
[02:15.00]♪ AND IT'S YOU AND ME AND ALL OF THE PEOPLE ♪
[02:21.00]♪ AND I DON'T KNOW WHY ♪
[02:24.00]♪ I CAN'T KEEP MY EYES OFF OF YOU AND ME ♪
[02:29.00]♪ AND ALL OF THE PEOPLE WITH NOTHING TO DO ♪
[02:34.00]♪ NOTHING TO PROVE ♪
[02:36.00]♪ AND IT'S YOU AND ME AND ALL OF THE PEOPLE ♪
[02:42.00]♪ AND I DON'T KNOW WHY ♪
[02:44.00]♪ I CAN'T KEEP MY EYES OFF OF YOU ♪
[02:57.00]♪ WHAT DAY IS IT ♪
[03:00.00]♪ AND IN WHAT MONTH ♪
[03:02.00]♪ THIS CLOCK NEVER SEEMED SO ALIVE ♪$lrc$,
  '[]'::jsonb,
  'published',
  '/lyrics/wedding3.lrc',
  'published',
  'Lisensi Kurasi Bawaan (Musik & Lirik Tersinkron)',
  'kalanikah-curated-lyrics',
  'Dilengkapi lirik tersinkron otomatis yang telah disiapkan KalaNikah untuk tampilan lirik undangan.',
  'Disediakan khusus untuk pratinjau dan undangan pribadi di KalaNikah tanpa hak distribusi ulang.',
  10
),
(
  'kalanikah-serenade-klasik',
  'Serenade Klasik',
  'Koleksi Kurasi KalaNikah',
  'Instrumental piano dan strings bernuansa hangat dan elegan untuk prosesi akad maupun resepsi formal.',
  array['classic', 'instrumental', 'romantic'],
  'Klasik · Instrumental',
  'Hangat · Piano & Strings',
  'Instrumental',
  212,
  '/audio/wedding.mp3',
  'audio/mpeg',
  '',
  '[]'::jsonb,
  'none',
  null,
  'published',
  'Lisensi Bawaan KalaNikah (Non-Komersial Undangan)',
  'kalanikah-builtin-standard',
  'Tersertakan gratis untuk pemakaian musik latar undangan digital di platform KalaNikah.',
  'Lisensi non-eksklusif berlaku selama undangan aktif di KalaNikah tanpa hak redistribusi ulang.',
  20
),
(
  'kalanikah-senandung-akustik',
  'Senandung Akustik',
  'Koleksi Kurasi KalaNikah',
  'Petikan gitar akustik lembut yang intim dan menenangkan untuk undangan bertema garden atau editorial.',
  array['romantic', 'instrumental', 'modern'],
  'Romantis · Instrumental',
  'Intim · Gitar Akustik Lembut',
  'Instrumental',
  208,
  '/audio/wedding2.mp3',
  'audio/mpeg',
  '',
  '[]'::jsonb,
  'none',
  null,
  'published',
  'Lisensi Bawaan KalaNikah (Non-Komersial Undangan)',
  'kalanikah-builtin-standard',
  'Tersertakan gratis untuk pemakaian musik latar undangan digital di platform KalaNikah.',
  'Lisensi non-eksklusif berlaku selama undangan aktif di KalaNikah tanpa hak redistribusi ulang.',
  30
)
on conflict (slug) do nothing;
