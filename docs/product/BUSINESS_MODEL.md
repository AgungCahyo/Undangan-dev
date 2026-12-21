# Model Bisnis — KalaNikah

> **Status Dokumen:** Target Model Bisnis & Pemetaan Gap (Harga, Durasi, Komisi, dan Langganan **BELUM FINAL** — tidak ada angka resmi yang dikunci di dokumen ini).

---

## 1. Prinsip Target Model Bisnis

1. **Registrasi akun gratis.**
2. **Pembuatan undangan gratis.**
3. **Jumlah draft tidak dibatasi secara artifisial** tanpa alasan bisnis/abuse (rate-limit teknis tetap diizinkan).
4. **Pengisian seluruh data undangan gratis.**
5. **Upload dan pengaturan foto gratis** sesuai batas operasional yang wajar (ukuran file, MIME valid, kuota wajar anti-penyalahgunaan).
6. **Personalisasi dan pratinjau penuh gratis** (musik latar gratis; fitur premium boleh dicoba dalam mode draft/preview agar meningkatkan konversi).
7. **Pengeditan draft tetap gratis** kapan pun.
8. **Publikasi berbayar per undangan** (*pay-per-publication* / *pay-per-invitation*).
9. **Satu akun dapat memiliki banyak undangan.**
10. **Setiap undangan memiliki status publikasi dan entitlement sendiri** (tidak bocor antar-undangan).
11. **Undangan yang sudah dibayar tetap dapat diedit** tanpa kehilangan status terbit.
12. **Pergantian template dalam entitlement yang sama gratis** (tidak perlu bayar publikasi ulang).
13. **Pemakaian template atau fitur di luar entitlement mengikuti mekanisme upgrade** (non-destruktif; konfigurasi tetap tersimpan di draft).
14. **Undangan baru memerlukan transaksi publikasi tersendiri.**

---

## 2. Perbandingan Kondisi Aktual vs Target

| Aturan Bisnis | Kondisi Aktual di Repository | Gap / Konflik yang Harus Diperbaiki |
|---|---|---|
| Registrasi & draft gratis tanpa batas artifisial | `packages` (`022_billing_entitlements_and_platform_admin.sql`) dan `DEFAULT_PACKAGES` (`packages-catalog.ts`) menetapkan `free-draft.maxInvitations: 1`, `standard.maxInvitations: 1`, `premium.maxInvitations: 3`. `POST /api/dashboard/invitations` memblokir pembuatan jika `BILLING_ENFORCEMENT=strict`. | Pisahkan konsep **kuota draft** (tidak dibatasi artifisial) dari **hak publikasi** (dibayar per undangan). `maxInvitations` sebaiknya dihapus dari pembatasan draft dan hanya dipakai jika kelak ada paket langganan bisnis tertentu. |
| Entitlement scoped per undangan | Tabel `entitlements` memiliki kolom `invitation_id` (nullable), **tetapi** `getWorkspaceEntitlements()` hanya memfilter `.eq("workspace_id", workspaceId)`. | Ubah evaluasi entitlement menjadi **`getInvitationEntitlements(db, invitationId)`** (hanya membaca entitlement yang terikat pada `invitation_id` tersebut atau override legacy/tenant khusus). |
| Fitur gratis vs premium | Migrasi 024 menetapkan: `backgroundMusic: true` untuk semua paket; `syncedLyrics` & `miniGame` hanya Premium. `TEMPLATE_CATALOG` menandai 3 template `free` dan 3 `premium`. | **Inkonsistensi:** `evaluatePremiumPublishConflicts()` baru mengecek `syncedLyrics` dan `miniGame`, **belum mengecek `template.tier === 'premium'`** terhadap entitlement `premiumTemplates`. |
| Publikasi berbayar per undangan | `orders.invitation_id` bersifat nullable; `BILLING_ENFORCEMENT` default `false` (mode advisory). | Jadikan `invitation_id` wajib untuk order publikasi & add-on undangan; aktifkan `BILLING_ENFORCEMENT=strict` hanya setelah gateway produksi dan migrasi per-undangan terverifikasi penuh. |
| Edit & ganti template pasca-bayar | Revisi draft terpisah dari `published_revision_id` (`saveInvitationDraft`). | Sudah sesuai prinsip! Perlu melengkapi UI publikasi ulang (*Update Versi Publik*) yang bebas bayar selama entitlement masih mencakup template/fitur baru. |
| Harga paket | Seed SQL migrasi 022 & `DEFAULT_PACKAGES` masih berisi angka contoh (`149000`, `299000`, `99000`, `129000`). | **Belum final.** Angka tersebut hanya placeholder teknis di kode/seed; jangan jadikan acuan harga final di materi pemasaran sebelum ditetapkan pemilik produk. |

---

## 3. Struktur Monetisasi Berdasarkan Segmen

### A. Direct Customer (B2C)
- **Unit tagihan:** 1 undangan (`invitation_id`).
- **Tipe transaksi:**
  - *Publication License* (paket dasar publikasi untuk mengaktifkan URL publik).
  - *Tier Upgrade* (selisih atau upgrade ke paket lebih tinggi untuk membuka template premium, lirik tersinkron, mini-game, PhotoWall, hapus branding, atau custom domain).
  - *Add-on* opsional terikat pada satu undangan (mis. PhotoBooth/Wall, Custom Domain).
- **Perpanjangan (*renewal*):** Bergantung pada keputusan produk terkait masa aktif publikasi.

### B. Reseller (B2B2C) — `[RENCANA]`
Memisahkan **dua arus uang** agar transparan dan aman secara akuntansi:
1. **Customer Payment (Pelanggan → Reseller):** Ditentukan bebas oleh reseller (mengikuti kebijakan minimum/katalog jika ada). Platform hanya mencatat sebagai data pesanan reseller untuk menghitung laporan margin (kecuali kelak platform menyediakan split-payment).
2. **Wholesale / Platform Fee (Reseller → KalaNikah):** Biaya penggunaan engine & publikasi per undangan (atau kredit/kuota grosir jika kelak disetujui).

Formula dasar per pesanan reseller:
`margin_reseller = harga_jual_pelanggan - biaya_layanan_kalanikah - biaya_payment_gateway`

### C. White-Label Partner (B2B) — `[RENCANA JANGKA PANJANG]`
Struktur monetisasi potensial (opsi untuk keputusan bisnis nanti):
- Biaya platform / lisensi white-label (setup / berkala) + biaya per undangan aktif atau kuota volume.
- Partner memiliki kendali penuh atas harga akhir, bundling layanan (foto/cetak/WO), dan identitas brand.

---

## 4. Keputusan Produk yang Belum Final (Open Decisions)

Hal-hal berikut **sengaja tidak diputuskan secara sepihak** oleh tim teknis dan menunggu keputusan bisnis:

| Kode | Topik Keputusan | Dampak Arsitektural |
|---|---|---|
| `OD-01` | Harga resmi paket publikasi & upgrade / add-on | Konfigurasi data tabel `packages` (bukan perubahan kode). |
| `OD-02` | Durasi aktif publikasi (selamanya vs 6/12 bulan + renewal/grace period) | Mengatur logika `expires_at` pada `entitlements`/`publications` dan halaman kadaluarsa. |
| `OD-03` | Batas operasional gratis untuk draft (ukuran file, jumlah foto/draft anti-spam, retensi draft terbengkalai) | Parameter rate-limit & kuota Storage operasional. |
| `OD-04` | Struktur biaya Reseller (bayar per undangan grosir, kredit/deposit, atau subscription bulanan) | Skema `reseller_billing_accounts` / `credit_ledger`. |
| `OD-05` | Apakah Reseller menagih pelanggan langsung (manual/rekening sendiri) atau lewat payment gateway KalaNikah (split payment) | Menentukan kebutuhan integrasi disbursement/KYC. |
| `OD-06` | Payment gateway utama produksi (Midtrans, Xendit, atau lainnya) | Implementasi adapter server di atas `src/modules/billing/`. |
| `OD-07` | Kebijakan refund & dampaknya terhadap undangan yang sudah terbit (suspend vs revert ke draft vs nonaktifkan fitur premium) | State machine order & publikasi. |
| `OD-08` | Harga & skema komersial White-Label (domain, SLA, katalog eksklusif) | Konfigurasi `tenants.plan_code` & `tenant_entitlements`. |
