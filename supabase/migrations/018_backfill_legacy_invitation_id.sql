-- ============================================================================
-- Migration 018: Backfill Legacy Agung & Ayu Invitation & Seed Events/Categories
-- ============================================================================
-- STATUS: TEMPLATE — Replace placeholder owner_id UUID with the real Supabase
--         Auth user UUID for the Agung & Ayu owner account BEFORE running on
--         staging/production.
-- PREREQUISITE: Run AFTER 016 and 017.
-- SAFE & IDEMPOTENT: Uses fixed deterministic UUID for the legacy root
--                    invitation and ON CONFLICT DO NOTHING so re-runs are safe.
--
-- ROLLBACK:
--   Delete backfilled references by setting invitation_id = null on domain
--   tables; leave invitation row intact or delete workspace if staging-only.
-- ============================================================================

-- Deterministic UUID reserved for the legacy root invitation (Agung & Ayu)
-- Replace owner_id below ONLY after creating the owner in Supabase Auth:
--   select id, email from auth.users where email = '<owner-email>';
do $$
declare
  v_legacy_invitation_id constant uuid := '00000000-0000-4000-8000-000000000001';
  v_legacy_workspace_id  constant uuid := '00000000-0000-4000-8000-000000000002';
  v_owner_id uuid;
begin
  -- Look up existing legacy invitation first (idempotent re-runs)
  if not exists (select 1 from public.invitations where id = v_legacy_invitation_id) then
    select id into v_owner_id from public.profiles order by created_at asc limit 1;
    if v_owner_id is null then
      raise notice 'Skipping legacy workspace/invitation seed: no profile exists yet. Create the owner user in Auth and profiles first, then re-run 018.';
      return;
    end if;

    insert into public.workspaces (id, owner_id, name, slug)
    values (v_legacy_workspace_id, v_owner_id, 'Agung & Ayu', 'agung-ayu')
    on conflict (id) do nothing;

    insert into public.workspace_members (workspace_id, user_id, role)
    values (v_legacy_workspace_id, v_owner_id, 'owner')
    on conflict (workspace_id, user_id) do nothing;

    insert into public.invitations (
      id, workspace_id, slug, status, is_legacy_root, title,
      event_timezone, primary_event_date, published_at, settings
    ) values (
      v_legacy_invitation_id,
      v_legacy_workspace_id,
      'agung-ayu',
      'published',
      true,
      'Agung & Tika Wedding',
      'Asia/Jakarta',
      '2026-12-04',
      now(),
      jsonb_build_object(
        'photobooth', jsonb_build_object(
          'enabled', true,
          'autoApprove', coalesce(
            (select (value = 'true'::jsonb) from public.app_settings where key = 'photobooth_auto_approve'),
            false
          )
        ),
        'photowall', jsonb_build_object('enabled', true),
        'wishes', jsonb_build_object('approvalRequired', false),
        'catchTheLove', jsonb_build_object('enabled', true)
      )
    )
    on conflict (id) do nothing;
  end if;

  -- Seed legacy guest categories
  insert into public.guest_categories (invitation_id, key, label, is_default, sort_order)
  values
    (v_legacy_invitation_id, 'kudus', 'Kudus', true, 0),
    (v_legacy_invitation_id, 'wonogiri', 'Wonogiri', false, 1)
  on conflict (invitation_id, key) do nothing;

  -- Seed legacy events (restricted event stays strictly in invitation_events)
  insert into public.invitation_events (
    invitation_id, key, title, event_type, date_iso, day_name, time_label,
    venue, address, maps_url, is_main, requires_rsvp, allowed_category_keys, sort_order
  ) values
    (
      v_legacy_invitation_id,
      'akad-resepsi',
      'Akad Nikah & Resepsi',
      'akad_reception',
      '2026-12-04',
      'Jum''at',
      '07:00 WIB',
      'Rumah Mempelai Wanita',
      'Ngembal Kulon, Gg. Juwet 2, RT.01/RW.03, Krasak, Kec. Jati, Kabupaten Kudus',
      'https://maps.app.goo.gl/bDvNSsKY8uW9VrG79',
      true,
      false,
      array['kudus', 'wonogiri'],
      0
    ),
    (
      v_legacy_invitation_id,
      'ngunduh-mantu',
      'Ngunduh Mantu',
      'ngunduh_mantu',
      '2026-12-27',
      'Minggu',
      'Waktu menyusul',
      'Rumah Mempelai Pria',
      'Klepu, Suberagung, Kec. Pracimantoro, Kabupaten Wonogiri, Jawa Tengah',
      'https://maps.app.goo.gl/5tgcRNxdQ4o9bFJS6',
      false,
      true,
      array['wonogiri'],
      1
    )
  on conflict (invitation_id, key) do nothing;

  -- Backfill invitation_id on all existing rows
  update public.guest_links
    set invitation_id = v_legacy_invitation_id,
        category_key = coalesce(category_key, category, 'kudus'),
        qr_token = coalesce(qr_token, replace(gen_random_uuid()::text, '-', ''))
    where invitation_id is null;

  update public.rsvp_guests
    set invitation_id = v_legacy_invitation_id
    where invitation_id is null;

  update public.wishes
    set invitation_id = v_legacy_invitation_id
    where invitation_id is null;

  update public.photobooth_photos
    set invitation_id = v_legacy_invitation_id
    where invitation_id is null;

  update public.rundown_items
    set invitation_id = v_legacy_invitation_id,
        group_label = coalesce(group_label, case when side = 'bride' then 'Sesi Wanita' else 'Sesi Pria' end)
    where invitation_id is null;

  update public.game_scores
    set invitation_id = v_legacy_invitation_id
    where invitation_id is null;
end $$;
