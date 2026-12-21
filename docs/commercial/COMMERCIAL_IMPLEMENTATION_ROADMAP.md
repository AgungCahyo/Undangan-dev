# Roadmap Implementasi Komersial — KalaNikah (Phase B)

> **Status:** Rencana Implementasi Bertahap (Menunggu persetujuan sebelum eksekusi kode atau migrasi database).
> **Prinsip Eksekusi:** Migrasi *additive & idempotent*, *zero-downtime*, *feature flag* per tahap, *rollback* aman, serta **tidak mengaktifkan kedaluwarsa otomatis atau pembayaran live sebelum pengujian staging selesai**.

---

## Urutan Prioritas & Peta Ketergantungan

1. **Tahap 1:** Harga & Entitlement per Undangan (`OD-01`, `OD-02`)
2. **Tahap 2:** Masa Aktif Publikasi 12 Bulan sejak Terbit (`OD-03`)
3. **Tahap 3:** Kedaluwarsa, Masa Tenggang 30 Hari, Arsip & Perpanjangan (`OD-04`)
4. **Tahap 4:** Sistem Kredit Prabayar & Ledger Reseller (`OD-05`, `OD-06`)
5. **Tahap 5:** Penagihan Terpisah Custom Domain & White-Label (`OD-07`)
6. **Tahap 6:** Refund, Penanganan Overpayment & Manajemen Transaksi Admin (`OD-08`)

---

## Tahap 1 — Pricing & Entitlement per Undangan (`OD-01`, `OD-02`)

**Prasyarat bisnis:** Konfirmasi nasib flag `photoBooth`, `photoWall`, `whatsappBlast`, `removeBranding`, `addon-photobooth-wall`, serta angka `maxGuests` & `maxStorageMb`.

**Ruang lingkup perubahan:**
- Buat migrasi aditif (mis. `029_commercial_pricing_v2.sql`):
  - Tambah SKU `basic` (Rp49.000, `canPublish: true`, `premiumTemplates: false`, `customDomain: false`).
  - Perbarui SKU `premium` (Rp89.000, `customDomain: false`, tetap mendukung `premiumTemplates`, `syncedLyrics`, `miniGame`).
  - Nonaktifkan SKU lama `standard` (`is_active = false`) **tanpa menghapus barisnya** agar referensi historis `orders` tetap utuh.
  - Opsional: tambah kolom `price_version` pada `packages` / snapshot `orders`.
- Sinkronkan `DEFAULT_PACKAGES` di `src/modules/billing/packages-catalog.ts` dengan DB.
- Perbaiki kebocoran scope workspace:
  - Ganti pembacaan `getWorkspaceEntitlements()` pada `app/api/dashboard/orders/route.ts:48` dan `app/dashboard/billing/page.tsx:46` agar menampilkan entitlement **per `invitation_id`** secara konsisten.
  - Hapus pembatasan `maxInvitations` pada pembuatan draft (`OD-01`); wajibkan `invitation_id` untuk order publikasi.
  - Hapus fallback hardcode `maxInvitations: 3` & `customDomain: true` pada `platformAdminManageInvitation` (`supabase-billing.ts:892-906`).
- Perbarui halaman `/pricing` agar menampilkan `Basic Rp49.000` dan `Premium Rp89.000` dengan daftar fitur aktual (3 template gratis / 3 premium).

**Rollback:** Aktifkan kembali `standard`, nonaktifkan `basic`, dan revert UI via feature flag `PRICING_V2_ENABLED`.

**Pengujian wajib:**
- Unit test harga & matriks entitlement `free-draft`, `basic`, `premium`.
- Integration test: 2 undangan dalam 1 workspace (1 `Basic` terbit, 1 `draft` bebas) tidak saling membocorkan entitlement.
- Regression test: pesanan lama dengan snapshot `Rp149.000`/`Rp299.000` tetap tampil akurat.

---

## Tahap 2 — Masa Aktif Publikasi 12 Bulan (`OD-03`)

**Ruang lingkup perubahan:**
- Migrasi aditif pada `public.invitations`:
  - Manfaatkan kolom `expires_at` yang sudah ada (`016_core_tenancy_and_invitations.sql:103`) dan tambahkan `first_published_at`, `grace_ends_at`, `archived_at`, serta `renewal_count`.
  - Buat index `(status, expires_at)` dan `(status, grace_ends_at)` untuk query job yang ringan.
- Ubah `grantEntitlementForOrder()` (`supabase-billing.ts:461-492`):
  - **Jangan** mengisi `expires_at` pada saat pembayaran untuk paket publikasi (`basic`/`premium`); isi hanya saat **publikasi perdana berhasil** agar pelanggan tidak kehilangan masa aktif selama masih menyusun draft.
- Ubah `publishInvitationDraft()` (`supabase-repository.ts:737-830`):
  - Jika `first_published_at IS NULL`, isi `first_published_at = now()`, `expires_at = now() + interval '12 months'`, dan `grace_ends_at = expires_at + interval '30 days'` secara atomik.
  - Jika sudah pernah terbit (edit / re-publish pasca-bayar atau ubah tanggal acara), **jangan ubah** `first_published_at`, `expires_at`, atau `grace_ends_at`.
- Tampilkan tanggal publikasi dan sisa masa aktif secara jelas di dashboard pemilik undangan.

**Rollback:** Kolom baru bersifat nullable/aditif; abaikan evaluasi `expires_at` lewat flag `PUBLICATION_EXPIRY_ENFORCED=false`.

**Pengujian wajib:**
- Test bayar hari ke-1 dan publikasi hari ke-14 → `expires_at` harus dihitung 12 bulan dari hari ke-14.
- Test ubah tanggal acara → `expires_at` tidak berubah.
- Test edit & publish ulang → `expires_at` tidak diperpanjang diam-diam.

---

## Tahap 3 — Kedaluwarsa, Masa Tenggang & Perpanjangan (`OD-04`)

**Prasyarat keamanan:** **Jangan aktifkan auto-expire/auto-archive di produksi** sebelum seluruh uji simulasi waktu di staging lulus 100%.

**Ruang lingkup perubahan:**
- Tambah SKU `renewal-12m` (**Rp29.000**, siklus 12 bulan).
- Tambah riwayat periode aktif (mis. tabel `invitation_publication_periods`) untuk audit perpanjangan.
- Rancang state machine publikasi (tetap kompatibel dengan data lama):
  - `active` (`now < expires_at`): tampil publik normal.
  - `grace_period` (`expires_at <= now < grace_ends_at`, 30 hari): tampil banner peringatan non-intrusif di dashboard pemilik; kebijakan tampilan publik selama grace (masih aktif + pengingat pemilik).
  - `archived` (`now >= grace_ends_at`): akses publik `/i/[slug]` dihentikan (halaman netral non-aktif, bukan hapus data), data tetap tersimpan sesuai kebijakan retensi.
  - `renewed`: pembayaran `renewal-12m` terverifikasi → aktifkan kembali +12 bulan (dari `max(now, expires_at)`), reset `grace_ends_at`, naikkan `renewal_count`.
- Sediakan endpoint/job terjadwal (cron) dengan mode **`--dry-run` default** terlebih dahulu untuk mencatat kandidat transisi ke log sebelum benar-benar mengubah status.
- Siapkan notifikasi pengingat H-30, H-7, H+1 (awal masa tenggang), dan H+25 sebelum arsip (sesuai penyedia email produksi).

**Rollback:** Nonaktifkan cron transisi dan set `PUBLICATION_EXPIRY_ENFORCED=false`; data undangan yang sudah diarsipkan tetap utuh dan dapat dipulihkan seketika.

**Pengujian wajib:**
- Time-travel test: Aktif → H+365 (`grace_period`) → H+395 (`archived`, `/i/[slug]` tertutup) → bayar `renewal-12m` → kembali aktif +12 bulan.
- Test idempotensi job cron (dijalankan 2× berturut-turut menghasilkan state identik).
- Test `is_legacy_root` tidak ikut terarsipkan tanpa sengaja oleh job otomatis.

---

## Tahap 4 — Kredit Prabayar & Ledger Reseller (`OD-05`, `OD-06`)

**Prasyarat bisnis:** Penetapan minimum top-up reseller, pilihan payment gateway top-up, dan penanggung biaya gateway.

**Ruang lingkup perubahan:**
- Migrasi aditif (mis. `030_reseller_prepaid_credit.sql`):
  - Tabel `reseller_credit_accounts` (`workspace_id` PK/UNIQUE, `balance_idr bigint CHECK (balance_idr >= 0)`, `reserved_idr bigint CHECK (reserved_idr >= 0)`, `updated_at`).
  - Tabel `reseller_credit_ledger` (*append-only*): `id`, `workspace_id`, `entry_type` (`topup`, `reserve`, `consume`, `release`, `refund`, `adjustment`), `amount_idr`, `balance_after_idr`, `reference_type`, `reference_id`, `idempotency_key` (UNIQUE), `actor_user_id`, `metadata`, `created_at`.
  - **Trigger anti-mutasi:** blokir `UPDATE` dan `DELETE` pada `reseller_credit_ledger` (koreksi hanya melalui entri balik / `adjustment`).
  - **Privilege ketat:** cabut seluruh `INSERT/UPDATE/DELETE` dari `anon, authenticated`; hanya `service_role` / Postgres RPC `SECURITY DEFINER` tervalidasi yang boleh menulis.
  - RLS `SELECT` ketat per `is_workspace_member(workspace_id)` atau `is_platform_admin()`.
- Buat Postgres RPC atomik (menggunakan `SELECT ... FOR UPDATE` pada `reseller_credit_accounts`):
  - `reseller_credit_topup(...)` (idempoten via `order_id` / `event_id`).
  - `reseller_credit_reserve_for_publish(...)` (memastikan `balance_idr - reserved_idr >= biaya`).
  - `reseller_credit_finalize_publish(...)` (mengonversi reservasi menjadi konsumsi saat publish sukses).
  - `reseller_credit_release_reservation(...)` (mengembalikan kredit seketika jika publish gagal).
- Alur publish workspace `reseller` / `white_label`:
  - Basic mengonsumsi **Rp25.000**; Premium mengonsumsi **Rp45.000**.
  - Draft & pembayaran klien gagal **tidak** memotong kredit.
- Perbarui UI `/business/dashboard` untuk menampilkan saldo tersedia, tombol top-up, dan riwayat mutasi ledger.
- Perbarui `MarginSimulatorClient.tsx` (ganti default lama `350000`/`150000` dengan `49000`/`25000` atau `89000`/`45000`) dan copy `/business`.

**Rollback:** Fitur kredit dilindungi flag `RESELLER_CREDIT_ENABLED`; tabel lama `reseller_orders` tetap tidak berubah.

**Pengujian wajib:**
- **Concurrency / Double-Spend Test:** kirim 10 request publish paralel dengan saldo hanya cukup untuk 1 undangan → tepat **1 berhasil**, 9 ditolak dengan saldo akhir `>= 0`.
- **Idempotency Test:** retry request dengan `idempotency_key` sama tidak memotong dua kali.
- **Failure Compensation Test:** simulasi gagal publish setelah reservasi → kredit otomatis dilepas kembali dan tercatat di ledger.
- **Cross-Tenant Isolation Test:** mitra A tidak dapat membaca saldo/ledger mitra B maupun memotong saldo mitra B.

---

## Tahap 5 — Penagihan Terpisah Custom Domain & White-Label (`OD-07`)

**Prasyarat bisnis:** Penetapan tarif layanan tahunan custom domain, biaya white-label mitra, dan biaya registrar referensi.

**Ruang lingkup perubahan:**
- Pastikan flag `customDomain` hanya didapat dari SKU terpisah (`addon-custom-domain` atau paket `white_label_service`), bukan dari `premium`.
- Tambah kolom lifecycle & SLA pada `public.domains`:
  - `ownership_type` (`customer_owned` | `platform_managed`)
  - `subscription_expires_at` (terpisah dari `invitations.expires_at`)
  - `sla_due_at` (`verified_at` + 2 hari kerja)
  - `activated_at`
- Sediakan tampilan status aktivasi DNS & SLA (maks 2 hari kerja) di panel White-Label & Admin Platform.
- **Jangan tampilkan klaim SLA uptime 99,9%** di halaman pemasaran maupun syarat layanan.

**Rollback:** Flag `DOMAIN_BILLING_ENFORCED`; domain yang sudah aktif tidak diputus secara mendadak.

**Pengujian wajib:**
- Membeli `Premium` (Rp89k) tidak membuka aktivasi custom domain.
- Kedaluwarsa domain tahunan hanya menonaktifkan mapping domain kustom, tidak menghapus undangan (tetap bisa diakses melalui subdomain KalaNikah selama masa aktif undangan berjalan).

---

## Tahap 6 — Refund, Overpayment & Manajemen Transaksi Admin (`OD-08`)

**Prasyarat bisnis:** Pilihan vendor payment gateway final (Midtrans/Xendit) + review hukum ketentuan refund terhadap UU Perlindungan Konsumen.

**Ruang lingkup perubahan:**
- Pisahkan secret dan verifikator webhook per provider (`MIDTRANS_SERVER_KEY`, `XENDIT_CALLBACK_TOKEN`, `PAYMENT_WEBHOOK_SECRET`).
- Perbaiki `processVerifiedBillingWebhook()` (`supabase-billing.ts:494-619`):
  - Ubah update `orders` menjadi kondisional (`.eq("status", currentStatus)`) atau pindahkan ke Postgres RPC atomik untuk mencegah race antara 2 `eventId` berbeda.
  - Deteksi **`event.amountIdr > final_amount_idr`** (`overpayment`) → catat ke `audit_logs`, buat tiket refund selisih, dan kirim notifikasi admin.
  - Deteksi pembayaran ganda untuk `(invitation_id, package_code)` yang sudah `paid` dalam transaksi aktif.
  - Catat kegagalan publikasi pasca-bayar ke antrean `publication_failed` untuk pemulihan / refund otomatis atau manual.
- Tambah tabel `public.refunds`:
  - `id`, `order_id`, `workspace_id`, `reason_code` (`duplicate_payment` | `publish_failed` | `overpayment` | `special_review`), `amount_idr`, `status` (`requested` | `approved` | `processing` | `completed` | `rejected`), `provider_refund_ref`, `reviewed_by`, `notes`, `created_at`, `completed_at`.
  - Proteksi idempotensi agar total refund selesai tidak pernah melebihi `final_amount_idr` (atau selisih *overpayment*).
- Bangun halaman admin platform untuk memproses review kasus khusus, melihat ledger kredit reseller, dan memonitor transaksi bermasalah (`overpayment`, `publication_failed`, `duplicate_payment`).
- Implementasi adapter checkout outbound ke gateway produksi setelah vendor dipilih.

**Rollback:** Nonaktifkan auto-refund API gateway dan gunakan mode antrean persetujuan manual admin.

**Pengujian wajib:**
- Test webhook *overpayment* memicu pencatatan selisih & alert (tidak lolos diam-diam).
- Test 2 webhook paralel dengan `eventId` berbeda untuk order yang sama → hanya 1 transisi status yang dieksekusi.
- Test *double refund* ditolak oleh constraint database/validasi server.
- Test verifikasi signature palsu per provider selalu ditolak (`401`/`403`).

---

## Checklist Kesiapan Produksi (Go-Live Gate)

- [ ] Seluruh keputusan terbuka di `COMMERCIAL_DECISIONS.md` §4 telah dikunci pemilik bisnis.
- [ ] Seluruh migrasi `029+` diuji di staging dengan backup database tersedia.
- [ ] `BILLING_ENFORCEMENT=strict` diaktifkan **setelah** adapter payment gateway produksi lolos uji sandbox + end-to-end.
- [ ] `PUBLICATION_EXPIRY_ENFORCED` diuji melalui mode *dry-run* minimal 1 siklus simulasi penuh sebelum otomatis.
- [ ] Test suite (`vitest`), concurrency test ledger kredit, dan RLS isolation test lintas akun hijau 100%.
- [ ] Syarat & Ketentuan (termasuk ketentuan refund dan masa tenggang 30 hari) telah ditinjau secara hukum.
- [ ] Alert/monitoring operasional untuk `webhook_error`, `overpayment`, `publication_failed`, dan `negative_credit_attempt` sudah aktif.
