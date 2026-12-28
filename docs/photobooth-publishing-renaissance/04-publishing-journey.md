# 04 — Publishing & Add-on Activation Journey Audit

> **Status:** Unverified Non-Git Development Workspace (`/app/applet`)

## 1. Contextual Redirect Inventory (Baseline vs After This Batch)

| File & Location | Baseline Target | Problem | Planned Contextual Target |
| --- | --- | --- | --- |
| `BuilderPersonalizationStep.tsx:1155-1174` | Personal: `/dashboard/billing?invitation=...`<br>Reseller: `/business/dashboard?tab=points` | Ejects user out of current invitation into generic billing or reseller points dashboard, forcing re-orientation and repeated selection. | `/dashboard/${invitationId}/publish?addon=photobooth` (keeps user in the exact invitation context, preserves draft selection, no immediate charge). |
| `InvitationBuilder.tsx:985-1002` | Personal: `/dashboard/billing?invitation=...`<br>Reseller: `/business/dashboard?tab=points` | Post-publish action pushes user away from the invitation publish hub. | Keep history link available as secondary, and make `/dashboard/${invitationId}/publish` the primary contextual hub for managing publication and add-ons (PhotoBooth/PhotoWall). |
| `ResellerPublishPageClient.tsx:150, 427` | `/business/dashboard?tab=points` | Reseller must leave the publish page to activate PhotoBooth/PhotoWall with points. | Embed `ResellerPhotoAddonsPanel` locked to the current invitation inline inside `ResellerPublishPageClient.tsx`; retain top-up/balance link only as secondary navigation when buying more points. |
| `InvitationOperationsPanel.tsx:1386-1396` | Personal: `/dashboard/billing?invitation=...`<br>Reseller: `/business/dashboard?tab=points` | Sends user away from invitation operations to generic dashboard instead of that invitation's publish/add-on view. | `/dashboard/${invitationId}/publish?addon=photobooth` |
| `PublishConfirmationClient.tsx` | Did not read `?addon=photobooth` or draft `photoBooth` flag | Personal users who enabled PhotoBooth in Builder had to manually re-select it during checkout. | Accept optional `initialWantPhotoBooth` prop (from `?addon=photobooth` or `draftDocument.features.photoBooth`) to pre-select PhotoBooth cleanly when eligible and not already owned. |
| `WorkspaceHeader.tsx:26, 36` | Global nav to billing / points | Appropriate global navigation. | **Unchanged** (keep global nav intact). |
| `DashboardClient.tsx` | Card-level status/renewal links | Global workspace overview. | **Unchanged** in this batch. |
| `/share/edit/[token]` | Reseller client intake form | Out of scope; must never expose financial/entitlement controls. | **Untouched**. |

## 2. Draft Schema & Persistence Integrity
- `src/modules/invitations/schema.ts` `features` object already contains: `backgroundMusic`, `photoBooth`, `floatingBar`, `lyricsRail`.
- **No database migration or schema change** is introduced in this batch.
- Pre-selecting PhotoBooth on `/dashboard/[invitationId]/publish` only updates local client checkout state (no automatic Midtrans order creation and no automatic reseller point deduction).

## 3. Core User Journey Coverage Matrix
1. **Personal draft → Builder → PhotoBooth toggle → Publish page:** Stays scoped to `/dashboard/[invitationId]/publish?addon=photobooth`, pre-selects PhotoBooth when eligible.
2. **Personal publish page → Midtrans checkout:** Uses existing server-authoritative package catalog & `/api/dashboard/orders` (unchanged; live Midtrans unverified here).
3. **Personal operations → PhotoBooth/PhotoWall inactive:** Routes directly to `/dashboard/[invitationId]/publish?addon=photobooth`.
4. **Reseller draft → Builder → PhotoBooth toggle → Publish page:** Stays scoped to `/dashboard/[invitationId]/publish?addon=photobooth`.
5. **Reseller publish page → Activate PhotoBooth/PhotoWall with points:** Inline `ResellerPhotoAddonsPanel` locked to current invitation (no dropdown to wrong couple; uses existing `/api/business/points/addons` & confirm dialog).
6. **Reseller publish page → Insufficient points:** Shows clear inline status; retains secondary link to `/business/dashboard?tab=points` only for purchasing/managing point balance.
7. **Reseller operations → PhotoBooth/PhotoWall inactive:** Routes directly to `/dashboard/[invitationId]/publish?addon=photobooth`.
8. **Reseller client via `/share/edit/[token]`:** Completely untouched, zero financial UI leakage.
