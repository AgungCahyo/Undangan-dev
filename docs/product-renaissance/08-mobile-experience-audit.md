# 08 — Mobile Experience Audit

Evaluated across Tailwind breakpoints and touch-target sizing in component source code (320px–1024px+):

## Existing Mobile Strengths
- `PublicHeader.tsx` provides a collapsible mobile drawer with Escape handling and `min-h-[44px]` links.
- `InvitationBuilder.tsx` has a compact mobile stepper with progress bar and expandable 2-column stage grid, plus modal preview trigger on `<xl`.
- `ModalDialog` in `primitives.tsx` renders as a bottom sheet on mobile (`items-end sm:items-center`) with `env(safe-area-inset-bottom)` padding and `overscroll-contain`.
- Input boxes (`input-box`, `input-editorial`) use `1rem` font size below `640px` to prevent iOS Safari auto-zoom.
- `WorkspaceHeader.tsx` wraps navigation into a horizontal scrollable row on mobile with `snap-x`.

## Mobile Friction Points to Improve
- `.eyebrow` at `10px` on mobile (`<768px`) is too small to read comfortably.
- `WorkspaceHeader.tsx` keeps a two-row sticky header on mobile that is slightly tall; keeping padding tight (`py-2`, `min-h-[40px]`) respects the 15% mobile sticky budget.
- `CustomerAssistedEditorClient.tsx` uses bordered uppercase pill buttons that crowd horizontally on 320px–390px screens; switching to clean underline tabs improves scannability and thumb reach.
- `InvitationBuilder.tsx` header back/actions remain comfortable, and lightening its surface to ivory makes mobile editing feel much calmer and less cramped.
