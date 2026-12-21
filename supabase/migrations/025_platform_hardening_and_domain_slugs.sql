-- 025_platform_hardening_and_domain_slugs.sql
-- Additive, idempotent migration preparing multi-domain slug isolation,
-- slug redirect history, and least-privilege SQL grants on billing tables.
-- Intentionally preserves existing invitations_slug_key for zero-downtime compatibility.

create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  hostname text not null unique,
  kind text not null default 'platform'
    check (kind in ('platform', 'reseller', 'white_label', 'custom')),
  workspace_id uuid references public.workspaces(id) on delete set null,
  is_primary boolean not null default false,
  status text not null default 'active'
    check (status in ('pending_verification', 'active', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.domains (hostname, kind, is_primary, status)
values ('kalanikah.id', 'platform', true, 'active')
on conflict (hostname) do nothing;

alter table public.invitations
  add column if not exists domain_id uuid references public.domains(id) on delete set null;

create unique index if not exists invitations_domain_slug_unique_idx
  on public.invitations (domain_id, slug)
  where domain_id is not null;

create table if not exists public.slug_redirects (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid references public.domains(id) on delete cascade,
  old_slug text not null,
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index if not exists slug_redirects_domain_old_slug_idx
  on public.slug_redirects (
    coalesce(domain_id, '00000000-0000-0000-0000-000000000000'::uuid),
    old_slug
  );

create index if not exists slug_redirects_invitation_idx
  on public.slug_redirects (invitation_id);

-- Row Level Security
alter table public.domains enable row level security;
alter table public.slug_redirects enable row level security;

drop policy if exists domains_select_public_or_member on public.domains;
create policy domains_select_public_or_member
  on public.domains
  for select
  to anon, authenticated
  using (
    kind = 'platform'
    or (
      auth.uid() is not null
      and workspace_id is not null
      and exists (
        select 1
        from public.workspace_members wm
        where wm.workspace_id = domains.workspace_id
          and wm.user_id = auth.uid()
      )
    )
  );

-- Slug redirects are managed and read exclusively through server-side service role.
drop policy if exists slug_redirects_deny_client on public.slug_redirects;
create policy slug_redirects_deny_client
  on public.slug_redirects
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- Least-privilege table grants
grant select on public.domains to anon, authenticated;
grant all on public.domains to service_role;
grant all on public.slug_redirects to service_role;
revoke all on public.slug_redirects from anon, authenticated;

-- Tighten overly broad DML grants on billing tables introduced in migration 022.
-- All order creation, package edits, and entitlement writes run strictly via service_role.
do $$
begin
  if to_regclass('public.packages') is not null then
    revoke insert, update, delete on public.packages from anon, authenticated;
    grant select on public.packages to anon, authenticated;
    grant all on public.packages to service_role;
  end if;

  if to_regclass('public.entitlements') is not null then
    revoke insert, update, delete on public.entitlements from anon, authenticated;
    grant select on public.entitlements to authenticated;
    grant all on public.entitlements to service_role;
  end if;

  if to_regclass('public.orders') is not null then
    revoke insert, update, delete on public.orders from anon, authenticated;
    grant select on public.orders to authenticated;
    grant all on public.orders to service_role;
  end if;
end $$;
