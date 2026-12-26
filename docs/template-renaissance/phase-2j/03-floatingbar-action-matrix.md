# Phase 2J — J3: Universal Floating Bar Action Matrix

## 1. Navigation Normalization & Deduplication

`src/templates/shared/navigation.ts` now:
- Accepts optional `capabilities?: TemplateCapabilityResolutionMap` in `NavigationRegistryOptions`.
- Filters out items whose resolved capability is not `visible` (`getFeatureStateForSectionType`).
- Deduplicates both `targetId` **and** `id` (appending `-2`, `-3`, ... if duplicate IDs occur).
- Excludes non-navigation decorator sections (`image_break`, `custom`) by default.

In the `/e2e/template-compare` harness, each of the 15 active templates renders **11 navigation items** (`image_break` excluded by design; all target IDs exist in DOM; 0 duplicate targets).

## 2. Canonical Navigation & Action Matrix

| Action / Item | Target / Behavior | Classification | Capability Gate | Mode Notes |
|---|---|---|---|---|
| `cover` (Sampul) | `#top` | `SECTION_NAVIGATION` | `cover.visible` | Always first when enabled |
| `quote` (Kutipan) | `#quote` | `SECTION_NAVIGATION` | `quote.visible` | Excluded when hidden/disabled |
| `couple` (The Couple) | `#couple` | `SECTION_NAVIGATION` | `couple.visible` | Excluded when hidden/disabled |
| `countdown` (Hitung Mundur) | `#countdown` | `SECTION_NAVIGATION` | `countdown.visible` | Excluded when hidden/disabled |
| `events` (Jadwal Acara) | `#events` | `SECTION_NAVIGATION` | `multipleEvents.visible` | Excluded when hidden/disabled |
| `story` (Our Story) | `#story` | `SECTION_NAVIGATION` | `loveStory.visible` | Excluded when hidden/disabled |
| `gallery` (Moments) | `#gallery` | `SECTION_NAVIGATION` | `gallery.visible` | Excluded when hidden/disabled |
| `rsvp` (RSVP) | `#rsvp` | `SECTION_NAVIGATION` | `rsvp.visible` | Excluded when hidden/disabled |
| `wishes` (Ucapan & Doa) | `#wishes` | `SECTION_NAVIGATION` | `wishes.visible` | Excluded when hidden/disabled |
| `digital_gift` (Tanda Kasih) | `#gift` | `SECTION_NAVIGATION` | `gift.visible` | Excluded when hidden/disabled |
| `catch_the_love` (Game) | `#game` | `SECTION_NAVIGATION` | `miniGame.visible` | Centered scroll on navigate |
| `closing` (Penutup) | `#closing` | `SECTION_NAVIGATION` | `closing.visible` | Excluded when hidden/disabled |
| Music play/pause/mute/volume | `MusicContext` controls | `MEDIA_ACTION` | `music.visible && music.hasAudio` | No unconditional `|| isPreview` bypass |
| Photo Booth button | Dispatches `OPEN_PHOTOBOOTH_EVENT` | `MODAL_ACTION` | `!isEditor && photobooth.visible && runtimeAvailable` | Opens lazy camera modal |
| Photo Wall button/link | `/i/[slug]/wall` or preview notice | `EXTERNAL_ACTION` | `photoWall.visible` | Shows preview notice in preview mode |

*(Note: `image_break` is excluded from the drawer by design, explaining 11 rendered nav items across the active compare harness.)*

## 3. Accessibility & Focus Behavior

- Added `triggerRef` in `src/templates/shared/FloatingBarNav.tsx`.
- Pressing `Escape` or clicking the close-chevron button closes the drawer and restores focus to the trigger button.
- Verified in Playwright: **15/15** active templates closed the drawer on `Escape` and returned `document.activeElement` to `[data-kn-floating-nav-trigger='true']`.

## 4. Archived v1 Legacy Floating Bars

All 4 archived v1 versions (`botanical-sage@1.0.0`, `rose-terracotta@1.0.0`, `classic-burgundy@1.0.0`, `classic-signature@1.0.0`) declare `floatingBar: false` in `ARCHIVED_V1_CAPABILITIES` to signify they do not use the unified Phase 2F `FloatingBarNavButton` drawer. `InvitationShell.tsx` explicitly preserves their frozen legacy `*FloatingBar` components via `preserveLegacyArchivedBar` when `runtime.isArchivedTemplateVersion === true` and `doc.features.floatingBar !== false`.
