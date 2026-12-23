# Panduan Setup Supabase Baru — KalaNikah

Dokumen ini menjelaskan urutan penerapan [`supabase/init_kalanikah_full.sql`](../supabase/init_kalanikah_full.sql) pada proyek Supabase **baru yang masih kosong** (bukan migrasi inkremental). File SQL tersebut menggabungkan seluruh skema, constraint, trigger, fungsi, Row Level Security (RLS), kebijakan Storage, Realtime, dan data awal yang dibutuhkan KalaNikah tanpa bergantung pada migrasi lama `001`–`003` maupun `004`–`022`.

---

## 1. Prasyarat & Urutan Setup

### Langkah 1 — Buat Proyek Supabase Baru
1. Buka Supabase Dashboard → buat proyek baru.
2. Catat dari **Project Settings → API**:
   - Project URL (`NEXT_PUBLIC_SUPABASE_URL`)
   - Anon public key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - Service role key (`SUPABASE_SERVICE_ROLE_KEY` — **hanya untuk server**, jangan pernah diekspos ke browser)

### Langkah 2 — Konfigurasi Supabase Auth (Dashboard)
Di **Authentication → URL Configuration**:
- **Site URL**: URL produksi Anda (mis. `https://domain-anda.id`) atau `http://localhost:3000` untuk lokal.
- **Redirect URLs**: tambahkan:
  - `http://localhost:3000/auth/callback`
  - `https://domain-anda.id/auth/callback`

Di **Authentication → Providers → Email**:
- Aktifkan **Email** provider.
- Untuk produksi, aktifkan **Confirm email** dan konfigurasikan **Custom SMTP** di **Project Settings → Auth → SMTP Settings** agar email verifikasi dan reset password terkirim andal.

Di **Authentication → Providers → Google**:
- Lihat panduan lengkap konfigurasi Google Cloud Console, Authorized Redirect URI, dan allowlist URL per environment di [`docs/GOOGLE_OAUTH_SETUP.md`](./GOOGLE_OAUTH_SETUP.md).

### Langkah 3 — Jalankan `supabase/init_kalanikah_full.sql`
1. Buka **SQL Editor → New Query**.
2. Salin seluruh isi [`supabase/init_kalanikah_full.sql`](../supabase/init_kalanikah_full.sql).
3. Jalankan (**Run**). Skrip bersifat *idempotent*, sehingga aman dijalankan ulang jika diperlukan.

Yang otomatis dibuat oleh skrip:
- **22 tabel publik**: `profiles`, `workspaces`, `workspace_members`, `templates`, `template_versions`, `invitations`, `invitation_revisions`, `guest_categories`, `invitation_events`, `invitation_assets`, `guest_links`, `rsvp_guests`, `wishes`, `photobooth_photos`, `rundown_items`, `game_scores`, `app_settings`, `packages`, `orders`, `order_events`, `entitlements`, `audit_logs`.
- **Extensi**: `pgcrypto`.
- **Fungsi otorisasi & utility**: `set_updated_at()`, `is_platform_admin()`, `is_workspace_member()`, `has_workspace_role()`, `owns_invitation()`.
- **Trigger Auth & proteksi data**:
  - `on_auth_user_created` → `handle_new_user()` (membuat baris `profiles` dengan `platform_role = 'user'` secara paksa).
  - `profiles_protect_platform_role` (mencegah user mengubah `platform_role`).
  - `workspaces_protect_immutable_fields` (mencegah perubahan `owner_id` / `slug` langsung dari client).
  - `invitations_protect_server_fields` (mencegah manipulasi `is_legacy_root`, `workspace_id`, status `suspended`, dan field verifikasi custom domain dari client).
  - `guest_links_protect_server_fields` (memblokir `anon`, membuat `access_token` dan `qr_token` otomatis bila kosong, serta mengunci kolom status WA & statistik view).
  - `rsvp_guests_protect_event_responses` (mengunci `event_responses` dari `anon`/`authenticated`).
  - Trigger `updated_at` untuk seluruh tabel yang memiliki kolom `updated_at`.
- **RPC server-only**: `record_guest_view(guest_slug text)` (hanya `service_role` yang dapat mengeksekusi; dipanggil dari `POST /api/guest-view`).
- **RLS aktif di semua 22 tabel**, tanpa akses anonim langsung ke `guest_links`, `rsvp_guests`, `app_settings`, atau `order_events`.
- **Storage buckets & policies**:
  - `photobooth` (publik read, maks 5 MB, `image/jpeg`). Guest upload dibatasi ketat ke path `invitations/<uuid>/photos/<uuid>.jpg` untuk undangan berstatus `published`, atau path legacy `<uuid>.jpg` jika root legacy aktif & `published`. Hapus dibatasi ke `owner`/`editor`/`moderator` tenant.
  - `invitation-media` (publik read, maks 5 MB, `image/jpeg`, `image/png`, `image/webp`). Upload & hapus dibatasi ke `owner`/`editor` di folder `invitations/<uuid>/...`.
- **Realtime**: `public.photobooth_photos` ditambahkan ke publication `supabase_realtime` (dibutuhkan PhotoWall realtime).
- **Seed data aman** (tanpa PII/kredensial):
  - `app_settings`: `photobooth_auto_approve = false`.
  - `packages`: `free-draft`, `standard`, `premium`, `addon-photobooth-wall`, `addon-custom-domain`.

### Langkah 4 — Verifikasi Storage Buckets & Realtime
1. Buka **Storage → Buckets**: pastikan `photobooth` dan `invitation-media` ada dan bertipe **Public**.
2. Buka **Database → Replication** (`supabase_realtime`): pastikan tabel `photobooth_photos` aktif.

### Langkah 5 — Set Environment Variables (`.env.local` / Hosting)
Salin dari `.env.example` dan isi sesuai proyek Anda:

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Project URL Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Anon public key (aman untuk browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | Service role key (**server-only**, wajib untuk API wishes, RSVP, billing, guest links, photobooth submit, onboarding) |
| `NEXT_PUBLIC_SITE_URL` | Ya | URL utama aplikasi (dipakai untuk link tamu, OG image, redirect auth) |
| `NEXT_PUBLIC_ALLOW_SIGNUP` | Opsional | `true` untuk membuka registrasi pelanggan baru |
| `BILLING_ENFORCEMENT` | Opsional | `true` untuk mengaktifkan pembatasan publikasi sesuai paket berbayar |
| `PAYMENT_PROVIDER` | Opsional | `manual`, `midtrans`, `xendit`, atau `webhook` |
| `PAYMENT_WEBHOOK_SECRET` | Opsional | Rahasia verifikasi signature webhook pembayaran |
| `ADMIN_PIN` | Legacy | Hanya untuk route `/admin` lama (Agung & Tika). Hindari `NEXT_PUBLIC_ADMIN_PIN` di produksi. |
| `WHATSAPP_*`, `FONNTE_*`, `WAHA_*` | Opsional | Lihat [`docs/WHATSAPP.md`](./WHATSAPP.md) |

---

## 2. Mengangkat User Pertama Menjadi `platform_admin`

Role `platform_admin` **tidak pernah** dapat diberikan melalui registrasi, metadata signup, maupun update profil dari aplikasi. Setelah akun admin mendaftar lewat aplikasi (atau dibuat di **Authentication → Users**), jalankan SQL berikut secara manual di **Supabase SQL Editor**:

```sql
update public.profiles
set platform_role = 'platform_admin'
where id = (
  select id from auth.users where email = 'EMAIL_ADMIN_ANDA@contoh.id'
);
```

Verifikasi:
```sql
select p.id, u.email, p.platform_role
from public.profiles p
join auth.users u on u.id = p.id
where p.platform_role = 'platform_admin';
```

---

## 3. Seed Opsional Undangan Legacy Agung & Tika

Skrip utama **sengaja tidak** otomatis menetapkan user pertama yang mendaftar sebagai pemilik undangan root `is_legacy_root = true` (mencegah pelanggan pertama yang mendaftar secara tidak sengaja mengambil alih route `/`, `/agung-tika`, `/[guest]`, `/booth`, `/photowall`).

Jika Anda ingin mengaktifkan route root legacy di database baru, buat terlebih dahulu akun pemilik aslinya di Supabase Auth, lalu jalankan SQL berikut di **SQL Editor** dengan mengganti `EMAIL_PEMILIK_LEGACY`:

```sql
do $$
declare
  v_legacy_invitation_id constant uuid := '00000000-0000-4000-8000-000000000001';
  v_legacy_workspace_id  constant uuid := '00000000-0000-4000-8000-000000000002';
  v_owner_id uuid;
begin
  select id into v_owner_id
    from auth.users
   where email = 'EMAIL_PEMILIK_LEGACY';

  if v_owner_id is null then
    raise exception 'Akun pemilik legacy belum ditemukan di auth.users.';
  end if;

  insert into public.workspaces (id, owner_id, name, slug)
  values (v_legacy_workspace_id, v_owner_id, 'Agung & Tika', 'agung-tika')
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
      'photobooth', jsonb_build_object('enabled', true, 'autoApprove', false),
      'photowall', jsonb_build_object('enabled', true),
      'wishes', jsonb_build_object('approvalRequired', false),
      'catchTheLove', jsonb_build_object('enabled', true)
    )
  )
  on conflict (id) do nothing;

  insert into public.guest_categories (invitation_id, key, label, is_default, sort_order)
  values
    (v_legacy_invitation_id, 'kudus', 'Kudus', true, 0),
    (v_legacy_invitation_id, 'wonogiri', 'Wonogiri', false, 1)
  on conflict (invitation_id, key) do nothing;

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
end $$;
```

---

## 4. Peningkatan Keamanan Dibanding Migrasi Lama

1. **`orders` tidak lagi menerima INSERT langsung dari browser**: di migrasi `022`, policy `orders_owner_insert_pending` memungkinkan user terautentikasi menyisipkan order dengan nominal buatan sendiri lewat REST API. Di `init_kalanikah_full.sql`, pembuatan order wajib melewati server API (`serviceClient()`) agar harga selalu dihitung dari tabel `packages` di sisi server.
2. **`record_guest_view(text)` dikunci untuk `service_role` saja**: tidak lagi dapat dipanggil langsung oleh `anon` untuk spam view count.
3. **`workspaces_owner_update` ditambahkan**: di migrasi `020`, owner workspace tidak punya policy UPDATE sehingga pembaruan nama workspace di `POST /api/onboarding` diam-diam memengaruhi 0 baris. Sekarang owner dapat memperbarui nama workspace dengan proteksi trigger agar `owner_id` dan `slug` tetap tidak berubah.
4. **`photobooth_guest_upload` policy eksplisit**: mendukung upload JPEG ke path tenant (`invitations/<uuid>/photos/<uuid>.jpg`) hanya untuk undangan `published`, dan path legacy (`<uuid>.jpg`) hanya bila root legacy aktif & `published`.
5. **Integritas nominal order**: constraint `discount_idr <= amount_idr` dan `final_amount_idr = amount_idr - discount_idr` ditambahkan pada `public.orders`.
6. **Tidak ada duplikasi policy lama** (menghilangkan dua policy DELETE duplikat di `storage.objects` dan dua policy INSERT bertentangan di `photobooth_photos`).

---

## 5. Ketidakcocokan Kode Aplikasi yang Ditemukan Saat Audit

Bagian ini **tidak** dibuat-buat menjadi tabel/kolom palsu di SQL agar skema tetap akurat. Berikut temuan nyata pada source code yang perlu diperbaiki pada kode TypeScript sebelum fitur terkait digunakan di database baru:

1. **`app/api/dashboard/invitations/[id]/analytics/route.ts`**:
   - Baris 57 memanggil `.from("rsvp")` → seharusnya `"rsvp_guests"`.
   - Baris 65 memanggil `.from("photos")` → seharusnya `"photobooth_photos"`.
   - Baris 54 memilih kolom `"views, category, side"` pada `guest_links` → kolom kanonis adalah `view_count`.
2. **`app/api/dashboard/invitations/[id]/guests/route.ts` & `src/components/dashboard/operations/InvitationOperationsPanel.tsx`**:
   - `guests/route.ts` baris 15 memilih kolom `views` pada `guest_links`, sedangkan skema & `src/types/guest.ts` / `GuestRow.tsx` menggunakan `view_count`.
   - `guests/route.ts` baris 137 dapat mengirim `category: null`, padahal `guest_links.category` legacy bertipe `NOT NULL DEFAULT 'kudus' CHECK (category IN ('kudus', 'wonogiri'))`. Untuk kategori dinamis multi-tenant, aplikasi sebaiknya menulis ke kolom `category_key`.
3. **`app/api/admin/guest-links/route.ts` baris 74**:
   - Menggunakan `upsert(..., { onConflict: "slug" })`. Pada skema multi-tenant baru, indeks unik yang benar adalah `(invitation_id, slug)`, sehingga PostgreSQL akan menolak `ON CONFLICT (slug)` jika tidak ada constraint unik global pada `slug`. Endpoint legacy ini perlu diubah ke `onConflict: "invitation_id,slug"`.
4. **Cakupan modul di aplikasi**:
   - `templates` dan `template_versions` sudah dibuat dan siap dipakai; saat tabel belum memiliki baris, kode aplikasi otomatis menggunakan katalog bawaan di `src/modules/invitations/starter.ts`.

---

## 6. Status Validasi

- **Divalidasi secara statis**: semua 22 tabel yang dirujuk kode aplikasi (`app/` dan `src/`), seluruh kolom utama, foreign key, urutan pembuatan tabel (termasuk FK melingkar yang ditunda), fungsi helper, trigger, RPC `record_guest_view`, policy RLS, hak akses eksplisit `GRANT` untuk `service_role`/`authenticated`/`anon` (termasuk sequence), dan bucket Storage (`photobooth`, `invitation-media`) telah dicocokkan terhadap source code serta migrasi `004`–`023`.
- **Jika database lama sudah terlanjur dibuat tanpa `GRANT`** (muncul error `permission denied for table packages` / kode PostgreSQL `42501`), jalankan [`supabase/migrations/023_grant_table_privileges.sql`](../supabase/migrations/023_grant_table_privileges.sql) di **Supabase SQL Editor** untuk memperbaiki izin semua 22 tabel & sequence secara instan.
- **Belum dijalankan di PostgreSQL / Supabase live**: lingkungan ini tidak memiliki kredensial Supabase maupun layanan PostgreSQL lokal, sehingga `init_kalanikah_full.sql` dan `023_grant_table_privileges.sql` **belum dieksekusi langsung** pada database Supabase aktif. Uji coba di proyek staging kosong sangat disarankan sebelum produksi.
