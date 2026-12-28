# T0 — Complete Guest-Facing Surface Inventory

> **Workspace Disclaimer**: Non-Git controlled workspace `/app/applet`. Playwright Chromium, live Supabase, live Midtrans, and real-device camera unavailable.

## Button-to-Interface & Guest Surface Map

| Guest Surface / Trigger | Actual Component Rendered | Portal / Route | Current Theming State | Primary Gaps Identified |
| --- | --- | --- | --- | --- |
| Cover & Envelope (`Buka Undangan`) | Each template's `*Opening.tsx` | In-scope `[data-inv-scope]` | Implemented (15/15 + 4 archived v1) | Verify preview/published parity |
| Core sections (Couple, Quote, Events, Countdown, Story, RSVP, Wishes, Gift, Closing, Footer) | Each template's `*SectionsA.tsx` / `*SectionsB.tsx` / `*Footer.tsx` | In-scope `[data-inv-scope]` | Implemented (15/15 + 4 archived v1) | Keep Platform UI out of scope |
| Floating navigation bar | Template `*Chrome.tsx` + `src/templates/shared/FloatingBarNav.tsx` | In-scope `[data-inv-scope]` | Implemented (legacy v1 uses `*FloatingBar`) | Check entitlement gating on `/i/[slug]` |
| Gallery photo click | `TemplateGalleryLightbox` (`src/templates/shared/hooks.tsx:390-495`) | `createPortal(..., document.body)` | **BROKEN / GENERIC** | Escapes `[data-inv-scope]`; never reads `useInvitationRuntime()`; falls back to root CSS vars; hardcoded `rounded-full bg-black/55` close button & identical nav bar |
| Music widget & floating player | Template `*MusicWidget` (fallback: `src/components/FloatingMusicWidget.tsx`) | In-scope | Implemented via overrides; generic fallback | Fallback uses bare `rounded-full` & generic colors |
| Synced lyrics overlay | `src/components/LyricsRail.tsx` | Direct child of `InvitationShell` | **GENERIC** | Always `rounded-full` mobile pill + italic vertical rail on all 15 templates (even sharp/editorial/poster/cinema) |
| Personalized guest welcome (`/i/[slug]/[guest]`) | `DocumentGuestInvitationView.tsx:49-83` & `LegacyRootGuestView.tsx:45-75` | Top of guest invitation | **GENERIC** | Uses generic `<Flourish />`, `eyebrow`, `font-display italic`, `border-l-2` regardless of active template |
| Guest theme switcher (`allowGuestThemeSwitch`) | `src/components/ThemeSwitcher.tsx:69-112` | Popover in FloatingBar | **GENERIC + BUG** | Sharp square popover ignores template shape/font; empty `<Shuffle />` label at lines 37–39 |
| **Photo / Photobooth button** | `PhotoBooth.tsx` → `dynamic(PhotoBoothModal)` → `PhotoboothStudio` portal → `PhotoboothPermissionState` | `createPortal(..., document.body)` | **PARTIAL** | Missing lazy `loading` fallback; `PhotoBooth.tsx` doesn't pass `templateId`/`templateVersion`; single structural layout across all 15 templates; un-themed desktop buttons in `PhotoboothToolbar.tsx` & controls in `PhotoboothResult.tsx`; hardcoded `#141210`/`#FFFDF9`/`#dc2626` |
| Photobooth standalone routes | `app/booth/page.tsx`, `app/i/[slug]/booth/page.tsx` (`TenantBoothClient.tsx`) | Dedicated routes | **PARTIAL** | `app/booth/page.tsx` `<Suspense>` fallback hardcodes `#141210` |
| Photo Wall (`/i/[slug]/wall`) | `src/components/photobooth/PhotoWall.tsx` + `photowall-theme.ts` | Dedicated route | **PARTIAL** | `CenteredPanel` only differentiates `poster`/`double-rule` (falls back to `rounded-2xl`); `PhotoLightbox` hardcodes `rounded-full border-white/25 bg-black/45 text-white`; empty/loading/error badges hardcode `rounded-full` |
| Photo Wall generic route (`/photowall`) | `app/photowall/page.tsx` | Dedicated route | **GENERIC** | Passes no `templateId`/`templateVersion` (always defaults to `editorial-gold`) |
| Mini-game (`Catch the Love`) | `src/components/CatchTheLove.tsx` + `src/lib/catch-love-themes.ts` | In-scope section | **PARTIAL** | Leaderboard row highlight hardcodes `rgba(0,0,0,0.04)` (invisible on dark templates like `the-noir` & `coastal-navy`); canvas radial fallback uses `rgba(0,0,0,0.06)` |
| Invalid template/version fallback | `DocumentRenderer.tsx:304-340` | Route error | **GENERIC** | Intentional safe fallback, acceptable |
| `/i/[slug]` & `/i/[slug]/[guest]` entitlements | `app/i/[slug]/page.tsx` & `app/i/[slug]/[guest]/page.tsx` | Server page props | **PARITY GAP** | `resolvePublishedInvitationBySlug` returns `photoBoothEntitled` / `photoWallEntitled`, but neither page forwards `entitlements` to `DocumentInvitationView` / `DocumentGuestInvitationView` |
