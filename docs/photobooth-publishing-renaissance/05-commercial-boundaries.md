# 05 — Commercial Boundaries & Environment Verification Limits

> **Status:** Unverified Non-Git Development Workspace (`/app/applet`)

## 1. Preserved Business Model Separation

- **Personal Accounts:**
  - Per-invitation Midtrans payment flow (`/api/dashboard/orders` + Snap).
  - Authoritative 12-month publication window (+30-day grace) as already implemented in server code.
  - Optional PhotoBooth, PhotoWall, and Bundle add-ons loaded from `listActivePackages(false)`.
- **Reseller / Whitelabel Accounts:**
  - Prepaid point credit flow (`1` point per 6-month invitation publication/reactivation).
  - Separate per-invitation PhotoBooth / PhotoWall point add-ons via `/api/business/points/addons` using the same reseller point balance.
  - Personal Midtrans checkout is never exposed inside reseller publish flows.

## 2. Strict Non-Invention Rule
This batch introduces **zero** new or modified:
- Package prices
- Add-on prices or bundle discounts
- Active durations or grace periods
- Storage quotas or guest limits
- Reseller point conversion rates
- Database migrations or entitlement table schemas

All pricing, quota, and entitlement decisions remain 100% delegated to the existing server repositories and API endpoints.

## 3. Unverified Runtime Integrations in This Container
- **Supabase database & RLS policies:** Missing credentials (`Missing Supabase credentials`). Live reads/writes cannot be executed here.
- **Midtrans Snap & webhook callbacks:** Missing credentials. Live checkout cannot be executed here.
- **Reseller point deductions:** Not executed; code verified statically and via existing API contract.
- **Browser rendering & real camera hardware:** Playwright Chromium binary and camera device unavailable.
