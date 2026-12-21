# Model Operasional Reseller (Simplified) — KalaNikah

> **Status Dokumen:** Kebijakan Operasional Final Tahap Awal (Audit-First — **tanpa perubahan kode atau migrasi** pada tahap ini).
> **Prinsip Utama:** **KalaNikah bukan marketplace pembayaran** dan tidak bertindak sebagai perantara pembayaran antara reseller dan pelanggan reseller.

---

## 1. Pemisahan Tegas Dua Jalur Bisnis

### A. Direct Customer (Pelanggan Personal)
- Pelanggan membayar **langsung kepada KalaNikah**.
- Pembayaran dilakukan **per undangan** (`invitation_id`).
- Payment gateway hanya digunakan untuk transaksi pelanggan personal.
- Status publikasi dan *entitlement* tetap terikat ketat pada masing-masing `invitation_id`.
- Alur pelanggan personal **tidak diubah** oleh penyederhanaan operasional reseller ini.

### B. Reseller (Mitra Bisnis)
- Reseller menjual layanan undangan langsung kepada pelanggannya sendiri.
- **Reseller menentukan harga jual sendiri** (tanpa harga wajib dari platform).
- Pelanggan membayar **langsung kepada reseller** (di luar sistem pembayaran KalaNikah).
- KalaNikah menyediakan editor visual, katalog template, hosting, dan infrastruktur publikasi.
- Reseller bertanggung jawab penuh atas penagihan, bukti bayar, keluhan harga, dan refund kepada pelanggannya sendiri.
- **Tidak ada** *payout*, *payment splitting*, maupun perhitungan komisi otomatis oleh KalaNikah.

---

## 2. Pengalaman Pelanggan Reseller (Customer-Assisted UX)

**Hasil Audit Aktual:**
- Jalur `app/share/edit/[token]`, `app/api/share/edit/[token]`, dan `src/components/business/CustomerAssistedEditorClient.tsx` sudah **100% bersih** dari penyebutan kata *kredit*, *saldo*, *billing*, *top-up*, *paket*, maupun harga KalaNikah.
- Formulir isi data bermerek mitra (`CustomerAssistedEditorClient`) **dipertahankan apa adanya**.
- Pelanggan reseller tetap hanya berinteraksi dengan reseller dan tidak perlu mengetahui sistem kredit internal KalaNikah.

---

## 3. Ruang Lingkup Kredit Prabayar Operasional Awal

Sistem tabel dan ledger kredit dari migrasi `030_renewal_and_reseller_credits.sql` **tetap dipertahankan penuh** (tidak ada tabel atau migrasi yang dihapus), dengan ruang lingkup operasional disederhanakan:

1. **Top-up otomatis reseller tidak diaktifkan.**
2. **Admin memberikan kredit secara manual** melalui mekanisme server yang aman setelah konfirmasi di luar sistem (mis. transfer bank langsung ke rekening KalaNikah).
3. **Setiap perubahan kredit wajib memiliki entri ledger & alasan** yang jelas (*append-only*, tidak bisa diedit/dihapus).
4. **Reseller hanya dapat membaca saldo dan riwayat miliknya** (`SELECT` terisolasi per `workspace_id`).
5. **Kredit dikonsumsi saat publikasi berhasil** melalui mekanisme reservasi → publikasi → finalisasi yang sudah tersedia.
6. **Kegagalan publikasi mengembalikan reservasi secara aman** (`reseller_credit_release`).
7. **Tidak ada saldo negatif maupun *double spending*** (dijaga constraint DB, `SELECT ... FOR UPDATE`, dan `idempotency_key` unik).

---

## 4. Biaya Layanan Reseller Awal & Sentralisasi Konfigurasi

| Paket Publikasi | Biaya Layanan Platform | Harga Jual ke Pelanggan |
|---|---:|---|
| **Basic** | **Rp25.000** / publikasi | Ditentukan bebas oleh reseller |
| **Premium** | **Rp45.000** / publikasi | Ditentukan bebas oleh reseller |

**Temuan Audit Sentralisasi Harga:**
- Saat ini nilai `25000` dan `45000` masih disimpan statis di kode TypeScript:
  - `src/modules/billing/packages-catalog.ts:231-240` (`RESELLER_CREDIT_PRICING`)
  - `src/modules/reseller/credit-helpers.ts:21-46` (`RESELLER_CREDIT_TIERS`)
- Nilai literal juga masih tertulis langsung di:
  - `src/components/business/MarginSimulatorClient.tsx:20,54,64`
  - `src/components/business/BusinessDashboardClient.tsx:113`
- **Perubahan minimum yang diperlukan:** pindahkan tarif layanan reseller ke konfigurasi database terpusat (mis. kolom `reseller_price_idr` pada tabel `packages` atau tabel konfigurasi kecil) yang dapat diubah admin melalui `/platform-admin`, lalu baca nilai tersebut dari server pada proses reservasi/publikasi dan UI reseller sehingga admin tidak perlu mengedit banyak komponen.

---

## 5. Daftar Fitur yang Resmi Ditunda (Scope Reduction)

Item berikut **ditunda** dan tidak diimplementasikan pada tahap operasional awal, tanpa menghapus infrastruktur database yang sudah terpasang:

- Otomatisasi top-up reseller.
- Payment gateway reseller.
- Payout / pencairan dana mitra.
- Payment splitting.
- Komisi otomatis.
- Refund otomatis reseller.
- Penagihan custom domain dan white-label.
- SLA domain berbayar.
- Sistem keuangan reseller yang lebih kompleks.
