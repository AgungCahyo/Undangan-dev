# 13 — Interaction Verification

| Interaction | Target(s) | Result |
|---|---|---|
| Open Cover (`[data-inv-cover] button`) | All 15 active templates | `PASS` |
| Open FloatingBar Nav Drawer | All 15 active templates | `PASS` (`navCount: 12`, `dupTargets: 0`) |
| Keyboard `Escape` dismisses drawer | Batch 1 (`390x844`) | `PASS` |
| Preview RSVP simulation guard | `classic-signature`, `the-noir` | `PASS` (`"preview_guard_shown"`) |
| Preview Wishes simulation guard | `classic-signature`, `the-noir` | `PASS` (`"preview_guard_shown"`) |
| Reduced-motion viewport check | All 15 active templates | `PASS` (no crash; pre-existing dev hydration warning logged) |
| Live DB RSVP/Wishes/PhotoWall submit | N/A | `NOT VERIFIED` (no `.env.local`) |
| Real device camera stream | N/A | `NOT VERIFIED` (headless sandbox has no physical camera; unmount track cleanup verified in `useCamera.ts`) |
