# 12 — Visual Regression Evidence

Screenshots captured with Playwright Chromium (`reducedMotion: "reduce"`, fonts awaited) under `docs/template-renaissance/phase-2h/screenshots/`:

- Cover & nav (`390x844`): `classic-signature`, `classic-burgundy`, `botanical-sage`, `rose-terracotta`, `the-noir`, `editorial-gold` (`*-390-cover.png`, `*-390-nav.png`).
- Small mobile (`320x568`) nav drawer: `classic-signature-320-nav.png`.
- Desktop (`1280x800`) nav drawer: `classic-signature-1280-nav.png`.
- Total verified screenshots on disk: **14 PNGs**.
- Persisted summary JSON on disk: `playwright-summary.json`.

## Summary Findings

- **15/15 active templates** passed `overflowX: false` at `390x844`.
- **8/8 Batch 1 templates** passed `overflow320: false` at `320x568`.
- **Viewport matrix (`classic-signature`):** `360x800`, `768x1024`, `1280x800`, `1440x900` all passed `overflowX: false`.
- **Asset defect confirmed visually:** `classic-burgundy` shows 404/400 for 3 missing `balai-keraton/` image files.
- **Pre-existing dev warning noted:** React hydration mismatch inside `AnimatePresence` / `useReducedMotion()` on the Opening cover when `reducedMotion: "reduce"` is active.
