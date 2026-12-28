# 07 — Duplication & Legacy Coupling Audit

1. **Duplicate Guest Logic**:
   - Dashboard guest route (`app/api/dashboard/invitations/[id]/guests/route.ts`) embeds CRUD, normalization, schema fallback, and summary directly inside the route handler — making it impossible for `/api/share/edit/[token]/guests` to reuse without duplication.
2. **Duplicate CSV Logic**:
   - `src/components/admin/shared/escapeCSV.ts` only handles legacy admin CSV export and lacks `\r` quoting, semicolon support, and RFC-4180 CSV import parsing/validation.
3. **Duplicate WA Message Composition**:
   - `src/server/wa-compose.ts` serves legacy single-tenant `/api/admin/wa` with static `COUPLE_SHORT`. Multi-tenant invitations have no message template engine at all.
4. **Legacy Isolation Strategy**:
   - Keep `/admin` and `/api/admin/*` intact (backward-compatible) while building the new shared domain under `src/modules/guests/` so Personal, Reseller, and Reseller Client share **one** authoritative domain layer and **one** unified UI workspace.
