# 01 — Mobile Surface Inventory

All `35` actual App Router routes discovered in `app/**/page.tsx`, mapped to their primary rendered components and user contexts.

| Route | Context | Primary Rendered Component(s) | Auth / Access |
|---|---|---|---|
| `/` | Public Landing | `app/page.tsx`, `PublicHeader`, `PublicFooter` | Public |
| `/templates` | Template Discovery | `TemplatesGalleryClient`, `TemplateCatalogBrowser`, `TemplateCatalogCard` | Public |
| `/templates/[slug]` | Template Detail & Preview | `TemplatePreviewClient` | Public |
| `/pricing` | Pricing | `app/pricing/page.tsx` | Public |
| `/business` | Reseller Info | `app/business/page.tsx`, `MarginSimulatorClient` | Public |
| `/login` | Auth | `LoginFormClient` | Public |
| `/register` | Auth | `LoginFormClient` (register mode) | Public |
| `/forgot-password` | Auth Recovery | `ForgotPasswordClient` | Public |
| `/reset-password` | Auth Reset | `ResetPasswordClient` | Recovery session |
| `/onboarding` | Onboarding | `OnboardingClient` | Auth required |
| `/dashboard` | Personal Dashboard (`Undanganmu`) | `WorkspaceHeader`, `DashboardClient` | Personal |
| `/dashboard/[invitationId]` | Invitation Workspace & Builder | `InvitationWorkspaceClient`, `InvitationBuilder`, `GuidedWeddingStudio`, `UnifiedGuestWorkspace` | Owner / Reseller |
| `/dashboard/[invitationId]/publish` | Personal / Reseller Publish | `PublishConfirmationClient` or `ResellerPublishPageClient` | Owner / Reseller |
| `/dashboard/billing` | Billing Summary | `BillingClient` | Personal |
| `/dashboard/account` | Account Settings | `AccountSettingsClient` | Auth required |
| `/business/onboarding` | Reseller Onboarding | `BusinessOnboardingClient` | Auth required |
| `/business/dashboard` | Reseller Dashboard | `BusinessDashboardClient`, `ResellerInvitationCard`, `ResellerInvitationDetail`, `ResellerPointsPanel`, `ResellerPhotoAddonsPanel`, `WhiteLabelSettingsPanel` | Reseller |
| `/share/edit/[token]` | Shared Client Preparation | `CustomerAssistedEditorClient`, `UnifiedGuestWorkspace` (scoped) | Share token |
| `/admin` & `/platform-admin` | Platform Administration | `PlatformAdminClient`, `ResellerAdminTab`, `ReconciliationAdminTab`, `MusicLibraryAdminTab` | Super Admin |
| `/i/[slug]` & `/i/[slug]/[guest]` | Published Guest Invitation | `DocumentRenderer`, `InvitationShell`, `GuestExperienceWelcome`, Template bundle + `FloatingBarNav`, `FloatingMusicWidget`, `LyricsRail` | Public guest |
| `/i/[slug]/booth` | Guest PhotoBooth | `PhotoBoothModal` / `PhotoboothStudio`, `PhotoboothCamera`, `PhotoboothToolbar`, `PhotoboothResult`, `PhotoboothSlotStrip`, `PhotoboothPermissionState`, `PhotoboothErrorState` | Public guest |
| `/i/[slug]/wall` | Guest Live Photo Wall | `PhotoWall` | Public guest |
| `/booth` & `/photowall` | Standalone aliases | Redirect / guest media shells | Public |
| `/agung-tika` & `/agung-tika/[guest]`, `/[guest]` | Legacy guest routes | Legacy invitation renderer | Public guest |
| `/tenant/[hostname]` | White-label host | White-label storefront | Public |
| `/e2e/builder`, `/e2e/studio`, `/e2e/music-studio`, `/e2e/template-compare`, `/e2e/cs2-prototypes` | E2E Harnesses | `BuilderE2EHarness` etc. (`/e2e/studio` redirects to `/e2e/builder`) | Dev / E2E |

## Shared Interactive Portals, Drawers & Dialogs Audited
- `src/components/ui/primitives.tsx` (`StatusText`, `InlineFeedback`, `EmptyState`, `ModalDialog`, `ConfirmDialog`, `FlowProgressStepper`, `PaginationBar`, skeletons)
- `src/components/dashboard/builder/ContentLibrarySheet.tsx`
- `src/components/dashboard/builder/PhotoEditorModal.tsx`
- `src/components/guests/GuestDetailDrawer.tsx`
- `src/components/guests/GuestImportModal.tsx`
- `src/components/guests/GuestMessagePanel.tsx`
- `src/components/business/ResellerPublishDialog.tsx`
- `src/templates/shared/FloatingBarNav.tsx`
- `src/components/FloatingMusicWidget.tsx`
- `src/components/LyricsRail.tsx`
