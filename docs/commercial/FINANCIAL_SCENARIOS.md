# Skenario Finansial & Validasi Unit Economics — KalaNikah

> **Prinsip Transparansi Angka:** Dokumen ini **TIDAK mengarang** biaya aktual payment gateway, biaya registrar domain, maupun biaya infrastruktur Supabase/Cloud Run/CDN/egress. Semua angka biaya pihak ketiga dinyatakan sebagai **variabel rumus**, dan bagian simulasi sensitivitas diberi label eksplisit **`ASUMSI ILUSTRATIF`** yang wajib diganti dengan tarif vendor riil sebelum peluncuran.

---

## 1. Variabel Biaya (Wajib Diisi Data Vendor Aktual)

| Simbol | Definisi | Satuan | Status Data |
|---|---|---|---|
| `G_pct` | Tarif persentase payment gateway (MDR, mis. QRIS/e-wallet) + PPN atas fee | % dari nilai transaksi | **Belum tersedia** (tunggu vendor) |
| `G_fix` | Biaya tetap payment gateway per transaksi (mis. Virtual Account) + PPN atas fee | Rp / transaksi | **Belum tersedia** (tunggu vendor) |
| `S_mb` | Rata-rata biaya penyimpanan media per undangan selama 12 bulan (storage aktif) | Rp / undangan / tahun | **Belum tersedia** (ukur pemakaian riil) |
| `B_gb` | Biaya bandwidth/egress per undangan (trafik tamu, foto, audio) selama 12 bulan | Rp / undangan / tahun | **Belum tersedia** (ukur pemakaian riil) |
| `I_fixed` | Biaya infrastruktur tetap bulanan (Supabase base, hosting/compute, domain platform, monitoring) | Rp / bulan | **Belum tersedia** |
| `O_ops` | Biaya operasional variabel & CS rata-rata per undangan (moderasi, support, retry) | Rp / undangan | **Belum tersedia** |
| `R_rate` | Rasio pencadangan refund / pembayaran bermasalah (`OD-08`) | % dari gross revenue | **Belum tersedia** |
| `D_reg` | Biaya grosir registrar domain (`.id`, `.com`, `.my.id`, dll.) | Rp / domain / tahun | **Belum tersedia** (terpisah dari paket) |

---

## 2. Unit Economics per Publikasi (Sebelum Biaya Infra & Operasional)

| Segmen & Produk | Pendapatan Kotor Platform (`P`) | Biaya Gateway (`F_gw`) | Harga Jual Rekomendasi Mitra | Margin Kotor Reseller | Kontribusi Bersih Platform (Rumus) |
|---|---:|---|---:|---:|---|
| **Direct — Basic** | **Rp49.000** | `(P × G_pct) + G_fix` | — | — | `Rp49.000 - F_gw - S_mb - B_gb - O_ops - (P × R_rate)` |
| **Direct — Premium** | **Rp89.000** | `(P × G_pct) + G_fix` | — | — | `Rp89.000 - F_gw - S_mb - B_gb - O_ops - (P × R_rate)` |
| **Renewal (12 bulan)** | **Rp29.000** | `(P × G_pct) + G_fix` | — | — | `Rp29.000 - F_gw - S_mb - B_gb - O_ops - (P × R_rate)` |
| **Reseller — Basic** | **Rp25.000** | `F_gw / N_batch` *(saat top-up)* | Rp49.000 *(tidak mengikat)* | Rp24.000 *(gross)* | `Rp25.000 - (F_gw / N_batch) - S_mb - B_gb - O_ops - (P × R_rate)` |
| **Reseller — Premium** | **Rp45.000** | `F_gw / N_batch` *(saat top-up)* | Rp89.000 *(tidak mengikat)* | Rp44.000 *(gross)* | `Rp45.000 - (F_gw / N_batch) - S_mb - B_gb - O_ops - (P × R_rate)` |

> **Peringatan Ekonomi Kritis:** Jika biaya transaksi memakai nominal tetap `G_fix` per satuan undangan (bukan top-up massal `N_batch`), maka pada tiket kecil seperti **Reseller Basic (Rp25.000)** atau **Renewal (Rp29.000)**, porsi `G_fix` bisa memakan **10%–18%** pendapatan kotor sekaligus. **Model kredit prabayar dengan minimum top-up (`OD-05`/`OD-06`) sangat penting secara finansial** untuk mengamortisasi biaya gateway tetap (`F_gw / N_batch`).

---

## 3. Proyeksi Volume Bulanan (Pendapatan Kotor Platform)

Menggunakan **campuran volume ilustratif** untuk perencanaan kapasitas (`ASUMSI MIX`):
- Komposisi kanal: **60% Direct Customer** / **40% Reseller**.
- Komposisi tier: **55% Basic** / **45% Premium**.
- ARPU rata-rata tertimbang:
  - Direct: `(0,55 × Rp49.000) + (0,45 × Rp89.000) = Rp67.000` / publikasi.
  - Reseller: `(0,55 × Rp25.000) + (0,45 × Rp45.000) = Rp34.000` / publikasi.
  - Blended keseluruhan: `(0,60 × Rp67.000) + (0,40 × Rp34.000) = Rp53.800` / publikasi.

| Volume / Bulan | Direct (60%) | Reseller (40%) | Gross Revenue Direct | Gross Revenue Reseller | Total Gross Revenue / Bulan |
|---:|---:|---:|---:|---:|---:|
| **50 publikasi** | 30 | 20 | Rp2.010.000 | Rp680.000 | **Rp2.690.000** |
| **100 publikasi** | 60 | 40 | Rp4.020.000 | Rp1.360.000 | **Rp5.380.000** |
| **500 publikasi** | 300 | 200 | Rp20.100.000 | Rp6.800.000 | **Rp26.900.000** |
| **1.000 publikasi** | 600 | 400 | Rp40.200.000 | Rp13.600.000 | **Rp53.800.000** |

> *Catatan:* Tabel di atas **belum memasukkan pendapatan renewal (`Rp29.000`)** yang baru mulai muncul di **bulan ke-13** setelah peluncuran publikasi perdana, serta **belum memasukkan custom domain / white-label** karena harga jual dan biaya registrar belum ditetapkan (`OD-07`).

---

## 4. Contoh Sensitivitas Biaya Gateway (Label: ASUMSI ILUSTRATIF)

> **`ASUMSI ILUSTRATIF` — BUKAN TARIF VENDOR RESMI.** Digunakan semata untuk menguji ketahanan margin sebelum negosiasi kontrak gateway:
> - Skenario A (QRIS/persentase rendah): `G_pct = 0,7%`, `G_fix = Rp0`
> - Skenario B (VA/biaya tetap tanpa batch top-up): `G_pct = 0%`, `G_fix = Rp4.000` / transaksi satuan
> - Skenario C (VA untuk Direct + Top-up Reseller rata-rata `N_batch = 10` undangan): `G_fix = Rp4.000` untuk Direct, `Rp400` / undangan untuk Reseller

| Produk | Revenue | Sisa Setelah GW — Skenario A *(0,7%)* | Sisa Setelah GW — Skenario B *(Rp4.000 satuan)* | Sisa Setelah GW — Skenario C *(Batch Reseller)* |
|---|---:|---:|---:|---:|
| Direct Basic | Rp49.000 | Rp48.657 *(99,3%)* | Rp45.000 *(91,8%)* | Rp45.000 *(91,8%)* |
| Direct Premium | Rp89.000 | Rp88.377 *(99,3%)* | Rp85.000 *(95,5%)* | Rp85.000 *(95,5%)* |
| Renewal 12 bln | Rp29.000 | Rp28.797 *(99,3%)* | Rp25.000 *(86,2%)* | Rp25.000 *(86,2%)* |
| Reseller Basic | Rp25.000 | Rp24.825 *(99,3%)* | **Rp21.000 *(84,0%)*** | Rp24.600 *(98,4%)* |
| Reseller Premium | Rp45.000 | Rp44.685 *(99,3%)* | Rp41.000 *(91,1%)* | Rp44.600 *(99,1%)* |

**Implikasi Teknis & Bisnis:**
- Pada checkout tiket kecil (`Rp25.000`–`Rp49.000`), **prioritaskan metode bayar berbasis persentase (QRIS)** atau **minimum top-up kredit reseller** agar biaya tetap per transaksi tidak menggerus margin secara tidak proporsional.

---

## 5. Rumus Break-Even & Risiko Biaya Tersembunyi

### Rumus Break-Even Bulanan
```
Volume_BEP = I_fixed / (ARPU_blended - Rata2_F_gw - Rata2_S_mb - Rata2_B_gb - O_ops - (ARPU_blended × R_rate))
```
> Karena nilai `I_fixed`, `S_mb`, `B_gb`, `O_ops`, dan `R_rate` aktual belum tersedia, titik impas (BEP) **tidak boleh dipastikan** sebelum pengukuran penggunaan riil pada fase beta/staging dan penawaran resmi vendor gateway.

### 4 Risiko Biaya yang Wajib Dipantau Sejak Awal
1. **Beban Storage & Egress Kuota Tinggi (`maxStorageMb`):** Paket `premium` lama memberi kuota `1.000 MB` per undangan. Pada harga baru **Rp89.000** (dan **Rp45.000** reseller), menyimpan foto/audio tak terkompresi hingga 1 GB × 1.000 undangan aktif berpotensi menghabiskan margin tahunan. Pertimbangkan kompresi otomatis + batas `maxStorageMb` yang realistis.
2. **Draft Gratis Tak Berbatas:** Tanpa batas ukuran file, rate-limit upload, dan kebijakan pembersihan draft terbengkalai yang tidak aktif berbulan-bulan, biaya storage akan menumpuk dari akun yang tidak pernah membayar.
3. **Renewal Rp29.000 pada Undangan Bertrafik Besar:** Jika undangan lama tetap menyimpan ratusan MB foto resolusi penuh, biaya penyimpanan + backup selama 12 bulan tambahan perlu dibandingkan langsung dengan pendapatan bersih renewal (`Rp29.000 - F_gw`).
4. **Refund & Chargeback pada Volume Tinggi:** Kegagalan publikasi pasca-bayar menimbulkan biaya ganda (biaya gateway transaksi masuk tidak selalu dikembalikan vendor + biaya transfer/refund + tenaga support).
