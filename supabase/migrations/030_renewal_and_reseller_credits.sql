-- 030_renewal_and_reseller_credits.sql
-- Additive, idempotent migration implementing:
--   1. OD-04: `renewal-12m` SKU (Rp29.000 / +12 months) and `invitation_publication_periods` history
--   2. OD-05 & OD-06: Reseller prepaid credit wallet (`reseller_credit_accounts`),
--      immutable append-only ledger (`reseller_credit_ledger`), anti-mutation trigger,
--      least-privilege RLS/grants, and atomic Postgres RPCs (`SELECT ... FOR UPDATE`)
--      to prevent negative balances, race conditions, and double spending.
--
-- SAFE BY DESIGN:
--   - Does NOT auto-expire or archive any existing live invitation.
--   - `anon` and `authenticated` have ZERO direct INSERT/UPDATE/DELETE privileges
--     on credit accounts or ledger; all balance mutations run strictly through
--     `service_role`-only SECURITY DEFINER RPCs.

-- 1) Renewal SKU (`OD-04`: Rp29.000 per 12 months)
insert into public.packages (
  code,
  name,
  tagline,
  kind,
  price_idr,
  billing_cycle,
  entitlements,
  is_active,
  is_featured,
  sort_order,
  price_version
)
values (
  'renewal-12m',
  'Perpanjangan 12 Bulan',
  'Perpanjang masa aktif publikasi undangan selama 12 bulan tambahan.',
  'addon',
  29000,
  'annual',
  jsonb_build_object(
    'canPublish', true
  ),
  true,
  false,
  60,
  2
)
on conflict (code) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  kind = excluded.kind,
  price_idr = excluded.price_idr,
  billing_cycle = excluded.billing_cycle,
  entitlements = excluded.entitlements,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  price_version = excluded.price_version,
  updated_at = now();

-- 2) Publication period audit trail (tracks initial 12m window and renewals)
create table if not exists public.invitation_publication_periods (
  id              uuid primary key default gen_random_uuid(),
  invitation_id   uuid not null references public.invitations (id) on delete cascade,
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  period_type     text not null check (period_type in ('initial', 'renewal', 'admin_extension')),
  source_order_id uuid references public.orders (id) on delete set null,
  starts_at       timestamptz not null,
  ends_at         timestamptz not null check (ends_at > starts_at),
  grace_ends_at   timestamptz not null check (grace_ends_at >= ends_at),
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);

create unique index if not exists inv_pub_periods_source_order_uniq
  on public.invitation_publication_periods (source_order_id)
  where source_order_id is not null;

create index if not exists inv_pub_periods_invitation_idx
  on public.invitation_publication_periods (invitation_id, created_at desc);

alter table public.invitation_publication_periods enable row level security;

drop policy if exists inv_pub_periods_select_member on public.invitation_publication_periods;
create policy inv_pub_periods_select_member
  on public.invitation_publication_periods for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

revoke all on public.invitation_publication_periods from anon;
revoke insert, update, delete on public.invitation_publication_periods from authenticated;
grant select on public.invitation_publication_periods to authenticated;
grant all on public.invitation_publication_periods to service_role;

-- 3) Reseller prepaid credit accounts (strictly one row per workspace)
create table if not exists public.reseller_credit_accounts (
  workspace_id  uuid primary key references public.workspaces (id) on delete cascade,
  balance_idr   bigint not null default 0 check (balance_idr >= 0),
  reserved_idr  bigint not null default 0 check (reserved_idr >= 0),
  updated_at    timestamptz not null default now(),
  constraint reseller_credit_reserved_lte_balance check (reserved_idr <= balance_idr)
);

-- 4) Immutable append-only reseller credit ledger
create table if not exists public.reseller_credit_ledger (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null references public.workspaces (id) on delete cascade,
  entry_type        text not null check (
    entry_type in ('topup', 'reserve', 'consume', 'release', 'refund', 'adjustment')
  ),
  amount_idr        bigint not null check (amount_idr > 0),
  balance_after_idr bigint not null check (balance_after_idr >= 0),
  reserved_after_idr bigint not null check (reserved_after_idr >= 0),
  reference_type    text not null check (char_length(btrim(reference_type)) between 1 and 60),
  reference_id      text not null check (char_length(btrim(reference_id)) between 1 and 120),
  idempotency_key   text not null unique check (char_length(btrim(idempotency_key)) between 4 and 180),
  note              text not null default '' check (char_length(note) <= 500),
  actor_user_id     uuid references public.profiles (id) on delete set null,
  metadata          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now()
);

create index if not exists reseller_credit_ledger_ws_idx
  on public.reseller_credit_ledger (workspace_id, created_at desc);

create index if not exists reseller_credit_ledger_ref_idx
  on public.reseller_credit_ledger (reference_type, reference_id);

-- Enforce strict immutability (no UPDATE or DELETE allowed on ledger rows)
create or replace function public.reseller_credit_ledger_immutable()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'reseller_credit_ledger is append-only; % is not permitted', tg_op;
end;
$$;

drop trigger if exists reseller_credit_ledger_no_update on public.reseller_credit_ledger;
create trigger reseller_credit_ledger_no_update
  before update or delete on public.reseller_credit_ledger
  for each row execute function public.reseller_credit_ledger_immutable();

-- Row Level Security & least-privilege grants
alter table public.reseller_credit_accounts enable row level security;
alter table public.reseller_credit_ledger enable row level security;

drop policy if exists reseller_credit_accounts_select_member on public.reseller_credit_accounts;
create policy reseller_credit_accounts_select_member
  on public.reseller_credit_accounts for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists reseller_credit_ledger_select_member on public.reseller_credit_ledger;
create policy reseller_credit_ledger_select_member
  on public.reseller_credit_ledger for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

revoke all on public.reseller_credit_accounts from anon;
revoke all on public.reseller_credit_ledger from anon;
revoke insert, update, delete on public.reseller_credit_accounts from authenticated;
revoke insert, update, delete on public.reseller_credit_ledger from authenticated;
grant select on public.reseller_credit_accounts to authenticated;
grant select on public.reseller_credit_ledger to authenticated;
grant all on public.reseller_credit_accounts to service_role;
grant all on public.reseller_credit_ledger to service_role;

-- 5) Atomic RPCs (`service_role` only, `SELECT ... FOR UPDATE`, idempotent)

-- 5a) Top-up credits (called only after verified payment or admin verification)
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
  v_existing public.reseller_credit_ledger%rowtype;
  v_acc      public.reseller_credit_accounts%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_existing
  from public.reseller_credit_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    select * into v_acc from public.reseller_credit_accounts where workspace_id = p_workspace_id;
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
  from public.reseller_credit_accounts
  where workspace_id = p_workspace_id
  for update;

  update public.reseller_credit_accounts
  set balance_idr = balance_idr + p_amount_idr,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'topup', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

-- 5b) Reserve credits before publishing (fails loudly if available < amount)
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
  v_existing public.reseller_credit_ledger%rowtype;
  v_acc      public.reseller_credit_accounts%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_existing
  from public.reseller_credit_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    select * into v_acc from public.reseller_credit_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_credit_accounts
  where workspace_id = p_workspace_id
  for update;

  if not found or (v_acc.balance_idr - v_acc.reserved_idr) < p_amount_idr then
    raise exception 'INSUFFICIENT_CREDIT';
  end if;

  update public.reseller_credit_accounts
  set reserved_idr = reserved_idr + p_amount_idr,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'reserve', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

-- 5c) Finalize consumption after publication succeeds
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
  v_existing public.reseller_credit_ledger%rowtype;
  v_acc      public.reseller_credit_accounts%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_existing
  from public.reseller_credit_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    select * into v_acc from public.reseller_credit_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_credit_accounts
  where workspace_id = p_workspace_id
  for update;

  if not found or v_acc.reserved_idr < p_amount_idr or v_acc.balance_idr < p_amount_idr then
    raise exception 'INVALID_RESERVATION_STATE';
  end if;

  update public.reseller_credit_accounts
  set balance_idr = balance_idr - p_amount_idr,
      reserved_idr = reserved_idr - p_amount_idr,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'consume', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

-- 5d) Release reservation if publication fails (compensation)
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
  v_existing public.reseller_credit_ledger%rowtype;
  v_acc      public.reseller_credit_accounts%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
  end if;

  select * into v_existing
  from public.reseller_credit_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    select * into v_acc from public.reseller_credit_accounts where workspace_id = p_workspace_id;
    return query select
      v_existing.id,
      coalesce(v_acc.balance_idr, v_existing.balance_after_idr),
      coalesce(v_acc.reserved_idr, v_existing.reserved_after_idr),
      coalesce(v_acc.balance_idr - v_acc.reserved_idr, 0::bigint),
      true;
    return;
  end if;

  select * into v_acc
  from public.reseller_credit_accounts
  where workspace_id = p_workspace_id
  for update;

  if not found or v_acc.reserved_idr < p_amount_idr then
    raise exception 'INVALID_RESERVATION_STATE';
  end if;

  update public.reseller_credit_accounts
  set reserved_idr = reserved_idr - p_amount_idr,
      updated_at = now()
  where workspace_id = p_workspace_id
  returning * into v_acc;

  insert into public.reseller_credit_ledger (
    workspace_id, entry_type, amount_idr, balance_after_idr, reserved_after_idr,
    reference_type, reference_id, idempotency_key, note, actor_user_id, metadata
  ) values (
    p_workspace_id, 'release', p_amount_idr, v_acc.balance_idr, v_acc.reserved_idr,
    p_reference_type, p_reference_id, p_idempotency_key, coalesce(p_note, ''), p_actor_user_id, coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ledger_id;

  return query select v_ledger_id, v_acc.balance_idr, v_acc.reserved_idr, (v_acc.balance_idr - v_acc.reserved_idr), false;
end;
$$;

-- Restrict RPC execution strictly to `service_role`
revoke all on function public.reseller_credit_topup(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_reserve(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_consume(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_release(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;

grant execute on function public.reseller_credit_topup(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_reserve(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_consume(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_release(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
