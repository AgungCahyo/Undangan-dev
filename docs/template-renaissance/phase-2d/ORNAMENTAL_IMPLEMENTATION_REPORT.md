# Rose Terracotta v2 — Ornamental Implementation Report

**Template:** `rose-terracotta` (`2.0.0`, display name `Rose Terracotta`)  
**Aesthetic Direction:** *Mediterranean Romance — Travertine Limewash, Kiln-Fired Terracotta & Dusty-Rose Olive Courtyard*  
**Architecture:** Strict Versioned Coexistence (`rose-terracotta@1.0.0` archived & preserved frozen; `rose-terracotta@2.0.0` active default)  
**Isolated Module:** `src/templates/rose-terracotta-v2/` (`namespace: kn-tpl-rose-terracotta-v2`)  

---

## 1. Executive Summary

Rose Terracotta has been redesigned from a generic centered overlay + peach gradient strip (`1.0.0`) into an authentic **Mediterranean Romance** stationery system (`2.0.0`) built strictly on an **Ornamental Library First** strategy:

1. **Zero new npm dependencies added** (`package.json` and `bun.lock` remain untouched). All UI icons, entrance transitions, typography, paper surfaces, and botanical accents leverage existing workspace dependencies (`lucide-react`, `motion/react`, `tailwindcss`, `next/font/google`) and lightweight repository assets.
2. **Existing repo decorative assets reused first:** `/images/templates/heritage-cotton-paper.jpg`, `/images/templates/letter-linen-texture.webp`, and `/images/templates/letter-botanical-rose.webp` are directly integrated into travertine paper surfaces, stationery cards, and desktop couple diptych symmetry.
3. **Only 3 targeted custom Mediterranean assets created** where existing repository assets lacked Tuscan travertine courtyard architecture, an olive-and-rose crescent crest, and a warm fired-terracotta mosaic tile ribbon (replacing `the-riviera`'s cobalt/lemon palette).
4. **Full versioned coexistence & visual parity:** `src/templates/rose-terracotta/` (`1.0.0`) is completely untouched and archived; existing pinned `1.0.0` invitations remain unaffected while new invitations and catalog previews default to `2.0.0`.

---

## 2. Libraries Inspected vs. Actually Integrated

Full license, asset, and rejection details are logged in [`ORNAMENTAL_LIBRARY_INVENTORY.md`](./ORNAMENTAL_LIBRARY_INVENTORY.md). Summary of verified libraries:

| Library | Version Installed | License | Integrated in `rose-terracotta-v2`? | Actual Role in Codebase |
|---|---|---|---|---|
| **`lucide-react`** | `1.96.0` | **ISC** | **Yes** | Functional UI icons (`MapPin`, `Calendar`, `ExternalLink`, `Check`, `Copy`, `Pin`, `Music`, `Play`, `Pause`, `Disc3`, `Volume2`, `VolumeX`, `Camera`, `Gamepad2`, `X`) across `RoseV2SectionsA.tsx`, `RoseV2SectionsB.tsx`, and `RoseV2Chrome.tsx`. |
| **`motion`** (`motion/react`) | `13.5.1` | **MIT** | **Yes** | Compositor-only (`transform` + `opacity`) reveal on Cover dismissal and Couple stationery plates, respecting `useReducedMotion()` and disabling animations in `isEditorMode`. |
| **`tailwindcss`** | `4.3.5` | **MIT** | **Yes** | Layout grids, spacing, responsive utilities, plus scoped CSS (`styles.ts`) for `.rt2-arch-mask`, `.rt2-scallop-photo` notched polygon clipping, `.rt2-tile-band`, and `@keyframes kn-tpl-rose-terracotta-v2-sway`. |
| **`next/image` + `next/font/google`** | `16.3.1` | **MIT** | **Yes** | Reuses pre-bundled fonts in `app/layout.tsx`: **`EB Garamond`** (`--font-eb-garamond`), **`Lora`** (`--font-lora`), and **`La Belle Aurore`** (`--font-la-belle`, unused by any other active template). |
| `gsap`, `lottie-react`, `roughjs`, `canvas-confetti`, `@heroicons/react` | Not installed | — | **No (Rejected)** | Redundant with `motion/react`, CSS masks, and `lucide-react`. Not added to avoid bundle bloat and keep `0` dependency churn. |

---

## 3. Repository & Bespoke Assets Inventory

### A. Existing Repository Assets Reused Directly

| Asset Path | Disk Size | License / Source | Where Applied in `rose-terracotta-v2` | Loading Strategy |
|---|---|---|---|---|
| `/images/templates/heritage-cotton-paper.jpg` | `64 KB` | Internal repo asset | `.rt2-surface-limewash` CSS background (`RoseV2Opening`, `RoseV2Couple`, `RoseV2ImageBreak`, `RoseV2Gallery`, `RoseV2Wishes`) | Cached CSS background (`background-size: cover, 560px 420px`) |
| `/images/templates/letter-linen-texture.webp` | `4.4 KB` | Internal repo asset | `.rt2-surface-sand` CSS background (`RoseV2Events`, `RoseV2Story`, `RoseV2RSVP`, `RoseV2DigitalGift`) | Cached CSS background (`background-size: cover, 420px 420px`) |
| `/images/templates/letter-botanical-rose.webp` | `17 KB` | Internal repo asset | `RoseV2WatercolorRose` centered gently above/between `RoseV2Couple` desktop diptych plates | `loading="lazy"`, `unoptimized`, `aria-hidden="true"` |

### B. Shared Repo Assets Inspected & Intentionally Excluded
- `src/components/ui/WaxSeal.tsx`: Excluded so zero wax-seal copy or motif leaks into `rose-terracotta` (compliant with Phase 2A schema/copy isolation).
- `src/components/ui/Flourish.tsx` & `Ornament.tsx`: Excluded due to Victorian scroll/diamond similarity across legacy templates.
- `/images/templates/riviera-majolica-tile.webp` (`135 KB`): Excluded due to cobalt blue & yellow palette clash with warm terracotta and to preserve visual separation from `the-riviera`.
- `/images/templates/garden-*.webp`: Excluded (cool forest woodland fern palette vs. sunlit Mediterranean courtyard olive/rose).

### C. New Custom Assets Created & Justification

| Asset / Component | Format & Size | Role in Composition | Why Custom Creation Was Necessary |
|---|---|---|---|
| `/public/images/templates/rose-terracotta-v2/courtyard-arch.jpg` | JPEG (`1.2 MB`, `3:4`) | Photo-less Opening arch visual & catalog thumbnail | No existing repo asset shows a warm travertine stone courtyard arch draped with blush roses and terracotta pots. |
| `/public/images/templates/rose-terracotta-v2/olive-rose-sprig.webp` | Transparent-alpha WebP (`102 KB`) | Curved olive & dusty rose vignette overlapping upper-right Cover arch, Gallery header accent, and Closing monogram crown | `letter-botanical-rose.webp` is a single vertical stem; a curved crescent sprig frames arched doorways and dark terracotta closing typography seamlessly (`priority` on Cover, `lazy` below fold). |
| `/public/images/templates/rose-terracotta-v2/terracotta-tile.jpg` | Seamless 1:1 JPEG (`1.1 MB`) | Repeating geometric `.rt2-tile-band` (`height: 14px`) ribbon framing Opening and Events->Countdown divider | Replaces `the-riviera`'s cobalt/yellow majolica tile with fired terracotta, olive sage, ochre, and chalk travertine. |
| Inline `<svg>` in `RoseV2Motifs.tsx` (`RoseV2TerracottaCorner`, `RoseV2OliveDivider`) | ~2.5 KB TSX | Stepped corner bracket moldings and inline olive-leaf hairline section rules | Binds live `currentColor` tokens (`#8d3d28`, `#f0d7c9`, `#425437`) across dark & light alternating surfaces with zero HTTP overhead. |

---

## 4. Technical, Accessibility & Performance Summary

- **CSS Isolation (`assertCssIsStrictlyScoped` verified):** Every rule in `src/templates/rose-terracotta-v2/styles.ts` is strictly prefixed under `.kn-tpl-rose-terracotta-v2`, with zero bare tag selectors, zero `@import`, scoped `@keyframes kn-tpl-rose-terracotta-v2-sway`, and dual `@media` + `[data-inv-viewport="tablet"|"mobile"]` responsiveness.
- **Cover Scroll Fix Preservation:** `.rt2-surface-terracotta` deliberately omits `position: relative` so `fixed inset-0` full-screen opening covers maintain full viewport containment, and `.kn-tpl-rose-terracotta-v2` enforces `overflow-x: clip`.
- **Lazy Loading Below Fold:** `RoseV2OliveSprig` sets `priority` exclusively on the Opening cover (`priority={false}`, `loading="lazy"` on `Gallery` and `Closing`) and `RoseV2WatercolorRose` always renders with `loading="lazy"`.
- **Typography Impact:** Zero new Google Font downloads required at app shell level because `EB Garamond`, `Lora`, and `La Belle Aurore` were already registered via `next/font/google` in `app/layout.tsx`.
- **Portrait Crop Integrity:** Couple arches apply `object-cover object-top`; Gallery lead `16:9` and `4:5` notched tiles apply `object-cover object-[50%_20%]` so faces remain framed without forehead clipping.
- **Reduced Motion & Editor Parity:** Animations are wrapped cleanly with `useReducedMotion()` + `@media (prefers-reduced-motion: reduce)`, and skipped in `isEditorMode` for deterministic snapshot framing.
- **Touch & Contrast Hygiene:** All interactive buttons enforce `min-height: 44px`. Dark floating controls (`rose-floating-bar` & `rose-music-widget`) override CSS variables explicitly (`#4a1d14` background, `#fcf6ee` foreground) for crisp WCAG legibility over light paper surfaces.

---

## 5. Before / After Visual Comparison

| Dimension | Before (`rose-terracotta@1.0.0`) | After (`rose-terracotta@2.0.0`) |
|---|---|---|
| **Opening Architecture** | Generic centered photo/title overlay with full-width orange CTA bar | Framed Mediterranean cotton stationery card: travertine limewash surface, Roman arch doorway portrait (`courtyard-arch.jpg` fallback), curved olive-rose crescent overlapping arch shoulder, kiln terracotta CTA, mosaic tile bands (`14px`) top & bottom |
| **Typography Pairing** | Cormorant Garamond + DM Sans (shared with v1 templates) | **`EB Garamond`** display + **`Lora`** body + **`La Belle Aurore`** script ampersand (unique combination across all 15 templates) |
| **Surface Rhythm** | Repeating pale rose cards | Deliberate travertine limewash (`heritage-cotton-paper.jpg`) ↔ woven sand (`letter-linen-texture.webp`) ↔ kiln-fired terracotta (`#5c2419` / `#4a1d14`) alternation |
| **Ornamental Language** | Minimal hairline rules; studio blue-backdrop photo exposed in cover | Architectural arch masks (`.rt2-arch-mask`), arched date medallions in Events, `terracotta-tile.jpg` frieze transition, notched `.rt2-scallop-photo` gallery frames, inline stepped tile corners |
| **320×568 Compact Fold** | CTA spans edge-to-edge on tall full-bleed stack | Compact mobile arch (`104px`) keeps full cover title, date, guest greeting, and CTA comfortably inside `568px` (`btnBottom=517`, `scrollH=568/568`) |

### Screenshot Archive (`docs/template-renaissance/phase-2d/`)
- **Before (v1 baseline):** `before-v1-cover-1440.png`, `before-v1-cover-375.png`, `before-v1-body-1440.png`
- **After (v2 verified):**
  - `after-v2-cover-1440.png` (Desktop asymmetric loggia cover, mosaic bands, arch sprite overlap)
  - `after-v2-cover-320.png` (Ultra-compact 320×568 above-the-fold verification)
  - `after-v2-cover-375.png` (Mobile 375×812 stationery card composition)
  - `after-v2-couple-1440.png` (Desktop diptych with Roman arches & reused watercolor rose sprite)
  - `after-v2-events-1440.png` (Arched ceramic date tablets & full-bleed mosaic tile divider)
  - `after-v2-gallery-1440.png` (16:9 lead frame & notched corner gallery tiles with head-safe crop)
  - `after-v2-closing-1440.png` (Kiln terracotta closing hall with olive-rose crest & footer clearance)
  - `after-v2-body-375.png` (Mobile vertical couple arch stacking)

---

## 6. Verification Results

- **TypeScript (`npx tsc --noEmit`):** Passed with `0` errors.
- **Unit & Coexistence Suite (`npm test`):** Passed `41 / 41` files, `334 / 334` tests (including strict CSS scoping across all 15 templates, blank/long-text/special-char data resilience, zero segel copy leakage, photo-less `courtyard-arch.jpg` fallback, and `rose-terracotta@1.0.0` archived + `2.0.0` default coexistence).
- **Playwright Live Verification:**
  - `mobile-remediation.spec.ts` (`template rose-terracotta responsive audit`): **Passed** (`headerH=55`, `cover320(titleTop=298,btnBottom=517,scrollH=568/568)`, zero horizontal overflow across viewports, `consoleErrors=0`).
  - `templates-comprehensive.spec.ts` (`Rose Terracotta: zero overflow/clipping across 5 viewports & screenshots captured`): **Passed** (`12.8s`, 320/375/768/1024/1440 verified, zero DOM/CSS leakage).
  - Direct DOM/Asset Check on `/templates/rose-terracotta`: `10 / 10` images loaded (`brokenCount: 0`), `EB Garamond` and `Lora` verified active via `getComputedStyle`.
- **Production Build & Lint (`compile_applet` + `lint_applet`):** Executed alongside final verification gate.
- **Pending Live Environment Rollout:** `.env.local` is absent in this sandbox, so applying/syncing the `rose-terracotta` `2.0.0` default row to a live Supabase `template_versions` table remains pending for the deployment environment.
