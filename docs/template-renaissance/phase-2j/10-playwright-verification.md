# Phase 2J — J10: Fresh Playwright Verification

## 1. Execution Details

- Script: `scripts/phase2j-playwright-verify.mjs`
- Target: `http://127.0.0.1:3000` (live Next.js 16.3.1 dev server)
- Browser: `/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell`
- Exit code: **0**
- Evidence directory: `docs/template-renaissance/phase-2j/evidence/`
- Artifacts: **50 fresh PNG screenshots** (45 mobile cover/content/nav across 15 active templates + 5 deep-check screenshots) + `results.json`.

## 2. Active Template Matrix (15/15 Captured)

- **HTTP status**: 200 (cover) / 200 (content) on **15/15** templates.
- **Horizontal overflow**: `0px` on **15/15** templates.
- **Navigation drawer**: **11 items** on **15/15** templates (`image_break` excluded by design).
- **Duplicate nav targets**: `0` on **15/15**.
- **Missing nav target IDs**: `0` on **15/15**.
- **Broken `<img>` elements**: `0` on **15/15**.
- **Hydration warnings**: `0` on **15/15**.
- **Page errors**: `0` on **15/15**.
- **Camera `getUserMedia` calls on load**: `0` on **15/15**.
- **`Escape` closes drawer & restores focus to trigger**: **15/15** (`true/true`).
- **Selector caveat (`overlay`)**: Our script flagged `overlay: true` on all 15 because its selector matched the empty `<nextjs-portal>` dev indicator badge. Visually inspecting `botanical-sage-content-mobile.png` and `editorial-gold-nav-mobile.png` confirmed zero Next.js build-error dialogs (only the small bottom-left `N` dev badge).

## 3. Console & Asset Errors (Failed Requests)

- **13/15 active templates**: `0` console errors and `0` failed HTTP requests.
- **2/15 active templates** had HTTP 404s for absent CSS texture files in this workspace snapshot:
  - `classic-burgundy` (3× 404): `/images/templates/balai-keraton/silk-burgundy.jpg` (×2), `/images/templates/balai-keraton/bone-paper.jpg` (×1).
  - `classic-signature` (2× 404): `/images/templates/classic-signature-v2/cotton-vellum.webp` (×2).

## 4. Deep Checks (7/7 Passed)

| Check | Template / Scope | Result | Key Evidence |
|---|---|---|---|
| `editor-no-audio` | `editorial-gold` (`mode=editor`) | `PASS` | `audioCount: 0`, `pageErrors: []` |
| `viewport-320x640` | `the-noir` | `PASS` | `overflowPx: 0` |
| `viewport-768x1024` | `the-heritage` | `PASS` | `overflowPx: 0` |
| `viewport-1024x768` | `the-magazine` | `PASS` | `overflowPx: 0` |
| `viewport-1440x900` | `botanical-sage` | `PASS` | `overflowPx: 0` |
| `preview-rsvp-wishes-no-write` | `editorial-gold` (`mode=preview`) | `PASS` | `mutatingRequests: []`, RSVP & Wishes show `preview-notice-visible` |
| `reduced-motion` | `rose-terracotta` | `PASS` | `overflowPx: 0`, `errorCount: 0` |
