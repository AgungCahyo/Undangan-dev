# Penyelarasan Model Bisnis Reseller — KalaNikah

> **Status Dokumen:** Audit & Rekomendasi Arsitektur (Tahap Evaluasi)
> **Aturan Keras:** Dokumen ini dibuat **tanpa mengubah kode sumber, skema database, migrasi, maupun jalur pembayaran pelanggan personal**. Seluruh fitur dan transaksi historis tetap dipertahankan.

---

## Ringkasan Eksekutif

Implementasi reseller saat ini secara fundamental **sudah benar dalam memisahkan arus uang buyer** (tidak ada split payment, payout, komisi, maupun payment gateway untuk buyer reseller). Namun ada **tiga ketidakselarasan utama** terhadap model bisnis yang Anda tetapkan:

1. **Belum ada persetujuan admin pada pendaftaran reseller** — siapa pun saat ini dapat langsung mengubah akunnya menjadi `tenant_type = 'reseller'` lewat `POST /api/business/onboarding` (`activateResellerProfile`).
2. **Alur biaya platform & fitur reseller sedikit terlalu rumit untuk tahap awal** — terdapat buku pesanan/margin internal (`reseller_orders`), tab `Domain & Branding` (White-Label DNS TXT), dan sistem reservasi kredit 4-tahap yang lebih kompleks daripada kebutuhan operasional awal jika jumlah mitra masih kecil.
3. **Jalur kredit & harga reseller belum terhubung penuh ke tata kelola mitra** — `/api/business/credits/publish` belum memverifikasi apakah workspace sudah berstatus `reseller` aktif yang disetujui admin (dan tidak `suspended`), serta belum ada riwayat publikasi yang menyatukan undangan terbit + biaya platform per publikasi.

---

## 1. Bagian yang Sudah Sesuai Konsep

| Komponen | Bukti Aktual di Repositori | Penilaian |
|---|---|---|
| **Pemisahan penuh pembayaran buyer reseller** | Tidak ada payment gateway, *split payment*, *payout*, maupun komisi otomatis untuk buyer reseller. | **Sesuai 100%** |
| **Pemisahan jalur pelanggan personal** | Jalur personal (`orders`, `entitlements`, `/pricing`, `/dashboard/billing`, `/api/billing/webhook`) terpisah total dari `reseller_orders` dan `reseller_credit_*`. | **Sesuai 100%** |
| **Harga jual ditentukan bebas oleh reseller** | Kalkulator & catatan pesanan tidak memaksa harga jual tertentu dan tidak memotong komisi. | **Sesuai 100%** |
| **Customer-assisted branded form** | `/share/edit/[token]` & `CustomerAssistedEditorClient.tsx` **100% bersih** dari penyebutan kredit, saldo, billing, maupun harga platform KalaNikah; token disimpan sebagai hash SHA-256 dan hanya membuka 1 draft terkait. | **Sesuai 100%** |
| **Isolasi data lintas mitra** | `customers`, `reseller_orders`, `invitation_edit_links`, `reseller_credit_accounts`, dan `reseller_credit_ledger` dikunci per `workspace_id` via RLS & trigger integritas DB (`027`, `030`). | **Sesuai 100%** |
| **Pencatatan biaya platform anti-manipulasi** | `reseller_credit_ledger` bersifat *append-only* (trigger anti-UPDATE/DELETE), hak tulis dicabut dari `anon`/`authenticated`, dan pemotongan hanya berjalan via RPC server dengan `SELECT ... FOR UPDATE` + `idempotency_key`. | **Sesuai 100%** |
| **Biaya sementara platform (Basic Rp25k / Premium Rp45k)** | Tercatat pada `RESELLER_CREDIT_PRICING` (`packages-catalog.ts:231-240`) dan divalidasi sebelum publikasi (`evaluatePremiumPublishConflicts`). | **Sesuai** (perlu sentralisasi DB nanti) |
| **Riwayat mutasi kredit untuk reseller** | Tab **Kredit Prabayar** (`ResellerCreditsPanel.tsx`) menampilkan saldo tersedia, saldo direservasi, dan tabel riwayat mutasi ledger. | **Sesuai** |

---

## 2. Bagian yang Terlalu Kompleks (Berpotensi Disederhanakan / Ditunda)

1. **Tab `Domain & Branding` (White-Label DNS TXT + Katalog Custom) pada Dashboard Reseller**
   - Untuk tahap awal, penagihan dan SLA white-label sudah resmi ditunda. Menampilkan panel DNS TXT, SSL status, dan kurasi katalog custom kepada reseller baru menambah beban support tanpa membantu transaksi pertama mereka.
   - *Rekomendasi:* **jangan dihapus**, cukup sembunyikan di balik flag atau tampilkan hanya untuk workspace `tenant_type = 'whitelabel'` (bukan `reseller` standar).
2. **Buku Kas & State Machine 7-Status `reseller_orders` (`draft_order` → `completed`)**
   - Tabel `reseller_orders` (`027`) mencoba menjadi CRM + mini-accounting (`sell_price_idr`, `customer_payment_status`, `marginIdr`) dengan 7 status pesanan, padahal transaksi buyer terjadi di luar KalaNikah. Banyak reseller sudah punya WhatsApp/spreadsheet sendiri.
   - *Rekomendasi:* pertahankan tabel & datanya (jangan dihapus), namun turunkan menjadi fitur **opsional** (*Catatan Klien*) — jangan jadikan syarat atau langkah wajib sebelum menerbitkan undangan.
3. **Arsitektur Kredit 2-Kolom (`balance_idr` + `reserved_idr`) dengan 4 RPC (`topup`/`reserve`/`consume`/`release`)**
   - Secara teknis sangat aman, **tetapi** untuk volume awal (mis. 5–30 reseller aktif yang top-up manual ke admin), dua-fase *reserve → publish → consume/release* relatif berat bila terjadi error di tengah jalan (mis. `publishInvitationDraft` sukses tapi `consume` gagal → meninggalkan `reserved_idr` menggantung yang perlu pemulihan manual admin).
   - *Evaluasi jujur:* lihat bagian **§4** di bawah untuk perbandingan opsi mempertahankan kredit vs menyederhanakannya.
4. **Halaman `/business` Publik Saat Fokus Masih Pelanggan Personal**
   - Footer publik (`PublicFooter.tsx:26`) masih mempromosikan `/business` lengkap dengan kalkulator margin dan aktivasi mandiri, padahal alur persetujuan admin & fokus pembayaran Midtrans personal belum tuntas.

---

## 3. Bagian yang Perlu Diperbaiki (Gap Nyata)

| Prioritas | Gap Aktual di Kode | Lokasi File | Dampak Jika Dibiarkan |
|---|---|---|---|
| **Tinggi** | **Tidak ada persetujuan admin pada pendaftaran reseller.** `activateResellerProfile()` langsung mengubah `tenant_type = 'reseller'` seketika tanpa antrean `pending`. | `src/modules/reseller/supabase-reseller.ts:294-345`, `app/api/business/onboarding/route.ts` | Akun personal biasa bisa langsung mengaktifkan mode reseller tanpa verifikasi. |
| **Tinggi** | **Publikasi kredit belum memverifikasi `tenant_type` & `workspaces.status`.** `publishInvitationWithResellerCredit()` tidak mengecek apakah workspace sudah disetujui sebagai reseller dan belum `suspended`. | `src/modules/reseller/credits.ts` | Akun `suspended` atau non-reseller yang kebetulan memiliki saldo berpotensi tetap bisa menerbitkan undangan lewat jalur kredit. |
| **Sedang** | **Tidak ada tampilan "Riwayat Publikasi & Biaya Platform" terpadu.** Tab `Undangan & Share Link` menampilkan daftar undangan, tab `Kredit Prabayar` menampilkan ledger mentah — keduanya belum dihubungkan dengan jelas. | `src/components/business/BusinessDashboardClient.tsx`, `ResellerCreditsPanel.tsx` | Reseller sulit menelusuri undangan mana yang memakai Basic Rp25.000 vs Premium Rp45.000 dan sisa masa aktif 12 bulannya. |
| **Sedang** | **Tidak ada UI admin untuk menyetujui mitra, melihat saldo/penggunaan kredit, maupun memberi kredit manual.** | `src/components/platform-admin/PlatformAdminClient.tsx` | Admin harus memanggil API/DB manual saat menerima pendaftaran mitra atau transfer biaya platform. |
| **Sedang** | **Guard duplikasi `idempotency_key` lintas workspace & koreksi salah nominal (`adjustment`).** RPC `reseller_credit_topup` belum mengecek `v_existing.workspace_id = p_workspace_id`, dan RPC `adjustment` pengurangan belum tersedia. | `supabase/migrations/030_renewal_and_reseller_credits.sql` | Risiko salah konfirmasi bila admin tak sengaja memakai `referenceId` sama pada mitra berbeda; salah input nominal tidak punya jalur koreksi aman. |
| **Rendah** | **Tarif reseller masih hardcoded di kode.** `25000` / `45000` tersimpan di TypeScript (`packages-catalog.ts`, `credit-helpers.ts`, `MarginSimulatorClient.tsx`, `BusinessDashboardClient.tsx`). | Beberapa file UI & module | Setiap perubahan harga sementara reseller membutuhkan edit kode dan deploy ulang. |
| **Rendah** | **Jalur personal default masih *advisory* (`BILLING_ENFORCEMENT=false`).** | `src/modules/billing/entitlements.ts:44` | Selama flag belum `strict`, siapa pun (personal maupun reseller) dapat menerbitkan lewat `POST /api/dashboard/invitations/[id]` tanpa bayar. |

---

## 4. Rekomendasi Mekanisme Pembayaran Biaya Platform Reseller

### Audit: Apakah Sistem Kredit Prabayar yang Ada Benar-Benar Diperlukan?

| Opsi | Cara Kerja | Kelebihan | Kekurangan | Cocok Untuk |
|---|---|---|---|---|
| **Opsi A — Pay-per-Publish via Midtrans (Harga Khusus Reseller)** | Saat reseller menekan **Terbitkan**, muncul checkout Midtrans sebesar **Rp25.000** (Basic) / **Rp45.000** (Premium). Tidak perlu saldo mengendap. | Paling sederhana; tidak perlu mengelola saldo, ledger, atau rekonsiliasi deposit; otomatis tanpa kerja admin. | Biaya tetap gateway per transaksi kecil (jika VA Rp4.000 → ~16% dari Rp25k); QRIS lebih aman. Reseller harus bayar ulang per undangan. | Mitra sesekali (1–3 undangan/bulan) |
| **Opsi B — Kredit Prabayar Manual + Ledger (Yang Sudah Dibangun)** | Reseller membeli deposit sekaligus di luar sistem (mis. Rp250.000 = 10 Basic) → admin mencatat `topup` di ledger → publikasi memotong **Rp25k/Rp45k** otomatis secara atomik. | **Sudah terbangun & teruji** (`030`); nol biaya gateway satuan; cepat untuk reseller aktif (1 klik terbit); jejak audit kuat. | Butuh verifikasi transfer manual admin; ada konsep `reserved_idr` yang harus dipulihkan bila konsum gagal. | Mitra aktif (5+ undangan/bulan) |
| **Opsi C — Tagihan Bulanan Pasca-Bayar (Invoice)** | Reseller menerbitkan dulu, ditagih di akhir bulan. | UX paling mulus bagi mitra tepercaya. | **Risiko gagal bayar/kredit macet tinggi** untuk platform tahap awal; butuh penagihan & pemutusan otomatis. | Mitra besar berkontrak |

### Rekomendasi Utama
**Pertahankan Opsi B (Kredit Prabayar Manual + Ledger yang sudah ada) untuk tahap awal — JANGAN dibongkar — dengan 2 penyederhanaan operasional:**
1. **Gunakan hanya saat reseller sudah aktif & disetujui admin**, dengan pesan jelas bahwa kredit adalah **kuota biaya penggunaan platform** (bukan dompet buyer).
2. **Jangan tambah top-up otomatis, payout, split payment, atau komisi.** Transaksi pembelian kredit cukup melalui transfer ke rekening KalaNikah + pencatatan manual admin ber-idempotensi.
3. **Evaluasi penyederhanaan masa depan setelah Midtrans personal stabil:** bila mayoritas reseller ternyata hanya menerbitkan 1–2 undangan/bulan dan memilih bayar QRIS per undangan, maka **Opsi A (Midtrans per publikasi tarif reseller)** bisa ditambahkan *berdampingan* tanpa membuang ledger kredit.

> **Catatan keamanan penting tentang `reserved_idr`:** jika suatu saat mempertahankan kredit jangka panjang, sederhanakan operasi dengan melakukan **pemotongan atomik dalam satu transaksi DB** atau tambahkan tombol pemulihan admin jika `publish` sukses namun `consume` tertinggal.

---

## 5. Rekomendasi Alur UX Reseller (Pendaftaran hingga Publikasi)

Alur yang paling bersih, jelas, dan memisahkan penuh tanggung jawab reseller vs KalaNikah:

### Fase 1 — Pendaftaran & Persetujuan Mitra
1. Calon mitra mengisi formulir singkat di `/business/apply` (nama usaha, kota, nomor WhatsApp, estimasi volume bulanan).
2. Status akun menjadi **`reseller_pending`** (tetap **tidak** memiliki akses harga khusus maupun kredit sampai disetujui).
3. Admin KalaNikah meninjau dan menekan **Setujui** atau **Tolak** di `/platform-admin`.
4. Setelah disetujui, status berubah menjadi **`reseller`** aktif dan mitra menerima akses ke **Dashboard Reseller**.

### Fase 2 — Dashboard Reseller Ringkas (4 Tab Utama)
1. **Ringkasan & Informasi Biaya Platform**
   - Menampilkan secara jelas tarif aktif saat ini (**Basic Rp25.000** / **Premium Rp45.000** per publikasi, masa aktif 12 bulan sejak terbit), sisa kredit platform, dan pernyataan tegas bahwa harga jual & transaksi buyer dikelola langsung oleh reseller.
2. **Undangan Klien**
   - Daftar seluruh undangan (Draft / Terbit / Masa Tenggang / Arsip) lengkap dengan kolom **Paket**, **Biaya Platform**, **Tanggal Terbit**, dan **Sisa Masa Aktif**.
   - Tombol cepat: **Edit Studio**, **Kirim Form ke Buyer** (branded form `/share/edit/[token]` — tanpa info kredit/harga KalaNikah), dan **Terbitkan**.
3. **Kredit Platform**
   - Saldo kredit tersedia, panduan pembelian kredit manual (hubungi admin / instruksi transfer resmi), serta tabel **Riwayat Penggunaan Kredit** (terhubung ke nama/slug undangan & paket Basic/Premium).
4. **Profil Bisnis & Identitas Form**
   - Nama usaha, warna aksen, kontak WhatsApp, dan logo sederhana yang tampil pada **branded form** untuk buyer.
   - *(Opsional/Tersembunyi:)* tab `Catatan Klien (Orders)` dan `Domain & White-Label` disembunyikan sampai benar-benar dibutuhkan mitra.

### Fase 3 — Pengerjaan & Publikasi
1. Reseller membuat draft undangan (**gratis**, tanpa memotong kredit).
2. Reseller memilih salah satu cara pengisian:
   - **Dikerjakan sendiri** di Visual Studio, **atau**
   - **Kirim tautan branded form** ke buyer (buyer mengisi data mempelai/acara/foto opsional — tidak melihat harga/kredit KalaNikah).
3. Reseller menagih buyer langsung di luar KalaNikah sesuai kesepakatan mereka.
4. Saat siap tayang, reseller menekan **Terbitkan** → sistem memeriksa kesesuaian tier (Basic vs Premium) → memotong kredit **Rp25.000 / Rp45.000** secara atomik → undangan langsung aktif selama 12 bulan.
5. Jika publikasi gagal karena gangguan teknis, reservasi kredit langsung dikembalikan dan tercatat di riwayat kredit.

---

## Rekomendasi Urutan Prioritas (Saat Ini)

Sesuai arahan fokus produk Anda sebelumnya:
1. **Sekarang:** fokus menyelesaikan **integrasi Midtrans** dan mengaktifkan `BILLING_ENFORCEMENT=strict` untuk **pelanggan personal** terlebih dahulu. Sementara itu, cukup sembunyikan tautan `/business` dari footer publik (jika diinginkan) tanpa menghapus fitur atau tabel reseller.
2. **Setelah alur pelanggan personal stabil:** baru jalankan perbaikan penyelarasan reseller dalam 1 paket ringkas (status pendaftaran `pending` + persetujuan admin, validasi `workspaces.status` & `tenant_type` pada publikasi kredit, tab Riwayat Publikasi & Biaya Platform, serta panel admin sederhana untuk approve mitra & catat kredit manual).
