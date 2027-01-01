# 02 — Personal Current Journey

Flow traced from `app/page.tsx` → `/templates` → `/login` / `/register` → `/onboarding` → `/dashboard` → `/dashboard/[invitationId]` → `/dashboard/[invitationId]/publish` → `/i/[slug]`.

## Strengths Already Present
- Public landing page communicates editorial warmth and pay-when-ready promise.
- Template selection query param (`?template=...`) is forwarded through auth (`LoginFormClient.tsx`) to `/onboarding`.
- `OnboardingClient.tsx` collapses the template picker if `hasPreselectedTemplate` is true.
- Single shared builder (`InvitationBuilder.tsx`) supports autosave, local recovery, conflict detection, undo/redo, and unified photo editing.
- `PublishConfirmationClient.tsx` includes Midtrans Snap, fallback payment link, order status sync, and post-publish copy/WhatsApp sharing.

## Current Friction Points
1. **Heavy Dark Banner on Dashboard**: `DashboardClient.tsx` uses a dark espresso `surface-ink` banner that feels more like a marketing/admin masthead than a warm personal wedding studio.
2. **Tiny Uppercase Typography**: `.eyebrow` (`10px`, `0.32em` tracking) and `.btn-editorial-filled` (`11px`, `0.25em` tracking, forced uppercase) create cold, rigid chrome across buttons and headings.
3. **Database Error Jargon**: `DashboardClient.tsx:479` displays `"Konfigurasi database diperlukan"` and `BillingClient.tsx:503` mentions `"koneksi database"`.
4. **Workspace Header Clutter**: `InvitationWorkspaceClient.tsx` uses `10px` bordered uppercase status chips in the non-builder header (`edit`/`operations`/`preview` modes).

## Proposed Improvements
- Shift personal dashboard header to warm linen (`--surface-linen`) with invitation-first focus.
- Soften button & eyebrow typography tokens globally (platform chrome only, never templates).
- Replace technical error wording with friendly Indonesian recovery guidance.
- Replace bordered uppercase chips with unboxed `StatusText`.
