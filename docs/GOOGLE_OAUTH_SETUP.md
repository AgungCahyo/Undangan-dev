# Panduan Konfigurasi Google OAuth — KalaNikah (Supabase Auth)

Dokumen ini menjelaskan langkah manual untuk mengaktifkan fitur **Login / Daftar dengan Google** menggunakan **Supabase Auth (PKCE Flow)** pada aplikasi KalaNikah.

> **Status Verifikasi**: Implementasi kode frontend & server (`GoogleOAuthButton`, `createBrowserSupabaseClient`, `proxy.ts`, `/auth/callback`, error mapping, dan dokumentasi) sudah tersedia di repositori. **Google OAuth belum dapat digunakan di staging/production sebelum konfigurasi Google Cloud Console dan Supabase Dashboard berikut benar-benar diaktifkan dan diuji dengan kredensial live.**

---

## 1. Arsitektur Alur PKCE di KalaNikah

1. Pengguna menekan tombol **Lanjutkan dengan Google** (`/login`) atau **Daftar dengan Google** (`/register`).
2. `GoogleOAuthButton` memanggil `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } })` melalui `@supabase/ssr` (`flowType: "pkce"`).
3. Supabase mengarahkan pengguna ke layar izin Google.
4. Setelah disetujui, Google mengarahkan kembali ke callback milik Supabase:
   `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
5. Supabase memverifikasi identitas Google dan mengarahkan browser ke callback aplikasi KalaNikah:
   `<APP_ORIGIN>/auth/callback?intent=<signin|signup>&next=<SAFE_RELATIVE_PATH>`
6. Route handler [`app/auth/callback/route.ts`](../app/auth/callback/route.ts) menukar authorization `code` dengan session cookie HTTP-only via `exchangeCodeForSession(code)`, lalu:
   - Memanggil `ensurePersonalWorkspaceForUser()` secara *idempotent* (tidak menimpa workspace yang sudah ada, tidak membuat akun reseller otomatis, dan tidak mengubah `platform_role`).
   - Memvalidasi tujuan redirect menggunakan `safeAuthNextPath()` untuk mencegah *open redirect* dan *redirect loop*.
   - Mengarahkan pengguna lama yang sudah memiliki undangan langsung ke `/dashboard`, dan pengguna baru ke `/onboarding` (atau tujuan `next` yang diminta).

---

## 2. Langkah di Google Cloud Console

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan pilih/buat project.
2. Buka **APIs & Services → OAuth consent screen**:
   - **User Type**: `External`
   - **App name**: `KalaNikah`
   - **User support email**: email pengelola resmi Anda
   - **Authorized domains**: tambahkan domain produksi Anda (serta domain Supabase jika diminta)
   - **Scopes**: cukup gunakan scope standar `openid`, `.../auth/userinfo.email`, dan `.../auth/userinfo.profile`
   - Tambahkan **Test users** selama status masih *Testing*, lalu ubah ke **In production** sebelum dibuka untuk publik.
3. Buka **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - **Application type**: `Web application`
   - **Name**: `KalaNikah Web (Supabase Auth)`
   - **Authorized JavaScript origins** (isi sesuai environment yang aktif):
     - Local development: `http://localhost:3000`
     - Staging / AI Studio Dev: `https://ais-dev-7hysut6mqacussqghi2qis-357379451347.asia-northeast1.run.app`
     - Staging / AI Studio Preview: `https://ais-pre-7hysut6mqacussqghi2qis-357379451347.asia-northeast1.run.app`
     - Production: `https://<DOMAIN_PRODUKSI_ANDA>`
   - **Authorized redirect URIs**:
     - Wajib daftarkan callback **Supabase Auth** (ganti `<PROJECT_REF>` dengan Project Ref proyek Supabase Anda):
       `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
     - *(Jangan mengisi `/auth/callback` aplikasi di field ini — callback aplikasi didaftarkan di Supabase Redirect URLs pada langkah berikutnya.)*
4. Simpan dan catat:
   - **Client ID**
   - **Client Secret** *(jangan pernah diletakkan di `.env.local` frontend dengan prefix `NEXT_PUBLIC_`)*

---

## 3. Langkah di Supabase Dashboard

### A. Aktifkan Google Provider
1. Buka **Authentication → Providers → Google**.
2. Aktifkan toggle **Enable Sign in with Google**.
3. Masukkan **Client ID** dan **Client Secret** dari Google Cloud Console.
4. Pastikan **Redirect URL** yang ditampilkan Supabase cocok persis dengan Authorized Redirect URI di Google Cloud Console (`https://<PROJECT_REF>.supabase.co/auth/v1/callback`).
5. Simpan perubahan.

### B. URL Configuration & Redirect Allowlist
Buka **Authentication → URL Configuration**:

- **Site URL**:
  - Development lokal: `http://localhost:3000`
  - Production: `https://<DOMAIN_PRODUKSI_ANDA>`

- **Redirect URLs (Allowlist)** — pisahkan per environment:
  - **Development (lokal)**:
    - `http://localhost:3000/auth/callback`
    - `http://localhost:3000/auth/callback?**`
  - **Staging (AI Studio preview/dev)**:
    - `https://ais-dev-7hysut6mqacussqghi2qis-357379451347.asia-northeast1.run.app/auth/callback`
    - `https://ais-dev-7hysut6mqacussqghi2qis-357379451347.asia-northeast1.run.app/auth/callback?**`
    - `https://ais-pre-7hysut6mqacussqghi2qis-357379451347.asia-northeast1.run.app/auth/callback`
    - `https://ais-pre-7hysut6mqacussqghi2qis-357379451347.asia-northeast1.run.app/auth/callback?**`
  - **Production**:
    - `https://<DOMAIN_PRODUKSI_ANDA>/auth/callback`
    - `https://<DOMAIN_PRODUKSI_ANDA>/auth/callback?**`

*(Menggunakan pola `?**` atau tanpa query string tergantung versi Supabase Auth; pastikan URL callback dengan parameter `?intent=...&next=...` diterima.)*

---

## 4. Environment Variables

Pastikan variabel berikut terisi di `.env.local` (development) atau secret manager hosting (staging/production). **Jangan pernah mengisi nilai rahasia ke dalam repositori git.**

| Variabel | Scope | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public + Server | URL proyek Supabase (`https://<PROJECT_REF>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public + Server | Anon public key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Wajib untuk pembuatan workspace awal *idempotent* & operasi server-side |
| `NEXT_PUBLIC_SITE_URL` | Public + Server | Origin kanonis aplikasi (tanpa trailing slash) |
| `NEXT_PUBLIC_ALLOW_SIGNUP` | Public + Server | `true` untuk membuka pendaftaran baru (`false` untuk menutup) |

> **Catatan keamanan**: Google `Client Secret` **tidak** diperlukan di environment variable Next.js karena seluruh pertukaran token dengan Google dikelola langsung oleh Supabase Auth.

---

## 5. Account Linking & Perilaku Email yang Sama

- Secara default, Supabase Auth melakukan **automatic identity linking** apabila email dari Google sudah terverifikasi dan cocok dengan akun email/password yang sudah ada.
  - Hasilnya: `auth.users.id` **tetap sama**, sehingga `profiles`, workspace Personal, workspace Reseller, daftar undangan, riwayat transaksi Midtrans, saldo poin, dan entitlement **tidak terduplikasi dan tidak hilang**.
- Apabila project Supabase menonaktifkan automatic linking atau mengembalikan error `identity_already_exists` / konflik provider, KalaNikah menampilkan pesan ramah yang meminta pengguna masuk dengan email dan kata sandi terlebih dahulu. KalaNikah **tidak pernah** menggabungkan akun secara manual hanya berdasarkan pencocokan email tanpa verifikasi identitas dari Supabase.
- Login Google **tidak pernah** mengubah `platform_role` atau menyetujui akun reseller secara otomatis.

---

## 6. Checklist Verifikasi Staging/Production

Lakukan uji langsung berikut setelah konfigurasi Google Cloud dan Supabase selesai:

- [ ] Buka `/login` → klik **Lanjutkan dengan Google** → setujui consent screen → pastikan diarahkan kembali ke `/auth/callback` lalu `/dashboard` (user lama) atau `/onboarding` (user baru).
- [ ] Buka `/register` → klik **Daftar dengan Google** → pastikan akun masuk sebagai Personal dan **tidak** membuat workspace reseller otomatis.
- [ ] Batalkan layar consent Google → pastikan diarahkan ke `/login?error=oauth_cancelled` dengan pesan bahasa Indonesia yang jelas.
- [ ] Login Google menggunakan email yang **sama** dengan akun email/password yang sudah memiliki undangan → pastikan `user.id`, workspace, undangan, dan transaksi tetap utuh.
- [ ] Refresh halaman `/dashboard` dan navigasi ke `/dashboard/billing` → pastikan session tetap bertahan (cookie HTTP-only + `proxy.ts`).
- [ ] Klik **Keluar** → pastikan diarahkan ke `/login` dan akses langsung ke `/dashboard` mengarahkan kembali ke `/login`.
- [ ] Pastikan akses ke `/platform-admin` tetap ditolak bagi user biasa yang login lewat Google.
