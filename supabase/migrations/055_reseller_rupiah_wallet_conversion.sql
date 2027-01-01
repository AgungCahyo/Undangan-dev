-- ============================================================================
-- Migration 055: Reseller Prepaid Rupiah Wallet Conversion (1 Poin = Rp25.000)
-- ============================================================================
-- Additive, idempotent migration transitioning KalaNikah Reseller from coarse
-- integer points (`1 poin = Rp16rb–25rb`) to a unified Prepaid Rupiah Wallet
-- ("Saldo Reseller") with bonus top-up packs and precise Rupiah pricing:
--
--   Top-up packs (`public.reseller_point_packages`, reusing existing atomic
--   Midtrans Snap + webhook + ledger infrastructure with zero data loss):
--     - saldo-100  : Bayar Rp100.000   → Saldo Rp100.000 (Starter)
--     - saldo-250  : Bayar Rp250.000   → Saldo Rp285.000 (+Rp35.000 bonus)
--     - saldo-500  : Bayar Rp500.000   → Saldo Rp600.000 (+Rp100.000 bonus)
--     - saldo-1000 : Bayar Rp1.000.000 → Saldo Rp1.250.000 (+Rp250.000 bonus)
--
--   Per-action Rupiah deductions:
--     - Publish undangan (6 bulan)         : Rp25.000
--     - Perpanjangan / aktivasi ulang      : Rp19.000
--     - Add-on PhotoBooth (300 foto/250MB) : Rp29.000
--     - Add-on PhotoWall (layar venue)     : Rp19.000
--     - Bundel PhotoBooth + PhotoWall      : Rp39.000 (coret Rp48.000)
--
-- SAFETY GUARANTEES:
--   - Legacy point balances are atomically converted at 1 poin = Rp25.000 ONCE,
--     guarded by `wallet_unit = 'PTS'` and `FOR UPDATE` row lock.
--   - Historical point packages (`poin-5`, `poin-10`, `poin-25`, `poin-50`) are
--     deactivated (`is_active = false`), NEVER deleted, preserving all FKs.
--   - Immutable `reseller_point_ledger` history is preserved; conversion is
--     logged as a new `legacy_migration` entry with unique idempotency key.
--   - Re-running this migration is 100% idempotent (no double multiplication!).
-- ============================================================================

-- 1) Track unit explicitly so conversion runs strictly once per account
alter table public.reseller_point_accounts
  add column if not exists wallet_unit text not null default 'PTS';

do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'reseller_point_accounts'
      and c.conname = 'reseller_point_accounts_wallet_unit_check'
  ) then
    alter table public.reseller_point_accounts
      add constraint reseller_point_accounts_wallet_unit_check
      check (wallet_unit in ('PTS', 'IDR'));
  end if;
end $$;

-- 2) Relax package upper bound from 10.000 points to Rp100.000.000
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

-- 3) Atomically convert every existing 'PTS' account into 'IDR' (1 poin = Rp25.000)
do $$
declare
  v_acc         record;
  v_rate        constant integer := 25000;
  v_old_bal     integer;
  v_old_resv    integer;
  v_new_bal     integer;
  v_new_resv    integer;
  v_delta_bal   integer;
  v_idem_key    text;
begin
  for v_acc in
    select a.workspace_id, a.balance_points, a.reserved_points
    from public.reseller_point_accounts as a
    where a.wallet_unit = 'PTS'
    for update
  loop
    v_old_bal  := v_acc.balance_points;
    v_old_resv := v_acc.reserved_points;
    v_new_bal  := v_old_bal * v_rate;
    v_new_resv := v_old_resv * v_rate;
    v_delta_bal := greatest(0, v_new_bal - v_old_bal);
    v_idem_key := 'idr_wallet_v1:' || v_acc.workspace_id::text;

    update public.reseller_point_accounts as acc
    set
      balance_points  = v_new_bal,
      reserved_points = v_new_resv,
      wallet_unit     = 'IDR',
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
        'wallet_idr_conversion',
        v_acc.workspace_id::text,
        v_idem_key,
        format('Konversi otomatis %s poin ke Saldo Rp%s (1 poin = Rp25.000)', v_old_bal, to_char(v_new_bal, 'FM999,999,999')),
        jsonb_build_object(
          'conversionRateIdr', v_rate,
          'oldBalancePoints', v_old_bal,
          'oldReservedPoints', v_old_resv,
          'newBalanceIdr', v_new_bal,
          'newReservedIdr', v_new_resv
        )
      );
    end if;
  end loop;
end $$;

-- 4) Ensure all newly created wallet accounts default directly to 'IDR'
alter table public.reseller_point_accounts
  alter column wallet_unit set default 'IDR';

-- 5) Deactivate legacy point packages (kept for historical order integrity)
update public.reseller_point_packages
set is_active = false, updated_at = now()
where code in ('poin-5', 'poin-10', 'poin-25', 'poin-50');

-- 6) Ensure `compare_at_price_idr` column exists (idempotent if 053 not yet run)
alter table public.reseller_point_packages
  add column if not exists compare_at_price_idr bigint
  check (compare_at_price_idr is null or compare_at_price_idr >= 0);

-- 7) Seed approved Saldo Rupiah + Bonus Top-up packages
--    Note: `points` column now stores total Rupiah saldo credited to wallet.
--    `price_idr` stores the exact Midtrans charge amount.
--    `compare_at_price_idr` stores the credited saldo value for strikethrough display.
insert into public.reseller_point_packages
  (code, name, description, points, price_idr, compare_at_price_idr, is_active, sort_order, updated_at)
values
  (
    'saldo-100',
    'Saldo Starter',
    'Top-up ringan untuk mulai melayani klien pertama (setara 4 publikasi undangan). Saldo tidak hangus.',
    100000,
    100000,
    null,
    true,
    10,
    now()
  ),
  (
    'saldo-250',
    'Saldo Berkembang',
    'Termasuk bonus saldo Rp35.000 (total saldo Rp285.000 · hemat ~12%). Saldo tidak hangus.',
    285000,
    250000,
    285000,
    true,
    20,
    now()
  ),
  (
    'saldo-500',
    'Saldo Studio',
    'Pilihan favorit studio: bonus saldo Rp100.000 (total saldo Rp600.000 · hemat ~17%). Saldo tidak hangus.',
    600000,
    500000,
    600000,
    true,
    30,
    now()
  ),
  (
    'saldo-1000',
    'Saldo Agensi',
    'Untuk volume tinggi: bonus saldo Rp250.000 (total saldo Rp1.250.000 · hemat 20%). Saldo tidak hangus.',
    1250000,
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

-- 8) Update reseller PhotoBooth & PhotoWall add-on tariffs to exact Rupiah amounts
--    (Bundel Rp39.000 vs harga satuan Rp29.000 + Rp19.000 = Rp48.000)
update public.reseller_addon_configs
set
  name        = 'PhotoBooth Tamu',
  description = 'Kamera PhotoBooth tamu via QR Code (kuota terpisah maks. 300 foto atau 250 MB · maks. 2 MB/foto). Mengikuti masa aktif undangan.',
  point_cost  = 29000,
  is_active   = true,
  sort_order  = 10,
  updated_at  = now()
where code = 'photobooth';

update public.reseller_addon_configs
set
  name        = 'Live PhotoWall',
  description = 'Layar tampilan foto langsung untuk venue acara menggunakan galeri PhotoBooth yang sama. Mengikuti masa aktif undangan.',
  point_cost  = 19000,
  is_active   = true,
  sort_order  = 20,
  updated_at  = now()
where code = 'photowall';

update public.reseller_addon_configs
set
  name        = 'Bundel PhotoBooth & PhotoWall',
  description = 'Aktifkan kamera PhotoBooth tamu dan layar Live PhotoWall sekaligus (hemat Rp9.000 dari tarif satuan Rp48.000).',
  point_cost  = 39000,
  is_active   = true,
  sort_order  = 30,
  updated_at  = now()
where code = 'photobooth_bundle';
