-- 035_reseller_points_system.sql
-- Additive, idempotent migration transitioning KalaNikah Reseller from
-- Basic/Premium IDR credits to a Prepaid Points System (`1 poin = 1 publikasi
-- atau aktivasi ulang masa aktif 6 bulan`).
--
-- NON-DESTRUCTIVE BY DESIGN:
--   - Preserves `reseller_credit_accounts` & `reseller_credit_ledger` for audit.
--   - Preserves all existing Personal packages, pricing, and invitations.
--   - `anon` & `authenticated` have ZERO direct DML on point accounts, ledger,
--     packages, or orders; all point mutations execute via `service_role`-only
--     SECURITY DEFINER RPCs with `SELECT ... FOR UPDATE` and idempotency keys.

-- 1) Reseller point wallet accounts (strictly 1 row per reseller workspace, integer points)
create table if not exists public.reseller_point_accounts (
  workspace_id    uuid primary key references public.workspaces (id) on delete cascade,
  balance_points  integer not null default 0 check (balance_points >= 0),
  reserved_points integer not null default 0 check (reserved_points >= 0),
  updated_at      timestamptz not null default now(),
  constraint reseller_point_reserved_lte_balance check (reserved_points <= balance_points)
);

-- 2) Immutable append-only reseller point ledger
create table if not exists public.reseller_point_ledger (
  id                    uuid primary key default gen_random_uuid(),
  workspace_id          uuid not null references public.workspaces (id) on delete cascade,
  entry_type            text not null check (
    entry_type in (
      'purchase',
      'admin_grant',
      'reserve',
      'consume',
      'release',
      'refund',
      'adjustment_credit',
      'adjustment_debit',
      'legacy_migration'
    )
  ),
  points                integer not null check (points > 0),
  balance_after_points  integer not null check (balance_after_points >= 0),
  reserved_after_points integer not null check (reserved_after_points >= 0),
  reference_type        text not null check (char_length(btrim(reference_type)) between 1 and 60),
  reference_id          text not null check (char_length(btrim(reference_id)) between 1 and 120),
  idempotency_key       text not null unique check (char_length(btrim(idempotency_key)) between 4 and 180),
  note                  text not null default '' check (char_length(note) <= 500),
  actor_user_id         uuid references public.profiles (id) on delete set null,
  metadata              jsonb not null default '{}'::jsonb,
  created_at            timestamptz not null default now()
);

create index if not exists reseller_point_ledger_ws_idx
  on public.reseller_point_ledger (workspace_id, created_at desc);

create index if not exists reseller_point_ledger_ref_idx
  on public.reseller_point_ledger (reference_type, reference_id);

create or replace function public.reseller_point_ledger_immutable()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'reseller_point_ledger is append-only; % is not permitted', tg_op;
end;
$$;

drop trigger if exists reseller_point_ledger_no_update on public.reseller_point_ledger;
create trigger reseller_point_ledger_no_update
  before update or delete on public.reseller_point_ledger
  for each row execute function public.reseller_point_ledger_immutable();

-- 3) Admin-configurable reseller point packages (no hardcoded commercial pricing seeded)
create table if not exists public.reseller_point_packages (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[a-z0-9][a-z0-9_-]{1,48}$'),
  name        text not null check (char_length(btrim(name)) between 2 and 80),
  description text not null default '' check (char_length(description) <= 300),
  points      integer not null check (points > 0 and points <= 10000),
  price_idr   bigint not null check (price_idr >= 0),
  is_active   boolean not null default false,
  sort_order  integer not null default 10,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists reseller_point_packages_active_idx
  on public.reseller_point_packages (is_active, sort_order asc, points asc);

-- 4) Reseller point purchase orders (strictly separate from Personal `orders`)
create table if not exists public.reseller_point_orders (
  id                uuid primary key default gen_random_uuid(),
  order_code        text not null unique check (char_length(btrim(order_code)) between 6 and 64),
  workspace_id      uuid not null references public.workspaces (id) on delete cascade,
  package_id        uuid references public.reseller_point_packages (id) on delete set null,
  package_code      text not null check (char_length(btrim(package_code)) between 1 and 64),
  package_name      text not null check (char_length(btrim(package_name)) between 1 and 120),
  points_amount     integer not null check (points_amount > 0),
  price_idr         bigint not null check (price_idr >= 0),
  status            text not null default 'pending'
    check (status in ('pending', 'paid', 'cancelled', 'expired', 'refunded')),
  payment_method    text not null default 'manual_transfer' check (char_length(payment_method) <= 40),
  payment_note      text not null default '' check (char_length(payment_note) <= 500),
  idempotency_key   text not null unique check (char_length(btrim(idempotency_key)) between 4 and 180),
  points_granted_at timestamptz,
  verified_by       uuid references public.profiles (id) on delete set null,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists reseller_point_orders_ws_idx
  on public.reseller_point_orders (workspace_id, created_at desc);

create index if not exists reseller_point_orders_status_idx
  on public.reseller_point_orders (status, created_at desc);

-- 5) Extend `invitation_publication_periods` for reseller publish & 6-month reactivation audit trail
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
      and t.relname = 'invitation_publication_periods'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%period_type%'
  loop
    execute format('alter table public.invitation_publication_periods drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.invitation_publication_periods
  add constraint invitation_publication_periods_period_type_check
  check (
    period_type in (
      'initial',
      'renewal',
      'admin_extension',
      'reseller_publish',
      'reseller_reactivation'
    )
  );

alter table public.invitation_publication_periods
  add column if not exists source_point_ledger_id uuid
  references public.reseller_point_ledger (id) on delete set null;

create unique index if not exists inv_pub_periods_source_point_ledger_uniq
  on public.invitation_publication_periods (source_point_ledger_id)
  where source_point_ledger_id is not null;

-- 6) RLS & least-privilege grants
alter table public.reseller_point_accounts enable row level security;
alter table public.reseller_point_ledger enable row level security;
alter table public.reseller_point_packages enable row level security;
alter table public.reseller_point_orders enable row level security;

drop policy if exists reseller_point_accounts_select_member on public.reseller_point_accounts;
create policy reseller_point_accounts_select_member
  on public.reseller_point_accounts for select to authenticated
  using (
    (
      public.is_workspace_member(workspace_id)
      and exists (
        select 1 from public.workspaces w
        where w.id = workspace_id
          and w.tenant_type in ('reseller', 'whitelabel')
      )
    )
    or public.is_platform_admin()
  );

drop policy if exists reseller_point_ledger_select_member on public.reseller_point_ledger;
create policy reseller_point_ledger_select_member
  on public.reseller_point_ledger for select to authenticated
  using (
    (
      public.is_workspace_member(workspace_id)
      and exists (
        select 1 from public.workspaces w
        where w.id = workspace_id
          and w.tenant_type in ('reseller', 'whitelabel')
      )
    )
    or public.is_platform_admin()
  );

drop policy if exists reseller_point_packages_select_active_or_admin on public.reseller_point_packages;
create policy reseller_point_packages_select_active_or_admin
  on public.reseller_point_packages for select to authenticated
  using (is_active = true or public.is_platform_admin());

drop policy if exists reseller_point_orders_select_member on public.reseller_point_orders;
create policy reseller_point_orders_select_member
  on public.reseller_point_orders for select to authenticated
  using (
    (
      public.is_workspace_member(workspace_id)
      and exists (
        select 1 from public.workspaces w
        where w.id = workspace_id
          and w.tenant_type in ('reseller', 'whitelabel')
      )
    )
    or public.is_platform_admin()
  );

revoke all on public.reseller_point_accounts from anon;
revoke all on public.reseller_point_ledger from anon;
revoke all on public.reseller_point_packages from anon;
revoke all on public.reseller_point_orders from anon;

revoke insert, update, delete on public.reseller_point_accounts from authenticated;
revoke insert, update, delete on public.reseller_point_ledger from authenticated;
revoke insert, update, delete on public.reseller_point_packages from authenticated;
revoke insert, update, delete on public.reseller_point_orders from authenticated;

grant select on public.reseller_point_accounts to authenticated;
grant select on public.reseller_point_ledger to authenticated;
grant select on public.reseller_point_packages to authenticated;
grant select on public.reseller_point_orders to authenticated;

grant all on public.reseller_point_accounts to service_role;
grant all on public.reseller_point_ledger to service_role;
grant all on public.reseller_point_packages to service_role;
grant all on public.reseller_point_orders to service_role;

-- 7) Seed empty 0-point wallet rows for existing approved resellers (safe, idempotent)
insert into public.reseller_point_accounts (workspace_id, balance_points, reserved_points)
select w.id, 0, 0
from public.workspaces w
where w.tenant_type in ('reseller', 'whitelabel')
on conflict (workspace_id) do nothing;

-- 8) Atomic `service_role`-only SECURITY DEFINER RPCs (`SELECT ... FOR UPDATE`)

-- 8a) Grant positive points (`purchase`, `admin_grant`, `refund`, `adjustment_credit`, `legacy_migration`)
create or replace function public.reseller_point_grant(
  p_workspace_id    uuid,
  p_points          integer,
  p_entry_type      text,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id        uuid,
  balance_points   integer,
  reserved_points  integer,
  available_points integer,
  duplicate        boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_point_ledger%rowtype;
  v_acc       public.reseller_point_accounts%rowtype;
  v_ws        public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_points is null or p_points <= 0 then
    raise exception 'points must be positive';
  end if;
  if p_entry_type not in ('purchase', 'admin_grant', 'refund', 'adjustment_credit', 'legacy_migration') then
    raise exception 'INVALID_GRANT_ENTRY_TYPE';
  end if;

  select * into v_ws
  from public.workspaces
  where id = p_workspace_id;

  if not found then
    raise exception 'WORKSPACE_NOT_FOUND';
  end if;
  if v_ws.tenant_type not in ('reseller', 'whitelabel') then
    raise exception 'RESELLER_NOT_APPROVED';
  end if;
  if v_ws.status <> 'active' then
    raise exception 'WORKSPACE_SUSPENDED';
  end if;

  select * into v_existing
  from public.reseller_point_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_point_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  insert into public.reseller_point_accounts (workspace_id, balance_points, reserved_points)
  values (p_workspace_id, 0, 0)
  on conflict (workspace_id) do nothing;

  select * into v_acc
  from public.reseller_point_accounts
  where workspace_id = p_workspace_id
  for update;

  update public.reseller_point_accounts
  set balance_points = balance_points + p_points,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, p_entry_type, p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select
    v_ledger_id,
    v_acc.balance_points,
    v_acc.reserved_points,
    (v_acc.balance_points - v_acc.reserved_points),
    false;
end;
$$;

-- 8b) Safe admin downward point adjustment (never below reserved_points / zero)
create or replace function public.reseller_point_deduct_adjustment(
  p_workspace_id    uuid,
  p_points          integer,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id        uuid,
  balance_points   integer,
  reserved_points  integer,
  available_points integer,
  duplicate        boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_point_ledger%rowtype;
  v_acc       public.reseller_point_accounts%rowtype;
  v_ws        public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_points is null or p_points <= 0 then
    raise exception 'points must be positive';
  end if;

  select * into v_ws
  from public.workspaces
  where id = p_workspace_id;

  if not found then
    raise exception 'WORKSPACE_NOT_FOUND';
  end if;
  if v_ws.tenant_type not in ('reseller', 'whitelabel') then
    raise exception 'RESELLER_NOT_APPROVED';
  end if;

  select * into v_existing
  from public.reseller_point_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_point_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts
  where workspace_id = p_workspace_id
  for update;

  if not found or (v_acc.balance_points - v_acc.reserved_points) < p_points then
    raise exception 'INSUFFICIENT_RESELLER_POINTS';
  end if;

  update public.reseller_point_accounts
  set balance_points = balance_points - p_points,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'adjustment_debit', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select
    v_ledger_id,
    v_acc.balance_points,
    v_acc.reserved_points,
    (v_acc.balance_points - v_acc.reserved_points),
    false;
end;
$$;

-- 8c) Reserve points before publishing / reactivating (atomic row lock)
create or replace function public.reseller_point_reserve(
  p_workspace_id    uuid,
  p_points          integer,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id        uuid,
  balance_points   integer,
  reserved_points  integer,
  available_points integer,
  duplicate        boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_point_ledger%rowtype;
  v_acc       public.reseller_point_accounts%rowtype;
  v_ws        public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_points is null or p_points <= 0 then
    raise exception 'points must be positive';
  end if;

  select * into v_ws
  from public.workspaces
  where id = p_workspace_id;

  if not found then
    raise exception 'WORKSPACE_NOT_FOUND';
  end if;
  if v_ws.tenant_type not in ('reseller', 'whitelabel') then
    raise exception 'RESELLER_NOT_APPROVED';
  end if;
  if v_ws.status <> 'active' then
    raise exception 'WORKSPACE_SUSPENDED';
  end if;

  select * into v_existing
  from public.reseller_point_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_point_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts
  where workspace_id = p_workspace_id
  for update;

  if not found or (v_acc.balance_points - v_acc.reserved_points) < p_points then
    raise exception 'INSUFFICIENT_RESELLER_POINTS';
  end if;

  update public.reseller_point_accounts
  set reserved_points = reserved_points + p_points,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'reserve', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select
    v_ledger_id,
    v_acc.balance_points,
    v_acc.reserved_points,
    (v_acc.balance_points - v_acc.reserved_points),
    false;
end;
$$;

-- 8d) Finalize point consumption after publish/reactivation succeeds
create or replace function public.reseller_point_consume(
  p_workspace_id    uuid,
  p_points          integer,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id        uuid,
  balance_points   integer,
  reserved_points  integer,
  available_points integer,
  duplicate        boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_point_ledger%rowtype;
  v_acc       public.reseller_point_accounts%rowtype;
  v_ws        public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_points is null or p_points <= 0 then
    raise exception 'points must be positive';
  end if;

  select * into v_ws
  from public.workspaces
  where id = p_workspace_id;

  if not found then
    raise exception 'WORKSPACE_NOT_FOUND';
  end if;
  if v_ws.tenant_type not in ('reseller', 'whitelabel') then
    raise exception 'RESELLER_NOT_APPROVED';
  end if;
  if v_ws.status <> 'active' then
    raise exception 'WORKSPACE_SUSPENDED';
  end if;

  select * into v_existing
  from public.reseller_point_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_point_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts
  where workspace_id = p_workspace_id
  for update;

  if not found or v_acc.reserved_points < p_points or v_acc.balance_points < p_points then
    raise exception 'INVALID_POINT_RESERVATION_STATE';
  end if;

  update public.reseller_point_accounts
  set balance_points = balance_points - p_points,
      reserved_points = reserved_points - p_points,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'consume', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select
    v_ledger_id,
    v_acc.balance_points,
    v_acc.reserved_points,
    (v_acc.balance_points - v_acc.reserved_points),
    false;
end;
$$;

-- 8e) Release reserved points if publish/reactivation fails (compensation)
create or replace function public.reseller_point_release(
  p_workspace_id    uuid,
  p_points          integer,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id        uuid,
  balance_points   integer,
  reserved_points  integer,
  available_points integer,
  duplicate        boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_point_ledger%rowtype;
  v_acc       public.reseller_point_accounts%rowtype;
  v_ledger_id uuid;
begin
  if p_points is null or p_points <= 0 then
    raise exception 'points must be positive';
  end if;

  select * into v_existing
  from public.reseller_point_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_point_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts
  where workspace_id = p_workspace_id
  for update;

  if not found or v_acc.reserved_points < p_points then
    raise exception 'INVALID_POINT_RESERVATION_STATE';
  end if;

  update public.reseller_point_accounts
  set reserved_points = reserved_points - p_points,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'release', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select
    v_ledger_id,
    v_acc.balance_points,
    v_acc.reserved_points,
    (v_acc.balance_points - v_acc.reserved_points),
    false;
end;
$$;

revoke all on function public.reseller_point_grant(uuid, integer, text, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_point_deduct_adjustment(uuid, integer, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_point_reserve(uuid, integer, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_point_consume(uuid, integer, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_point_release(uuid, integer, text, text, text, text, uuid, jsonb) from public, anon, authenticated;

grant execute on function public.reseller_point_grant(uuid, integer, text, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_point_deduct_adjustment(uuid, integer, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_point_reserve(uuid, integer, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_point_consume(uuid, integer, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_point_release(uuid, integer, text, text, text, text, uuid, jsonb) to service_role;
