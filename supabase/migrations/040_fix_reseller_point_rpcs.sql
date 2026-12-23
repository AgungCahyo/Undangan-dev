-- ============================================================================
-- Migration 040: Fix Reseller Point RPCs (42702 Ambiguity + Lock-Time Idempotency)
-- ============================================================================
-- Fixes PostgreSQL SQLSTATE 42702 ("column reference ... is ambiguous") in all
-- five reseller point RPCs introduced in migration 035 by:
--   1. Fully qualifying every table column with explicit table aliases (`acc`, `a`, `l`, `w`).
--   2. Re-checking `idempotency_key` AFTER acquiring `FOR UPDATE` row lock to prevent
--      concurrent webhook + sync race errors.
--   3. Rejecting conflicting idempotency reuse where `workspace_id`, `entry_type`, or
--      `points` do not match the original ledger row.
--   4. Preserving strict `service_role`-only EXECUTE privileges.
-- ============================================================================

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
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> p_entry_type
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_point_accounts as a
    where a.workspace_id = p_workspace_id;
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
  from public.reseller_point_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> p_entry_type
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      v_acc.balance_points,
      v_acc.reserved_points,
      (v_acc.balance_points - v_acc.reserved_points),
      true;
    return;
  end if;

  update public.reseller_point_accounts as acc
  set balance_points = acc.balance_points + p_points,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, p_entry_type, p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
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
  from public.workspaces as w
  where w.id = p_workspace_id;

  if not found then
    raise exception 'WORKSPACE_NOT_FOUND';
  end if;
  if v_ws.tenant_type not in ('reseller', 'whitelabel') then
    raise exception 'RESELLER_NOT_APPROVED';
  end if;

  select * into v_existing
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'adjustment_debit'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_point_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'adjustment_debit'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  if v_acc.workspace_id is null or (v_acc.balance_points - v_acc.reserved_points) < p_points then
    raise exception 'INSUFFICIENT_RESELLER_POINTS';
  end if;

  update public.reseller_point_accounts as acc
  set balance_points = acc.balance_points - p_points,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'adjustment_debit', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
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
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'reserve'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_point_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'reserve'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  if v_acc.workspace_id is null or (v_acc.balance_points - v_acc.reserved_points) < p_points then
    raise exception 'INSUFFICIENT_RESELLER_POINTS';
  end if;

  update public.reseller_point_accounts as acc
  set reserved_points = acc.reserved_points + p_points,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'reserve', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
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
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'consume'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_point_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'consume'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  if v_acc.workspace_id is null or v_acc.reserved_points < p_points or v_acc.balance_points < p_points then
    raise exception 'INVALID_POINT_RESERVATION_STATE';
  end if;

  update public.reseller_point_accounts as acc
  set balance_points = acc.balance_points - p_points,
      reserved_points = acc.reserved_points - p_points,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'consume', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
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
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'release'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    select * into v_acc
    from public.reseller_point_accounts as a
    where a.workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_point_accounts as a
  where a.workspace_id = p_workspace_id
  for update;

  select * into v_existing
  from public.reseller_point_ledger as l
  where l.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id
      or v_existing.entry_type <> 'release'
      or v_existing.points <> p_points then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_points, v_existing.balance_after_points),
      coalesce(v_acc.reserved_points, v_existing.reserved_after_points),
      coalesce(v_acc.balance_points - v_acc.reserved_points, 0),
      true;
    return;
  end if;

  if v_acc.workspace_id is null or v_acc.reserved_points < p_points then
    raise exception 'INVALID_POINT_RESERVATION_STATE';
  end if;

  update public.reseller_point_accounts as acc
  set reserved_points = acc.reserved_points - p_points,
      updated_at = now()
  where acc.workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_point_ledger (
    workspace_id, entry_type, points, balance_after_points, reserved_after_points,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'release', p_points, v_acc.balance_points, v_acc.reserved_points,
    p_reference_type, p_reference_id, p_idempotency_key, left(coalesce(p_note, ''), 500), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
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
