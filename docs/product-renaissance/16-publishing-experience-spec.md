# 16 — Publishing Experience Spec

## Personal Publishing (`/dashboard/[invitationId]/publish`)
Flow: Review Readiness → Select Optional PhotoBooth/PhotoWall Add-on → Confirm Checkout → Existing Midtrans Snap Flow → Server-verified Payment Confirmation → Publish → Success Next Actions (Copy Link, Share WhatsApp, Manage Guests, Open Live Invitation, Continue Editing).
- Preserves Midtrans webhook security, idempotency, pending-order recovery, and fallback payment link.
- Never fakes payment success.

## Reseller Activation (`/dashboard/[invitationId]/publish` & `ResellerPublishDialog`)
Flow: Review Readiness → Validate Point Balance → Confirm 1 Point → Safe Server Consumption → Activate 6 Months → Success Next Actions.
- Personal pricing never shown to resellers; reseller points never shown to clients.
- Insufficient points preserve all invitation work with clear recovery action.
