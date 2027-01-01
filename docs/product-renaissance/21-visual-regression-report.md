# 21 — Visual Regression Report

**Status**: Code-level verification completed; headless browser screenshot capture not executed in this environment.

## Scope Verified via Source Inspection
- Platform CSS foundation (`app/globals.css`)
- Shared UI primitives (`src/components/ui/primitives.tsx`)
- Marketing & discovery (`app/page.tsx`, `app/pricing/page.tsx`, `app/business/page.tsx`, `src/components/templates/TemplateCatalogCard.tsx`, `src/components/templates/TemplatesGalleryClient.tsx`)
- Authentication & onboarding (`src/components/auth/LoginFormClient.tsx`, `src/components/auth/ForgotPasswordClient.tsx`, `src/components/onboarding/OnboardingClient.tsx`)
- Personal workspace, builder, and billing (`src/components/dashboard/DashboardClient.tsx`, `src/components/dashboard/InvitationWorkspaceClient.tsx`, `src/components/dashboard/builder/InvitationBuilder.tsx`, `src/components/dashboard/billing/BillingClient.tsx`)
- Reseller & delegated client workspace (`src/components/business/BusinessDashboardClient.tsx`, `src/components/business/BusinessOnboardingClient.tsx`, `src/components/business/ResellerPointsPanel.tsx`, `src/components/business/ResellerPhotoAddonsPanel.tsx`, `src/components/business/MarginSimulatorClient.tsx`, `src/components/business/CustomerAssistedEditorClient.tsx`)
- Shared guest components (`src/components/guests/GuestMessagePanel.tsx`, `src/components/guests/GuestRsvpSettingsCard.tsx`)

## Visual Shifts Applied
1. **Warm Linen Studio Hierarchy**: Replaced harsh dark `--surface-ink` mastheads on personal dashboard, builder sticky bar, reseller dashboard, and reseller onboarding with elevated ivory (`--bg-elevated`) and warm linen (`--surface-linen`) surfaces.
2. **Gentle Tactile Geometry**: Introduced `--radius-control` (`6px`), `--radius-surface` (`10px`), and `--shadow-soft` to soften sharp administrative boxes across buttons, inputs, cards, modals, dialogs, image frames, and featured pricing/dashboard surfaces.
3. **Readable Typography & Anti-Clutter**: Eliminated `text-[10px]` micro-labels and wide-tracked forced-uppercase badges across consumer, reseller, and client surfaces. Replaced boxed uppercase tab buttons in `CustomerAssistedEditorClient` with calm editorial underline tabs and replaced boxed uppercase revision chips in `InvitationWorkspaceClient` with `StatusText`.
4. **Zero Decorative Status Dots**: Replaced the circular colored status dot in `BusinessDashboardClient` with the accessible icon-and-label `StatusText` primitive.
5. **Published Template Isolation**: Zero edits were made inside `src/templates/*`, `/i/[slug]`, `/agung-tika`, `/[guest]`, or `/tenant/[hostname]`.

## Verification Limitation
- **Not Verified in Real Browser**: No Chromium/Playwright screenshot diff run was executed during this session. Visual sign-off across desktop (`1440px`, `1280px`) and mobile (`390px`, `375px`) viewports remains pending manual or CI Playwright verification.
