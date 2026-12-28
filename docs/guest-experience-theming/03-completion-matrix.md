# Guest Experience Theming Completion Matrix (Post T1–T6 Implementation)

> **Status Key**:
> - `implemented` = template-specific code/tokens wired and unit-tested where applicable (visual browser screenshots remain pending because Playwright Chromium is unavailable)
> - `partial` = themed tokens exist; structural parity can be deepened after browser visual review
> - `unverified-visual` = requires real browser / real-device camera verification before claiming production sign-off
>
> **Workspace Disclaimer**: Authorized controlled non-Git workspace `/app/applet`. Authoritative Git repository, Playwright Chromium, live Supabase, live Midtrans, and real-device camera verification are unavailable.

| Surface | Status Across All 15 Active Templates | Notes |
| --- | --- | --- |
| Cover / Opening (`*Opening.tsx`) | implemented (code) | All 15 active + 4 archived v1 preserved |
| Core Sections (`*SectionsA/B.tsx`, `*Footer.tsx`) | implemented (code) | Preserved untouched |
| FloatingBar Chrome (`*Chrome.tsx` / `*FloatingBar`) | implemented (code) | Legacy v1 `*FloatingBar` preserved |
| Music Widget (template override) | implemented (code) | All 15 provide custom overrides |
| `TemplateGalleryLightbox` portal (`hooks.tsx`) | **implemented (code)** | Scoped `portalCssVars`, polarity-aware overlay/controls, crop marks/dashed postcard/double rule/poster hard shadow, alt captions, `FRAME` counter for cinema |
| Synced Lyrics (`LyricsRail.tsx`) | **implemented (code)** | Distinct mobile/desktop variants (`masthead-ticker`, `cinema-subtitle`, `poster-sticker`, `postcard-stamp`, `wax-strip`, `arch-note`, etc.) — no universal `rounded-full` pill |
| Guest Welcome (`/i/[slug]/[guest]` & legacy root) | **implemented (code)** | Replaced generic `<Flourish />` with template-native `GuestExperienceWelcome` across all 15 compositions |
| ThemeSwitcher Popover (`ThemeSwitcher.tsx`) | **implemented (code)** | Styled to match active template border/radius/shadow/font; fixed empty `<Shuffle />` label (`Otomatis`) |
| PhotoBooth Lazy Loading Overlay (`PhotoBooth.tsx`) | **implemented (code)** | Forwards full runtime metadata + displays template-matched portal overlay while dynamic chunk loads |
| PhotoBooth Permission State (`PhotoboothPermissionState.tsx`) | **implemented (code)** | Distinct compositions: cinema 35mm `REC` header, magazine bold left-aligned masthead, crop-mark proof sheet, dashed postcard, double-rule heritage/velvet, arch conservatory/botanical/terracotta, hard-shadow poster |
| PhotoBooth Camera / Live Overlay / Frames | implemented (code) | Batches 1–2 preserved |
| PhotoBooth Pickers / Slots / Countdown | implemented (code) | Batch 4 preserved |
| PhotoBooth Toolbar & Result State | **implemented (code)** | `chrome.controlBorderRadius` applied to desktop `Galeri`/`Timer`/`Kamera`, recomposing status, guest name input, `Bagikan`; hardcoded `#141210`/`#FFFFFF`/`#dc2626` replaced with theme `accentInk`/`errorColor` |
| PhotoBooth Error State & Studio Seal | **implemented (code)** | Hardcoded hex colors replaced with theme `errorColor`/`errorBg`/`accentInk` |
| PhotoBooth Standalone (`/booth`, `/i/[slug]/booth`) | **implemented (code)** | Removed hardcoded `#141210` `<Suspense>` fallback in `app/booth/page.tsx` |
| PhotoWall Panel & Status Badges (`PhotoWall.tsx`) | **implemented (code)** | `CenteredPanel` handles `poster`, `double-rule`, `sharp-grid`, `cinema`, `postcard`, `arch`, and `stationery`/`hairline`; status icon badges & retry button use `theme.badgeClass` / `theme.buttonSecondaryClass` |
| PhotoWall Lightbox (`PhotoLightbox`) | **implemented (code)** | Hardcoded `rounded-full border-white/25 bg-black/45 text-white` replaced with `theme.buttonSecondaryClass` |
| PhotoWall Standalone (`/photowall`) | **implemented (code)** | Accepts `?template=`, `?version=`/`?v=`, `?couple=`, `?date=` |
| `CatchTheLove` Game & Leaderboard | **implemented (code)** | Hardcoded `rgba(0,0,0,0.04)` row highlight replaced with `guestTheme.subtleRowTint` for dark/light contrast |
| Published Route Entitlements (`/i/[slug]`, `/i/[slug]/[guest]`) | **implemented (code)** | Server-resolved `photoBoothEntitled` and `photoWallEntitled` now forwarded into `DocumentInvitationView` / `DocumentGuestInvitationView` → `DocumentRenderer` |

### Archived Legacy v1 Compatibility Matrix
| Versioned Template | Core Sections | Legacy FloatingBar | Unified Theme Helper |
| --- | --- | --- | --- |
| `botanical-sage@1.0.0` | implemented | preserved | verified by unit test |
| `classic-burgundy@1.0.0` | implemented | preserved | verified by unit test |
| `rose-terracotta@1.0.0` | implemented | preserved | verified by unit test |
| `classic-signature@1.0.0` | implemented | preserved | verified by unit test |
