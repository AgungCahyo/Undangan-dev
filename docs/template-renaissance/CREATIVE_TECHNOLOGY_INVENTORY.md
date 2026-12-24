# KalaNikah Template Renaissance — Creative Technology Inventory

**Audit Date:** 2026-12-24  
**Source:** Verified `package.json`, `app/layout.tsx`, `src/templates/shared/motion-presets.tsx`, and AST/regex scan across all 15 template directories.

---

## 1. Current Creative Stack (No New Dependencies Added)

| Capability | Library / Technique Present | Adoption Across 15 Templates | Creative Impact Assessment |
|---|---|---|---|
| **Core Motion Engine** | `motion` v13.1.0 (`motion/react`) | Legacy: 6/7 heavy (`whileInView: 5–8`, `AnimatePresence: 3`).<br>New: 7/8 light (`1` import — opening/closing/light effects), `the-celebration`: `0` imports. | **Under-utilized.** Zero templates (`0/15`) use `useScroll` / `useTransform` scroll-linked depth, parallax, sticky reveals, or shared-element `layoutId` choreography! |
| **CSS Keyframes & Scroll Reveals** | Scoped `@keyframes` + `IntersectionObserver` | Heavily used in newer cohort (`the-noir`: 782 CSS lines, `the-celebration`: 655 CSS lines). | **High ROI.** Fast, zero-JS-heavy, cleanly frozen in `editor` mode via `buildTemplateStylesheet` (`types.ts:371–373`). |
| **Custom Raster Art / Textures** | Bespoke `.webp`/`.png`/`.jpg` in `public/images/templates/` (29 files) | Legacy: **0/7** (0 assets).<br>New: **7/8** (4–5 assets each; `the-magazine` deliberately 0). | **#1 highest-impact differentiator!** Tactile cotton paper, wax seals, majolica tiles, herbarium ferns, film grain, light leaks, and watercolor postcards transformed perceived value instantly. |
| **Inline Vector SVG Motifs** | Hand-authored `<svg>` components | 0–3 SVGs per template (`the-celebration`: 3; `the-riviera`/`the-letter`/`botanical-sage`: 2; others: 0–1). | Under-used for authentic geometric cultural patterns (batik parang, kawung, songket borders, woven frame corners, architectural arches). |
| **CSS `clip-path` & `mask-image`** | Native browser masking | Only **2/15 templates** (`the-letter`: 1, `the-atelier`: 1; `classic-signature` uses `clipPath` in JS iris animation). | Massively under-utilized! Enables torn-paper edges, postage stamp perforations, arch masks, scallop tickets, layered gallery cutouts, and cinematic letterbox transitions. |
| **Typography System** | 27 Google Fonts via `next/font/google` (`app/layout.tsx`) | Broad range: serif, display, grotesque, geometric, script, monospace. | **Rich palette, uneven restraint.** `IBM Plex Mono` used on 5/8 new templates; `Pinyon Script` reused on `CS` + `TH`; `Bodoni Moda` reused on `EG` + `TM`. **Missing:** zero calligraphic/display font specifically tuned for warm Nusantara/heritage dignity without feeling European Victorian. |
| **Icons** | `lucide-react` v1.31.0 | Used across UI chrome & templates. | Solid utility; should never substitute for bespoke brand ornament. |
| **Image Optimization** | `next/image` + `blur-placeholders.ts` | Used across templates with `shouldUseUnoptimizedImage` fallback. | Reliable — **0/15 templates** had broken images in Playwright sweeps. |
| **Asset Packaging / Export** | `jszip` v3.10.2 | Used in app exports (and usable for audit artifacts). | Ready in repo. |

---

## 2. Absent Technologies (Not Installed — Do NOT Add Without Strong Need)

| Technology | Present? | Recommendation |
|---|---|---|
| **GSAP / ScrollTrigger** | No | **Not needed** — `motion/react` v13 already ships `useScroll`, `useTransform`, `useSpring`, and `useInView`. |
| **Lenis / Smooth Scroll lib** | No | **Not needed** — native CSS + carefully scoped scroll choreography preserves mobile accessibility & Safari smoothness. |
| **Lottie / Rive** | No | **Optional future** for signature micro-animations (e.g., fluttering *gunungan* curtain or ribbon untie), not urgent. |
| **Three.js / WebGL / Shaders** | No | **Avoid for wedding templates** — heavy bundle, battery drain, poor mobile WebView reliability inside WhatsApp/Instagram in-app browsers (primary Indonesian guest channel!). |
| **Canvas Particles / Confetti** | No | Use lightweight CSS animations (like `the-celebration`) for low-end Android compatibility. |

---

## 3. What Actually Created Visual Breakthroughs vs False Differentiation

### What ACTUALLY Mattered (Verified in Grayscale + Silhouette + Font-Neutral Tests)
1. **Surface polarity contrast** (`the-noir` obsidian dark canvas, `the-atelier` cobalt quote banner, `the-celebration` vermilion quote banner).
2. **Macro cover composition** (`the-heritage` photo-less centered card, `the-letter` dual envelope + Polaroid collage).
3. **Bespoke tactile textures & illustrations** (cotton paper, linen, herbarium speckles, Amalfi watercolor postcard, 3D wax seal, majolica border strips).
4. **Structural border/shadow language** (`the-celebration` 2px black outlines + hard offset shadows; `the-magazine` strict Swiss hairline grids).
5. **Cohesive micro-copy voice** (`the-noir` Indonesian cinema copy; `the-celebration` playful English party copy).

### What Produced FALSE Differentiation
1. Swapping accent hex colors on identical wireframes (`rose-terracotta` vs `coastal-navy` vs `classic-burgundy`).
2. Changing display font only while preserving the same top eyebrow + left stack + right arch + 2-col events (`the-garden` vs `the-riviera`).
3. Adding `IBM Plex Mono` micro-labels (`FIG. 00`, `PLATE 00`, `CARTOLINA`) across wildly different genres — started creating a homogenized "KalaNikah designer stamp."
