# Mandatory Creative Library Prototype Comparison

Before authoring `classic-signature@2.0.0`, all **6 required technical/artistic prototypes** were built in isolation inside `/app/e2e/cs2-prototypes` (`src/components/e2e/Cs2PrototypesWorkbench.tsx`) and captured cleanly at desktop (`prototypes-1-to-6-desktop.png`).

---

## Prototype 1: Monogram Reveal (`GSAP DrawSVG` vs. `Motion pathLength`)

| Metric | Implementation A: `GsapMonogramEngraving` (Selected) | Implementation B: `MotionMonogramComparison` (Rejected) |
|---|---|---|
| **Technique** | `gsap` Timeline + `DrawSVGPlugin` (`stagger: 0.14`, `ease: "power2.inOut"`) + `ScrollTrigger` | `motion/react` `motion.circle` + `pathLength` Spring |
| **Visual Quality** | Traces outer harmonic guilloché wave -> inner phase-shifted wave -> primary `r=82` bezel -> inner rosette -> cardinal diamond compass points in sequenced engraving passes resembling an intaglio burin. | Simultaneous stroke growth across concentric circles; less rhythmic calligraphic hierarchy and awkward sequencing across asymmetric paths. |
| **Code Complexity** | Concise `useGSAP({ scope })` with automatic React 19 cleanup; trivial scroll replay (`triggerOnScroll`). | Requires manual multi-element `variants` propagation per ring. |
| **Bundle Impact** | Shared `gsap` + `DrawSVGPlugin` chunk (~28 KB gzipped total across monogram + typography). | `0 B` net new (`motion` already installed). |
| **Mobile & Accessibility** | Crisp sub-pixel SVG across `sm` (`96px`) -> `xl` (`240px`); `aria-label="Monogram S & D"`. | Equally crisp SVG rendering. |
| **Reduced-Motion & SSR** | Instant full SVG rendered on SSR; `gsap.matchMedia("(prefers-reduced-motion: no-preference)")` guarantees static engraved display if reduced motion requested. | `useReducedMotion()` respected. |
| **Selection Verdict** | **SELECTED** — Choreographed multi-pass burin engraving elevates "The Art of Monogram" above flat vector spinners. | **PROTOTYPED BUT REJECTED** for main crest. |

---

## Prototype 2: Engraved Ornament Drawing (`Custom Copperplate Hairline SVG` vs. `Iconify Glyph`)

| Metric | Implementation A: Custom Parametric Copperplate SVG (`SignatureV2Motifs.tsx`) (Selected) | Implementation B: Iconify 24px Glyph Sample (`iconoven:fleur-de-lis` / `tabler`) (Rejected) |
|---|---|---|
| **Visual Quality** | `0.55px–1.05px` tapering hairlines, beveled 45° miter corners (`SignatureV2EngravedCorners`), tapering lozenge dividers (`SignatureV2EngravedDivider`). Scales down delicately without chunky stroke bloat. | Constant `1.5px` UI-grid strokes tailored for 24px app toolbars; feels blunt and dashboard-like when scaled beside Bodoni Moda serifs. |
| **Token Binding** | Live `currentColor` + `tone="ink" \| "champagne" \| "ivory"` seamlessly adapts across cotton ivory and obsidian night bands. | Fixed icon geometry; mixes inconsistently with fine hairlines. |
| **Bundle & Maintenance** | Zero external runtime dependencies; ~3 KB inline TSX. | Adds icon runtime/lookup overhead without bespoke architectural fit. |
| **Selection Verdict** | **SELECTED** (`SignatureV2EngravedCorners`, `SignatureV2EngravedDivider`, `MonogramCornerBracket`). | **PROTOTYPED BUT REJECTED**. |

---

## Prototype 3: Typographic Cover Reveal (`React Bits SplitText + GSAP` vs. `Magic UI BlurFade`)

| Metric | Implementation A: `CoutureSplitHeadline` (`gsap/SplitText` `mask: "lines"`) (Selected for Cover) | Implementation B: `CoutureBlurFade` (`motion/react` BlurFade) (Selected for Editorial Body) |
|---|---|---|
| **First-Paint Safety (`0ms`)** | CRITICAL WIN: Unmasked SSR render; `SplitText` slices `lines` cleanly on client mount inside `matchMedia` without ever clipping headline text on SSR or reduced-motion browsers. | `BlurFade` fades from `opacity: 0, filter: blur(4px)` -> best reserved **below the fold** (`whileInView`) so cover LCP is never delayed. |
| **Artistic Character** | Masked vertical ascent out of crisp editorial baselines evokes ink embossing cleanly with zero blurry motion smear. | Soft atmospheric parchment settling ideal for Couple bios, Event acts, and Story chapters. |
| **Selection Verdict** | **SPLIT WIN** — `CoutureSplitHeadline` leads Cover typography; `CoutureBlurFade` handles body editorial plates. | — |

---

## Prototype 4: Editorial Image Masking (`AtelierMaskFrame` CSS `clip-path` vs. Static Framed Plate)

| Metric | Implementation A: `AtelierMaskFrame` (Pure CSS `clip-path` + optional Sheen) (Selected) | Implementation B: Rectangular Bordered Plate + Corner Bracket Overlay |
|---|---|---|
| **Visual Differentiation** | Chamfered octagonal corners (`polygon(16px 0, ...)`), tall elliptical arch aperture (`polygon(...)`), and oval cameo medallions create a bespoke couture album look distinct from `The Atelier` cobalt semicircle and `Rose Terracotta` Roman arch. | Feels structurally closer to `The Magazine` rectangular Swiss gallery cards. |
| **Performance & License** | Pure CSS `clip-path` (`0 B` external kit, completely avoids Aceternity UI proprietary redistribution restrictions). | Zero runtime cost. |
| **Face-Safe Framing** | Paired strictly with `object-cover object-top` / `object-[50%_20%]` so portrait heads are never clipped by octagonal chamfers. | Safe rectangular framing. |
| **Selection Verdict** | **SELECTED** across Cover folio, Couple dossiers, and Gallery plates. | Used cleanly as `rect-passepartout` secondary mask variant inside Gallery grid variety. |

---

## Prototype 5: Formal Event Programme (`Engraved Programme Ledger` vs. `2-Column Card Grid`)

| Metric | Implementation A: `Act I..N` Obsidian Programme Ledger (Selected) | Implementation B: Standard 2-Column Side-by-Side Event Cards (Rejected) |
|---|---|---|
| **Structural Differentiation** | Breaks KalaNikah's 11/15 template cliché (`2-col` cards). Renders a vertical obsidian stationery folio (`#171513`) with Roman act badges (`ACT I`, `ACT II`), split split-column date block (`12 · Minggu / September 2027`), hairline horizontal rules, and dynamic `N`-event scaling (works equally cleanly for `1`, `2`, `3`, or `6` events). | Nearly identical structurally to `Editorial Gold`, `classic-signature@1.0.0`, `The Heritage`, and `Botanical Sage v1`. |
| **Mobile Ergonomics** | Stacks effortlessly (`grid-cols-1 -> md:grid-cols-[180px_1fr_auto]`) with `44px+` map CTAs and zero cramped internal columns on `320px`. | Cards feel boxy and repetitive when stacked on mobile. |
| **Selection Verdict** | **SELECTED** (`cards` default ledger + `timeline` + `minimal` layout variants supported cleanly). | **REJECTED**. |

---

## Prototype 6: Animated Opening CTA (`AnimatePlateButton` Copperplate Plaque vs. `Static Wax Seal`)

| Metric | Implementation A: `AnimatePlateButton` (`N·D | KETUK SEGEL UNTUK MEMBUKA`) (Selected) | Implementation B: Round Floating Wax Seal Button (`v1`) (Rejected) |
|---|---|---|
| **Clarity & Accessibility** | Full `>= 46px` height couture obsidian plaque with inset hairline bevel, live initial divider (`S · D`), high WCAG contrast (`#f7f2e7` on `#171513`), crisp spring compression (`scale: 0.98`, `y: -1.5`), and unmistakable affordance on `320px–1440px`. | `v1`'s tiny round metallic wax seal forced long helper captions below it and often overlapped portraits or pushed below the `320x568` compact fold. |
| **Visual Capture Reference** | Documented live in [`screenshots/prototypes-1-to-6-desktop.png`](./screenshots/prototypes-1-to-6-desktop.png). | Preserved safely inside `classic-signature@1.0.0`. |
| **Selection Verdict** | **SELECTED** across Opening Cover, Story/Gift triggers, and adapted as `AnimateCopyBadgeButton` for `DigitalGift`. | Preserved strictly in `1.0.0`. |
