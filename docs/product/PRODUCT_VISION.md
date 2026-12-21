# Visi Produk — KalaNikah

> **Status Dokumen:** Perencanaan Strategis (Hasil Audit Repository Aktual — Belum Mengubah Kode)
> **Sumber Referensi:** Audit langsung kode `app/`, `src/`, `supabase/migrations/004–024`, dan `docs/architecture/*`.

---

## 1. Definisi & Posisi Produk

**KalaNikah** adalah platform SaaS undangan pernikahan digital yang berkembang dari layanan pembuatan undangan mandiri (*direct-to-couple*) menjadi **platform infrastruktur undangan pernikahan digital** bagi individu maupun bisnis.

KalaNikah **bukan**:
- Website builder generik.
- Aplikasi desain grafis bebas (seperti Canva/Figma).
- Sekadar katalog template statis.
- Dashboard admin generik penuh metrik teknis.

KalaNikah **adalah** satu *core engine* terpadu untuk **membuat, mengelola, mempublikasikan, dan menjual** undangan pernikahan digital—baik langsung kepada pasangan pengantin, melalui reseller, maupun oleh mitra white-label dengan branding dan domain sendiri.

---

## 2. Arsitektur Nilai: Satu Core Engine, Tiga Jalur Pengguna

```text
KalaNikah Core Platform
├── Core Engine (Shared)
│   ├── InvitationDocumentV1 (schema Zod kanonis)
│   ├── DocumentRenderer + Component Registry (parity preview & produksi)
│   ├── 6 Template Design Systems independen
│   ├── Form-Based Invitation Builder (6 tahap) + Visual Studio lanjutan
│   ├── Autosave, Undo/Redo, & Revision Snapshot (draft vs published)
│   ├── Guest Links, QR Check-in, RSVP, Wishes, Rundown, PhotoBooth/Wall
│   └── Supabase Auth, Storage, & Billing/Entitlements Foundation
│
├── A. Direct Customer (Pasangan Pengantin)
│   └── Membuat, mengisi, pratinjau, membayar per publikasi, & mengelola undangan sendiri
│
├── B. Reseller Tenant (Individu / WO / Studio Undangan)
│   ├── Business A (pelanggan, pesanan, harga jual, margin, branding reseller)
│   └── Business B
│
└── C. White-Label Partner (Agensi / Brand Independen)
    ├── Brand A (custom domain, katalog, tema/branding, pricing penuh)
    └── Brand B
```

Prinsip mutlak: **tidak membangun tiga produk terpisah.** Perbedaan Direct Customer, Reseller, dan White-Label hanya berada pada **layer tenancy, branding, pricing/billing, dan akses/role**, sementara schema dokumen, editor, renderer, dan sistem publikasi tetap tunggal.

---

## 3. Kondisi Aktual Repository vs Target Visi

| Area | Kondisi Aktual (Terverifikasi di Kode) | Target Visi Platform | Gap Utama |
|---|---|---|---|
| **Core Editor & Builder** | `InvitationBuilder` (6 tahap: Template, Isi Data, Foto, Personalisasi, Pratinjau, Publikasikan) dan `VisualEditorStudio` sudah berjalan. Autosave, undo/redo (`src/modules/editor/history.ts`), dan `InvitationDocumentV1` sudah tersedia. | Tetap dipertahankan sebagai pengalaman inti bagi Direct Customer maupun Reseller/Customer-assisted. | Perlu mode akses *customer-assisted* (pengisian terbatas tanpa harus punya akun penuh). |
| **Template System** | 6 template independen (`botanical-sage`, `editorial-gold`, `minimal-ivory`, `rose-terracotta`, `coastal-navy`, `classic-burgundy`) dengan `tier: "free" \| "premium"` di `src/modules/invitations/templates-catalog.ts` serta tabel `templates`/`template_versions` (migrasi 021). | Katalog dapat dikurasi per tenant (reseller/white-label) dan mendukung filter Free/Premium. | `app/templates/page.tsx` dan `TemplatesGalleryClient.tsx` belum menampilkan filter/penanda `tier`; belum ada tabel kurasi template per tenant. |
| **Direct Customer Routes** | `/`, `/templates`, `/templates/[slug]`, `/pricing`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`, `/dashboard`, `/dashboard/[invitationId]`, `/dashboard/billing`, `/i/[slug]`. | Perjalanan konversi mulus dari landing page → pilih template → auth (termasuk Google) → builder → bayar per undangan → aktif & dapat diedit. | Belum ada Google OAuth (`signInWithOAuth`); belum ada tombol hapus/arsip undangan di API dashboard; belum ada endpoint ubah slug. |
| **Multi-Tenancy & Reseller** | Fondasi `profiles`, `workspaces`, `workspace_members` (`owner/editor/moderator/viewer`) sudah ada (migrasi 016). | Pemisahan eksplisit `tenants` (direct/reseller/whitelabel), `customers`, `orders` pelanggan reseller vs tagihan platform. | Belum ada route `/business`, onboarding reseller, manajemen pelanggan, model customer-assisted, maupun ledger margin. |
| **White-Label & Domain** | Kolom tunggal `invitations.custom_domain` (global `unique`) + helper validasi `src/modules/billing/custom-domain.ts` (`_undangan-verify`). | Tabel `domains` milik tenant/undangan, isolasi namespace `domain + slug`, resolusi host dinamis di server. | `invitations.slug` masih **global `unique`**; belum ada tabel `domains`, verifikasi DNS otomatis, maupun `slug_redirects`. |
| **Billing & Publikasi** | Tabel `packages`, `orders`, `order_events`, `entitlements` sudah ada (migrasi 022 & 024), webhook HMAC/Midtrans idempoten (`app/api/billing/webhook/route.ts`), `BILLING_ENFORCEMENT` default `false`. | Publikasi berbayar **per undangan**; draft gratis tanpa batas artifisial; transaksi lunas mengaktifkan entitlement & publikasi spesifik undangan. | Query `getWorkspaceEntitlements` masih scoped ke `workspace_id` saja (bukan `invitation_id`); `free-draft` membatasi `maxInvitations: 1`; belum ada aktivasi publikasi terintegrasi pasca-bayar. |
| **Platform Admin & Legacy** | `/platform-admin` + `/api/platform-admin/*` (berbasis `profiles.platform_role`). Masih ada route legacy `/admin`, `/api/admin/*` (`ADMIN_PIN` / `NEXT_PUBLIC_ADMIN_PIN`), `/agung-tika`, `/[guest]`. | Satu model otorisasi berbasis Supabase Auth + RLS; route legacy tetap berjalan aman selama masa transisi hingga siap dipensiunkan. | Dualitas auth (`ADMIN_PIN` vs Supabase Auth) masih ada; deprecated fallback `NEXT_PUBLIC_ADMIN_PIN` masih tertulis di `src/server/admin-guard.ts`. |

---

## 4. Arah UX & Prinsip Desain

KalaNikah harus tetap terasa:
- **Elegant & Personal** — seperti layanan pernikahan premium, bukan SaaS korporat generik.
- **Visual-First & Mobile-First** — pemilihan template dan pratinjau langsung menjadi pusat pengalaman.
- **Progressive Disclosure** — pasangan awam hanya melihat 6 langkah sederhana di `InvitationBuilder`; fitur teknis lanjutan tetap tersimpan rapi di `VisualEditorStudio`.
- **Single Source of Truth** — panel Foto adalah satu-satunya pusat media; panel Isi Data hanya data tekstual; panel Personalisasi untuk musik, lirik, countdown, mini-game, PhotoBooth.

Yang dihindari:
- Dashboard penuh kartu statistik yang tidak relevan bagi pasangan.
- Form panjang satu halaman tanpa pengelompokan.
- Menampilkan semua opsi premium sekaligus sehingga mengintimidasi pengguna baru.
- Mengorbankan kesederhanaan Direct Customer demi kompleksitas fitur Reseller/White-Label.

---

## 5. Risiko Strategis Utama

1. **Kebocoran entitlement antar-undangan:** Saat ini `entitlements` dibaca per `workspace_id` sehingga satu pembayaran dapat membuka semua undangan dalam akun/reseller yang sama.
2. **Kebuntuan namespace URL:** `invitations.slug` global `unique` menghalangi dua tenant/domain berbeda memakai slug yang sama (mis. `agung-ayu`).
3. **Konflik model bisnis dengan seed database:** `free-draft.maxInvitations: 1` bertentangan dengan target *draft gratis tanpa batas artifisial*.
4. **Kompleksitas dini:** Membangun white-label penuh sebelum jalur Direct Customer + pembayaran per undangan benar-benar terkunci dapat memecah fokus dan merusak stabilitas.

---

## 6. Jawaban Ringkas terhadap 10 Pertanyaan Kunci

1. **Satu akun banyak undangan?** Melalui relasi `workspace_id → invitations (1:N)` yang sudah ada, dengan menghapus batas artifisial `maxInvitations` pada draft.
2. **Dua akun memakai slug sama?** Memisahkan namespace URL menjadi `domain_id + slug` (unik di level DB pada pasangan `(domain_id, slug)`).
3. **Satu reseller banyak pelanggan?** Menambahkan entitas `customers` di bawah `tenant_id` yang berelasi `1:N` ke `invitations` dan `reseller_orders`.
4. **Pelanggan mengisi sendiri tanpa akun KalaNikah?** Menggunakan *scoped share token* ter-hash (`invitation_edit_links`) dengan TTL, revokasi, dan izin terbatas hanya ke data/foto undangan tersebut.
5. **Pembayaran per undangan?** Mengikat `orders.invitation_id` (NOT NULL untuk paket publikasi) dan memfilter `entitlements` berdasarkan `invitation_id` (bukan sekadar `workspace_id`).
6. **Tetap bisa diedit setelah bayar?** Pemisahan `draft_revision_id` vs `published_revision_id` sudah ada; menyimpan draft tidak pernah mengubah `status` maupun `published_revision_id`.
7. **Tenant punya domain sendiri?** Memindahkan atribut domain dari `invitations.custom_domain` ke tabel `domains` milik tenant dengan verifikasi kepemilikan DNS dan routing host di server.
8. **Isolasi data antar-tenant?** RLS Supabase ketat berbasis `tenant_id`/`workspace_id`, otorisasi server via `requireWorkspaceRole`, path Storage terpartisi per tenant/undangan, dan uji isolasi lintas akun.
9. **Direct Customer & Reseller berbagi core engine?** Keduanya membaca/menulis `InvitationDocumentV1` yang sama, diedit oleh `InvitationBuilder`/`VisualEditorStudio`, dan dirender oleh `DocumentRenderer`.
10. **Evolusi ke white-label tanpa bangun ulang?** Menambahkan layer `tenants`, `domains`, `tenant_branding`, dan `tenant_catalog_overrides` secara aditif di atas core engine yang sudah ada.
