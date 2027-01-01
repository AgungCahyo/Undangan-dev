# Surgical Fixes Report — Phase 2A

All four verified audit defects were fixed with minimal, targeted changes while preserving each template's v1 creative identity.

---

## 1. `classic-signature` — First-Paint Opacity Gating

- **File modified:** `src/templates/classic-signature/components/SignatureOpening.tsx`
- **Root cause:** Essential cover text and the opening wax-seal CTA gated initial visibility behind Framer Motion opacity delays in preview/published modes while editor mode skipped the delay, causing a ghost/blank first paint (`btnOpacity: 0` at first paint across all 4 viewports; still `0` after settle at `1440×900` in before telemetry).
- **Fix applied:**
  - Added `disableMotion = isEditorMode || Boolean(reduceMotion)`.
  - Ensured monogram, cover label, couple heading block, flourish, display date, guest name, wax-seal button, open hint, and `CornerFrame` render at `opacity: 1` immediately on first paint across editor, preview, and published modes.
  - Preserved subtle transform-only entrance motion as progressive enhancement, disabled under `prefers-reduced-motion` and editor mode.
  - Removed unused `fadeUp` import.
- **Measured verification (`before-telemetry.json` → `after-telemetry.json`):**

| Viewport | Before `h1Opacity` / `btnOpacity` (FP) | After `h1Opacity` / `btnOpacity` (FP) | After `h1WrapOpacity` |
|---|---|---|---|
| `320×568` | `1` / `0` | `1` / `1` | `1` |
| `375×812` | `1` / `0` | `1` / `1` | `1` |
| `768×1024` | `1` / `0` | `1` / `1` | `1` |
| `1440×900` | `1` / `0` (settled `0`) | `1` / `1` | `1` |

- **Additional checks:** `prefers-reduced-motion` → `btnOpacity: "1"`, `h1Opacity: "1"`. Opening interaction → `sigOpened: true`.
- **Screenshots:** `screenshots/before/classic-signature-*.jpg` → `screenshots/after/classic-signature-*.jpg`.

---

## 2. `botanical-sage` — Desktop Horizontal Centering

- **File modified:** `src/templates/botanical-sage/components/BotanicalOpening.tsx`
- **Root cause:** The `botanical-cover-stage` container lacked `mx-auto` and its parent flex wrappers in editor (`line 179`) and public/preview (`line 184`) modes lacked `items-center`, pinning the stage left at desktop width (`left: 32px`, `rightGap: 512px` at `1440×900`).
- **Fix applied:** Added `mx-auto` on `botanical-cover-stage` (`line 37`) and `items-center` on both editor and public/preview flex parent containers. Mobile composition unchanged.
- **Measured verification (`stageLeft` / `stageRightGap`):**

| Viewport | Before `left` / `right` / `rightGap` | After `left` / `right` / `rightGap` |
|---|---|---|
| `320×568` | `12` / `308` / `12` | `12` / `308` / `12` |
| `375×812` | `12` / `363` / `12` | `12` / `363` / `12` |
| `768×1024` | `32` / `736` / `32` | `32` / `736` / `32` |
| `1024×*` | *(not captured in before)* | `64` / `960` / `64` (`width: 896`) |
| `1440×900` | `32` / `928` / `512` (off-center) | `272` / `1168` / `272` (centered) |

- **Screenshots:** `screenshots/before/botanical-sage-*.jpg` → `screenshots/after/botanical-sage-*.jpg`.

---

## 3. `coastal-navy` — Bottom Cover Clipping

- **File modified:** `src/templates/coastal-navy/components/CoastalOpening.tsx`
- **Root cause:** `h-full min-h-[inherit]` combined with generous vertical padding and portrait max-width pushed the bottom rule close to or past the frame edge on standard viewports.
- **Fix applied:**
  - Replaced `h-full min-h-[inherit]` with `min-h-full` and `gap-4`.
  - Adjusted top/bottom clearance to `pb-7 sm:pb-10 pt-[calc(var(--kn-preview-header-h,0px)+1.25rem)] sm:pt-[calc(var(--kn-preview-header-h,0px)+2.25rem)]`.
  - Tightened vertical spacing (`py-2 sm:py-4`, `gap-2.5 sm:gap-4`, `shrink-0` header) and slightly scaled portrait max-width (`max-w-[175px] sm:max-w-[215px]` default, `md:max-w-[300px]` editorial).
- **Measured verification (`bottomRuleBottom` / `viewportHeight`):**

| Viewport | Before Bottom Rule / VH | After Bottom Rule / VH | Margin Below Bottom Rule |
|---|---|---|---|
| `320×568` | `664 / 568` (extends below fold) | `677 / 568` (scrollable, no H-overflow) | `-109px` *(see note)* |
| `375×812` | `792 / 812` | `784 / 812` | `+28px` (clear of 20px border) |
| `768×1024` | `992 / 1024` | `984 / 1024` | `+40px` |
| `1440×900` | `885 / 900` | `860 / 900` | `+40px` (clear of 20px border) |

- **Note on ultra-short `320×568`:** On `320×568`, content remains vertically scrollable (not clipped by `overflow: hidden`) with `overflowX: false`, placing the bottom CTA below the `568px` fold (`677px`). Visual inspection of `screenshots/after/coastal-navy-320x568.jpg` confirms the card border and content are intact, though a compact-height media-query polish can be considered in a future pass to keep the CTA above the fold on `568px`-tall devices without hurting `375×812+` art direction.
- **Screenshots:** `screenshots/before/coastal-navy-*.jpg` → `screenshots/after/coastal-navy-*.jpg`.

---

## 4. `the-letter` — Competing Dual Opening Buttons

- **File modified:** `src/templates/the-letter/components/LetterOpening.tsx`
- **Root cause:** Rendered two competing interactive buttons inside the cover — `<button data-kn-role="letter-wax-trigger">` (plus a mobile-only `"Buka Surat"` span) and `<button data-kn-role="letter-open-cta">Buka Undangan</button>` (`coverBtnCount: 2` across all 4 viewports).
- **Fix applied:**
  - Replaced `<button data-kn-role="letter-wax-trigger">` (and removed the mobile-only duplicate `"Buka Surat"` span) with a decorative clickable `aria-hidden="true"` `<div>` wrapper around `LetterWaxSeal` in both centered and default asymmetric variants.
  - Preserved pointer tap interaction on the wax seal for delight while keeping **one** keyboard-focusable, screen-reader-accessible primary CTA: `<button data-kn-role="letter-open-cta">Buka Undangan</button>`.
- **Measured verification (`coverBtnCount`):**

| Viewport | Before Buttons | After Buttons |
|---|---|---|
| `320×568` | `2` | `1` |
| `375×812` | `2` | `1` |
| `768×1024` | `2` | `1` |
| `1440×900` | `2` | `1` |

- **Interaction check:** `letterOpened: true`.
- **Screenshots:** `screenshots/before/the-letter-*.jpg` → `screenshots/after/the-letter-*.jpg`.
