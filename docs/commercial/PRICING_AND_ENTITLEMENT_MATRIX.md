# Matriks Harga & Entitlement — KalaNikah

> **Sumber Aktual:** [`src/modules/billing/packages-catalog.ts`](../../src/modules/billing/packages-catalog.ts), [`src/modules/invitations/templates-catalog.ts`](../../src/modules/invitations/templates-catalog.ts), dan migrasi `022` / `024`.
> **Status:** Spesifikasi Target & Audit Perbedaan (belum diterapkan ke kode/database).

---

## 1. Perbandingan Katalog Paket: Aktual vs Target

| SKU (`code`) | Status Aktual (Kode / DB `022`) | Status Target (`OD-01`–`OD-07`) | Harga Aktual | Harga Target | Siklus / Masa Aktif Target |
|---|---|---|---:|---:|---|
| `free-draft` | Aktif | Dipertahankan (untuk akun & draft gratis) | Rp0 | **Rp0** | Tanpa batas untuk draft (kuota anti-spam teknis) |
| `standard` | Aktif | **Arsip legacy** (`is_active = false`, jangan dihapus) | Rp149.000 | — | Transaksi lama tetap memakai snapshot harga awal |
| `basic` | Belum ada | **SKU Baru** (pengganti `standard`) | — | **Rp49.000** | 12 bulan sejak publikasi pertama sukses |
| `premium` | Aktif | **Diperbarui** (hapus bundel `customDomain`, ubah harga) | Rp299.000 | **Rp89.000** | 12 bulan sejak publikasi pertama sukses |
| `renewal-12m` | Belum ada | **SKU Baru** (perpanjangan undangan) | — | **Rp29.000** | +12 bulan (masa tenggang 30 hari pasca-kedaluwarsa) |
| `addon-photobooth-wall` | Aktif | **Perlu Keputusan** (pertahankan / gabung / pensiunkan) | Rp99.000 | *TBD* | Belum ditetapkan di `OD-02` |
| `addon-custom-domain` | Aktif | **Dipisahkan & Diverifikasi Biaya** | Rp129.000/thn | *TBD* (terpisah) | Tahunan; biaya registrar pemilik tetap terpisah |
| *Reseller Basic Credit* | Belum ada | **Tarif Grosir / Kredit Prabayar** | — | **Rp25.000** / terbit | Kredit tidak kedaluwarsa selama akun mitra aktif |
| *Reseller Premium Credit* | Belum ada | **Tarif Grosir / Kredit Prabayar** | — | **Rp45.000** / terbit | Kredit tidak kedaluwarsa selama akun mitra aktif |
| *White-Label Service* | Belum ada | **SKU Mitra Terpisah** (`OD-07`) | — | *TBD* (tahunan) | Domain & identitas merek mitra, SLA aktivasi maks 2 hari kerja |

---

## 2. Katalog Template Aktual (6 Template)

Hasil audit [`src/modules/invitations/templates-catalog.ts:218-297`](../../src/modules/invitations/templates-catalog.ts):

| Key / Slug | Label UI | Tema | Kategori | Tier Aktual | Draft Gratis | Publish Basic | Publish Premium |
|---|---|---|---|---|:---:|:---:|:---:|
| `botanical-sage` | Botanical Sage | `sage` | botanical | `free` | Ya (preview) | **Ya** | **Ya** |
| `minimal-ivory` | Minimal Ivory | `ivory` | minimal | `free` | Ya (preview) | **Ya** | **Ya** |
| `rose-terracotta` | Rose Gold | `rose-gold` | editorial | `free` | Ya (preview) | **Ya** | **Ya** |
| `editorial-gold` | Editorial Gold | `gold` | editorial | `premium` | Ya (preview) | Tidak | **Ya** |
| `coastal-navy` | Coastal Navy | `navy` | minimal | `premium` | Ya (preview) | Tidak | **Ya** |
| `classic-burgundy` | Classic Burgundy | `burgundy` | classic | `premium` | Ya (preview) | Tidak | **Ya** |

> **Catatan:** Pergantian template di dalam tier yang sama (atau turun dari `premium` ke `free`) gratis selama masa aktif undangan berjalan. Jika undangan `Basic` memilih template `premium` di draft, sistem menahan publikasi secara non-destruktif (`PREMIUM_ENTITLEMENT_REQUIRED`) tanpa menghapus konfigurasi draft.

---

## 3. Matriks Flag Entitlement Aktual (`entitlementsSchema`)

Seluruh 13 flag di bawah ini benar-benar ada di `src/modules/billing/packages-catalog.ts:3-17`. Tidak ada fitur baru yang ditambahkan:

| Flag Entitlement | Draft Gratis (`free-draft`) | Aktual `standard` (Rp149k) | Target `basic` (Rp49k) | Aktual `premium` (Rp299k) | Target `premium` (Rp89k) | Catatan Audit |
|---|:---:|:---:|:---:|:---:|:---:|---|
| `canPublish` | `false` | `true` | **`true`** | `true` | **`true`** | Berlaku per `invitation_id` (12 bulan sejak publish sukses). |
| `backgroundMusic` | `true` | `true` | **`true`** | `true` | **`true`** | Sudah gratis di semua paket (migrasi `024`). |
| `premiumTemplates` | `false` | `false` | **`false`** | `true` | **`true`** | Membuka `editorial-gold`, `coastal-navy`, `classic-burgundy`. |
| `syncedLyrics` | `false` | `false` | **`false`** | `true` | **`true`** | Dicek di `evaluatePremiumPublishConflicts()`. |
| `miniGame` | `false` | `false` | **`false`** | `true` | **`true`** | Fitur `Catch the Love`; dicek saat publish & render publik. |
| `customDomain` | `false` | `false` | **`false`** | `true` | **`false`** | **Perubahan wajib (`OD-07`):** domain dibayar terpisah, tidak dibundel di `premium`. |
| `maxInvitations` | `1` | `1` | *Lepas dari batas draft* | `3` | *Lepas dari batas draft* | **Perubahan wajib (`OD-01`):** 1 akun bebas membuat banyak draft; bayar per undangan saat terbit. |
| `photoBooth` | `false` | `true` | **Perlu konfirmasi** | `true` | **Perlu konfirmasi** | Di kode lama sudah `true` di `standard` & `premium`, namun `OD-02` hanya menyebut "foto & galeri". |
| `photoWall` | `false` | `false` | **Perlu konfirmasi** | `true` | **Perlu konfirmasi** | Sebelumnya di `premium` (Rp299k) dan `addon-photobooth-wall` (Rp99k). |
| `whatsappBlast` | `false` | `false` | **Perlu konfirmasi** | `true` | **Perlu konfirmasi** | Sebelumnya hanya di `premium` (Rp299k). Perlu keputusan biaya/batas kirim WA. |
| `removeBranding` | `false` | `false` | **Perlu konfirmasi** | `true` | **Perlu konfirmasi** | Sebelumnya di `premium` (Rp299k). Selaraskan dengan kebijakan branding subdomain & white-label (`OD-07`). |
| `maxGuests` | `25` | `300` | **Perlu konfirmasi** | `1500` | **Perlu konfirmasi** | Sesuaikan kuota tamu agar seimbang dengan harga Rp49k/Rp89k dan biaya database/egress. |
| `maxStorageMb` | `25` | `200` | **Perlu konfirmasi** | `1000` | **Perlu konfirmasi** | **Risiko biaya:** 1.000 MB per undangan pada harga Rp89k berpotensi mahal jika tanpa kompresi/batas wajar. |

---

## 4. Fitur Inti yang Termasuk Tanpa Flag Khusus

Fitur berikut sudah ada di engine undangan dan tersedia pada `Basic` maupun `Premium` (sesuai `OD-02`):
- Pembuatan akun, editor visual draft, dan pratinjau penuh (*preview*).
- Pengisian informasi mempelai, orang tua, jadwal/peta acara, dan kutipan/penutup.
- Upload foto & galeri (tunduk pada validasi MIME, ukuran file, dan optimasi gambar).
- Formulir RSVP & ucapan tamu.
- Subdomain / URL publik KalaNikah (`/i/[slug]`).
- Edit konten dan publikasi ulang perubahan selama masa aktif 12 bulan.

---

## 5. Preservasi Transaksi Legacy & Versioning Harga

1. **Jangan menghapus `code = 'standard'` atau mengubah baris `orders` historis.** Tabel `orders` sudah menyimpan snapshot `package_code`, `package_name`, `amount_idr`, `discount_idr`, dan `final_amount_idr`.
2. **Nonaktifkan `standard` secara halus (`is_active = false`)** setelah `basic` (Rp49.000) aktif agar pesanan baru hanya melihat paket resmi.
3. **Tambahkan pencatatan versi harga** (opsional kolom `price_version` atau tabel `package_versions` di Phase B) sehingga setiap perubahan harga di masa depan tidak menimpa jejak audit historis.
4. **Satu sumber konfigurasi katalog:** sinkronkan fallback `DEFAULT_PACKAGES` dengan seed database agar saat DB sedang tidak tersedia pun, harga tidak kembali ke angka lama `149000` / `299000`.
