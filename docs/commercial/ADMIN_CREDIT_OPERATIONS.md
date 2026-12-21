# Audit & Prosedur Operasi Kredit Admin — KalaNikah

> **Status Dokumen:** Audit Faktual Mekanisme Pemberian Kredit Manual & Daftar Perubahan Minimum.
> **Metode:** Inspeksi langsung terhadap `030_renewal_and_reseller_credits.sql`, `src/modules/reseller/credits.ts`, `app/api/platform-admin/*`, `src/modules/billing/supabase-billing.ts`, dan `src/components/platform-admin/PlatformAdminClient.tsx`.

---

## 1. Ringkasan Hasil Audit Kebutuhan Admin Minimum

| Kebutuhan Operasi Admin | Status Aktual | Bukti / Gap Faktual di Kode |
|---|---|---|
| **Melihat daftar mitra** | **Partial** | Tab `Workspace` di `PlatformAdminClient.tsx:630-665` menampilkan semua workspace (`name`, `slug`, `invitationCount`, `createdAt`), tetapi `getPlatformAdminOverview()` (`supabase-billing.ts:691-695`) **belum memilih `tenant_type` maupun `status`** sehingga admin tidak bisa membedakan mitra `reseller`/`white_label` dari akun personal atau melihat status suspend. |
| **Melihat saldo kredit** | **Tidak ada di Admin UI/API** | Tabel `reseller_credit_accounts` sudah ada (`030`), tetapi belum di-query di `getPlatformAdminOverview()` dan belum ada endpoint `GET /api/platform-admin/credits`. |
| **Memberikan kredit manual (aman)** | **Backend ada & aman; UI belum ada** | `POST /api/platform-admin/credits` (`app/api/platform-admin/credits/route.ts`) memakai `requirePlatformAdmin()`, validasi `zod`, memanggil `adminTopupResellerCredit()` → RPC `reseller_credit_topup` (`service_role` only, `SELECT ... FOR UPDATE`, `idempotency_key` unik), dan mencatat ke `audit_logs`. **Namun** belum ada form UI di `/platform-admin`. |
| **Koreksi / pengurangan kredit manual** | **Belum ada** | `reseller_credit_ledger` sudah mendukung `entry_type = 'adjustment'` (`030`), tetapi **belum ada RPC** `reseller_credit_adjust` untuk koreksi negatif yang aman jika admin salah input nominal top-up. |
| **Melihat ledger kredit** | **Tidak ada di Admin UI/API** | Belum ada endpoint `GET /api/platform-admin/credits?workspaceId=...` maupun tabel riwayat ledger di `PlatformAdminClient.tsx`. |
| **Melihat penggunaan kredit** | **Tidak ada di Admin UI/API** | Belum ada ringkasan total `consume` / pemakaian kredit per undangan untuk admin. |
| **Menangguhkan akun mitra yang melanggar kebijakan** | **Belum ada (baru per undangan)** | Saat ini `platformAdminManageInvitation` hanya menangguhkan **1 undangan** (`invitations.status = 'suspended'`). Belum ada endpoint `PATCH /api/platform-admin/workspaces/[id]` untuk mengubah `workspaces.status = 'suspended'`, dan **`publishInvitationWithResellerCredit()` belum mengecek `workspaces.status = 'active'`**. |
| **Mengubah biaya layanan reseller (Basic/Premium) terpusat** | **Belum ada** | `RESELLER_CREDIT_PRICING` (`packages-catalog.ts:231-240`) masih hardcoded di kode, belum terhubung ke `packages` / tabel konfigurasi yang bisa diedit admin. |

---

## 2. Audit Keamanan Mekanisme Pemberian Kredit Manual yang Sudah Ada

Yang **sudah aman** (dipertahankan):
- `POST /api/platform-admin/credits` diproteksi `requirePlatformAdmin()` (otorisasi sisi server ketat).
- Input divalidasi dengan `zod` (`UUID_RE`, integer positif, `referenceId` 4–100 char, `note` wajib min 3 char).
- `validateResellerTopupAmount()` membatasi rentang nominal (`Rp25.000`–`Rp50.000.000`, bilangan bulat positif).
- Mutasi saldo hanya terjadi inside Postgres RPC `reseller_credit_topup` (`SECURITY DEFINER`, `set search_path = public`, `revoke` dari `public/anon/authenticated`, `grant` hanya `service_role`).
- Anti-duplikasi dijaga oleh `idempotency_key` unik pada `reseller_credit_ledger`.
- Immutabilitas dijaga oleh trigger `reseller_credit_ledger_no_update` yang menolak `UPDATE` dan `DELETE`.
- Audit trail tercatat di `public.audit_logs` (`action = 'reseller_credit.topup'`, `actor_user_id`, `workspace_id`, `diff`).

Celah kecil yang **wajib ditutup** pada implementasi minimum berikutnya:
1. **Validasi status & tipe workspace:** `adminTopupResellerCredit()` dan `publishInvitationWithResellerCredit()` belum memeriksa apakah workspace benar-benar ada dan berstatus `'active'` (bukan `'suspended'`).
2. **Idempotency key lintas workspace:** pada `reseller_credit_topup` (`030`), jika `idempotency_key` sudah dipakai di workspace lain, RPC mengembalikan `duplicate: true` tanpa memverifikasi `v_existing.workspace_id = p_workspace_id` (perlu guard eksplisit agar tidak terjadi salah konfirmasi antar-mitra bila admin salah menempel `referenceId` sama).
3. **Koreksi salah nominal (`adjustment`):** butuh 1 RPC aditif `reseller_credit_adjust` untuk mengoreksi kelebihan input manual tanpa pernah mengubah atau menghapus baris ledger lama (dan tetap menjaga `balance_idr - reserved_idr >= 0`).
4. **Halaman UI Admin:** admin saat ini tidak bisa menjalankan operasi di atas tanpa memanggil API secara manual.

---

## 3. Daftar Perubahan Minimum yang Diperlukan (Tanpa Fitur Berlebih)

Urutan perubahan terkecil dan paling aman setelah audit ini disetujui:

1. **Migrasi aditif kecil (mis. `031_admin_reseller_ops_minimal.sql`):**
   - Tambah kolom `reseller_price_idr` (nullable integer `>= 0`) pada `public.packages` — seed awal: `basic = 25000`, `premium = 45000`.
   - Tambah RPC `reseller_credit_adjust` (`service_role` only, `SELECT ... FOR UPDATE`, wajib `note` alasan, cek `balance_idr - reserved_idr >= amount` bila pengurangan).
   - Perketat `reseller_credit_topup` agar memverifikasi `v_existing.workspace_id = p_workspace_id` saat mendeteksi `idempotency_key` duplikat.
2. **Hardening server helpers (`src/modules/reseller/credits.ts` & `supabase-billing.ts`):**
   - Baca harga reseller (`basic`/`premium`) dari `packages.reseller_price_idr` (fallback aman ke `RESELLER_CREDIT_PRICING`) agar admin dapat mengubah tarif dari satu tempat tanpa mengedit UI.
   - Cek `workspaces.status === 'active'` sebelum top-up / publikasi kredit (blokir workspace `suspended` dengan `403`).
   - Tambah query `tenant_type`, `status`, dan ringkasan saldo/pemakaian kredit di `getPlatformAdminOverview()`.
   - Tambah `platformAdminUpdateWorkspaceStatus()` untuk menangguhkan/mengaktifkan kembali akun mitra + catatan `audit_logs`.
3. **2 endpoint admin minimal:**
   - `GET /api/platform-admin/credits?workspaceId=...` (daftar saldo mitra atau ledger detail 1 workspace).
   - `PATCH /api/platform-admin/workspaces/[id]` (toggle `active` / `suspended` dengan alasan wajib & audit log).
   - *(Opsional pada `POST /api/platform-admin/credits`: dukung `mode: "topup" | "adjust_debit"` menggunakan RPC masing-masing.)*
4. **1 tab minimal di `PlatformAdminClient.tsx` (`Mitra & Kredit`):**
   - Tabel daftar mitra (`tenant_type`, `status`, saldo tersedia, saldo direservasi, total pemakaian kredit).
   - Form pemberian kredit manual (dan koreksi pengurangan jika perlu) dengan kolom `Reference ID` & `Alasan` wajib.
   - Drawer/panel riwayat ledger mitra terpilih.
   - Tombol `Tangguhkan Akun` / `Aktifkan Kembali` dengan konfirmasi & audit log.
   - Input `Harga Reseller` langsung di tab `Paket & Harga` yang sudah ada (menulis ke `packages.reseller_price_idr`).
5. **Sinkronisasi default UI reseller (minor):**
   - `MarginSimulatorClient.tsx` & `BusinessDashboardClient.tsx` membaca tarif reseller dari server/API (`tiers` pada `GET /api/business/credits` sudah mengirimnya!) sehingga tidak lagi mengandalkan angka literal.

---

## 4. SOP Operasional Pemberian Kredit Manual (Ringkas)

1. Reseller mentransfer dana pembelian kredit langsung ke rekening resmi KalaNikah.
2. Admin memverifikasi mutasi bank (nominal & pengirim cocok).
3. Admin membuka `/platform-admin` → tab **Mitra & Kredit**, memeriksa workspace & status mitra (`active`).
4. Admin mengisi **Nominal**, **Nomor Referensi Bank Unik** (berfungsi sebagai *idempotency key* anti-input ganda), dan **Catatan Verifikasi**.
5. Sistem mencatat entri `topup` pada `reseller_credit_ledger` dan entri `reseller_credit.topup` pada `audit_logs`.
6. Jika terjadi kesalahan input nominal oleh admin, **dilarang mengedit/menghapus database secara manual** — gunakan tindakan koreksi (`adjustment`) dengan alasan tertulis agar jejak audit tetap utuh.
