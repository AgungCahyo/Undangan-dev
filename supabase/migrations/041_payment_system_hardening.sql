-- ============================================================================
-- Migration 041: Payment System Hardening
-- ============================================================================
-- 1. Fixes SQLSTATE 42702 ambiguous column references + post-lock idempotency
--    in the four legacy `reseller_credit_*` RPCs (migration 030).
-- 2. Adds unique index `reseller_point_orders_payment_ref_uniq` so one Midtrans
--    transaction_id cannot be claimed by two separate reseller point orders.
-- 3. Adds partial unique index `entitlements_active_reseller_addon_uniq` so
--    concurrent add-on purchases cannot double-grant the same add-on across
--    server instances.
-- 4. Removes legacy client write grants/policies (`orders_owner_insert_pending`
--    on `public.orders` and client write access on `public.reseller_orders`).
-- ============================================================================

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

  select * into v_ws from public.workspaces as w where w.id = p_workspace_id;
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'topup'
      or v_existing.amount_idr <> p_amount_idr then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_credit_accounts as a where a.workspace_id = p_workspace_id;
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'topup'
      or v_existing.amount_idr <> p_amount_idr then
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

  select * into v_ws from public.workspaces as w where w.id = p_workspace_id;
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'reserve'
      or v_existing.amount_idr <> p_amount_idr then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_credit_accounts as a where a.workspace_id = p_workspace_id;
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'reserve'
      or v_existing.amount_idr <> p_amount_idr then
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

  select * into v_ws from public.workspaces as w where w.id = p_workspace_id;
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'consume'
      or v_existing.amount_idr <> p_amount_idr then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_credit_accounts as a where a.workspace_id = p_workspace_id;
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'consume'
      or v_existing.amount_idr <> p_amount_idr then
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'release'
      or v_existing.amount_idr <> p_amount_idr then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc from public.reseller_credit_accounts as a where a.workspace_id = p_workspace_id;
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
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'release'
      or v_existing.amount_idr <> p_amount_idr then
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

-- Enforce unique Midtrans payment references across reseller point orders
alter table public.reseller_point_orders
  add column if not exists payment_ref text;

create unique index if not exists reseller_point_orders_payment_ref_uniq
  on public.reseller_point_orders (payment_ref)
  where payment_ref is not null;

-- Prevent multi-instance concurrent duplicate reseller add-on entitlements per invitation
create unique index if not exists entitlements_active_reseller_addon_uniq
  on public.entitlements (invitation_id, package_code)
  where is_active = true
    and invitation_id is not null
    and package_code like 'reseller-addon-%';

-- Harden direct client write permissions on orders & reseller_orders
drop policy if exists "orders_owner_insert_pending" on public.orders;
revoke insert, update, delete on public.orders from anon, authenticated;

drop policy if exists reseller_orders_write_editor on public.reseller_orders;
revoke insert, update, delete on public.reseller_orders from anon, authenticated;
grant select on public.reseller_orders to authenticated;
