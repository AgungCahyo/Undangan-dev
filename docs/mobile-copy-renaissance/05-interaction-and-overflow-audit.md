# 05 — Interaction & Overflow Audit

Audit of dialogs, drawers, nested scrolling, form usability, and horizontal overflow risks on `320px–430px` viewports.

## Findings

### IO-01: Nested scroll containers in `PhotoWall` on mobile
- **Actual route:** `/i/[slug]/wall`
- **Actual rendered component:** `src/components/photobooth/PhotoWall.tsx`
- **User context:** Guest browsing live wedding photo wall on mobile phone
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Renders spotlight panel (`max-h-[72dvh]`) plus right gallery panel (`max-h-[68dvh]` scrollable) stacked inside a scrollable page on mobile, creating nested vertical scroll traps. Retry button is `min-h-[36px]`.
- **Reproducible evidence:** `PhotoWall.tsx:428` and mobile column classes.
- **Proposed change:** Remove unnecessary nested vertical scroll trap on `<lg` viewports so guests scroll the page naturally; bump retry button to `min-h-[44px]`.
- **Risk:** Low.
- **Acceptance criteria:** Natural single-axis mobile scroll on `/i/[slug]/wall` and `>=44px` controls.

### IO-02: `Gallery` lightbox close button clips on mobile
- **Actual route:** `/i/[slug]` (shared gallery section)
- **Actual rendered component:** `src/components/Gallery.tsx:100,110` and lightbox close button (`-top-10`)
- **User context:** Guest viewing enlarged prewedding photos
- **Viewport:** `320×568` – `390×844`
- **Current problem:** Carousel arrows are `h-9 w-9` (`36px`). Lightbox close button sits at `-top-10` inside `p-4`, risking clipping outside the top viewport edge on short phones (`568px`) or under notches.
- **Reproducible evidence:** `src/components/Gallery.tsx`.
- **Proposed change:** Pin lightbox close button safely inside `top-[max(1rem,env(safe-area-inset-top))] right-4` with `h-11 w-11` (`44×44px`), raise carousel arrows to `h-11 w-11`, and localize `aria-label` strings to Indonesian.
- **Risk:** Low.
- **Acceptance criteria:** Lightbox close and prev/next buttons are `44×44px` and always inside safe viewport bounds.

### IO-03: `EventDetails` & `Countdown` 320px tightness
- **Actual route:** `/i/[slug]` (shared event & countdown sections)
- **Actual rendered component:** `src/components/EventDetails.tsx`, `src/components/Countdown.tsx`
- **User context:** Guest reading akad/resepsi times and countdown on `320px` phone
- **Viewport:** `320×568`
- **Current problem:** `EventDetails` uses `grid-cols-2 gap-8` when `times.length > 1` (leaving ~120px columns on `320px`). `Countdown` uses `min-w-[72px]` and `gap-x-8`, wrapping `2+1` unevenly on `320px`.
- **Reproducible evidence:** `EventDetails.tsx` & `Countdown.tsx` MC0 inspection.
- **Proposed change:** Tighten mobile gap to `gap-4 sm:gap-8` (`grid-cols-1 sm:grid-cols-2` when narrow/long) in `EventDetails` and reduce `Countdown` mobile min-width/gap (`min-w-[60px] sm:min-w-[72px] gap-x-4 sm:gap-x-8`).
- **Risk:** Low.
- **Acceptance criteria:** Clean symmetry with zero overflow or cramped wrapping at `320×568`.

### IO-04: `CustomerAssistedEditorClient` modal close & footer actions
- **Actual route:** `/share/edit/[token]`
- **Actual rendered component:** `src/components/business/CustomerAssistedEditorClient.tsx:1753`
- **User context:** Couple collaborating on reseller-managed wedding invitation
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Preview modal close button is `h-9 w-9` (`36px`). Time chips `min-h-[36px]`, preview sub-tabs `py-1.5` (`<44px`), upload buttons `!min-h-[42px]`. Copy says `"Ruang persiapan undangan"` and `"Tersimpan otomatis"`.
- **Reproducible evidence:** `CustomerAssistedEditorClient.tsx:1504,1753`.
- **Proposed change:** Upgrade close button, chips, sub-tabs, and upload buttons to `min-h-[44px]`; align copy to MC7 (`Persiapan undangan`, `Tersimpan`). Keep strict RBAC isolation intact (never expose reseller points, wholesale price, or internal admin info).
- **Risk:** Low.
- **Acceptance criteria:** All interactive controls `>=44px`; RBAC isolation preserved 100%.

### IO-05: `ResellerPointsPanel` & `ResellerInvitationDetail` small buttons
- **Actual route:** `/business/dashboard`
- **Actual rendered component:** `ResellerPointsPanel.tsx`, `ResellerInvitationDetail.tsx`
- **User context:** Reseller checking balance, pending orders, and client links on phone
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Refresh button `!min-h-[38px] !min-w-[38px]`, mobile pending order buttons `!min-h-[36px]`, Copy/Preview `!min-h-[38px]`, `Cabut` link lacks `44px` hit target. Copy says `"Poin tersedia"` instead of MC7 `"Sisa poin"`.
- **Reproducible evidence:** MC0 full file inspection.
- **Proposed change:** Raise mobile action buttons to `min-h-[44px]`, align balance label to `"Sisa poin"`.
- **Risk:** Low.
- **Acceptance criteria:** All primary reseller mobile controls hit `>=44px`.

### IO-06: `ContentLibrarySheet` & `BuilderStepForms` secondary controls
- **Actual route:** `/dashboard/[id]`
- **Actual rendered component:** `src/components/content-library/ContentLibrarySheet.tsx`, `src/components/dashboard/builder/BuilderStepForms.tsx`
- **User context:** Couple picking quote/story templates and managing event/gift rows
- **Viewport:** `320×568` – `430×932`
- **Current problem:** Filter pills `min-h-[36px]`, favorite heart `h-10 w-10`, `"Gunakan"` button `!min-h-[40px]`, mode switch `min-h-[40px]`, content-library trigger links `min-h-[32px]`, reorder/delete icons `<44px`.
- **Reproducible evidence:** `BuilderStepForms.tsx:1829,1906`; `ContentLibrarySheet.tsx`.
- **Proposed change:** Upgrade touch targets cleanly to `min-h-[44px]` on mobile without bloating visual height.
- **Risk:** Low.
- **Acceptance criteria:** Sheet filters, picker CTA, and builder row controls meet `>=44px` on mobile.
