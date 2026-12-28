# 20 — Implementation Plan

## Phase A — Design System Foundations
- Update `app/globals.css`: accessible `--text-tertiary`, `--accent-text`, warm radius/shadow tokens, readable `.eyebrow`, warm sentence-case `.btn-editorial`, `.btn-editorial-filled`, `.btn-editorial-sm`, `.btn-editorial-danger`, `.input-box`.
- Refine `src/components/ui/primitives.tsx` with soft surface radius and crisp readability.

## Phase B — Public Discovery & Auth
- Refine `PublicHeader.tsx`, `app/pricing/page.tsx`, `app/business/page.tsx`, `TemplatesGalleryClient.tsx`, `TemplateCatalogCard.tsx`, `LoginFormClient.tsx`, `OnboardingClient.tsx` to eliminate `10px` / harsh wide-tracked all-caps micro-labels and soften contrast.

## Phase C — Personal Dashboard & Invitation Builder
- Refine `DashboardClient.tsx`: warm linen invitation-first header, smart default view (`invitations` when user has invitations), scrub DB jargon.
- Refine `InvitationWorkspaceClient.tsx` & `InvitationBuilder.tsx`: calm ivory builder header, clearer step labels (`Desain`, `Informasi`, `Foto`, `Personalisasi`, `Pratinjau`, `Tinjau & Terbitkan`), unboxed `StatusText`.

## Phase D — Publishing, Billing, Reseller & Client Space
- Refine `BillingClient.tsx` & `PublishConfirmationClient.tsx`: remove `text-[10px]` labels and DB jargon.
- Refine `BusinessDashboardClient.tsx`, `ResellerPointsPanel.tsx`, `ResellerPhotoAddonsPanel.tsx`, `BusinessOnboardingClient.tsx`, `MarginSimulatorClient.tsx`: warm linen header, accessible `StatusText` (no decorative dot), scrub SQL/migration wording.
- Refine `CustomerAssistedEditorClient.tsx`: **Ruang Persiapan Undangan** header + clean underline tabs.

## Phase E — Verification & Reports
- Run `npx tsc --noEmit`, `npm test`, `npm run lint`, and `npm run build`.
- Write docs `21` through `26` recording exact outcomes and pre-existing blockers.
