# 01 — Platform Inventory & Route Matrix (Phase P0)

Inventory generated directly from `find app -type f | sort` and `find src/components -type f | sort` on `/app/applet` (Next.js App Router). Total API route files under `app/api/`: **71**.

---

## 1. App Router Route Matrix by Audience

### A. Public Marketing & Catalog
| Route | File | `loading.tsx` | Notes |
| --- | --- | --- | --- |
| `/` | `app/page.tsx` | Missing | Editorial landing page; uses `PublicHeader`, `PublicFooter`, single hero image `/images/gallery-0.jpg`. |
| `/templates` | `app/templates/page.tsx` | Missing | Template catalog browser (`TemplateCatalogBrowser`, `TemplateCatalogCard`). |
| `/templates/[slug]` | `app/templates/[slug]/page.tsx` | Missing | Live template preview (`TemplatePreviewClient`, `TemplatePreviewModal`). 15 active templates verified HTTP 200. |
| `/pricing` | `app/pricing/page.tsx` | Missing | Personal packages, add-ons, storage/feature matrix, FAQ. |
| `/business` | `app/business/page.tsx` | Missing | Reseller & WO landing page (self-serve point-based activation model). |
| `/photowall` | `app/photowall/page.tsx` | Missing | Standalone PhotoWall showcase/page. |
| `/booth` | `app/booth/page.tsx` | Missing | Standalone PhotoBooth page. |
| `/terms`, `/privacy`, `/contact`, `/faq` | **Not present** | — | Missing legal/support routes. |

### B. Authentication & Onboarding
| Route | File | `loading.tsx` | Notes |
| --- | --- | --- | --- |
| `/login` | `app/login/page.tsx` | Missing | Uses `LoginFormClient`. |
| `/register` | `app/register/page.tsx` | Missing | Registration entry point. |
| `/forgot-password` | `app/forgot-password/page.tsx` | Missing | Password reset request. |
| `/reset-password` | `app/reset-password/page.tsx` | Missing | Password reset completion. |
| `/auth/callback` | `app/auth/callback/route.ts` | N/A | Auth callback route handler. |
| `/onboarding` | `app/onboarding/page.tsx` | Present (`loading.tsx`) | Post-signup onboarding (`OnboardingClient`). |

### C. Personal Dashboard, Builder & Billing
| Route | File | `loading.tsx` | Notes |
| --- | --- | --- | --- |
| `/dashboard` | `app/dashboard/page.tsx` | Present | Personal invitation list (`DashboardClient`, `WorkspaceHeader`). |
| `/dashboard/[invitationId]` | `app/dashboard/[invitationId]/page.tsx` | Present | 6-step Builder (`InvitationBuilder.tsx`). |
| `/dashboard/[invitationId]/publish` | `app/dashboard/[invitationId]/publish/page.tsx` | Present | Publish & payment flow. |
| `/dashboard/account` | `app/dashboard/account/page.tsx` | Present | User account settings. |
| `/dashboard/billing` | `app/dashboard/billing/page.tsx` | Present | Personal billing & order history. |

### D. Reseller (Partner / WO)
| Route | File | `loading.tsx` | Notes |
| --- | --- | --- | --- |
| `/business/onboarding` | `app/business/onboarding/page.tsx` | Present | Self-serve reseller package activation (`BusinessOnboardingClient`). |
| `/business/dashboard` | `app/business/dashboard/page.tsx` | Present | Client invitations, points, photo add-ons, shareable edit links, branding (`BusinessDashboardClient`, `ResellerPointsPanel`, `ResellerPhotoAddonsPanel`, `ResellerPublishPageClient`). |

### E. Reseller Customer Data-Entry (Shareable Whitelabel Link)
| Route | File | `loading.tsx` | Notes |
| --- | --- | --- | --- |
| `/share/edit/[token]` | `app/share/edit/[token]/page.tsx` | Missing | Token-scoped couple form (`CustomerAssistedEditorClient`). Sets `robots: { index: false, follow: false }`. Supports optional `media` scope. |

### F. Administration
| Route | File | `loading.tsx` | Notes |
| --- | --- | --- | --- |
| `/platform-admin` | `app/platform-admin/page.tsx` | Present | Platform ops (`PlatformAdminClient`, `ResellerAdminTab`, `ReconciliationAdminTab`, `MusicLibraryAdminTab`, `LyricsSyncStudio`). |
| `/admin` | `app/admin/page.tsx` | Missing | **Legacy single-wedding admin** (`/api/admin/*`). Coexists with `/platform-admin`. |

### G. Published Invitations & Multi-Tenant Rendering (Out of Redesign Scope)
| Route | File | Notes |
| --- | --- | --- |
| `/i/[slug]` | `app/i/[slug]/page.tsx` | Public invitation (+ `opengraph-image.tsx`). |
| `/i/[slug]/[guest]` | `app/i/[slug]/[guest]/page.tsx` | Guest-personalized invitation (+ `opengraph-image.tsx`). |
| `/i/[slug]/booth` | `app/i/[slug]/booth/page.tsx` | Invitation PhotoBooth. |
| `/i/[slug]/wall` | `app/i/[slug]/wall/page.tsx` | Invitation PhotoWall. |
| `/i/[slug]/calendar.ics` | `app/i/[slug]/calendar.ics/route.ts` | ICS calendar download. |
| `/tenant/[hostname]` | `app/tenant/[hostname]/page.tsx` | Custom-domain tenant resolver. |
| `/[guest]` | `app/[guest]/page.tsx` | Legacy root guest route (+ `layout.tsx`, OG/Twitter images). |
| `/agung-tika` & `/agung-tika/[guest]` | `app/agung-tika/*` | Legacy hardcoded wedding routes. |

### H. Internal E2E / Verification Harnesses
- `app/e2e/builder/page.tsx`
- `app/e2e/music-studio/page.tsx`
- `app/e2e/studio/page.tsx`
- `app/e2e/template-compare/page.tsx`

### I. Metadata & Special Files
- `app/layout.tsx`, `app/globals.css`, `app/icon.tsx`, `app/apple-icon.tsx`, `app/opengraph-image.tsx`, `app/twitter-image.tsx`, `app/robots.ts`, `app/sitemap.ts`, `app/calendar.ics/route.ts`.

---

## 2. API Surface Summary (71 Route Files)

| Namespace | Count | Purpose |
| --- | --- | --- |
| `/api/admin/*` | 9 | Legacy wedding ops (auth, guest-links, photo-settings, photos, rsvp, rundown-items, wa, wishes, calendar.ics) |
| `/api/auth/*` | 7 | login, register, logout, session, forgot-password, reset-password, resend-verification |
| `/api/billing/*` | 2 | packages, webhook |
| `/api/business/*` | 16 | overview, onboarding, customers, branding, branding/logo, domains, edit-links, orders, template-settings, credits, credits/publish, points, points/addons, points/publish, points/orders/[id]/{snap,sync} |
| `/api/dashboard/*` | 13 | account, invitations CRUD, media, photos, guests, rsvp, rundown, wishes, analytics, orders, orders/[id]/{snap,sync} |
| `/api/platform-admin/*` | 11 | overview, invitations/[id], orders/[id], packages, credits, points, resellers, reconciliation, lifecycle, music, music/[id] |
| `/api/share/edit/[token]/*` | 2 | Draft text GET/PATCH and customer media upload |
| `/api/photobooth/*` | 2 | photos, submit |
| `/api/music-library/*` | 2 | list, [id]/lyrics |
| Public/Misc | 7 | `/api/events`, `/api/game-scores`, `/api/guest-profile`, `/api/guest-view`, `/api/onboarding`, `/api/rsvp`, `/api/wishes` |

---

## 3. Key Shared UI & Shell Components

| Layer | Files | Role |
| --- | --- | --- |
| Shared Primitives | `src/components/ui/primitives.tsx` | Form/button/card/table/dialog/header primitives (incl. `SectionBlockHeader`). |
| Feedback & Navigation | `src/components/ui/Toast.tsx`, `SectionHeader.tsx`, `SectionTabs.tsx` | Notifications and tabs. |
| Public Shell | `src/components/public/PublicHeader.tsx`, `PublicFooter.tsx` | Shared marketing header and 5-link footer. |
| Authenticated Shell | `src/components/dashboard/WorkspaceHeader.tsx` | Personal & Reseller top bar. |
| Invitation Ornaments (Template-Only) | `CornerFrame.tsx`, `FloralAccent.tsx`, `Flourish.tsx`, `Ornament.tsx`, `SectionBackdrop.tsx`, `WaxSeal.tsx` | Used by invitation templates; must stay isolated from platform UI changes unless explicitly approved. |
| Template Catalog | `TemplateCatalogBrowser.tsx`, `TemplateCatalogCard.tsx`, `TemplatePreviewClient.tsx`, `TemplatePreviewModal.tsx`, `TemplatesGalleryClient.tsx` | Public & preview catalog UI. |
| Reseller & Customer | `CustomerAssistedEditorClient.tsx`, `BusinessDashboardClient.tsx`, `BusinessOnboardingClient.tsx`, `ResellerPointsPanel.tsx`, `ResellerPhotoAddonsPanel.tsx`, `ResellerPublishPageClient.tsx` | Partner operations & whitelabel couple form. |
| Platform Admin | `PlatformAdminClient.tsx`, `ResellerAdminTab.tsx`, `ReconciliationAdminTab.tsx`, `MusicLibraryAdminTab.tsx`, `LyricsSyncStudio.tsx` | Internal operations console. |
| Invitation Renderers (Out of Scope) | `DocumentRenderer.tsx`, `DocumentInvitationView.tsx`, `DocumentGuestInvitationView.tsx`, `InvitationSections.tsx`, `InvitationShell.tsx`, `LegacyRootGuestView.tsx`, `TenantBoothClient.tsx` | Published invitation views. |
| PhotoBooth / PhotoWall | `PhotoBoothModal.tsx`, `PhotoWall.tsx`, `photowall-theme.ts` | Venue media experience. |

---

## 4. Transactional Email Inventory

- **No custom HTML email templates exist in the repository.**
- Verification resend delegates to `supabase.auth.resend` (`app/api/auth/resend-verification/route.ts`).
- Indonesian copywriting & Editorial Romance polish for auth/payment emails must be planned as an external Supabase Auth / provider template task if needed in later phases.
