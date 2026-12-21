# Ruang Lingkup Pembayaran (Payment Scope) — KalaNikah

> **Status Dokumen:** Batas Resmi Arus Dana & Payment Gateway (Audit Aktual Repository).
> **Aturan Keras:** Jangan mengaktifkan gateway live, jangan menjalankan migrasi production, dan jangan mengubah alur pembayaran pelanggan personal pada tahap audit ini.

---

## 1. Peta Arus Dana yang Diizinkan

| Arus Transaksi | Pihak Pembayar → Penerima | Jalur Sistem KalaNikah | Status Implementasi Aktual |
|---|---|---|---|
| **Direct Customer (Publikasi & Renewal)** | Pelanggan personal → **KalaNikah** | `public.orders` + `POST /api/dashboard/orders` + `POST /api/billing/webhook` | **Dalam cakupan** (terikat per `invitation_id`, belum mengaktifkan gateway live) |
| **Pelanggan Reseller → Reseller** | Pengantin/klien → **Reseller** | **Di luar gateway KalaNikah** (hanya catatan internal opsional di `public.reseller_orders`) | **Terpisah & aman** (tidak ada integrasi pembayaran klien reseller) |
| **Pembelian Kredit Reseller (Manual)** | Reseller → **KalaNikah** (off-platform/transfer) | Admin verifikasi → `POST /api/platform-admin/credits` → `reseller_credit_topup` RPC → `reseller_credit_ledger` | **Backend ada**, UI admin belum ada (lihat `ADMIN_CREDIT_OPERATIONS.md`) |

---

## 2. Hal yang Secara Eksplisit Di Luar Cakupan Gateway

KalaNikah **tidak** membangun maupun mengaktifkan fitur berikut pada tahap awal:
- Checkout top-up otomatis reseller via payment gateway.
- Payment gateway untuk menagih pelanggan akhir reseller.
- Rekening penampungan (*escrow*), *payout*, atau *disbursement* ke mitra.
- *Payment splitting* / pembagian tagihan otomatis.
- Perhitungan komisi / afiliasi otomatis.
- Refund otomatis lintas sistem reseller.
- Sistem penagihan otomatis untuk custom domain & white-label (beserta SLA berbayar).

---

## 3. Verifikasi Audit Kode Terhadap Batas Pembayaran

| Pemeriksaan | Hasil Aktual di Repositori | Bukti File |
|---|---|---|
| Payment gateway untuk reseller? | **Tidak ada** (tidak ada endpoint top-up checkout/webhook reseller). | `app/api/business/credits/` hanya memiliki `GET /credits` dan `POST /credits/publish`. |
| Payment splitting / payout / komisi? | **Tidak ada** di kode maupun skema DB. | `reseller_orders` (`027`) hanya pencatatan manual `sell_price_idr` / `platform_cost_idr`. |
| Transaksi pelanggan personal tercampur? | **Tidak.** `orders` terpisah penuh dari `reseller_orders` dan `reseller_credit_ledger`. | `supabase/migrations/022`, `027`, `030`. |
| Pembayaran reseller otomatis memotong kredit saat draft? | **Tidak.** Draft gratis; reservasi & konsumsi hanya dipicu oleh `POST /api/business/credits/publish`. | `src/modules/reseller/credits.ts`. |
| Pelanggan reseller melihat kredit/harga KalaNikah? | **Tidak.** Nol referensi kredit/saldo/harga di rute share link. | `app/share/`, `app/api/share/`, `CustomerAssistedEditorClient.tsx`. |

---

## 4. Preservasi Aset & Transaksi Historis

1. Tabel `public.reseller_credit_accounts`, `public.reseller_credit_ledger`, `public.reseller_orders`, `public.domains`, dan `public.tenant_template_settings` **dipertahankan seluruhnya**.
2. Migrasi `025`–`030` yang sudah diterapkan **tidak boleh dihapus atau di-rollback destruktif**.
3. Pesanan historis pada `public.orders` (termasuk snapshot paket legacy `standard`) **tidak diubah**.
4. Perubahan copy minimal yang direkomendasikan nanti (bukan sekarang): perjelas pada `app/business/page.tsx` dan `ResellerCreditsPanel.tsx` bahwa pembelian kredit dilakukan manual melalui admin KalaNikah (tanpa menjanjikan top-up otomatis dalam waktu dekat).
