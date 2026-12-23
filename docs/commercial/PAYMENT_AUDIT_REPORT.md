# Laporan Audit & Penguatan Sistem Pembayaran KalaNikah

Dokumen ini merangkum hasil audit menyeluruh (*end-to-end*) atas sistem pembayaran **Personal** maupun **Reseller** di KalaNikah, perbaikan keamanan & integritas yang telah diterapkan pada kode dan migrasi database, instrumen rekonsiliasi *read-only*, serta daftar verifikasi wajib di lingkungan *staging/sandbox* sebelum produksi.

---

## 1. Peta Arsitektur Sistem Pembayaran

### A. Pembayaran Personal (Per Undangan)
- **Endpoint Client & Server**:
  - `POST /api/dashboard/orders` (`app/api/dashboard/orders/route.ts`) -> `createWorkspaceOrder` (`src/modules/billing/supabase-billing.ts`)
  - `POST /api/dashboard/orders/[id]/snap` (`app/api/dashboard/orders/[id]/snap/route.ts`) -> `createOrGetOrderSnapToken`
  - `POST /api/dashboard/orders/[id]/sync` (`app/api/dashboard/orders/[id]/sync/route.ts`) -> `syncOrderMidtransStatus` ("Cek Status")
  - `POST /api/billing/webhook` (`app/api/billing/webhook/route.ts`) -> `processVerifiedBillingWebhook`
  - `PATCH /api/platform-admin/orders/[id]` (`app/api/platform-admin/orders/[id]/route.ts`) -> verifikasi/refund/kedaluwarsa manual admin
- **Tabel Utama**: `packages`, `orders`, `order_events`, `entitlements`, `audit_logs`.
- **Masa Aktif & Harga**: `Basic` Rp49.000, `Premium` Rp89.000, `renewal-12m` Rp29.000 (12 bulan aktif sejak publikasi pertama + 30 hari masa tenggang). Harga & hak akses dikunci penuh di server dari tabel `packages`.

### B. Pembayaran & Poin Reseller
- **Endpoint Top-Up & Pemakaian Poin**:
  - `GET/POST /api/business/points` -> `getResellerPointDashboardSnapshot`, `createResellerPointOrder` (`src/modules/reseller/points.ts`)
  - `POST /api/business/points/orders/[id]/snap` -> `createOrGetResellerPointOrderSnapToken`
  - `POST /api/business/points/orders/[id]/sync` -> `syncResellerPointOrderFromMidtrans` ("Cek Status")
  - `POST /api/billing/webhook` (untuk order berawalan `PTS-`) -> `processVerifiedResellerPointWebhook`
  - `POST /api/business/points/publish` -> `publishOrReactivateResellerInvitation` (1 poin = 6 bulan aktif, 0 hari tenggang)
  - `POST /api/business/points/addons` -> `purchaseResellerInvitationAddon` (add-on PhotoBooth / PhotoWall / Bundel per undangan)
  - `POST /api/platform-admin/points` -> `adminProcessResellerPointOrder`, `adminAdjustOrGrantResellerPoints`
- **Tabel Utama**: `reseller_point_packages`, `reseller_point_orders`, `reseller_point_order_events`, `reseller_point_accounts`, `reseller_point_ledger`, `reseller_addon_configs`, `entitlements`, `audit_logs`.
- **Database RPC (Migrasi `035` -> `040`)**:
  - `reseller_point_grant`
  - `reseller_point_deduct_adjustment`
  - `reseller_point_reserve`
  - `reseller_point_consume`
  - `reseller_point_release`

---

## 2. Daftar Temuan Audit & Status Perbaikan

### Critical / High (P0 & P1) — Sudah Diterapkan pada Kode & Migrasi
1. **Ambiguitas Kolom `42702` & Idempotency Race di 5 RPC Poin (`035` -> `040_fix_reseller_point_rpcs.sql`)**:
   - Semua referensi kolom kini menggunakan alias eksplisit (`w`, `l`, `a`, `acc`).
   - Pemeriksaan `idempotency_key` diulang setelah `FOR UPDATE` pada baris akun untuk mencegah pemberian/pemotongan ganda bila webhook & "Cek Status" berjalan bersamaan.
   - Penolakan `IDEMPOTENCY_KEY_CONFLICT` jika `workspace_id`, `entry_type`, atau `points` tidak cocok; akses `EXECUTE` dikunci hanya untuk `service_role`.
2. **Legacy Credit RPCs `42702` & Pengetatan RLS Direct-Write (`041_payment_system_hardening.sql`)**:
   - Memperbaiki 4 RPC `reseller_credit_*` (`topup`, `reserve`, `consume`, `release`) dengan alias eksplisit + post-lock idempotency.
   - Menambahkan unique partial index `reseller_point_orders_payment_ref_uniq` dan `entitlements_active_reseller_addon_uniq` (mencegah aktivasi ganda add-on pada undangan yang sama).
   - Mencabut izin `INSERT/UPDATE/DELETE` langsung dari klien (`anon`/`authenticated`) pada `public.orders` dan `public.reseller_orders`; seluruh mutasi resmi melalui backend dengan `serviceClient()` setelah validasi membership (`supabase-reseller.ts` turut disesuaikan).
3. **Verifikasi `fraud_status` Kartu Kredit di Webhook (`src/modules/billing/webhook.ts`)**:
   - `transaction_status === "capture"` kini hanya dipetakan menjadi `"paid"` bila `fraud_status === "accept"` (`"deny"` -> `"failed"`, `"challenge"` atau kosong -> `"pending"`).
4. **Race Condition Admin Approval & Optimistic Lock (`src/modules/reseller/points.ts`)**:
   - `adminProcessResellerPointOrder` menggunakan optimistic lock `.eq("status", order.status)` saat `cancel` (`409` jika berpacu) serta pemulihan `23505` / baca ulang status saat `approve_paid`.
   - `adminAdjustOrGrantResellerPoints` (`deduct`) kini mencatat `audit_logs` (`reseller_point.admin_deducted`).
   - `publishOrReactivateResellerInvitation` gagal eksplisit (`500`) jika pemberian entitlement gagal (mengembalikan reservasi poin), dan `purchaseResellerInvitationAddon` memetakan `23505` menjadi `409` setelah merilis reservasi poin.
   - `processVerifiedResellerPointWebhook` memiliki fallback `isMissingColumnError` pada kolom `039` (`payment_ref`) agar kompatibel dengan schema sebelum `039`.
5. **Konsistensi Nominal Checkout Personal (`src/components/dashboard/billing/PublishConfirmationClient.tsx`)**:
   - Menghapus opsi ganda tersembunyi `includeCustomDomain` agar nominal tampil pada layar checkout selalu 100% sama dengan `final_amount_idr` transaksi Midtrans Snap.
6. **Akurasi Agregat Overview Admin & Error Guard (`src/modules/billing/supabase-billing.ts`)**:
   - `getPlatformAdminOverview` menghitung agregat dari kueri hingga `5000` baris (bukan terpotong `.limit(100)`), dan `platformAdminManageInvitation` memeriksa error `entitlements.insert`.
   - `createWorkspaceOrder` menyerialisasi permintaan bersamaan via lock in-flight agar double-click tidak membuat order `pending` ganda.
   - `createOrGetOrderSnapToken` dan `createOrGetResellerPointOrderSnapToken` memvalidasi masa berlaku token Snap (batas cache 22 jam) serta menyinkronkan status Midtrans terlebih dahulu saat token kedaluwarsa atau terkena `409 alreadyExists`.
7. **Rate-Limiting Webhook Midtrans (`app/api/billing/webhook/route.ts`)**:
   - Menaikkan batas ingress webhook (`600/menit`) agar lonjakan retry Midtrans tidak terkena `429`, sambil mempertahankan batas ketat (`60/menit`) khusus percobaan signature tidak valid.

### Medium / Low (P2 & P3) — Sudah Diterapkan
- **Sanitasi Callback URL (`src/modules/billing/midtrans.ts`)**: `sanitizeSafeHttpsUrl` menolak skema `http://` publik eksternal dan hanya mengizinkan `https://` (atau `http://localhost` / `http://127.0.0.1` untuk pengembangan lokal).
- **Deduplikasi Client URL Guard (`src/components/dashboard/billing/midtrans-client.ts`)**: `isSafeMidtransUrl` kini digunakan bersama oleh `BillingClient.tsx`, `PublishConfirmationClient.tsx`, dan `ResellerPointsPanel.tsx`.

---

## 3. Instrumen Rekonsiliasi Read-Only (`GET /api/platform-admin/reconciliation`)

Implementasi berada di `src/modules/billing/reconciliation.ts` (khusus `SELECT`, **tanpa auto-mutasi, tanpa auto-refund, dan tanpa auto-clawback**) dan tersedia melalui tab **Rekonsiliasi** di halaman `/platform-admin`:

1. `paidResellerOrdersMissingGrant`: order poin `paid` tanpa `points_granted_at` atau tanpa entri `reseller_point_ledger` bertipe `purchase`.
2. `ledgerPurchasesWithUnpaidOrder`: entri ledger `purchase` yang mengacu ke order berstatus selain `paid` (misalnya `refunded` untuk ditindaklanjuti penyesuaian manual admin).
3. `resellerPointBalanceDrift`: selisih `balance_points` / `reserved_points` pada `reseller_point_accounts` terhadap rekap bersih `reseller_point_ledger`.
4. `stuckReservedPoints`: akun poin dengan `reserved_points > 0` (indikasi reservasi menggantung).
5. `paidPersonalOrdersMissingEntitlement`: order Personal `paid` yang belum memiliki baris `entitlements` terkait.
6. `activeEntitlementsWithUnpaidOrder`: hak akses aktif bersumber `order` yang order-nya tidak berstatus `paid`.
7. `stalePendingOrders`: pesanan `pending` (Personal maupun Reseller Poin) berusia lebih dari 24 jam.

---

## 4. Daftar Verifikasi Staging & Sandbox (Wajib Sebelum Produksi)

> Catatan: Pengujian di lingkungan pengembangan menggunakan unit test terisolasi (mock database/network) karena container tidak terhubung ke instance Supabase maupun Midtrans live. Langkah berikut wajib dijalankan pada environment staging nyata sebelum go-live:

- [ ] Jalankan migrasi `039`, `040_fix_reseller_point_rpcs.sql`, dan `041_payment_system_hardening.sql` pada database staging Supabase; verifikasi seluruh 5 RPC `reseller_point_*` dan 4 RPC `reseller_credit_*` terdaftar serta izin `anon/authenticated` pada mutasi `orders`/`reseller_orders` dicabut.
- [ ] Konfigurasi environment server staging: `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION=false`, `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION=false`, dan `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] Uji pembayaran Personal `Basic` (Rp49.000) & `Premium` (Rp89.000) melalui Midtrans Sandbox: verifikasi Snap terbuka, webhook `settlement` memicu `entitlements` aktif, klik "Cek Status" berulang tetap idempoten, dan masa aktif 12 bulan tercatat saat publikasi pertama.
- [ ] Uji kasus kartu kredit `capture` dengan `fraud_status=challenge` dan `fraud_status=deny` di Sandbox: pastikan keduanya tidak mengaktifkan publikasi ataupun menambah poin reseller.
- [ ] Uji top-up Poin Reseller (`PTS-...`) di Midtrans Sandbox: picu webhook `settlement` dan klik "Cek Status" bersamaan, pastikan poin hanya bertambah satu kali di `reseller_point_ledger` dan `reseller_point_accounts`.
- [ ] Uji publikasi undangan reseller (1 poin -> 6 bulan aktif, grace 0 hari) dan pembelian add-on photo reseller (konfirmasi `409` bila diklik ganda untuk add-on yang sama).
- [ ] Buka tab **Rekonsiliasi** di `/platform-admin` dan pastikan hasil audit menunjukkan `0` ketidaksesuaian setelah seluruh skenario uji selesai.
