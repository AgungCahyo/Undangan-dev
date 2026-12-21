-- 028_whitelabel_domains_and_catalog.sql
-- Additive, idempotent migration extending public.domains for server-side DNS TXT
-- verification and introducing per-workspace partner template catalog settings.
-- Preserves existing migration 025 columns (`kind`, `status`, `is_primary`).

-- 1) Extend public.domains with DNS verification & SSL lifecycle columns
alter table public.domains
  add column if not exists verification_token text
    check (verification_token is null or char_length(verification_token) between 16 and 128),
  add column if not exists verified_at timestamptz,
  add column if not exists ssl_status text not null default 'pending'
    check (ssl_status in ('pending', 'active', 'failed')),
  add column if not exists last_checked_at timestamptz,
  add column if not exists failure_reason text
    check (failure_reason is null or char_length(failure_reason) <= 300);

create index if not exists domains_workspace_status_idx
  on public.domains (workspace_id, status)
  where workspace_id is not null;

create index if not exists domains_active_hostname_idx
  on public.domains (hostname)
  where status = 'active';

-- 2) Partner / White-Label template catalog curation (does not mutate global catalog)
create table if not exists public.tenant_template_settings (
  workspace_id     uuid not null references public.workspaces (id) on delete cascade,
  template_key     text not null check (char_length(btrim(template_key)) between 2 and 64),
  is_enabled       boolean not null default true,
  display_order    integer not null default 0 check (display_order between 0 and 1000),
  custom_label     text check (custom_label is null or char_length(custom_label) <= 80),
  custom_price_idr integer check (custom_price_idr is null or custom_price_idr >= 0),
  updated_at       timestamptz not null default now(),
  primary key (workspace_id, template_key)
);

create index if not exists tenant_template_settings_workspace_order_idx
  on public.tenant_template_settings (workspace_id, display_order asc);

-- Row Level Security
alter table public.tenant_template_settings enable row level security;

drop policy if exists tenant_template_settings_select_public_or_member on public.tenant_template_settings;
create policy tenant_template_settings_select_public_or_member
  on public.tenant_template_settings
  for select
  to anon, authenticated
  using (
    (
      is_enabled = true
      and exists (
        select 1
        from public.domains d
        where d.workspace_id = tenant_template_settings.workspace_id
          and d.status = 'active'
          and d.kind in ('reseller', 'white_label')
      )
    )
    or (
      auth.uid() is not null
      and (
        public.is_workspace_member(workspace_id)
        or public.is_platform_admin()
      )
    )
  );

drop policy if exists tenant_template_settings_write_editor on public.tenant_template_settings;
create policy tenant_template_settings_write_editor
  on public.tenant_template_settings
  for all
  to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner', 'editor'])
    or public.is_platform_admin()
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'editor'])
    or public.is_platform_admin()
  );

-- Least-privilege table grants (domains mutations stay service_role/server-verified)
grant select on public.tenant_template_settings to anon, authenticated;
grant insert, update, delete on public.tenant_template_settings to authenticated;
grant all on public.tenant_template_settings to service_role;

-- Backfill platform default SSL status cleanly
update public.domains
set ssl_status = 'active', verified_at = coalesce(verified_at, created_at)
where kind = 'platform' and status = 'active' and ssl_status = 'pending';
