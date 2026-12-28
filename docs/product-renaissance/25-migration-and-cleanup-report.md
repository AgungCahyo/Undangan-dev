# 25 — Migration and Cleanup Report

## Summary
This renaissance evolved existing KalaNikah components, design tokens, and copy incrementally without creating parallel engines, adding dependencies, modifying database schemas, or altering published wedding invitation templates.

## Files Modified (UI/UX Renaissance)
### Design Foundations & Primitives
- `app/globals.css` — WCAG AA text contrast tokens, `--accent-text`, `--accent-bg`, `--surface-linen`, `--radius-control`, `--radius-surface`, `--shadow-soft`, modernized `.eyebrow`, `.btn-editorial*`, and `.input-box`.
- `src/components/ui/primitives.tsx` — Warm geometry, `--shadow-soft`, `--accent-text` for `StatusText`, `InlineFeedback`, `EmptyState`, `ModalDialog`, `ConfirmDialog`, and `FlowProgressStepper`.

### Marketing, Discovery & Authentication
- `app/page.tsx` — Warm rounded hero collage frames and `--accent-text` eyebrow.
- `app/pricing/page.tsx` — Removed `text-[10px]` / wide-tracked uppercase labels; warm featured plan card.
- `app/business/page.tsx` — Softened eyebrows and rounded CTA buttons.
- `src/components/templates/TemplateCatalogCard.tsx` — Rounded frames and `--accent-text` label.
- `src/components/templates/TemplatesGalleryClient.tsx` — Rounded spotlight plate/frame and sentence-case action link.
- `src/components/auth/LoginFormClient.tsx` — Readable 12px sentence-case micro-labels (`--accent-text`).
- `src/components/auth/ForgotPasswordClient.tsx` — Softened eyebrows and plain Indonesian service-unavailable copy.
- `src/components/onboarding/OnboardingClient.tsx` — Warm rounded card with `--shadow-soft` and `--accent-text`.

### Personal Dashboard, Builder, Workspace & Billing
- `src/components/dashboard/DashboardClient.tsx` — Warm linen invitation-first header, softened create panel and artwork frame, removed database schema jargon.
- `src/components/dashboard/builder/InvitationBuilder.tsx` — Calm elevated ivory sticky header, clearer Indonesian step labels (`Desain`, `Informasi`, `Foto`, `Personalisasi`, `Pratinjau`, `Tinjau & Terbitkan`) while keeping all step IDs and `data-testid` attributes unchanged.
- `src/components/dashboard/InvitationWorkspaceClient.tsx` — Replaced tiny boxed uppercase chips in header and revision list with `StatusText`.
- `src/components/dashboard/billing/BillingClient.tsx` — Removed database wording and `text-[10px]` eyebrow overrides; added warm rounded empty-state surface.

### Reseller Studio, Delegated Client & Shared Guests
- `src/components/business/BusinessDashboardClient.tsx` — Replaced heavy dark masthead with warm linen studio header, replaced status dot with `StatusText`, softened KPI labels, rounded quick-action card.
- `src/components/business/BusinessOnboardingClient.tsx` — Warm linen activation masthead, softened eyebrow, removed database wording.
- `src/components/business/ResellerPointsPanel.tsx` — Removed SQL/migration 035 message, softened summary labels, added warm surface rounding.
- `src/components/business/ResellerPhotoAddonsPanel.tsx` — Removed migration 036/database wording.
- `src/components/business/MarginSimulatorClient.tsx` — Removed boxed `10px` uppercase badge and softened eyebrow.
- `src/components/business/CustomerAssistedEditorClient.tsx` — Renamed header to `Ruang Persiapan Undangan`, rounded design thumbnail, converted boxed uppercase tabs to editorial underline tabs with `aria-current`.
- `src/components/guests/GuestMessagePanel.tsx` — Removed `migrasi 047` jargon.
- `src/components/guests/GuestRsvpSettingsCard.tsx` — Removed `migrasi 047` jargon.

## Preserved Unchanged Systems
- All wedding invitation templates (`src/templates/*`) and published invitation routes.
- Midtrans payment integration, webhooks, idempotency, and commercial catalog rules.
- Reseller points policy (`RESELLER_POINT_POLICY`) and ledger logic.
- `UnifiedGuestWorkspace.tsx`, guest identities, RSVP logic, and delegated client token scoping.
- Database schemas and Supabase migrations.
- `package.json` dependencies (zero packages added or removed).
