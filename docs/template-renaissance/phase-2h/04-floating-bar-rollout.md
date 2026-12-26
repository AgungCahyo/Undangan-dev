# 04 — Floating Bar Rollout

- **Canonical source:** `src/templates/shared/navigation.ts` (`DEFAULT_FALLBACK_NAVIGATION`, `normalizeNavigationSections`, `buildInvitationNavigationRegistry`).
- **Consumers:** `InvitationShell.tsx` builds the section list; `FloatingBarNav.tsx` normalizes it and drives `useFloatingBarController` + `FloatingBarNavButton`.
- **Template coverage:** All **15/15 active templates** embed `FloatingBarNavButton` inside their own styled FloatingBar silhouette.
- **Browser proof:** Playwright verified **15/15 active templates** have `hasNav: true`, `navCount: 12`, `dupTargets: 0`, and zero horizontal overflow across `320x568` and `390x844` (plus `360x800`, `768x1024`, `1280x800`, `1440x900` on `classic-signature`).
- **Unit proof:** `phase2h-rollout.test.ts` verified full, partial, minimal/disabled, and explicitly gated game navigation scenarios.
- **Archived v1s:** Frozen by design (`floatingBar: false` in `TEMPLATE_FEATURE_CAPABILITIES`).
