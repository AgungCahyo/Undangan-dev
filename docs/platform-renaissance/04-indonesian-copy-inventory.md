# 04 — Indonesian Copywriting Inventory (Phase P0)

Evidence-backed audit of visible Indonesian strings across public, auth, personal dashboard, reseller, customer data-entry, and platform-admin surfaces. Every replacement aims for natural, warm, concise Indonesian without exposing internal system jargon.

> **Note**: Internal identifier names (`workspaceId`, `slug`, `entitlements`, `tenantType`, `inspector-level2-settings`) in TypeScript props/state/test IDs are NOT included unless they appear in user-visible UI text.

---

## 1. Jargon & Awkward Copy Inventory

| Priority | File & Line | Audience | Current Visible Text | Problem | Proposed Natural Indonesian | Behavior Change Needed? |
| --- | --- | --- | --- | --- | --- | --- |
| **P1** | `app/page.tsx:103` | Public (Couples) | `Bayar sekali saat siap tayang` | Conflicts with `12 bulan sejak terbit` on `/pricing`; may imply lifetime hosting. | `Tanpa langganan bulanan · Aktif 12 bulan sejak tayang` | No (copy accuracy) |
| **P1** | `app/business/page.tsx:115` | Reseller | `Data tamu, RSVP, ucapan, dan slug tetap tersimpan bila perlu diaktifkan ulang` | Exposes `slug` jargon. | `Data tamu, RSVP, ucapan, dan tautan undangan tetap tersimpan bila ingin diaktifkan kembali` | No |
| **P1** | `app/business/page.tsx:146` | Reseller | `Begitu pembayaran terverifikasi, workspace reseller langsung aktif beserta saldo` | Exposes `workspace`. | `Begitu pembayaran terverifikasi, dashboard reseller Anda langsung aktif bersama saldo poin` | No |
| **P1** | `src/components/business/BusinessOnboardingClient.tsx:365` | Reseller | `workspace reseller Anda akan langsung aktif otomatis bersama saldo poin` | Exposes `workspace`. | `akun reseller Anda langsung aktif bersama saldo poin` | No |
| **P1** | `src/components/business/BusinessOnboardingClient.tsx:642` | Reseller | `Aktivasi workspace reseller otomatis setelah bayar` | Exposes `workspace`. | `Akses reseller aktif otomatis setelah pembayaran selesai` | No |
| **P1** | `src/components/business/BusinessDashboardClient.tsx:508` | Reseller | `Cari nama klien atau slug...` | Exposes `slug`. | `Cari nama klien atau tautan undangan...` | No |
| **P1** | `src/components/business/BusinessDashboardClient.tsx:570` | Reseller | `Slug` (table column header) | Exposes `slug`. | `Tautan Undangan` | No |
| **P1** | `src/components/business/BusinessDashboardClient.tsx:823` | Reseller | `Slug URL *` | Exposes `slug` & technical URL label. | `Alamat Tautan Undangan *` | No |
| **P1** | `src/components/auth/LoginFormClient.tsx:140` | Auth (All) | `Akun berhasil dibuat. Menyiapkan ruang kerja Anda...` | `"ruang kerja"` feels stiff/SaaS-like for wedding couples. | `Akun siap digunakan. Membuka halaman Anda...` | No |
| **P1** | `src/components/business/CustomerAssistedEditorClient.tsx:246,610,630` | Reseller Customer | `penyedia layanan Anda` | Sounds cold/contractual for engaged couples. | `{partnerName || "tim undangan Anda"}` | No |
| **P1** | `src/components/business/CustomerAssistedEditorClient.tsx:617` | Reseller Customer | `Simpan Data Draft` | Slightly technical (`Draft`). | `Simpan Data Undangan` | No |
| **P2** | `app/pricing/page.tsx:55-56` | Public (Couples) | `PhotoBooth tamu di venue (add-on)` / `Layar PhotoWall langsung di lokasi acara (add-on)` | Unnecessary English `add-on` suffix; mixes `venue` & `lokasi acara`. | `PhotoBooth tamu di lokasi acara (tambahan)` / `Layar PhotoWall langsung di lokasi acara (tambahan)` | No |
| **P2** | `app/pricing/page.tsx:171` | Public (Couples) | `Tautan KalaNikah (/i/nama-pasangan) sudah termasuk di Paket Personal. Custom domain bersifat opsional, tidak menggantikan paket publikasi, dan masa aktif 1 tahunnya dihitung terpisah.` | Dense technical phrasing. | `Setiap undangan sudah termasuk tautan KalaNikah (contoh: /i/nama-pasangan). Jika ingin memakai alamat website sendiri, layanan domain bisa ditambahkan terpisah selama 1 tahun.` | No |
| **P2** | `app/pricing/page.tsx:399` | Public (Couples) | `Add-on PhotoBooth & PhotoWall memiliki kuota penyimpanan terpisah (maks. 300 foto atau 250 MB, maks. 2 MB/foto), dan PhotoWall menggunakan foto PhotoBooth yang sama.` | Long, dense technical sentence. | `Layanan tambahan PhotoBooth dan PhotoWall punya ruang simpan sendiri hingga 300 foto (250 MB, maksimal 2 MB per foto). Foto dari PhotoBooth otomatis tampil di layar PhotoWall.` | No |
| **P2** | `app/page.tsx:92,306,420` & `app/pricing/page.tsx:62,249` | Public | Mixed CTAs: `Pilih Desain & Mulai Gratis`, `Mulai Susun Gratis`, `Mulai Gratis`, `Mulai Gratis Sekarang` | Inconsistent verb phrasing across pages. | Standardize primary CTA (e.g., `Mulai Buat Gratis`) and secondary catalog CTA (`Lihat Koleksi Desain`). | No |
| **P2** | `src/components/dashboard/builder/InvitationBuilder.tsx:118-123` | Personal / Reseller | `Template / Isi Data / Foto / Personalisasi / Pratinjau / Publikasikan` | Functional but utilitarian. | Candidate studio steps: `Pilih Desain / Isi Cerita / Tambah Foto / Percantik / Lihat Hasil / Terbitkan` (validate mobile width). | No |
| **P3** | `src/components/platform-admin/PlatformAdminClient.tsx:194,198,383,444,568,577,618,653,686,692-693` | Platform Admin | `tenant`, `override`, `workspace`, `slug`, `hak akses ke workspace pelanggan` | Heavy internal English/SaaS mix. Acceptable for ops, but cleaner Indonesian reduces mistakes. | `pelanggan`, `akses manual`, `akun`, `tautan undangan` (keep `/i/...` technical code preview visible for exact debugging). | No |

---

## 2. Missing Copy & Messaging Assets

| Area | Status | Notes |
| --- | --- | --- |
| Upload guidance on `/share/edit/[token]` | **Missing** | State max file size (`5 MB`), allowed formats, and gallery limit (`12` or aligned `24`) upfront before upload. |
| Legal & support copy (`/terms`, `/privacy`, `/contact`) | **Missing** | Routes do not exist yet; footer has no support/WhatsApp entry point. |
| Transactional email copy | **Not in repo** | Verification/reset emails currently use Supabase Auth defaults. Needs localized Indonesian Editorial Romance email templates configured in Supabase Auth (or custom SMTP provider) in a later phase. |
| WhatsApp share/confirmation messages | **Check separately** | See existing `docs/WHATSAPP.md` before modifying copy. |
