# 07 — Duplication & Friction Audit

## Shared Systems Already Consolidated (Preserve!)
- `InvitationBuilder.tsx` is shared across personal and reseller workspaces (no second builder).
- `UnifiedGuestWorkspace.tsx` is shared across personal, reseller, and delegated client routes.
- `TemplateCatalogBrowser.tsx` and `TemplateCatalogCard.tsx` are shared between `/templates` and `/dashboard`.
- `WorkspaceHeader.tsx` is shared across personal and reseller authenticated pages.
- `DocumentRenderer.tsx` is shared across preview and published invitation rendering.

## Remaining Friction & Minor Duplication
1. **Terminology Drift**: `"Add-on Opsional"` vs `"Layanan Tambahan Opsional"`, `"Lihat Hasil"` vs `"Pratinjau"`, `"Formulir Data Undangan"` vs `"Ruang Persiapan Undangan"`.
2. **Technical Error Strings**: Internal messages mentioning `"database"`, `"migrasi 035"`, `"migrasi 036"`, and `"Supabase SQL Editor"` appear in user-facing JSX (`DashboardClient`, `BillingClient`, `ResellerPointsPanel`, `ResellerPhotoAddonsPanel`, `BusinessOnboardingClient`).
3. **Heavy Dark Banner Overuse**: Personal Dashboard, Reseller Dashboard, Builder Header, Pricing Hero, and Business Hero all stack dark `--surface-ink` banners, blurring the boundary between marketing storytelling and calm day-to-day workspaces.
4. **Boxed Status Badges**: `InvitationWorkspaceClient.tsx` and `MarginSimulatorClient.tsx` still use `border px-2 py-0.5 text-[10px] uppercase` chips instead of unboxed `StatusText`.
