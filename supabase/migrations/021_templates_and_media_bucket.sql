-- ============================================================================
-- Migration 021: Versioned Templates Catalog & Tenant Media Storage Bucket
-- ============================================================================
-- STATUS: READY FOR STAGING (additive only; zero impact on legacy `/` routes).
-- ============================================================================

-- 1) Versioned Template Catalog (`templates` + `template_versions`)
create table if not exists public.templates (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  name               text not null check (char_length(btrim(name)) between 1 and 120),
  tagline            text not null default '',
  description        text not null default '',
  category           text not null default 'editorial'
    check (category in ('editorial', 'botanical', 'minimal', 'classic')),
  theme_name         text not null default 'sage',
  preview_image      text not null default '/images/gallery-0.jpg',
  is_featured        boolean not null default false,
  status             text not null default 'published'
    check (status in ('draft', 'published', 'archived')),
  active_version_id  uuid,
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.template_versions (
  id              uuid primary key default gen_random_uuid(),
  template_id     uuid not null references public.templates (id) on delete cascade,
  version_number  integer not null check (version_number >= 1),
  schema_version  integer not null default 1 check (schema_version >= 1),
  document        jsonb not null,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (template_id, version_number)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'templates_active_version_fk') then
    alter table public.templates
      add constraint templates_active_version_fk
      foreign key (active_version_id) references public.template_versions (id) on delete set null;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'invitations_template_fk') then
    alter table public.invitations
      add constraint invitations_template_fk
      foreign key (template_id) references public.templates (id) on delete set null;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'invitations_template_version_fk') then
    alter table public.invitations
      add constraint invitations_template_version_fk
      foreign key (template_version_id) references public.template_versions (id) on delete set null;
  end if;
end $$;

alter table public.templates enable row level security;
alter table public.template_versions enable row level security;

drop policy if exists "templates_public_read_published" on public.templates;
create policy "templates_public_read_published"
  on public.templates for select to anon, authenticated
  using (status = 'published' or public.is_platform_admin());

drop policy if exists "templates_platform_admin_write" on public.templates;
create policy "templates_platform_admin_write"
  on public.templates for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "template_versions_public_read_published" on public.template_versions;
create policy "template_versions_public_read_published"
  on public.template_versions for select to anon, authenticated
  using (
    public.is_platform_admin()
    or exists (
      select 1 from public.templates t
      where t.id = template_versions.template_id and t.status = 'published'
    )
  );

drop policy if exists "template_versions_platform_admin_write" on public.template_versions;
create policy "template_versions_platform_admin_write"
  on public.template_versions for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- 2) Dedicated Public-Read Bucket for Tenant Invitation Media Assets (`invitation-media`)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invitation-media',
  'invitation-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "invitation_media_public_read" on storage.objects;
create policy "invitation_media_public_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'invitation-media');

drop policy if exists "invitation_media_tenant_upload" on storage.objects;
create policy "invitation_media_tenant_upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'invitation-media'
    and (storage.foldername(name))[1] = 'invitations'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor'])
  );

drop policy if exists "invitation_media_tenant_delete" on storage.objects;
create policy "invitation_media_tenant_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'invitation-media'
    and (storage.foldername(name))[1] = 'invitations'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor'])
  );
