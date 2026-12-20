-- ============================================================================
-- Migration 020: Harden RLS & Storage Policies for Multi-Tenant Isolation
-- ============================================================================
-- STATUS: RUN ONLY IN STAGING FIRST, AND MUST RUN **BEFORE** ENABLING PUBLIC
--         SUPABASE AUTH SIGNUP!
--
-- PREREQUISITES:
--   1. App deployed using server endpoints:
--        - POST /api/wishes (replaces direct anon INSERT)
--        - GET  /api/guest-profile (replaces direct anon SELECT on guest_links)
--        - POST /api/guest-view (replaces direct anon RPC call)
--        - POST /api/photobooth/submit (verifies Storage object server-side)
--   2. Migrations 016–019 verified cleanly.
--
-- ROLLBACK:
--   Re-create previous policies from supabase/snapshots/pg_policies.json ONLY
--   if public Auth registration remains strictly disabled.
-- ============================================================================

-- ── 1) rsvp_guests: remove public SELECT/INSERT; tenant-only reads ──────────
drop policy if exists "Allow public select rsvp" on public.rsvp_guests;
drop policy if exists "Allow public insert rsvp" on public.rsvp_guests;
drop policy if exists "rsvp_guests_tenant_read" on public.rsvp_guests;
create policy "rsvp_guests_tenant_read"
  on public.rsvp_guests for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "rsvp_guests_tenant_delete" on public.rsvp_guests;
create policy "rsvp_guests_tenant_delete"
  on public.rsvp_guests for delete to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']));

-- ── 2) guest_links: revoke public access; tenant CRUD + consolidated trigger ─
drop policy if exists "Allow public select guest_links" on public.guest_links;
drop policy if exists "Allow public insert guest_links" on public.guest_links;
drop policy if exists "Allow public update guest_links" on public.guest_links;
revoke all on public.guest_links from anon;

drop policy if exists "guest_links_tenant_select" on public.guest_links;
create policy "guest_links_tenant_select"
  on public.guest_links for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "guest_links_tenant_write" on public.guest_links;
create policy "guest_links_tenant_write"
  on public.guest_links for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

-- Consolidated protective trigger (replaces 4× redefinitions in 009–013)
create or replace function public.guest_links_protect_server_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'anon' then
    raise exception 'Direct anonymous writes to guest_links are not permitted';
  end if;
  if tg_op = 'INSERT' and new.access_token is null then
    new.access_token := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
  end if;
  if tg_op = 'INSERT' and new.qr_token is null then
    new.qr_token := replace(gen_random_uuid()::text, '-', '');
  end if;
  return new;
end;
$$;

drop trigger if exists guest_links_protect_category on public.guest_links;
drop trigger if exists guest_links_protect_server_fields on public.guest_links;
create trigger guest_links_protect_server_fields
  before insert or update on public.guest_links
  for each row execute function public.guest_links_protect_server_fields();

-- ── 3) wishes: public reads APPROVED on published invitations only ──────────
drop policy if exists "Allow public select wishes" on public.wishes;
drop policy if exists "Allow public insert wishes" on public.wishes;
drop policy if exists "Allow update for all" on public.wishes;
drop policy if exists "Allow delete for all" on public.wishes;

drop policy if exists "wishes_public_read_approved" on public.wishes;
create policy "wishes_public_read_approved"
  on public.wishes for select to anon, authenticated
  using (
    status = 'approved'
    and exists (
      select 1 from public.invitations i
      where i.id = wishes.invitation_id and i.status = 'published'
    )
  );

drop policy if exists "wishes_tenant_read" on public.wishes;
create policy "wishes_tenant_read"
  on public.wishes for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "wishes_tenant_moderate" on public.wishes;
create policy "wishes_tenant_moderate"
  on public.wishes for update to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

drop policy if exists "wishes_tenant_delete" on public.wishes;
create policy "wishes_tenant_delete"
  on public.wishes for delete to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

-- ── 4) photobooth_photos: drop conflicting INSERTs & global auth admin ──────
drop policy if exists "Guests can insert pending photos" on public.photobooth_photos;
drop policy if exists "photobooth guests can insert with consent" on public.photobooth_photos;
drop policy if exists "Guests can insert consented photos" on public.photobooth_photos;
drop policy if exists "photobooth admin reads all" on public.photobooth_photos;
drop policy if exists "photobooth admin updates" on public.photobooth_photos;
drop policy if exists "photobooth admin deletes" on public.photobooth_photos;
drop policy if exists "photobooth public reads approved" on public.photobooth_photos;

drop policy if exists "photobooth_public_read_approved" on public.photobooth_photos;
create policy "photobooth_public_read_approved"
  on public.photobooth_photos for select to anon, authenticated
  using (
    status = 'approved'
    and exists (
      select 1 from public.invitations i
      where i.id = photobooth_photos.invitation_id and i.status = 'published'
    )
  );

drop policy if exists "photobooth_tenant_read" on public.photobooth_photos;
create policy "photobooth_tenant_read"
  on public.photobooth_photos for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "photobooth_tenant_moderate" on public.photobooth_photos;
create policy "photobooth_tenant_moderate"
  on public.photobooth_photos for update to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

drop policy if exists "photobooth_tenant_delete" on public.photobooth_photos;
create policy "photobooth_tenant_delete"
  on public.photobooth_photos for delete to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator']));

-- ── 5) storage.objects: remove duplicate global DELETE policies ─────────────
drop policy if exists "photobooth admin delete files" on storage.objects;
drop policy if exists "photobooth admin deletes files" on storage.objects;

drop policy if exists "photobooth_tenant_delete_files" on storage.objects;
create policy "photobooth_tenant_delete_files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'photobooth'
    and (storage.foldername(name))[1] = 'invitations'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and public.owns_invitation(((storage.foldername(name))[2])::uuid, array['owner', 'editor', 'moderator'])
  );

-- Note: Keep existing "photobooth guests upload" only during legacy transition;
-- drop once POST /api/photobooth/upload-url signed uploads are live.

-- ── 6) rundown_items & game_scores tenant policies ──────────────────────────
drop policy if exists "rundown_tenant_read" on public.rundown_items;
create policy "rundown_tenant_read"
  on public.rundown_items for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

drop policy if exists "rundown_tenant_write" on public.rundown_items;
create policy "rundown_tenant_write"
  on public.rundown_items for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

drop policy if exists "game_scores_tenant_read" on public.game_scores;
create policy "game_scores_tenant_read"
  on public.game_scores for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor', 'moderator', 'viewer']));

-- ── 7) Core tenancy table policies ──────────────────────────────────────────
drop policy if exists "profiles_self_read" on public.profiles;
create policy "profiles_self_read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_platform_admin());

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "workspaces_member_read" on public.workspaces;
create policy "workspaces_member_read" on public.workspaces for select to authenticated
  using (public.is_workspace_member(id) or public.is_platform_admin());

drop policy if exists "workspace_members_read" on public.workspace_members;
create policy "workspace_members_read" on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists "workspace_members_owner_manage" on public.workspace_members;
create policy "workspace_members_owner_manage" on public.workspace_members for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner']))
  with check (public.has_workspace_role(workspace_id, array['owner']));

drop policy if exists "invitations_member_read" on public.invitations;
create policy "invitations_member_read" on public.invitations for select to authenticated
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());

drop policy if exists "invitations_owner_editor_write" on public.invitations;
create policy "invitations_owner_editor_write" on public.invitations for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']));

drop policy if exists "invitation_revisions_editor_read" on public.invitation_revisions;
create policy "invitation_revisions_editor_read" on public.invitation_revisions for select to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']) or public.is_platform_admin());

drop policy if exists "invitation_revisions_editor_insert" on public.invitation_revisions;
create policy "invitation_revisions_editor_insert" on public.invitation_revisions for insert to authenticated
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

drop policy if exists "guest_categories_tenant_all" on public.guest_categories;
create policy "guest_categories_tenant_all" on public.guest_categories for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

drop policy if exists "invitation_events_tenant_all" on public.invitation_events;
create policy "invitation_events_tenant_all" on public.invitation_events for all to authenticated
  using (public.owns_invitation(invitation_id, array['owner', 'editor']))
  with check (public.owns_invitation(invitation_id, array['owner', 'editor']));

drop policy if exists "invitation_assets_tenant_all" on public.invitation_assets;
create policy "invitation_assets_tenant_all" on public.invitation_assets for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'editor']));

drop policy if exists "audit_logs_owner_read" on public.audit_logs;
create policy "audit_logs_owner_read" on public.audit_logs for select to authenticated
  using (
    public.is_platform_admin()
    or (workspace_id is not null and public.has_workspace_role(workspace_id, array['owner']))
  );
