# Sprint P0: Final Verification Report — Business & Billing Integrity

Tanggal verifikasi: `2026-12-31`  
Status Sprint P0 secara keseluruhan: **BELUM SELESAI (unit test lolos, namun masih ada risiko race condition lintas-instance, belum ada uji integrasi DB/sandbox, dan database produksi belum diperiksa).**

> **Catatan integritas:** Tidak ada perubahan kode, harga, env flag, database, maupun panduan interaktif yang dilakukan selama verifikasi ini. Tidak ada query yang dijalankan terhadap database produksi.

---

## 1. Status Audit Ruang Lingkup & Kepatuhan

| Aspek | Hasil Pemeriksaan | Bukti / Catatan |
|---|---|---|
| Diff repo (`git diff`) | **Tidak tersedia (`.git` tidak ada)** | Direktori `.git` tidak ada di workspace (`NO_GIT_DIR`), sehingga audit dilakukan dengan membaca langsung isi seluruh file terkait. |
| `BILLING_ENFORCEMENT` | **Tidak diubah (default `false`)** | `src/modules/billing/entitlements.ts:46-49` tetap advisory/default `false`. |
| `PUBLICATION_EXPIRY_ENFORCED` | **Tidak diubah (default `false`)** | `src/modules/billing/publication-lifecycle.ts:39-42` tetap default `false`. |
| Harga / migrasi SQL | **Tidak diubah** | File migrasi `037`, `038`, `045`, `050` utuh dan tidak dimodifikasi. |
| Panduan interaktif / coachmark | **Tidak diubah pada verifikasi ini** | `grep` untuk `SpotlightCoachmark`, `InteractiveGuide`, dan `Coachmark` di `app/` & `src/` kosong (sesuai penghapusan di awal sesi sebelumnya; keputusan produk final masih menunggu konfirmasi owner). |
| Akses DB produksi | **Tidak dijalankan** | Workspace tidak memiliki `.env.local`/koneksi Supabase aktif dan tidak ada query yang dijalankan ke produksi. |

---

## 2. Pengelompokan Temuan Verifikasi

### A. Sudah Diperbaiki dan Terbukti Melalui Test
1. **Pure helper deteksi sinkronisasi retry renewal (`needsRenewalInvitationSync`)**
   - File: `src/modules/billing/publication-lifecycle.ts` (diuji di `src/modules/billing/publication-lifecycle.test.ts`).
   - Terbukti mendeteksi: `expires_at` tertinggal dari `periodEndsAt`, status masih `archived`, `grace_ends_at` tertinggal pada batas expiry yang sama, skip jika sudah sinkron, dan **tidak meregresi** undangan yang sudah melewati `periodEndsAt` oleh renewal lebih baru.
2. **Blokir pembelian Bundel PhotoBooth + PhotoWall saat salah satu add-on sudah aktif (alur berurutan)**
   - **Personal standalone & gabungan (`basic` + bundle):** `src/modules/billing/customer-status.ts:484-508` dan `:552-580` — mengembalikan `409` dengan pesan mengarahkan ke add-on satuan pasangannya. Diuji di `src/modules/billing/photo-addons.test.ts` dan `src/modules/billing/customer-status.test.ts`.
   - **Reseller:** `checkResellerAddonPurchaseConflict` di `src/modules/reseller/point-helpers.ts` dipakai di `src/modules/reseller/points.ts:2276-2282` — mengembalikan `409` untuk duplikat satuan, duplikat keduanya, maupun bundel parsial. Diuji di `src/modules/reseller/points.test.ts`.
3. **Regresi test billing & reseller**
   - Hasil eksekusi ulang aktual (`npx vitest run src/modules/billing src/modules/reseller` pada `2026-12-31`):
     - **17 / 17 test files lolos**
     - **137 / 137 tests lolos**
     - Durasi: `11.78s`

*(Catatan: `npm test` penuh mencakup >60 file test di seluruh repo, bukan hanya `billing`/`reseller`; putaran verifikasi ini hanya menjalankan ulang 17 file test terkait. Pengecekan TypeScript `tsc --noEmit` dan ESLint pada 9 file yang diubah dilaporkan lolos pada putaran patch sebelumnya.)*

---

### B. Sudah Diperiksa di Kode, Tetapi Belum Terbukti di Produksi / Integration Test
1. **Alur lengkap retry `applyRenewalForPaidOrder` (`src/modules/billing/supabase-billing.ts:2019-2149`)**
   - Secara pembacaan kode, cabang `periodErr.code === "23505"` kini membaca ulang baris `invitation_publication_periods` berdasarkan `source_order_id` + `invitation_id`, mengecek `needsRenewalInvitationSync`, menuntaskan update `invitations`, dan menghitung `nextRenewalCount` dari jumlah baris `period_type = 'renewal'` agar retry tidak double-increment.
   - **Belum terbukti secara test integrasi/mock penuh:** Unit test saat ini hanya menguji pure helper `needsRenewalInvitationSync`, belum menguji skenario end-to-end DB (`insert period` sukses → `update invitations` gagal → retry webhook `23505` → recovery sukses).
   - **Catatan kecil pada `renewal_count`:** Pada jalur recovery (`baris 2106-2111`), jika query `count` gagal sementara, nilai `renewalPeriodCount` fallback ke `1` sehingga `Math.max(inv.renewal_count, 1)` aman tidak double-increment, namun berpotensi tertinggal 1 angka bila sebelumnya sudah lebih dari 1 kali renewal.
2. **Proteksi duplikat add-on reseller lintas-instance untuk `package_code` yang sama**
   - Terverifikasi di migrasi `supabase/migrations/041_payment_system_hardening.sql:459-463`: terdapat partial unique index `entitlements_active_reseller_addon_uniq` pada `(invitation_id, package_code) WHERE is_active = true AND invitation_id IS NOT NULL AND package_code LIKE 'reseller-addon-%'`.
   - **Belum terbukti di produksi** apakah migrasi `041` (dan juga `039` serta `040`) sudah benar-benar aktif di database produksi.
3. **Verifikasi 7 query SQL di `docs/audit/sprint-p0-integrity-plan.md`**
   - Audit manual baris demi baris memastikan **7 dari 7 query benar-benar read-only (`SELECT` saja)**:
     - Query 1 (`public.packages`): `SELECT` saja.
     - Query 2 (`public.reseller_point_packages`): `SELECT` saja (memakai `nullif(points, 0)` aman terhadap bagi-nol).
     - Query 3 (`public.reseller_addon_configs`): `SELECT` saja.
     - Query 4 (`public.invitations` join `public.workspaces`): `SELECT` saja.
     - Query 5 (Personal published tanpa `canPublish`): `SELECT` saja (`limit 100`).
     - Query 6 (`to_regclass(...)`): `SELECT` saja.
     - Query 7 (duplikat `entitlements` foto aktif): `SELECT` saja.
   - Tidak ditemukan `INSERT`, `UPDATE`, `DELETE`, `ALTER`, `DROP`, `CREATE`, `TRUNCATE`, `GRANT`, `REVOKE`, maupun pemanggilan RPC bermutasi.
   - *Catatan kelengkapan:* Query 6 belum mengecek keberadaan index `entitlements_active_reseller_addon_uniq`, `reseller_point_orders_payment_ref_uniq` (migrasi `041`), dan `inv_pub_periods_source_order_uniq` (migrasi `030`). Query 5 juga belum menyaring `e.expires_at` (tidak kritis untuk `canPublish`, namun baik diketahui operator).
4. **Audio `public/audio/*.mp3`**
   - Ketiga file sudah berupa MP3 asli di repo, tetapi belum diuji playback di Safari iOS / WebView Android / Instagram in-app browser beserta sinkronisasi `wedding3.lrc`.

---

### C. Masih Memiliki Risiko (Perlu Mitigasi Sebelum Menyatakan P0 Tuntas)

| Risiko | Tingkat | Lokasi Kode | Penjelasan Teknis |
|---|---|---|---|
| **1. Race condition renewal berurutan / konkuren** | **Tinggi** | `src/modules/billing/supabase-billing.ts:2029-2125` | `applyRenewalForPaidOrder` membaca `inv.expires_at`, menghitung `computeRenewalWindow` di Node.js, lalu meng-update `invitations` **tanpa optimistic lock atau `SELECT ... FOR UPDATE`**. Jika 2 order `renewal-12m` berbeda dibayar hampir bersamaan, keduanya bisa membaca `expires_at` yang sama dan menulis nilai `endsAt` yang sama (*lost update*: bayar 24 bulan, tercatat 12 bulan). Selain itu, jalur recovery retry Order A (`baris 2114-2125`) tidak punya kondisi `WHERE expires_at < window.endsAt`, sehingga secara teori dalam race sempit bisa menimpa balik update Order B yang lebih baru. |
| **2. Race condition checkout konkuren Personal** | **Sedang–Tinggi** | `src/modules/billing/supabase-billing.ts:672-751` | `createCustomerOrder` memeriksa `existingOrderRows` dan `entitlements` di memori Node.js lalu melakukan `INSERT INTO orders` tanpa unique constraint/lock DB per `(invitation_id, addon)`. Dua request paralel lintas-instance (mis. double-click cepat atau 2 tab: `addon-photobooth` dan `addon-photobooth-bundle`) dapat menghasilkan 2 order `pending` sekaligus. Jika keduanya terbayar, belum ada mekanisme auto-refund/rekonsiliasi otomatis untuk add-on tumpang tindih. |
| **3. Race condition silang `package_code` add-on Reseller lintas-instance** | **Sedang** | `src/modules/reseller/points.ts:43, 2263-2282` + migrasi `041:459-463` | `inFlightAddonPurchases` adalah `Set<string>` lokal di memori (tidak berlaku antar-instance serverless). Unique index `entitlements_active_reseller_addon_uniq` melindungi duplikat `package_code` yang **sama** (mis. 2× `reseller-addon-photobooth`), tetapi **tidak** memblokir pembelian silang **berbeda `package_code`** pada milidetik yang sama (mis. Instance A membeli `photobooth` dan Instance B membeli `photobooth_bundle` dengan `clientRequestId` berbeda). |
| **4. Enforcement Personal masih default `false`** | **Kritis (Blokir Bisnis)** | `entitlements.ts:46-49`, `publication-lifecycle.ts:39-42` | Selama env flag di produksi belum diverifikasi/diaktifkan, draft Personal masih berpotensi terbit atau tetap aktif tanpa penegakan billing/expiry seperti jalur Reseller. |
| **5. Anomali harga reseller `poin-5`** | **Kritis (Margin/Positioning)** | Migrasi `037` & `038` | Pada `poin-5` (Rp25.000/poin), `photobooth_bundle` (2 poin = Rp50.000) dan 12 bulan (2 poin = Rp50.000) masih lebih mahal daripada harga retail Personal (Rp45.000 dan Rp49.000). |
| **6. Migrasi `039`/`040`/`041` belum dipastikan aktif di produksi** | **Tinggi** | `points.ts:2840`, `041_payment_system_hardening.sql` | Jika `reseller_point_order_events` (migrasi `039`) belum ada di produksi, dedupe event webhook reseller dilewati secara diam-diam (hanya bertumpu pada idempotency ledger). |

---

### D. Membutuhkan Tindakan Manual (Owner / Operator)

1. **Jalankan audit read-only di Supabase SQL Editor produksi:**
   - Jalankan 7 query dari `docs/audit/sprint-p0-integrity-plan.md` (seluruhnya terkonfirmasi `SELECT` read-only).
   - Tambahkan pengecekan manual keberadaan index migrasi `030` & `041`:
     ```sql
     select indexname, tablename
     from pg_indexes
     where schemaname = 'public'
       and indexname in (
         'inv_pub_periods_source_order_uniq',
         'reseller_point_orders_payment_ref_uniq',
         'entitlements_active_reseller_addon_uniq'
       );
     ```
2. **Periksa environment variables produksi (tanpa mengubahnya dulu):**
   - `BILLING_ENFORCEMENT`, `PUBLICATION_EXPIRY_ENFORCED`, `MIDTRANS_SERVER_KEY`, `PAYMENT_WEBHOOK_SECRET`.
3. **Putuskan 2 keputusan bisnis/produk:**
   - Struktur harga & penempatan `poin-5` vs `photobooth_bundle` dan harga retail Personal.
   - Nasib panduan interaktif/coachmark (biarkan bersih tanpa overlay atau rancang ulang di sprint terpisah).
4. **Rencanakan patch lanjutan (jika disetujui) sebelum mengaktifkan enforcement produksi:**
   - Ubah `applyRenewalForPaidOrder` menjadi transaksi DB/RPC dengan `SELECT ... FOR UPDATE` (atau optimistic lock `WHERE expires_at ...`) + tambah integration test skenario kegagalan parsial dan 2 renewal paralel.
   - Tambah guard DB-level lintas-instance untuk mencegah pembelian silang `photobooth`/`photowall` vs `photobooth_bundle` pada waktu bersamaan (mis. RPC/advisory lock per `invitation_id`).
   - Jalankan dry-run `/api/platform-admin/lifecycle` dan uji end-to-end dengan Midtrans Sandbox sebelum menyalakan `BILLING_ENFORCEMENT=strict` lalu `PUBLICATION_EXPIRY_ENFORCED=true` secara bertahap.

---

## 3. Kesimpulan Akhir

Perbaikan logika retry renewal dan pencegahan bayar ganda parsial Bundel sudah terpasang dengan baik untuk alur normal/berurutan dan seluruh **137 test billing & reseller lolos**. Namun **Sprint P0 belum dapat dinyatakan selesai** sebelum: (1) kondisi database & migrasi `039`/`040`/`041` produksi diverifikasi manual, (2) risiko race condition renewal berurutan dan checkout/add-on silang antar-instance ditangani atau diterima secara sadar, (3) keputusan harga `poin-5` ditetapkan, dan (4) uji sandbox end-to-end serta dry-run lifecycle selesai dilakukan.
