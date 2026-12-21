# Keputusan Komersial KalaNikah (OD-01 s.d. OD-08)

> **Status Dokumen:** Spesifikasi Komersial Kanonik (Phase A — Audit & Dokumentasi)
> **Catatan Penting:** Dokumen ini menetapkan dasar perencanaan bisnis dan teknis sebelum implementasi billing produksi. **Belum ada perubahan kode, skema database, atau aktivasi pembayaran live** pada tahap ini.

---

## 1. Rekonsiliasi Penomoran Keputusan (Penting)

Dokumen lama [`docs/product/BUSINESS_MODEL.md`](../product/BUSINESS_MODEL.md) memiliki daftar *Open Decisions* (`OD-01` s.d. `OD-08`) yang **berbeda urutannya** dari keputusan komersial final saat ini. Dokumen ini menjadi **sumber kebenaran kanonik baru**:

| Kode Baru (Kanonik) | Topik Kanonik | Topik Lama di `BUSINESS_MODEL.md` |
|---|---|---|
| `OD-01` | Model Bisnis (Pay-per-invitation) | Sebelumnya: Harga resmi paket |
| `OD-02` | Harga Pelanggan (`Basic` & `Premium`) | Sebelumnya: Durasi aktif publikasi |
| `OD-03` | Masa Aktif Publikasi (12 bulan) | Sebelumnya: Batas operasional draft gratis |
| `OD-04` | Perpanjangan & Masa Tenggang | Sebelumnya: Struktur biaya Reseller |
| `OD-05` | Model Reseller (Kredit Prabayar) | Sebelumnya: Arus penagihan Reseller |
| `OD-06` | Pembayaran & Ledger Kredit Reseller | Sebelumnya: Payment gateway utama |
| `OD-07` | Domain Kustom & White-Label | Sebelumnya: Kebijakan refund |
| `OD-08` | Refund & Pembatalan | Sebelumnya: Harga & skema komersial White-Label |

---

## 2. Daftar Keputusan Komersial Final

### OD-01 — Business Model
- Membuat akun **gratis**.
- Membuat draft undangan **gratis**.
- Tidak ada kewajiban membayar untuk mengedit draft.
- Pembayaran dilakukan **per undangan** ketika pelanggan siap menerbitkan.
- Satu akun dapat memiliki **banyak undangan**.
- Setiap undangan memiliki **status publikasi dan transaksi sendiri**.
- Undangan yang sudah diterbitkan **tetap dapat diedit** selama masa aktif.

### OD-02 — Customer Pricing

| Paket | Harga Resmi |
|---|---:|
| **Basic** | **Rp49.000** |
| **Premium** | **Rp89.000** |

Cakupan fitur target:
- **Basic (Rp49.000):** Template Gratis, fitur undangan utama, musik latar, foto dan galeri, RSVP dan informasi acara, preview, publikasi, serta edit setelah terbit.
- **Premium (Rp89.000):** Seluruh fitur Basic, ditambah Template Premium, lirik tersinkronisasi, mini game (`Catch the Love`), dan seluruh fitur personalisasi Premium yang **sudah tersedia** di katalog/aplikasi.

> **Catatan Audit:** Tidak ada fitur baru yang ditambahkan atau dikarang. Daftar final pemetaan flag fitur yang sudah ada (`photoBooth`, `photoWall`, `whatsappBlast`, `removeBranding`, `addon-photobooth-wall`, serta batas `maxGuests`/`maxStorageMb`) dirinci di [`PRICING_AND_ENTITLEMENT_MATRIX.md`](./PRICING_AND_ENTITLEMENT_MATRIX.md) dan memerlukan konfirmasi pemilik produk sebelum migrasi seed.

### OD-03 — Publication Duration
- Masa aktif publikasi: **12 bulan**.
- Perhitungan dimulai **sejak publikasi berhasil** (bukan sejak pembuatan draft atau saat pembayaran berhasil).
- Perubahan tanggal acara **tidak mengubah** masa aktif publikasi.
- Status kedaluwarsa ditangani otomatis oleh sistem (setelah seluruh alur teruji).
- Data undangan **tidak langsung dihapus** ketika masa aktif berakhir.

### OD-04 — Renewal
- Harga perpanjangan awal: **Rp29.000 per 12 bulan**.
- Masa tenggang (*grace period*): **30 hari** setelah kedaluwarsa.
- Setelah masa tenggang berakhir, undangan **tidak dapat diakses publik** dan masuk status **arsip**.
- Data tetap dipertahankan sesuai kebijakan retensi data.
- Pembayaran perpanjangan **mengaktifkan kembali** publikasi.

> **Gerbang Keamanan:** Mekanisme kedaluwarsa otomatis **tidak boleh diaktifkan** sebelum siklus `expiration`, `grace period`, `archive`, dan `renewal` benar-benar lolos pengujian menyeluruh di staging.

### OD-05 — Reseller Model
- Menggunakan sistem **kredit prabayar** (*prepaid credit*).
- **Tidak ada biaya bulanan** pada tahap awal.

| Produk | Biaya Reseller (Platform) | Harga Jual Rekomendasi | Margin Kotor Indikatif |
|---|---:|---:|---:|
| Basic | **Rp25.000** | Rp49.000 | Rp24.000 |
| Premium | **Rp45.000** | Rp89.000 | Rp44.000 |

Ketentuan:
- Harga jual rekomendasi **bukan kewajiban harga jual mitra** (mitra bebas menentukan harga akhir ke klien).
- Kredit dikonsumsi **ketika undangan berhasil diterbitkan**.
- Draft **tidak mengurangi** kredit.
- Pembayaran gagal **tidak mengurangi** kredit.
- Riwayat saldo dan pemakaian wajib tersedia untuk mitra.
- Kredit **tidak kedaluwarsa** selama akun mitra aktif dan memenuhi ketentuan.

### OD-06 — Reseller Payment (Prepaid Credit)
Sistem kredit prabayar wajib memenuhi standar keuangan dan keamanan berikut:
- Alur **top-up** terverifikasi.
- Perhitungan **saldo tersedia** (*available balance*) yang akurat.
- **Ledger transaksi** bersifat *append-only* dan dapat diaudit (dilarang mengubah angka saldo langsung tanpa catatan ledger).
- **Konsumsi kredit atomik** (menggunakan penguncian transaksi database seperti `SELECT ... FOR UPDATE`).
- **Pengembalian/pelepasan kredit** (*compensation/refund*) jika publikasi gagal.
- **Pencegahan *double spending*** (termasuk kunci idempotensi).
- **Riwayat transaksi** lengkap per mitra.
- **Isolasi saldo antarmitra** (strict per `workspace_id` melalui RLS dan validasi server).

### OD-07 — Custom Domain & White-Label
Tiga lapisan domain wajib dipisahkan secara komersial dan teknis:
1. **Subdomain KalaNikah:** sudah termasuk dalam publikasi undangan.
2. **Domain pelanggan (*custom domain*):** biaya layanan/domain terpisah dari paket publikasi; domain yang dimiliki pelanggan tetap menjadi tanggung jawab biaya perpanjangan registrar pemiliknya.
3. **White-label:** domain dan identitas merek mitra bisnis.

Ketentuan layanan:
- Domain dibayar **terpisah** dari publikasi undangan (tidak lagi dibundel ke paket `Premium`).
- **SLA aktivasi awal:** maksimal **2 hari kerja** setelah konfigurasi DNS valid.
- Perpanjangan domain dilakukan **tahunan**.
- Bantuan konfigurasi domain termasuk dalam layanan aktivasi.
- **Dilarang menjanjikan SLA uptime 99,9%** sebelum tersedia infrastruktur monitoring dan bukti kapasitas operasional.

### OD-08 — Refund & Cancellation
Refund **dapat diberikan** untuk kondisi berikut:
1. **Pembayaran ganda** (*duplicate payment*).
2. **Pembayaran berhasil tetapi publikasi gagal** dan tidak dapat dipulihkan.
3. **Kesalahan nominal pembayaran** yang menyebabkan **kelebihan pembayaran** (*overpayment*).

**Tidak ada refund otomatis** untuk:
- Perubahan pikiran setelah publikasi berhasil.
- Pergantian template.
- Perubahan foto atau data.
- Undangan yang tidak digunakan.

Kewajiban tambahan:
- Sediakan mekanisme pemeriksaan kasus khusus (*manual review*) melalui admin platform.
- Dokumentasikan ketentuan refund untuk ditinjau dan diselaraskan dengan kewajiban perlindungan konsumen yang berlaku di Indonesia (UU No. 8 Tahun 1999 tentang Perlindungan Konsumen).

---

## 3. Invarian Aturan Bisnis (Wajib Dipenuhi Sistem)

Seluruh implementasi Phase B wajib menjaga 12 invarian berikut:

1. **Draft gratis** tidak pernah memicu penagihan atau memotong kredit.
2. **Entitlement bersifat per undangan** (`invitation_id`), bukan bocor lintas undangan dalam satu workspace.
3. **Masa aktif dihitung dari publikasi sukses**, bukan dari tanggal transaksi/pembayaran.
4. **Satu pembayaran tidak boleh menghasilkan duplikasi entitlement** (idempoten pada level database dan webhook).
5. **Kredit reseller tidak pernah berubah tanpa entri ledger** yang dapat diaudit.
6. **Saldo kredit reseller tidak boleh negatif** dan tidak boleh terkena *double spending* pada request paralel.
7. **Kegagalan publikasi pasca-bayar / pasca-potong kredit** harus memicu kompensasi atau antrean pemulihan eksplisit.
8. **Overpayment wajib terdeteksi** dan ditandai untuk pemeriksaan/refund (bukan diabaikan diam-diam).
9. **Transaksi lama menyimpan snapshot harga** saat pembelian; perubahan harga katalog tidak boleh mengubah nilai historis pesanan lama.
10. **Domain & white-label terpisah** dari paket publikasi Basic/Premium.
11. **Akses publik undangan melewati masa tenggang** dihentikan secara terkendali tanpa menghapus data permanen secara mendadak.
12. **Isolasi lintas workspace/mitra** ditegakkan di database (RLS/trigger) sekaligus di layer API server.

---

## 4. Data & Keputusan Tambahan yang Masih Diperlukan Sebelum Live

Hal-hal berikut **belum ditetapkan** dalam input komersial dan sengaja tidak dikarang:

| Kategori | Item yang Perlu Dikonfirmasi | Dampak |
|---|---|---|
| **Fitur & Kuota Paket** | Nasib flag `photoBooth`, `photoWall`, `whatsappBlast`, `removeBranding`, dan add-on `addon-photobooth-wall` (`Rp99.000`) pada skema `Basic` (Rp49k) vs `Premium` (Rp89k), serta angka `maxGuests` & `maxStorageMb` | Menentukan seed `packages` & validasi fitur |
| **Payment Gateway** | Pilihan vendor produksi (`Midtrans` vs `Xendit` vs agregator QRIS), tarif MDR %, biaya tetap per transaksi (VA/e-wallet), dan PPN atas biaya gateway | Menentukan adapter pembayaran & margin bersih aktual |
| **Domain & Registrar** | Biaya grosir registrar (`.id`, `.com`, `.my.id`, dll.) serta tarif layanan tahunan custom domain & white-label KalaNikah | Menentukan SKU domain terpisah & margin domain |
| **Infrastruktur** | Biaya aktual Supabase (DB/Storage/Egress), hosting/Cloud Run, CDN, dan email/notifikasi pada trafik riil | Melengkapi kalkulasi break-even aktual di `FINANCIAL_SCENARIOS.md` |
| **Kredit Reseller** | Nominal minimum top-up reseller, pihak penanggung biaya gateway top-up, dan aturan bonus (jika ada) | Menekan risiko erosi margin oleh biaya transaksi tetap |
| **Retensi Data & Legal** | Durasi retensi data pasca-arsip (mis. 90 hari / 1 tahun / hingga permintaan hapus) dan tinjauan hukum syarat refund terhadap UU Perlindungan Konsumen | Menentukan kebijakan Terms of Service & job arsip |
| **Perpanjangan** | Apakah harga renewal Rp29.000 berlaku sama untuk Basic dan Premium, atau hanya satu tarif flat awal | Menentukan jumlah SKU renewal |
