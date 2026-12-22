-- 033_reseller_applications_and_hardening.sql
-- Additive, idempotent migration for simplified KalaNikah Reseller System:
--   1. Creates `public.reseller_applications` with application status strictly
--      separated from reseller account status (`public.workspaces.status`).
--      - Application status: 'pending' | 'approved' | 'rejected'
--      - Account status:     'active' | 'suspended' (on public.workspaces)
--   2. Adds nullable `public.entitlements.source_ref` with unique partial index
--      for idempotent entitlement grants on reseller credit publications.
--   3. Tightens privileges, RLS, and BEFORE INSERT/UPDATE triggers on:
--      - public.workspaces (tenant_type & status server-only)
--      - public.invitations (publication status & lifecycle fields server-only;
--        suspended workspaces cannot directly mutate invitations)
--      - public.entitlements & public.packages (revoke client DML)
--   4. Hardens `reseller_credit_{topup,reserve,consume,release}` RPCs:
--      - Verifies idempotency_key belongs to the same `p_workspace_id`
--      - Enforces approved reseller (`tenant_type in ('reseller', 'whitelabel')`)
--        and active workspace (`status = 'active'`) on topup, reserve, and consume.
--
-- Does NOT delete any existing tables, rows, or migrations.

-- 1) Reseller application table (strictly separate from workspaces.status)
create table if not exists public.reseller_applications (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null unique references public.workspaces (id) on delete cascade,
  applicant_user_id uuid not null references public.profiles (id) on delete cascade,
  business_name     text not null check (char_length(btrim(business_name)) between 2 and 120),
  city              text not null default '' check (char_length(city) <= 80),
  whatsapp          text not null default '' check (char_length(whatsapp) <= 30),
  email             text not null default '' check (char_length(email) <= 160),
  description       text not null default '' check (char_length(description) <= 500),
  status            text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  rejection_reason  text check (rejection_reason is null or char_length(rejection_reason) <= 500),
  reviewed_by       uuid references public.profiles (id) on delete set null,
  reviewed_at       timestamptz,
  submitted_at      timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists reseller_applications_status_idx
  on public.reseller_applications (status, submitted_at desc);

alter table public.reseller_applications enable row level security;

drop policy if exists reseller_applications_select_owner_or_admin on public.reseller_applications;
create policy reseller_applications_select_owner_or_admin
  on public.reseller_applications for select to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'editor'])
    or public.is_platform_admin()
  );

-- All writes (submit, approve, reject) MUST pass through server-side APIs via service_role.
revoke all on public.reseller_applications from anon;
revoke insert, update, delete on public.reseller_applications from authenticated;
grant select on public.reseller_applications to authenticated;
grant all on public.reseller_applications to service_role;

-- 2) Idempotent reference column on entitlements for reseller credit publications
alter table public.entitlements
  add column if not exists source_ref text;

create unique index if not exists entitlements_source_ref_unique_idx
  on public.entitlements (source_ref)
  where source_ref is not null;

-- 3) Revoke direct client DML on entitlements & packages (server/service_role only)
revoke insert, update, delete on public.entitlements from anon, authenticated;
revoke insert, update, delete on public.packages from anon, authenticated;

-- 4) Strengthen workspaces trigger against client self-escalation of tenant_type / status
create or replace function public.workspaces_protect_tenant_fields()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_role text := coalesce(current_setting('role', true), '');
begin
  if current_user in ('anon', 'authenticated') or v_role in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.tenant_type := 'personal';
      new.status := 'active';
    elsif new.tenant_type is distinct from old.tenant_type
      or new.status is distinct from old.status then
      raise exception 'tenant_type and status can only be modified by server administrators';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists workspaces_protect_tenant_fields on public.workspaces;
create trigger workspaces_protect_tenant_fields
  before insert or update on public.workspaces
  for each row execute function public.workspaces_protect_tenant_fields();

-- 5) Prevent direct client mutation of invitation publication & lifecycle fields
create or replace function public.invitations_protect_publication_fields()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_role text := coalesce(current_setting('role', true), '');
begin
  if current_user in ('anon', 'authenticated') or v_role in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.status := 'draft';
      new.published_revision_id := null;
      new.published_at := null;
      new.first_published_at := null;
      new.expires_at := null;
      new.grace_ends_at := null;
      new.is_legacy_root := false;
    elsif tg_op = 'UPDATE' then
      if new.workspace_id is distinct from old.workspace_id then
        raise exception 'workspace_id cannot be modified directly';
      end if;
      if new.is_legacy_root is distinct from old.is_legacy_root then
        raise exception 'is_legacy_root can only be modified by server administrators';
      end if;
      if new.published_revision_id is distinct from old.published_revision_id
        or new.published_at is distinct from old.published_at
        or new.first_published_at is distinct from old.first_published_at
        or new.expires_at is distinct from old.expires_at
        or new.grace_ends_at is distinct from old.grace_ends_at then
        raise exception 'Publication lifecycle fields can only be modified through server verification';
      end if;
      if new.status is distinct from old.status then
        if new.status = 'published' or new.status = 'suspended' or old.status = 'suspended' then
          raise exception 'Invitation status transition to/from % requires server verification', new.status;
        end if;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists invitations_protect_publication_fields on public.invitations;
create trigger invitations_protect_publication_fields
  before insert or update on public.invitations
  for each row execute function public.invitations_protect_publication_fields();

-- Tighten RLS so suspended workspaces cannot directly write to public.invitations
drop policy if exists "invitations_owner_editor_write" on public.invitations;
create policy "invitations_owner_editor_write"
  on public.invitations for all to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'editor'])
    and exists (
      select 1 from public.workspaces w
       where w.id = workspace_id
         and w.status = 'active'
    )
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'editor'])
    and exists (
      select 1 from public.workspaces w
       where w.id = workspace_id
         and w.status = 'active'
    )
  );

-- Also ensure direct client INSERT/UPDATE cannot target another workspace's row
drop policy if exists "reseller_credit_accounts_select_member" on public.reseller_credit_accounts;
create policy reseller_credit_accounts_select_member
  on public.reseller_credit_accounts for select to authenticated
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

drop policy if exists "reseller_credit_ledger_select_member" on public.reseller_credit_ledger;
create policy reseller_credit_ledger_select_member
  on public.reseller_credit_ledger for select to authenticated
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

-- 6) Harden atomic reseller credit RPCs (workspace ownership on idempotency_key +
--    approved reseller & active workspace checks)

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
  v_ws       public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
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
  from public.reseller_credit_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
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
  v_ws       public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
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
  from public.reseller_credit_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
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
  v_ws       public.workspaces%rowtype;
  v_ledger_id uuid;
begin
  if p_amount_idr is null or p_amount_idr <= 0 then
    raise exception 'amount_idr must be positive';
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
  from public.reseller_credit_ledger
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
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
    if v_existing.workspace_id <> p_workspace_id then
      raise exception 'IDEMPOTENCY_KEY_CONFLICT';
    end if;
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

revoke all on function public.reseller_credit_topup(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_reserve(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_consume(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.reseller_credit_release(uuid, bigint, text, text, text, text, uuid, jsonb) from public, anon, authenticated;

grant execute on function public.reseller_credit_topup(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_reserve(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_consume(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
grant execute on function public.reseller_credit_release(uuid, bigint, text, text, text, text, uuid, jsonb) to service_role;
