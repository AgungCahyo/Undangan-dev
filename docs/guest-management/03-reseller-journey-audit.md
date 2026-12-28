# 03 — Journey B: Reseller Managing Client Invitations

1. Reseller enters `/business/dashboard` (`BusinessDashboardClient`).
2. Sees client invitations table with actions: `Edit` (`/dashboard/[inv.id]`), `Tautan Isi Data` (modal calling `POST /api/business/edit-links`), `Terbitkan (1 Poin)` / `Aktifkan Ulang (1 Poin)`, `Lihat`.
3. Clicking `Edit` enters the exact same `InvitationWorkspaceClient` → `Tamu & RSVP` (`InvitationOperationsPanel` with `isResellerWorkspace=true`).
4. **Gaps Found**:
   - From `/business/dashboard`, there is no direct shortcut to open an invitation's `Tamu & Undangan` tab without going through the builder.
   - The `Tautan Isi Data` modal only exposes a single checkbox (`allowMedia: boolean` → `["content", "media"]`). Resellers **cannot delegate guest management, RSVP viewing, import/export, sharing, or message editing** to their client!
   - The edit-links history table only labels permissions as `"Teks & Foto"` or `"Teks"`.
   - Shares the same guest-management gaps as Journey A (no quick add, CSV import/export, message template, manual WA share, honest status separation, RSVP settings).
