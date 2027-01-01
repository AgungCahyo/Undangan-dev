# Sprint P0: Business & Billing Integrity Plan — KalaNikah

Tanggal penyusunan: `2026-12-31`  
Status: **Rencana & verifikasi kode (read-only — belum ada perubahan kode, harga, env flag, atau database).**

> Prinsip utama: **Jangan mengubah `BILLING_ENFORCEMENT` maupun `PUBLICATION_EXPIRY_ENFORCED` di produksi sebelum seluruh skenario uji dan verifikasi SQL produksi selesai.**

---

## 1. Rekonsiliasi Dua Temuan Penting

### A. Status Coachmark / Panduan Interaktif
- **Fakta di repo saat ini:** File `src/components/dashboard/builder/SpotlightCoachmark.tsx`, `src/components/ui/InteractiveGuidePanel.tsx`, dan seluruh referensi `SpotlightCoachmark` / `InteractiveGuide` / `Coachmark` di `app/` dan `src/` **sudah tidak ada (kosong)**.
- **Mengapa laporan audit sebelumnya menyebut "sengaja dihapus":** Pada instruksi awal di sesi sebelumnya, ada perintah eksplisit untuk menghapus seluruh coachmark, product tour, dan panel checklist panduan.
- **Konflik yang perlu keputusan Anda:** Pesan terbaru Anda menyebut *"panduan interaktif masih menjadi pekerjaan yang belum selesai"*.
- **Status saat ini:** Tidak diasumsikan "tidak dibutuhkan" maupun "harus dibangun ulang". Mohon putuskan salah satu:
  1. Tetap bersih tanpa overlay/coachmark (seperti state repo sekarang), **atau**
  2. Rencanakan ulang panduan interaktif baru di sprint UX terpisah setelah Sprint P0 selesai.

### B. Koreksi Temuan Audio AAC/M4A Berekstensi `.mp3`
- **Koreksi berbasis inspeksi langsung file saat ini:** Laporan audit sebelumnya mewarisi temuan lama dari `docs/audit/REPOSITORY-SIZE-AND-ASSET-AUDIT.md`. Saat diperiksa langsung dengan `file` dan header byte pada `2026-12-31`:
  - `public/audio/wedding.mp3` (`2.605.695 B`) → `ID3 v2.4.0, MPEG ADTS, layer III, v1, 96 kbps, 44.1 kHz, Stereo`
  - `public/audio/wedding2.mp3` (`2.575.289 B`) → `ID3 v2.4.0, MPEG ADTS, layer III, v1, 96 kbps, 44.1 kHz, Stereo`
  - `public/audio/wedding3.mp3` (`3.041.625 B`) → `ID3 v2.4.0, MPEG ADTS, layer III, v1, 128 kbps, 44.1 kHz, Stereo`
- **Kesimpulan:** Ketiga file di repo **sudah berupa MP3 asli** (bukan lagi kontainer AAC/M4A 3,5 MB). Item P0 audio dapat diturunkan menjadi **QA ringan** (cek sinkronisasi `wedding3.lrc` dan uji putar di Safari iOS / WebView Android / Instagram in-app browser).

### C. Keterbatasan Bukti Database Produksi
- Workspace ini tidak memiliki `.env.local` maupun koneksi Supabase live. Seluruh temuan di bawah berasal dari kode sumber dan file migrasi SQL. Jalankan **kueri SQL read-only pada Bagian 4** di Supabase SQL Editor produksi sebelum melakukan perubahan harga atau mengaktifkan enforcement.

---

## 2. Hasil Inspeksi Kode untuk 7 Target Sprint P0

| # | Target Sprint P0 | Status di Kode | Temuan Spesifik & Lokasi | Prioritas Perbaikan |
|---|---|---|---|---|
| 1 | Tidak ada publikasi tanpa pembayaran sah | **Belum aman untuk Personal (default `false`)**; Reseller **sudah ketat** | `src/modules/billing/entitlements.ts:46-49` (`BILLING_ENFORCEMENT` default `false`), dipakai di `app/api/dashboard/invitations/[id]/route.ts:190-195`. Reseller sudah diblokir `402 RESELLER_POINT_REQUIRED` (`route.ts:154-170`). | **P0** (uji staging + cek data produksi sebelum set `strict`) |
| 2 | Masa aktif Personal & grace period berjalan | **Belum ditegakkan untuk Personal (default `false`)**; Reseller **sudah ketat** | `src/modules/billing/publication-lifecycle.ts:39-42` (`PUBLICATION_EXPIRY_ENFORCED` default `false`), dipakai di `src/modules/invitations/supabase-repository.ts:150-158`. Reseller (6 bulan, 0 grace days) selalu ditegakkan (`supabase-repository.ts:143-149`). | **P0** (dry-run scan `/api/platform-admin/lifecycle` dulu sebelum aktifkan) |
| 3 | Renewal tidak merusak masa aktif | **Ada bug retry idempotency** | `src/modules/billing/supabase-billing.ts:2048-2084` (`applyRenewalForPaidOrder`): jika insert `invitation_publication_periods` berhasil lalu update `invitations` gagal, retry webhook terkena unique error `23505` dan langsung `return { ok: true }` (baris 2059–2061) **tanpa memperbarui `expires_at`, `grace_ends_at`, `status`, atau `renewal_count`**. | **P0** (perbaiki agar retry tetap menuntaskan update `invitations` jika period row sudah ada) |
| 4 | Sistem poin reseller tidak salah memotong saldo | **Mutasi saldo atomik, tapi lock add-on masih in-memory** | Mutasi saldo memakai RPC atomik (`reseller_point_reserve`, `reseller_point_consume`, `reseller_point_release`, `reseller_point_grant`) dengan idempotency key. Namun `inFlightAddonPurchases` (`src/modules/reseller/points.ts:43`) adalah `Set<string>` lokal di memori — di multi-instance serverless, 2 request bersamaan dengan `clientRequestId` berbeda bisa melewati lock ini. | **P0/P1** (tambahkan partial unique guard atau lock DB per `(invitation_id, addon_type)` / periksa duplikasi) |
| 5 | Anomali harga reseller (`poin-5`) | **Terkonfirmasi di migrasi `037` & `038`** | `poin-5` = Rp125.000 (**Rp25.000/poin**). `photobooth_bundle` = **2 poin** (Rp50.000 pada `poin-5`, lebih mahal Rp5.000 dari retail Personal Rp45.000). 12 bulan (2 poin) = Rp50.000 pada `poin-5` (lebih mahal Rp1.000 dari retail Personal Rp49.000). | **P0** (keputusan struktur harga + margin oleh owner) |
| 6 | Add-on PhotoBooth & PhotoWall tidak tertukar / terhitung ganda | **Ada celah double-charge parsial di Personal & Reseller** | `src/modules/billing/customer-status.ts:484-494 & 552-564` dan `src/modules/reseller/points.ts:2283-2293`: keduanya **hanya** memblokir pembelian Bundle jika `photoBooth && photoWall` keduanya aktif. Jika user sudah punya `photoBooth` saja (Rp29k / 1 poin), ia tetap bisa membeli Bundle penuh (Rp45k / 2 poin) alih-alih diarahkan ke `photoWall` satuan (Rp25k / 1 poin). | **P0** (blokir Bundle saat salah satu sudah aktif, arahkan ke add-on pasangannya) |
| 7 | Webhook Midtrans aman terhadap duplikat | **Fondasi kuat; cek migrasi `039` di produksi** | `app/api/billing/webhook/route.ts`: verifikasi signature Midtrans/HMAC. `supabase-billing.ts:1430-1648`: validasi nominal (tolak missing/underpaid, log overpayment), transisi satu arah, dedupe `order_events`, dan retry-safe grant via `source_order_id`. `points.ts:2718-2960`: sama + `rp:purchase:<orderId>`, tetapi tabel `reseller_point_order_events` **di-skip jika migrasi `039` belum jalan** (`points.ts:2840`). | **P0** (pastikan migrasi `039` dan `040` aktif di produksi; tambah test integrasi webhook duplikat) |

---

## 3. Urutan Eksekusi Sprint P0 yang Direkomendasikan

1. **Verifikasi Produksi (Read-Only):** Jalankan query SQL di Bagian 4 & cek environment variables produksi (`BILLING_ENFORCEMENT`, `PUBLICATION_EXPIRY_ENFORCED`, `MIDTRANS_SERVER_KEY`, `PAYMENT_WEBHOOK_SECRET`).
2. **Patch Kode Kecil & Aman (Tanpa Mengubah Env Flag / Harga):**
   - Perbaiki retry bug di `applyRenewalForPaidOrder` (`supabase-billing.ts:2048-2084`).
   - Tutup celah double-charge parsial Bundle saat salah satu add-on (`photoBooth` / `photoWall`) sudah aktif di `customer-status.ts` dan `points.ts`.
   - Tambahkan DB-level concurrency guard / pengecekan ulang untuk add-on reseller (mengurangi ketergantungan pada `inFlightAddonPurchases` in-memory).
   - Tambahkan unit/integration test untuk ketiga skenario di atas + duplicate webhook retry.
3. **Keputusan Harga Reseller (`poin-5`):**
   - **Opsi A (direkomendasikan untuk menjaga margin):** Turunkan `photobooth_bundle` menjadi **1 poin? Tidak** — jika 1 poin (Rp16k–Rp25k), reseller terlalu murah dibanding satuan (1 pt). Opsi lebih sehat: naikkan paket minimum reseller atau perbaiki tabel poin (mis. `poin-5` tetap Rp125k tapi beri kejelasan bahwa diskon grosir mulai `poin-10` Rp22k/pt; **atau** sesuaikan harga `poin-5` ke Rp110.000 = Rp22.000/pt sehingga 2 poin = Rp44.000 ≤ retail Rp45.000).
   - **Opsi B (berbasis durasi):** Jual masa aktif Personal 12 bulan & Reseller dengan perbandingan fitur/durasi yang eksplisit di UI.
4. **Dry-Run & Rollout Bertahap Enforcement:**
   - Jalankan `/api/platform-admin/lifecycle` dalam mode **dry-run** dan tinjau seluruh undangan Personal aktif yang `expires_at` kosong atau sudah lewat.
   - Uji end-to-end di staging: draft baru → gagal publish (`402`) → bayar sandbox Midtrans → webhook masuk 2x (tidak double grant) → publish berhasil → simulasi expired → grace period 30 hari → renewal → `expires_at` maju +12 bulan (bukan reset).
   - Baru setelah 100% lolos, aktifkan `BILLING_ENFORCEMENT=strict` lalu `PUBLICATION_EXPIRY_ENFORCED=true` secara terpisah.

---

## 4. Query SQL Read-Only untuk Audit Produksi (Supabase SQL Editor)

Jalankan query ini satu per satu — semuanya hanya `SELECT`:

```sql
-- 1. Cek harga paket Personal & add-on live
select code, name, kind, billing_cycle, price_idr, is_active, entitlements
from public.packages
order by kind, code;

-- 2. Cek harga paket poin Reseller live
select code, name, points, price_idr, round(price_idr::numeric / nullif(points, 0)) as price_per_point, is_active
from public.reseller_point_packages
order by sort_order, points;

-- 3. Cek biaya poin add-on Reseller live
select code, name, point_cost, is_active, features
from public.reseller_addon_configs
order by sort_order, code;

-- 4. Cek undangan published yang belum punya expires_at atau sudah lewat (cek dampak sebelum aktifkan expiry!)
select w.tenant_type, i.status, i.is_legacy_root,
       count(*) as total,
       count(*) filter (where i.expires_at is null) as null_expiry,
       count(*) filter (where i.expires_at < now()) as past_expiry
from public.invitations i
join public.workspaces w on w.id = i.workspace_id
group by 1, 2, 3
order by 1, 2, 3;

-- 5. Cek apakah ada undangan Personal published TANPA entitlement canPublish aktif (dampak sebelum aktifkan BILLING_ENFORCEMENT)
select i.id, i.slug, i.status, i.published_at, i.expires_at
from public.invitations i
join public.workspaces w on w.id = i.workspace_id
where w.tenant_type = 'personal'
  and i.is_legacy_root = false
  and i.status = 'published'
  and not exists (
    select 1 from public.entitlements e
    where e.invitation_id = i.id
      and e.is_active = true
      and (e.features->>'canPublish')::boolean = true
  )
order by i.published_at desc nulls last
limit 100;

-- 6. Cek duplikasi event webhook & keberadaan tabel migrasi 039
select to_regclass('public.reseller_point_order_events') as reseller_evt_table,
       to_regclass('public.order_events') as order_evt_table,
       to_regclass('public.invitation_publication_periods') as pub_periods_table;

-- 7. Cek potensi add-on ganda aktif pada satu undangan
select invitation_id, count(*) as active_photo_entitlements, array_agg(package_code) as codes
from public.entitlements
where is_active = true
  and (
    coalesce((features->>'photoBooth')::boolean, false)
    or coalesce((features->>'photoWall')::boolean, false)
  )
group by invitation_id
having count(*) > 1;
```

---

## 5. Kerangka Validasi 3 Jalur Bisnis (Setelah Sprint P0 Selesai)

| Jalur | Cakupan Wilayah | Alur Utama | Metrik Validasi Awal |
|---|---|---|---|
| **1. Personal** | Nasional (digital) | Coba draft gratis → bayar Rp49.000 saat publish → add-on opsional PhotoBooth/PhotoWall/Bundel → renewal Rp29.000/12 bln | Conversion draft→paid, rasio pembelian add-on, komplain gagal publish/bayar = 0 |
| **2. Reseller** | Nasional (digital) | Beli paket poin → buat undangan klien → serah terima `/share/edit/[token]` → publish 1 poin (6 bln) → jual ulang | Margin bersih per undangan, repeat top-up poin, error saldo/double-deduct = 0 |
| **3. Layanan Lokal Offline** | **Kudus, Demak & sekitarnya** | Paket PhotoWall digital + sewa monitor/TV + fotografer on-site (kapasitas & biaya transport ditentukan per radius) | Booking per bulan, biaya operasional per event, margin bersih per acara, SLA on-site |
