# 09 — Performance & Accessibility Audit

## Performance Observations (Code-Level)
- **Code Splitting**: `InvitationWorkspaceClient.tsx` dynamically imports `DocumentRenderer`, `InvitationOperationsPanel`, and `MediaLibraryPanel`. `InvitationBuilder.tsx` dynamically imports `DocumentRenderer` and `PhotoEditorModal`. `BusinessDashboardClient.tsx` dynamically imports `ResellerPointsPanel`.
- **Render Deferral**: `InvitationBuilder.tsx` uses `useDeferredValue(doc)` for the side preview so typing in forms doesn't lag the live preview frame.
- **Image Loading**: Gallery thumbnails and preview images use `loading="lazy"` + `decoding="async"` + `resolvePreviewImageUrl`, while hero images use `fetchPriority="high"`.
- **Font Loading**: `app/layout.tsx` loads Cormorant Garamond and DM Sans preloaded, while template-specific fonts set `preload: false`. Note: 27 Google Fonts are still imported at the root layout level to support all 19 templates; documenting this as a future template-route font optimization target rather than risking template regressions.
- **Honest Note**: No Lighthouse/runtime Web Vitals measurements were executed in this environment; no numeric speedup claims are made.

## Accessibility Observations
- `prefers-reduced-motion: reduce` respected in `app/globals.css`.
- Visible `:focus-visible` outline (`2px solid var(--accent)`) defined globally.
- `text-wrap: balance` applied to all `h1`–`h6`.
- `ModalDialog` implements focus trapping, Escape handling, body scroll lock, and focus restoration.
- `StatusText` pairs color with icons and explicit text labels (never hue-only).
- **Issues to Fix**:
  - `.eyebrow` (`10px`) and scattered `text-[10px]` labels fall below comfortable readable sizes.
  - `var(--text-tertiary)` (`#8b7f76`) on `#faf8f3` has borderline contrast (~3.6:1) for small metadata text — darkening slightly to `#6f645b` (~5.4:1) ensures WCAG AA 4.5:1 compliance!
  - `var(--accent)` (`#b89a72`) used as small text on ivory/white has low contrast (~2.5:1) — adding `--accent-text: #8a6d45` (~4.5:1+) for accent text links/labels keeps the warm gold look while passing WCAG AA contrast!
