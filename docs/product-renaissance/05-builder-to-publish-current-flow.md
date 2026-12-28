# 05 — Builder-to-Publish Current Flow

Traced from `src/components/dashboard/InvitationWorkspaceClient.tsx` → `src/components/dashboard/builder/InvitationBuilder.tsx` → `src/components/dashboard/billing/PublishConfirmationClient.tsx`.

## Current Architecture
1. **Shared Workspace Wrapper (`InvitationWorkspaceClient.tsx`)**: Manages editor undo/redo history, debounced autosave (2000ms), local recovery (`localStorage`), revision conflict handling (409), flush-before-navigate, and view switching (`builder` | `edit` | `operations` | `preview`).
2. **Guided Builder (`InvitationBuilder.tsx`)**: 6 steps with `data-testid="builder-step-tab-{id}"`:
   - `template` ("Pilih Desain")
   - `content` ("Isi Cerita") — Accordion sections (`couple`, `parents`, `events`, `story`, `gift`, `rsvp`, `closing`) + optional xl side preview
   - `photos` ("Tambah Foto") — Centralized cover, bride, groom, banner, and gallery hub with `PhotoEditorModal`
   - `personalization` ("Percantik") — Music, synced lyrics, mini game, photobooth, layout variants
   - `preview` ("Lihat Hasil") — Interactive mobile/desktop + cover/content preview via `DocumentRenderer`
   - `publish` ("Terbitkan") — Readiness checklist, status summary, redirect to `/dashboard/[invitationId]/publish` when payment or point confirmation is required
3. **Publishing Route (`/dashboard/[invitationId]/publish`)**:
   - Personal: `PublishConfirmationClient.tsx` → Single Personal plan + optional PhotoBooth/PhotoWall add-on bundle → Midtrans Snap → Payment sync/webhook → Publish → Share/Edit.
   - Reseller: `ResellerPublishPageClient.tsx` → Point validation → Confirm 1 point → Activate 6 months.

## Friction Points Identified
- Builder top bar uses heavy dark `--surface-ink` background while step rail uses `--surface-linen`; softening the builder top bar to warm ivory (`--bg-elevated`) creates calmer focus during long editing sessions.
- Non-builder header in `InvitationWorkspaceClient.tsx` uses bordered uppercase `10px` status pills and uppercase `12px` back link.
- Step labels can be crisper and more intentional (`Desain`, `Informasi`, `Foto`, `Personalisasi`, `Pratinjau`, `Tinjau & Terbitkan`) while keeping all existing `step` IDs, URL params, and `data-testid` attributes 100% compatible.
- Autosave error/status and readiness hints should remain immediately visible without noisy clutter.
