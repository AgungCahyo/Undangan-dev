-- ============================================================================
-- Migration 055: Branded KalaPoin System (1 KalaPoin = Rp1.000)
-- ============================================================================
-- Additive, idempotent migration transitioning KalaNikah Reseller to the
-- branded KalaPoin currency (`1 KalaPoin = Rp1.000` underlying value):
--
--   Top-up packs (`public.reseller_point_packages`, reusing existing atomic
--   Midtrans Snap + webhook + ledger infrastructure with zero data loss):
--     - kalapoin-100  : Bayar Rp100.000   → 100 KalaPoin (Starter)
--     - kalapoin-250  : Bayar Rp250.000   → 285 KalaPoin (+35 KalaPoin bonus)
--     - kalapoin-500  : Bayar Rp500.000   → 600 KalaPoin (+100 KalaPoin bonus · Favorit)
--     - kalapoin-1000 : Bayar Rp1.000.000 → 1.250 KalaPoin (+250 KalaPoin bonus)
--
--   Per-action KalaPoin deductions:
--     - Publish undangan (6 bulan)         : 25 KalaPoin
--     - Perpanjangan / aktivasi ulang      : 19 KalaPoin
--     - Add-on PhotoBooth (300 foto/250MB) : 29 KalaPoin
--     - Add-on PhotoWall (layar venue)     : 19 KalaPoin
--     - Bundel PhotoBooth + PhotoWall      : 39 KalaPoin (coret 48 KalaPoin)
--
-- SAFETY GUARANTEES:
--   - Legacy 'PTS' balances are atomically converted at 1 poin lama = 25 KalaPoin ONCE.
--   - Any interim 'IDR' balances (if applied earlier) convert cleanly at 1.000 = 1 KalaPoin.
--   - Historical point packages (`poin-5/10/25/50` & `saldo-100/250/500/1000`)
--     are deactivated (`is_active = false`), NEVER deleted, preserving all FKs.
--   - Immutable `reseller_point_ledger` history is preserved; conversion is
--     logged as a new `legacy_migration` entry with unique idempotency key.
--   - Re-running this migration is 100% idempotent (no double conversion!).
-- ============================================================================

-- 1) Track wallet unit explicitly so conversion runs strictly once per account
alter table public.reseller_point_accounts
  add column if not exists wallet_unit text not null default 'PTS';

alter table public.reseller_point_accounts
  drop constraint if exists reseller_point_accounts_wallet_unit_check;

alter table public.reseller_point_accounts
  add constraint reseller_point_accounts_wallet_unit_check
  check (wallet_unit in ('PTS', 'IDR', 'KALAPOIN'));

-- 2) Ensure package points check constraint is compatible
do $$
declare
  v_con record;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'reseller_point_packages'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%points%'
      and pg_get_constraintdef(c.oid) ilike '%10000%'
  loop
    execute format('alter table public.reseller_point_packages drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'reseller_point_packages'
      and c.conname = 'reseller_point_packages_points_idr_check'
  ) then
    alter table public.reseller_point_packages
      add constraint reseller_point_packages_points_idr_check
      check (points > 0 and points <= 100000000);
  end if;
end $$;

-- 3) Atomically convert every existing 'PTS' (* 25) or 'IDR' (/ 1000) account into 'KALAPOIN'
do $$
declare
  v_acc         record;
  v_old_bal     integer;
  v_old_resv    integer;
  v_new_bal     integer;
  v_new_resv    integer;
  v_delta_bal   integer;
  v_idem_key    text;
  v_note        text;
begin
  for v_acc in
    select a.workspace_id, a.balance_points, a.reserved_points, a.wallet_unit
    from public.reseller_point_accounts as a
    where a.wallet_unit in ('PTS', 'IDR')
    for update
  loop
    v_old_bal  := v_acc.balance_points;
    v_old_resv := v_acc.reserved_points;

    if v_acc.wallet_unit = 'PTS' then
      v_new_bal  := v_old_bal * 25;
      v_new_resv := v_old_resv * 25;
      v_note     := format('Konversi otomatis %s poin lama ke %s KalaPoin (1 poin lama = 25 KalaPoin)', v_old_bal, to_char(v_new_bal, 'FM999,999,999'));
    else
      v_new_bal  := round(v_old_bal / 1000.0)::integer;
      v_new_resv := round(v_old_resv / 1000.0)::integer;
      v_note     := format('Konversi saldo Rp%s ke %s KalaPoin (Rp1.000 = 1 KalaPoin)', to_char(v_old_bal, 'FM999,999,999'), to_char(v_new_bal, 'FM999,999,999'));
    end if;

    v_delta_bal := greatest(0, abs(v_new_bal - v_old_bal));
    v_idem_key  := 'kalapoin_v1:' || v_acc.workspace_id::text;

    update public.reseller_point_accounts as acc
    set
      balance_points  = v_new_bal,
      reserved_points = v_new_resv,
      wallet_unit     = 'KALAPOIN',
      updated_at      = now()
    where acc.workspace_id = v_acc.workspace_id;

    if v_old_bal > 0 and not exists (
      select 1
      from public.reseller_point_ledger as l
      where l.idempotency_key = v_idem_key
    ) then
      insert into public.reseller_point_ledger (
        workspace_id,
        entry_type,
        points,
        balance_after_points,
        reserved_after_points,
        reference_type,
        reference_id,
        idempotency_key,
        note,
        metadata
      ) values (
        v_acc.workspace_id,
        'legacy_migration',
        greatest(1, v_delta_bal),
        v_new_bal,
        v_new_resv,
        'wallet_kalapoin_conversion',
        v_acc.workspace_id::text,
        v_idem_key,
        v_note,
        jsonb_build_object(
          'sourceUnit', v_acc.wallet_unit,
          'oldBalance', v_old_bal,
          'oldReserved', v_old_resv,
          'newBalanceKalaPoin', v_new_bal,
          'newReservedKalaPoin', v_new_resv
        )
      );
    end if;
  end loop;
end $$;

-- 4) Ensure all newly created wallet accounts default directly to 'KALAPOIN'
alter table public.reseller_point_accounts
  alter column wallet_unit set default 'KALAPOIN';

-- 5) Deactivate legacy point and interim saldo packages (preserve historical FKs)
update public.reseller_point_packages
set is_active = false, updated_at = now()
where code in (
  'poin-5',
  'poin-10',
  'poin-25',
  'poin-50',
  'saldo-100',
  'saldo-250',
  'saldo-500',
  'saldo-1000'
);

-- 6) Ensure `compare_at_price_idr` column exists (idempotent if 053 not yet run)
alter table public.reseller_point_packages
  add column if not exists compare_at_price_idr bigint
  check (compare_at_price_idr is null or compare_at_price_idr >= 0);

-- 7) Seed approved KalaPoin + Bonus Top-up packages
--    Note: `points` column stores total KalaPoin credited to the reseller account.
--    `price_idr` stores the exact Midtrans charge amount.
--    `compare_at_price_idr` stores the underlying Rupiah value (1 KalaPoin = Rp1.000) for strikethrough display.
insert into public.reseller_point_packages
  (code, name, description, points, price_idr, compare_at_price_idr, is_active, sort_order, updated_at)
values
  (
    'kalapoin-100',
    'KalaPoin Starter',
    'Top-up ringan untuk mulai melayani klien pertama (cukup untuk 4 undangan). KalaPoin tidak hangus.',
    100,
    100000,
    null,
    true,
    10,
    now()
  ),
  (
    'kalapoin-250',
    'KalaPoin Berkembang',
    'Termasuk bonus +35 KalaPoin (total 285 KalaPoin · hemat ~12%). KalaPoin tidak hangus.',
    285,
    250000,
    285000,
    true,
    20,
    now()
  ),
  (
    'kalapoin-500',
    'KalaPoin Studio',
    'Pilihan favorit studio: bonus +100 KalaPoin (total 600 KalaPoin · hemat ~17%). KalaPoin tidak hangus.',
    600,
    500000,
    600000,
    true,
    30,
    now()
  ),
  (
    'kalapoin-1000',
    'KalaPoin Agensi',
    'Untuk volume tinggi: bonus +250 KalaPoin (total 1.250 KalaPoin · hemat 20%). KalaPoin tidak hangus.',
    1250,
    1000000,
    1250000,
    true,
    40,
    now()
  )
on conflict (code) do update set
  name                 = excluded.name,
  description          = excluded.description,
  points               = excluded.points,
  price_idr            = excluded.price_idr,
  compare_at_price_idr = excluded.compare_at_price_idr,
  is_active            = excluded.is_active,
  sort_order           = excluded.sort_order,
  updated_at           = now();

-- 8) Update reseller PhotoBooth & PhotoWall add-on tariffs to exact KalaPoin amounts
--    (Bundel 39 KalaPoin vs harga satuan 29 + 19 = 48 KalaPoin)
update public.reseller_addon_configs
set
  name        = 'PhotoBooth Tamu',
  description = 'Kamera PhotoBooth tamu via QR Code (kuota terpisah maks. 300 foto atau 250 MB · maks. 2 MB/foto). Mengikuti masa aktif undangan.',
  point_cost  = 29,
  is_active   = true,
  sort_order  = 10,
  updated_at  = now()
where code = 'photobooth';

update public.reseller_addon_configs
set
  name        = 'Live PhotoWall',
  description = 'Layar tampilan foto langsung untuk venue acara menggunakan galeri PhotoBooth yang sama. Mengikuti masa aktif undangan.',
  point_cost  = 19,
  is_active   = true,
  sort_order  = 20,
  updated_at  = now()
where code = 'photowall';

update public.reseller_addon_configs
set
  name        = 'Bundel PhotoBooth & PhotoWall',
  description = 'Aktifkan kamera PhotoBooth tamu dan layar Live PhotoWall sekaligus (hemat 9 KalaPoin dari tarif satuan 48 KalaPoin).',
  point_cost  = 39,
  is_active   = true,
  sort_order  = 30,
  updated_at  = now()
where code = 'photobooth_bundle';
