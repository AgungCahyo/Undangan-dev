# 03 — UX Friction & Reseller Customer Audit (Phase P0)

This audit documents cross-platform UX friction, commercial/messaging discrepancies, and a dedicated deep dive into the **Reseller Customer Data-Entry experience (`/share/edit/[token]`)**.

---

## 1. Cross-Platform UX & Product-Model Findings

### A. Billing Duration Messaging Mismatch
- `app/page.tsx:103` promises: *"Coba gratis tanpa batas waktu · Tersimpan otomatis · **Bayar sekali saat siap tayang**"*.
- `app/pricing/page.tsx:221,327` explains: *"masa aktif sendiri selama **12 bulan sejak publikasi berhasil**"*.
- **Risk**: Couples may interpret *"Bayar sekali"* as lifetime hosting, then feel surprised at renewal after 12 months. Clarify consistently in P3 without changing the actual billing model (e.g., *"Aktif 12 bulan sejak tayang, tanpa langganan bulanan otomatis"*).

### B. Reseller Commercial Model Discrepancy
- The Platform Renaissance brief mentions *"Reseller application / Pending approval"*.
- Actual codebase (`app/business/page.tsx:174-175`) implements **self-serve automatic activation**: *"Apakah saya perlu menunggu persetujuan admin untuk menjadi reseller? Tidak perlu. Pilih paket poin reseller dan selesaikan pembayaran melalui halaman Aktivasi Reseller."*
- **Action**: Keep copy aligned with the **existing self-serve point activation flow**. Do NOT invent a pending-approval UI unless the business model is explicitly changed.

### C. Builder Step Labels Still Utilitarian
- `src/components/dashboard/builder/InvitationBuilder.tsx:118-123` currently labels the 6 steps:
  `Template` → `Isi Data` → `Foto` → `Personalisasi` → `Pratinjau` → `Publikasikan`.
- Opportunity for warmer, more human-centered studio phrasing during P4 (e.g., `Pilih Desain` → `Isi Cerita` → `Tambah Foto` → `Percantik` → `Lihat Hasil` → `Terbitkan`). Verify mobile tab widths before changing.

### D. Missing Loading Skeletons (`loading.tsx`)
- Authenticated routes (`/dashboard/*`, `/onboarding`, `/business/*`, `/platform-admin`) have `loading.tsx`.
- Public & token-scoped routes (`/templates`, `/templates/[slug]`, `/pricing`, `/business`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/share/edit/[token]`) lack `loading.tsx`.

### E. Duplicate Admin Surfaces
- `/admin` (legacy single-wedding admin with 9 API routes) coexists with `/platform-admin` (multi-tenant platform console with 11 API routes). Confirm whether `/admin` is still actively required before deciding whether to keep it isolated or deprecate it in a separate scope.

### F. Browser-Native Dialog Safety
- Zero runtime calls to `window.alert` or `window.confirm` were detected in the platform source code (clean).

---

## 2. Deep Audit — Reseller Customer Data-Entry (`/share/edit/[token]`)

**Files**: `app/share/edit/[token]/page.tsx`, `src/components/business/CustomerAssistedEditorClient.tsx` (741 lines).

### Strengths Already Implemented
- Clean whitelabel support (`branding.displayName`, `logoUrl`, `accentColor`, and `hidePlatformBadge` when `tenantType === "whitelabel"` — line 110).
- Correct indexing guard (`robots: { index: false, follow: false }` — `page.tsx:22`).
- Properly excludes billing, points, and publish controls so reseller customers cannot see internal commercial operations.
- Optional media upload gating via token scope `scopes.includes("media")` (`page.tsx:54`).

### Defects & Friction Found (Prioritized)

| # | Severity | Issue | Exact Evidence | User Impact |
| --- | --- | --- | --- | --- |
| 1 | **High** | Inputs use `text-sm` (14px) instead of `.input-box` | `CustomerAssistedEditorClient.tsx:299-494` | **Triggers iOS Safari auto-zoom** on every text input focus, disrupting mobile filling. |
| 2 | **High** | Gallery upload lacks thumbnails, preview, and delete/remove action | `CustomerAssistedEditorClient.tsx:702-720` | Couples only see `X / 12 foto` and *"Tambah ke Galeri"* with no way to verify what they uploaded or remove a mistaken photo. |
| 3 | **High** | No draft preview link/button | `CustomerAssistedEditorClient.tsx` (whole file) | Couples enter text & photos blindly without seeing how their chosen invitation design looks. |
| 4 | **Medium** | Touch targets below 44px on photo upload controls | `CustomerAssistedEditorClient.tsx:676` (`min-h-[38px]`) & line 494 (`min-h-[40px]`) | Hard to tap reliably on smartphones. |
| 5 | **Medium** | Inconsistent gallery photo cap (12 vs 24) with no explanation | `CustomerAssistedEditorClient.tsx:702,707,720` (12) vs `BuilderPhotosStep.tsx:440` (24) | Reseller customers hit an unexplained lower cap than Personal Builder users. |
| 6 | **Medium** | Only edits first event time (`times[0]`) and drops additional sessions | `app/share/edit/[token]/page.tsx:88` (`item.times[0]?.value ?? ""`) | Multi-session events (e.g., Akad + Resepsi sub-sessions) lose data visibility or cannot be completed by couples. |
| 7 | **Medium** | Missing invitation fields commonly expected by couples | `CustomerAssistedEditorClient.tsx` | Missing `parentLabel`, Instagram handle, `mapsUrl`, Love Story, Digital Gift/Envelope, and RSVP notes. |
| 8 | **Medium** | No auto-save or unsaved-changes guard | `CustomerAssistedEditorClient.tsx:617` (manual `"Simpan Data Draft"`) | Couples who close the browser tab on mobile lose entered data silently. |
| 9 | **Low** | Repeated raw input Tailwind strings & plain card layout | `CustomerAssistedEditorClient.tsx:217-600` | Visuals feel generic and utilitarian instead of a warm, guided studio form matching the partner's brand. |
| 10 | **Low** | Stiff phrasing (`"penyedia layanan Anda"`, `"draft"`, `"publikasikan"`) | `CustomerAssistedEditorClient.tsx:246,610,630` | Sounds legalistic rather than warm and partner-friendly (e.g., `"tim {partnerName}"`). |
| 11 | **Low** | Hard 5 MB error message without upfront upload guidance | `CustomerAssistedEditorClient.tsx:123` | Couples only learn about the 5 MB limit after a failed upload. |

### Recommended P3 Target Experience for `/share/edit/[token]`
- Reuse shared `.input-box` (minimum `16px` font size on mobile) and `>= 44px` touch targets.
- Add a calm editorial welcome banner displaying the partner's branding and selected design thumbnail.
- Provide a read-only draft preview action (scoped safely by token, without exposing billing/dashboard).
- Add gallery thumbnails with delete confirmation and clearly explain the gallery count & 5 MB limit up front.
- Add unsaved-changes protection (and optionally clear save status timestamp).
- Expand fields carefully in sync with `/api/share/edit/[token]` schema (`mapsUrl`, `parentLabel`, multiple time sessions, optional Story/Gift) without changing entitlement rules.
