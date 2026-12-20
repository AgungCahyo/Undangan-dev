-- ============================================================
-- Tambah sesi (pria / wanita) ke rundown yang sudah dibuat dengan 014 lama.
-- Aman dijalankan berulang. Jika 014 versi baru sudah dipakai, ini no-op.
-- Baris lama default masuk ke sesi pria; bisa diubah dari admin.
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH 014.
-- ============================================================

alter table rundown_items
  add column if not exists side text not null default 'groom';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'rundown_items_side_check') then
    alter table rundown_items
      add constraint rundown_items_side_check
      check (side in ('groom', 'bride'));
  end if;
end $$;

drop index if exists rundown_items_order_idx;
create index if not exists rundown_items_order_idx
  on rundown_items (side, sort_order, id);

-- Rollback:
--   alter table rundown_items drop constraint if exists rundown_items_side_check;
--   drop index if exists rundown_items_order_idx;
--   alter table rundown_items drop column if exists side;
