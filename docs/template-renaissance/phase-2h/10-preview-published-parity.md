# 10 — Preview & Published Parity

## Parity Verified (`phase2h-rollout.test.ts` + Live Playwright)

- **Content parity:** Rendering identical `InvitationDocumentV1` documents across `renderMode="preview"` and `renderMode="published"` via `DocumentRenderer` produced all required canonical section anchors (`#quote`, `#couple`, `#countdown`, `#events`, `#image-break`, `#story`, `#gallery`, `#rsvp`, `#wishes`, `#gift`, `#closing`) and `data-kn-floating-nav-trigger` across all 6 representative templates (`classic-signature`, `classic-burgundy`, `botanical-sage`, `rose-terracotta`, `the-noir`, `editorial-gold`).
- **Intentional mode differences (preserved):**
  - Preview simulates RSVP/Wishes/Game saves with Indonesian notices (`Mode pratinjau — ...`) and zero backend writes.
  - Published mode uses real services and enforces custom-domain tenant isolation (`app/i/[slug]/page.tsx`).
  - Published mode never fabricates sample events when `props.items` is omitted (`useResolvedEvents()`).
  - Editor mode disables audio, camera, PhotoBooth modal, leaderboard fetches, RSVP/Wishes persistence, and gameplay start.
- **No duplicate providers:** Single `MusicProvider` wraps the shell in `InvitationShell.tsx`.
