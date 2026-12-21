-- 026_multi_tenant_workspace_foundation.sql
-- Additive, idempotent migration preparing workspaces for future Reseller and
-- White-Label tenant profiles without changing existing Direct Customer accounts.
-- All existing workspaces default to tenant_type = 'personal', status = 'active'.

alter table public.workspaces
  add column if not exists tenant_type text not null default 'personal'
    check (tenant_type in ('personal', 'reseller', 'whitelabel'));

alter table public.workspaces
  add column if not exists status text not null default 'active'
    check (status in ('active', 'suspended'));

alter table public.workspaces
  add column if not exists business_profile jsonb not null default '{}'::jsonb;

alter table public.workspaces
  add column if not exists branding jsonb not null default '{}'::jsonb;

alter table public.workspaces
  add column if not exists default_domain_id uuid references public.domains(id) on delete set null;

-- Prevent clients from self-escalating tenant_type or bypassing suspension via PostgREST.
create or replace function public.workspaces_protect_tenant_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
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

create index if not exists workspaces_tenant_type_idx
  on public.workspaces (tenant_type);
