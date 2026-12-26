# 16 — Accessibility Audit

- **FloatingBar Nav (`FloatingBarNavButton`):** `aria-label` updates between open/close, `aria-expanded`, `aria-haspopup="dialog"`, `role="dialog"`, `aria-current="location"` on active section, `Escape` dismissal, outside-pointer dismissal, minimum `44px` tap targets on primary trigger and nav items.
- **Music Controls:** Play/pause `aria-pressed`, dynamic Indonesian `aria-label` with track title, mute button label, range slider `aria-label="Volume musik latar"`.
- **Keyboard Game Controls (`CatchTheLove.tsx`):** `ArrowLeft`/`A` and `ArrowRight`/`D` supported, reset cleanly on `visibilitychange` and stop/unmount.
- **Reduced Motion:** `scrollToInvitationTarget()` respects `prefers-reduced-motion: reduce`; `CatchTheLove` disables smooth scroll when `disableMotion`.
- **Open Issue:** Dev-mode React hydration warning under `reducedMotion: "reduce"` inside Opening `AnimatePresence` (does not break keyboard/focus behavior, tracked for Phase 2I cleanup).
