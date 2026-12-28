# 02 — Journey A: Personal Invitation Owner

1. User enters `/dashboard` → opens an invitation `/dashboard/[invitationId]`.
2. Clicks `Tamu & RSVP` tab → renders `InvitationOperationsPanel` with sub-tabs `Tamu Undangan`, `Kehadiran (RSVP)`, `Ucapan & Doa`, `PhotoBooth & Wall`, `Rundown`, `Analitik`.
3. Fetches `GET /api/dashboard/invitations/[id]/guests` (role-checked via `requireWorkspaceRole`, paged beyond 1,000 rows, merges `guest_links` + `rsvp_guests`).
4. **Strengths**: Invitation-scoped, stable `access_token`, QR token support, delete confirmation via `ConfirmDialog`.
5. **Gaps Found**:
   - Only a bulk textarea exists — no quick single-guest form (name + optional expandable details + Save & Add Another), no CSV import/preview/validation, no formula-injection-safe CSV export.
   - `POST` silently overwrites `name` on slug collision (`deduped.set(slug, name)` and updates existing row).
   - `PATCH` and `DELETE` target `slug` instead of immutable `id`.
   - No `phone`, `companion_allowance`, `share_state` (`copied` / `marked_shared` / `not_shared`), or `attended_at` (actual check-in) surfaced.
   - No single invitation-message template editor (`{nama_tamu}`, `{nama_mempelai}`, `{tanggal_acara}`, `{link_undangan}`) or manual WhatsApp share button.
   - No draft vs published link status separation (users see live-looking links even when the invitation is still a draft).
   - No consolidated RSVP settings control (close RSVP, deadline note, allow changes, max guests per response).
   - Desktop renders spacious stacked cards instead of compact scannable rows; mobile edit is inline rather than clean slide-over/drawer.
