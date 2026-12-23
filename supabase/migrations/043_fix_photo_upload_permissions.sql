-- ============================================================================
-- Migration 043: Fix Photo Upload "permission denied for table invitations"
-- ============================================================================
-- Root Cause:
--   1. `storage.objects` policy `photobooth_guest_upload` (and public read
--      policies `wishes_public_read_approved` / `photobooth_public_read_approved`)
--      directly queried `public.invitations` inside RLS `USING`/`WITH CHECK`
--      clauses for `anon, authenticated`.
--   2. Migrations 023 & 034 explicitly REVOKED all privileges on
--      `public.invitations` from `anon` and restricted `invitations_member_read`
--      to workspace members only. Consequently:
--        - `anon` browser uploads into Storage bucket `photobooth` aborted at
--          privilege check with PostgreSQL 42501 (`permission denied for table
--          invitations`).
--        - Logged-in (`authenticated`) guests outside the couple's workspace
--          received 0 rows from `invitations_member_read` and failed RLS checks.
--        - Incremental databases without `init_kalanikah_full.sql` could lack
--          tenant-prefixed `photobooth_guest_upload` or `invitation-media`
--          policies.
--
-- Fix (Minimal, Least-Privilege):
--   - Introduce narrow `SECURITY DEFINER` boolean helpers (`set search_path =
--     public`) that return ONLY `true`/`false` for `status = 'published'`
--     without granting `anon` SELECT privileges on `public.invitations` or
--     weakening workspace isolation on Personal/Reseller invitations.
--   - Re-assert clean table-level GRANTs & workspace-scoped RLS on
--     `invitations`, `invitation_assets`, and `invitation_revisions` for
--     `authenticated` owners/editors.
--   - Sync `photobooth` & `invitation-media` storage bucket policies cleanly.
--
-- Safety:
--   - Strictly additive / idempotent. Never disables RLS or grants `anon`
--     direct access to `public.invitations`.
-- ============================================================================

-- ── 1) Narrow Security-Definer Helpers for Published-State Checks ─────────────
create or replace function public.is_invitation_published_for_public(p_invitation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_invitation_id is null then false
    else exists (
      select 1
        from public.invitations i
       where i.id = p_invitation_id
         and i.status = 'published'
    )
  end;
$$;

create or replace function public.has_published_legacy_root_invitation()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.invitations i
     where i.is_legacy_root = true
       and i.status = 'published'
  );
$$;

revoke all on function public.is_invitation_published_for_public(uuid) from public;
grant execute on function public.is_invitation_published_for_public(uuid) to anon, authenticated, service_role;

revoke all on function public.has_published_legacy_root_invitation() from public;
grant execute on function public.has_published_legacy_root_invitation() to anon, authenticated, service_role;

-- ── 2) Re-assert Least-Privilege Table Privileges (Never Grant `anon`!) ───────
revoke all on
  public.invitations,
  public.invitation_revisions,
  public.invitation_assets
from anon;

grant select, insert, update, delete on public.invitations to authenticated, service_role;
grant select, insert, update, delete on public.invitation_assets to authenticated, service_role;
grant select, insert on public.invitation_revisions to authenticated;
grant select, insert, update, delete on public.invitation_revisions to service_role;

-- ── 3) Re-assert Tenant-Isolated Policies on Invitations & Assets ─────────────
drop policy if exists "invitations_member_read" on public.invitations;
create policy "invitations_member_read"
  on public.invitations for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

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

drop policy if exists "invitation_assets_tenant_read" on public.invitation_assets;
create policy "invitation_assets_tenant_read"
  on public.invitation_assets for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists "invitation_assets_tenant_all" on public.invitation_assets;
create policy "invitation_assets_tenant_all"
  on public.invitation_assets for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']));

-- ── 4) Replace Public Read Policies That Queried `public.invitations` Directly ─
drop policy if exists "wishes_public_read_approved" on public.wishes;
create policy "wishes_public_read_approved"
  on public.wishes for select to anon, authenticated
  using (
    status = 'approved'
    and public.is_invitation_published_for_public(invitation_id)
  );

drop policy if exists "photobooth_public_read_approved" on public.photobooth_photos;
create policy "photobooth_public_read_approved"
  on public.photobooth_photos for select to anon, authenticated
  using (
    status = 'approved'
    and public.is_invitation_published_for_public(invitation_id)
  );

-- ── 5) Storage Buckets & Policies (`photobooth` & `invitation-media`) ─────────
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'photobooth',
      'photobooth',
      true,
      5242880,
      array['image/jpeg']
    )
    on conflict (id) do update set
      public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg'];

    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'invitation-media',
      'invitation-media',
      true,
      15728800,
      array[
        'image/jpeg',
        'image/png',
        'image/webp',
        'audio/mpeg',
        'audio/mp3',
        'audio/wav',
        'audio/x-wav',
        'audio/ogg',
        'audio/mp4',
        'audio/x-m4a',
        'audio/aac'
      ]
    )
    on conflict (id) do update set
      public = true,
      file_size_limit = 15728800,
      allowed_mime_types = array[
        'image/jpeg',
        'image/png',
        'image/webp',
        'audio/mpeg',
        'audio/mp3',
        'audio/wav',
        'audio/x-wav',
        'audio/ogg',
        'audio/mp4',
        'audio/x-m4a',
        'audio/aac'
      ];
  end if;

  if to_regclass('storage.objects') is not null then
    drop policy if exists "photobooth admin delete files" on storage.objects;
    drop policy if exists "photobooth admin deletes files" on storage.objects;
    drop policy if exists "photobooth guests upload" on storage.objects;

    drop policy if exists "photobooth_public_read" on storage.objects;
    create policy "photobooth_public_read"
      on storage.objects for select to anon, authenticated
      using (bucket_id = 'photobooth');

    drop policy if exists "photobooth_guest_upload" on storage.objects;
    create policy "photobooth_guest_upload"
      on storage.objects for insert to anon, authenticated
      with check (
        bucket_id = 'photobooth'
        and (
          case
            when name ~* '^invitations/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/photos/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$'
              then public.is_invitation_published_for_public(((storage.foldername(name))[2])::uuid)
            when name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$'
              then public.has_published_legacy_root_invitation()
            else false
          end
        )
      );

    drop policy if exists "photobooth_tenant_delete_files" on storage.objects;
    create policy "photobooth_tenant_delete_files"
      on storage.objects for delete to authenticated
      using (
        bucket_id = 'photobooth'
        and case
          when (storage.foldername(name))[1] = 'invitations'
           and (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            then public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor', 'moderator'])
          else false
        end
      );

    drop policy if exists "invitation_media_public_read" on storage.objects;
    create policy "invitation_media_public_read"
      on storage.objects for select to anon, authenticated
      using (bucket_id = 'invitation-media');

    drop policy if exists "invitation_media_tenant_upload" on storage.objects;
    create policy "invitation_media_tenant_upload"
      on storage.objects for insert to authenticated
      with check (
        bucket_id = 'invitation-media'
        and case
          when (storage.foldername(name))[1] = 'invitations'
           and (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            then public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor'])
          else false
        end
      );

    drop policy if exists "invitation_media_tenant_delete" on storage.objects;
    create policy "invitation_media_tenant_delete"
      on storage.objects for delete to authenticated
      using (
        bucket_id = 'invitation-media'
        and case
          when (storage.foldername(name))[1] = 'invitations'
           and (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            then public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor'])
          else false
        end
      );
  end if;
end $$;
