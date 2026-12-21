-- 027_reseller_system.sql
-- Additive, idempotent migration introducing Reseller customers, separate
-- reseller_orders ledger, SHA-256 hashed customer-assisted invitation_edit_links,
-- and tenant branding Storage RLS policies.

-- 1) Reseller / partner customers (strictly isolated per workspace_id)
create table if not exists public.customers (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  full_name      text not null check (char_length(btrim(full_name)) between 1 and 120),
  partner_name   text check (partner_name is null or char_length(partner_name) <= 120),
  email          text check (email is null or char_length(email) <= 160),
  phone          text check (phone is null or char_length(phone) <= 40),
  notes          text not null default '' check (char_length(notes) <= 1000),
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists customers_workspace_idx
  on public.customers (workspace_id, created_at desc);

alter table public.invitations
  add column if not exists customer_id uuid references public.customers (id) on delete set null;

create index if not exists invitations_customer_idx
  on public.invitations (customer_id)
  where customer_id is not null;

-- 2) Reseller business ledger (reseller <-> end customer), strictly separate from public.orders
create table if not exists public.reseller_orders (
  id                      uuid primary key default gen_random_uuid(),
  workspace_id            uuid not null references public.workspaces (id) on delete cascade,
  customer_id             uuid not null references public.customers (id) on delete restrict,
  invitation_id           uuid references public.invitations (id) on delete set null,
  sell_price_idr          integer not null default 0 check (sell_price_idr >= 0),
  platform_cost_idr       integer not null default 0 check (platform_cost_idr >= 0),
  customer_payment_status text not null default 'unpaid'
    check (customer_payment_status in ('unpaid', 'paid', 'refunded')),
  customer_paid_at        timestamptz,
  order_status            text not null default 'draft_order'
    check (
      order_status in (
        'draft_order',
        'waiting_data',
        'review',
        'ready_to_publish',
        'published',
        'completed',
        'cancelled'
      )
    ),
  notes                   text not null default '' check (char_length(notes) <= 1000),
  created_by              uuid references public.profiles (id) on delete set null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create index if not exists reseller_orders_workspace_idx
  on public.reseller_orders (workspace_id, created_at desc);

create index if not exists reseller_orders_customer_idx
  on public.reseller_orders (customer_id);

-- Enforce cross-workspace integrity at the database layer.
create or replace function public.reseller_orders_check_workspace_integrity()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  cust_ws uuid;
  inv_ws  uuid;
begin
  select workspace_id into cust_ws from public.customers where id = new.customer_id;
  if cust_ws is null or cust_ws <> new.workspace_id then
    raise exception 'customer_id must belong to the same workspace';
  end if;

  if new.invitation_id is not null then
    select workspace_id into inv_ws from public.invitations where id = new.invitation_id;
    if inv_ws is null or inv_ws <> new.workspace_id then
      raise exception 'invitation_id must belong to the same workspace';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists reseller_orders_check_workspace_integrity on public.reseller_orders;
create trigger reseller_orders_check_workspace_integrity
  before insert or update on public.reseller_orders
  for each row execute function public.reseller_orders_check_workspace_integrity();

create or replace function public.invitations_check_customer_workspace()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  cust_ws uuid;
begin
  if new.customer_id is not null then
    select workspace_id into cust_ws from public.customers where id = new.customer_id;
    if cust_ws is null or cust_ws <> new.workspace_id then
      raise exception 'customer_id must belong to the same workspace as invitation';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists invitations_check_customer_workspace on public.invitations;
create trigger invitations_check_customer_workspace
  before insert or update of customer_id, workspace_id on public.invitations
  for each row execute function public.invitations_check_customer_workspace();

-- 3) Customer-assisted edit links (stores SHA-256 hash ONLY; never plaintext token)
create table if not exists public.invitation_edit_links (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  token_hash     text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  label          text not null default 'Tautan Isi Data' check (char_length(label) <= 120),
  scopes         text[] not null default array['content']::text[]
    check (scopes <@ array['content', 'media']::text[] and array_length(scopes, 1) >= 1),
  expires_at     timestamptz not null,
  revoked_at     timestamptz,
  last_used_at   timestamptz,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists invitation_edit_links_workspace_idx
  on public.invitation_edit_links (workspace_id, created_at desc);

create index if not exists invitation_edit_links_invitation_idx
  on public.invitation_edit_links (invitation_id);

-- Row Level Security
alter table public.customers enable row level security;
alter table public.reseller_orders enable row level security;
alter table public.invitation_edit_links enable row level security;

drop policy if exists customers_select_member on public.customers;
create policy customers_select_member
  on public.customers for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists customers_write_editor on public.customers;
create policy customers_write_editor
  on public.customers for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']) or public.is_platform_admin())
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']) or public.is_platform_admin());

drop policy if exists reseller_orders_select_member on public.reseller_orders;
create policy reseller_orders_select_member
  on public.reseller_orders for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists reseller_orders_write_editor on public.reseller_orders;
create policy reseller_orders_write_editor
  on public.reseller_orders for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']) or public.is_platform_admin())
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']) or public.is_platform_admin());

drop policy if exists invitation_edit_links_select_editor on public.invitation_edit_links;
create policy invitation_edit_links_select_editor
  on public.invitation_edit_links for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']) or public.is_platform_admin());

drop policy if exists invitation_edit_links_write_editor on public.invitation_edit_links;
create policy invitation_edit_links_write_editor
  on public.invitation_edit_links for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']) or public.is_platform_admin())
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']) or public.is_platform_admin());

grant select, insert, update, delete on public.customers to authenticated;
grant select, insert, update, delete on public.reseller_orders to authenticated;
grant select, insert, update, delete on public.invitation_edit_links to authenticated;
grant all on public.customers to service_role;
grant all on public.reseller_orders to service_role;
grant all on public.invitation_edit_links to service_role;
revoke all on public.customers from anon;
revoke all on public.reseller_orders from anon;
revoke all on public.invitation_edit_links from anon;

-- Storage prefix isolation for tenant branding assets (`tenants/<workspace_id>/branding/...`)
do $$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists tenant_branding_owner_insert on storage.objects;
    create policy tenant_branding_owner_insert
      on storage.objects for insert to authenticated
      with check (
        bucket_id = 'invitation-media'
        and split_part(name, '/', 1) = 'tenants'
        and split_part(name, '/', 3) = 'branding'
        and split_part(name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and public.has_workspace_role(split_part(name, '/', 2)::uuid, array['owner'])
      );

    drop policy if exists tenant_branding_owner_delete on storage.objects;
    create policy tenant_branding_owner_delete
      on storage.objects for delete to authenticated
      using (
        bucket_id = 'invitation-media'
        and split_part(name, '/', 1) = 'tenants'
        and split_part(name, '/', 3) = 'branding'
        and split_part(name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and public.has_workspace_role(split_part(name, '/', 2)::uuid, array['owner'])
      );
  end if;
end $$;
