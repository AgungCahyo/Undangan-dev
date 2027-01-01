# Laporan Sprint P0.2 — Concurrency & Database Integrity Hardening

**Tanggal:** 2026-12-31 / 2027-01-01 (container clock UTC)  
**Cakupan:** Penutupan tiga celah *race condition* lintas-instance dari `docs/audit/sprint-p0-final-verification.md`  
**Status keseluruhan:** **BELUM SELESAI untuk produksi.** Patch kode, migrasi SQL `052`, dan 144 unit/simulasi test telah lolos, tetapi **uji konkurensi PostgreSQL multi-koneksi nyata** dan **audit database produksi** belum dilakukan karena lingkungan container tidak memiliki PostgreSQL/Docker dan tidak ada akses ke database produksi.

---

## 1. Akar Masalah & Solusi yang Diimplementasikan

### 1.1 Renewal Concurrency (`renewal-12m`)
- **Akar masalah:** Dua order `renewal-12m` berbeda yang diproses bersamaan lintas-instance dapat membaca `invitations.expires_at` yang sama lalu saling menimpa (*lost update*), atau pembaruan lebih lama menimpa masa aktif yang lebih baru.
- **Perbaikan database (`supabase/migrations/052_p0_concurrency_integrity.sql`):**
  - Fungsi `public.apply_personal_renewal_atomic(p_invitation_id, p_workspace_id, p_order_id, p_actor_user_id, p_duration_months, p_grace_days)` (`SECURITY DEFINER`, `set search_path = public`, khusus `service_role`):
    - Mengunci baris undangan dengan `SELECT ... FOR UPDATE`.
    - Cek idempotensi berbasis `source_order_id` di `public.invitation_publication_periods`; retry webhook tidak menghitung periode dua kali.
    - Jika baris periode sudah ada tetapi `invitations` tertinggal (`status = 'archived'`, `expires_at < period.ends_at`, atau `grace_ends_at` tertinggal), dilakukan pemulihan sinkronisasi monotonik (`greatest(...)`) tanpa menambah baris periode baru.
    - Untuk renewal baru, periode ditumpuk dari `greatest(now(), coalesce(v_inv.expires_at, now()))`, kemudian `invitation_publication_periods` dan `invitations` diperbarui dalam **satu transaksi**.
    - Guard `greatest(...)` mencegah renewal yang lebih lama menimpa `expires_at` / `grace_ends_at` yang lebih baru.
- **Perbaikan aplikasi (`src/modules/billing/supabase-billing.ts`):**
  - `applyRenewalForPaidOrder` memprioritaskan RPC `apply_personal_renewal_atomic` (dengan validasi `typeof db.rpc === "function"` dan bentuk respons `typeof row?.applied === "boolean"`).
  - Fallback jika RPC belum tersedia (`42883` / `PGRST202`): retry loop *optimistic locking* (`.eq("expires_at", ...)` / `.is("expires_at", null)`, maksimal 3 percobaan).

### 1.2 Personal Add-on Checkout Concurrency
- **Akar masalah:** Proteksi `inFlightAddonPurchases` berbasis memori tidak berlaku lintas-instance server. Dua request checkout bersamaan (mis. `addon-photobooth` vs `addon-photobooth-bundle`) dapat lolos validasi secara paralel dan menghasilkan dua order `pending` tumpang-tindih.
- **Perbaikan database (`supabase/migrations/052_p0_concurrency_integrity.sql`):**
  - Fungsi `public.create_personal_order_atomic(...)` (`SECURITY DEFINER`, `set search_path = public`, khusus `service_role`):
    - Serialisasi per `invitation_id` lintas-instance melalui `pg_advisory_xact_lock(hashtextextended('kn_personal_order:' || p_invitation_id::text, 0))`.
    - Reuse order `pending` identik dalam jendela `p_reuse_window_hr = 20` jam (sesuai `FRESH_PENDING_REUSE_MS` di aplikasi).
    - Memblokir entitlement aktif duplikat dan konflik *partial bundle* (`ALREADY_HAS_BOTH_PHOTO_ADDONS`, `PARTIAL_BUNDLE_PHOTOBOOTH`, `PARTIAL_BUNDLE_PHOTOWALL`, `ALREADY_HAS_PHOTOBOOTH`, `ALREADY_HAS_PHOTOWALL`).
    - Memblokir order `pending` segar lain yang tumpang-tindih pada fitur foto (`PENDING_OVERLAPPING_PHOTO_ADDON:<order_code>`).
  - Partial unique index tambahan di `public.entitlements`:
    - `entitlements_active_photobooth_uniq` pada `(invitation_id)` di mana `is_active = true`, `invitation_id is not null`, `package_code in ('addon-photobooth', 'addon-photowall', 'addon-photobooth-bundle', 'reseller-addon-photobooth', 'reseller-addon-photowall', 'reseller-addon-photobooth_bundle')`, dan `(features->>'photoBooth')::boolean = true`.
    - `entitlements_active_photowall_uniq` pada `(invitation_id)` di mana `is_active = true`, `invitation_id is not null`, `package_code in ('addon-photobooth', 'addon-photowall', 'addon-photobooth-bundle', 'reseller-addon-photobooth', 'reseller-addon-photowall', 'reseller-addon-photobooth_bundle')`, dan `(features->>'photoWall')::boolean = true`.
    - **Catatan temuan data nyata (2026-12-31):** Percobaan awal menjalankan `052` memicu guard `MIGRATION_052_CONFLICT` (`photoBooth=2`, `photoWall=2`) pada `rini-rono-wedding-ss` dan `sinta-jojo`. Investigasi menunjukkan baris tersebut adalah data historis sah hasil *backfill* migrasi `036` (`reseller-legacy-photo` + `premium` + `basic`), bukan pembelian add-on ganda. Karena itu, index unik dan guard `MIGRATION_052_CONFLICT` dipersempit ke 6 SKU add-on foto aktif agar baris paket/legacy lama dan upgrade paket tetap utuh, sementara kedua RPC ber-*advisory lock* tetap memeriksa **seluruh** entitlement aktif (termasuk baris paket/legacy) sebelum mengizinkan pembelian add-on baru.
- **Perbaikan aplikasi:**
  - `src/modules/billing/supabase-billing.ts`:
    - `createWorkspaceOrderInternal` memprioritaskan RPC `create_personal_order_atomic` (validasi ketat bentuk `row?.order_row && typeof row.order_row === "object"`), memetakan kode error RPC ke status HTTP yang sesuai, dan hanya fallback ke jalur lama pada `42883` / `PGRST202`.
    - `grantEntitlementForOrder` menangani pelanggaran unik `23505` pada `entitlements_active_photo(booth|wall)_uniq` di jalur `upsert` maupun fallback `insert`, mencatat audit log `order.duplicate_photo_addon_conflict`, dan mengembalikan pesan rekonsiliasi/refund manual.
  - `src/modules/billing/customer-status.ts`:
    - Menutup celah *early return* di jalur fallback pra-052: cabang `addon-photobooth` dan `addon-photowall` kini **ikut** menjalankan `findOverlappingFreshPendingPhotoOrder` sebelum mengembalikan `{ allowed: true }`, sehingga keduanya menolak order `pending` bundel/foto yang tumpang-tindih (`409`).

### 1.3 Reseller Cross-Package Add-on Concurrency
- **Akar masalah:** Index unik `entitlements_active_reseller_addon_uniq` dari migrasi `041` mengunci `(invitation_id, package_code)`. Ini mencegah pembelian ganda dengan `package_code` sama, tetapi tidak mencegah dua pembelian paralel dengan `package_code` berbeda yang memberikan fitur foto sama (mis. `reseller-addon-photobooth` vs `reseller-addon-photobooth_bundle`).
- **Kompatibilitas migrasi `041`:** Index `entitlements_active_reseller_addon_uniq` **tetap dipertahankan utuh** (tidak dihapus maupun diubah). Dua partial unique index baru bersifat aditif dan tidak mengubah riwayat transaksi lama.
- **Perbaikan database (`supabase/migrations/052_p0_concurrency_integrity.sql`):**
  - Fungsi `public.reseller_purchase_addon_atomic(...)` (`SECURITY DEFINER`, `set search_path = public`, khusus `service_role`):
    - Serialisasi per `invitation_id` dengan `pg_advisory_xact_lock(hashtextextended('kn_reseller_addon:' || p_invitation_id::text, 0))` dan `FOR UPDATE` pada `public.invitations`.
    - Fast-path idempotensi di bawah lock berdasarkan `reseller_point_ledger.idempotency_key`.
    - Pemeriksaan konflik lintas-`package_code` berbasis `features->>'photoBooth'` dan `features->>'photoWall'` sebelum memotong/mereservasi poin.
    - Menjalankan `reseller_point_reserve` (migrasi `040`) → `insert into public.entitlements` (dilindungi partial unique index) → `reseller_point_consume` (migrasi `040`) dalam **satu transaksi PostgreSQL** sehingga kegagalan di tengah transaksi otomatis me-rollback seluruh langkah.
- **Perbaikan aplikasi (`src/modules/reseller/points.ts`):**
  - `purchaseResellerInvitationAddon` memprioritaskan RPC `reseller_purchase_addon_atomic` (validasi `typeof db.rpc === "function"` dan bentuk `typeof row.addon_code === "string" && typeof row.point_cost === "number"`), memetakan kode error konflik/saldo/status, dan fallback ke alur `reserve → upsert → consume + releaseOnFailure` hanya pada `42883` / `PGRST202`.

---

## 2. Daftar File yang Diubah / Ditambahkan

| File | Jenis | Ringkasan |
|---|---|---|
| `supabase/migrations/052_p0_concurrency_integrity.sql` | Baru | Pre-flight query A–D (komentar), guard `MIGRATION_052_CONFLICT`, 2 partial unique index aditif, 3 RPC atomik `service_role`-only |
| `src/modules/billing/supabase-billing.ts` | Diubah | Integrasi RPC `apply_personal_renewal_atomic` (dengan fallback optimistic locking), `create_personal_order_atomic`, dan penanganan `23505` + audit log di `grantEntitlementForOrder` |
| `src/modules/billing/customer-status.ts` | Diubah | Menambahkan `findOverlappingFreshPendingPhotoOrder` pada cabang `addon-photobooth` dan `addon-photowall` sebelum *early return* |
| `src/modules/reseller/points.ts` | Diubah | Integrasi RPC `reseller_purchase_addon_atomic` dengan fallback aman untuk `42883`/`PGRST202` |
| `src/modules/billing/p0-concurrency-integrity.test.ts` | Baru | 7 skenario pengujian konkurensi tersimulasi, idempotensi, rollback, `23505`, fallback validator, dan kontrak statis migrasi `052` |
| `docs/audit/sprint-p0-2-database-integrity.md` | Baru | Laporan ini |

**Hal yang dipastikan TIDAK diubah:**
- Harga paket Personal maupun Reseller, aturan jumlah/masa berlaku poin.
- Env flag `BILLING_ENFORCEMENT` (tetap default `false`) dan `PUBLICATION_EXPIRY_ENFORCED` (tetap default `false`).
- Migrasi lama `001`–`051` dan index `entitlements_active_reseller_addon_uniq` (migrasi `041`).
- Sistem panduan interaktif / coachmark (tetap menunggu keputusan owner).
- Database produksi (nol query maupun migrasi dieksekusi ke produksi).

---

## 3. Hasil Pengujian Aktual

### Perintah yang dijalankan & hasil:
1. **`npx vitest run src/modules/billing src/modules/reseller`** — **exit 0**
   - **18/18 file test lulus**, **144/144 test lulus** (termasuk 7 test di `p0-concurrency-integrity.test.ts`).
   - Durasi: `16.01s`.
   - Catatan: beberapa pesan `stderr` muncul karena skenario test memang menyimulasikan error (`INSUFFICIENT_RESELLER_POINTS`, `SIMULATED_MID_TX_FAILURE`, `42702`, fallback kolom migrasi `039`) dan tidak adanya env Supabase di unit test.
2. **`npx tsc --noEmit`** — **exit 0** (tidak ada error TypeScript).
3. **`npx eslint src/modules/billing/customer-status.ts`** (dan sebelumnya `supabase-billing.ts`, `p0-concurrency-integrity.test.ts`, `points.ts`) — **exit 0** (tidak ada error/warning).

### Cakupan skenario di `p0-concurrency-integrity.test.ts` (7 test):
- Dua order renewal berbeda secara bersamaan (tanpa *lost update*, kedua periode terakumulasi secara monotonik).
- Retry webhook renewal berulang dan pemulihan setelah kegagalan parsial.
- Dua checkout Personal bersamaan (`addon-photobooth` vs `addon-photobooth-bundle`) + verifikasi validator fallback pra-052 menolak order pending tumpang-tindih (`409`).
- Dua order paid yang menabrak partial unique index `entitlements_active_photowall_uniq` (`23505`) di `grantEntitlementForOrder` → ditolak tanpa aktivasi ganda + mencatat audit log `order.duplicate_photo_addon_conflict`.
- Dua pembelian Reseller lintas-`package_code` (`photobooth` vs `photobooth_bundle`) bersamaan → hanya 1 sukses, saldo poin konsisten.
- Kegagalan transaksi di tengah eksekusi (`SIMULATED_MID_TX_FAILURE`) → poin tereservasi dan entitlement bersih ter-rollback.
- Verifikasi kontrak statis `supabase/migrations/052_p0_concurrency_integrity.sql`.

---

## 4. Keterbatasan Uji Integrasi (Transparansi)

- Di lingkungan container ini **tidak tersedia** `psql`, `postgres`, `initdb`, `pg_ctl`, maupun `docker`.
- Oleh karena itu, **uji konkurensi PostgreSQL multi-koneksi nyata belum dijalankan**. Pengujian di `p0-concurrency-integrity.test.ts` menggunakan **simulator mutex/transaksi async di memori** yang memvalidasi alur kode TypeScript, pemetaan error, dan fallback — **bukan** bukti perilaku lock, isolation level, atau constraint PostgreSQL sungguhan.
- **Suite test repository di luar `src/modules/billing` dan `src/modules/reseller`** belum dijalankan ulang pada putaran ini.

### Checklist Uji Konkurensi PostgreSQL Nyata (Wajib di Staging)
1. **Renewal paralel (2 sesi `psql`):** jalankan `select * from public.apply_personal_renewal_atomic(...)` dengan dua `p_order_id` berbeda pada `p_invitation_id` yang sama secara bersamaan; pastikan transaksi kedua menunggu `FOR UPDATE`, kedua baris `invitation_publication_periods` tersimpan, `renewal_count` naik +2, dan `invitations.expires_at` = akhir periode terjauh (+24 bulan dari baseline).
2. **Webhook retry:** panggil ulang `apply_personal_renewal_atomic` dengan `p_order_id` yang sama; pastikan `duplicate = true`, `applied = false`, dan `renewal_count`/`expires_at` tidak berubah.
3. **Personal checkout paralel:** kirim dua `POST` checkout (`addon-photobooth` dan `addon-photobooth-bundle`) secara paralel dari dua proses/tab terhadap staging; pastikan tepat 1 sukses (`200/201`) dan 1 ditolak (`409`), hanya 1 baris order `pending` baru.
4. **Reseller lintas-`package_code` paralel:** kirim dua `POST` pembelian (`photobooth` dan `photobooth_bundle`) secara paralel terhadap staging; pastikan tepat 1 sukses, 1 ditolak (`409`), `reserved_points = 0`, dan `balance_points` berkurang tepat satu kali.
5. **Uji constraint `23505`:** coba `insert` manual dua baris aktif dengan `features->>'photoBooth' = 'true'` dan `package_code` berbeda pada satu `invitation_id`; pastikan PostgreSQL menolak baris kedua dengan `23505` (`entitlements_active_photobooth_uniq`).
6. **Uji rollback mid-transaction:** panggil `reseller_purchase_addon_atomic` pada skenario constraint violation / error buatan (mis. saldo kurang atau `entitlement` sudah ada) dan pastikan `reseller_point_accounts.reserved_points` tetap `0` dan tidak ada entri `consume` yatim.

---

## 5. Risiko yang Masih Tersisa

1. **Status migrasi di produksi belum terverifikasi:** belum ada bukti apakah migrasi `039`, `040`, `041`, dan tentu saja `052` sudah diterapkan dengan bersih di database produksi.
2. **Potensi konflik data eksisting sebelum `052`:** jika produksi sudah memiliki duplikasi entitlement aktif `photoBooth` / `photoWall`, guard `MIGRATION_052_CONFLICT` akan menggagalkan penerapan `052` dengan aman (tanpa mengubah data) sampai rekonsiliasi manual dilakukan.
3. **Anomali bisnis `poin-5` reseller** (dari audit awal) belum disentuh sesuai batasan tugas.
4. **Flag penegakan produksi:** `BILLING_ENFORCEMENT` dan `PUBLICATION_EXPIRY_ENFORCED` masih default `false`. Jangan diaktifkan sebelum seluruh skenario billing/expiry/renewal lulus di staging dan database produksi terverifikasi.
5. **Keputusan owner terkait panduan interaktif / coachmark** masih tertunda.

---

## 6. Prosedur Rollout Aman (Staging → Produksi)

1. **Backup** database staging dan produksi (snapshot/PITR Supabase).
2. Jalankan **4 query pre-flight read-only (A–D)** dari header `supabase/migrations/052_p0_concurrency_integrity.sql` di **staging**:
   - Query A & B (duplikat aktif `photoBooth`/`photoWall`) **wajib 0 baris**.
   - Catat jika query C (stale renewal sync) atau D (overlapping pending order) menghasilkan baris untuk rekonsiliasi.
3. Terapkan `supabase/migrations/052_p0_concurrency_integrity.sql` di **staging**.
4. Jalankan **seluruh 6 skenario Checklist Uji Konkurensi PostgreSQL Nyata** (Bagian 4) + pengujian pembayaran sandbox Midtrans (checkout, retry webhook, renewal).
5. Ulangi langkah 2 (**query A–D read-only**) di **produksi** (dengan persetujuan eksplisit owner). Selesaikan rekonsiliasi manual jika A atau B > 0 baris.
6. Terapkan `supabase/migrations/052_p0_concurrency_integrity.sql` di **produksi** (sebelum atau bersamaan dengan deploy aplikasi — kode tetap memiliki fallback aman jika `052` belum terpasang).
7. Deploy aplikasi versi Sprint P0.2 dan pantau log `order.duplicate_photo_addon_conflict` serta error RPC.
8. Evaluasi pengaktifan `BILLING_ENFORCEMENT` / `PUBLICATION_EXPIRY_ENFORCED` **di tahap terpisah** setelah seluruh verifikasi produksi stabil.

---

## 7. Kesimpulan

**Sprint P0 belum dinyatakan selesai.** Seluruh patch kode, migrasi `052_p0_concurrency_integrity.sql`, perbaikan validator fallback `customer-status.ts`, dan verifikasi otomatis (`18/18` file, `144/144` test Vitest, `tsc --noEmit`, `eslint`) telah siap dan lolos. Tahap berikutnya yang wajib dilakukan sebelum menutup Sprint P0 adalah menerapkan dan menguji migrasi `052` di **PostgreSQL staging multi-koneksi nyata** serta menjalankan **query pre-flight read-only di database produksi** dengan persetujuan owner.
