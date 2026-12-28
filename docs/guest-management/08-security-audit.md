# 08 — Security & Integrity Findings Baseline

| Area | Current State | Risk / Action |
|---|---|---|
| Workspace isolation | `requireWorkspaceRole` enforced on dashboard APIs | Good; keep and mirror via shared domain |
| Edit-link tokens | 256-bit CSPRNG, SHA-256 hashed, expiry + revocation | Good; reuse and enforce granular per-endpoint scopes |
| Anti-leakage on `/share/edit/[token]` | Never returns points, pricing, orders, sibling invitations | Keep strictly enforced across all new delegated endpoints |
| Guest view counter (`POST /api/guest-view`) | Increments `view_count` even when `accessToken` is missing | **Fix**: require valid `accessToken` before incrementing verified open count |
| `guest_links` trigger (`011`) | Blocks `authenticated` from updating `phone` / `wa_message` | **Fix in migration 047**: permit workspace-authenticated edits gated by RLS, keep `anon` blocked |
| Slug collision on bulk add (`POST /guests`) | Silently overwrites existing guest `name` on slug match | **Fix**: generate collision-safe unique slugs for new duplicates; support explicit rename by `id` keeping `slug` & `access_token` immutable |
| CSV export formula injection | Basic guard in `escapeCSV.ts` (misses `\r` quoting) | **Fix**: full RFC-4180 + formula neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`) in shared `src/modules/guests/csv.ts` |
| Native dialogs | `InvitationOperationsPanel` already uses `ConfirmDialog` | Good; maintain zero `window.alert`/`confirm`/`prompt` |
