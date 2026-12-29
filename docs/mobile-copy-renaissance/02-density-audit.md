# 02 — Mobile Density Audit

Code-traced spacing, typography, input sizing, and touch-target findings prior to MC1 edits.

## Aggregate Codebase Scan (`491` files)
- `min-h-[20..42px]` declarations found: **444**
- `text-[8..10px]` declarations found: **544**
- `.ws-input` default mobile font size: **`0.9375rem` (15px)** — triggers iOS Safari auto-zoom when focused without an explicit `!text-base` override.

## Prioritized Issues

### D-01: `.ws-input` below 16px on mobile
- **Actual route:** All workspace routes (`/dashboard`, `/dashboard/[id]`, `/business/dashboard`, `/share/edit/[token]`, `/forgot-password`, `/reset-password`)
- **Actual rendered component:** Global CSS `app/globals.css:587–597`
- **User context:** Authenticated personal, reseller, and client users filling forms on mobile
- **Viewport:** `320×568` – `430×932`
- **Current problem:** `font-size: 0.9375rem` (15px) forces iOS auto-zoom unless individual inputs add `!text-base sm:!text-sm`.
- **Reproducible evidence:** `app/globals.css:594`
- **Proposed change:** Set `.ws-input` default to `font-size: 1rem` on mobile and `0.9375rem` at `@media (min-width: 640px)`.
- **Risk:** Low — slight vertical line height increase on `<640px` inputs, prevents jarring zoom.
- **Acceptance criteria:** Every `.ws-input` renders at `16px` computed font-size on `<640px` viewports.

### D-02: Shared primitive touch targets under 44px
- **Actual route:** All workspace & admin routes
- **Actual rendered component:** `src/components/ui/primitives.tsx` (`InlineFeedback` line `110`, `PaginationBar` lines `472` & `485`) and `app/globals.css` (`.btn-editorial-sm` line `356`, `.btn-editorial-danger` line `386`)
- **User context:** Touch navigation & feedback dismissal
- **Viewport:** `320×568` – `430×932`
- **Current problem:** `InlineFeedback` close button is `min-h-[40px] min-w-[40px]`; `PaginationBar` buttons are `min-h-[38px]`; `.btn-editorial-sm` / `.btn-editorial-danger` are `min-height: 40px`.
- **Reproducible evidence:** Exact lines cited above.
- **Proposed change:** Upgrade touch targets to `min-height: 44px` (and `min-w-[44px]` for icon buttons) on mobile while keeping compact visual rhythm.
- **Risk:** Low — slightly taller action strips on phones.
- **Acceptance criteria:** Shared dismiss, pagination, and editorial action buttons measure `>=44px` height on mobile.

### D-03: Mobile `WorkspaceHeader` account trigger under 44px
- **Actual route:** All personal & reseller dashboard routes
- **Actual rendered component:** `src/components/dashboard/WorkspaceHeader.tsx:214,229,240,258,407`
- **User context:** Switching workspace / opening account menu / signing out
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Top bar avatar button is `h-10 min-w-[40px]` and dropdown items are `min-h-[42px]`.
- **Reproducible evidence:** `WorkspaceHeader.tsx:407` and lines `214–258`.
- **Proposed change:** Set mobile top trigger to `h-11 min-w-[44px]` and menu rows to `min-h-[44px]`.
- **Risk:** None.
- **Acceptance criteria:** All header menu targets are `>=44px` tall.

### D-04: Nested horizontal-scroll tables in Platform Admin
- **Actual route:** `/admin`, `/platform-admin`
- **Actual rendered component:** `PlatformAdminClient.tsx`, `ResellerAdminTab.tsx`, `ReconciliationAdminTab.tsx`, `MusicLibraryAdminTab.tsx`
- **User context:** Super admin inspecting point packages, orders, accounts, and music tracks on phone
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Action buttons use `!min-h-[32px]` (`ResellerAdminTab.tsx:724,820,909,925,1012,1035,1057`; `MusicLibraryAdminTab.tsx:961,969,978,987`) and `MusicLibraryAdminTab` close button is `p-1.5` (~28px). Tables require sideways scrolling with small hit areas.
- **Reproducible evidence:** Exact lines cited above.
- **Proposed change:** Raise mobile button targets to `min-h-[44px]` (`sm:!min-h-[36px]`) and upgrade form close/toolbar controls to `44×44px` on mobile.
- **Risk:** Medium — taller table rows on mobile, keeps operational precision intact.
- **Acceptance criteria:** Zero `<44px` buttons inside interactive toolbars/forms on mobile.

### D-05: Tall stacked photo cards in `GuidedWeddingStudio`
- **Actual route:** `/dashboard/[id]` (Builder Foto/Isi)
- **Actual rendered component:** `src/components/dashboard/builder/GuidedWeddingStudio.tsx`
- **User context:** Ordinary Indonesian couple entering wedding info & photos on a phone
- **Viewport:** `360×640`
- **Current problem:** Secondary action chips (`min-h-[36px]`/`38px`), delete button (`min-h-[36px]`), WhatsApp reveal (`min-h-[34px]`), and bottom step buttons (`!min-h-[42px]`) fall below `44px`. `aspect-[4/5]` 1-column cards on mobile become ~350–400px tall each.
- **Reproducible evidence:** `GuidedWeddingStudio.tsx:2131,2185,2213,2313,2330,2338`.
- **Proposed change:** Bump interactive controls to `min-h-[44px]`, keep labels concise, and preserve single builder flow.
- **Risk:** Low.
- **Acceptance criteria:** Builder bottom navigation, quick-add presets, and remove actions measure `>=44px` height on mobile.

### D-06: `FloatingBarNav` drawer controls & `FloatingMusicWidget` buttons under 44px
- **Actual route:** `/i/[slug]`, `/templates/[slug]`
- **Actual rendered component:** `src/templates/shared/FloatingBarNav.tsx:435,514,533,579,598,612` & `src/components/FloatingMusicWidget.tsx:72,81,165,186`
- **User context:** Wedding guest navigating sections or toggling background music on phone
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Close button `h-9 w-9` (`36px`), Play/Pause `h-9 min-h-[36px]`, Mute `h-9 w-9`, PhotoBooth/PhotoWall `min-h-[40px]`; `FloatingMusicWidget` autoplay prompt close `min-w-[36px] min-h-[40px]`, editorial-card play `w-10 h-10` & mute `p-2` (`31px`).
- **Reproducible evidence:** Exact lines cited above.
- **Proposed change:** Upgrade drawer and widget controls to `min-h-[44px] min-w-[44px]` and add `relative` positioning safety to `FloatingBarNav` wrapper / clamp `max-h` cleanly.
- **Risk:** Low — slight vertical expansion inside drawer, clamped cleanly to `max-h-[min(68dvh,440px)]`.
- **Acceptance criteria:** All music and floating-nav actions are `>=44px` and never clip past top/bottom viewport edges at `320×568`.

### D-07: `PhotoboothResult` input zoom risk & small controls
- **Actual route:** `/i/[slug]/booth`
- **Actual rendered component:** `src/features/photobooth/components/PhotoboothResult.tsx`, `PhotoboothSlotStrip.tsx:93`, `PhotoboothErrorState.tsx:79`, `PhotoboothToolbar.tsx`
- **User context:** Guest saving/sharing photobooth strip or submitting to Photo Wall
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Guest name input (`h-9 text-xs`) triggers mobile zoom and is `36px` tall; wall submit/slot strip compose button `min-h-[40px]`; error browser hint link `min-h-[36px]`.
- **Reproducible evidence:** Exact file audit in MC0.
- **Proposed change:** Use `min-h-[44px] text-base sm:text-sm` for Photo Wall guest name input and `min-h-[44px]` for action buttons.
- **Risk:** Low.
- **Acceptance criteria:** No `<16px` mobile inputs or `<44px` primary buttons in Photobooth.
