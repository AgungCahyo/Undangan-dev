# Handoff Teknis: Fase 7 (Reseller) & Fase Berikutnya — KalaNikah

> **Terakhir Diperbarui:** 2026-12-21  
> **Tujuan:** Menjadi titik awal tunggal bagi agent/engineer berikutnya untuk menuntaskan validasi **Fase 7 (Reseller System)**, melanjutkan **Fase 8 (White-Label Platform)**, dan menyelesaikan item tertunda tanpa mematahkan core engine maupun alur Direct Customer.

---

## 1. Status Eksekusi Saat Ini

| Tahap | Status | Catatan |
|---|---|---|
| **Fase 1–5** (Direct Customer, Multi-draft, Domain/Slug schema, Billing per-invitation, Security hardening) | Selesai di kode | Migrasi `025_platform_hardening_and_domain_slugs.sql` sudah dijalankan user di Supabase. |
| **Fase 6** (Multi-tenant workspace foundation) | Selesai di kode | Migrasi `026_multi_tenant_workspace_foundation.sql` sudah dijalankan user di Supabase. Helper `src/server/tenant-context.ts` aktif dengan fallback pre-026. |
| **Fase 7** (Reseller System) | Selesai di kode, **menunggu migrasi 027 & QA live** | Skema, module, API, halaman `/business`, `/business/onboarding`, `/business/dashboard`, dan `/share/edit/[token]` sudah dibuat dan lulus build/test/lint. |
| **Perapian UX/UI** (de-duplikasi & navigasi terpadu) | Selesai di kode | `PublicHeader` (4 tautan publik), `PublicFooter` bersama, `WorkspaceHeader` terpadu untuk area akun, de-duplikasi `/pricing`, `/templates`, `/`, `/dashboard`, `/dashboard/billing`, dan `/business/dashboard`. |
| **Fase 8** (White-Label Platform) | Belum dimulai | Menunggu migrasi 027 terverifikasi, keputusan produk `OD-08`, serta penambahan kolom verifikasi domain & host routing. |

### Baseline Verifikasi Kode Terakhir
- `npx vitest run`: **21/21 file tes lulus (166/166 tes)** — termasuk `src/modules/reseller/reseller.test.ts`.
- `compile_applet` (`next build` + typecheck): **Lulus (0 error)**.
- `lint_applet` (`eslint`): **0 error**, **2 warning pre-existing** (dibiarkan apa adanya):
  - `src/components/e2e/BuilderE2EHarness.tsx:274` (`@next/next/no-img-element`)
  - `src/components/photobooth/PhotoWall.tsx:475` (`@next/next/no-img-element`)
- **Batasan lingkungan container:** `.env.local` tidak menyimpan `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`. Oleh karena itu, pesan stderr `"Missing Supabase credentials..."` saat menjalankan `vitest` bersifat wajar, dan **query/RLS Supabase live belum diverifikasi dari container ini**.

---

## 2. Status Migrasi Database Supabase

| File Migrasi | Status di Supabase User | Isi Utama |
|---|---|---|
| `025_platform_hardening_and_domain_slugs.sql` | **Sudah dijalankan** | `public.domains`, `public.slug_redirects`, `invitations.domain_id`, composite unique index `(domain_id, slug)`, RLS, pencabutan DML `anon`/`authenticated` pada `packages`/`entitlements`/`orders`. |
| `026_multi_tenant_workspace_foundation.sql` | **Sudah dijalankan** | Perluasan `public.workspaces` (`tenant_type`, `status`, `business_profile`, `branding`, `default_domain_id`), trigger `workspaces_protect_tenant_fields()`. |
| `027_reseller_system.sql` | **BELUM dikonfirmasi dijalankan** | `public.customers`, `invitations.customer_id`, `public.reseller_orders` (terpisah dari `public.orders`), trigger integritas lintas workspace (`reseller_orders_check_workspace_integrity`, `invitations_check_customer_workspace`), `public.invitation_edit_links` (SHA-256 `token_hash`), RLS, serta policy Storage `tenants/<workspace_id>/branding/`. |

> **Wajib dilakukan pertama oleh user/staging sebelum QA live Fase 7:** jalankan `supabase/migrations/027_reseller_system.sql` di Supabase SQL Editor. Jika belum dijalankan, `/business/dashboard` tetap aman dibuka dan menampilkan peringatan `schemaReady === false`.

---

## 3. Inventaris File Fase 7 & Perapian Navigasi

### Skema & Core Module
- `supabase/migrations/027_reseller_system.sql`
- `src/modules/reseller/share-token.ts` — `generateEditShareToken`, `hashEditShareToken`, `isValidEditTokenFormat`, `isShareLinkUsable`, `sanitizeEditLinkScopes`, `canUseEditLinkScope`, `computeResellerMargin`.
- `src/modules/reseller/supabase-reseller.ts` — `getResellerOverview`, `activateResellerProfile`, `createResellerCustomer`, `createResellerOrder`, `updateResellerOrder`, `createInvitationEditLink`, `revokeInvitationEditLink`, `resolveInvitationByEditToken`, `saveContentDraftViaEditToken`.
- `src/modules/reseller/reseller.test.ts` — unit test token hashing, scope, expiry, margin.

### API Routes
- `app/api/business/overview/route.ts` — `GET` overview workspace reseller (`private, no-store`).
- `app/api/business/onboarding/route.ts` — `POST` aktivasi `tenant_type = 'reseller'` (owner-only, rate-limited, audit log; tidak pernah menurunkan `whitelabel` atau mengaktifkan ulang `suspended`).
- `app/api/business/customers/route.ts` — `GET`, `POST` pelanggan per `workspace_id`.
- `app/api/business/orders/route.ts` — `GET`, `POST`, `PATCH` pesanan reseller (margin dihitung di server).
- `app/api/business/edit-links/route.ts` — `POST` (mengembalikan `shareToken` & `sharePath` satu kali saja) dan `DELETE` (cabut tautan). Menolak `is_legacy_root`.
- `app/api/share/edit/[token]/route.ts` — `GET`, `PATCH` konten draft terbatas dengan rate-limit, `Cache-Control: private, no-store`, dan `X-Robots-Tag: noindex, nofollow`.

> **Catatan bug yang sudah diperbaiki:** properti section `closing` pada `src/modules/invitations/schema.ts` adalah `message` (maks **400** karakter), bukan `text`. Sudah diselaraskan di `saveContentDraftViaEditToken`, `app/api/share/edit/[token]/route.ts`, dan `app/share/edit/[token]/page.tsx`.

### Halaman UI & Komponen
- `app/business/page.tsx` + `src/components/business/MarginSimulatorClient.tsx` — landing publik program reseller + kalkulator simulasi (berlabel eksplisit **bukan tarif final**).
- `app/business/onboarding/page.tsx` + `src/components/business/BusinessOnboardingClient.tsx` — aktivasi/pembaruan profil bisnis (memakai `WorkspaceHeader`).
- `app/business/dashboard/page.tsx` + `src/components/business/BusinessDashboardClient.tsx` — 4 tab: **Pelanggan**, **Pesanan & Margin**, **Undangan & Share Link**, **Profil Bisnis** (memakai `WorkspaceHeader` & `StatusText` tanpa badge kotak statis).
- `app/share/edit/[token]/page.tsx` + `src/components/business/CustomerAssistedEditorClient.tsx` — formulir draft terbatas untuk pasangan (`robots: noindex, nofollow`), tanpa akses daftar tamu, tagihan, pesanan, maupun tombol publikasi.
- Shell navigasi terpadu:
  - `src/components/public/PublicHeader.tsx` (4 tautan publik: `Template`, `Contoh`, `Harga`, `Untuk Bisnis` + tombol `Masuk / Daftar`; tautan ganda `Dashboard` sudah dihapus karena `/login` otomatis mengarahkan pengguna yang sudah masuk ke `/dashboard`).
  - `src/components/public/PublicFooter.tsx` (footer bersama di `/`, `/templates`, `/pricing`, `/business`).
  - `src/components/dashboard/WorkspaceHeader.tsx` (header akun bersama di `/dashboard`, `/dashboard/billing`, `/business/dashboard`, `/business/onboarding`: `Undangan`, `Paket & Tagihan`, `Mode Bisnis`, `Keluar`).

---

## 4. Invarian Teknis & Keamanan Wajib

Agent berikutnya **tidak boleh** melanggar aturan berikut:
1. **Pertahankan core engine & backward compatibility:** jangan mengubah `InvitationDocumentV1`, `DocumentRenderer`, Component Registry, 6 sistem desain template, `InvitationBuilder`, `VisualEditorStudio`, autosave, undo/redo, atau merusak route `/`, `/agung-tika`, `/i/[slug]`, dan akun `tenant_type = 'personal'`.
2. **Jangan ganggu label E2E existing:** `tests/e2e/studio-modes.spec.ts` mengandalkan tombol `Pratinjau Draft Penuh` di `VisualEditorStudio.tsx`.
3. **Isolasi data multi-tenant:**
   - Semua query pelanggan/pesanan/edit-link wajib dibatasi `workspace_id` + pemeriksaan keanggotaan `workspace_members`.
   - Mutasi sensitif (`workspaces.tenant_type`, `workspaces.status`, `packages`, `entitlements`, `orders`) hanya melalui server `service_role`.
   - Jangan pernah menyimpan token *share-edit* dalam bentuk plaintext; hanya SHA-256 hex digest (`token_hash`).
   - Jangan mengekspos `/share/edit/[token]` ke mesin pencari (`noindex, nofollow`, `private, no-store`).
4. **Konvensi UI & lingkungan:**
   - Bahasa Indonesia untuk seluruh UI.
   - Zero-pill untuk metadata statis (gunakan `StatusText` atau teks dengan pemisah `·` / `/`).
   - Gunakan `WorkspaceHeader` untuk halaman terautentikasi dan `PublicHeader` + `PublicFooter` untuk halaman publik.
   - Dilarang memakai `window.alert` / `window.confirm` (kendala iFrame).
   - Jangan menambah tombol Google OAuth sebelum kredensial OAuth dikonfigurasi.
   - **Jangan mengarang harga, komisi, durasi publikasi, atau syarat grosir** sebelum `OD-01`–`OD-08` diputuskan user.

---

## 5. Backlog Penuntasan Fase 7 (Disarankan Sebelum Masuk Fase 8)

Setelah user menjalankan migrasi `027_reseller_system.sql`, kerjakan urutan berikut:

1. **Verifikasi Live DB & RLS (Staging/Supabase):**
   - Uji isolasi **Reseller A vs Reseller B**: pastikan `SELECT/INSERT/UPDATE/DELETE` lintas `workspace_id` pada `customers`, `reseller_orders`, `invitation_edit_links`, dan `invitations.customer_id` ditolak oleh RLS dan trigger `reseller_orders_check_workspace_integrity`.
   - Uji token *Customer-Assisted*:
     - Valid & aktif → bisa `GET` & `PATCH` draft undangan terkait, `last_used_at` terisi, `published_revision_id` tidak ikut berubah.
     - Token salah / dicabut / kedaluwarsa → ditolak (`404`/`403`).
     - Tidak bisa mengubah status publikasi, slug, pesanan, daftar tamu, maupun undangan lain.
     - Undangan `is_legacy_root` ditolak saat pembuatan tautan.
2. **Kelengkapan CRUD Reseller (bila dibutuhkan operasional):**
   - Edit & hapus/arsip `customers` (`PATCH`/`DELETE /api/business/customers`).
   - Sinkronisasi `invitations.customer_id` saat menautkan pesanan ke undangan (`createResellerOrder` / `updateResellerOrder`), agar daftar undangan menampilkan pelanggan pemiliknya secara konsisten.
   - Filter/pencarian & paginasi di tab **Pelanggan** dan **Pesanan & Margin** jika data sudah > 100 baris (saat ini query `.limit(100)`).
   - Validasi dan alur **state transition** pada `reseller_orders.order_status` (saat ini masih enum terbuka).
3. **Ekstensi *Customer-Assisted* untuk Foto & Data Tambahan (Opsional):**
   - Kolom `invitation_edit_links.scopes` dan helper `canUseEditLinkScope` sudah mendukung `['content', 'media']`, namun API `app/api/share/edit/[token]/route.ts` saat ini **hanya mengaktifkan `content`** (nama mempelai, tanggal utama, kutipan pembuka, pesan penutup).
   - Jika diminta user, tambahkan: (a) field acara/cerita/hadiah opsional yang tervalidasi Zod, dan/atau (b) endpoint upload media khusus scope `media` dengan verifikasi MIME, batas ukuran operasional, dan prefix Storage `invitations/<invitation_id>/`.
4. **Upload Aset Branding Reseller:**
   - Policy Storage `tenants/<workspace_id>/branding/` sudah disiapkan di migrasi `027`. Bangun endpoint server upload logo (validasi MIME & ukuran, owner-only) dan tampilkan preview + hapus logo di `BusinessOnboardingClient` / `Profil Bisnis`.
5. **Pengujian E2E Playwright (Fase 7):**
   - Tambahkan skenario E2E untuk alur `/business` → `/business/onboarding` → `/business/dashboard` (tambah pelanggan, catat pesanan, buat & cabut share link) → `/share/edit/[token]` (simpan draft, pastikan tombol publikasi tidak ada).
6. **Penetapan Kebijakan Billing Reseller (`OD-04`, `OD-05`):**
   - Saat user sudah menetapkan skema harga grosir/kredit/komisi, baru tambahkan tabel ledger kredit/penagihan reseller dan hubungkan ke `orders` platform. Jangan mengubah `public.reseller_orders` menjadi tagihan gateway tanpa keputusan `OD-05`.

---

## 6. Rencana Teknis Fase 8 — White-Label Platform

**Prasyarat:** Fase 7 terverifikasi di Supabase live + keputusan komersial **`OD-08`** disepakati.

### Peringatan Penting: Rekonsiliasi Skema `public.domains` (Migrasi `025` vs Dokumen Awal)
Sebelum menulis migrasi `028+`, perhatikan perbedaan nama nilai kolom pada **migrasi `025` yang sudah terpasang di DB** dibanding rancangan awal di `docs/architecture/DOMAIN_AND_SLUG_STRATEGY.md`:

| Aspek | Aktual di Migrasi `025` (DB Live) | Rancangan Awal `DOMAIN_AND_SLUG_STRATEGY.md` |
|---|---|---|
| Kolom jenis domain | `kind` (`'platform' \| 'reseller' \| 'white_label' \| 'custom'`) | `domain_kind` (`'platform_default' \| 'tenant_brand' \| 'invitation_custom'`) |
| Kolom status | `status` (`'pending_verification' \| 'active' \| 'disabled'`) | Termasuk `'verified'`, `'ssl_pending'`, `'failed'` |
| Kolom verifikasi DNS | **Belum ada** di `public.domains` | `verification_token`, `verified_at` |

**Rekomendasi:** Pertahankan kolom `kind` yang sudah ada di migrasi `025` dan tambahkan secara **aditif** (`028_whitelabel_domains_and_catalog.sql`):
- Kolom pada `public.domains`: `verification_token text`, `verified_at timestamptz`, `ssl_status text`, `last_checked_at timestamptz`, `failure_reason text`.
- Tabel `public.tenant_template_settings`: `(workspace_id, template_key, is_enabled, display_order, custom_label, custom_price_idr)` dengan RLS per `workspace_id`.

### Urutan Implementasi Fase 8
1. **Verifikasi DNS TXT Server-Side:**
   - Gunakan kembali `src/modules/billing/custom-domain.ts` (`normalizeAndValidateCustomDomain`, prefix `_undangan-verify`).
   - Buat endpoint owner-only untuk mendaftarkan domain (`status = 'pending_verification'`, token `crypto.randomBytes`), cek DNS TXT server-side (`node:dns/promises`), dan pencabutan domain.
   - Jangan pernah mengaktifkan domain hanya berdasarkan input frontend.
2. **Host-Header Routing Aman (Middleware / Server Helper):**
   - Ekstrak hostname dari header tepercaya (normalisasi lowercase, tanpa port).
   - Resolve `public.domains` dengan `status = 'active'` (cache pendek dengan invalidasi).
   - `kind = 'platform'` → routing normal KalaNikah.
   - `kind = 'white_label' | 'reseller'` → muat `resolveTenantContext(workspace_id)`, layani katalog/undangan tenant di `<domain>/<slug>`.
   - `kind = 'custom'` → arahkan `/` langsung ke satu undangan terikat.
   - Hostname tidak dikenal / non-aktif → kembalikan `404` / halaman domain belum terhubung (**tidak pernah** jatuh ke undangan tenant lain).
3. **Injeksi Branding Tenant Tanpa Duplikasi Template:**
   - Teruskan `branding` (`displayName`, `logoUrl`, `accentColor`, `hidePlatformBadge`) dari `resolveTenantContext()` ke metadata OG, halaman undangan publik, dan `/share/edit/[token]`.
   - Sembunyikan watermark/badge KalaNikah hanya jika `hidePlatformBadge === true` dan entitlement white-label/remove-branding aktif.
4. **Katalog Template per Partner:**
   - Terapkan filter `tenant_template_settings` pada storefront domain white-label tanpa memodifikasi `TEMPLATE_CATALOG` global.
5. **Uji Isolasi Cross-Domain:**
   - Pastikan `domainA.test/agung-ayu` dan `domainB.test/agung-ayu` menampilkan dua undangan berbeda dengan branding dan metadata OG masing-masing tanpa kebocoran data/cache.

---

## 7. Keputusan Produk yang Masih Terbuka

Rujukan lengkap ada di `docs/product/BUSINESS_MODEL.md`. Sebelum membangun fitur monetisasi/komersial lanjutan, konfirmasikan dengan pemilik produk:
- **`OD-01`:** Harga resmi paket publikasi, upgrade, dan add-on.
- **`OD-02`:** Masa aktif publikasi (selamanya vs 6/12 bulan + grace period).
- **`OD-03`:** Batas operasional gratis untuk draft (ukuran file, jumlah foto/draft anti-spam, retensi draft terbengkalai).
- **`OD-04`:** Skema biaya Reseller (bayar per undangan grosir, kredit/deposit, atau langganan bulanan).
- **`OD-05`:** Arus penagihan Reseller ke pelanggan (manual/rekening reseller vs payment gateway KalaNikah / split payment).
- **`OD-06`:** Payment gateway produksi utama (Midtrans, Xendit, atau lainnya).
- **`OD-07`:** Kebijakan refund dan efeknya terhadap undangan terbit.
- **`OD-08`:** Harga, cakupan fitur, domain, dan SLA White-Label.

---

## 8. Cara Cepat Memulai di Sesi Agent Berikutnya

1. Konfirmasi ke user apakah **`supabase/migrations/027_reseller_system.sql`** sudah dijalankan di Supabase.
2. Baca dokumen ini bersama `docs/architecture/SECURITY_AND_DATA_ISOLATION.md` dan `docs/product/BUSINESS_MODEL.md`.
3. Jalankan baseline cepat jika ingin memastikan repositori sehat:
   - `npx vitest run` (ekspektasi: 21 file, 166 tes lulus)
   - `compile_applet` & `lint_applet` (ekspektasi: 0 error)
4. Prioritaskan item **Bagian 5 (Penuntasan Fase 7)** sebelum memulai **Bagian 6 (Fase 8)** kecuali user memberi instruksi lain atau sudah menjawab `OD-04` / `OD-05` / `OD-08`.
