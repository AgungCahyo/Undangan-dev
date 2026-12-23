-- ============================================================================
-- Migration 045: Single Personal Plan (Arah A), Archived `premium` SKU,
-- Split PhotoBooth/PhotoWall Quota (300 photos / 250 MB / 2 MB per file),
-- and Storage-Level PhotoBooth Entitlement Enforcement.
-- ============================================================================
-- Safety & Backward Compatibility:
--   - Strictly additive & non-destructive: NEVER deletes packages, orders, or
--     historical `entitlements`.
--   - Legacy `premium` rows in `orders` and `entitlements` remain 100% valid
--     (including `removeBranding: true` and `maxStorageMb: 1000`).
--   - Does NOT touch Reseller point packages, reseller add-on configs, or
--     Reseller 6-month / 1-point lifecycle rules.
-- ============================================================================

-- ── 1) Catalog Alignment (Archive `premium`, Keep `basic` as Single Personal) ─
update public.packages
   set is_active = false,
       is_featured = false,
       updated_at = now()
 where code = 'premium';

update public.packages
   set name = 'Paket Personal',
       tagline = 'Semua template standar, musik latar, lirik tersinkron, Mini Game, tamu & edit tak terbatas, ruang media 200 MB, serta label halus KalaNikah. Aktif 12 bulan sejak terbit. PhotoBooth & PhotoWall tersedia sebagai add-on.',
       entitlements = coalesce(entitlements, '{}'::jsonb) || '{
         "maxInvitations": 1,
         "maxGuests": null,
         "maxStorageMb": 200,
         "canPublish": true,
         "photoBooth": false,
         "photoWall": false,
         "whatsappBlast": false,
         "removeBranding": false,
         "premiumTemplates": true,
         "customDomain": false,
         "backgroundMusic": true,
         "syncedLyrics": true,
         "miniGame": true
       }'::jsonb,
       is_active = true,
       is_featured = true,
       price_version = greatest(coalesce(price_version, 1), 5),
       updated_at = now()
 where code = 'basic';

update public.packages
   set tagline = 'Aktifkan kamera PhotoBooth tamu untuk undangan ini (kuota terpisah maks. 300 foto atau 250 MB · maks. 2 MB/foto). Mengikuti masa aktif publikasi undangan.',
       entitlements = coalesce(entitlements, '{}'::jsonb) || '{
         "photoBooth": true,
         "maxPhotoBoothPhotos": 300,
         "maxPhotoBoothMb": 250
       }'::jsonb,
       updated_at = now()
 where code = 'addon-photobooth';

update public.packages
   set tagline = 'Aktifkan layar Live PhotoWall untuk venue acara menggunakan foto PhotoBooth yang sama (tanpa kuota penyimpanan tambahan). Mengikuti masa aktif publikasi undangan.',
       updated_at = now()
 where code = 'addon-photowall';

update public.packages
   set tagline = 'Aktifkan PhotoBooth tamu dan Live PhotoWall sekaligus (kuota bersama maks. 300 foto atau 250 MB · maks. 2 MB/foto). Mengikuti masa aktif publikasi undangan.',
       entitlements = coalesce(entitlements, '{}'::jsonb) || '{
         "photoBooth": true,
         "photoWall": true,
         "maxPhotoBoothPhotos": 300,
         "maxPhotoBoothMb": 250
       }'::jsonb,
       updated_at = now()
 where code = 'addon-photobooth-bundle';

-- ── 2) Track Byte Size per PhotoBooth Photo ─────────────────────────────────
alter table public.photobooth_photos
  add column if not exists byte_size integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'photobooth_photos_byte_size_check'
  ) then
    alter table public.photobooth_photos
      add constraint photobooth_photos_byte_size_check
      check (byte_size is null or byte_size >= 0);
  end if;
end $$;

-- ── 3) Narrow Security-Definer Helper for Public PhotoBooth Upload Check ─────
create or replace function public.has_photobooth_entitlement_for_public(p_invitation_id uuid)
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
         and (
           i.is_legacy_root = true
           or exists (
             select 1
               from public.entitlements e
              where e.invitation_id = i.id
                and e.is_active = true
                and (e.expires_at is null or e.expires_at > now())
                and coalesce((e.features ->> 'photoBooth')::boolean, false) = true
           )
         )
    )
  end;
$$;

revoke all on function public.has_photobooth_entitlement_for_public(uuid) from public;
grant execute on function public.has_photobooth_entitlement_for_public(uuid) to anon, authenticated, service_role;

-- ── 4) Enforce 2 MB Limit & Active PhotoBooth Entitlement in Storage ─────────
do $$
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets
       set file_size_limit = 2097152,
           allowed_mime_types = array['image/jpeg']
     where id = 'photobooth';
  end if;

  if to_regclass('storage.objects') is not null then
    drop policy if exists "photobooth_guest_upload" on storage.objects;
    create policy "photobooth_guest_upload"
      on storage.objects for insert to anon, authenticated
      with check (
        bucket_id = 'photobooth'
        and (
          case
            when name ~* '^invitations/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/photos/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$'
              then public.is_invitation_published_for_public(((storage.foldername(name))[2])::uuid)
               and public.has_photobooth_entitlement_for_public(((storage.foldername(name))[2])::uuid)
            when name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$'
              then public.has_published_legacy_root_invitation()
            else false
          end
        )
      );
  end if;
end $$;
