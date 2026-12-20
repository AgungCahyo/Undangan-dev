# Live Database Baseline & Schema Discovery Report

**Status:** **PARTIAL — Live Supabase access unavailable in this environment.**  
**Date:** 2026-12-19  
**Strict Restriction Honored:** Zero migrations applied, zero RLS policies modified, zero production queries executed.

---

## 1. Access Verification & Evidence Limitations

| Capability | Verified Status | Impact |
| --- | --- | --- |
| Live Supabase credentials (`.env`, `.env.local`, env vars) | **NOT PRESENT** (only empty `.env.example` exists) | Live `pg_dump` / introspection of production tables, RPCs, grants, indexes, extensions, and Storage buckets **cannot** be executed from this workspace. |
| Git repository history (`.git`) | **NOT PRESENT** (`fatal: not a git repository`) | Previously deleted/untracked migrations `001`–`003` cannot be recovered from git history here. |
| Versioned SQL migrations | `004` through `015` present in `supabase/migrations/` | Exact DDL available for `app_settings`, `game_scores`, `rundown_items`, and incremental alterations to `guest_links` / `rsvp_guests` / `wishes` / `photobooth_photos`. |
| Policy snapshot | `supabase/snapshots/pg_policies.json` (+ identical root duplicate `table.json`) | Exact snapshot of 16 RLS policies across `wishes`, `photobooth_photos`, `storage.objects`, `guest_links`, and `rsvp_guests`. |

---

## 2. Reconstructed Schema Inventory (From Repo Evidence)

### 2.1 Tables with Exact DDL in Repository (`008`, `012`, `014`, `015`)

#### `public.app_settings` (Exact — `supabase/migrations/008_app_settings.sql`)
```sql
create table if not exists app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table app_settings enable row level security;

insert into app_settings (key, value)
values ('photobooth_auto_approve', 'false'::jsonb)
on conflict (key) do nothing;
```
- **Policies:** None (service-role only).
- **Seeded key:** `'photobooth_auto_approve' = false`.

#### `public.game_scores` (Exact — `supabase/migrations/012_game_scores.sql`)
```sql
create table if not exists game_scores (
  name_key    text primary key,
  name        text not null check (char_length(name) between 1 and 40),
  score       integer not null check (score between 0 and 2000),
  plays       integer not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists game_scores_rank_idx
  on game_scores (score desc, updated_at asc);
alter table game_scores enable row level security;
```
- **Policies:** None (service-role only via `/api/game-scores`).

#### `public.rundown_items` (Exact — `supabase/migrations/014_rundown_items.sql` + `015_rundown_item_side.sql`)
```sql
create table if not exists rundown_items (
  id          bigint generated always as identity primary key,
  side        text not null default 'groom' check (side in ('groom', 'bride')),
  time_label  text not null check (char_length(btrim(time_label)) between 1 and 20),
  title       text not null check (char_length(btrim(title)) between 1 and 120),
  note        text not null default '' check (char_length(note) <= 300),
  sort_order  integer not null default 0 check (sort_order >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists rundown_items_order_idx
  on rundown_items (side, sort_order, id);
alter table rundown_items enable row level security;
```
- **Policies:** None (service-role only via `/api/admin/rundown-items`).

---

### 2.2 Tables Missing Base Migrations `001`–`003` (Inferred Columns — Live Verification Required)

Exact base SQL is **not** in the repo. Known columns are reconstructed from `src/types/*`, `src/lib/*`, `app/api/*`, and migrations `004`–`013`:

| Table | Known Columns (Evidence Source) | Uncertain / Unverified Details |
| --- | --- | --- |
| `public.wishes` | `id` (`number` in TS — likely `bigint` or `serial`), `name`, `message`, `created_at`, `status` (`'pending'\|'approved'\|'hidden'`), `is_pinned` (`boolean`) | Exact `id` type, defaults, `CHECK` constraints, `NOT NULL`, indexes, triggers, whether Realtime is enabled |
| `public.rsvp_guests` | `id` (unknown `bigint` vs `uuid`), `name`, `attendance`, `guest_count` (nullable `int`), `message` (nullable `text`), `event_responses` (`jsonb`, exact from `009`), `created_at` | Exact `id` type, `CHECK` on `attendance`/`guest_count`, `NOT NULL`, indexes |
| `public.guest_links` | Base: `id` (`number` in TS), `slug` (unique target of `onConflict: "slug"`), `name`, `created_at`, `first_viewed_at`, `last_viewed_at`, `view_count`, `relation`, `personal_note`, `is_featured`. Added in `009`–`013`: `category` (`text not null default 'kudus'`), `access_token` (`text not null` + unique index), `phone`, `wa_message`, `wa_status` (`text not null default 'pending'`), `wa_sent_at`, `wa_message_id`, `wa_error`, `side` (`text null`) | Exact `id` type, base indexes, exact column `GRANT` list after `011` and `013`, whether `slug` constraint is `UNIQUE` constraint vs unique index |
| `public.photobooth_photos` | `id` (`uuid`, validated by `UUID_RE`), `created_at`, `guest_name`, `storage_path`, `consent` (`boolean`), `status` (`text`) | Exact default of `status` (comment in `006` suspects `'approved'`), `CHECK` constraint on `status`, indexes, exact Realtime publication config |

---

### 2.3 Exact Trigger & Function Definitions Present in Repository

Only `public.guest_links_protect_category()` and `public.rsvp_guests_protect_event_responses()` have exact SQL in the repo. Final effective definition of `guest_links_protect_category()` (from `013_guest_side.sql`):

```sql
create or replace function guest_links_protect_category()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.category := 'kudus';
      new.access_token := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
      new.phone := null; new.wa_message := null; new.wa_status := 'pending';
      new.wa_sent_at := null; new.wa_message_id := null; new.wa_error := null;
      new.side := null;
    else
      new.category := old.category;
      new.access_token := old.access_token;
      new.phone := old.phone; new.wa_message := old.wa_message; new.wa_status := old.wa_status;
      new.wa_sent_at := old.wa_sent_at; new.wa_message_id := old.wa_message_id; new.wa_error := old.wa_error;
      new.side := old.side;
    end if;
  end if;
  return new;
end;
$$;
```

Trigger from `009_guest_event_visibility.sql`:
```sql
create or replace function rsvp_guests_protect_event_responses()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    new.event_responses := null;
  end if;
  return new;
end;
$$;
```

### 2.4 Missing RPC Definition — `record_guest_view(guest_slug)`

Called from `src/lib/guest-link-service.ts:134`:
```ts
await supabase.rpc("record_guest_view", { guest_slug: slug });
```
- **Exact SQL:** **MISSING from repository.**
- **Critical unknowns to verify live:**
  1. Is it `SECURITY DEFINER` or `SECURITY INVOKER`?
  2. Does it set `SET search_path = public`?
  3. Does it validate `guest_slug` / prevent arbitrary flooding or calling on nonexistent slugs?
  4. Which roles hold `EXECUTE` (`anon`, `authenticated`, `PUBLIC`)?
  5. Does it update `first_viewed_at`, `last_viewed_at`, and `view_count` atomically?

### 2.5 Exact RLS Policies Snapshot (`supabase/snapshots/pg_policies.json`, 16 entries)

- `wishes`: `"Allow public select wishes"` (`SELECT`, `{public}`, `qual: true`), `"Allow public insert wishes"` (`INSERT`, `{public}`, `with_check: true`)
- `rsvp_guests`: `"Allow public select rsvp"` (`SELECT`, `{public}`, `qual: true`), `"Allow public insert rsvp"` (`INSERT`, `{public}`, `with_check: true`)
- `guest_links`: `"Allow public select guest_links"` (`SELECT`, `{public}`, `qual: true`), `"Allow public update guest_links"` (`UPDATE`, `{public}`, `qual: true`), `"Allow public insert guest_links"` (`INSERT`, `{public}`, `with_check: true`)
- `photobooth_photos`: `"photobooth public reads approved"` (`SELECT`, `{anon}`, `status = 'approved'`), `"Guests can insert pending photos"` (`INSERT`, `{public}`, `consent = true AND status = 'pending'`), `"photobooth guests can insert with consent"` (`INSERT`, `{anon,authenticated}`, `consent = true AND status = 'approved'`), `"photobooth admin reads all"` (`SELECT`, `{authenticated}`, `true`), `"photobooth admin updates"` (`UPDATE`, `{authenticated}`, `true`), `"photobooth admin deletes"` (`DELETE`, `{authenticated}`, `true`)
- `storage.objects`: `"photobooth guests upload"` (`INSERT`, `{anon,authenticated}`, `bucket_id = 'photobooth' AND name ~ '^[0-9a-f-]{36}\.jpg$'`), `"photobooth admin delete files"` (`DELETE`, `{authenticated}`, `bucket_id = 'photobooth'`), `"photobooth admin deletes files"` (`DELETE`, `{authenticated}`, `bucket_id = 'photobooth'`) — **duplicate DELETE policy**

Note: `pg_policies.json` does **not** include `app_settings`, `game_scores`, or `rundown_items` because they have RLS enabled with zero policies (service-role only) or snapshot predates `012`–`015`.

---

## 3. Required Read-Only SQL Discovery Script (Run in Live Supabase SQL Editor)

Execute these **read-only** queries and paste the output (no secrets) back to complete `001_baseline.sql` before Milestone 1B:

```sql
-- 1. Columns, types, defaults, nullability
select table_name, ordinal_position, column_name, data_type, udt_name,
       is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- 2. Constraints & indexes
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
order by tablename, indexname;

select conrelid::regclass as table_name, conname, contype, pg_get_constraintdef(oid)
from pg_constraint
where connamespace = 'public'::regnamespace
order by table_name, conname;

-- 3. All RPC functions & triggers (including record_guest_view)
select p.proname, pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef as security_definer, pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

select event_object_table, trigger_name, event_manipulation, action_timing, action_statement
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

-- 4. Table & column grants (verify migration 010 column revokes!)
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon','authenticated','PUBLIC')
order by table_name, grantee, privilege_type;

select table_name, column_name, grantee, privilege_type
from information_schema.column_privileges
where table_schema = 'public' and grantee in ('anon','authenticated','PUBLIC')
order by table_name, column_name, grantee;

-- 5. Active RLS policies (public + storage)
select schemaname, tablename, policyname, permissive, cmd, roles, qual, with_check
from pg_policies
where schemaname in ('public', 'storage')
order by schemaname, tablename, policyname;

-- 6. Storage buckets & limits
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets;

-- 7. Realtime publication & extensions
select schemaname, tablename from pg_publication_tables where pubname = 'supabase_realtime';
select extname, extversion from pg_extension order by extname;

-- 8. Verify RLS enabled status on every public table
select relname as table_name, relrowsecurity as rls_enabled, relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by relname;
```

Alternatively, via CLI with read-only connection:
```bash
supabase db dump --schema public,storage --schema-only > supabase/snapshots/live_schema_readonly.sql
```
