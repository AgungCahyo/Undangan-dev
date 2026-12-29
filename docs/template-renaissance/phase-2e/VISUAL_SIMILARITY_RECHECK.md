# Visual Similarity Recheck — Multi-Axis Comparison Audit

To verify that `classic-signature@2.0.0` achieves unmistakable structural identity independent of fonts, colors, or motion alone, all active/peer templates (`classic-signature@1.0.0`, `editorial-gold`, `the-atelier`, `the-magazine`, `the-noir`, `the-heritage`, `botanical-sage@2.0.0`, `balai-keraton@2.0.0`, `rose-terracotta@2.0.0`) were captured via `/e2e/template-compare` and evaluated across **7 structural stress modes**:

---

## 1. Visual Comparison Artifacts (`docs/template-renaissance/phase-2e/screenshots/`)

1. **Before vs. After (`1.0.0` vs. `2.0.0`):** [`screenshots/before-after-v1-vs-v2.png`](./screenshots/before-after-v1-vs-v2.png)
2. **Full-Color Cover Grid (9 Templates, `1280×800`):** [`screenshots/differentiation-full-color.png`](./screenshots/differentiation-full-color.png)
3. **Grayscale Contrast Audit:** [`screenshots/differentiation-grayscale.png`](./screenshots/differentiation-grayscale.png)
4. **Structural Silhouette & Wireframe Geometry:** [`screenshots/differentiation-silhouette.png`](./screenshots/differentiation-silhouette.png)
5. **Font-Neutral Test (`system-ui` forced globally):** [`screenshots/differentiation-font-neutral.png`](./screenshots/differentiation-font-neutral.png)
6. **Mobile Viewport Cover Comparison (`375×812`):** [`screenshots/differentiation-mobile-375.png`](./screenshots/differentiation-mobile-375.png)
7. **Full Body Desktop & Mobile Captures:** `v2-couple-events-1440.png`, `v2-story-gallery-1440.png`, `v2-gift-closing-1440.png`, `v2-body-desktop-1440.png`, `v2-body-tablet-768.png`, `v2-body-mobile-375.png`.

---

## 2. Stress-Test Findings

### A. Full-Color Comparison
`Classic Signature v2.0.0` breaks completely out of blue/peach stock photo full-bleed overlays (`v1`, `Editorial Gold`, `Balai Keraton v2`). Its obsidian-spine + warm ivory cotton folio + octagon-chamfered portrait frame immediately registers as couture print stationery.

### B. Grayscale Comparison (`filter: grayscale(100%)`)
Even stripped of champagne accents, the dark obsidian left binding rail (`#151311`), high-value cream vellum center folio (`#F7F1E6`), mid-tone chamfer mat (`#EFE6D5`), dark sealed CTA plaque, and crisp high-contrast couple portrait silhouette sustain a clear 4-step tonal hierarchy.

### C. Silhouette & Block Geometry Comparison
Inspecting `differentiation-silhouette.png` proves differentiation holds structurally:
- **Zero other templates** combine a narrow left vertical spine (`64px`) + top-right monumental monogram watermark (`ND`) + circular guilloché crest + asymmetric chamfered octal frame (`clip-path: polygon(...)`) on desktop.
- By contrast, `Editorial Gold` / `Balai Keraton v2` share a full-bleed center canvas silhouette (`Nadia & Dimas` bottom-left, seal button bottom-right), `The Heritage` sits in a symmetrical centered rectangle, and `Botanical Sage v2` / `The Noir` sit inside full dark frames.

### D. Font-Neutral Audit (`system-ui` Forced Globally)
With `Bodoni Moda`, `Italiana`, and `Source Serif 4` stripped away and replaced uniformly by `system-ui`, `Classic Signature v2.0.0` remains immediately recognizable in `differentiation-font-neutral.png` due to:
1. Asymmetric obsidian vertical index rail (`N · D`, vertical `14.02.2027` alignment),
2. Dedicated top-left engraved guilloché ring beside eyebrow & watermark box,
3. Hard horizontal border divider separating headline zone from guest address bar & full-width dark plaque CTA,
4. Separated chamfered right portrait panel (`MONOGRAM EDITION · NO. ND-02`).

### E. Body Wireframe & Mobile Differentiation
- **Couple:** Vertical asymmetric dossiers (`Photo Left | Drop-cap S + Bio Right` -> `S & D` rule -> `Bio Left | Photo Right`) vs 2-col equal side-by-side boxes.
- **Countdown & Events:** Dark obsidian plinth block anchoring `ACT I..N` programme rows vs light bordered event cards.
- **Mobile `375×812` Cover:** In `differentiation-mobile-375.png`, Classic Signature v2 places the guilloché crest + `"THE CELEBRATION OF"` + chamfered miniature portrait in a horizontal masthead header band above open editorial whitespace leading to staggered display names (`Nadia Larasati / & / Dimas Pratama`) and a bottom-anchored ink seal bar — visually distinct from every single stacked mobile template in the cohort.

### Similarity Assessment Verdict
Across all 7 inspection modes, `classic-signature@2.0.0` exhibits **low structural overlap (`<= 1.5 / 5`)** with every competing template, including `classic-signature@1.0.0`, `Editorial Gold`, `The Atelier`, `The Magazine`, `The Noir`, `The Heritage`, `Botanical Sage v2`, `Balai Keraton v2`, and `Rose Terracotta v2`.
