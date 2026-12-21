# Keamanan dan Isolasi Data — KalaNikah

> **Status Dokumen:** Audit Keamanan Repository & Matriks Uji Isolasi
> **Prinsip Utama:** Jangan pernah mempercayai `user_id`, `workspace_id`, `tenant_id`, `role`, `price`, atau `payment_status` dari frontend. Database (RLS + constraint) dan otorisasi server adalah garis pertahanan utama.

---

## 1. Kondisi Aktual Keamanan (Terverifikasi di Kode)

### Kekuatan yang Sudah Ada
- **Auth server-side ketat:** `src/server/auth.ts` selalu memanggil `supabase.auth.getUser()` (bukan `getSession()` yang bisa dipalsukan).
- **Otorisasi berbasis RLS:** `requireWorkspaceRole(invitationId, allowedRoles)` memverifikasi kepemilikan `invitations` dan keanggotaan `workspace_members` melalui client JWT pengguna.
- **Anti-eskalasi `platform_role`:** Trigger `profiles_protect_platform_role` (migrasi 016) mencegah user `anon`/`authenticated` mengubah `profiles.platform_role`.
- **RLS aktif pada tabel inti & tenancy** (migrasi 020 & 022): `rsvp_guests`, `guest_links`, `wishes`, `photobooth_photos`, `rundown_items`, `game_scores`, `profiles`, `workspaces`, `workspace_members`, `invitations`, `invitation_revisions`, `guest_categories`, `invitation_events`, `invitation_assets`, `audit_logs`, `packages`, `orders`, `order_events`, `entitlements`.
- **Partisi Storage upload/delete:** Migrasi 021 membatasi upload/delete `invitation-media` hanya pada path `invitations/<uuid>/...` yang lulus `owns_invitation(...)`. Validasi **magic bytes** file gambar & audio dilakukan di server (`app/api/dashboard/invitations/[id]/media/route.ts`).
- **Webhook signature timing-safe:** `src/modules/billing/webhook.ts` memakai `crypto.timingSafeEqual`.
- **Publik hanya membaca snapshot terbit:** `getPublishedInvitationDocumentFromDb()` memfilter `status = 'published'` dan hanya membaca `published_revision_id`.

### Temuan Risiko & Gap Keamanan yang Ditemukan

| Tingkat | Temuan Aktual di Repository | Lokasi | Mitigasi yang Direkomendasikan |
|---|---|---|---|
| **Tinggi** | **Entitlement bocor lintas undangan dalam satu workspace** karena query tidak memfilter `invitation_id`. | `src/modules/billing/supabase-billing.ts:252–257` | Ganti menjadi scoping ketat berdasarkan `invitation_id`. |
| **Tinggi** | **Masih ada fallback deprecated `NEXT_PUBLIC_ADMIN_PIN`** pada guard legacy `/api/admin/*`. Jika env tersebut diset, PIN terpapar ke bundle client! | `src/server/admin-guard.ts:18–26` | Hapus fallback `NEXT_PUBLIC_ADMIN_PIN` dan migrasikan seluruh operasional ke Supabase Auth + RLS lalu pensiunkan `/api/admin/*`. |
| **Sedang** | **`storage.objects` `invitation_media_public_read` bersifat publik untuk seluruh bucket `invitation-media`**, termasuk foto pada undangan **draft** jika seseorang mengetahui path UUID-nya. | `supabase/migrations/021_templates_and_media_bucket.sql:104–107` | Untuk tahap awal gunakan path UUID acak (`randomUUID()`, sudah dilakukan). Untuk hardening penuh, pisahkan bucket `draft-media` (private + signed URL) atau verifikasi status terbit saat diperlukan. |
| **Sedang** | **SQL `GRANT` terlalu longgar pada migrasi 022** (`packages` & `entitlements` diberi `INSERT/UPDATE/DELETE` ke `authenticated`, meski masih dijaga RLS `is_platform_admin()`). | `supabase/migrations/022_billing_entitlements_and_platform_admin.sql:288–294` | Cabut `INSERT/UPDATE/DELETE` dari `authenticated` untuk tabel billing/audit agar hanya `service_role` yang dapat memodifikasinya (*defense in depth*). |
| **Sedang** | **Kuota storage tidak ditegakkan untuk upload gambar biasa** — baris 163 pada `media/route.ts` hanya mengecek `if (wantsAudio && usedBytes + buffer.length > quotaBytes)`. | `app/api/dashboard/invitations/[id]/media/route.ts:163` | Terapkan batas operasional yang wajar (anti-spam/DoS) untuk gambar juga (sesuai keputusan `OD-03`). |
| **Sedang** | **Belum ada `RESERVED_SLUGS` check** dan `invitations.slug` masih global unique. | `src/modules/invitations/starter.ts`, migrasi 016 | Tambahkan daftar reserved slugs server-side dan constraint DB. |
| **Sedang** | **Race condition `revision_number` (`SELECT MAX` lalu `INSERT`)** saat dua request menyimpan bersamaan. | `src/modules/invitations/supabase-repository.ts:590–612` | Bungkus dalam RPC Postgres atomik atau retry saat `23505`. |
| **Rendah–Sedang** | **Potensi `open redirect` / Host spoofing** pada resolusi custom domain di masa depan bila langsung mempercayai `X-Forwarded-Host` tanpa whitelist proxy. | Rancangan domain baru | Percayai `X-Forwarded-Host` hanya di belakang reverse proxy resmi & lookup wajib ke `domains.status = 'active'`. |
| **Rendah** | **Rate limiter in-memory (`src/server/rate-limit.ts`)** tidak berbagi state antar-instance serverless/multi-container. | `src/server/rate-limit.ts` | Pindahkan ke Redis/Upstash atau Postgres RPC saat trafik produksi meningkat. |

---

## 2. Pengamanan Akses Khusus di Masa Depan

### A. Reseller & Customer Isolation
- Tambahkan constraint/validasi server agar `invitations.customer_id` hanya boleh merujuk baris `customers` dengan **`workspace_id` yang sama**.
- `orders` dan `reseller_orders` selalu difilter oleh `workspace_id` dari membership server-side — **tidak pernah** dari body request.

### B. Customer-Assisted Edit Link (`/share/edit/[token]`)
- Token acak ≥ 32 byte (`crypto.randomBytes(32).toString("base64url")`).
- Database hanya menyimpan **`token_hash = SHA-256(token)`** (bukan token asli).
- Scope izin eksplisit: hanya boleh membaca/menyimpan **draft content** dan upload media pada **1 `invitation_id` spesifik**.
- **Diblokir keras:** ubah `status`, publish, buat order, baca data tamu/RSVP pribadi (kecuali diaktifkan eksplisit), hapus undangan, akses undangan lain.
- Wajib mendukung `expires_at`, `revoked_at`, rate-limit, dan header `X-Robots-Tag: noindex, nofollow`.

### C. Storage Isolation Saat Reseller/White-Label Aktif
- Undangan media: `invitations/<invitation_id>/media/<uuid>.<ext>` & `audio/<uuid>.<ext>` (sudah diterapkan).
- Branding tenant: `tenants/<workspace_id>/branding/<uuid>.<ext>` dengan policy RLS `has_workspace_role(workspace_id, array['owner'])`.
- **`upsert: false`** wajib selalu dipertahankan agar upload tidak dapat menimpa file milik tenant lain atau undangan lain.
- Penghapusan media wajib memverifikasi prefix `storagePath.startsWith(\`invitations/${id}/\`)` (sudah diterapkan di `media/route.ts:259`).

### D. Public Invitation Data Minimization
Halaman publik (`/i/[slug]` maupun custom domain) **hanya boleh mengekspos**:
- `published_revision_id` (setelah melewati `applyEntitlementsForPublicRender()`).
- Ucapan (`wishes`) dengan `status = 'approved'`.
- Foto PhotoBooth dengan `status = 'approved'`.
- Profil tamu tunggal hanya lewat token/slug terverifikasi (`GET /api/guest-profile`), **bukan** daftar seluruh tamu atau nomor WhatsApp.
- Tidak pernah mengekspos `draft_revision_id`, `email` pemilik, `orders`, `audit_logs`, atau `notes` internal reseller.

---

## 3. Matriks 8 Skenario Uji Isolasi Wajib (Acceptance Tests)

Semua skenario ini wajib lulus pada staging sebelum mengaktifkan pendaftaran publik penuh / Reseller:

| # | Skenario Uji | Ekspektasi Hasil |
|---|---|---|
| 1 | Akun A mencoba membaca draft Akun B (`GET /api/dashboard/invitations/<idB>` & direct Supabase query) | `404`/`403` dari API dan `0 rows` dari RLS |
| 2 | Akun A mencoba mengubah draft/publish undangan Akun B (`PATCH`/`POST /api/dashboard/invitations/<idB>`) | `404`/`403`, tidak ada revisi baru atau perubahan status |
| 3 | Reseller A mencoba membaca daftar pelanggan (`customers`) Reseller B | `0 rows` dari RLS dan `403`/`404` dari API |
| 4 | Reseller A mencoba membaca/mengubah transaksi (`orders` / `reseller_orders`) Reseller B | `0 rows` dari RLS dan `403`/`404` dari API |
| 5 | Token *customer-assisted* Undangan X mencoba mengakses/mengubah Undangan Y atau memanggil `/publish` | `403 Unauthorized`, scope terkunci ketat ke `invitation_id` X |
| 6 | Pengunjung anonim mengakses draft `/i/<draft-slug>` atau membaca `rsvp_guests` / `guest_links` / `wishes` pending | `404` untuk draft; `0 rows` / `401` untuk data privat & pending |
| 7 | Mengganti `workspaceId`, `invitationId`, `orderId`, atau `packagePrice` di payload API | Server mengabaikan/menolak dengan `400`/`403`, harga selalu dari DB |
| 8 | Upload file dengan path/ID milik tenant lain atau tipe file palsu (MIME spoofing) | Ditolak magic-bytes check (`400`), `upsert: false`, dan storage RLS menolak prefix silang (`403`) |

*(Tambahan wajib: Uji skenario #9 — Akun membeli 1 paket untuk Undangan A, lalu mencoba publish Undangan B dalam akun yang sama → **wajib ditolak `402`** saat `BILLING_ENFORCEMENT=strict`.)*

Lihat pula dokumen keamanan yang sudah ada di repository: `docs/security/security-remediation-plan.md` dan `docs/security/tenant-isolation-test-plan.md`.
