# Perjalanan Pengguna (User Journeys) — KalaNikah

> **Status Dokumen:** Perencanaan UX & Flow (Hasil Audit Repository Aktual)
> **Keterangan Status:** `[ADA]` = sudah tersedia di repo, `[PARSIAL]` = ada sebagian / butuh penyesuaian, `[RENCANA]` = belum diimplementasikan.

---

## 1. Perjalanan A — Direct Customer (Pasangan Pengantin)

### 1.1 Landing Page (`/`) — `[PARSIAL]`
- **Kondisi Aktual:** `app/page.tsx` sudah memiliki brand identity KalaNikah, hero section, CTA *Buat Undangan Gratis* dan *Lihat Contoh Undangan* (`/i/nadia-dimas`), galeri template, 4 langkah cara kerja, 4 kapabilitas inti, dan paket harga dari database (`listActivePackages`).
- **Gap vs Target:**
  - CTA utama mengarah ke `/login?next=%2Fdashboard` (belum ada tombol sekunder eksplisit *Lihat Template* di hero).
  - Belum ada section **FAQ** dan **Business / Reseller** (`/business`).
  - Narasi masih sebagian menyebut istilah produk/teknis seperti *Visual Studio* dan `/i/slug` alih-alih murni berorientasi manfaat bagi pasangan.
- **Target Flow:** Brand Identity → Hero (CTA *Buat Undangan* + *Lihat Template*) → Galeri Template → Cara Kerja → Fitur Undangan → Contoh Undangan → Pricing → FAQ → Reseller Teaser → Footer.

### 1.2 Galeri Template (`/templates` & `/templates/[slug]`) — `[PARSIAL]`
- **Kondisi Aktual:** `app/templates/page.tsx` dan `src/components/templates/TemplatesGalleryClient.tsx` sudah memiliki filter kategori (`editorial`, `botanical`, `minimal`, `classic`), pencarian, tombol *Pratinjau*, dan alur retensi pilihan template lewat query string.
- **Gap vs Target:**
  - `TEMPLATE_CATALOG` sudah punya `tier: "free" | "premium"` (3 gratis, 3 premium), namun **belum diteruskan** ke `PublicTemplateSummary` di `app/templates/page.tsx` dan belum ada filter **Free / Premium** maupun lencana tier pada kartu.
  - Perlu verifikasi E2E bahwa parameter `?template=<key>` tetap utuh melewati `/register` → verifikasi email `/auth/callback` → `/onboarding` → pembuatan draft.

### 1.3 Autentikasi (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`) — `[PARSIAL]`
- **Kondisi Aktual:** Email/password, registrasi, konfirmasi email, resend verification, lupa password, dan reset password sudah tersedia (`app/api/auth/*`). Setelah verifikasi, `/auth/callback` memanggil `ensurePersonalWorkspaceForUser`.
- **Gap vs Target:**
  - **Belum ada Google OAuth (`signInWithOAuth`)** di seluruh kode (`src/` & `app/`).
  - Pastikan form registrasi tetap seminimal mungkin (nama panggilan/email/password saja; tanpa permintaan profil pernikahan berlebihan sebelum onboarding).

### 1.4 Customer Dashboard (`/dashboard`) — `[PARSIAL]`
- **Kondisi Aktual:** Menampilkan daftar undangan dalam workspace pengguna (`listUserInvitations`), tombol buat undangan baru, akses ke `/dashboard/[invitationId]` dan `/dashboard/billing`.
- **Gap vs Target:**
  - Jika `BILLING_ENFORCEMENT=strict`, `POST /api/dashboard/invitations` saat ini membatasi jumlah undangan dengan `checkCanCreateInvitation` (`maxInvitations: 1` pada `free-draft`). Harus diubah agar **pembuatan draft tidak dibatasi artifisial**.
  - Belum ada endpoint & UI **hapus / arsipkan** undangan secara eksplisit (`DELETE` atau `status = 'archived'` di `app/api/dashboard/invitations/[id]/route.ts`).
  - Status pembayaran per undangan belum tampil langsung pada kartu daftar undangan.

### 1.5 Invitation Builder (`/dashboard/[invitationId]`) — `[ADA / STABIL]`
Enam tahap dengan pemisahan tanggung jawab tunggal (dipertahankan):
1. **Template:** Pilih & ganti desain dari 6 template (data teks & foto tetap terjaga).
2. **Isi Data:** Data mempelai, orang tua, acara, lokasi, cerita cinta, RSVP, hadiah digital, kutipan/penutup. Tanpa upload foto atau konfigurasi musik.
3. **Foto:** Pusat tunggal upload, koleksi, crop, zoom, rotasi, focal point, dan galeri foto.
4. **Personalisasi:** Musik latar (gratis), lirik tersinkron (premium), countdown, mini-game *Catch the Love* (premium), PhotoBooth/Wall, dan floating bar.
5. **Pratinjau:** Render langsung menggunakan `DocumentRenderer` (identik dengan produksi), pilihan mode mobile/desktop & sampul/isi.
6. **Publikasikan:** Ringkasan kesiapan (`evaluatePublicationReadiness`), pengecekan konflik fitur premium (`evaluatePremiumPublishConflicts`), pilihan alamat/slug, pembayaran, dan aksi terbit.

> Catatan: `VisualEditorStudio` tetap tersedia sebagai mode lanjutan opsional tanpa mengganggu alur 6 tahap bagi pengguna awam.

### 1.6 Publication & Payment Flow — `[PARSIAL]`
- **Target Flow Sebelum Bayar:**
  1. Cek kelengkapan data undangan & pratinjau akhir.
  2. Pilih/validasi slug (cek ketersediaan di namespace `domain + slug`, plus blokir *reserved slugs*).
  3. Tampilkan ringkasan fitur yang dipakai (mis. template premium, lirik, mini-game, PhotoWall) dan paket yang sesuai beserta **masa publikasi** (jika kebijakan durasi sudah final).
  4. Buat order server-side (`POST /api/dashboard/orders` dengan `invitationId` wajib).
- **Target Flow Setelah Bayar:**
  1. Gateway mengirim webhook terverifikasi → server memvalidasi signature, nominal, dan idempotency (`order_events`).
  2. Server mengaktifkan `entitlements` yang terikat ke **`invitation_id`** tersebut.
  3. Server mempromosikan snapshot draft tervalidasi menjadi `published_revision_id` & `status = 'published'` (atau memberi status siap-terbit jika data belum lengkap).
  4. Tampilkan halaman sukses dengan tautan publik, tombol **Kelola Undangan**, **Bagikan Undangan** (salin link / WhatsApp), dan **Buka Pratinjau**.
- **Gap Aktual:**
  - `processVerifiedBillingWebhook` belum mengikat/memvalidasi `invitation_id` dan belum memicu aktivasi publikasi otomatis.
  - Belum ada pemilihan/perubahan slug di tahap Publikasikan setelah undangan dibuat.

### 1.7 Post-Publication Editing — `[ADA / PERLU PENYEMPURNAAN]`
- **Kondisi Aktual:** `saveInvitationDraft` hanya membuat revisi baru dan memindahkan `draft_revision_id`; **`published_revision_id` dan `status` tidak pernah tersentuh.** Tamu tetap melihat versi terbit terakhir sampai pengguna menekan *Terbitkan Perubahan*.
- **Yang Perlu Dilengkapi:**
  - UI yang jelas menunjukkan status *"Ada perubahan belum diterbitkan"* (`hasUnpublishedChanges` sudah dihitung di `mapInvitationRow`) + tombol *Terbitkan Perubahan* (tanpa bayar ulang bila masih dalam entitlement yang sama).
  - Penggantian template dalam entitlement yang sama bebas biaya publikasi ulang.
  - Jika pengguna mengubah template/fitur ke tier di atas entitlement, tampilkan jalur *upgrade* non-destruktif tanpa menghapus konfigurasi draft.

---

## 2. Perjalanan B — Reseller Tenant `[RENCANA]`

### 2.1 Business Landing (`/business`) — `[RENCANA]`
Menjelaskan alur kerja reseller, manfaat menggunakan core engine KalaNikah, fitur manajemen pelanggan, simulasi margin (ditandai sebagai kalkulator contoh tanpa mengunci angka resmi), paket bisnis (pending keputusan harga), alur pendaftaran, dan FAQ.

### 2.2 Reseller Onboarding (Bertahap) — `[RENCANA]`
1. Daftar / masuk akun KalaNikah biasa (reuse auth yang sama).
2. Buat profil bisnis (`tenants` dengan `type = 'reseller'`): nama bisnis, logo, kontak WhatsApp/email, deskripsi singkat.
3. Konfigurasi branding dasar (warna aksen, footer credit, template unggulan) dan preferensi harga jual reseller.
4. Masuk ke Business Dashboard (`/business/dashboard`).

### 2.3 Manajemen Pelanggan & Dua Model Kerja — `[RENCANA]`
- Reseller menambahkan data pelanggan (`customers`) → membuat pesanan reseller (`reseller_orders`) → memilih template → membuat draft undangan pelanggan di bawah `tenant_id` reseller.
- **Model 1 — Reseller-Managed:** Reseller mengisi data, foto, dan personalisasi menggunakan `InvitationBuilder` yang sama, lalu mengaktifkan publikasi setelah biaya layanan KalaNikah terpenuhi.
- **Model 2 — Customer-Assisted:** Reseller mengirim tautan aman sekali-pakai/bermasa-berlaku (`/share/edit/[token]`) agar pasangan dapat mengisi data & mengunggah foto sendiri **tanpa membuat akun KalaNikah**. Reseller dapat mencabut token kapan saja, meninjau hasil akhir, dan melakukan publikasi.

### 2.4 Transaksi & Pemisahan Harga — `[RENCANA]`
- Reseller mencatat harga jual ke pelanggan secara terpisah dari biaya layanan KalaNikah (gross jual − biaya platform = margin reseller).
- Pembayaran pelanggan ke reseller dan tagihan reseller ke KalaNikah dicatat di tabel terpisah agar tidak pernah bercampur antar-tenant maupun dengan transaksi Direct Customer.

---

## 3. Perjalanan C — White-Label Partner `[RENCANA JANGKA PANJANG]`

1. Tenant di-upgrade/di-provision ke `type = 'whitelabel'`.
2. Partner mendaftarkan custom domain (mis. `andibisnis.com`) dan menyelesaikan verifikasi DNS TXT (`_undangan-verify`).
3. Partner mengatur branding penuh (logo, favicon, warna, domain email/WhatsApp support, footer tanpa KalaNikah).
4. Partner memilih subset katalog template yang ditawarkan dan menetapkan daftar harga sendiri.
5. Seluruh undangan pelanggan partner diakses di `andibisnis.com/<slug>`, sepenuhnya terisolasi dari `kalanikah.id` maupun `budibisnis.com`.
6. Core engine, builder, renderer, RSVP, dan PhotoBooth tetap satu implementasi.

---

## 4. Ringkasan Peta Route (Aktual vs Target)

| Route | Status | Catatan |
|---|---|---|
| `/` | `[PARSIAL]` | Perlu FAQ, section `/business`, penyesuaian copy manfaat |
| `/templates`, `/templates/[slug]` | `[PARSIAL]` | Perlu filter & badge `Free/Premium` |
| `/pricing` | `[ADA]` | Menampilkan paket dari DB (`packages`); harga masih seed placeholder |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | `[PARSIAL]` | Email/password aktif; Google OAuth belum ada |
| `/onboarding` | `[ADA]` | Pembuatan workspace & undangan pertama |
| `/dashboard` | `[PARSIAL]` | Perlu status bayar per undangan & arsip/hapus |
| `/dashboard/[invitationId]` | `[ADA]` | 6-step builder + mode `VisualEditorStudio` |
| `/dashboard/billing` | `[PARSIAL]` | Perlu scoping per undangan (bukan workspace) |
| `/i/[slug]`, `/i/[slug]/[guest]`, `/i/[slug]/booth`, `/i/[slug]/wall` | `[ADA]` | Perlu migrasi ke resolusi `domain + slug` + redirect slug lama |
| `/platform-admin` | `[ADA]` | Super-admin platform berbasis `profiles.platform_role` |
| `/business`, `/business/onboarding`, `/business/dashboard/*` | `[RENCANA]` | Jalur khusus Reseller Tenant |
| `/share/edit/[token]` | `[RENCANA]` | Pengisian customer-assisted tanpa akun |
| `/admin`, `/agung-tika`, `/[guest]` | `[LEGACY]` | Dipertahankan sementara sampai migrasi selesai |
