# Arsitektur Undangan (Invitation Architecture) — KalaNikah

> **Status Dokumen:** Audit Kondisi Aktual & Rancangan Target
> **Komponen Inti yang Dipertahankan:** `InvitationDocumentV1`, `DocumentRenderer`, Component Registry, 6 Template Design Systems, `InvitationBuilder`, `VisualEditorStudio`, Autosave, Undo/Redo, & Revision Snapshots.

---

## 1. Pemisahan Entitas Inti

Target jangka panjang KalaNikah memisahkan dengan tegas sembilan entitas berikut agar tidak ada asumsi *"1 akun = 1 undangan"* maupun *"1 slug unik global"*:

```text
User / Account (auth.users + profiles)
  └── workspace_members / tenant_members (M:N)
        └── Tenant / Business (tenants — berevolusi dari workspaces)
              ├── Customer (customers — opsional untuk reseller; implisit untuk direct)
              ├── Domain (domains — milik platform atau tenant)
              └── Invitation (invitations — 1 tenant : N undangan)
                    ├── InvitationRevision (invitation_revisions — draft & published snapshots)
                    ├── Publication (publications — state publikasi, domain_id, slug, aktif/expires)
                    │     └── SlugRedirect (slug_redirects — redirect 301/308 slug lama)
                    ├── Order / Transaction (orders — terikat ke invitation_id)
                    ├── Entitlement (entitlements — scoped ke invitation_id)
                    ├── InvitationAsset (invitation_assets — media terpartisi)
                    ├── GuestLink / RSVP / Wishes / Rundown / PhotoBooth / GameScores
                    └── EditShareLink (invitation_edit_links — customer-assisted)
```

---

## 2. Kondisi Aktual vs Target Entitas

| Entitas | Kondisi Aktual (Migrasi 016–024) | Gap & Arah Pengembangan |
|---|---|---|
| **User / Account** | `auth.users` + `public.profiles` (`platform_role`: `user`, `support`, `platform_admin`). | Sudah solid. Tambah dukungan Google OAuth. |
| **Tenant / Business** | `public.workspaces` (`id`, `owner_id`, `name`, `slug`) + `public.workspace_members` (`owner/editor/moderator/viewer`). | Dapat diperluas secara aditif menjadi *Tenant* dengan kolom `type` (`personal`/`reseller`/`whitelabel`), `branding`, `status`, dan `settings` (tanpa mengganti tabel `workspaces`). |
| **Customer** | Belum ada entitas terpisah (owner workspace = pelanggan langsung). | Tambah tabel `public.customers` berelasi ke `workspace_id` untuk kebutuhan Reseller & White-Label. Direct customer tidak wajib membuat baris `customers`. |
| **Invitation** | `public.invitations` dengan `workspace_id`, `slug` (global unique!), `custom_domain` (nullable unique), `status` (`draft/published/archived/suspended`), `draft_revision_id`, `published_revision_id`, `is_legacy_root`. | Pertahankan `invitations` sebagai entitas proyek. Pindahkan kepemilikan namespace publik (`domain_id` + `slug` unik komposit) dan metadata publikasi secara bertahap. |
| **Revision Snapshot** | `public.invitation_revisions` (`revision_number`, `schema_version`, `document` JSONB, `kind`: `autosave/checkpoint/published/template_fork`). | **Sangat baik & dipertahankan!** Sudah memisahkan draft aktif (`draft_revision_id`) dan snapshot publik (`published_revision_id`). Perlu kebijakan retensi/compaction untuk `autosave` agar tabel tidak membengkak seiring waktu. |
| **Publication** | Masih tercampur sebagai kolom `status`, `published_revision_id`, `published_at`, `expires_at` pada `invitations`. | Evaluasi fase menengah: pertahankan kolom pada `invitations` untuk kesederhanaan Direct Customer, atau ekstrak `invitation_publications` bila satu undangan kelak butuh multi-domain/multi-endpoint atau riwayat siklus tayang terpisah. |
| **Domain & Slug** | `invitations.slug` (global unique) + `invitations.custom_domain` (unique). | Ekstrak ke tabel `domains` & `slug_redirects` (lihat `DOMAIN_AND_SLUG_STRATEGY.md`). |
| **Transaction & Entitlement** | `orders` & `entitlements` ada (migrasi 022), tetapi `entitlements` masih dibaca per `workspace_id`. | Ubah scoping ke `invitation_id` (lihat `PAYMENT_AND_PUBLICATION.md`). |

---

## 3. Core Engine Rendering & Parity Preview vs Produksi

Arsitektur dokumen tunggal saat ini sudah tepat dan **wajib dipertahankan**:

- **Canonical Schema:** `InvitationDocumentV1` (`src/modules/invitations/schema.ts`, tervalidasi Zod).
- **Template Design Systems:** 6 modul independen di `src/templates/<template-id>/` (`template.config.ts`, `styles.ts`, `components/*`), diregistrasi lewat `src/templates/registry.ts`.
- **Single Renderer:** `src/components/invitation/DocumentRenderer.tsx` dipakai di:
  1. `InvitationBuilder` (Step 2 side preview, Step 5 full preview, modal template preview).
  2. `VisualEditorStudio`.
  3. `/i/[slug]` (produksi lewat `DocumentInvitationView.tsx`).
- **Entitlement View Sanitizer:** `applyEntitlementsForPublicRender(doc, entitlements)` (`src/modules/billing/premium-features.ts`) menyembunyikan fitur premium yang tidak aktif/kedaluwarsa **saat render saja** tanpa pernah merusak atau menghapus data tersimpan di `invitation_revisions.document`.

### Gap yang Ditemukan pada Renderer & Template Switch
1. **`premiumTemplates` enforcement:** Saat ini `evaluatePremiumPublishConflicts` hanya mengecek `syncedLyrics` dan `miniGame`, belum mengecek apakah `doc.template.id` memiliki `tier === "premium"` pada `TEMPLATE_CATALOG`.
2. **Dynamic content & compatibility:** Keenam template harus terus dijaga oleh automated compatibility test (`src/templates/templates.test.ts`) agar penambahan/penghapusan acara, perubahan urutan section, dan data opsional kosong tidak pernah merusak layout.

---

## 4. Lifecycle Satu Undangan (Draft → Published → Edited → Archived)

```text
[Create Draft] ──► draft_revision_id = rev#1 (template_fork), status = 'draft'
      │
      ├── [Edit / Autosave / Swap Template / Upload Photo]
      │     └── Buat rev#N (autosave/checkpoint), geser draft_revision_id saja
      │         (published_revision_id & status TIDAK pernah berubah!)
      │
      ├── [Pay & Publish] (server-side verified)
      │     └── Pastikan entitlement invitation_id aktif + validasi readiness + cek konflik premium
      │     └── Buat rev#M (kind='published'), set status='published', published_revision_id=rev#M
      │
      ├── [Post-Publish Edit]
      │     └── draft_revision_id maju ke rev#M+1 (hasUnpublishedChanges = true)
      │     └── Tamu di publik tetap melihat rev#M tanpa gangguan
      │     └── [Terbitkan Perubahan] → gratis bila masih dalam entitlement yang sama
      │
      └── [Archive / Suspend]
            └── status = 'archived' atau 'suspended' → halaman publik mengembalikan 404/tutup
```

### Optimistic Concurrency & Retensi Revisi
- `saveInvitationDraft()` sudah mendukung `expectedDraftRevisionId` untuk mencegah tab ganda saling menimpa (mengembalikan HTTP `409`).
- **Gap kecil:** `nextNumber` dihitung lewat `SELECT MAX(revision_number)` lalu `INSERT` (berpotensi race condition `23505` bila dua request menyimpan bersamaan). Rekomendasi: bungkus pembuatan revisi dalam **Postgres RPC atomik** atau retry terbatas pada error `23505`.
- **Rekomendasi retensi:** Saat jumlah revisi `kind='autosave'` melebihi ambang wajar (mis. 30–50 revisi terbaru per undangan), lakukan pemangkasan berkala sambil **selalu mempertahankan** revisi `published`, `checkpoint`, dan `draft_revision_id` aktif.

---

## 5. Multi-Invitation per Akun

Kemampuan satu akun memiliki banyak undangan **sudah didukung di skema DB** (`workspaces 1:N invitations`), sehingga tidak perlu merombak tabel inti. Yang perlu disesuaikan:
1. Hapus pengecekan `checkCanCreateInvitation(maxInvitations)` untuk pembuatan draft pada `POST /api/dashboard/invitations` (ganti dengan rate-limit anti-abuse yang wajar).
2. Pastikan seluruh route dan query anak (`guest_links`, `rsvp_guests`, `wishes`, `photobooth_photos`, `rundown_items`, `game_scores`, `invitation_assets`) selalu terikat pada `invitation_id` (sudah diperketat di migrasi 019).
3. Tambahkan endpoint `DELETE`/`PATCH { status: 'archived' }` pada `/api/dashboard/invitations/[id]` dan aksi arsip/duplikasi di `/dashboard`.
4. Tambahkan aksi *Ubah Slug* di tab Publikasikan (dengan mekanisme redirect dari `slug_redirects` bila undangan sudah pernah terbit).
