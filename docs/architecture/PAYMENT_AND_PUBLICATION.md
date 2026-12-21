# Arsitektur Pembayaran dan Publikasi — KalaNikah

> **Status Dokumen:** Audit Kondisi Aktual & Rancangan Target (Tidak Mengubah Payment Gateway Sebelum Keputusan Bisnis Final)

---

## 1. Kondisi Aktual di Repository (Terverifikasi)

Sudah ada fondasi billing yang cukup kuat di `supabase/migrations/022_billing_entitlements_and_platform_admin.sql`, `024_premium_music_and_minigame_entitlements.sql`, `src/modules/billing/`, dan `app/api/billing/webhook/route.ts`:

- **Tabel:** `packages`, `orders`, `order_events`, `entitlements`, `audit_logs`.
- **Server-priced order creation:** `createWorkspaceOrder()` membaca harga langsung dari tabel `packages` (tidak mempercayai nominal dari frontend).
- **Webhook verification:** `app/api/billing/webhook/route.ts` memverifikasi HMAC SHA-256 (`x-webhook-signature`/`x-signature-256`) atau signature SHA-512 Midtrans menggunakan `crypto.timingSafeEqual`.
- **Idempotency guard:** `order_events.provider_event_id` memiliki constraint `UNIQUE` (error `23505` mengembalikan `duplicate: true`).
- **Draft vs published snapshot:** `saveInvitationDraft()` tidak mengubah `published_revision_id` maupun `status`.
- **Mode enforcement:** `BILLING_ENFORCEMENT` default `false` (advisory mode).

### Gap & Bug Kritis yang Ditemukan Saat Audit

1. **Kebocoran Entitlement Antar-Undangan (KRITIS):**
   `getWorkspaceEntitlements()` (`src/modules/billing/supabase-billing.ts:235–279`) hanya memfilter `.eq("workspace_id", workspaceId)` dan **mengabaikan `invitation_id`**. Akibatnya, satu pembayaran untuk Undangan A membuat Undangan B, C, dst. dalam workspace yang sama ikut mendapat `canPublish: true` dan fitur Premium.
2. **Aktivasi Publikasi Terpisah dari Pembayaran:**
   `processVerifiedBillingWebhook()` memberikan baris `entitlements` saat `status = 'paid'`, tetapi **tidak memvalidasi `order.invitation_id` NOT NULL** dan **tidak mengaktifkan publikasi** (`publishInvitationDraft`).
3. **State Machine Order Belum Diperketat:**
   `processVerifiedBillingWebhook()` dan `platformAdminTransitionOrder()` belum mencegah transisi tidak valid (mis. `paid` → `failed`/`expired` karena webhook telat tiba!).
4. **Urutan Idempotency vs Validasi Nominal:**
   Di `processVerifiedBillingWebhook()` baris 460–497, `order_events` di-insert *sebelum* pengecekan `amountIdr < final_amount_idr`. Jika gateway/test mengirim ulang event ID yang sama dengan perbaikan, akan dianggap duplikat.
5. **Celah Validasi `premiumTemplates`:**
   `evaluatePremiumPublishConflicts()` memeriksa `syncedLyrics` dan `miniGame`, **belum memeriksa apakah template terpilih bertier `premium`** saat entitlement `premiumTemplates = false`.
6. **Batas Draft Bertentangan dengan Model Bisnis:**
   `POST /api/dashboard/invitations` membatasi pembuatan draft menggunakan `maxInvitations` ketika `BILLING_ENFORCEMENT=strict`.
7. **Ketidakcocokan SQL Grant pada Migrasi 022:**
   `orders` di-grant `select, update` ke `authenticated` (tanpa `insert`, padahal ada policy `orders_owner_insert_pending`), sedangkan `packages` dan `entitlements` di-grant `insert, update, delete` penuh ke `authenticated` (meski terlindungi RLS `is_platform_admin()`). Prinsip *least privilege* menyarankan semua mutasi sensitif billing hanya lewat `service_role`.
8. **Fallback `packages` saat DB gagal & placeholder harga:**
   `DEFAULT_PACKAGES` masih memuat harga contoh dan tidak boleh menjadi acuan transaksi produksi.
9. **Belum ada flow checkout gateway live (snap/invoice URL creation)** — baru tersedia provider `manual` di `createWorkspaceOrder()` + endpoint webhook penerima.

---

## 2. Target Arsitektur Pembayaran Per Undangan

### 2.1 Kepemilikan Transaksi & Entitlement
- Setiap `order` untuk publikasi/upgrade/add-on undangan **wajib memiliki `invitation_id NOT NULL`** (validasi server: `invitations.workspace_id === order.workspace_id`).
- Setiap `entitlement` hasil pembelian undangan **wajib memiliki `invitation_id NOT NULL`**.
- Buat fungsi kanonis baru:
  ```ts
  getInvitationEntitlements(db, invitationId, workspaceId, { isLegacyRoot })
  ```
  yang hanya menggabungkan:
  1. `entitlements` aktif & belum kedaluwarsa dengan `invitation_id = <target>`, dan
  2. (khusus legacy) `FULL_LEGACY_ENTITLEMENTS` bila `is_legacy_root = true`.
  - Entitlement milik undangan lain dalam workspace yang sama **tidak pernah** diikutkan.

### 2.2 State Machine Order yang Aman

```text
                ┌──────────────► expired (re-checkout buat order baru)
                │
pending ────────┼──────────────► failed  (re-checkout buat order baru)
   │            │
   └──► paid ◄──┘ (terverifikasi server/webhook + nominal >= tagihan)
          │
          └──► refunded (nonaktifkan entitlement terkait + catat audit log)
```

Aturan transisi wajib di server (dan disarankan dijaga via RPC/transaksi atomik Postgres):
- `paid` **tidak boleh** mundur menjadi `pending`, `failed`, atau `expired` oleh webhook terlambat.
- `refunded` **tidak boleh** kembali menjadi `paid`.
- Validasi nominal (`amountIdr === final_amount_idr` atau `>=` sesuai kebijakan gateway) dan mata uang (`IDR`) **sebelum** mengaktifkan order & entitlement.
- Semua perubahan status dilakukan atomik: update `orders` + insert/update `entitlements` + insert `audit_logs`.

### 2.3 Snapshot Entitlement (Perlindungan Pembeli)
Saat order menjadi `paid`:
- Salin `features` snapshot dari `packages.entitlements` (dan `package_code`, `duration_days`/`expires_at`) ke baris `entitlements` milik `invitation_id`.
- Perubahan harga atau isi fitur paket di katalog `packages` pada masa depan **tidak boleh mengurangi hak** undangan yang sudah dibayar.

### 2.4 Alur Aktivasi Publikasi Pasca-Bayar
1. Pengguna memilih paket & slug di tahap **Publikasikan**, lalu klik *Lanjut ke Pembayaran*.
2. Server memeriksa `readiness` + `slug` tersedia (reserved check) + membuat `orders` (`status = 'pending'`, `invitation_id` wajib, `requested_package_code`, `expected_draft_revision_id` disimpan di `metadata`).
3. Pengguna membayar di halaman pembayaran gateway (redirect/Snap/VA/QRIS).
4. **Frontend TIDAK BOLEH mengaktifkan publikasi.** Frontend hanya melakukan polling status order (`GET /api/dashboard/orders?invitationId=...`) untuk menampilkan UI sukses.
5. **Webhook server terverifikasi** menerima event `paid`:
   - Verifikasi signature & timestamp (bila didukung gateway).
   - Validasi nominal & `order_code` + idempotency (`provider_event_id`).
   - Update `orders.status = 'paid'`.
   - Upsert `entitlements` terikat ke `order.invitation_id` (unique per `source_order_id` mencegah double-grant).
   - Jika `metadata.autoPublish === true` dan draft memenuhi `readiness` + tidak ada konflik entitlement baru, server otomatis mempromosikan snapshot draft menjadi `published_revision_id` & `status = 'published'`.
   - Revalidate path publik & catat `audit_logs`.

---

## 3. Skenario Khusus yang Wajib Ditangani

| Skenario | Perilaku yang Diharapkan |
|---|---|
| **Edit undangan pasca-bayar** | Draft berubah, `status` tetap `published`, tidak diminta bayar ulang. |
| **Ganti template dalam entitlement yang sama** | Misalnya Free → Free (atau Premium → Premium saat sudah punya entitlement Premium): publikasi ulang gratis. |
| **Upgrade tier (Standard → Premium)** | Hitung harga upgrade sesuai kebijakan produk (belum final); buat `orders` baru terikat `invitation_id` yang sama; setelah lunas, tambah/merge entitlement baru tanpa memutus status `published`. |
| **Gunakan fitur premium di draft tanpa bayar** | Diizinkan di draft & preview agar pengguna bisa mencoba; diblokir **hanya** saat mencoba mempublikasikan (disertai opsi *Nonaktifkan Sementara Non-Destruktif* atau *Upgrade*). |
| **Undangan baru di akun yang sama** | Gratis membuat & mengedit draft; wajib transaksi publikasi baru saat ingin menerbitkan. |
| **Expiration / Renewal** | Jika `OD-02` memutuskan ada masa aktif: saat `expires_at <= now()`, `applyEntitlementsForPublicRender()` menahan fitur berbayar/tampilkan halaman perpanjangan tanpa menghapus data; order renewal memperpanjang `expires_at` dari `max(now, expires_at)`. |
| **Refund / Chargeback** | Nonaktifkan `entitlements` untuk `source_order_id` terkait, evaluasi ulang status publikasi sesuai kebijakan `OD-07`, dan catat `audit_logs`. |
| **Rekonsiliasi Pembayaran** | Pekerjaan terjadwal (cron) opsional memanggil API status gateway untuk order `pending` > N menit/jam bila webhook sempat gagal terkirim. |

---

## 4. Kesiapan Payment Gateway

Jangan mengubah adapter `src/modules/billing/webhook.ts` secara tergesa-gesa sebelum keputusan `OD-06` (Midtrans vs Xendit vs lainnya) ditetapkan. Arsitektur adapter yang direkomendasikan saat dipilih nanti:
- `PaymentProviderAdapter` interface: `createCheckoutSession(order)`, `verifyWebhook(req, rawBody)`, `fetchTransactionStatus(orderCode)`.
- `app/api/billing/webhook/route.ts` memetakan webhook ke event kanonis tunggal sebelum memanggil `processVerifiedBillingWebhook()` (yang sudah atomik & idempoten).
- Semua secret (`MIDTRANS_SERVER_KEY`, `XENDIT_CALLBACK_TOKEN`, `PAYMENT_WEBHOOK_SECRET`) hanya dibaca server-side dari environment variables.
