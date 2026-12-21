# Strategi Domain dan Slug — KalaNikah

> **Status Dokumen:** Audit Kritis & Rancangan Target Identitas URL
> **Prinsip Utama:** `domain + slug = public invitation identity`

---

## 1. Kondisi Aktual di Repository (Terverifikasi)

1. **`public.invitations.slug`** saat ini memiliki constraint **`UNIQUE` global** (migrasi 016, baris 90):
   ```sql
   slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,80}$')
   ```
   Artinya **dua akun atau dua domain berbeda TIDAK bisa sama-sama memakai slug `agung-ayu`**.
2. **Custom domain** saat ini berupa satu kolom `custom_domain text unique` langsung di tabel `invitations` (migrasi 016) + `custom_domain_verified_at` & `custom_domain_verification_token` (migrasi 022).
3. **Helper validasi domain** sudah ada di `src/modules/billing/custom-domain.ts`: normalisasi hostname, blokir IP/localhost/port/wildcard, dan prefix TXT `_undangan-verify`. Namun belum ada proses verifikasi DNS server-side maupun resolusi `Host` header di routing produksi.
4. **Routing publik saat ini** hanya memakai path `/i/[slug]` (`app/i/[slug]/page.tsx`) yang memanggil `resolvePublishedInvitationBySlug(slug)` (`src/modules/invitations/public-loader.ts`), plus fallback lokal `agung-tika` dan `nadia-dimas`.
5. **Belum ada daftar `RESERVED_SLUGS`** di `src/modules/invitations/starter.ts` maupun di database (`grep` mengonfirmasi tidak ada pengecekan slug terlarang).
6. **Belum ada tabel `slug_redirects`**, sehingga jika pengguna mengubah slug undangan yang sudah tersebar, tautan lama langsung menjadi `404`.
7. **Belum ada endpoint ubah slug** pada `app/api/dashboard/invitations/[id]/route.ts`.

---

## 2. Target Identitas URL (`domain + slug`)

Contoh target namespace independen:

| URL Publik | Domain (`domains.hostname`) | Slug | Tenant |
|---|---|---|---|
| `kalanikah.id/i/agung-ayu` *(transisi)* → `kalanikah.id/agung-ayu` | `kalanikah.id` (platform default) | `agung-ayu` | Direct Customer |
| `andibisnis.com/agung-ayu` | `andibisnis.com` (verified tenant domain) | `agung-ayu` | Reseller / White-Label A |
| `budibisnis.com/agung-ayu` | `budibisnis.com` (verified tenant domain) | `agung-ayu` | Reseller / White-Label B |
| `agung-ayu.id` *(root domain single-invitation)* | `agung-ayu.id` (verified, `mode = 'single_invitation'`) | `""` / `/` | Direct Customer Premium |

---

## 3. Rancangan Skema Database Target

### 3.1 Tabel `public.domains`
```sql
-- Rancangan konseptual (BELUM diterapkan)
create table public.domains (
  id                    uuid primary key default gen_random_uuid(),
  workspace_id          uuid references public.workspaces (id) on delete cascade, -- null khusus domain platform KalaNikah
  hostname              text not null unique, -- lowercase, punycode normalized, tanpa port/skema
  domain_kind           text not null check (domain_kind in ('platform_default', 'tenant_brand', 'invitation_custom')),
  status                text not null default 'pending_verification'
                          check (status in ('pending_verification', 'verified', 'ssl_pending', 'active', 'failed', 'disabled')),
  verification_token    text not null,
  verified_at           timestamptz,
  is_primary            boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
```

### 3.2 Perubahan Uniqueness pada `public.invitations`
1. Tambahkan kolom `domain_id uuid references public.domains (id)`.
2. Backfill semua undangan existing ke baris `domains` platform default (`kalanikah.id` / domain aktif).
3. Tambahkan **composite unique constraint di database**:
   ```sql
   create unique index invitations_domain_slug_unique_idx
     on public.invitations (domain_id, slug)
     where status <> 'archived'; -- atau selalu unik bila slug arsip tetap dipesan untuk keamanan redirect
   ```
   *(Rekomendasi keamanan: sebaiknya tetap **unik termasuk arsip** atau melalui masa karantina, agar link undangan lama yang sudah dicetak/dikirim tidak diambil pasangan lain secara tidak sengaja!)*
4. Baru setelah seluruh caller query menggunakan `(domain_id, slug)`, drop constraint lama `invitations_slug_key`.

### 3.3 Tabel `public.slug_redirects`
```sql
-- Rancangan konseptual
create table public.slug_redirects (
  id              uuid primary key default gen_random_uuid(),
  domain_id       uuid not null references public.domains (id) on delete cascade,
  old_slug        text not null,
  invitation_id   uuid not null references public.invitations (id) on delete cascade,
  created_at      timestamptz not null default now(),
  unique (domain_id, old_slug)
);
```
- Ketika undangan yang **sudah pernah terbit** mengubah slug `lama` → `baru`, server dalam satu transaksi:
  1. Memastikan `baru` bukan reserved slug & belum dipakai di `domain_id` yang sama (baik di `invitations` maupun `slug_redirects`).
  2. Menyimpan baris `(domain_id, 'lama', invitation_id)` di `slug_redirects`.
  3. Memperbarui `invitations.slug = 'baru'`.
  4. Permintaan ke `/lama` mengembalikan **HTTP `308 Permanent Redirect`** ke `/baru` (mempertahankan query string `?to=` / token tamu!).

---

## 4. Aturan Normalisasi, Reserved Slugs & Race Conditions

### Normalisasi Slug (Server-Side)
1. `trim().toLowerCase()`
2. Hilangkan diakritik & konversi spasi/`_` menjadi `-`
3. Gabungkan `-` berulang (`--` → `-`) dan hapus `-` di awal/akhir
4. Regex ketat: `^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$` (minimal 3 karakter direkomendasikan; saat ini regex mengizinkan 2 karakter — perlu diselaraskan).

### Reserved Slugs (Wajib Diblokir di Server & DB)
Slug yang bentrok dengan route aplikasi/sistem harus diblokir pada `platform_default` dan `tenant_brand` domains:
- App routes: `admin`, `api`, `auth`, `booth`, `business`, `calendar`, `dashboard`, `e2e`, `forgot-password`, `i`, `login`, `logout`, `onboarding`, `photowall`, `platform-admin`, `pricing`, `register`, `reset-password`, `share`, `templates`, `wall`, `webhooks`.
- System/SEO: `about`, `app`, `assets`, `billing`, `blog`, `cdn`, `contact`, `docs`, `favicon`, `help`, `images`, `legal`, `mail`, `manifest`, `privacy`, `public`, `robots`, `root`, `settings`, `sitemap`, `static`, `status`, `support`, `terms`, `www`.
- Demo legacy yang terproteksi: `agung-tika`, `nadia-dimas` (selama masih aktif sebagai contoh produksi).

### Penanganan Race Condition
- Frontend *check availability* hanya bersifat **bantu UX** (tidak pernah dianggap jaminan).
- Penjaga tunggal keunikan adalah **unique index PostgreSQL `(domain_id, slug)`**.
- Saat dua pasangan mengirim slug yang sama bersamaan, request kedua menerima error PostgreSQL `23505` dan API mengembalikan `HTTP 409 Conflict` dengan saran alternatif (mis. `agung-ayu-2027`).

---

## 5. Verifikasi Kepemilikan & Resolusi Custom Domain

1. **Pendaftaran Domain:** Validasi via `normalizeAndValidateCustomDomain()`, simpan `domains` dengan `status = 'pending_verification'` dan token acak kriptografis (`crypto.randomBytes`).
2. **Verifikasi Kepemilikan (TXT Record):** Server melakukan lookup DNS TXT pada `_undangan-verify.<hostname>` (mencegah subdomain/domain hijacking antar-tenant). Domain tidak pernah aktif hanya karena dikirim lewat frontend.
3. **Provisioning SSL & Routing:** Setelah TXT terverifikasi, aktifkan routing TLS di reverse proxy/hosting platform (mis. Vercel Domains / Cloud Run custom domain / Caddy), lalu set `status = 'active'`.
4. **Host Header Resolution (di Server / Proxy):**
   - Ekstrak hostname dari `x-forwarded-host` (hanya jika dipercaya di belakang proxy resmi!) atau `host`, normalisasi lowercase tanpa port.
   - Lookup `domains` (`status = 'active'`) dengan cache pendek (mis. 60 detik, di-invalidate saat domain berubah/dinonaktifkan).
   - `platform_default` → layani landing KalaNikah + `/i/[slug]` (serta opsional root `/[slug]` di luar reserved routes).
   - `tenant_brand` → inject branding tenant, layani katalog/login tenant (bila diaktifkan) & undangan `tenant_domain/<slug>`.
   - `invitation_custom` → langsung resolve `/` ke undangan tunggal pemilik domain tersebut (dan `/:guest` untuk tautan tamu personal).
   - Hostname tak dikenal / belum terverifikasi → jangan pernah membocorkan undangan tenant lain; kembalikan `404` / halaman domain belum terhubung.

---

## 6. Risiko Transisi Backward Compatibility

- Route legacy `/i/[slug]` dan `/` (Agung & Tika) **harus tetap hidup** selama masa transisi.
- Jika kelak KalaNikah mendukung root URL `kalanikah.id/<slug>`, jangan sampai merusak `/[guest]` legacy milik `is_legacy_root = true` sebelum route undangan utama dipindahkan dengan redirect `308`.
- **Anti-hijack link tamu:** Karena `slug_redirects` bersifat permanen (atau dikunci selama periode aktif), perubahan slug tidak akan memutus QR check-in atau link WhatsApp yang sudah terlanjur dicetak/dikirim.
