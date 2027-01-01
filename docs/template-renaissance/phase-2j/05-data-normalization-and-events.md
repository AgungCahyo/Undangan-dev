# Phase 2J — J5: Data Normalization & Events Completeness

## 1. Canonical Normalization Boundary

`normalizeInvitationRuntimeData(doc, resolvedRenderMode)` (`src/templates/shared/normalization.ts`) is now invoked once per render boundary inside `DocumentRenderer.tsx` and propagated through `InvitationRuntimeContext.runtimeData`. It returns `containsSyntheticData: false`.

## 2. Removal of Synthetic Preview Event Fallback

Prior to Phase 2J, `useResolvedEvents` in `src/templates/shared/hooks.tsx` fabricated a hardcoded `"Akad Nikah & Resepsi"` event when `props.items === undefined` in preview mode. Phase 2J replaces that with:

```ts
return normalizeEventsList(props.items ?? []);
```

- Verified by `src/templates/phase2j-runtime.test.ts` (tests 0, 1, 2, 3, and 6 events deterministically; asserts `runtimeData.events.length === 0` and `runtimeData.containsSyntheticData === false` when empty; asserts `hooks.tsx` no longer contains `'title: "Akad Nikah & Resepsi"'`).

## 3. Duplicate React Key Fix

In `src/components/EventDetails.tsx:75`, `times.map((t, i) => <div key={`${t.label}-${i}`}>)` replaces `key={t.label}` to eliminate duplicate React key warnings when multiple schedule entries share the same label.

## 4. Noted Unused Legacy File

`src/templates/components/TemplateEventDetails.tsx` contains a separate legacy `useResolvedEvents` definition not used by any active template (`useResolvedEvents` from `shared/hooks.tsx` is imported by `classic-burgundy`, `minimal-ivory`, `the-garden`, `the-heritage`, `the-magazine`, `the-noir`, and `the-celebration`). Left untouched to avoid unrelated refactoring.
