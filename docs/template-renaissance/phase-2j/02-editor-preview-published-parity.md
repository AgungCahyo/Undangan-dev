# Phase 2J — J2: Editor, Preview, and Published Parity

## 1. Runtime Mode Policy

`resolveInvitationRenderMode()` normalizes every render into `"editor" | "preview" | "published"`:

- **Editor**: Shows hidden sections (when `showHiddenSections` is true) with visual badges; intercepts floating chrome clicks to open inspector controls; blocks mutations via `createEditorReadOnlyAdapter()`; does not mount `PhotoBooth` modal or `LyricsRail`; does not render `<audio>` autoplay.
- **Preview**: Mirrors published section filtering using `getFeatureStateForSectionType(capabilities, section.type)`; uses `createPreviewSimulationAdapter()` so RSVP, Wishes, and Catch the Love produce zero mutating requests; removes synthetic event fallback; shows preview notice for Photo Wall.
- **Published**: Filters sections by `section.visible && featureState.visible`; applies caller entitlements and environment readiness; delegates legitimate guest mutations through `createPublishedFeatureAdapter()`.

## 2. Parity Matrix

| Feature | Editor | Preview | Published | Allowed Difference | Verification |
|---|---|---|---|---|---|
| Section visibility | Shows hidden sections if `showHiddenSections=true` | Filters by `s.visible && capability.visible` | Filters by `s.visible && capability.visible` | Editor shows hidden sections for authoring | `phase2j-runtime.test.ts` + source inspection |
| Events list | Real `props.items` only | Real `props.items` only (no synthetic fallback) | Real `props.items` only | None | `phase2j-runtime.test.ts` |
| RSVP | Read-only adapter; submit blocked | Simulated notice; 0 network writes | Delegates to `saveRSVPResponse` | Simulation vs real persistence | Vitest + Playwright `preview-rsvp-wishes-no-write` |
| Wishes | Read-only adapter; no fetch | Simulated notice; 0 network writes | Delegates to `fetchWishes` / `saveWish` | Simulation vs real persistence | Vitest + Playwright `preview-rsvp-wishes-no-write` |
| Catch the Love | `start()` blocked | Plays locally; score submit simulated | Plays; score submit delegated | Simulation vs leaderboard write | `phase2j-runtime.test.ts` + source inspection |
| Background music | No `<audio>` element mounted | Controlled by `capabilities.music.visible` | Controlled by `capabilities.music.visible` | No editor audio | Playwright `editor-no-audio` (`audioCount: 0`) |
| Lyrics rail | Unmounted | Visible if `capabilities.lyrics.visible` | Visible if `capabilities.lyrics.visible` | Hidden in editor | `capabilities.ts` + `InvitationShell.tsx` |
| Photo Booth | Modal unmounted | Capability-gated lazy modal | Capability-gated lazy modal | Unmounted in editor | Playwright `cameraCallsOnLoad: 0` (15/15) |
| Photo Wall | Hidden/guarded | Preview status note on click | Link to `/i/[slug]/wall` | Preview note vs live route | `FloatingBarNav.tsx` |
| Floating bar | Click captured for inspector | Full nav drawer + keyboard Escape | Full nav drawer (or legacy bar on archived v1) | Inspector capture vs navigation | Playwright 15/15 Escape & focus return |
