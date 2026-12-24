-- ============================================================================
-- Migration 046: Template Version Semver Keys, Lifecycle Status & Default Pinning
-- ============================================================================
-- STATUS: READY FOR STAGING (STRICTLY ADDITIVE & BACKWARD COMPATIBLE).
-- SCOPE: `public.template_versions` metadata + read policy for archived versions.
-- DOES NOT alter Midtrans, reseller points, billing, packages, or invitations rows.
-- DOES NOT rewrite or drop existing columns or constraints.
-- ============================================================================

-- 1) Additive semantic version metadata on `public.template_versions`
alter table public.template_versions
  add column if not exists version_key text;

alter table public.template_versions
  add column if not exists status text not null default 'published';

alter table public.template_versions
  add column if not exists is_default boolean not null default false;

alter table public.template_versions
  add column if not exists release_notes text not null default '';

-- Add named check constraint idempotently for lifecycle status
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'template_versions_status_check'
  ) then
    alter table public.template_versions
      add constraint template_versions_status_check
      check (status in ('draft', 'published', 'archived'));
  end if;
end $$;

-- Add named check constraint idempotently for semver-compatible version_key
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'template_versions_version_key_format_check'
  ) then
    alter table public.template_versions
      add constraint template_versions_version_key_format_check
      check (
        version_key is null
        or version_key ~ '^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$'
      );
  end if;
end $$;

-- 2) Non-destructive backfill for existing version rows
--    Prefers embedded document.template.version when valid; otherwise maps version_number -> N.0.0.
update public.template_versions
set version_key = case
  when (document->'template'->>'version') ~ '^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$'
    then document->'template'->>'version'
  else version_number::text || '.0.0'
end
where version_key is null;

-- Sync `is_default = true` strictly for the row currently referenced by `templates.active_version_id`
update public.template_versions tv
set is_default = true
from public.templates t
where t.id = tv.template_id
  and t.active_version_id = tv.id
  and not exists (
    select 1
    from public.template_versions existing_def
    where existing_def.template_id = tv.template_id
      and existing_def.is_default = true
  );

-- 3) Safe uniqueness & lookup indexes
create unique index if not exists template_versions_template_version_key_idx
  on public.template_versions (template_id, version_key)
  where version_key is not null;

create unique index if not exists template_versions_single_default_idx
  on public.template_versions (template_id)
  where is_default = true;

-- 4) RLS update: allow reading published OR archived versions so pinned legacy
--    invitations remain safely resolvable even after a template or old version is soft-archived.
--    Draft versions remain strictly restricted to platform admins.
drop policy if exists "template_versions_public_read_published" on public.template_versions;
create policy "template_versions_public_read_published"
  on public.template_versions for select to anon, authenticated
  using (
    public.is_platform_admin()
    or (
      status in ('published', 'archived')
      and exists (
        select 1
        from public.templates t
        where t.id = template_versions.template_id
          and t.status in ('published', 'archived')
      )
    )
  );
