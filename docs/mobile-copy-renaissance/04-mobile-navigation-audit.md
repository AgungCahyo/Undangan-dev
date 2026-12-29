# 04 — Mobile Navigation Audit

Audit of header, sidebar, bottom navigation, sticky actions, floating controls, and safe-area coordination.

## Findings

### N-01: `FloatingBarNav` popover lacks positioned ancestor guarantee
- **Actual route:** `/i/[slug]`, `/templates/[slug]` (shared across v2 & editorial templates)
- **Actual rendered component:** `src/templates/shared/FloatingBarNav.tsx:365,400`
- **User context:** Guest opening section navigation drawer on narrow mobile screen
- **Viewport:** `320×568` – `430×932`
- **Current problem:** `wrapRef` at line `365` is `flex items-center shrink-0` without `relative`. The drawer uses `absolute bottom-full left-1/2 -translate-x-1/2`, which anchors to whichever ancestor has `relative` (risking horizontal clipping on asymmetric bars). `max-h-[min(72vh,460px)]` reaches `409px` on `320×568`, close to the viewport top edge.
- **Reproducible evidence:** `FloatingBarNav.tsx:365,400`.
- **Proposed change:** Keep centering relative to the bar container safely while clamping width with `w-[min(19rem,calc(100vw-1.5rem))]` and tightening max height to `max-h-[min(68dvh,440px)]`, with safe bottom spacing awareness.
- **Risk:** Low — verify centering across bars where `FloatingBarNav` sits on the right side (`position: relative` belongs on the full bar, not the single button if centering across the bar, or use `fixed` bottom sheet style on `<640px` anchored above the bar!).
- **Acceptance criteria:** Drawer stays strictly inside viewport horizontal bounds with `>=12px` margin at `320px`.

### N-02: `WorkspaceHeader` mobile chrome coordination
- **Actual route:** All `/dashboard*`, `/business/dashboard*` routes
- **Actual rendered component:** `src/components/dashboard/WorkspaceHeader.tsx:382–477`
- **User context:** Switching tabs on mobile with bottom nav + sticky content headers
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Top bar `h-14` (`56px`) + fixed bottom nav `h-16` (`64px`) + safe-area inset is clean and uses `pb-24` on the main column, preventing overlap. Mobile avatar menu trigger is `h-10 min-w-[40px]` (`40px < 44px`).
- **Reproducible evidence:** `WorkspaceHeader.tsx:407,429,475`.
- **Proposed change:** Bump avatar menu trigger and dropdown items to `44px` min height; verify `pb-safe-ws` clears home indicators cleanly.
- **Risk:** None.
- **Acceptance criteria:** Bottom navigation clears scrollable content and all menu triggers hit `>=44px`.

### N-03: `FloatingMusicWidget` vs `LyricsRail` vertical clearance
- **Actual route:** `/i/[slug]` with music + synced lyrics enabled
- **Actual rendered component:** `src/components/FloatingMusicWidget.tsx:11,13,67` & `src/components/LyricsRail.tsx:54`
- **User context:** Guest reading invitation while song + lyrics play on mobile
- **Viewport:** `320×568` – `390×844`
- **Current problem:** Both autoplay prompt (`bottom-[calc(5rem+env(safe-area-inset-bottom))]`) and mobile `LyricsRail` (`bottom-[calc(5.25rem+env(safe-area-inset-bottom))]`) occupy nearly the exact same vertical band (`80–84px` above bottom), risking visual overlap when both are visible.
- **Reproducible evidence:** `FloatingMusicWidget.tsx:67` & `LyricsRail.tsx:54`.
- **Proposed change:** Offset `FloatingMusicWidget` autoplay prompt slightly higher when active or keep `LyricsRail` neatly cleared above floating bar (`5.5rem`) and ensure `FloatingMusicWidget` prompt dismisses cleanly with a `44×44px` hit target.
- **Risk:** Low.
- **Acceptance criteria:** Music controls and lyric captions never collide on `360×640`.

### N-04: `window.open` usage in guest sharing flows
- **Actual route:** `/dashboard/[id]` (Guest tab), legacy admin guest link generator
- **Actual rendered component:** `src/components/guests/UnifiedGuestWorkspace.tsx:454`, `src/components/admin/guests/GuestLinkGenerator.tsx:572`
- **User context:** User sharing WhatsApp invitation message on mobile / embedded iframe
- **Viewport:** All
- **Current problem:** Calls `window.open(...)` directly (discouraged inside iFrame/sandbox environments and prone to popup blockers).
- **Reproducible evidence:** `grep` confirmed exact 2 occurrences across entire repo.
- **Proposed change:** Keep safe anchor navigation (`<a target="_blank" rel="noopener noreferrer">`) or programmatically clicked detached anchor for opening external `wa.me` share intents, and keep honest copy ("Membuka WhatsApp..." / "Link disalin", never claiming message was sent).
- **Risk:** Low.
- **Acceptance criteria:** Zero `window.open` calls remaining in `UnifiedGuestWorkspace.tsx` and `GuestLinkGenerator.tsx`.
