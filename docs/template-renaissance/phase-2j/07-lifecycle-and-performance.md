# Phase 2J — J7: Lifecycle Cleanup & Performance Hardening

## 1. Concrete Lifecycle Fixes

1. **`src/components/CatchTheLove.tsx`**:
   - Cancels the `requestAnimationFrame` loop (`cancelAnimationFrame(raf); raf = 0;`) when `document.hidden === true`.
   - Guards `draw()` inside `if (visibleRef.current)` so offscreen canvases do not burn GPU/CPU frames.
   - Tracks `stopped` flag and cleanly restarts RAF on `visibilitychange` when `!stopped && !raf && g.timeLeft > 0`.
2. **`src/components/invitation/DocumentRenderer.tsx`**:
   - Added `resizeCleanupRef` and unmount `useEffect` cleanup so dragging a section resize handle and unmounting mid-drag never leaks `window` `pointermove` / `pointerup` listeners.
3. **`src/templates/shared/hooks.tsx` (`useDigitalGiftController`)**:
   - Added `copyTimerRef` and `copyIdTimerRef` with unmount `clearTimeout` cleanup and overlap cancellation.
4. **`src/templates/shared/FloatingBarNav.tsx`**:
   - Restores focus to `triggerRef.current` when closing via `Escape` or close chevron button.
5. **`src/components/Wishes.tsx` & `useWishesController`**:
   - Added `wishesUnavailableByCapability` to `useEffect` dependency arrays and skipped fetching when capability is hidden/unavailable.

## 2. Memoization & Bundle Safety

- `resolveTemplateCapabilities()` and `normalizeInvitationRuntimeData()` are memoized once inside `DocumentRenderer` via `useMemo` rather than re-running in every child section component.
- `PhotoBoothModal` remains lazy-loaded (`dynamic(..., { ssr: false })`), keeping initial load camera calls at **0** across all 15 active templates.
