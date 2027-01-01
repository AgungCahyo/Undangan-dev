# 03 — Reseller Current Journey

Flow traced from `/business` → `/business/onboarding` → `/business/dashboard` → `/dashboard/[invitationId]` → `/dashboard/[invitationId]/publish` / `ResellerPublishDialog`.

## Strengths Already Present
- Reuses the shared `InvitationBuilder.tsx` with `tenantType` context instead of maintaining a separate reseller editor.
- Keeps prepaid points model (`1 poin = 6 bulan`), draft creation at 0 points, and server-side point consumption.
- Supports delegated client edit links with granular scopes (`edit-link-scopes.ts`).

## Current Friction Points
1. **Decorative Status Dot**: `BusinessDashboardClient.tsx:369` renders a colored `rounded-full` dot next to "Akun Aktif" / "Akun Ditangguhkan".
2. **Dark Espresso Header Fatigue**: Both `/business`, `/business/onboarding`, and `/business/dashboard` repeat heavy black mastheads, making daily client work feel severe rather than calm and efficient.
3. **Internal Migration Copy Leaked**:
   - `ResellerPointsPanel.tsx:383` exposes `"migrasi 035"` and `"Supabase SQL Editor"`.
   - `ResellerPhotoAddonsPanel.tsx:227` exposes `"migrasi 036"`.
   - `BusinessOnboardingClient.tsx:462` exposes `"Skema paket poin reseller belum tersedia di database."`
4. **Uppercase Micro-Labels**: Repeated `text-[11px] uppercase tracking-[0.22em]` and `text-[10px]` badges in `MarginSimulatorClient.tsx`.

## Proposed Improvements
- Use warm linen partner studio header on `BusinessDashboardClient.tsx` with clean `StatusText` (icon + text, no decorative dot).
- Scrub all SQL/migration jargon from reseller UI components.
- Refine reseller typography to match the warm KalaNikah Experience System while keeping high efficiency.
