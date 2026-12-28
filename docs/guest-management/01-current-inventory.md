# 01 — Current Guest Management Routes & API Inventory

## Authenticated Platform Routes (Dashboard / Reseller)
- `/dashboard/[invitationId]?tab=operations` → `src/components/dashboard/InvitationWorkspaceClient.tsx` → `src/components/dashboard/operations/InvitationOperationsPanel.tsx`
  - Used identically by **personal invitation owners** and **resellers** (`isResellerWorkspace` prop).
- `/business/dashboard` → `src/components/business/BusinessDashboardClient.tsx`
  - Links each invitation row to `/dashboard/[invitationId]` (`Edit`) and opens modal for `Tautan Isi Data` (`POST /api/business/edit-links`).
- `/share/edit/[token]` → `app/share/edit/[token]/page.tsx` → `src/components/business/CustomerAssistedEditorClient.tsx`
  - Delegated reseller-client workspace. Currently content + optional media only; **no guest management, RSVP, message config, or sharing**.

## Legacy Single-Tenant Admin Routes
- `/admin` → `src/components/admin/guests/GuestLinkGenerator.tsx` & `src/components/admin/rsvp/RSVPManagement.tsx`
  - PIN-protected via `src/server/admin-guard.ts`.
  - Uses `/api/admin/guest-links`, `/api/admin/wa`, `/api/admin/rsvp`.

## Guest-Facing Published Routes
- `/i/[slug]` & `/i/[slug]/[guest]` → `DocumentGuestInvitationView.tsx` / `DocumentInvitationView.tsx`
- Public APIs:
  - `POST /api/rsvp` (`app/api/rsvp/route.ts`)
  - `GET /api/guest-profile` (`app/api/guest-profile/route.ts`)
  - `POST /api/guest-view` (`app/api/guest-view/route.ts`)

## Dashboard & Reseller APIs
- `GET/POST/PATCH/DELETE /api/dashboard/invitations/[id]/guests`
- `GET/DELETE /api/dashboard/invitations/[id]/rsvp`
- `POST/DELETE /api/business/edit-links`
- `GET/PATCH /api/share/edit/[token]`
- `POST /api/share/edit/[token]/media`

## Domain & Utility Modules
- `src/lib/guest-management.ts` — Attendance summary merge & paged fetch
- `src/lib/guest-token.ts` — `<slug>~<16-hex-token>` generation & slug candidate normalization
- `src/lib/guest-input.ts` — Multi-line guest parser
- `src/lib/guest-category.ts`, `src/lib/guest-side.ts` — Legacy category/side helpers
- `src/lib/phone.ts` — Indonesian phone normalization
- `src/lib/validation/public-inputs.ts` — Zod schemas for guest links & guest views
- `src/modules/reseller/share-token.ts` — CSPRNG SHA-256 edit-link token & scopes
- `src/modules/reseller/supabase-reseller.ts` — Edit-link lifecycle & draft content saving
- `src/server/guest-access.ts` — Scoped verified guest-link resolver
- `src/server/wa-compose.ts` — Legacy single-tenant WA message template engine
- `src/components/admin/shared/escapeCSV.ts` — Basic CSV formula escaping
