# Audit Komprehensif Produk, Harga, Bisnis & Kompetitif — KalaNikah

**Tanggal Audit:** 31 Desember 2026  
**Mode:** Audit Read-Only & Riset Pasar (tanpa perubahan kode, database, harga, konfigurasi, maupun sistem bisnis)  
**Cakupan Bukti:** Source code, skema & 48 file migrasi SQL (`004`–`051`), API routes, modul billing/reseller/guest/template, audit aset `REPOSITORY-SIZE-AND-ASSET-AUDIT.md`, dan riset publik 12 kompetitor aktif Indonesia per `2026-12-31`.  
**Catatan Keterbatasan Lingkungan:** Workspace tidak memiliki `.env.local` atau koneksi ke database Supabase produksi aktif. Oleh karena itu, seluruh data harga, paket, dan kebijakan internal dalam laporan ini diverifikasi dari **source code dan file migrasi SQL**, dan **status baris aktual di database produksi ditandai sebagai belum diverifikasi secara langsung**.

### Legenda Status Implementasi
- **[1] Diimplementasikan & Berfungsi:** Logika frontend, API, skema, dan guard backend tersedia secara utuh di repository.
- **[2] Ada di Kode, Belum Berfungsi Penuh / Di-defer / Dinonaktifkan:** Terdapat kode, kolom DB, atau flag yang belum terhubung end-to-end, dikunci env default, atau mengembalikan `403`/`410`.
- **[3] Rencana / Flag / UI Saja / Tidak Ada:** Hanya tercantum sebagai tipe/flag tanpa implementasi runtime, atau belum tersedia sama sekali.

---

## 1. Executive Summary

KalaNikah memiliki fondasi teknis, estetika desain, dan diferensiasi produk yang **sangat kuat dibandingkan rata-rata pemain di segmen harga Rp49.000–Rp125.000 di Indonesia**. Arsitektur `InvitationDocumentV1` yang terstandar, 15 template editorial yang terkurasi dengan *semver pinning*, musik + **lirik tersinkronisasi (LRC)**, **mini game Catch the Love + leaderboard**, **add-on PhotoBooth + PhotoWall** terintegrasi, **integrasi Midtrans Snap + rekonsiliasi read-only**, serta **sistem tautan isi data klien & serah terima (`/share/edit/[token]`)** adalah keunggulan yang tidak dimiliki sebagian besar kompetitor di kisaran harga yang sama.

Namun, audit menemukan **kesenjangan kritis pada sisi monetisasi, paritas fitur inti pasar Indonesia, dan kesiapan operasional B2B**:

1. **Harga Personal terlalu rendah relatif terhadap value & pasar:** Paket Personal tunggal **Rp49.000 / 12 bulan** (unlimited tamu, semua 15 template, musik + lirik, mini game, 200 MB storage) berada di bawah *Datengdong* (Rp59k–Rp99k/thn), *Inveet.id* (Rp79k–Rp249k), *SatuMomen* (Rp79k untuk 7 hari s.d. Rp599k/thn), dan *WithYou.id* (Rp168k/thn). KalaNikah juga **menghentikan penjualan Remove Branding & Custom Domain**, menghilangkan dua sumber margin terbesar yang sukses dimonetisasi kompetitor.
2. **Anomali harga & asimetri penegakan aturan (enforcement):**
   - `BILLING_ENFORCEMENT` (`entitlements.ts:46-49`) dan `PUBLICATION_EXPIRY_ENFORCED` (`publication-lifecycle.ts:39`) sama-sama **default `false`** untuk akun Personal, sedangkan akun Reseller **selalu ditegakkan ketat** (6 bulan, 0 hari grace) di `supabase-repository.ts:143-158` dan `photobooth/submit/route.ts:167-177`.
   - Add-on **Bundle PhotoBooth + PhotoWall Reseller** berbiaya **2 poin** (tanpa diskon bundel): pada paket `poin-5` (Rp25.000/poin), biaya modal reseller menjadi **Rp50.000**, lebih mahal **Rp5.000** dibandingkan harga **ritel Personal Rp45.000**.
3. **Kesenjangan fitur yang sudah menjadi standar kompetitor:** Tidak adanya **Video Galeri / Embed Video**, **Live Streaming**, **QR Code Check-in (scanner)** (kolom `qr_token` sudah ada di DB tetapi belum ada UI/generator), dan **WhatsApp Blast otomatis** (hanya flag `whatsappBlast: false` dan tombol manual `wa.me`).
4. **Fitur B2B Reseller yang kuat namun setengah terkunci:** Tautan delegasi klien & aktivasi mandiri reseller via pembelian poin sudah sangat matang, tetapi **CRM pelanggan (`/api/business/customers`), pencatatan order/margin (`/api/business/orders`), dan custom domain (`/api/business/domains`) mengembalikan `403 DEFERRED`** meski modul CRUD-nya ada di `supabase-reseller.ts`. Selain itu, reseller standar **belum mendapatkan opsi white-label penuh** (`hidePlatformBadge` terkunci untuk `tenantType === "whitelabel"`).
5. **Bug teknis aset audio:** Berdasarkan `docs/audit/REPOSITORY-SIZE-AND-ASSET-AUDIT.md`, `public/audio/wedding.mp3` dan `wedding2.mp3` sebenarnya berkodek **AAC dalam kontainer MP4/M4A** yang diberi ekstensi `.mp3`, berisiko gagal putar pada WebView ketat (mis. in-app browser WhatsApp/Instagram).

**Arah strategis utama:** Pertahankan posisi *design-led interactive wedding platform*, tutup celah operasional P0 (`enforcement`, harga bundel reseller, format audio), luncurkan fitur paritas bernilai tinggi (QR Check-in, Video Embed, Live Streaming, CRM reseller), dan restrukturisasi monetisasi Personal & Reseller (tiering/add-on Remove Branding, Custom Domain, dan White-Label Reseller) agar ARPU dan margin bisnis lebih sehat.

---

## 2. Kondisi Aktual KalaNikah

| Dimensi | Kondisi Aktual (Berbasis Bukti Repo) | Status |
|---|---|---|
| Stack & Arsitektur | Next.js App Router + React + TypeScript + Supabase (Auth, Postgres, Storage) + Midtrans Snap | [1] |
| Skema Dokumen | `InvitationDocumentV1` tervalidasi Zod (`src/modules/invitations/schema.ts`), pemisahan `draft_revision_id` vs `published_revision_id` | [1] |
| Multi-tenant & Keamanan | `workspaces` (`personal`, `reseller`, `whitelabel`), RLS + service-role server routes, rate limiting, SHA-256 hashed share tokens | [1] |
| Katalog Template | 15 template aktif + 4 snapshot v1 terarsip (`src/templates/registry.ts`) dengan dukungan *semver pinning* | [1] |
| Pembayaran & Rekonsiliasi | Midtrans Snap + verifikasi signature SHA-512 & HMAC fallback, idempotency `order_events`, dan audit rekonsiliasi read-only | [1] |
| Enforcement Billing & Expiry Personal | `BILLING_ENFORCEMENT` & `PUBLICATION_EXPIRY_ENFORCED` default `false` (harus diset `strict`/`true`/`1` di env produksi) | [2] |
| Enforcement Expiry Reseller | **Selalu aktif** (6 bulan penuh, 0 hari grace period) tanpa tergantung env flag | [1] |
| Kebersihan Repository | Total working tree `318,67 MiB` (89% berupa artefak QA/ZIP/gambar mentah tak terpakai); `public/` `35,88 MiB`; 2 file `.mp3` sebenarnya AAC/M4A | [2] |
| Fitur Produk yang Di-defer / Dinonaktifkan | Custom Domain Personal (`050`), Custom Domain Reseller (`403`), CRM Pelanggan & Order/Margin Reseller (`403`), Remove Branding baru (legacy only), WhatsApp Blast (flag only), QR Code Check-in (DB `qr_token` only) | [2]/[3] |

---

## 3. Inventarisasi Seluruh Fitur

Ringkasan inventaris lengkap tersedia di lampiran **`docs/audit/feature-inventory.csv`**. Berikut sorotan utama per kelompok (A–F):

### A. Informasi Pernikahan
- **Profil mempelai, orang tua, Instagram & monogram:** [1] Lengkap (`schema.ts:67-86`).
- **Jadwal acara (Akad, Resepsi, multi-sesi hingga 6 acara):** [1] Tanggal ISO, jam, venue, alamat, timezone IANA, tombol `.ics` kalender (`src/lib/calendar.ts`).
- **Lokasi & peta:** [1] Tautan Google Maps eksternal (belum ada interactive map embed).
- **Countdown, Cerita Pasangan (maks 12 item), Kutipan/Ayat Suci (mendukung RTL Arab), Pesan Penutup:** [1] Tersedia di seluruh 15 template.
- **Keterbatasan:** Belum ada **section Live Streaming**, belum ada **slot foto per item Kisah Cinta**, serta belum ada section khusus **Dresscode / Turut Mengundang terstruktur** (hanya dapat dibuat manual lewat *Custom Section*).

### B. Konten Visual & Audio
- **Cover personal, Galeri foto (maks 24 foto, 3 layout: grid/masonry/carousel), Floating Bar Nav:** [1] Lengkap dan konsisten.
- **Custom Section & Layout Composer (`schema.ts:438-580`):** [1] **Sangat unggul** — mendukung teks, gambar, tombol, divider, shape, ikon, ornamen, dan grouping (maks 40 elemen/section, 20 `savedCompositions`).
- **Kustomisasi tipografi, warna, layout variant & ganti template tanpa kehilangan konten:** [1] Sangat matang.
- **Musik latar (library & unggah MP3 sendiri) + Lirik lagu tersinkronisasi (LRC):** [1] Tersedia gratis di semua paket aktif (migrasi `044`/`045`). Catatan: hanya 1 contoh file LRC bawaan (`wedding3.lrc`); dan `wedding.mp3` serta `wedding2.mp3` bermasalah format kontainer (AAC-in-M4A berekstensi `.mp3`).
- **Video / Galeri Video:** **[3] Tidak ada sama sekali** (0 referensi di `schema.ts` dan 0 di seluruh `src/templates/*`).

### C. Interaksi Tamu
- **RSVP multi-sesi + deadline + companion allowance + deduplikasi `guest_link_id`:** [1] Sangat solid (`app/api/rsvp/route.ts`).
- **Ucapan & Doa (`wishes`):** [1] Mendukung pin/approve/hide; default `WISH_APPROVAL_REQUIRED = false` (tampil langsung).
- **Amplop Digital:** [1] Rekening bank & e-wallet mempelai pria/wanita (maks 16 metode). *Catatan:* belum ada field khusus alamat kirim kado fisik terstruktur.
- **Manajemen Tamu Terpadu & Link Personal:** [1] **Unlimited tamu** di semua paket aktif; impor/ekspor CSV (UTF-8 BOM, delimiter `;` ramah Excel Indonesia, anti formula-injection di `src/modules/guests/csv.ts`); kategori & sisi mempelai; statistik open-rate.
- **Berbagi WhatsApp Manual (`wa.me`):** [1] Normalisasi nomor Indonesia otomatis, tetapi **bukan blast otomatis**.
- **WhatsApp Blast Otomatis:** **[3]** Hanya boolean `whatsappBlast: false` di `packages-catalog.ts:10`, tanpa gateway/backend.
- **Check-in Tamu di Lokasi:** **[2]** Kolom `attended_at` dan tampilan status check-in ada (`GuestDetailDrawer.tsx:274`), namun **belum ada QR Code generator maupun UI kamera scanner** meski kolom `qr_token` sudah disiapkan di `supabase/migrations/047_unified_guest_management.sql:125`.

### D. Hiburan (Diferensiator Kuat)
- **Mini Game *Catch the Love* + Leaderboard Top 50:** [1] Gratis di semua paket aktif (`app/api/game-scores/route.ts`), lengkap dengan validasi skor anti-cheat server-side.
- **PhotoBooth Tamu Digital:** [1] Add-on berbayar (Personal Rp29.000 / Reseller 1 poin). Kuota **terpisah** 300 foto / 250 MB / maks 2 MB JPEG dengan pembersihan otomatis file storage yang ditolak (`app/api/photobooth/submit/route.ts`).
- **PhotoWall Layar Langsung:** [1] Add-on berbayar (Personal Rp25.000, Bundle Rp45.000 / Reseller 1 poin per add-on). Menampilkan foto dari PhotoBooth yang sama tanpa menambah beban kuota.

### E. Publikasi & Akses
- **URL publik `/i/[slug]` + redirect otomatis slug lama (`slug_redirects`):** [1].
- **Edit setelah publikasi & ganti template:** [1] Gratis tanpa biaya ulang; perubahan tersimpan di draft terpisah sampai diterbitkan ulang.
- **Custom Domain Personal (`addon-custom-domain` Rp129k/thn):** **[2]** Dinonaktifkan di kode dan migrasi `050`.
- **Custom Domain Reseller:** **[2]** Endpoint `/api/business/domains` mengembalikan `403 DEFERRED`.
- **Masa Aktif & Renewal:** [1]/[2] Personal 12 bulan (+30 hari grace) & perpanjangan Rp29.000/12 bln; Reseller 6 bulan (0 hari grace) & aktivasi ulang 1 poin/6 bln. *Catatan:* enforcement Personal bergantung pada env `PUBLICATION_EXPIRY_ENFORCED` (default `false`).

### F. Operasional, Platform & Pembayaran
- **Dashboard Personal multi-draft & Analitik undangan:** [1] Total tamu, open rate, kategori, sisi, RSVP, ucapan, foto, rundown (`app/api/dashboard/invitations/[id]/analytics/route.ts`).
- **Rundown Acara:** [1] Manajemen jadwal panitia internal (`rundown_items`).
- **Midtrans Snap + Webhook + Rekonsiliasi Read-Only:** [1] Sangat matang (`midtrans.ts`, `webhook.ts`, `supabase-billing.ts`, `reconciliation.ts`). Memverifikasi signature, idempotency, menolak underpayment, mencatat overpayment.
- **Link Isi Data Klien & Serah Terima (`/share/edit/[token]`):** [1] **Sangat unggul** — scoped permissions (`content`, `media`, `guests_*`, `rsvp_read`, `message_edit`, `wishes_moderate`, `photos_moderate`), mode kedaluwarsa `fixed` atau `event_plus_30`, status serah terima `client_submitted_at`, dan menyembunyikan harga/saldo poin reseller.
- **CRM Pelanggan & Order/Margin Reseller:** **[2]** CRUD lengkap ada di `supabase-reseller.ts`, tetapi route `/api/business/customers` & `/api/business/orders` mengembalikan `403 DEFERRED`.
- **Remove Branding (`Made with KalaNikah`):** **[2]** Tidak dijual untuk pembeli baru (hanya bertahan bagi pemilik entitlement legacy `premium` Rp89.000).
- **Coachmark / Product Tour:** **[3]** Sengaja dihapus agar alur aplikasi bersih tanpa overlay sesuai permintaan sebelumnya.

---

## 4. Audit 15 Template Aktif

Seluruh **15 template aktif** terdaftar di `src/templates/registry.ts` (ditambah **4 snapshot v1 terarsip**: `botanical-sage@1.0.0`, `classic-burgundy@1.0.0`, `rose-terracotta@1.0.0`, `classic-signature@1.0.0` untuk undangan yang ter-pin).

| # | Slug Template | Versi Aktif | Nama & Karakter Desain | Tema & Tipografi | Motif / Divider / Motion | Komponen Khusus | Keterbatasan Utama | Status |
|---:|---|---|---|---|---|---|---|---|
| 1 | `botanical-sage` | v2.0.0 (`botanical-sage-v2`) | Botanical Sage (`botanical`) | Sage · Cormorant Garamond + Plus Jakarta Sans | `leaf-arch` / `botanical` / `flowing` | `*Motion.tsx` + v1 archive | 4 JPEG Q=100 (`4,06 MiB` total folder) | [1] |
| 2 | `editorial-gold` | v1.0.0 | Editorial Gold (`editorial`) | Gold · Bodoni Moda + DM Sans | `hairline-museum` / `gradient-hairline` / `editorial` | `*Motion.tsx` | Tanpa video section | [1] |
| 3 | `minimal-ivory` | v1.0.0 | Minimal Ivory (`modern`/`minimal`) | Ivory · Cormorant Garamond + DM Sans | `architectural-grid` / `botanical` / `crisp` | Suite standar | Tanpa video section | [1] |
| 4 | `rose-terracotta` | v2.0.0 (`rose-terracotta-v2`) | Rose Terracotta (`romantic`/`editorial`) | Terracotta · EB Garamond + Lora | `warm-frame` / `pressed-sprig` / `tender` | `*Motion.tsx` + v1 archive | 2 JPEG Q=100 (`2,38 MiB` total folder) | [1] |
| 5 | `coastal-navy` | v1.0.0 | Coastal Navy (`gala`/`classic`) | Navy · Cormorant Garamond + DM Sans | `gala-rule` / `accent-bar` / `poised` | Suite standar | Tanpa video section | [1] |
| 6 | `classic-burgundy` | v2.0.0 (`classic-burgundy-v2`) | Balai Keraton (`luxury`/`classic`) | Burgundy · Playfair Display + Source Serif 4 | `royal-double` / `double-rule` / `stately` | `*Motion.tsx` + v1 archive | Aset `pendopo-arch.jpg` 216 KB | [1] |
| 7 | `classic-signature` | v2.0.0 (`classic-signature-v2`) | Classic Signature (`signature`/`classic`) | Gold · Bodoni Moda + Source Serif 4 | `engraved-stationery` / `engraved-flourish` / `signature` | `*Motion.tsx` + GSAP + v1 archive | Satu-satunya yg impor GSAP | [1] |
| 8 | `the-heritage` | v1.0.0 | The Heritage (`heritage`/`classic`) | Ivory · Cinzel + Libre Baskerville | `engraved-stationery` / `engraved-flourish` / `heritage` | `*Motion.tsx` | Tanpa video section | [1] |
| 9 | `the-magazine` | v1.0.0 | The Magazine (`magazine`/`editorial`) | Ivory · Bodoni Moda + Plus Jakarta Sans | `editorial-masthead` / `masthead-rule` / `magazine` | `*Motion.tsx` | Tanpa video section | [1] |
| 10 | `the-garden` | v1.0.0 | The Garden (`garden`/`botanical`) | Forest · Fraunces + Source Serif 4 | `herbarium-specimen` / `pressed-sprig` / `garden` | Suite standar | Tanpa video section | [1] |
| 11 | `the-riviera` | v1.0.0 | The Riviera (`riviera`/`editorial`) | Sapphire · Italiana + Outfit | `amalfi-postcard` / `majolica-wave` / `riviera` | Suite standar | `riviera-amalfi-villa.webp` 221 KB | [1] |
| 12 | `the-letter` | v1.0.0 | The Letter (`letter`/`classic`) | Rose-gold · Gilda Display + EB Garamond | `love-letter` / `ink-heart` / `letter` | Suite standar | `postmark-ring.webp` 197 KB (480px) | [1] |
| 13 | `the-atelier` | v1.0.0 | The Atelier (`atelier`/`editorial`) | Ivory · Syne + Bricolage Grotesque | `contemporary-exhibition` / `exhibition-rule` / `atelier` | Suite standar | `atelier-ink-brush.webp` 182 KB | [1] |
| 14 | `the-noir` | v1.0.0 | The Noir (`noir`/`editorial`) | Charcoal · Instrument Serif + Manrope | `cinema-frame` / `film-rule` / `noir` | Suite standar + 3 ref custom | Tanpa video section | [1] |
| 15 | `the-celebration` | v1.0.0 | The Celebration (`celebration`/`editorial`) | Ivory · Unbounded + Chivo | `party-poster` / `perforated-rule` / `celebration` | Suite standar | Tanpa video section | [1] |

### Verifikasi Konsistensi Fitur Antar-Template
- **Konsisten di seluruh 15 template:** Seluruh template menggunakan layer bersama `src/templates/shared/` dan `src/templates/components/` sehingga **`lyricsRail`, `catch_the_love`, `photoBooth`, `digital_gift`, `rsvp`, `wishes`, `story`, `gallery`, `countdown`, `FloatingBarNav`, dan `custom` section didukung secara seragam**.
- **Tidak tersedia di seluruh 15 template:** **`video`** (`0` dukungan di semua template dan skema).
- **Catatan katalog demo (`templates-catalog.ts`):** Beberapa preview demo mengatur `lyricsRail: false` secara eksplisit di seed preview; ini bukan keterbatasan runtime template, melainkan konfigurasi contoh.
- **Catatan kualitas & ukuran pasar:** Dari sisi **kualitas kurasi desain & konsistensi tipografi**, 15 template KalaNikah sangat menonjol. Namun dari sisi **volume & keragaman budaya lokal** (mis. adat Jawa, Sunda, Minang, Bali, Batak, Melayu, Chinese), 15 template kalah jauh secara jumlah dibanding *SatuMomen* atau *Indoinvite* (ratusan tema) maupun spesialis adat seperti *Punakawan Digital*.

---

## 5. Audit Sistem Personal (Perjalanan 16 Tahap + Skor UX)

| # | Tahap Perjalanan | Skor UX (1–10) | Evaluasi & Alasan |
|---:|---|---:|---|
| 1 | Mengunjungi website (`/`) | **8,5** | Positioning visual editorial kuat, pesan "coba gratis, bayar saat terbit" jelas, tanpa noise pop-up. Kekurangan: belum ada demo video singkat atau social proof/testimoni nyata. |
| 2 | Memilih template (`/templates`) | **8,5** | 15 template kurasi berkualitas tinggi dengan pratinjau langsung. Kekurangan: tidak ada kategori adat Nusantara. |
| 3 | Registrasi / login | **8,0** | Mendukung routing `?template=` & post-auth redirect, sehingga konteks pilihan template tidak hilang. |
| 4 | Membuat undangan | **8,5** | Draft gratis tanpa batas praktis (`checkCanCreateInvitation` deprecated). Tidak langsung memaksa bayar di depan. |
| 5 | Mengisi data (`Isi`) | **8,0** | Terstruktur rapi, autosave otomatis, namun bagi pengguna awam form multi-section terasa cukup panjang bila ingin serba cepat. |
| 6 | Mengunggah foto (`Foto`) | **8,0** | Kuota jelas (25 MB draft → 200 MB setelah bayar), validasi server-side baik. Kekurangan: belum ada kompresi/warning cerdas otomatis sebelum menyentuh batas draft 25 MB bila foto HP berukuran besar. |
| 7 | Personalisasi (gaya, font, musik, lirik) | **8,5** | Sangat fleksibel (layout variant, warna, font, custom section, player musik + LRC). Kekurangan: LRC hanya ada 1 contoh bawaan sehingga pengguna awam kesulitan membuat lirik sinkron untuk MP3 sendiri. |
| 8 | Menambahkan fitur tambahan (add-on) | **8,0** | Add-on PhotoBooth/PhotoWall/Bundle dijelaskan jelas dan bisa digabung satu checkout dengan Paket Personal (`addonPackageCodes`). |
| 9 | Pratinjau (`Lihat`) | **9,0** | Pratinjau real-time tampilan tamu sebelum membayar; draft aman tidak terlihat publik sampai `Terbitkan`. |
| 10 | Memilih paket (`/pricing` & `PublishConfirmationClient`) | **9,0** | **Sangat jernih** setelah penyederhanaan "Arah A" (hanya 1 Paket Personal Rp49.000, tanpa kebingungan Basic vs Premium). Transparan tentang label halus KalaNikah. |
| 11 | Pembayaran (Midtrans Snap) | **8,5** | Reuse order pending 20 jam, verifikasi webhook SHA-512, sinkronisasi status manual tersedia. Catatan: tanpa `.env` produksi, konfigurasi channel aktif (QRIS/VA/e-wallet) di akun merchant Midtrans perlu dicek ulang. |
| 12 | Publikasi (`Terbitkan`) | **9,0** | Readiness checklist jelas (schema, slug, mempelai, cover, tanggal, minimal 1 acara). **Plus besar:** masa aktif 12 bulan baru berjalan saat **publikasi pertama**, bukan saat bayar! |
| 13 | Mengelola undangan setelah terbit | **8,0** | Analitik, tamu, RSVP, ucapan, foto, dan rundown terpusat. Kekurangan: tidak ada QR Check-in scanner atau WA Blast. |
| 14 | Mengedit undangan setelah terbit | **9,0** | Bebas edit konten, foto, musik, bahkan **ganti template** tanpa biaya ulang dan tanpa merusak tampilan live sebelum diterbitkan ulang. |
| 15 | Memperpanjang masa aktif | **7,5** | Skema `renewal-12m` Rp29.000 sudah jelas, namun di sisi kode `PUBLICATION_EXPIRY_ENFORCED` default `false` — bila lupa diaktifkan di prod, pengguna mungkin tidak melihat urgensi perpanjangan. |
| 16 | Mengelola tamu (`/guests`) | **8,5** | Impor/ekspor CSV ramah Excel Indonesia, link personal, companion allowance, dan `wa.me` manual sangat baik. Nilai akan naik ke 9,5 bila ada QR Check-in & WA Blast opsional. |

**Rata-rata Skor UX Personal:** **8,4 / 10** — alur inti (coba gratis → edit → bayar → terbit → edit ulang bebas) sudah sangat matang dan jauh di atas rata-rata pembuat undangan lokal yang masih mengunci edit atau memaksa bayar sebelum pratinjau.

**Jawaban Pertanyaan Evaluasi Alur Personal:**
- *Terlalu panjang?* Tidak untuk alur publikasi, hanya cukup padat pada opsi personalisasi lanjutan bagi pemula.
- *Pengisian data berulang?* Minim karena seluruh section membaca satu sumber kebenaran (`InvitationDocumentV1`).
- *Paham gratis vs berbayar?* Ya — penyederhanaan 1 Paket Personal Rp49.000 + add-on opsional sangat mudah dipahami.
- *Bisa coba sebelum membayar?* Ya, seluruh 15 template dan fitur standar bisa dicoba di draft tanpa batas waktu.
- *Kapan pembayaran muncul?* Di waktu yang tepat: saat pengguna siap menekan `Terbitkan`.
- *Bebas edit & ganti template setelah bayar?* Ya, gratis penuh tanpa kehilangan data tamu/RSVP.
- *Ketidakkonsistenan kecil yang ditemukan:* `packages-catalog.ts` masih mencatat `maxInvitations: 1` pada `free-draft`, sedangkan copy `app/pricing/page.tsx:85` menulis *"Buat banyak draft undangan gratis"* (secara runtime tidak diblokir karena `checkCanCreateInvitation` deprecated, tetapi metadata katalog perlu diselaraskan).

---

## 6. Audit Harga dan Paket Personal

> **Catatan Sumber:** Seluruh angka di bawah diverifikasi dari `src/modules/billing/packages-catalog.ts`, `app/pricing/page.tsx`, dan migrasi `036`, `037`, `045`, `050`. Harga aktual di tabel `public.packages` produksi **belum diverifikasi langsung**.

| Produk | Kode DB | Harga (IDR) | Masa Aktif | Kapasitas | Benefit Utama | Status |
|---|---|---:|---|---|---|---|
| Draft gratis | `free-draft` | **Rp0** | Tak terbatas (draft) | 25 MB media; tak bisa terbit | Coba semua 15 template, musik, lirik, mini game, pratinjau tamu | [1] Aktif |
| Personal Basic *(Paket Personal tunggal)* | `basic` | **Rp49.000** | 12 bulan sejak terbit (+30 hari grace) | Unlimited tamu; **200 MB media** | Terbit publik, 15 template, musik & lirik, mini game, bebas edit & ganti desain; **label halus KalaNikah** | [1] Aktif |
| Personal Premium | `premium` | Rp89.000 *(legacy)* | 12 bulan | 1.000 MB media; `removeBranding: true` | **Diarsipkan** oleh migrasi `045` & `HIDDEN_CUSTOMER_PACKAGE_CODES` | [2] Legacy saja |
| Standard | `standard` | Rp149.000 *(legacy)* | One-time | 300 tamu; `photoBooth: true` | Digantikan oleh Paket Personal + add-on | [2] Legacy saja |
| PhotoBooth | `addon-photobooth` | **Rp29.000** | Ikut masa aktif undangan | Kuota terpisah: **300 foto / 250 MB / 2 MB JPEG** | Kamera/upload foto tamu di lokasi acara + moderasi | [1] Aktif |
| PhotoWall | `addon-photowall` | **Rp25.000** | Ikut masa aktif undangan | Pakai foto PhotoBooth (0 kuota ekstra) | Layar slideshow langsung di lokasi acara | [1] Aktif |
| Bundle (PhotoBooth + PhotoWall) | `addon-photobooth-bundle` | **Rp45.000** *(normal Rp54.000)* | Ikut masa aktif undangan | Kuota terpisah: **300 foto / 250 MB / 2 MB JPEG** | Hemat Rp9.000 dibanding beli satuan | [1] Aktif |
| Bundle Lama | `addon-photobooth-wall` | Rp99.000 *(legacy)* | — | — | Diarsipkan | [2] Legacy saja |
| Renewal | `renewal-12m` | **Rp29.000** | +12 bulan (+30 hari grace) | Sama dengan paket aktif | Perpanjangan masa aktif undangan yang sudah pernah terbit | [1] Aktif |
| Custom Domain | `addon-custom-domain` | Rp129.000 / thn *(nonaktif)* | 12 bulan | — | Dinonaktifkan di kode (`isActive: false`) & migrasi `050` | [2] Dinonaktifkan |

**Audit Integritas Pembayaran & Webhook:**
- Verifikasi signature Midtrans (SHA-512) + fallback HMAC-SHA256 dengan `timingSafeEqual` [1].
- Validasi nominal (`event.amountIdr < expectedAmount` ditolak 400; overpayment dicatat audit log) [1].
- Pencegahan duplikasi via `order_events` (`23505`), reuse pending order 20 jam, larangan membeli bundel + satuan bersamaan [1].
- Transisi status satu arah (`pending → paid/failed/expired → refunded`) dan tool rekonsiliasi read-only admin [1].
- **Titik rawan konfigurasi:** Pastikan `BILLING_ENFORCEMENT=strict` dan `PUBLICATION_EXPIRY_ENFORCED=strict` aktif di server produksi, karena default di kode keduanya **`false`**.

---

## 7. Audit Sistem Reseller

### Alur Aktivasi & Operasional
- **Aktivasi Mandiri via Pembelian Poin (`src/modules/reseller/points.ts:589-837`):** [1] Pengguna tidak perlu menunggu persetujuan admin. Membeli paket poin dari workspace Personal secara otomatis membuat workspace `tenant_type = 'reseller'` terdedikasi begitu webhook Midtrans terverifikasi (`POST /api/business/onboarding` lama sudah mengembalikan `410 Gone`).
  - *Temuan stale copy:* Fungsi lama `activateResellerProfile` di `src/modules/reseller/supabase-reseller.ts:393-413` masih mengembalikan pesan *"Aktivasi reseller mandiri dinonaktifkan. Ajukan pendaftaran untuk ditinjau admin."* — sebaiknya dibersihkan.
- **Sistem Saldo & Ledger Poin:** [1] Berbasis RPC atomik (`reseller_point_grant`, `reseller_point_deduct_adjustment`, reservasi → konsumsi/rilis) dengan `idempotency_key` dan deteksi drift via `/api/platform-admin/reconciliation`.
- **Masa Berlaku Poin vs Masa Berlaku Undangan:**
  - **Saldo poin reseller TIDAK memiliki tanggal kedaluwarsa** (aktif selamanya sampai dipakai).
  - **Undangan yang diterbitkan dengan poin aktif selama 6 bulan penuh dengan 0 hari grace period** (berbeda dengan Personal yang 12 bulan + 30 hari grace). Data tamu, RSVP, dan ucapan tetap tersimpan aman untuk diaktifkan ulang dengan 1 poin.
- **Link Isi Data & Serah Terima Klien (`/share/edit/[token]`):** [1] Salah satu fitur terbaik KalaNikah: token di-hash SHA-256, mendukung pembatasan scope granular (`content`, `media`, `guests_*`, `rsvp_read`, `message_edit`, `wishes_moderate`, `photos_moderate`), masa aktif `fixed` atau `event_plus_30`, tombol serah terima `Selesai & Serahkan` (`client_submitted_at`), dan **tidak pernah membocorkan saldo poin maupun harga modal**.
- **Fitur yang Masih Terkunci / Di-defer:**
  - `GET/POST/PATCH /api/business/customers` → **`403 DEFERRED`** (CRM pelanggan) [2].
  - `GET/POST/PATCH /api/business/orders` → **`403 DEFERRED`** (pencatatan harga jual & margin otomatis) [2].
  - `GET/POST/PATCH/DELETE /api/business/domains` → **`403 DEFERRED`** (custom domain reseller) [2].
  - **White-label / Remove Branding:** `hidePlatformBadge` di `supabase-reseller.ts:1091-1092` **hanya aktif untuk `tenantType === "whitelabel"`**, bukan reseller standar yang mendaftar mandiri lewat `/business/onboarding`.

---

## 8. Audit Harga Reseller & Simulasi Margin

### Paket Poin Prabayar (`supabase/migrations/038_seed_reseller_point_packages.sql`)
- `poin-5` (*Paket Pemula*): 5 poin = **Rp125.000** (**Rp25.000 / poin**)
- `poin-10` (*Paket Berkembang*): 10 poin = **Rp220.000** (**Rp22.000 / poin**, hemat 12%)
- `poin-25` (*Paket Studio*): 25 poin = **Rp475.000** (**Rp19.000 / poin**, hemat 24%)
- `poin-50` (*Paket Agensi*): 50 poin = **Rp800.000** (**Rp16.000 / poin**, hemat 36%)
- **Entitlemen standar undangan reseller:** Unlimited tamu, 500 MB media, semua 15 template, musik & lirik, mini game, `removeBranding: false`, `customDomain: false`.
- **Biaya Add-on Reseller (`migration 037`):** PhotoBooth = **1 poin**, PhotoWall = **1 poin**, Bundle PhotoBooth + PhotoWall = **2 poin** (**TIDAK ada diskon bundel**!).

### Simulasi Margin Kotor Reseller
> *Seluruh perhitungan berikut adalah **margin kotor** (sebelum biaya marketing, operasional, layanan pelanggan, pajak, dan biaya gateway Midtrans).* Lengkapnya tersedia di **`docs/audit/reseller-margin-simulation.csv`**.

| Paket Poin | Modal / Poin | Jual Rp75.000 | Jual Rp99.000 | Jual Rp125.000 | Total Laba Kotor (Full Paket @Rp99k) |
|---|---:|---:|---:|---:|---:|
| `poin-5` (5 undangan · Rp125k) | Rp25.000 | Rp50.000 (**66,7%**) | Rp74.000 (**74,7%**) | Rp100.000 (**80,0%**) | **Rp370.000** (omzet Rp495k) |
| `poin-10` (10 undangan · Rp220k) | Rp22.000 | Rp53.000 (**70,7%**) | Rp77.000 (**77,8%**) | Rp103.000 (**82,4%**) | **Rp770.000** (omzet Rp990k) |
| `poin-25` (25 undangan · Rp475k) | Rp19.000 | Rp56.000 (**74,7%**) | Rp80.000 (**80,8%**) | Rp106.000 (**84,8%**) | **Rp2.000.000** (omzet Rp2.475k) |
| `poin-50` (50 undangan · Rp800k) | Rp16.000 | Rp59.000 (**78,7%**) | Rp83.000 (**83,8%**) | Rp109.000 (**87,2%**) | **Rp4.150.000** (omzet Rp4.950k) |

**Anomali Kritis & Break-Even Platform:**
1. **Inversi Harga Bundle Add-on:** Reseller `poin-5` membayar **2 poin = Rp50.000** untuk Bundle PhotoBooth + PhotoWall, padahal pembeli **Personal ritel cukup membayar Rp45.000** (lebih mahal Rp5.000!). Pada `poin-10` harganya Rp44.000 (hanya selisih Rp1.000 di bawah ritel).
2. **Perbandingan Masa Aktif Grosir vs Ritel:** Reseller mendapat masa aktif **6 bulan** (Rp16k–Rp25k/poin → setara **Rp32k–Rp50k per 12 bulan** jika diperpanjang). Artinya jika klien menginginkan aktif 12 bulan, modal reseller `poin-5` (2 poin = Rp50.000) juga **sedikit lebih mahal dari ritel Personal Rp49.000**!
3. **Break-even Baseline Infrastruktur (~Rp850.000/bulan, referensi komentar migrasi `038`):** Sebelum biaya Midtrans & marketing, platform butuh sekitar **18 publikasi Personal/bulan** (`Rp49k`), atau **39 poin `poin-10`/bulan** (`Rp22k`), atau **54 poin `poin-50`/bulan** (`Rp16k`) sekadar untuk menutup baseline Rp850rb/bulan.

---

## 9. Riset 12 Kompetitor Aktif Indonesia (Per 2026-12-31)

Seluruh data berikut diambil dari sumber publik resmi melalui riset web per `2026-12-31`. Informasi yang tidak dipublikasikan secara jelas ditandai **`?`** (tidak dikarang).

1. **SatuMomen** (`https://satumomen.com`) — Hybrid (Self-service + Admin) & White-label Reseller. Ratusan template. Personal Rp79k (7 hari, self-service), Rp129k (30 hari), Rp199k (90 hari), Rp235,5k (180 hari), Custom Rp599k (1 thn + `.my.id`). Reseller credit: Lite Rp250k (100cr, -20/und = Rp50k/und), Pro Rp1jt (300cr, -15/und = Rp50k/und + `.my.id`), Ent Rp2,8jt (600cr, -10/und = Rp46,7k/und + `.com`).
2. **Indoinvite** (`https://indoinvite.com`) — Admin-assisted + Reseller Satuan. Ratusan tema, masa aktif selamanya. Personal Rp39k–Rp119k. Reseller: biaya daftar awal ~Rp350k, modal Rp50k/undangan, domain khusus reseller + landing page. Mendukung QR Check-in & video.
3. **Datengdong** (`https://datengdong.com`) — Self-service murni (**melarang reseller di T&C**). Trial Rp0 (30h), Standard Rp59k/thn (500 tamu, 15 foto, 3 video), Premium Rp99k/thn (2.000 tamu, 50 foto, 10 video, MP3 custom, **WA Shareblast**, **QR Check-in**). Add-on: `.my.id` Rp49k/thn, `.com` Rp249k/thn, White Label Rp75k, WA Blast Rp39k. Pembayaran VA/GoPay/ShopeePay/Akulaku (belum QRIS/CC).
4. **Inveet.id** (`https://inveet.id`) — Self-service + Interactive + Vendor Quota & Afiliasi (6%). Bronze Rp0 (2h), Silver Rp79k (selamanya), Diamond Rp125k (QR Check-in, AI greeting, lock browser), Sapphire Rp249k (**Virtual Photobooth**, tema interaktif *Pixel Quest*, AI Wedding Planner). Vendor kuota: **Rp79k/undangan** tanpa kedaluwarsa, saran jual Rp125k.
5. **Our Wedding Link** (`https://our-wedding.link`) — Self-service + Vendor diskon berjenjang. Masa aktif selamanya. Basic ~Rp50k, Premium ~Rp110k, Eksklusif ~Rp180k, Luxury ~Rp280k. Vendor daftar gratis (Rp0) diskon 2%–20% (Bronze–Platinum), brand *Presented by*, buku tamu QR.
6. **Wedew.id** (`https://wedew.id`, `https://wedew.co`) — Self-service + Full White-label Partner + Theme Designer Marketplace. Personal: Free, Lite ~Rp50k, Premium ~Rp125k, Intimate ~Rp250k ($24, 100 WA + 1 app penerima tamu), Celebrate $45, Ultimate $85 (`.com`). Partner daftar gratis, diskon poin 8%–66%, custom domain & white-label penuh.
7. **Katsudoto** (`https://katsudoto.id`) — Hybrid (Full/Self-service) Premium + Mitra Afiliasi (15% komisi / 5% diskon klien). Lamar Rp200k–Rp300k (1 thn), Mantu Rp400k–Rp500k (selamanya, *Guest Lock*, dresscode), Pengantin Rp500k–Rp700k (selamanya, rundown, table & souvenir management, 100 Smart WA, custom loading logo). Ekosistem Buku Tamu QR & Wedding Planner.
8. **Viding** (`https://viding.co`) — Premium Digital Invitation & E-Guestbook On-site. Undangan Rp300k–Rp850k (selamanya, WA auto-blast, live streaming, e-angpao). Produk E-Guestbook & QR Check-in ~Rp2,1jt (device scanner, crew teknis 4 jam, 300 WA).
9. **Punakawan Digital** (`https://punakawandigital.id`) — Admin-assisted spesialis **Adat Nusantara & Luxury** (Minang, Bali, Batak, Melayu, Chinese, Wayang). Spesial ~Rp82k, Adat ~Rp132k, Vintage/Luxury ~Rp210k. Pengerjaan 24 jam, revisi sepuasnya. Tidak ada program reseller publik.
10. **WithYou.id** (`https://withyou.id`) — Self-service Premium + Add-on Interaktif. Standar **Rp168k/thn** (termasuk *SnapYou* frame foto IG/WA & *SeeYou* QR). Add-on masing-masing **Rp168k/item** (*ShareYou* album foto tamu, *KeepYou* selamanya, *MixYou* tema per grup). Kunci link 1 HP/PIN. Tidak ada program reseller.
11. **Walimatul.id** (`https://walimatul.id`) — Budget + Lifetime Reseller Membership. Personal promo Rp49k (non-foto) & Rp89k (foto/adat/luxury). Reseller bayar daftar **Rp49k sekali seumur hidup**, modal Rp29k (non-wedding), Rp33k (non-foto), Rp55k (foto/lengkap), white-label subdomain + logo.
12. **Mehnikah.com** (`https://mehnikah.com`) — Budget All-in + White-label Reseller. Personal promo Silver Rp49k (3 bln), Gold Rp79k (6–12 bln), Platinum Rp119k (1 thn, 2 kuota) — fitur lengkap di semua tier. Reseller modal awal Rp129k, klaim modal per undangan Rp15k–Rp25k, white-label 100%, Canva marketing kit.

*(Referensi tambahan di luar daftar 12 utama: `invitinaja.id` menawarkan reseller gratis untuk undangan wedding & non-wedding mulai Rp45k; `nikahfix.com` dikenal sebagai konsep undangan gaya Netflix tetapi tidak memiliki halaman harga SaaS publik terstruktur.)*

---

## 10. Matriks Perbandingan Fitur

Matriks lengkap CSV tersedia di **`docs/audit/competitor-comparison.csv`**.

| Fitur | KalaNikah | SatuMomen | Indoinvite | Datengdong | Inveet.id | Our Wedding Link | Wedew.id | Katsudoto | Viding | WithYou.id | Walimatul | Mehnikah |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **RSVP & Ucapan** | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya |
| **Amplop Digital** | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya |
| **Musik Custom MP3** | Ya + **Lirik LRC** | Ya | Ya | Premium | Ya | Ya | ? | Pengantin | Ya | ? | Ya | Ya |
| **Video Galeri / Live Stream** | **Tidak** | Ya | Ya | **Ya (3–10)** | ? | ? | Ya | **Ya** | **Ya** | ? | Ya | Ya |
| **QR Check-in** | **DB saja** | ? | **Ya** | **Premium** | **Diamond+** | **Ya** | **Ya (App)** | **Produk** | **On-site** | **SeeYou** | ? | ? |
| **WhatsApp Blast** | Manual `wa.me` | ? | ? | **Ya (+Rp39k)** | ? | ? | **Ya** | **Ya (100)** | **Ya (300)** | ? | ? | ? |
| **PhotoBooth / PhotoWall** | **Ya (Rp25–45k)** | ? | ? | Tidak | **Sapphire** | ? | ? | ? | Tidak | **SnapYou** | Tidak | Tidak |
| **Mini Game Interaktif** | **Ya (Gratis)** | ? | ? | Tidak | **Sapphire** | ? | ? | ? | Tidak | Tidak | Tidak | Tidak |
| **Custom Domain** | **Nonaktif** | Bonus/Reseller | Add-on | **Rp49k/Rp249k** | ? | Ya | Ultimate | ? | ? | ? | Subdomain | Reseller |
| **White-label Reseller** | Terbatas | **Ya** | **Ya** | Add-on Rp75k | Brand vendor | Brand vendor | **Full** | Logo | ? | Tidak | **Ya** | **Ya** |
| **Link Isi Data Klien** | **Ya (Gratis)** | ? | ? | N/A | Akun klien | ? | Portal | ? | ? | N/A | ? | ? |
| **Custom Layout Builder** | **Ya (40 elem)** | ? | ? | Terbatas | ? | ? | ? | Atur section | ? | ? | ? | ? |

---

## 11. Matriks Perbandingan Harga

Data CSV lengkap tersedia di **`docs/audit/pricing-comparison.csv`**.

| Platform | Personal Terendah | Personal Tertinggi | Masa Aktif Personal | Modal Reseller / Undangan | Biaya Daftar Reseller |
|---|---:|---:|---|---:|---:|
| **KalaNikah** | **Rp49.000** | **Rp49.000** *(+add-on s.d. Rp94k)* | **12 bulan** (+30h grace) | **Rp16.000 – Rp25.000** *(6 bln)* | Rp0 *(beli paket poin)* |
| **SatuMomen** | Rp79.000 | Rp599.000 | 7 hari – 1 tahun | Rp46.667 – Rp50.000 | Paket Rp250k–Rp2,8jt |
| **Indoinvite** | Rp39.000 | Rp119.000 | Selamanya | Rp50.000 | ~Rp350.000 |
| **Datengdong** | Rp59.000 | Rp99.000 *(+add-on)* | 1 tahun | N/A (dilarang) | N/A |
| **Inveet.id** | Rp79.000 | Rp249.000 | Selamanya | Rp79.000 | Rp0 (beli kuota) |
| **Our Wedding Link** | ~Rp50.000 | ~Rp280.000 | Selamanya | Diskon 2–20% dari ritel | Rp0 |
| **Wedew.id** | ~Rp50.000 | ~Rp250.000 ($85) | ? | Diskon 8–66% dari ritel | Rp0 |
| **Katsudoto** | Rp200.000 | Rp700.000 | 1 thn – Selamanya | Afiliasi komisi 15% | Rp0 |
| **Viding** | Rp300.000 | Rp850.000 *(+Rp2,1jt EG)* | Selamanya | ? | ? |
| **Punakawan Digital** | ~Rp82.000 | ~Rp210.000 | ? | N/A | N/A |
| **WithYou.id** | Rp168.000 | Rp168.000 *(+add-on Rp168k)* | 1 tahun | N/A | N/A |
| **Walimatul.id** | Rp49.000 | Rp89.000 | ? | Rp29.000 – Rp55.000 | Rp49.000 (lifetime) |
| **Mehnikah.com** | Rp49.000 | Rp119.000 | 3 bln – 1 tahun | Rp15.000 – Rp25.000 | Rp129.000 |

---

## 12. Analisis SWOT KalaNikah

**Strengths (Kekuatan):**
- Estetika desain editorial & kurasi 15 template berkualitas tinggi dengan *semver pinning* dan *Custom Section Composer* yang jarang dimiliki pesaing.
- Diferensiator hiburan unik di kelas harga terjangkau: **lirik lagu tersinkron (LRC)**, **mini game Catch the Love + leaderboard**, **PhotoBooth + PhotoWall** terintegrasi (Rp25k–Rp45k vs WithYou Rp168k / Inveet Rp249k).
- **Modal reseller sangat kompetitif** (Rp16k–Rp25k/poin, tanpa biaya pendaftaran hangus) + **link delegasi & serah terima klien (`/share/edit/[token]`)** yang aman dan profesional.
- Arsitektur finansial & keamanan backend sangat matang (Midtrans SHA-512, idempotency, ledger atomik, rekonsiliasi read-only).

**Weaknesses (Kelemahan):**
- Belum ada **Video Galeri**, **Live Streaming**, **QR Code Check-in (scanner)**, dan **WhatsApp Blast otomatis**.
- Tidak menjual **Remove Branding / White-label** maupun **Custom Domain**, sehingga kehilangan kanal monetisasi margin tinggi.
- Anomali harga reseller (`poin-5` 2 poin Bundle > Personal ritel; 12 bln reseller `poin-5` > Personal ritel).
- CRM pelanggan & pencatatan order/margin reseller masih dikunci `403 DEFERRED`.
- Dua file audio bawaan (`.mp3`) sebenarnya AAC/M4A; repo bloated `318 MiB` oleh artefak QA.
- Jumlah template (15) masih jauh di bawah pemain massal dan **belum mencakup variasi Adat Nusantara**.

**Opportunities (Peluang):**
- Menangkap pasar **WO / freelancer / studio foto** dengan mengaktifkan CRM, white-label reseller, marketing kit, dan harga bundle add-on reseller yang menguntungkan.
- Menaikkan ARPU Personal lewat add-on ber-margin tinggi (Remove Branding Rp39k–Rp59k, Custom Domain `.my.id`/`.com`, QR Check-in, WA Blast berkuota).
- Mengungguli segmen *event day experience* dengan memosisikan kombinasi **PhotoBooth + PhotoWall + QR Check-in** sebagai paket terjangkau (~Rp99k–Rp149k vs E-Guestbook Rp2,1jt).
- Ekspansi template bertema **Adat Nusantara** (Jawa, Sunda, Minang, Bali, Batak, Melayu, Chinese).

**Threats (Ancaman):**
- Perang harga segmen bawah (Indoinvite Rp39k selamanya, Walimatul Rp49k, Mehnikah Rp49k dengan modal reseller Rp15k–Rp25k).
- Kompetitor *self-service* dengan fitur operasional lengkap seperti **Datengdong** (Rp99k sudah mencakup video, WA Blast, QR check-in, custom domain & white-label add-on) dan **Inveet.id** (sudah punya virtual photobooth & tema game di tier Rp249k).
- Ketergantungan persepsi "aktif selamanya": banyak kompetitor Indonesia menjual masa aktif *selamanya*, sehingga masa aktif 6 bulan (Reseller) atau 12 bulan (Personal) bisa menjadi keberatan penjualan bila tidak dijelaskan atau dipaketkan ulang.

---

## 13. Keunggulan Kompetitif KalaNikah

1. **Rasio Kualitas Desain & Fitur Interaktif per Rupiah Terbaik:** Di harga **Rp49.000 / 12 bulan**, tidak ada kompetitor yang kami temukan menyertakan **15 desain editorial berstandar studio + unlimited tamu + musik custom & lirik tersinkron + mini game leaderboard + Custom Section Composer**.
2. **Add-on PhotoBooth & PhotoWall Termurah & Terintegrasi:** Rp25.000–Rp45.000 adalah **3–5x lebih terjangkau** dibanding *WithYou.id* (`SnapYou`/`ShareYou` Rp168k/item) maupun tier `Sapphire` *Inveet.id* (Rp249k).
3. **Alur Kerja Kolaborasi Reseller ↔ Klien Paling Aman:** Link delegasi `/share/edit/[token]` dengan izin granular, *event+30 expiry*, status serah terima `client_submitted_at`, dan isolasi penuh dari saldo poin/harga modal sangat memudahkan WO & vendor nyata.
4. **Coba Gratis Tanpa Tekanan + Masa Aktif Mulai Saat Terbit:** Tidak seperti *Inveet* (trial 2 hari) atau *SatuMomen* (Basic 7 hari), KalaNikah memberi ketenangan menyusun draft tanpa batas waktu dan jam tayang baru berdetak saat publikasi pertama.

---

## 14. Kesenjangan Produk (Gap Analysis)

| Area Kesenjangan | Dampak | Posisi Kompetitor | Status di KalaNikah |
|---|---|---|---|
| **QR Code Check-in + Scanner** | Tinggi | Ada di Indoinvite, Datengdong, Inveet, Our Wedding Link, Wedew, Katsudoto, Viding, WithYou | Kolom `qr_token` ada di DB (`047`), UI & generator belum ada |
| **Video Embed & Live Streaming** | Tinggi | Standar di SatuMomen, Indoinvite, Datengdong, Katsudoto, Viding, Walimatul, Mehnikah | 0 dukungan di `schema.ts` & template |
| **WhatsApp Blast Otomatis** | Tinggi | Ada di Datengdong (Rp39k), Wedew, Katsudoto, Viding | Flag `whatsappBlast: false` saja; hanya link manual `wa.me` |
| **Remove Branding / White-label** | Tinggi | Dijual oleh Datengdong (Rp75k), SatuMomen, Indoinvite, Wedew, Walimatul, Mehnikah | Tidak dijual untuk Personal; `hidePlatformBadge` terkunci ke `whitelabel` |
| **Custom Domain (`.my.id` / `.com`)** | Sedang | Datengdong (Rp49k/Rp249k), SatuMomen, Indoinvite, Wedew | Dinonaktifkan (`050`) & Reseller `403 DEFERRED` |
| **CRM & Margin Reseller** | Sedang | Tersedia di Wedew, Our Wedding Link, Inveet | CRUD ada di kode, route API `403 DEFERRED` |
| **Template Adat Nusantara** | Sedang | Kuat di Punakawan, SatuMomen, Indoinvite, Walimatul | Belum ada (hanya 15 tema editorial/botanical/modern/classic) |
| **Foto di Love Story & Alamat Kado Fisik** | Rendah–Sedang | Standar di mayoritas kompetitor | Belum tersedia field terstruktur di `schema.ts` |

---

## 15. Rekomendasi Harga dan Paket

### Personal (Rekomendasi Evolusi dari "Arah A")
Tetap jaga kesederhanaan (maks 2 tier atau 1 base + add-on jelas) sambil menaikkan ARPU:
1. **Draft Gratis — Rp0:** Tetap tidak terbatas waktu; selaraskan metadata `maxInvitations` katalog agar sesuai copy.
2. **Paket Personal — Rp49.000 → uji pasar Rp69.000 / 12 bulan** (unlimited tamu, 15 template, musik + lirik, mini game, 200 MB, label halus KalaNikah). Alternatif: pertahankan Rp49.000 sebagai *entry anchor*, lalu monetisasi melalui add-on ber-margin tinggi:
   - **Add-on Hapus Label KalaNikah (*Clean Brand*):** **Rp39.000 – Rp49.000** sekali bayar (jauh lebih kompetitif dari Datengdong Rp75.000, margin hampir 100%).
   - **Add-on PhotoBooth:** **Rp29.000** | **PhotoWall:** **Rp25.000** | **Bundle:** **Rp45.000** *(atau naikkan jadi Rp59k–Rp79k bila sudah digabung QR Check-in)*.
   - **Add-on QR Check-in & E-Ticket (masa depan):** **Rp49.000 – Rp79.000** sekali bayar.
   - **Add-on Paket Hari-H (PhotoBooth + PhotoWall + QR Check-in):** **Rp99.000** (positioning killer vs Viding Rp2,1jt!).
   - **Opsi *Keep Forever* / Arsip Selamanya (mirip WithYou `KeepYou`):** **Rp59.000 – Rp79.000** sebagai jawaban terhadap klaim "aktif selamanya" kompetitor tanpa membebani server penuh.
   - **Custom Domain `.my.id` (fase P3):** **Rp59.000 – Rp79.000 / tahun**.

### Reseller (Perbaikan Segera & Peningkatan Daya Tarik)
1. **Perbaiki anomali Bundle Add-on (P0):** Ubah biaya `photobooth_bundle` reseller dari **2 poin** menjadi **1,5 poin** (atau sistem *addon credit* / **1 poin untuk promo terbatas**), atau pisahkan harga add-on reseller dalam Rupiah/poin desimal sehingga modal reseller **selalu lebih rendah** dari ritel Personal Rp45.000.
2. **Selaraskan nilai masa aktif:** Pertimbangkan menaikkan masa aktif 1 poin reseller dari **6 bulan → 12 bulan** (atau berikan opsi **+1 poin = 12 bulan**, atau naikkan tipis harga `poin-5` ke Rp135k–Rp150k untuk 12 bulan) agar **tidak pernah kalah ekonomis** dibanding beli Personal Rp49.000.
3. **Buka *Reseller White-label* sebagai Add-on/Tier:** Contoh: aktifkan `hidePlatformBadge` + tampilkan logo/nama WO pada footer undangan klien untuk pembeli paket **`poin-25` / `poin-50`** (atau add-on White-label tahunan Rp149k–Rp249k). Ini langsung meningkatkan volume pembelian paket besar tanpa biaya pendaftaran wajib di depan.

---

## 16. Rekomendasi Sistem Personal

1. **Aktifkan `BILLING_ENFORCEMENT=strict` & `PUBLICATION_EXPIRY_ENFORCED=strict` di produksi** setelah verifikasi migrasi `045`, `050`, `051` di DB live.
2. **Kompresi gambar otomatis di sisi klien saat unggah foto** agar pengguna awam tidak cepat membentur batas 25 MB draft atau 200 MB Personal.
3. **Tambahkan alat bantu / generator lirik sederhana atau katalog musik ber-LRC lebih banyak** (saat ini hanya 1 lagu contoh `wedding3.lrc`) agar fitur unggulan *lirik tersinkron* benar-benar dirasakan mayoritas pengguna.
4. **Sediakan mode "Ringkas / Cepat" vs "Lanjutan"** di editor agar pengantin awam bisa menyelesaikan undangan dalam <10 menit tanpa kewalahan oleh kontrol CSS/spacing lanjutan.
5. **Tampilkan social proof & pratinjau Video Demo** di halaman depan `/` dan `/pricing`.

---

## 17. Rekomendasi Sistem Reseller

1. **Aktifkan kembali `/api/business/customers` & `/api/business/orders` (CRM & Pencatatan Margin)** dengan memastikan isolasi workspace & UX sederhana — kodenya sudah ada di `supabase-reseller.ts`!
2. **Hapus copy legacy** di `supabase-reseller.ts:393` (`activateResellerProfile`) agar seluruh dokumentasi dan pesan error konsisten dengan sistem aktivasi mandiri via poin.
3. **Sediakan *Marketing Kit* & Halaman Portofolio Reseller** (seperti *SatuMomen*, *Walimatul*, *Mehnikah*, *Our Wedding Link*): template feed/story Canva dan 1 halaman katalog ber-logo reseller tanpa perlu domain custom terlebih dahulu.
4. **Tampilkan pengingat masa aktif undangan klien (H-30 & H-7)** via email/dashboard sehingga reseller bisa melakukan *upsell* perpanjangan ke klien sebelum tautan mati mendadak (karena grace period reseller saat ini **0 hari**).
5. **Pertimbangkan masa tenggang (grace period) tipis 7 hari** khusus untuk akses baca RSVP/ucapan atau redirect informatif *"Hubungi penyelenggara"* alih-alih halaman `404` keras.

---

## 18. Roadmap Pengembangan Prioritas (P0 / P1 / P2 / P3)

Daftar lengkap tersedia di **`docs/audit/opportunities-roadmap.csv`**.

- **P0 — Keamanan Revenue, Bug & Harga (1–2 Minggu):**
  1. Verifikasi migrasi `045`/`050`/`051` di produksi & aktifkan env `BILLING_ENFORCEMENT=strict` dan `PUBLICATION_EXPIRY_ENFORCED=strict`.
  2. Perbaiki anomali harga `photobooth_bundle` reseller (2 poin = Rp50k > ritel Rp45k) & evaluasi masa aktif 6 vs 12 bulan.
  3. Perbaiki kontainer audio `public/audio/wedding.mp3` & `wedding2.mp3` (encode ulang ke MP3 standar 96–112 kbps atau ubah ekstensi/MIME ke `.m4a`).
  4. Bersihkan stale copy `activateResellerProfile` & selaraskan metadata `maxInvitations` pada `free-draft`.
- **P1 — Paritas Pasar & Quick Wins Monetisasi (1–2 Bulan):**
  5. Aktifkan **QR Code Check-in + kamera scanner penerima tamu** (manfaatkan kolom `qr_token` migrasi `047` & `attended_at`).
  6. Tambahkan **Video Embed (YouTube/Vimeo/MP4)** & **section Live Streaming** di `schema.ts` + seluruh 15 template.
  7. Aktifkan **Add-on Hapus Label KalaNikah (*Clean Brand*)** Rp39k–Rp49k dan uji harga Personal Rp49k vs Rp69k.
  8. Aktifkan kembali **CRM Klien & Pencatatan Margin Reseller** (`/api/business/customers`, `/api/business/orders`).
- **P2 — Akselerasi Pertumbuhan & Margin (2–4 Bulan):**
  9. Integrasi **WhatsApp Blast berkuota** sebagai add-on opsional (provider resmi/API aman).
  10. Buka **White-label Reseller** untuk tier `poin-25`/`poin-50` (atau add-on tahunan).
  11. Tambahkan **foto pada item Kisah Cinta** dan **alamat kirim kado fisik terstruktur**.
  12. Bersihkan repository bloat (~284 MiB artefak QA/ZIP/gambar mentah di luar `public/`).
- **P3 — Ekspansi Ekosistem Jangka Panjang (4–6+ Bulan):**
  13. Luncurkan kembali **Custom Domain otomatis** (`.my.id`/`.com` via API Cloudflare/Vercel).
  14. Bangun **Landing Page Reseller + Marketing Kit + Paket Tahunan Agensi**.
  15. Tambah **koleksi template Adat Nusantara** (Jawa, Sunda, Minang, Bali, Batak, Melayu, Chinese) & opsi *Keep Forever*.

---

## 19. Daftar Risiko

| Risiko | Probabilitas | Dampak | Mitigasi |
|---|---|---|---|
| Kebocoran revenue karena `BILLING_ENFORCEMENT` / `PUBLICATION_EXPIRY_ENFORCED` default `false` | Tinggi (jika belum diset di prod) | Tinggi | Cek env produksi segera & pertimbangkan fail-safe warning di admin dashboard. |
| Kegagalan pemutaran musik di iOS/Android WebView karena `wedding.mp3` & `wedding2.mp3` adalah AAC/M4A | Sedang | Tinggi | Transcode ulang ke MP3 96–112 kbps standar atau ganti ekstensi ke `.m4a` beserta `Content-Type` tepat. |
| Komplain reseller akibat harga Bundle 2 poin (`poin-5` Rp50k) > ritel Personal (Rp45k) | Tinggi | Sedang | Segera perbaiki skema poin/bundel reseller sebelum promosi B2B agresif. |
| Ketidakpastian perbedaan DB produksi vs file migrasi (`045`, `050`, `051`) | Sedang | Tinggi | Jalankan verifikasi `SELECT` read-only di Supabase produksi (terutama baris `packages`, `reseller_point_packages`, `reseller_addon_configs`). |
| Persaingan "aktif selamanya" dari kompetitor murah (Indoinvite Rp39k, Walimatul Rp49k) | Tinggi | Sedang | Tekankan kualitas desain editorial, fitur interaktif unik, atau tawarkan add-on *Keep Forever* berbayar. |
| Risiko kepatuhan/spam jika kelak menambah WA Blast | Sedang | Tinggi | Gunakan mitra WhatsApp Business API resmi / opt-in jelas dan kuota terbatas, bukan scraping/unofficial gateway. |

---

## 20. Daftar Sumber dan Bukti

### Bukti Internal Repository (Diakses `2026-12-31`)
- `src/templates/registry.ts` — daftar 15 template aktif + 4 snapshot arsip v1.
- `src/modules/invitations/schema.ts` — skema kanonis `InvitationDocumentV1` (custom section, audio/LRC, tidak ada video/live stream/qr).
- `src/modules/invitations/supabase-repository.ts` (baris 120–188) — asimetri enforcement expiry reseller vs personal.
- `src/modules/invitations/readiness.ts` — checklist kelayakan terbit.
- `src/modules/billing/packages-catalog.ts` — katalog harga default, `HIDDEN_CUSTOMER_PACKAGE_CODES`, `RESELLER_POINT_POLICY`.
- `src/modules/billing/entitlements.ts` (baris 46–49) — `isBillingEnforcementEnabled()` default `false`.
- `src/modules/billing/publication-lifecycle.ts` — `isPublicationExpiryEnforced()` default `false`, 12 bln + 30 hari grace.
- `src/modules/billing/supabase-billing.ts`, `midtrans.ts`, `webhook.ts`, `reconciliation.ts`, `customer-status.ts` — checkout, Snap, verifikasi SHA-512/HMAC, idempotency, rekonsiliasi read-only.
- `src/modules/reseller/points.ts`, `point-helpers.ts`, `supabase-reseller.ts`, `edit-link-scopes.ts` — aktivasi mandiri via poin, RPC atomik, scope link klien, stale copy `activateResellerProfile:393`, `hidePlatformBadge:1091`.
- `app/pricing/page.tsx`, `app/business/page.tsx`, `app/page.tsx` — halaman publik dan konsistensi copy harga/durasi.
- `app/api/billing/webhook/route.ts`, `app/api/billing/packages/route.ts`, `app/api/dashboard/orders/route.ts`.
- `app/api/business/orders/route.ts`, `customers/route.ts`, `domains/route.ts` (`403 DEFERRED`), `onboarding/route.ts` (`410 Gone`), `points/route.ts`, `points/addons/route.ts`, `edit-links/route.ts`.
- `app/api/photobooth/submit/route.ts`, `app/api/rsvp/route.ts`, `app/api/wishes/route.ts`, `app/api/game-scores/route.ts`, `app/api/dashboard/invitations/[id]/analytics/route.ts`.
- `src/modules/guests/csv.ts`, `service.ts`, `types.ts`, `src/components/guests/GuestDetailDrawer.tsx`.
- Migrasi SQL: `035_reseller_points_system.sql`, `036_photobooth_photowall_addons.sql`, `037_activate_photobooth_addons_and_limits.sql`, `038_seed_reseller_point_packages.sql`, `045_single_personal_plan_and_split_photobooth_quota.sql`, `047_unified_guest_management.sql`, `050_deactivate_personal_custom_domain_addon.sql`, `051_share_link_client_submitted_at.sql`.
- `docs/audit/REPOSITORY-SIZE-AND-ASSET-AUDIT.md` (30 Des 2026) — ukuran repo `318,67 MiB`, duplikasi, dan bug kontainer `wedding.mp3` / `wedding2.mp3`.

### Bukti Eksternal Kompetitor (Riset Web `2026-12-31`)
- **SatuMomen:** `https://satumomen.com` (halaman personal & reseller credit).
- **Indoinvite:** `https://indoinvite.com` (paket reguler & program reseller satuan).
- **Datengdong:** `https://datengdong.com` (pricing, T&C non-reseller, dokumentasi metode pembayaran VA/e-wallet).
- **Inveet.id:** `https://inveet.id` (paket Bronze/Silver/Diamond/Sapphire, Virtual Photobooth, Vendor Program & afiliasi).
- **Our Wedding Link:** `https://our-wedding.link` (paket dasar & Vendor Bronze–Platinum).
- **Wedew.id:** `https://wedew.id` & `https://wedew.co` (pricing USD/IDR & Wedew Partner white-label).
- **Katsudoto:** `https://katsudoto.id` (paket Lamar/Mantu/Pengantin, Mitra afiliasi, Buku Tamu QR, pembayaran).
- **Viding:** `https://viding.co` (Digital Invitation & E-Guestbook Rp2,1jt).
- **Punakawan Digital:** `https://punakawandigital.id` (tema Standar/Adat/Luxury).
- **WithYou.id:** `https://withyou.id` (paket utama Rp168k, `SnapYou`, `ShareYou`, `KeepYou`, `SeeYou`).
- **Walimatul.id:** `https://walimatul.id` (paket publik & membership reseller lifetime Rp49k).
- **Mehnikah.com:** `https://mehnikah.com` (paket Silver/Gold/Platinum & white-label reseller Rp129k).
- *Referensi sekunder:* `https://invitinaja.id` (reseller gratis), `https://nikahfix.com` (konsep tema Netflix tanpa halaman SaaS pricing publik).

### Lampiran CSV Pendukung
1. `docs/audit/feature-inventory.csv` — inventaris lengkap fitur (A–F) dengan status implementasi & bukti file.
2. `docs/audit/competitor-comparison.csv` — matriks perbandingan fitur KalaNikah vs 12 kompetitor.
3. `docs/audit/pricing-comparison.csv` — perbandingan struktur harga personal, add-on, dan reseller.
4. `docs/audit/reseller-margin-simulation.csv` — simulasi margin kotor reseller (`poin-5/10/25/50` × Rp75k/Rp99k/Rp125k + anomali bundle).
5. `docs/audit/opportunities-roadmap.csv` — roadmap prioritas P0–P3 beserta dampak bisnis, usaha teknis, dan target metrik.
