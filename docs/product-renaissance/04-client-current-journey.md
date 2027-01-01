# 04 — Client Current Journey

Flow traced from `app/share/edit/[token]/page.tsx` → `CustomerAssistedEditorClient.tsx` → `/api/share/edit/[token]/*`.

## Strengths Already Present
- Strict scope gating (`content`, `media`, `guests_read`, `guests_write`, `guests_delete`, `guests_import_export`, `guests_share`, `rsvp_read`, `message_edit`).
- Reuses `UnifiedGuestWorkspace` and `GuestMessagePanel` instead of duplicating guest logic.
- Excludes reseller points, billing, wholesale pricing, and publishing controls from clients.

## Current Friction Points
1. **Generic Administrative Title**: Header displays `"Formulir Data Undangan"` instead of a warm, reassuring client workspace identity (**Ruang Persiapan Undangan**).
2. **Boxed Uppercase Navigation Tabs**: Tab strip uses `uppercase tracking-[0.14em] text-xs border` buttons that feel utilitarian rather than welcoming.
3. **Missing Warmth on Status & Expiry Note**: Can present task guidance and expiry date more gently with clean unboxed metadata.

## Proposed Improvements
- Rename user-facing surface label to **Ruang Persiapan Undangan**.
- Switch tab navigation to clean editorial underline tabs with `min-h-[44px]` touch targets.
- Preserve 100% of scope checks and zero reseller-point exposure.
