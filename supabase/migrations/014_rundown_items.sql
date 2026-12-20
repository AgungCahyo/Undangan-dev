-- ============================================================
-- Rundown acara: daftar kegiatan yang disusun dari panel admin.
-- Satu baris = satu item rundown, dengan sesi pria / wanita.
-- Urutan disimpan di sort_order, terpisah untuk tiap sesi.
-- RLS aktif TANPA policy: anon key tidak bisa baca/tulis langsung.
-- Semua akses lewat /api/admin/rundown-items (service-role + PIN).
-- Jalankan di Supabase Dashboard → SQL Editor.
-- ============================================================

create table if not exists rundown_items (
  id          bigint generated always as identity primary key,
  side        text not null default 'groom' check (side in ('groom', 'bride')),
  time_label  text not null check (char_length(btrim(time_label)) between 1 and 20),
  title       text not null check (char_length(btrim(title)) between 1 and 120),
  note        text not null default '' check (char_length(note) <= 300),
  sort_order  integer not null default 0 check (sort_order >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists rundown_items_order_idx
  on rundown_items (side, sort_order, id);

alter table rundown_items enable row level security;

-- Rollback:
-- drop table if exists rundown_items;
