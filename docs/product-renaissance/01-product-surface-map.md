# 01 — Product Surface Map

Authoritative route inventory traced from `app/**/page.tsx`.

| URL | Entry Point | User Context | Main User Goal | Primary Action | Proposed Action |
|---|---|---|---|---|---|
| `/` | Public | Visitor | Understand KalaNikah and explore designs | Mulai Buat Gratis (`/templates`) | Refine micro-typography and editorial warmth |
| `/templates` | Public header / CTA | Visitor | Browse real template previews | Pilih Desain / Lihat Contoh | Keep visual gallery, refine unboxed metadata & cards |
| `/templates/[slug]` | Gallery cards | Visitor | Preview single template before signing up | Gunakan Desain Ini | Preserve template rendering parity |
| `/pricing` | Public header / Footer | Visitor | Understand pay-when-ready pricing | Mulai Buat Gratis | Remove `text-[10px]` & harsh uppercase micro-labels |
| `/business` | Public header / Footer | Prospective reseller | Learn prepaid point model | Aktifkan Reseller | Soften dark hero contrast and micro-labels |
| `/login` | Public header | Returning user | Sign in cleanly | Masuk | Soften uppercase tracking, keep warm split layout |
| `/register` | Auth links | New visitor | Create account preserving selected template | Daftar | Same as `/login`, verify template query forwarding |
| `/forgot-password`, `/reset-password` | Login links | Recovering user | Reset password | Kirim Tautan Reset | Align token polish |
| `/onboarding` | Post-signup | New personal user | Create first invitation draft | Buat Undangan | Keep preselected template without forcing re-selection |
| `/dashboard` | Auth redirect / WorkspaceHeader | Personal user | Manage & continue their invitation | Edit / Terbitkan / Kelola Tamu | Replace harsh dark masthead with warm invitation-first header; scrub DB jargon |
| `/dashboard/[invitationId]` | Dashboard card | Personal / Reseller | Edit, preview, manage guests, publish | Simpan otomatis / Pratinjau / Terbitkan | Upgrade builder chrome to warm linen; clearer labels; unboxed status |
| `/dashboard/[invitationId]/publish` | Builder step 6 / Dashboard | Personal / Reseller | Review readiness, add-ons, pay/activate, share | Bayar & Terbitkan / Konfirmasi 1 Poin | Refine typography & copy while preserving Midtrans & point flows |
| `/dashboard/billing` | WorkspaceHeader | Personal user | Track payment history & renewals | Lanjutkan Pembayaran / Perpanjang | Remove `text-[10px]` labels & DB jargon |
| `/dashboard/account` | WorkspaceHeader | Personal / Reseller | Manage profile & contact info | Simpan Perubahan | Keep calm warm layout |
| `/business/onboarding` | `/business` CTA | Prospective reseller | Activate reseller point package | Aktifkan Reseller | Scrub internal schema/migration copy |
| `/business/dashboard` | WorkspaceHeader | Approved reseller | Manage client invitations, points, delegated links | Buat Undangan / Kelola / Terbitkan | Replace dark masthead & decorative status dot with warm partner header |
| `/share/edit/[token]` | Delegated link | Client (couple) | Complete authorized tasks only | Simpan Data / Kelola Tamu | Rename header to "Ruang Persiapan Undangan", underline tabs, warm tone |
| `/i/[slug]`, `/i/[slug]/[guest]`, `/agung-tika`, `/[guest]`, `/tenant/[hostname]` | Public share link | Wedding guest | View invitation, RSVP, wishes, booth/wall | Buka Undangan / Kirim RSVP | **Do not modify** template styling |
| `/i/[slug]/booth`, `/i/[slug]/wall`, `/booth`, `/photowall` | Invitation / Venue | Guests & hosts | Interactive photobooth & wall | Ambil Foto | Preserve intact |
| `/platform-admin`, `/admin` | Internal | Platform admin | Operations, music library, reseller admin | Operational tasks | Keep isolated from consumer surfaces |
