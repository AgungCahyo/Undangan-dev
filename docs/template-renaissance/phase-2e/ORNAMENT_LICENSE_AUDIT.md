# Ornament & Asset License Audit — Phase 2E

Every third-party dependency, UI kit snippet pattern, vector source, typography asset, and raster artwork evaluated for `classic-signature@2.0.0` was audited for compatibility with **commercial multi-tenant SaaS hosting** (unrestricted paid subscription templates for KalaNikah couples and resellers without viral copyleft disclosure or fragile end-user attribution clauses).

---

## 1. Software & Component Kit License Compliance

| Dependency / Kit | Version / Source | License Type | Commercial Multi-Tenant SaaS Permitted? | Attribution / Restrictions | Clearance Status |
|---|---|---|---|---|---|
| **`gsap` + `@gsap/react`** (`DrawSVGPlugin`, `SplitText`, `ScrollTrigger`) | `gsap@3.15.1`, `@gsap/react@2.1.2` (npm) | **Standard GSAP "No-Charge" Commercial License** (all bonus plugins including `DrawSVG` & `SplitText` made free for commercial sites/apps under Webflow terms, excluding competing standalone animation/UI builder authoring tools) | **Yes** — KalaNikah renders wedding invitations (`end-user wedding SaaS templates`), not a competing code-free GSAP animation authoring suite | Retain copyright header notice inside bundled npm package (`node_modules/gsap`) — satisfied automatically by bundler | **APPROVED & INTEGRATED** |
| **React Bits Patterns** (`SplitText` composition pattern) | Open-source registry patterns | **MIT / Open Copy** | **Yes** | None beyond standard attribution inside internal module docstring | **APPROVED** (`CoutureSplitHeadline.tsx`) |
| **Magic UI Patterns** (`BlurFade`) | Open-source registry | **MIT License** | **Yes** | Author attribution comment preserved (`Adapted from Magic UI BlurFade (MIT)`) | **APPROVED** (`CoutureBlurFade.tsx`) |
| **Animate UI Patterns** (`Button` spring / `Copy` badge feedback) | Open-source registry | **MIT License** | **Yes** | Author attribution comment preserved (`Adapted from Animate UI (MIT)`) | **APPROVED** (`AnimatePlateButton.tsx`) |
| **Aceternity UI** | Proprietary website kit | **Custom Non-Redistribution License** (prohibits repackaging components into template marketplaces / SaaS builders competing as UI templates) | **No** without paid enterprise license | Blocked for direct extraction/copying | **BLOCKED & EXCLUDED** (Replaced by original CSS `AtelierMaskFrame.tsx`) |
| **`motion`** | `13.1.0` (already installed) | **MIT License** | **Yes** | Included in `package.json` | **APPROVED** |
| **`lucide-react`** | `1.31.0` (already installed) | **ISC License** | **Yes** | Included in `package.json` | **APPROVED** |

---

## 2. Fonts & Ornamental Artwork Provenance Audit

| Asset / Resource | Source / Provenance | License Status | Sanitization / Security Check | Final Verdict |
|---|---|---|---|---|
| **Bodoni Moda, Italiana, Source Serif 4** | Pre-bundled locally at build time via `next/font/google` in `app/layout.tsx` | **SIL Open Font License 1.1** | Self-hosted WOFF2 served directly from KalaNikah origin (no runtime Google CDN leaks) | **APPROVED** |
| **`cotton-vellum.webp` (`12 KB`) & `atelier-still.jpg` (`166 KB`)** | Bespoke assets generated cleanly for KalaNikah under `/public/images/templates/classic-signature-v2/` | **Full Commercial Ownership** (no third-party stock watermarks or photographer restrictions) | Verified stripped of executable scripts; static image formats only (`WebP`/`JPG`) | **APPROVED** |
| **Parametric Guilloché & Copperplate SVG Components** (`SignatureV2Motifs.tsx`) | 100% original TypeScript math & path definitions written cleanly inside repository | **100% Original / Internal IP** | Zero `<script>`, zero `onload`/`onerror`, zero `<foreignObject>`, zero external `<use href>` URLs (`SVG sanitization clean`) | **APPROVED** |
| **Iconify `game-icons:*`** | Evaluated during ornament survey | **CC-BY-3.0** (requires visible attribution per icon pack) | Not integrated | **REJECTED** |
| **Wikimedia Commons `CC-BY-SA-4.0` Flourishes** | Evaluated during ornament survey | **ShareAlike Copyleft** (incompatible with proprietary template catalog) | Not downloaded / not integrated | **REJECTED** |
| **LottieFiles Free Assets** | Evaluated during ornament survey | Mixed **Lottie Simple License** vs **CC-BY-4.0** per creator | Not downloaded / not integrated | **REJECTED** |
