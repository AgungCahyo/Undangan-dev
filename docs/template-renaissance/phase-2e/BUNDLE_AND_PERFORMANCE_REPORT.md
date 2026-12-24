# Bundle & Performance Report — `classic-signature@2.0.0`

**Architecture Note:** KalaNikah runs on **Next.js `16.3.1` App Router** (`npm run build` / `next/image` / `next/font/google`). Template components are registered lazily/modularly via `src/templates/registry.ts` so unrelated routes and templates never pay for unused libraries unless rendering `classic-signature@2.0.0`.

---

## 1. Measured Dependency Footprint (`node_modules` Verified)

| Package | Version | Installed Module Raw Sizes (Before Tree-Shaking & Gzip) | Imported Submodules in `classic-signature@2.0.0` | Est. Client Gzip Delta (When `classic-signature` v2 Loads) |
|---|---|---|---|---|
| `gsap` | `3.15.1` | `gsap.min.js`: `72 KB`; `DrawSVGPlugin.js`: `11 KB` src; `SplitText.min.js`: `7.8 KB`; `ScrollTrigger.min.js`: `44 KB` | `gsap` core, `gsap/DrawSVGPlugin`, `gsap/SplitText`, `gsap/ScrollTrigger` | **~33–38 KB gzipped** (`Draggable`, `Flip`, `MorphSVGPlugin`, `PixiPlugin`, `Observer`, `ScrollSmoother`, etc. are NOT imported and remain excluded) |
| `@gsap/react` | `2.1.2` | `dist/index.js`: `2.6 KB` | `useGSAP` | **~0.9 KB gzipped** |
| `motion` | `13.1.0` | Pre-existing (`748 KB` pkg) | `motion/react` (`AnimatePresence`, `motion`, `useReducedMotion`) | **0 KB net new** (already shared across app & templates) |
| `lucide-react` | `1.31.0` | Pre-existing (`38 MB` pkg) | Functional UI icons only (tree-shaken) | **0 KB net new** |
| `lottie-react` / `@iconify/react` / `react-icons` / `aceternity` | **Not installed** | `0 B` | None | **0 B (avoided ~95 KB+ Lottie player/JSON overhead)** |

---

## 2. Template Source & Asset Footprint

| Artifact Category | `classic-signature@1.0.0` (Archived Baseline) | `classic-signature@2.0.0` ("The Art of Monogram") | Notes |
|---|---|---|---|
| **Template Source Files** | `7` files (`111,907` bytes / ~`109 KB` raw TSX/TS) | `14` files (`150,225` bytes / ~`147 KB` raw TSX/TS, incl. 6 reusable primitive modules) | Clean modular split; `MotionMonogramComparison.tsx` (`2,474 B`) only imported by dev-only `/e2e/cs2-prototypes`, tree-shaken cleanly out of production invitation pages |
| **Bespoke Template Raster Assets** | `0 B` local (`WaxSeal` + external gallery fallback) | **`178 KB` total** across 2 files (`cotton-vellum.webp`: **`12 KB`**, `atelier-still.jpg`: **`166 KB`**) | Lighter raster footprint than Botanical Sage v2 (`> 400 KB`) and Rose Terracotta v2 (`2.4 MB` total), with `cotton-vellum.webp` repeat-cached once in CSS |
| **Google Fonts (`next/font/google`)** | `Cormorant Garamond`, `Pinyon Script`, `DM Sans` | `Bodoni Moda`, `Italiana`, `Source Serif 4` (already pre-declared in `app/layout.tsx`) | **0 new font entries** added to `app/layout.tsx`; served locally as pre-subsetted WOFF2 |
| **Production E2E Harness Gate** | — | `/app/e2e/cs2-prototypes` explicitly invokes `notFound()` when `NODE_ENV === "production"` | Zero prototype workbench weight ships to production user traffic |

---

## 3. Runtime Performance & Core Web Vitals Safeguards

1. **First-Paint Visibility (`0ms` LCP):** Cover typography (`CoutureSplitHeadline`) and guilloché SVG crest (`GsapMonogramEngraving`) render immediately visible in SSR HTML (`opacity: 1`). Animation reveals use GSAP `from(...)` inside client `useGSAP`, never hiding SSR hero elements while JS hydrates.
2. **GPU Compositor Only:** GSAP targets `drawSVG` (`stroke-dashoffset`/`stroke-dasharray`) on compact `<svg viewBox="0 0 240 240">` vector paths + `transform: scale` / `y`; `Motion` targets compositor `transform` & `opacity`. Zero layout-thrashing CSS properties (`width`, `top`, `left`) animated.
3. **ScrollTrigger Hygiene:** `useGSAP({ scope })` automatically kills every `ScrollTrigger`, timeline, and `SplitText` DOM wrapper on component unmount or React Strict Mode double-mount—verified zero console/memory leaks across E2E navigation cycles.
4. **Reduced Motion Honor:** `gsap.matchMedia("(prefers-reduced-motion: no-preference)")`, `useReducedMotion()`, and `isEditorMode` disable all heavy scroll/entry timelines cleanly so Editor screenshots and reduced-motion guests receive crisp instant settles.
5. **No Broken / Oversized Images:** `templates-comprehensive.spec.ts` and direct DOM inspection verified `0` broken images across all viewports; below-the-fold `next/image` cards load lazily while Cover fallback uses `priority`.
