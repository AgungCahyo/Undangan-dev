# Arsitektur Multi-Tenant — KalaNikah

> **Status Dokumen:** Rancangan Evolusi Bertahap (Tanpa Membangun Ulang Tabel Inti)
> **Prinsip Utama:** Satu core engine melayani Direct Customer, Reseller, dan White-Label Partner melalui perluasan aditif pada `public.workspaces` — bukan membuat tiga aplikasi terpisah.

---

## 1. Kondisi Aktual

Pada migrasi 016 (`supabase/migrations/016_core_tenancy_and_invitations.sql`), repository **sudah memiliki fondasi tenancy dasar**:
- `public.profiles` (`id`, `full_name`, `avatar_url`, `platform_role`).
- `public.workspaces` (`id`, `owner_id`, `name`, `slug`).
- `public.workspace_members` (`workspace_id`, `user_id`, `role`: `'owner' | 'editor' | 'moderator' | 'viewer'`).
- Fungsi `SECURITY DEFINER`: `is_platform_admin()`, `is_workspace_member(ws_id)`, `has_workspace_role(ws_id, allowed_roles)`, `owns_invitation(inv_id, allowed_roles)`.

**Gap terhadap visi Reseller & White-Label:**
1. Belum ada pembedaan tipe tenant (`personal` vs `reseller` vs `whitelabel`).
2. Belum ada data branding tenant (nama bisnis, logo, warna, kontak support, toggle hapus credit KalaNikah).
3. Belum ada tabel `customers` (pelanggan milik reseller/partner).
4. Belum ada tabel `reseller_orders` / ledger margin terpisah dari `orders` platform.
5. Belum ada mekanisme *customer-assisted editing* (`invitation_edit_links`) bagi pasangan tanpa akun KalaNikah.
6. Belum ada tabel kurasi template / harga jual per tenant.

---

## 2. Strategi Perluasan Aditif (Tanpa Merusak `workspaces`)

Daripada membuat tabel `tenants` baru dan memigrasi seluruh FK di 10+ tabel anak, **perluas `public.workspaces` secara aditif** (secara konseptual `workspaces` = `tenants`):

```sql
-- Ilustrasi rancangan migrasi masa depan (BELUM diterapkan)
alter table public.workspaces
  add column if not exists tenant_type text not null default 'personal'
    check (tenant_type in ('personal', 'reseller', 'whitelabel')),
  add column if not exists status text not null default 'active'
    check (status in ('active', 'pending_review', 'suspended')),
  add column if not exists business_profile jsonb not null default '{}'::jsonb,
  add column if not exists branding jsonb not null default '{}'::jsonb,
  add column if not exists default_domain_id uuid;
```

### Struktur JSONB `business_profile` & `branding` (Tervalidasi Zod di Server)
- `business_profile`: `displayName`, `description`, `whatsapp`, `email`, `websiteUrl`, `city`.
- `branding`: `logoUrl`, `faviconUrl`, `primaryColor`, `accentColor`, `showPlatformBadge`, `footerCredit`, `supportUrl`.

Keuntungan pendekatan ini:
- **Zero downtime** bagi seluruh Direct Customer yang sudah ada (`tenant_type = 'personal'` sebagai default).
- Semua fungsi RLS yang ada (`is_workspace_member`, `has_workspace_role`, `owns_invitation`) tetap bekerja langsung.
- Tidak ada duplikasi kode antara `workspace_id` dan `tenant_id`.

---

## 3. Model Data Tambahan untuk Reseller & White-Label

### 3.1 `public.customers` (Pelanggan Reseller / Partner)
```sql
-- Rancangan konseptual
create table public.customers (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  full_name      text not null,
  partner_name   text,
  email          text,
  phone          text,
  notes          text not null default '',
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
-- Relasi opsional dari invitations:
alter table public.invitations
  add column if not exists customer_id uuid references public.customers (id) on delete set null;
```
- **Isolasi:** Hanya member `workspace_id` tersebut (dan `platform_admin`) yang dapat membaca/mengubah `customers`.
- Direct Customer (`tenant_type = 'personal'`) tidak wajib mengisi `customers`.

### 3.2 Dua Model Pengelolaan Undangan Pelanggan

| Model | Alur Akses | Penyimpanan Izin |
|---|---|---|
| **Model 1: Reseller-Managed** | Reseller membuat & mengedit langsung lewat `/business/dashboard` → membuka `InvitationBuilder` yang sama. | `workspace_members` (`owner`/`editor`) pada `workspace_id` reseller. |
| **Model 2: Customer-Assisted** | Reseller membuat *share link* (`/share/edit/[token]`) untuk pasangan mengisi data & foto **tanpa akun KalaNikah**. | Tabel `invitation_edit_links` (simpan **SHA-256 hash token**, bukan plaintext; TTL; `revoked_at`; `scopes` terbatas mis. `['content', 'media']`, **tidak boleh** `['publish', 'billing', 'delete']`). |

### 3.3 Pemisahan Harga & Transaksi Reseller
Pisahkan dengan tegas dua buku besar (ledger):
1. **`public.reseller_orders`** *(bisnis reseller ↔ pelanggan akhir)*: `customer_id`, `invitation_id`, `sell_price_idr`, `customer_payment_status`, `customer_paid_at`, `order_status` (`draft_order`/`waiting_data`/`review`/`ready_to_publish`/`published`/`completed`/`cancelled`).
2. **`public.orders`** *(reseller/direct ↔ KalaNikah platform)*: biaya layanan/publikasi KalaNikah per `invitation_id`, diverifikasi oleh server & payment gateway platform.

Margin dihitung di sisi server dari dua catatan terpisah tersebut (`sell_price_idr - platform_fee_idr`), tidak pernah dihitung dari angka yang dikirim client.

### 3.4 Katalog & Harga per Tenant (`tenant_template_settings`) — White-Label
- Menyimpan subset template aktif, urutan tampilan, label kustom, serta harga jual default tenant.
- Jika tidak ada baris override (Direct Customer & Reseller standar), sistem otomatis memakai katalog kanonis `templates` / `TEMPLATE_CATALOG`.

---

## 4. Perbandingan Role Matrix Lintas Segmen

| Role | Scope | Izin Utama |
|---|---|---|
| `platform_admin` | Platform global | Kelola paket global, audit logs, suspend tenant/undangan, verifikasi pembayaran manual |
| `support` | Platform global (terbatas) | Read-only diagnostik (belum diimplementasi endpoint khusus) |
| `workspace.owner` | 1 tenant/workspace | Kelola member, branding, domain, billing, semua undangan & pelanggan |
| `workspace.editor` | 1 tenant/workspace | Buat/edit undangan, kelola tamu/RSVP, upload media (tanpa hapus member/billing sensitif sesuai kebijakan) |
| `workspace.moderator` | 1 tenant/workspace | Moderasi ucapan & foto PhotoBooth saja |
| `workspace.viewer` | 1 tenant/workspace | Read-only daftar tamu, RSVP, ucapan |
| *Customer-Assisted Token* | **1 `invitation_id` spesifik** | Isi data & upload foto pada draft undangan tersebut saja; tidak bisa publish, bayar, ganti domain, atau akses undangan lain |

---

## 5. Bagaimana Ketiga Segmen Berbagi Core Engine

1. **Penyimpanan Dokumen:** Sama-sama memakai `public.invitations` + `public.invitation_revisions` (`InvitationDocumentV1`).
2. **Editor:** Sama-sama memakai `InvitationBuilder` (6 tahap) dan `VisualEditorStudio`. Mode *customer-assisted* hanya menyembunyikan tab *Publikasikan* & fitur billing/owner.
3. **Renderer Publik:** Sama-sama memakai `DocumentRenderer` + `TEMPLATE_DESIGN_SYSTEMS`. White-label hanya menyuntikkan **tenant chrome / branding context** (logo footer, badge platform, metadata OG) — bukan menggandakan komponen template.
4. **Media & Storage:** Sama-sama memakai bucket `invitation-media` dengan partisi `invitations/<invitation_id>/...` dan prefix baru `tenants/<workspace_id>/branding/...` untuk logo/favicon bisnis.

---

## 6. Risiko & Mitigasi Multi-Tenant

- **Risiko:** Reseller A menebak `customer_id` atau `invitation_id` milik Reseller B saat membuat order/undangan.
  **Mitigasi:** Validasi komposit di server + FK/trigger DB memastikan `customers.workspace_id === invitations.workspace_id === orders.workspace_id`.
- **Risiko:** Token `customer-assisted` bocor atau di-crawl mesin pencari.
  **Mitigasi:** Simpan hash SHA-256, TTL terbatas, tombol *Cabut & Buat Ulang*, header `X-Robots-Tag: noindex, nofollow`, rate-limit, dan tidak pernah memberi hak `publish` / `billing`.
- **Risiko:** Terlalu dini memaksakan skema white-label penuh.
  **Mitigasi:** Bangun secara bertahap sesuai `docs/roadmap/IMPLEMENTATION_ROADMAP.md` (Direct Customer stabil → scoping per invitation → domain/slug → fondasi tenant → reseller → white-label).
