# Roadmap Implementasi Bertahap — KalaNikah

> **Status Dokumen:** Urutan Implementasi yang Direkomendasikan (Belum Mengubah Kode Produksi)
> **Prinsip Utama:** Jangan membangun white-label penuh secara prematur. Amankan pengalaman & monetisasi Direct Customer terlebih dahulu, lalu bangun lapisan Reseller dan White-Label secara aditif di atas core engine yang sama.
> **Handoff Terkini (Fase 7 & selanjutnya):** Lihat [`HANDOFF_PHASE_7_AND_NEXT.md`](./HANDOFF_PHASE_7_AND_NEXT.md) untuk status implementasi aktual, migrasi DB, inventaris file, dan langkah lanjutan bagi agent berikutnya.

---

## Ringkasan Fase & Dependensi

```text
Fase 1: Stabilitas Direct Customer & Perapian UX Konversi
   ↓
Fase 2: Invitation Architecture & Multi-Invitation per Akun (Tanpa Batas Draft Artifisial)
   ↓
Fase 3: Domain & Slug Architecture (domain + slug, Reserved Slugs, Redirects)
   ↓
Fase 4: Publication & Payment per Invitation (Scoping Entitlement + State Machine + Gateway)
   ↓
Fase 5: Security & Data Isolation Hardening (RLS, Grants, Legacy Admin Cleanup, Uji 8+1 Skenario)
   ↓
Fase 6: Multi-Tenant Foundation (Perluasan Aditif workspaces → Tenant Profile & Branding)
   ↓
Fase 7: Reseller System (/business, Customers, Reseller Orders, Customer-Assisted Share Link)
   ↓
Fase 8: White-Label Platform (Custom Domain Host Routing, Katalog per Tenant, Branding Penuh)
```

---

## Fase 1 — Stabilitas Direct Customer

**Tujuan:** Memastikan calon pasangan bisa masuk dari landing page hingga menyelesaikan undangan tanpa friksi atau kebingungan.
**Ruang Lingkup:**
- Lengkapi `/` (Landing Page): tombol sekunder *Lihat Template* di hero, section FAQ, teaser `/business`, penyelarasan copy berbasis manfaat.
- Lengkapi `/templates`: teruskan `tier` dari `TEMPLATE_CATALOG` ke `PublicTemplateSummary`, tambahkan lencana & filter **Free / Premium**, pastikan `?template=<key>` bertahan sampai pembuatan draft.
- Tambahkan **Google OAuth (`signInWithOAuth`)** pada `/login` & `/register` (tetap menjaga registrasi minimalis).
- Pastikan keenam template tetap lulus compatibility test (dinamis: tambah/hapus acara, konten opsional, gambar & audio).

**Prasyarat:** Tidak ada migrasi DB wajib.
**Kriteria Selesai & Pengujian:**
- E2E browser flow: `/` → `/templates` (filter Free/Premium) → pilih template → register/login → `/onboarding` → `/dashboard/[id]` (6 langkah).
- Regression test 6 template (`vitest`) + build & lint 0 error.

---

## Fase 2 — Invitation Architecture & Multi-Invitation per Akun

**Tujuan:** Memastikan satu akun bebas membuat banyak draft undangan secara bersih, aman, dan tidak saling mengganggu.
**Ruang Lingkup:**
- Hapus gating `maxInvitations` untuk pembuatan draft pada `POST /api/dashboard/invitations` (pertahankan rate-limit anti-abuse).
- Tambahkan endpoint & UI **arsip / hapus undangan** (soft-archive default agar data aman) dan opsional **duplikasi undangan** di `/dashboard`.
- Jadikan pembuatan `revision_number` di `saveInvitationDraft()` & `publishInvitationDraft()` atomik (Postgres RPC atau retry terkendali untuk `23505`).
- Tambahkan kebijakan retensi/compaction aman untuk revisi `kind = 'autosave'` (selalu jaga `published`, `checkpoint`, dan `draft_revision_id`).
- Lengkapi indikator *"Ada perubahan belum diterbitkan"* dan aksi *Terbitkan Perubahan* di `/dashboard/[invitationId]` & `/dashboard`.

**Migrasi:** Aditif kecil (RPC `create_invitation_revision` jika dipilih) — backward compatible penuh.
**Kriteria Selesai & Pengujian:**
- Unit & integration test membuat 3+ draft dalam 1 akun tanpa blokir.
- Uji post-publish edit: draft berubah, halaman publik `/i/[slug]` tetap menyajikan snapshot `published_revision_id` sampai pengguna menekan *Terbitkan Perubahan*.

---

## Fase 3 — Domain & Slug Architecture

**Tujuan:** Menghapus constraint global unique pada `invitations.slug` agar dua tenant/domain dapat memakai slug sama dengan aman.
**Ruang Lingkup:**
- Tambahkan daftar & validasi `RESERVED_SLUGS` pada server (`src/modules/invitations/starter.ts` + API).
- Tambah tabel `public.domains` (migrasi aditif) dan seed domain platform default.
- Tambah kolom `invitations.domain_id`, backfill semua undangan existing, buat unique index komposit `(domain_id, slug)`, lalu baru lepas constraint lama `invitations_slug_key` setelah seluruh caller query diperbarui.
- Tambah tabel `public.slug_redirects` + endpoint ubah slug di `/api/dashboard/invitations/[id]` (dengan redirect `308` mempertahankan query tamu).
- Perbarui `public-loader.ts` agar mendukung pencarian berbasis `(domain_id, slug)` sekaligus mempertahankan fallback demo `/i/agung-tika` & `/i/nadia-dimas`.

**Migrasi:** Expand → Backfill → Switch code → Contract (zero downtime).
**Kriteria Selesai & Pengujian:**
- Uji DB: dua `domain_id` berbeda berhasil memakai slug `agung-ayu` bersamaan; `domain_id` sama ditolak `409` (`23505`).
- Uji reserved slug ditolak `400`.
- Uji ubah slug undangan terbit → URL lama redirect `308` ke URL baru beserta query `?to=`.

---

## Fase 4 — Publication & Payment per Invitation

**Tujuan:** Menyelaraskan billing & entitlement dengan model *pay-per-publication per undangan* (setelah keputusan bisnis `OD-01`, `OD-02`, `OD-06`, `OD-07` disepakati).
**Ruang Lingkup:**
- Ubah `getWorkspaceEntitlements()` menjadi **`getInvitationEntitlements(db, invitationId, ...)`** sehingga satu pembayaran tidak bocor ke undangan lain.
- Wajibkan `invitation_id NOT NULL` pada order publikasi & add-on undangan.
- Tambahkan validasi `template.tier === 'premium'` terhadap `entitlements.premiumTemplates` di `evaluatePremiumPublishConflicts()`.
- Perketat state machine order di `processVerifiedBillingWebhook()` & `platformAdminTransitionOrder()` (`paid` tidak boleh mundur ke `failed`/`expired`; validasi nominal *sebelum* mengunci event sukses).
- Implementasikan adapter payment gateway produksi terpilih (`OD-06`) + auto-publish terverifikasi server + halaman sukses pasca-bayar (*Kelola*, *Bagikan*).
- Perbarui `packages` seed sesuai harga final `OD-01` & durasi `OD-02` sebelum mengaktifkan `BILLING_ENFORCEMENT=strict`.

**Prasyarat:** Keputusan produk `OD-01`, `OD-02`, `OD-06`, `OD-07`.
**Kriteria Selesai & Pengujian:**
- Unit test state machine order & idempotency webhook (duplicate event, amount mismatch, late failed event after paid).
- Integration test: beli paket untuk Undangan A → Undangan A bisa terbit; Undangan B di akun sama tetap ditolak `402`.
- Uji template swap dalam entitlement sama → publikasi ulang gratis.
- Uji upgrade non-destruktif → data draft tidak hilang.

---

## Fase 5 — Security & Data Isolation Hardening

**Tujuan:** Menutup seluruh celah audit sebelum membuka pendaftaran luas & fitur bisnis multi-tenant.
**Ruang Lingkup:**
- Hapus deprecated fallback `NEXT_PUBLIC_ADMIN_PIN` dari `src/server/admin-guard.ts`; susun jadwal pensiun `/api/admin/*`.
- Perketat SQL `GRANT` migrasi 022 (cabut `INSERT/UPDATE/DELETE` `authenticated` dari `packages`, `entitlements`, `orders` jika seluruh mutasi lewat server `service_role`).
- Terapkan batas operasional wajar upload gambar (bukan hanya audio) di `app/api/dashboard/invitations/[id]/media/route.ts`.
- Jalankan dan dokumentasikan **seluruh 8+1 skenario uji isolasi** dari `docs/architecture/SECURITY_AND_DATA_ISOLATION.md` di staging.

**Kriteria Selesai & Pengujian:**
- Laporan lulus seluruh matriks uji isolasi (cross-account, cross-workspace, public draft leak, MIME spoof, ID tampering, billing per-invitation).

---

## Fase 6 — Multi-Tenant Foundation

**Tujuan:** Menyiapkan fondasi database & konteks server untuk Reseller dan White-Label tanpa mengganggu Direct Customer.
**Ruang Lingkup:**
- Perluas `public.workspaces` secara aditif: `tenant_type` (`personal`/`reseller`/`whitelabel`), `status`, `business_profile`, `branding`, `default_domain_id`.
- Tambahkan prefix Storage `tenants/<workspace_id>/branding/` + policy RLS owner-only.
- Tambahkan helper server `resolveTenantContext()` untuk membaca branding & domain aktif secara terpusat.

**Kriteria Selesai & Pengujian:**
- Seluruh akun Direct Customer lama tetap berjalan identik (`tenant_type = 'personal'`).
- Regression suite lengkap + build & lint lulus.

---

## Fase 7 — Reseller System

**Tujuan:** Membuka jalur bisnis B2B2C bagi individu, WO, dan studio undangan.
**Prasyarat:** Keputusan produk `OD-04` (skema biaya reseller) & `OD-05` (arus penagihan pelanggan).
**Ruang Lingkup:**
- Halaman publik `/business` (cara kerja, keuntungan, kalkulator simulasi margin berlabel contoh, FAQ) + onboarding bertahap `/business/onboarding`.
- Tabel `public.customers` (isolasi per `workspace_id`) + `public.reseller_orders` (terpisah dari `public.orders` platform).
- `/business/dashboard`: ringkasan pesanan, pelanggan, undangan aktif/draft, pending bayar, pendapatan & margin, branding, billing.
- **Model 1 (Reseller-Managed):** membuat & mengelola undangan pelanggan langsung via `InvitationBuilder`.
- **Model 2 (Customer-Assisted):** tabel `invitation_edit_links` (SHA-256 token hash, TTL, revokasi, scope `content`/`media` saja) + halaman `/share/edit/[token]`.

**Kriteria Selesai & Pengujian:**
- Uji isolasi penuh: Reseller A tidak bisa membaca/mengubah `customers`, `reseller_orders`, maupun `invitations` Reseller B.
- Uji token *customer-assisted*: dapat mengisi data & upload foto pada 1 undangan target, **ditolak** pada publish/billing/undangan lain/setelah dicabut.

---

## Fase 8 — White-Label Platform

**Tujuan:** Memungkinkan mitra bisnis menjalankan layanan undangan digital dengan brand & domain sendiri menggunakan core engine KalaNikah.
**Prasyarat:** Keputusan produk `OD-08` (harga/SLA white-label).
**Ruang Lingkup:**
- Aktivasi alur verifikasi DNS TXT (`_undangan-verify`) otomatis + provisioning SSL reverse proxy.
- Host-header routing aman di server untuk `tenant_brand` (`andibisnis.com/<slug>`) dan `invitation_custom` (`agung-ayu.id`).
- Tabel `tenant_template_settings` untuk kurasi katalog & harga jual khusus partner.
- Injeksi branding tenant (logo, favicon, warna, metadata OG, hapus badge KalaNikah) pada halaman publik & area pengisian pelanggan tanpa menggandakan komponen template.

**Kriteria Selesai & Pengujian:**
- Dua domain berbeda (`domainA.test/agung-ayu` & `domainB.test/agung-ayu`) melayani dua undangan berbeda dengan branding berbeda tanpa kebocoran data/cache.

---

## Standar Kualitas Wajib di Setiap Fase

Setiap PR/implementasi fase wajib memenuhi:
1. Migrasi database aditif & dapat di-rollback aman (expand → backfill → switch → contract).
2. Backward compatibility terhadap route legacy (`/`, `/agung-tika`, `/i/[slug]`) sampai secara eksplisit dipensiunkan.
3. Unit tests (`vitest`) untuk logika domain & state machine.
4. Integration tests untuk RLS, otorisasi, webhook, & slug collision.
5. Browser E2E tests (Playwright) untuk alur kritis.
6. Regression tests lintas 6 template.
7. `next build` (typecheck) & `eslint` bersih dari error.
8. Pembaruan dokumentasi arsitektur bila skema atau alur berubah.
