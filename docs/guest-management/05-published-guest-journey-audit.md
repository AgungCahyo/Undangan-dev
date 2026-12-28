# 05 — Journey D: Guest Identity, Links, Sharing & RSVP

1. Published invitation URL formats:
   - Personal verified link: `/i/[slug]/<encoded-name>~<16-hex-access-token>`
   - Legacy bare link: `/i/[slug]/<encoded-name>` (renders invitation name; NOT verified identity for restricted events)
   - Generic invitation link: `/i/[slug]`
2. `GET /api/guest-profile` strictly requires `slug` + `access_token` + `invitation_id` scope and strips sensitive columns (`access_token`, `phone`, `wa_*`, `category`, `side`, `qr_token`).
3. `POST /api/rsvp`:
   - Resolves invitation scope first, verifies `<slug>~<token>`, stores `guest_link_id`, updates existing RSVP row on repeat submission.
   - **Gaps**:
     - Does not enforce invitation-level RSVP settings (`closed`, `deadline`, `allowChanges`, `maxGuestsPerResponse`).
     - Does not enforce per-guest `companion_allowance` if configured.
4. `POST /api/guest-view`:
   - **Security/Integrity Gap**: Lines 52–66 still increment `view_count` even when `accessToken` is omitted, enabling unverified open-count pollution via slug guessing.
5. `src/server/wa-compose.ts` is hardcoded to legacy single-tenant `COUPLE_SHORT` / `events.ts`, not usable for multi-tenant invitations.
