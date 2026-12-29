# 06 — Invitation Template Mobile Audit (15 Active + 4 Archived v1)

Per-template static audit from `src/templates/*/` scan. Visual identity, typography, palette, and signature opening mechanics of every template are strictly preserved.

| Template Slug | Version Status | `targets<44` | `inputs<16` | `text-[8-10px]` | `negOffset` | English Hits Detected |
|---|---|---|---|---|---|---|
| `botanical-sage-v2` (default `botanical-sage`) | Active | 2 | 0 | 4 | 0 | `Pause`, `Play`, `Photo Booth`, `Event Details`, `Gallery`, `Wishes`, `Digital Gift` |
| `editorial-gold` | Active | 3 | 0 | 13 | 2 | `Pause`, `Play`, `Photo Booth` |
| `minimal-ivory` | Active | 3 | 0 | 18 | 0 | `Pause`, `Play`, `Photo Booth` |
| `rose-terracotta-v2` (default `rose-terracotta`) | Active | 3 | 0 | 6 | 2 | `Pause`, `Play`, `Photo Booth`, `Event Details`, `Events`, `Countdown`, `Gallery`, `Wishes`, `Digital Gift` |
| `coastal-navy` | Active | 3 | 0 | 14 | 0 | `Pause`, `Play`, `Photo Booth`, `Chapter` |
| `classic-burgundy-v2` (default `classic-burgundy`) | Active | 2 | 0 | 1 | 0 | `Pause`, `Play`, `Photo Booth`, `Event Details`, `Gallery`, `Wishes`, `Digital Gift` |
| `classic-signature-v2` (default `classic-signature`) | Active | 0 | 0 | 16 | 0 | `Pause`, `Play`, `Photo Booth`, `Edition` |
| `the-heritage` | Active | 2 | 0 | 32 | 0 | `Pause`, `Play`, `Photo Booth` |
| `the-magazine` | Active | 2 | 0 | 61 | 0 | `Pause`, `Play`, `Edition`, `Photo Booth`, `The Wedding`, `Save The Date`, `Days`, `Our Story`, `Chapter`, `Confirmed`, `Attendance`, `Guests` (+ `default-copy.ts` English open hint) |
| `the-garden` | Active | 1 | 0 | 57 | 4 | `Pause`, `Play`, `Edition`, `Photo Booth` |
| `the-riviera` | Active | 1 | 0 | 47 | 5 | `Pause`, `Play`, `Photo Booth`, `Chapter` |
| `the-letter` | Active | 1 | 0 | 33 | 4 | `Pause`, `Play`, `Photo Booth`, `Love Story`, `Gallery` |
| `the-atelier` | Active | 1 | 0 | 40 | 1 | `Pause`, `Play`, `Photo Booth`, `Gallery` |
| `the-noir` | Active | 1 | 0 | 33 | 0 | `Pause`, `Play`, `Color Grading`, `Photo Booth`, `Events`, `Gallery`, `Countdown`, `Wishes` (+ `GuestExperienceWelcome.tsx` `PRESENTED FOR ·`) |
| `the-celebration` | Active | 2 | 0 | 0 | 1 | `Pause`, `Play`, `Made with`, `Photo Booth`, `Save the Date`, `Confirmed`, `Events`, `Gallery` |
| `botanical-sage` (v1) | Archived snapshot | 2 | 0 | 3 | 0 | `Pause`, `Play`, `Photo Booth` |
| `classic-burgundy` (v1) | Archived snapshot | 2 | 0 | 3 | 0 | `Pause`, `Play`, `Edition`, `Photo Booth` |
| `classic-signature` (v1) | Archived snapshot | 0 | 0 | 8 | 0 | `Pause`, `Play`, `All rights reserved`, `Made with`, `Photo Booth` |
| `rose-terracotta` (v1) | Archived snapshot | 3 | 0 | 9 | 0 | `Pause`, `Play`, `Photo Booth` |

*Note:* Many `EN` regex hits in template TSX correspond to `aria-label` / fallback props / editorial motifs (e.g., `"Color Grading"`, `"Photo Booth"`, `"Edition"`), which must be distinguished carefully from decorative brand aesthetics vs genuinely untranslated Indonesian UI labels (`"Open to read the full edition"`, `"PRESENTED FOR ·"`, `"All rights reserved."`, `"Couple"`).

## Key Cross-Template Mobile Fixes (MC6)
1. **Chrome Color Swatches (`<44px`)**: Nearly every template's `*Chrome.tsx` renders `h-8 w-8` (`32×32px`) theme switcher swatches. Expand hit areas to `h-11 w-11` (or `44px` wrapper button around visual swatch!) to preserve visual delicacy while guaranteeing `>=44px` tap target.
2. **Negative Decorative Offsets**: `the-riviera` (5), `the-garden` (4), `the-letter` (4), `editorial-gold` (2), `rose-terracotta-v2` (2), `the-atelier` (1), `the-celebration` (1) have negative offsets (`-left-8`, `-right-10`, etc.) — verify parent section wrappers clip overflow (`overflow-x-clip`) so zero horizontal scrollbar appears at `320px`.
3. **Tiny `<11px` Labels**: `the-magazine` (61), `the-garden` (57), `the-riviera` (47), `the-atelier` (40), `the-letter` (33), `the-noir` (33), `the-heritage` (32) rely heavily on `text-[9px]`/`text-[10px]` mono/meta labels. Keep uppercase editorial aesthetic intact while gently raising critical readable metadata/buttons where legible and ensuring no `<11px` functional buttons or form labels.
4. **Shared Runtime (`FloatingBarNav.tsx`, `GuestExperienceWelcome.tsx`, `Gallery.tsx`, `Couple.tsx`, `EventDetails.tsx`, `Countdown.tsx`, `ThemeSwitcher.tsx`, `AutoScroll.tsx`)**: Fix once at shared source so all 15 active templates and archived v1 snapshots benefit immediately.
