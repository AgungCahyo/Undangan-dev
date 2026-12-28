# 04 — Journey C: Reseller Client Delegated Workspace (`/share/edit/[token]`)

1. Client receives a revocable, expirable URL `/share/edit/[token]` created by the reseller.
2. Server validates SHA-256 token hash via `resolveInvitationByEditToken` (`src/modules/reseller/supabase-reseller.ts`).
3. Renders `CustomerAssistedEditorClient`.
4. **Strengths**:
   - Cryptographically strong 256-bit base64url token, stored only as SHA-256 hash.
   - Supports expiry (`expiresAt`), revocation (`revokedAt`), and reseller/whitelabel branding without exposing KalaNikah reseller points, pricing, orders, or sibling invitations.
   - `noindex, nofollow` + `private, no-store` headers.
5. **Gaps Found (Critical)**:
   - `ALLOWED_EDIT_LINK_SCOPES` is locked to `["content", "media"]` both in TypeScript and in `supabase/migrations/027_reseller_system.sql` CHECK constraint.
   - **ZERO** guest management, RSVP viewing, message editing, import/export, or invitation sharing exists for delegated clients.
   - Clients must send spreadsheets back and forth over WhatsApp with resellers instead of managing their own guest list in the shared invitation-scoped workspace.
