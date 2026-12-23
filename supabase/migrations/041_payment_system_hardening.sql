-- ============================================================================
-- Migration 041: Payment System Hardening (Audit Remediation)
-- ============================================================================
-- Remediates audit findings WITHOUT touching Personal prices, point package
-- prices, publication durations (12m/6m), historical transactions, or ledger:
--   1. Fixes PostgreSQL 42702 ambiguous column references AND adds post-lock
--      idempotency_key re-checks on all 4 legacy `reseller_credit_*` RPCs
--      (`topup`, `reserve`, `consume`, `release`).
--   2. Adds partial UNIQUE index on `public.reseller_point_orders (payment_ref)`
--      (guarded safely so pre-existing duplicates abort with a clear notice
--      instead of corrupting data).
--   3. Removes dead/permissive RLS policy `orders_owner_insert_pending` on
--      `public.orders` (INSERT was already revoked from `authenticated` in 034).
--   4. Revokes client write privileges (`insert`, `update`, `delete`) on legacy
--      `public.reseller_orders` from `anon, authenticated` (keeps read-only
--      `select` for authenticated history and full access for `service_role`).
--
-- Non-destructive & idempotent.
-- ============================================================================

-- ── 1) Fix 4 legacy `reseller_credit_*` RPCs (42702 + lock race) ────────────
create or replace function public.reseller_credit_topup(
  p_workspace_id    uuid,
  p_amount_idr      bigint,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id         uuid,
  balance_idr       bigint,
  reserved_idr      bigint,
  available_idr     bigint,
  duplicate         boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_credit_ledger%rowtype;
  v_acc       public.reseller_credit_accounts%rowtype;
  v_ws        public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_ws
  from public.workspaces as w
  where w.id = p_workspace_id;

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
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_credit_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  insert into public.reseller_credit_accounts (workspace_id, balance_idr, reserved_idr)
  values (p_workspace_id, 0, 0)
  on conflict (workspace_id) do nothing;

  select * into v_acc
  from public.reseller_credit_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      v_acc.balance_idr,
      v_acc.reserved_idr,
      (v_acc.balance_idr - v_acc.reserved_idr),
      true;
    return;
  end if;

  update public.reseller_credit_accounts as acc
  set balance_idr = acc.balance_idr + p_amount_idr,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'topup', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

create or replace function public.reseller_credit_reserve(
  p_workspace_id    uuid,
  p_amount_idr      bigint,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id         uuid,
  balance_idr       bigint,
  reserved_idr      bigint,
  available_idr     bigint,
  duplicate         boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_credit_ledger%rowtype;
  v_acc       public.reseller_credit_accounts%rowtype;
  v_ws        public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_ws
  from public.workspaces as w
  where w.id = p_workspace_id;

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
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_credit_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_credit_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  if v_acc.workspace_id is null or (v_acc.balance_idr - v_acc.reserved_idr) < p_amount_idr then
    raise exception 'INSUFFICIENT_CREDIT';
  end if;

  update public.reseller_credit_accounts as acc
  set reserved_idr = acc.reserved_idr + p_amount_idr,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'reserve', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

create or replace function public.reseller_credit_consume(
  p_workspace_id    uuid,
  p_amount_idr      bigint,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id         uuid,
  balance_idr       bigint,
  reserved_idr      bigint,
  available_idr     bigint,
  duplicate         boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_credit_ledger%rowtype;
  v_acc       public.reseller_credit_accounts%rowtype;
  v_ws        public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_ws
  from public.workspaces as w
  where w.id = p_workspace_id;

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
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_credit_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_credit_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  if v_acc.workspace_id is null or v_acc.reserved_idr < p_amount_idr or v_acc.balance_idr < p_amount_idr then
    raise exception 'INVALID_RESERVATION_STATE';
  end if;

  update public.reseller_credit_accounts as acc
  set balance_idr = acc.balance_idr - p_amount_idr,
      reserved_idr = acc.reserved_idr - p_amount_idr,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'consume', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

create or replace function public.reseller_credit_release(
  p_workspace_id    uuid,
  p_amount_idr      bigint,
  p_reference_type  text,
  p_reference_id    text,
  p_idempotency_key text,
  p_note            text default '',
  p_actor_user_id   uuid default null,
  p_metadata        jsonb default '{}'::jsonb
)
returns table (
  ledger_id         uuid,
  balance_idr       bigint,
  reserved_idr      bigint,
  available_idr     bigint,
  duplicate         boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing  public.reseller_credit_ledger%rowtype;
  v_acc       public.reseller_credit_accounts%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_existing
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_credit_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_credit_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_credit_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  if v_acc.workspace_id is null or v_acc.reserved_idr < p_amount_idr then
    raise exception 'INVALID_RESERVATION_STATE';
  end if;

  update public.reseller_credit_accounts as acc
  set reserved_idr = acc.reserved_idr - p_amount_idr,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'release', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

revoke all on function public.reseller_credit_topup(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_reserve(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_consume(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_release(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;

grant execute on function public.reseller_credit_topup(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_reserve(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_consume(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_release(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;

-- ── 2) Enforce unique `payment_ref` on reseller point orders (after 039) ───
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'reseller_point_orders'
      and column_name = 'payment_ref'
  ) then
    if exists (
      select 1
      from public.reseller_point_orders
      where payment_ref is not null
      group by payment_ref
      having count(*) > 1
    ) then
      raise notice 'Skipping reseller_point_orders_payment_ref_uniq: duplicate payment_ref values detected. Reconcile duplicates first.';
    else
      create unique index if not exists reseller_point_orders_payment_ref_uniq
        on public.reseller_point_orders (payment_ref)
        where payment_ref is not null;
    end if;
  end if;
end $$;

-- ── 3) Drop dead/permissive client insert policy on `public.orders` ─────────
drop policy if exists "orders_owner_insert_pending" on public.orders;

-- ── 4) Revoke direct client writes on legacy `public.reseller_orders` ────────
do $$
begin
  if to_regclass('public.reseller_orders') is not null then
    drop policy if exists "reseller_orders_write_editor" on public.reseller_orders;
    revoke insert, update, delete on public.reseller_orders from anon, authenticated;
    grant select on public.reseller_orders to authenticated;
    grant all on public.reseller_orders to service_role;
  end if;
end $$;
