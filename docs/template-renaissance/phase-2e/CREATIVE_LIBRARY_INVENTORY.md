# Creative Library Inventory — KalaNikah Phase 2E (`classic-signature@2.0.0`)

**Template:** `classic-signature@2.0.0` ("The Art of Monogram")  
**Baseline Stack Audited:** `package.json` (Next.js `16.3.1`, React `19.2.8`, Tailwind CSS v4, `motion@^13.1.0`, `lucide-react@^1.31.0`, `next/font/google`) + `docs/template-renaissance/CREATIVE_TECHNOLOGY_INVENTORY.md` + Phase 2B–2D implementations.

---

## 1. Pre-Phase-2E Baseline Audit (Repository Evidence)

Prior audit reports explicitly flagged that KalaNikah's 15 existing templates used **only `motion/react` + `lucide-react` + scoped CSS + custom `.webp`/inline `<svg>`**, with **zero GSAP, Lottie, Iconify, React Icons, React Bits, Magic UI, Aceternity UI, or Animate UI code** in production. `CREATIVE_TECHNOLOGY_INVENTORY.md` had conservatively marked GSAP and Lottie "not installed yet," while noting SVG path drawing, typographic masking, and scroll depth were severely under-explored.

For **Phase 2E (`classic-signature@2.0.0`)**, we conducted a rigorous technical, artistic, bundle, SSR, and licensing evaluation across **10 candidate creative libraries**:

| # | Candidate Library / Ecosystem | Pre-2E Status | Evaluated Mechanism / Primitives | Commercial SaaS License | Phase 2E Outcome |
|---|---|---|---|---|---|
| 1 | **GSAP + `@gsap/react`** (`gsap@3.15.1`, `@gsap/react@2.1.2`) | Not installed | `useGSAP`, `DrawSVGPlugin`, `SplitText`, `ScrollTrigger`, `gsap.matchMedia()` | Standard GSAP "No-Charge" License (free since Webflow acquisition, incl. commercial multi-tenant SaaS templates when not competing with GSAP UI builders) | **NEWLY INTEGRATED** (`package.json`) |
| 2 | **React Bits** (Copy-and-adapt primitives) | Never used | `SplitText`, `BlurText`, `FadeContent`, `ScrollReveal`, `AnimatedContent`, `VariableProximity`, `TextType` | MIT / Free open-source copyable snippets (commercial permitted without restriction) | **COPIED AND ADAPTED** (`CoutureSplitHeadline.tsx` backed by GSAP `SplitText` + React `useGSAP`) |
| 3 | **Magic UI** (Copy-and-adapt primitives) | Never used | `BlurFade`, `TextAnimate`, Shimmer buttons, Border Beam | MIT License | **COPIED AND ADAPTED** (`CoutureBlurFade.tsx` using `motion/react`); SaaS cards/BorderBeam/Shimmer rejected |
| 4 | **Animate UI** (Copy-and-adapt primitives) | Never used | Spring hover/tap CTA plate, `Copy` ↔ `Check` badge micro-feedback | MIT License | **COPIED AND ADAPTED** (`AnimatePlateButton.tsx` & `AnimateCopyBadgeButton`) |
| 5 | **Aceternity UI** | Never used | `MaskContainer`, SVG Mask Reveal, Spotlight, Wobble/3D Cards | **Proprietary / Custom Aceternity License** prohibiting extraction/redistribution inside competing template/UI platforms | **LICENSE BLOCKED** (original `AtelierMaskFrame.tsx` built cleanly from scratch via pure CSS `clip-path` instead) |
| 6 | **Lottie React** (`lottie-react`) | Not installed | Vector seal/flourish JSON playback | MIT (player); per-asset LottieFiles licensing | **PROTOTYPED BUT REJECTED** (player + animation JSON overhead ~95 KB+; GSAP `DrawSVG` on inline parametric guilloché paths achieves sharper DPI & dynamic color/initials in ~11 KB) |
| 7 | **Iconify** (`@iconify/react` / SVG extraction) | Not installed | Flourish/dividers (`iconoven:fleur-de-lis`, `tabler:laurel-wreath`, `game-icons:*`) | Per-collection (`MIT` / `Apache-2.0` / `CC-BY-3.0`) | **PROTOTYPED BUT REJECTED / REDUNDANT** (24px UI strokes lack copperplate calligraphic taper; `Game Icons` CC-BY-3.0 adds attribution overhead; rejected in Prototype 2) |
| 8 | **React Icons** (`react-icons`) | Not installed | `Gi*`, `Fa*`, `Bi*` vintage/ornamental sets | Mixed per pack (`MIT`, `CC-BY-3.0`, `CC-BY-4.0`) | **REDUNDANT** (adds mega-bundle risk with no copperplate guilloché superiority over bespoke parametric SVG + `lucide-react`) |
| 9 | **Motion** (`motion@13.1.0`) | **ALREADY USED** | Cover curtain transitions, `AnimatePresence` Lightbox/Copy/Tabs, `CoutureBlurFade`, scroll reveals, `useReducedMotion` | MIT | **ALREADY USED** (coexists with clear boundaries: GSAP handles `DrawSVG` + `SplitText`, Motion handles layout transitions & micro-feedback) |
| 10 | **Lucide React** (`lucide-react@1.31.0`) | **ALREADY USED** | Functional UI controls (`MapPin`, `Calendar`, `ExternalLink`, `Copy`, `Check`, `Pin`, `Music`, `Volume2`, `VolumeX`, `Play`, `Pause`, `ChevronLeft/Right`, `Gamepad2`, `Camera`) | ISC | **ALREADY USED** (strictly confined to functional controls; zero ornamental misuse) |

---

## 2. Responsibility Boundary Architecture

Rather than layering conflicting animation engines on the same DOM nodes, `classic-signature@2.0.0` enforces strict boundaries:

1. **GSAP 3.15 (`useGSAP` + `DrawSVGPlugin` + `SplitText` + `ScrollTrigger`)** owns **vector stroke engraving** (parametric harmonic guilloché seal drawing) and **line-masked couture typography reveals** (`CoutureSplitHeadline`), scoped inside `gsap.matchMedia("(prefers-reduced-motion: no-preference)")`.
2. **`motion/react`** owns **component presence transitions** (`AnimatePresence` cover iris/curtain dismissal, copy badge icon flip, floating control spring feedback, modal lightbox, and `CoutureBlurFade` below-the-fold editorial fades).
3. **Pure CSS (`clip-path` + `@media`)** owns **editorial geometric framing** (`AtelierMaskFrame` octagonal chamfer, vertical medallion oval, tall architectural aperture, passe-partout bevels) with `0ms` first-paint guarantee and zero React hydration blocking.
4. **`lucide-react`** owns **functional interactive icons only** — never substituted as decorative flourishes or stationery crests.
