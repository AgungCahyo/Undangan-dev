# 22 — Performance Report

**Status**: Code-level checks only. No synthetic Lighthouse scores or live Web Vitals telemetry were collected or fabricated.

## Observed Build & Code Facts
- **Next.js Compilation**: `next build` (Next.js `16.3.1`, Turbopack) printed `✓ Compiled successfully in 26.8s` before timing out during its embedded `Running TypeScript ...` step in this container (separate `npx tsc --noEmit` completed with exit code `0`).
- **Bundle Architecture Preserved**:
  - No new npm dependencies were added during the UI/UX renaissance.
  - Heavy panels remain dynamically imported (e.g., `ResellerPointsPanel` via `next/dynamic` in `BusinessDashboardClient.tsx`).
  - CSS updates reuse CSS custom properties (`app/globals.css`) with zero new runtime CSS libraries.
- **Pre-Existing ESLint Image Warnings** (3 total, 0 errors):
  - `src/components/e2e/BuilderE2EHarness.tsx:187` (`@next/next/no-img-element`)
  - `src/components/photobooth/PhotoWall.tsx:817` (`@next/next/no-img-element`)
  - `src/components/photobooth/PhotoWall.tsx:1275` (`@next/next/no-img-element`)

## Known Performance Opportunities (Unchanged / Out of Scope)
1. **Root Font Loading**: The root layout loads a large set of Google Fonts (recorded during UX0 audit); restricting platform chrome strictly to `Cormorant Garamond` and `DM Sans` while lazily loading template-only fonts on published/preview routes would reduce initial font weight significantly.
2. **`<img>` vs `next/image`**: Existing `<img>` tags in marketing/gallery/photowall surfaces could be evaluated with real CDN metrics once deployed.
3. **Production Build Verification**: Re-run `NODE_ENV=production npm run build` in a standard CI or local shell with normal timeouts to confirm full static/server build completion and inspect route bundle sizes.
