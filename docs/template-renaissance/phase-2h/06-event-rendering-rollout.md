# 06 — Event Rendering & Normalization Rollout

- **Integration point:** `normalizeEventsList()` from `src/templates/shared/normalization.ts` is now wired directly into `useResolvedEvents()` (`src/templates/shared/hooks.tsx`), which powers **all 15 active templates**.
- **Published safety:** When `props.items` is omitted in `published` or `editor` mode, `useResolvedEvents()` now returns `[]` instead of fabricating the sample `"Akad Nikah & Resepsi"` event. Explicit preview fixtures remain allowed only when `isPreview && !isEditorMode`.
- **Stress test coverage (`phase2h-rollout.test.ts`):** Verified `0`, `1`, `2`, `3`, `5`, and `10` events, duplicate IDs/titles, missing dates/times/locations/maps URLs, and long venue/title strings with deterministic ordering and zero mutation of source data.
- **Memoization:** Fallback array creation lives inside `useMemo` to prevent unnecessary re-renders or lint warnings.
