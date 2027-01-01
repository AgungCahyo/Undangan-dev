# KalaNikah — Laporan Audit UX & Penyederhanaan Perjalanan Pengguna

> **Status dokumen:** Audit & rekomendasi (read-only). **Tidak ada kode aplikasi, CSS, skema database, maupun migrasi yang diubah.**  
> **Sudut pandang audit:** Calon pengantin awam (tanpa latar belakang website builder, desain grafis, SaaS, billing, maupun istilah teknis).  
> **Tanggal audit:** Desember 2026

---

## Catatan Metodologi & Cakupan Verifikasi

| Metode | Halaman / Area | Catatan |
|---|---|---|
| **Browser Live (Chromium Headless: Desktop `1440×900`, Tablet `768×1024`, Mobile `390×844`)** | `/`, `/templates`, `/templates/botanical-sage`, `/pricing`, `/business`, `/login`, `/register`, `/e2e/builder`, `/e2e/studio` | Diukur tinggi halaman, `overflow-x`, tinggi header, jumlah kontrol, ukuran target sentuh, dan label nyata yang tampil. |
| **Status HTTP + Redirect Live** | `/i/nadia-dimas` (`200`), `/dashboard`, `/dashboard/billing`, `/business/dashboard`, `/business/onboarding`, `/onboarding` (`→ /login?next=...`) | Akun Supabase live tidak tersedia di container audit, sehingga halaman terautentikasi diaudit melalui kode sumber aktual dan harness `/e2e/*`. |
| **Audit Kode Sumber (Source Code)** | `app/**`, `src/components/public/**`, `src/components/auth/**`, `src/components/onboarding/**`, `src/components/dashboard/**`, `src/components/business/**`, `src/components/invitation/**` | Digunakan untuk memverifikasi seluruh alur, label UI, dan istilah teknis. |
| **Catatan Keterbatasan Live Check** | Interaksi setelah klik tombol *"Buka Undangan"* pada `/i/nadia-dimas` | Timeout filesystem container saat skrip interaksi kedua berjalan; perilaku toolbar & chrome setelah undangan dibuka diverifikasi langsung dari `InvitationShell.tsx` dan `FloatingBar.tsx`. |

---

## A. Executive Summary

### Mengapa bahkan developer merasa bingung?

Masalah utama KalaNikah **bukan kualitas visual per komponen** — halaman publik maupun editor sebenarnya sudah rapi, tidak penuh warna berlebihan, dan fondasi teknisnya kuat. Masalahnya ada pada **arsitektur informasi, terlalu banyak mode kerja, duplikasi langkah, dan bahasa internal SaaS yang bocor ke antarmuka pasangan pengantin**.

Lima akar masalah terbesar:

1. **Fragmentasi 5 Mode Editor di satu undangan (`/dashboard/[id]`)**  
   Satu undangan memiliki 5 pintu/tampilan berbeda: **Builder (6 langkah)**, **Editor Lanjutan (`VisualEditorStudio`)**, **Form Cepat**, **Operasional**, dan **Pratinjau Draft**. Bahkan pengguna baru tidak tahu mana mode utama yang harus dipakai dan mengapa harus ada dua editor sekaligus.
2. **Pemilihan Template berulang sampai 3 kali**  
   Pengguna bisa memilih desain di `/templates` → diminta memilih desain *lagi* di `/onboarding` → lalu langkah 1 di dalam `InvitationBuilder` **kembali menampilkan pilihan `1. Template`**.
3. **Area Bisnis / Reseller mencemari navigasi pelanggan biasa**  
   `PublicHeader` menaruh **Untuk Bisnis** sejajar dengan **Template / Contoh / Harga**, dan `WorkspaceHeader` menaruh **Mode Bisnis** untuk *semua* akun yang login — termasuk calon pengantin (`tenant_type = 'personal'`) yang tidak akan pernah menjadi reseller.
4. **Terminologi internal & SaaS bocor ke UI**  
   Pasangan pengantin disambut kalimat seperti *"Masuk ke Ruang Kerja"*, *"Nama Ruang Kerja"*, *"slug"*, *"Mode Draft"*, *"Operasional"*, *"Editor Lanjutan"*, *"Form Cepat"*, *"Lyrics Rail"*, *"hak akses fitur"*, *"White Label"*, *"Reseller-Managed"*, *"Customer-Assisted"*, dan *"Tautan Sekali Lihat"*.
5. **Pembayaran tidak menyatu dengan langkah Publikasikan**  
   Model bisnis KalaNikah adalah *"buat gratis, bayar per undangan saat siap terbit"*. Namun halaman `/dashboard/billing` tampil seperti panel kuota SaaS (batas undangan, kuota tamu, penyimpanan MB, pengecek *custom domain*, catatan pembayaran), sedangkan langkah **`6. Publikasikan`** di `InvitationBuilder` hanya menampilkan tautan keluar ke `/dashboard/billing` saat terkendala fitur/akses.

### Ringkasan Temuan Kuantitatif (Pengukuran Live Chromium)

| Halaman | Overflow-X (D / T / M) | Tinggi Header | Kontrol Header | Tinggi Total Mobile | Temuan Terukur Utama |
|---|---|---|---|---|---|
| `/` | `0 / 0 / 0` | `sticky 65px` | `6` (D/T) / `2` (M) | **10.105px (12,0 layar)** | Terlalu panjang di mobile; tautan kartu seperti `PRATINJAU` hanya `78×16px`, `GUNAKAN TEMPLATE` `145×16px`. |
| `/templates` | `0 / 0 / 0` | `sticky 65px` | `6` (D/T) / `2` (M) | `4.060px` (4,8 layar) | Relatif bersih dan langsung ke inti; 6 template tersedia. |
| `/templates/botanical-sage` | `0 / 0 / 0` | `sticky 58px` / `53px` (M) | `5` (D/T) / `2` (M) | `897px` (1,1 layar) | Pengalaman preview sangat fokus dan bersih. |
| `/pricing` | `0` / **`41px`!** / `0` | `sticky 65px` | `6` (D/T) / `2` (M) | `4.611px` (5,5 layar) | **Bug responsif Tablet `768×1024`**: badge `PALING POPULER` (`app/pricing/page.tsx:62`) melebar ke `809px` (`ovX=41px`). CTA `MULAI DRAFT GRATIS` / `PILIH STANDARD` hanya setinggi `23px`. |
| `/business` | `0 / 0 / 0` | `sticky 65px` | `6` (D/T) / `2` (M) | `4.009px` (4,8 layar) | Rapi secara layout, tetapi penempatannya di header utama membuat pelanggan biasa bertanya apakah mereka salah situs. |
| `/login` | `0 / 0 / 0` | `static 124px` | `1` | `844px` (1,0 layar) | H1 berbunyi **"Masuk ke Ruang Kerja"** (jargon). `Lupa kata sandi?` hanya `96×16px`. |
| `/register` | `0 / 0 / 0` | `static 124px` | `1` | `900px` (1,1 layar) | Bersih dan fokus (`Daftar Akun Baru`). |
| `/e2e/builder` | `0 / 0 / 0` | **`sticky 102px`** (D/T) / **`94px`** (M) | **`8`** | `3.514px` (4,2 layar) | Header menumpuk 8 tombol di layar kecil; tombol `Editor Lanjutan` langsung hadir di header. |
| `/e2e/studio` | `0 / 0 / 0` | `static 48px` | **`15` (D)** / **`14` (T)** / `5` (M) | `844px` (1,0 layar) | **Kepadatan tinggi**: 15 kontrol di header `48px` + banyak tombol mikro `17×17px` s.d. `29×32px` di desktop, tablet, dan mobile. |

---

## B. Audit Per Halaman

### 1. Website Publik

#### `/` — Landing Page (`app/page.tsx`, `PublicHeader.tsx`, `PublicFooter.tsx`)
- **Pemahaman produk:** Pengunjung cukup paham bahwa KalaNikah adalah layanan undangan pernikahan digital, tetapi H1 (*"Rancang, kelola tamu, dan terbitkan undangan pernikahan dalam satu tempat"*) masih terasa seperti deskripsi SaaS manajemen acara daripada janji sederhana untuk pasangan (*"Buat undangan pernikahan digital yang cantik dalam hitungan menit"*).
- **Kejelasan CTA:** Ada terlalu banyak jalur bersaing (`23` kontrol interaktif di `main`): *Buat Undangan*, *Lihat Template*, *Buka Nadia & Dimas*, *Buka Agung & Tika*, *Jelajahi Semua Template*, *Pratinjau*, *Gunakan Template*, *Bandingkan Semua Fitur & Add-on*.
- **Panjang halaman di mobile:** `10.105px` (**12 tinggi layar HP**). Pengunjung awam kemungkinan lelah sebelum mencapai FAQ atau tombol mulai.
- **Ukuran target sentuh:** Tautan teks di dalam kartu (`Buka Nadia & Dimas` `114×16px`, `PRATINJAU` `78×16px`, `GUNAKAN TEMPLATE` `145×16px`) jauh di bawah kenyamanan sentuh mobile (`44px`).
- **Navigasi atas (`PublicHeader.tsx`):** Menyertakan **Untuk Bisnis** sejajar dengan **Template**, **Contoh**, dan **Harga**. Untuk calon pengantin, ini memecah fokus.
- **Rekomendasi:** Sederhanakan landing page menjadi 5–6 blok padat (Hero + CTA tunggal *"Pilih Desain & Mulai Gratis"*, 3 Contoh Desain, 3 Cara Kerja Sederhana, Ringkasan Harga, FAQ singkat, Footer). Pindahkan *"Untuk Bisnis / Reseller"* ke footer atau tautan kecil di bagian paling bawah.

#### `/templates` — Galeri Template (`app/templates/page.tsx`, `TemplatesGalleryClient.tsx`)
- **Kekuatan:** Fokus, cepat dipindai (`1.628px` desktop), tidak ada overflow, dan langsung menampilkan 6 desain (`botanical-sage`, `editorial-gold`, `minimal-ivory`, `rose-terracotta`, `coastal-navy`, `classic-burgundy`).
- **Friksi:** Pengunjung tidak selalu langsung mengerti perbedaan antara *"Pratinjau"* (lihat contoh saja) vs *"Gunakan Template"* (mulai membuat undangan sendiri — yang ternyata mengarahkan ke login lalu onboarding, lalu *bertanya lagi* soal template!).
- **Rekomendasi:** Ubah label agar lebih manusiawi: **"Lihat Contoh"** dan **"Pilih Desain Ini"**. Saat kembali dari login/onboarding, jangan tampilkan pemilih template ulang.

#### `/templates/[slug]` — Preview Template (`app/templates/[slug]/page.tsx`, `TemplatePreviewClient.tsx`)
- **Kekuatan:** Paling bersih di seluruh aplikasi (`ovX=0`, `1,1vh`, bar atas `58px`/`53px` mobile). Langsung menampilkan hasil nyata.
- **Rekomendasi kecil:** Pastikan CTA utama di bar atas jelas (*"Pakai Desain Ini"*) dan langsung meneruskan pengguna ke editor isi data (bukan ke langkah pilih template lagi).

#### `/pricing` — Harga (`app/pricing/page.tsx`)
- **Bug Responsif Nyata (Tablet `768×1024`):** Overflow horizontal **`41px`** karena span `PALING POPULER` (`app/pricing/page.tsx:62`, `whitespace-nowrap shrink-0`) mendorong lebar kartu melewati `768px` (kanan elemen di `809px`).
- **Target Sentuh / Hirarki CTA:** Tautan `MULAI DRAFT GRATIS` dan `PILIH STANDARD` tingginya hanya `23px`, sementara `Lihat perbandingan lengkap` hanya `20px`.
- **Bahasa & Waktu Muncul:** Menampilkan istilah teknis seperti **`Lirik musik tersinkron (Lyrics Rail)`**, **`Matriks Perbandingan`**, dan **`Add-on Acara & Domain`**. Selain itu, pengguna baru yang belum mencoba membuat draft sering belum paham kenapa harus membandingkan batas *Undangan / Tamu / Media* dari awal.
- **Rekomendasi:** Perbaiki overflow badge di Tablet; tampilkan 2 kalimat jelas *"Coba & rancang gratis. Bayar sekali saat siap dibagikan."*; sembunyikan *Matriks Perbandingan* panjang di balik toggle *"Lihat detail fitur"*; ganti *"Lyrics Rail"* menjadi *"Lirik lagu berjalan"*.

#### `/business` — Halaman Mitra / Reseller (`app/business/page.tsx`, `MarginSimulatorClient.tsx`)
- **Kondisi:** Bersih secara visual (`ovX=0`), namun memiliki posisi terlalu menonjol di header utama.
- **Rekomendasi:** Jaga `/business` tetap ada untuk calon mitra yang memang mencari info bisnis, tetapi keluarkan dari prioritas navigasi utama pasangan pengantin (cukup di footer dan tautan halus *"Untuk WO & Jasa Undangan"*).

---

### 2. Autentikasi & Onboarding

#### `/login` & `/register` (`app/login/page.tsx`, `app/register/page.tsx`, `LoginFormClient.tsx`)
- **Temuan utama (live Chromium):** Judul `/login` berbunyi **`"Masuk ke Ruang Kerja"`** — langsung menimbulkan kesan software kantor/B2B, bukan pembuatan undangan pernikahan.
- **Target sentuh:** `Lupa kata sandi?` hanya `96×16px`.
- **Rekomendasi:** Ganti judul menjadi **"Masuk ke KalaNikah"** dengan subjudul singkat *"Lanjutkan undangan pernikahan Anda."*

#### `/onboarding` (`app/onboarding/page.tsx`, `OnboardingClient.tsx`)
- **Friksi berat (source verified):**
  1. Meminta pengguna mengisi **`Nama Ruang Kerja`** (dengan nilai awal `"${nama} Workspace"` dan keterangan *"Dipakai untuk mengelompokkan undangan, tamu, dan paket Anda."*). Pasangan pengantin hanya ingin membuat **1 undangan**, bukan membuat "workspace"!
  2. Meminta pengguna **memilih template lagi** (padahal mungkin baru saja klik *"Gunakan Template"* di `/templates`).
  3. Meminta **`Judul Undangan`**, **`Tautan Publik` (`onboard-slug`)**, **panggilan mempelai**, dan **tanggal acara** — formulir yang **duplikatif** dengan modal *"Buat Undangan"* di `/dashboard` dan langkah `2. Isi Data` di builder!
  4. Ada checkbox *"Buat draft undangan sekarang"* sekaligus link *"Lewati ke Dashboard (lanjutkan nanti)"* — dua mekanisme skip yang bersaing.
- **Rekomendasi:** Buat nama ruang kerja secara otomatis di belakang layar (`${nama}`), **lewati layar `/onboarding` untuk pelanggan langsung**, dan setelah register langsung arahkan ke draft undangan baru yang siap diisi (dengan desain yang dipilih dari `/templates` sudah terpasang).

---

### 3. Area Pelanggan (Customer Workspace)

#### Header Bersama (`WorkspaceHeader.tsx`)
- **Masalah Arsitektur Informasi (P0/P1):** Menampilkan 3 tab setara untuk **semua pengguna login**: **`Undangan` | `Paket & Tagihan` | `Mode Bisnis`**. Pasangan pengantin yang hanya mengurus pernikahan sendiri ikut melihat **`Mode Bisnis`** dan label `aria-label="Navigasi workspace"`.
- **Rekomendasi:** Untuk pelanggan biasa (`tenant_type = 'personal'`), tampilkan hanya **`Undangan Saya`** dan **`Pembayaran`**. Pindahkan akses menjadi mitra ke menu akun / footer (*"Ingin menjual undangan? Buka akun mitra."*).

#### `/dashboard` (`DashboardClient.tsx`)
- **Masalah kognitif & duplikasi:**
  - Modal *Buat Undangan* kembali meminta `Judul Undangan`, **`slug` (`/i/nama-pasangan`)**, nama panggilan, tanggal, dan starter template — sama persis seperti `/onboarding`!
  - Kolom pencarian berbunyi **`"Cari judul atau slug..."`**.
  - Empty state berbunyi **`"Belum ada undangan di ruang kerja ini"`**.
  - Setiap kartu undangan menampilkan **hingga 6–7 aksi** (`Edit Undangan`, `Kelola Tamu`, `Pratinjau`, `Salin Link`, `Ubah Tautan`, `Duplikasi`, `Arsipkan`). Untuk pengguna pemula dengan 1 undangan, tombol `Duplikasi`, `Ubah Tautan`, dan `Arsipkan` memenuhi ruang secara tidak perlu.
  - Status undangan tidak konsisten lintas layar (`Draft`, `Mode Draft`, `Siap Diterbitkan`, `Terbit`, `Terbit Publik`, `Sudah Terbit`, `Ada Draft Baru`, `Terbit · Ada Perubahan Belum Terbit`).
- **Rekomendasi:**
  - Saat masih 0 undangan, tampilkan panduan 3 langkah sederhana + 1 tombol besar **"Buat Undangan Pertama"**.
  - Di setiap kartu undangan, tampilkan **maksimal 2 tombol utama** (`Lanjutkan Edit` / `Buka Undangan` dan `Kelola Tamu`) + menu **`⋮ Lainnya`** untuk `Lihat Pratinjau`, `Salin Link`, `Ubah Alamat Link`, `Duplikasi`, dan `Arsipkan`.
  - Seragamkan status menjadi 4 label yang langsung dimengerti orang awam: **Belum Terbit** (draft), **Siap Dibayar / Diterbitkan**, **Aktif (Online)**, **Ada Perubahan Belum Disimpan Online** (perubahan belum dipublish ulang), dan **Diarsipkan**.

#### `/dashboard/billing` (`BillingClient.tsx`)
- **Masalah mental model:** Lebih terasa seperti dashboard resource server SaaS (`Batas Undangan`, `Kuota Tamu`, `Penyimpanan Media (MB)`, `Publikasi Live`, `Musik Latar`, `Lirik musik tersinkron (Lyrics Rail)`, `Lirik & Mini Game`, pengecek `Custom Domain`, dan kotak `Catatan Pembayaran` langsung di halaman paket).
- **Kesenjangan terhadap model bisnis:** User harus memilih undangan di dropdown *di dalam* halaman billing agar tahu status fitur per undangan (`hak akses fitur`).
- **Rekomendasi:** Jadikan alur pembayaran kontekstual **dari dalam undangan** (klik **"Terbitkan Undangan"** → ringkasan *"Undangan Rina & Bagas — Pilih Paket & Bayar"* → konfirmasi). Halaman `/dashboard/billing` disederhanakan menjadi **Riwayat Pembayaran & Status Undangan**.

---

### 4. Area Bisnis / Reseller

#### `/business/onboarding` & `/business/dashboard` (`BusinessOnboardingClient.tsx`, `BusinessDashboardClient.tsx`)
- **Masalah keterpisahan:** Karena `Mode Bisnis` muncul di header pelanggan biasa, pasangan pengantin bisa tidak sengaja masuk ke `/business/dashboard` dan disambut peringatan teknis: **`"Workspace Anda masih bertipe Personal. Lengkapi profil usaha untuk..."`**.
- **Beban istilah teknis:** `White Label`, `Reseller-Managed`, `Customer-Assisted`, `Slug Workspace`, `Draft Pesanan`, `Platform Cost`, `Buat Tautan Sekali Lihat`, *"pemilik workspace"*.
- **Rekomendasi:** Pisahkan total dari navigasi pasangan pengantin. Bila seorang user sudah menjadi mitra aktif (`reseller` / `whitelabel`), barulah tampilkan tombol switcher kecil *"Kelola Bisnis"*. Ganti istilah B2B teknis ke Bahasa Indonesia operasional usaha: *"Saya isikan untuk klien"* (`Reseller-Managed`), *"Kirim link agar klien isi sendiri"* (`Customer-Assisted`), *"Modal platform"* (`Platform Cost`), *"Link isi data klien"* (`Tautan Sekali Lihat`).

---

### 5. Invitation Builder / Editor (`InvitationWorkspaceClient.tsx`, `InvitationBuilder.tsx`, `VisualEditorStudio.tsx`, `InvitationOperationsPanel.tsx`)

Ini adalah **sumber kebingungan terbesar** di seluruh produk:

1. **5 Mode Terpisah di `/dashboard/[id]`:**
   - `builder` (**Builder** — 6 langkah)
   - `visual` (**Editor Lanjutan** — canvas multi-panel seperti Figma)
   - `edit` (**Form Cepat**)
   - `operations` (**Operasional** — Tamu, RSVP, Ucapan, Foto, Rundown, Analitik)
   - `preview` (**Pratinjau Draft**)
2. **Temuan Live `/e2e/builder` (`InvitationBuilder.tsx`):**
   - Header sticky setinggi **`102px` (Desktop/Tablet) / `94px` (Mobile)** menumpuk **8 tombol**: `Dashboard`, `Editor Lanjutan`, `1. Template`, `2. Isi Data`, `3. Foto`, `4. Personalisasi`, `5. Pratinjau`, `6. Publikasikan`.
   - Langkah `2. Isi Data` (`BuilderStepForms.tsx`) berisi **7 akordeon** yang **mencampur pengisian data** (nama mempelai, orang tua, jadwal acara, cerita cinta, hadiah) **dengan pilihan desain** (`LayoutVariantPicker`).
   - Langkah `6. Publikasikan` hanya memberi tautan keluar ke `/dashboard/billing` (`InvitationBuilder.tsx:854`) jika hak akses belum mencukupi, bukan alur checkout yang membimbing pengguna.
   - `Builder` tetap mengizinkan lompat langsung ke `Editor Lanjutan` di header kanan atas — menggoda pengguna awam masuk ke tampilan paling rumit!
3. **Temuan Live `/e2e/studio` (`VisualEditorStudio.tsx`):**
   - Header **`48px`** dijejali **`15` tombol di Desktop** (`Kembali ke Dashboard`, `Draft`, `Urungkan perubahan terakhir`, `Ulangi perubahan`, `Isi`, `Sampul`, `Musik`, `Desktop`, `Tablet`, `HP`, `Builder`, `Buka Form Cepat`, `Buka Operasional`, `Pratinjau`, `Publikasikan`) dan **`14` tombol di Tablet**.
   - **Banyak tombol terlalu kecil (sulit diklik & tidak ramah layar sentuh):**
     - Desktop: `Buka Form Cepat` (`29×32`), `Buka Operasional` (`29×32`), `Ciutkan panel Struktur` (`22×22`), `Geser urutan Kutipan` (`17×17`), `Sembunyikan Kutipan` (`19×19`).
     - Tablet: `Toggle checklist kesiapan` (`24×16`), `Tampilan Desktop` (`29×32`), `Tampilan Tablet` (`30×32`), `Geser ke atas/bawah` (`24–25×24`), `Sembunyikan/Kunci bagian` (`25×24`).
     - Mobile: `Urungkan` (`28×32`), `Ulangi` (`28×32`), `Isi` (`32×26`), `Mode Live` (`22×22`), `Geser ke atas` (`24×24`).
   - Terasa seperti perangkat lunak desain grafis profesional, bukan alat bantu pasangan pengantin mengisi undangan.
4. **Panel Tamu (`InvitationOperationsPanel.tsx`):**
   - Menggunakan label **`Operasional`** (`aria-label="Operasional undangan"`), padahal di mata pengguna itu hanyalah **"Tamu & RSVP"**.

---

### 6. Undangan Publik / Pengalaman Penerima (`/i/[slug]`)

- **Arsitektur yang sudah baik:** Route `/i/[slug]` benar-benar terpisah dari dashboard dan header SaaS (`DocumentInvitationView.tsx` → `DocumentRenderer.tsx`). Draft yang belum terbit mengembalikan `404` sehingga tidak bocor ke publik.
- **Catatan UX dari `InvitationShell.tsx` & `FloatingBar.tsx`:**
  - Toolbar melayang di bagian bawah (`FloatingBar.tsx`) dapat memuat **5 tombol ikon tanpa teks sekaligus**: Auto-scroll, Play/Jeda Musik, **Menu Ganti Tema (`ThemeMenuButton`)**, Game (`Catch the Love`), dan Photo Booth.
  - Untuk tamu undangan awam (termasuk orang tua / keluarga lebih tua), 5 ikon tanpa label + `LyricsRail` + `FloatingMusicWidget` berisiko terasa ramai atau membingungkan di layar HP `390px` (apalagi jika tombol tema dibiarkan aktif sehingga tamu bisa tidak sengaja mengubah warna undangan pengantin!).
- **Rekomendasi:** Defaultkan **Menu Ganti Tema untuk tamu = nonaktif** (`allowGuestThemeSwitch: false`) kecuali memang diminta pengantin, dan pertimbangkan label mikro/tooltip jelas serta maksimal 2–3 kontrol melayang inti (Musik, Auto-scroll, Photo Booth jika aktif).

---

## C. Analisis User Journey (5 Perjalanan Pengguna)

### Journey A — Pelanggan Baru (Pertama Kali Berkunjung → Mulai Mengisi)
- **Alur saat ini:** `/` → `/templates` → klik *Gunakan Template* → `/login` (*"Masuk ke Ruang Kerja"*) → `/register` → `/onboarding` (**diminta isi Nama Ruang Kerja, pilih template lagi, judul, slug, nama, tanggal**) → `/dashboard` → `/dashboard/[id]` (`1. Template` **lagi!** → `2. Isi Data`).
- **Jumlah lompatan tidak perlu:** **2 layar duplikatif** (`/onboarding` penuh + langkah `1. Template` berulang).
- **Titik drop-off tinggi:**
  1. Kebingungan di `/login` karena istilah *"Ruang Kerja"*.
  2. Kelelahan di `/onboarding` karena harus mengisi data awal + `slug` sebelum melihat undangannya sendiri.
  3. Rasa *"loh, kok pilih desain lagi?"* saat masuk builder.

### Journey B — Menerbitkan Undangan (Draft → Online & Dibagikan)
- **Alur saat ini:** `/dashboard/[id]` → klik `6. Publikasikan` → jika dibatasi paket/fitur, muncul banner menuju `/dashboard/billing` → harus memilih undangan di dropdown *di dalam* billing → baca tabel kuota & catatan pembayaran → kirim pesanan verifikasi → kembali ke `/dashboard/[id]` → publikasikan lagi → salin link `/i/[slug]`.
- **Friksi utama:** Pembayaran terasa **terputus** dari tombol *"Terbitkan"*. Tidak ada alur linear *Rangkuman Undangan → Pilih Paket → Bayar → Otomatis Terbit*.

### Journey C — Mengedit Undangan yang Sudah Aktif
- **Alur saat ini:** `/dashboard` → klik `Edit Undangan` → masuk ke `/dashboard/[id]` dengan 5 mode (`Builder`, `Editor Lanjutan`, `Form Cepat`, `Operasional`, `Pratinjau`). Setelah mengubah teks, status menjadi variasi *"Terbit · Ada Perubahan Belum Terbit"* / *"Ada Draft Baru"*, sehingga pengguna awam bisa mengira perubahannya sudah live padahal masih menunggu klik `Publikasikan`.
- **Friksi utama:** Sulit membedakan *"Sudah tersimpan sementara (belum kelihatan tamu)"* vs *"Sudah tayang ke tamu"*.

### Journey D — Membuat Undangan Kedua (1 Akun, Banyak Undangan)
- **Alur saat ini:** `/dashboard` → klik `Buat Undangan` → kembali mengisi `Judul`, `slug`, mempelai, tanggal, template → kelola lewat daftar kartu yang penuh 6–7 tombol aksi.
- **Friksi utama:** Di `/dashboard/billing`, pengguna harus memastikan dropdown undangan yang terpilih benar agar tidak salah membayar untuk undangan pertama. Perlu judul yang sangat tegas: *"Pembayaran untuk: [Judul Undangan]"*.

### Journey E — Calon Reseller / WO
- **Alur saat ini:** Melihat `Untuk Bisnis` di header publik → `/business` → login → masuk ke `/dashboard` biasa → klik **`Mode Bisnis`** di `WorkspaceHeader` → `/business/dashboard` (melihat peringatan *"Workspace Anda masih bertipe Personal"*) → `/business/onboarding` (*"Aktifkan Workspace Reseller"*) → kembali ke dashboard bisnis yang penuh istilah `Reseller-Managed`, `Customer-Assisted`, `Slug Workspace`, `Platform Cost`, `Tautan Sekali Lihat`.
- **Friksi utama:** Terlalu banyak lompatan antar dashboard personal dan bisnis, plus jargon internal arsitektur SaaS.

---

## D. Rekomendasi Arsitektur Informasi (IA)

Pisahkan aplikasi menjadi **3 ruang mental yang bersih** — bukan satu navigasi yang mencampur semuanya:

```text
1. SITUS PUBLIK (Fokus Calon Pengantin)
   Header: [KalaNikah]   Template · Contoh · Harga   [Masuk]
   - /                     Landing page ringkas & konversi
   - /templates            Galeri desain
   - /templates/[slug]     Preview desain live
   - /pricing              Ringkasan harga sederhana ("Draft gratis, bayar saat terbit")
   Footer (sekunder):      FAQ · Bantuan · Untuk WO & Jasa Undangan (/business)

2. APLIKASI PENGANTIN (Simple Workspace — default untuk akun personal)
   Header: [KalaNikah]   Undangan Saya · Pembayaran   [Akun / Keluar]
   - /dashboard            Daftar undangan (maks. 2 tombol utama per kartu + menu ⋮)
   - /dashboard/[id]       2 Tab Utama SAJA:
                           [Edit Undangan]  |  [Tamu & RSVP]
                           (Tombol kanan: [Lihat Hasil]  [Terbitkan])
   - /dashboard/billing    Riwayat pembayaran & status aktif per undangan
   * Mode Desain Bebas (VisualEditorStudio) tetap ada, tetapi diakses secara sadar
     dari dalam "Atur Tampilan → Sesuaikan tata letak lanjutan (Opsional)".

3. AREA MITRA BISNIS (Tersembunyi dari pasangan pengantin biasa)
   - Hanya muncul di header bila akun memang sudah mengaktifkan mode mitra,
     atau lewat tautan kecil di footer / menu akun ("Kelola Layanan Klien").
   - /business             Info & simulasi untuk WO / jasa undangan
   - /business/onboarding  Aktivasi usaha (bahasa non-teknis)
   - /business/dashboard   Kelola klien, pesanan, & link isi data klien
```

**Catatan:** Semua URL publik undangan (`/i/[slug]`, `/agung-tika`, `/[guest]`) **tetap terpisah penuh** tanpa header SaaS.

---

## E. Penyederhanaan Editor (Jawaban Eksplisit 7 Pertanyaan Kunci)

1. **Apakah 5 mode editor saat ini perlu digabung/disembunyikan?**  
   **Ya.** Hapus paparan 5 mode sejajar (`Builder`, `Editor Lanjutan`, `Form Cepat`, `Operasional`, `Pratinjau`). Jadikan **2 tab besar** saja di `/dashboard/[id]`: **`Edit Undangan`** dan **`Tamu & RSVP`** (`Operasional`), sementara **`Pratinjau`** & **`Terbitkan`** jadi tombol aksi utama di kanan atas. `Form Cepat` dilebur ke dalam alur edit utama. `Editor Lanjutan` tetap tersedia sebagai opsi progresif *"Sesuaikan tampilan bebas"* di dalam menu tampilan — **tidak dihapus**, hanya tidak dipamerkan di header utama!

2. **Bagaimana menyederhanakan langkah 1–6 di `InvitationBuilder`?**  
   Ubah menjadi **5 tahap yang terasa alami** (dan lompat otomatis ke tahap `Isi Data` bila pengguna sudah memilih desain dari `/templates`):
   1. **Data Acara** (mempelai, orang tua, jadwal & lokasi — *tanpa* pemilih layout desain di sini!)
   2. **Foto**
   3. **Tampilan & Musik** (ganti desain/warna, pilih lagu, aktif/nonaktif fitur dengan toggle visual — termasuk opsi *"Atur tata letak bebas"* bagi pengguna mahir)
   4. **Lihat Hasil** (preview full-screen layaknya HP tamu)
   5. **Terbitkan** (ringkasan status, alamat link, & bayar langsung bila belum aktif)

3. **Bagaimana memisahkan isi data dari pengaturan desain?**  
   Saat ini `BuilderStepForms.tsx` menyelipkan `LayoutVariantPicker` di tengah formulir pengisian data. **Pindahkan semua pilihan layout/gaya ke tab `Tampilan & Musik`.** Formulir `Data Acara` hanya berisi teks, tanggal, lokasi, dan angka agar pasangan bisa menyelesaikannya tanpa terganggu keputusan estetika.

4. **Apakah pengguna awam membutuhkan property inspector & `VisualEditorStudio` di layar pertama?**  
   **Tidak.** Property inspector, layer struktur, toggle `showHidden`, dan 15 tombol di header `48px` membuat pengguna awam merasa sedang memakai aplikasi desain profesional. Simpan kemampuan penuh tersebut di balik tombol sekunder **"Mode Desain Lanjutan"** dengan konfirmasi ringan (*"Untuk pengaturan posisi & detail blok lebih bebas"*).

5. **Bagaimana memperbaiki kepadatan kontrol & responsivitas mobile editor?**  
   - Turunkan kontrol header `/e2e/builder` dari **8 tombol (`94–102px`)** menjadi **1 baris ringkas (`56px`)**: `[←]` `[Judul Undangan]` `[Lihat]` `[Terbitkan]`, dengan step indicator sebagai strip ringan yang bisa digeser.
   - Di `/e2e/studio`, kelompokkan tombol `Desktop / Tablet / HP` dan `Isi / Sampul / Musik` agar tidak ada lagi tombol berukuran `17×17px` s.d. `29×32px` (standar target sentuh minimum `36px` desktop / `44px` mobile).
   - Di mobile, jadikan editor satu kolom penuh dengan tombol melayang bawah sederhana **`Simpan & Lihat Hasil`**, bukan menumpuk sidebar/panel properti.

6. **Bagaimana menjelaskan perbedaan *Draft / Tersimpan* vs *Sudah Terbit Online*?**  
   Hilangkan indikator `"Autosave"` teknis. Ganti dengan **2 status yang mudah dibaca di atas**:
   - **Tersimpan otomatis** (bukan tombol yang menuntut diklik)
   - Badge status jelas: **`Belum tayang`** / **`Tayang online`** / **`Ada perubahan belum ditayangkan`** + tombol **`Tayangkan Perubahan`**.

7. **Fitur editor mana yang harus dipertahankan 100% (tidak boleh dihapus)?**  
   Seluruh mesin teknis tetap utuh: `InvitationDocumentV1`, `DocumentRenderer`, `Component Registry`, 6 template independen, `autosave`, `undo/redo`, unggah & crop foto, musik & lirik, pengaturan section lengkap, serta `VisualEditorStudio` sebagai *Mode Desain Lanjutan*.

---

## F. Audit Terminologi (Istilah Teknis → Bahasa Awam)

| Istilah Saat Ini | Lokasi Ditemukan (Sumber Aktual) | Mengapa Membingungkan? | Pengganti Bahasa Awam |
|---|---|---|---|
| **Ruang Kerja / Workspace** | `LoginFormClient.tsx:271` (*"Masuk ke Ruang Kerja"*), `OnboardingClient.tsx:151,171`, `DashboardClient.tsx:333,622`, `WorkspaceHeader.tsx:70` | Terdengar seperti software kantor/Slack/Notion, bukan undangan pernikahan. | **Akun KalaNikah** / **Undangan Saya** (hapus input *"Nama Ruang Kerja"* dari onboarding personal) |
| **Slug / `/i/nama-pasangan`** | `DashboardClient.tsx:610` (*"Cari judul atau slug..."*), `OnboardingClient.tsx:269`, `BusinessDashboardClient.tsx:1208` | Istilah teknis URL developer; pengguna awam tidak tahu apa itu "slug". | **Alamat Link Undangan** (mis. *"Cari nama pasangan atau link..."*) |
| **Builder / Form Cepat / Editor Lanjutan** | `InvitationWorkspaceClient.tsx`, `InvitationBuilder.tsx:295`, `VisualEditorStudio.tsx` | Tiga nama berbeda untuk melakukan hal yang sama (mengedit undangan). | **Edit Undangan** (utama) & **Mode Desain Lanjutan** (opsional) |
| **Operasional** | `InvitationOperationsPanel.tsx:578`, `VisualEditorStudio.tsx` (*"Buka Operasional"*) | Terdengar seperti manajemen pabrik atau tim event profesional. | **Tamu & RSVP** |
| **Mode Draft / Ada Draft Baru** | `BillingClient.tsx:253`, `InvitationBuilder.tsx`, `DashboardClient.tsx` | Kata "draft" sering membingungkan apakah sudah tersimpan atau belum. | **Belum Tayang** / **Ada Perubahan Belum Ditayangkan** |
| **Publikasikan / Publish** | `InvitationBuilder.tsx`, `VisualEditorStudio.tsx`, `DashboardClient.tsx` | Bisa disederhanakan agar lebih hangat & langsung menggambarkan hasil ke tamu. | **Tayangkan Undangan** / **Tayangkan Perubahan** |
| **Autosave** | `InvitationBuilder.tsx:189`, `VisualEditorStudio.tsx` | Istilah Inggris teknis di UI Indonesia. | **Tersimpan otomatis** |
| **Lyrics Rail / Lirik musik tersinkron** | `app/pricing/page.tsx:37`, `BillingClient.tsx:63` | Nama komponen internal bocor langsung ke halaman harga! | **Lirik lagu berjalan** |
| **Hak Akses Fitur (Entitlements)** | `BillingClient.tsx:483` | Jargon sistem otorisasi SaaS. | **Fitur terbuka setelah pembayaran dikonfirmasi** |
| **Duplikasi** | `DashboardClient.tsx:823` | Cukup teknis untuk pengguna baru dengan 1 undangan. | **Salin sebagai Undangan Baru** (sembunyikan di menu `⋮`) |
| **Arsipkan** | `DashboardClient.tsx:836,854` | Tidak selalu jelas apakah terhapus permanen atau bisa dikembalikan. | **Simpan ke Arsip** (dengan keterangan *"bisa dibuka lagi"*) |
| **Mode Bisnis** | `WorkspaceHeader.tsx:24` | Muncul di header calon pengantin biasa. | Sembunyikan untuk akun personal; tampilkan sebagai **Kelola Klien** khusus mitra aktif |
| **White Label** | `BusinessDashboardClient.tsx:359` | Istilah B2B yang tidak dipahami pemula. | **Pakai Merek & Domain Sendiri** (dengan catatan kecil *White Label*) |
| **Reseller-Managed / Customer-Assisted** | `BusinessDashboardClient.tsx` | Bahasa Inggris teknis arsitektur alur. | **Saya isikan untuk klien** / **Klien isi sendiri lewat link** |
| **Buat Tautan Sekali Lihat** | `BusinessDashboardClient.tsx:1089` | Terdengar seperti fitur keamanan pesan rahasia, padahal tujuannya mengirim link edit ke klien. | **Buat Link Isi Data Klien** |
| **Draft Pesanan / Platform Cost** | `BusinessDashboardClient.tsx` | Campuran Inggris–Indonesia internal billing. | **Pesanan Belum Lunas** / **Harga Dasar** |
| **Add-on Acara & Domain** | `app/pricing/page.tsx:315` | Terdengar seperti paket server/hosting. | **Tambahan Opsional** (mis. *Gunakan Alamat Website Sendiri*) |

---

## G. Matriks Prioritas UX (`P0` – `P3`)

> Memisahkan **masalah alur / arsitektur informasi / beban kognitif** dari **masalah polesan visual / ukuran tombol**.

| Prioritas | Kategori | Masalah | Dampak ke Pengguna | Lokasi Utama |
|---|---|---|---|---|
| **P0** | **Alur & IA** | Fragmentasi 5 mode di `/dashboard/[id]` (`Builder`, `Editor Lanjutan`, `Form Cepat`, `Operasional`, `Pratinjau`). | Pengguna bingung harus mulai dari mana & takut merusak tampilan. | `InvitationWorkspaceClient.tsx`, `InvitationBuilder.tsx`, `VisualEditorStudio.tsx` |
| **P0** | **Alur & IA** | Pemilihan template berulang 3 kali (`/templates` → `/onboarding` → Builder step `1. Template`). | Frustrasi dan merasa sistem tidak menyimpan pilihan. | `OnboardingClient.tsx`, `InvitationBuilder.tsx` |
| **P0** | **Alur & Bisnis** | Langkah `6. Publikasikan` terputus dari pembayaran (`/dashboard/billing` terasa seperti panel kuota SaaS). | Drop-off tepat di momen konversi pembayaran. | `InvitationBuilder.tsx:854`, `BillingClient.tsx` |
| **P1** | **IA & Navigasi** | `Mode Bisnis` tampil di `WorkspaceHeader` untuk *semua* akun personal; `Untuk Bisnis` sejajar di `PublicHeader`. | Pasangan pengantin bingung apakah salah masuk halaman bisnis. | `WorkspaceHeader.tsx:24`, `PublicHeader.tsx:16` |
| **P1** | **Terminologi** | Bahasa internal/SaaS (`Ruang Kerja`, `slug`, `Operasional`, `Lyrics Rail`, `Hak Akses`, `Tautan Sekali Lihat`, `Reseller-Managed`). | Pengguna awam harus menebak maksud tombol & label. | `LoginFormClient.tsx`, `OnboardingClient.tsx`, `DashboardClient.tsx`, `BillingClient.tsx`, `BusinessDashboardClient.tsx`, `app/pricing/page.tsx` |
| **P1** | **Kognitif** | `/onboarding` meminta `Nama Ruang Kerja` + form lengkap yang duplikatif dengan modal `/dashboard`. | Memperlambat waktu dari daftar hingga melihat undangan pertama. | `OnboardingClient.tsx` |
| **P1** | **Visual / Responsif (Bug Nyata)** | Overflow horizontal **`41px` di Tablet `768×1024`** pada `/pricing` akibat badge `PALING POPULER`. | Layout terpotong / bergeser ke samping di iPad / tablet. | `app/pricing/page.tsx:62` |
| **P1** | **Kognitif** | `BuilderStepForms.tsx` mencampur form isi data dengan pilihan layout desain (`LayoutVariantPicker`). | Memecah fokus saat mengisi nama/tanggal acara. | `BuilderStepForms.tsx`, `InvitationBuilder.tsx` |
| **P2** | **Kognitif** | Kartu undangan di `/dashboard` menampilkan hingga 6–7 aksi sekaligus. | Tampilan padat & menakutkan bagi pemilik 1 undangan. | `DashboardClient.tsx` |
| **P2** | **Visual / Touch Target** | Header `/e2e/studio` memuat **15 tombol di `48px`** + tombol mikro `17×17px` s.d. `29×32px`; header `/e2e/builder` `94–102px` dengan 8 tombol. | Sulit diklik, rawan salah pencet di tablet/HP. | `VisualEditorStudio.tsx`, `InvitationBuilder.tsx` |
| **P2** | **Visual / Panjang Halaman** | `/` di mobile sepanjang **`10.105px` (12 layar)** dengan tautan kartu hanya `16px` tinggi; CTA `/pricing` hanya `23px` tinggi. | Kelelahan menggulir & sulit disentuh jari di HP. | `app/page.tsx`, `app/pricing/page.tsx` |
| **P2** | **Kognitif (Penerima)** | `FloatingBar.tsx` di `/i/[slug]` dapat memuat 5 ikon tanpa teks (termasuk Ganti Tema untuk tamu). | Berpotensi membingungkan tamu undangan yang lebih tua. | `InvitationShell.tsx`, `FloatingBar.tsx` |
| **P3** | **Visual / Polish** | Penyederhanaan teks H1 landing page & penyembunyian *Matriks Perbandingan* panjang `/pricing` di balik toggle. | Konversi lebih hangat dan halaman lebih lapang. | `app/page.tsx`, `app/pricing/page.tsx` |
| **P3** | **Konsistensi Status** | Menyeragamkan 8 variasi label status undangan menjadi 4 label baku. | Pengguna langsung tahu apakah undangannya sedang tayang atau belum. | `DashboardClient.tsx`, `InvitationBuilder.tsx`, `BillingClient.tsx` |

---

## H. Alur Pengguna yang Direkomendasikan (End-to-End)

```text
  [1. Pengunjung Baru di /]
         │  (1 CTA utama: "Pilih Desain & Mulai Gratis")
         ▼
  [2. Galeri Desain /templates] ──► (Opsional) [Lihat Contoh Live]
         │  Klik "Pilih Desain Ini" (pilihan desain disimpan)
         ▼
  [3. Masuk / Daftar Singkat]  ("Masuk ke KalaNikah" — email atau Google)
         │  Otomatis buat akun & draft undangan baru dengan desain terpilih
         │  (TANPA layar "Nama Ruang Kerja" & TANPA pilih desain ulang!)
         ▼
  [4. Editor Utama Sederhana: /dashboard/[id]]
         ├── Tab [Edit Undangan] (4 langkah jelas + tombol "Lihat Hasil"):
         │     1. Data Acara  (nama, orang tua, tanggal, lokasi)
         │     2. Foto
         │     3. Tampilan & Musik  (ganti desain/warna, lagu, fitur)
         │        └─► Tautan opsional: "Atur tata letak lanjutan" (VisualEditorStudio)
         │     4. Tayangkan Undangan
         │        ├─ Belum lunas? ──► Ringkasan "Undangan [Nama]" → Pilih Paket → Bayar
         │        └─ Sudah lunas? ──► 1 klik "Tayangkan Sekarang"
         └── Tab [Tamu & RSVP] (Daftar tamu, link WA, RSVP, ucapan, rundown, analitik)
         ▼
  [5. Undangan Aktif & Dibagikan (/i/[slug])]
         │  Kartu sukses langsung muncul:
         │  [Salin Link]  [Kirim via WhatsApp]  [Kelola Tamu]
         ▼
  [6. Edit Ulang Kapan Saja]
         │  Ubah data → "Tersimpan otomatis" → Status "Ada perubahan belum ditayangkan"
         │  → klik "Tayangkan Perubahan" (tanpa bayar ulang jika dalam paket yang sama)
```

---

## I. Roadmap Implementasi Bertahap (Aman & Non-Destruktif)

Seluruh fase di bawah **mempertahankan 100%** `InvitationDocumentV1`, `DocumentRenderer`, 6 template yang ada, seluruh URL publik (`/i/[slug]`, `/agung-tika`, `/[guest]`), dan kemampuan `VisualEditorStudio`.

1. **Fase A — Quick Wins Bahasa, Status & Bug Responsif (Risiko Rendah)**
   - Perbaiki bug overflow **`41px` di `/pricing` Tablet (`768×1024`)**.
   - Perbesar tinggi target sentuh tautan utama di `/`, `/pricing`, dan `/login` (minimal `36–44px`).
   - Lakukan *copy pass* serentak untuk menghapus istilah teknis (`Ruang Kerja` → `Akun KalaNikah`, `slug` → `Alamat Link`, `Operasional` → `Tamu & RSVP`, `Lyrics Rail` → `Lirik lagu berjalan`, `Mode Draft` → `Belum Tayang`, dll.) dan seragamkan 4 label status undangan.

2. **Fase B — Pemisahan Navigasi Personal vs Bisnis (Risiko Rendah–Sedang)**
   - Sembunyikan **`Mode Bisnis`** dari `WorkspaceHeader` untuk akun `tenant_type = 'personal'`; tampilkan hanya bagi mitra aktif atau lewat menu akun/footer.
   - Turunkan bobot **`Untuk Bisnis`** di `PublicHeader` (pindahkan ke footer / tautan sekunder bawah landing page).

3. **Fase C — Hapus Duplikasi Onboarding & Pemilihan Template (Risiko Sedang)**
   - Otomatiskan pembuatan workspace personal saat register; hapus field `Nama Ruang Kerja` dan input slug/template duplikatif dari jalur pelanggan langsung.
   - Saat user membawa `?template=...` dari `/templates`, langsung buat draft dengan desain tersebut dan buka langkah **Data Acara** (bukan `1. Template`).

4. **Fase D — Konsolidasi Navigasi `/dashboard` & `/dashboard/[id]` (Risiko Sedang)**
   - Sederhanakan kartu undangan di `/dashboard` menjadi 2 tombol utama + menu `⋮ Lainnya`.
   - Sederhanakan `/dashboard/[id]` menjadi 2 tab utama (**`Edit Undangan`** | **`Tamu & RSVP`**) + aksi kanan (**`Lihat Hasil`** | **`Tayangkan`**).
   - Pisahkan `LayoutVariantPicker` keluar dari `BuilderStepForms.tsx` ke langkah **`Tampilan & Musik`**.
   - Simpan `VisualEditorStudio` di balik tautan sekunder **"Mode Desain Lanjutan"** dan perbesar tombol mikro (`17–29px` → min `36px`).

5. **Fase E — Satukan Checkout ke Langkah `Tayangkan` & Rampingkan Landing/Penerima (Risiko Sedang)**
   - Hubungkan langkah `Tayangkan` dengan ringkasan pembayaran per undangan sehingga pengguna tidak harus berpindah ke halaman kuota SaaS.
   - Sederhanakan `/dashboard/billing` menjadi halaman riwayat pembayaran & status aktif per undangan.
   - Rampingkan tinggi mobile landing page `/` (dari ~12 layar menjadi ~5–6 layar terfokus).
   - Rapikan default `FloatingBar` di `/i/[slug]` (default `allowGuestThemeSwitch: false`).

---

## Ringkasan Keputusan Terbuka (Jangan Diubah Tanpa Persetujuan Produk)

Dokumen ini **tidak mengasumsikan atau mengarang** harga, durasi publikasi, kebijakan refund, skema komisi reseller, maupun alur verifikasi pembayaran otomatis/manual (`OD-01` s.d. `OD-08`). Semua penyederhanaan UI pembayaran di Fase E harus tetap mengikuti kebijakan bisnis final yang ditetapkan pemilik produk.
