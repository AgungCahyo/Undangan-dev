# Migration & Rollback Guide — Phase 2A

## 1. Migration File Added

- **File:** `supabase/migrations/046_template_version_semver_and_pinning.sql`
- **Previous highest migration:** `045_single_personal_plan_and_split_photobooth_quota.sql`
- **Type:** Strictly **additive, idempotent, non-destructive** (no drops, no rewrites of history, no mutations to `public.invitations`, Midtrans, billing, reseller points, or entitlements).
- **Live DB Verification Status:** **PENDING.** Local environment has no `.env.local` Supabase credentials. Apply and verify in staging before deploying any v2 template.

---

## 2. Summary of Schema Changes in `046`

1. Adds columns on `public.template_versions` (`if not exists`):
   - `version_key text`
   - `status text not null default 'published'`
   - `is_default boolean not null default false`
   - `release_notes text not null default ''`
2. Adds named check constraints idempotently:
   - `template_versions_status_check` (`status in ('draft', 'published', 'archived')`)
   - `template_versions_version_key_format_check` (semver regex `^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$`)
3. Non-destructive backfill:
   - Populates `version_key` from `document->'template'->>'version'` when valid semver, else `version_number::text || '.0.0'`.
   - Sets `is_default = true` strictly for the row referenced by `public.templates.active_version_id` when no default exists yet for that template.
4. Adds unique partial indexes:
   - `template_versions_template_version_key_idx` on `(template_id, version_key) where version_key is not null`
   - `template_versions_single_default_idx` on `(template_id) where is_default = true`
5. Replaces RLS policy `template_versions_public_read_published` so `anon` and `authenticated` can read `status in ('published', 'archived')` rows when the parent template is in `('published', 'archived')`, while keeping `draft` restricted to `public.is_platform_admin()`.

---

## 3. Pre-Migration Verification SQL (Run in Staging First)

```sql
-- Check existing templates and version counts
select count(*) as template_count from public.templates;
select count(*) as version_count from public.template_versions;

-- Confirm no unexpected existing columns matching 046
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'template_versions'
order by ordinal_position;

-- Inspect embedded template.version values before backfill
select
  t.slug,
  tv.version_number,
  tv.document->'template'->>'version' as embedded_version
from public.template_versions tv
join public.templates t on t.id = tv.template_id
order by t.slug, tv.version_number;

-- Verify existing invitation version pinning snapshot (must remain unchanged)
select count(*) as total_invitations,
       count(template_version_id) as pinned_invitations
from public.invitations;
```

---

## 4. Post-Migration Verification SQL

```sql
-- Confirm all rows received a valid version_key
select count(*) as null_version_keys
from public.template_versions
where version_key is null;

-- Confirm at most one default version per template
select template_id, count(*) as default_count
from public.template_versions
where is_default = true
group by template_id
having count(*) > 1;

-- Confirm invitation pinning counts match pre-migration snapshot
select count(*) as total_invitations,
       count(template_version_id) as pinned_invitations
from public.invitations;

-- Inspect RLS policy definition
select policyname, cmd, roles, qual
from pg_policies
where schemaname = 'public'
  and tablename = 'template_versions';
```

---

## 5. Rollback Instructions

### Application-Level Rollback (Zero DB Change Needed)
- Restore `DEFAULT_TEMPLATE_VERSIONS[slug]` to the prior version string (e.g., `"1.0.0"`). Existing invitations pinned to `v1` or `v2` remain independently renderable as long as both entries stay in `TEMPLATE_VERSION_ENTRIES`.
- To revert Phase 2A runtime code, revert the changed files listed in `PHASE_2_EXECUTIVE_SUMMARY.md` (`src/templates/*`, `src/modules/invitations/*`, `src/components/invitation/DocumentRenderer.tsx`).

### Database Rollback SQL (Only If Reverting `046` Before Any v2 Rows Depend on It)

```sql
-- Restore prior RLS policy (published parent templates only)
drop policy if exists "template_versions_public_read_published" on public.template_versions;
create policy "template_versions_public_read_published"
  on public.template_versions for select to anon, authenticated
  using (
    public.is_platform_admin()
    or (
      exists (
        select 1
        from public.templates t
        where t.id = template_versions.template_id
          and t.status = 'published'
      )
    )
  );

drop index if exists public.template_versions_single_default_idx;
drop index if exists public.template_versions_template_version_key_idx;

alter table public.template_versions
  drop constraint if exists template_versions_version_key_format_check;
alter table public.template_versions
  drop constraint if exists template_versions_status_check;

alter table public.template_versions
  drop column if exists release_notes,
  drop column if exists is_default,
  drop column if exists status,
  drop column if exists version_key;
```

*Note: Do not run rollback `drop column` statements once production v2 versions rely on `version_key` or `status = 'archived'`.*
