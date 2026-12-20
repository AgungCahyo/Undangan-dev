# Migration Map — Legacy Single-Couple to Multi-Tenant Platform

This map traces every verified current file, component, route, database table, and static dependency to its target destination while preserving the Agung & Ayu production invitation at `/` and `/[guest]`.

---

## 1. Hardcoded Data & Config Migration

| Current Source | Current Consumers | Target Destination | Transition Strategy |
| --- | --- | --- | --- |
| `src/data/invitation.ts` | 25+ files across `app/`, `src/components/`, `src/context/`, `src/lib/`, `src/server/` | Seeded `InvitationDocumentV1` row for `is_legacy_root = true` invitation (`src/modules/documents/legacy-seed.ts` as fallback/seed only) | Introduce `<InvitationProvider document={doc}>` and convert consumers one section at a time to read from props/context instead of static import. |
| `src/data/couple.ts` | `Opening`, `Closing`, `DigitalGift`, `PhotoBoothModal`, `PhotoWall`, `RSVPManagement`, `calendar.ts`, `invitation-og.tsx`, `events.ts`, `wa-compose.ts` | `document.data.couple` (`shortLabel`, `monogram`, `partnerA`, `partnerB`) | Replace fragile `charAt(10)` and `split(" ")[2]` with explicit fields in `InvitationDocumentV1.data.couple`. Keep `couple.test.ts` green until legacy wrapper is retired. |
| `src/data/theme.ts` | `app/layout.tsx`, `useTheme.tsx`, `ThemeSwitcher.tsx`, `invitation-og.tsx` | `src/modules/rendering/theme-presets.ts` (keep all 28 palettes as platform presets!) + `document.theme` | Scope `[data-theme]` and theme rotation to the invitation shell, **not** global `ClientLayout`, so `/dashboard`, `/editor`, and `/platform-admin` keep consistent UI chrome. |
| `src/server/events.ts` | `/api/events`, `/api/rsvp`, `/calendar.ics` | `invitation_events` DB table + `src/modules/invitations/events-repo.ts` | Seed `akad-resepsi` and `ngunduh-mantu` rows for Agung & Ayu; keep `getVisibleEvents()` contract identical. |
| `src/lib/guest-category.ts` | `guest-access.ts`, `events.ts`, `GuestLinkGenerator.tsx`, `admin/guest-links/route.ts` | `guest_categories` DB table (`kudus`, `wonogiri` seeded for legacy tenant) | Keep `DEFAULT_GUEST_CATEGORY` fallback behavior for legacy routes while migrating new code to tenant-scoped `category_key`. |
| `src/data/blur-placeholders.ts` | `Opening`, `Couple`, `Gallery`, `ImageBreak` | `invitation_assets.blur_data_url` (generated on upload) | Resolve pre-existing missing `/images/tanpabg/*` asset discrepancy explicitly with owner before migrating Agung & Ayu media to Storage. |

---

## 2. Component Reuse Classification

### Reuse As-Is (Minimal/No Changes)
- `src/components/ui/*` (`CornerFrame`, `FloralAccent`, `Flourish`, `Ornament`, `SectionBackdrop`, `SectionHeader`, `WaxSeal`)
- `src/lib/motion.ts`, `src/lib/lrc-parser.ts`, `src/lib/countdown.ts`, `src/lib/event-date.ts`, `src/lib/errors.ts`, `src/lib/sleep.ts`
- `src/lib/phone.ts` (+ 13 tests), `src/lib/guest-input.ts` (+ 7 tests), `src/lib/rundown-input.ts` (+ 12 tests), `src/lib/guest-token.ts` (+ 4 tests)
- `src/components/admin/shared/*` (`StatCard`, `escapeCSV.ts` + 4 tests, `formatDate.ts`)
- `src/components/admin/guests/generate-plan.ts` (+ 8 tests), `guest-grouping.ts` (+ 9 tests), `Badge.tsx`, `Chip.tsx`
- `src/lib/photobooth/*` (`compose.ts`, `filter-engine.ts`, `filters-gl.ts`, `filters.ts`, `in-app-browser.ts`, `preview-pipeline.ts`)
- `src/hooks/useCamera.ts`, `src/hooks/useCameraDeepLink.ts`, `src/hooks/useSyncedLyrics.ts`
- `src/server/whatsapp.ts`, `src/server/http.ts`

### Refactor to Props / Tenant Context (High Reuse)
- **Invitation sections:** `Opening`, `Couple`, `Quote`, `EventDetails`, `Countdown`, `ImageBreak`, `Story`, `Gallery`, `RSVP`, `Wishes`, `CatchTheLove`, `DigitalGift`, `Closing`, `Footer`, `FloatingBar`, `LyricsRail`, `AutoScroll` → register inside `src/modules/rendering/registry.ts` as v1 section components accepting typed props + style tokens.
- **Music & Shell:** `MusicContext.tsx` → accept `audioSrc`, `lyricsSrc`, `autoplayOnOpen` props instead of importing `invitation.audio`. `InvitationShell.tsx` → become runtime wrapper for `DocumentRenderer`.
- **Photobooth:** `frames.ts` → accept configurable copy strings & locale (`id` | `en`) instead of hardcoded English copy. `PhotoBoothModal.tsx` & `PhotoWall.tsx` → accept `invitationId`, `coupleNames`, `displayDate`, `frameIds`, `storagePrefix`, and fix the `<img>` warning in `PhotoWall.tsx` when touched.
- **Mini-game:** `CatchTheLove.tsx` & `src/lib/catch-love.ts` → pass `invitationId` to `/api/game-scores`.
- **Admin modules:** `RSVPManagement`, `RSVPStats`, `RSVPTable`, `WishesManagement`, `PhotoManagement`, `RundownManagement`, `RundownComposer`, `RundownPreview` → scope by `invitationId` inside `/dashboard/[invitationId]/*`; replace hardcoded `"Ngunduh Mantu"` label in `RSVPTable.tsx` / `RSVPManagement.tsx` with dynamic event metadata.
- **`GuestLinkGenerator.tsx` (1,004 lines):** Decompose into smaller hooks/components (importer, filter bar, bulk action bar, WA composer, QR export dialog) when moving to `/dashboard/[invitationId]/guests`.
- **Server helpers:** `wa-compose.ts` → read couple names, site URL, and message template from invitation record. `calendar.ts` → generate `.ics` filename from `invitation.slug`. `invitation-og.tsx` → render from `InvitationDocumentV1` (colors, fonts, names, date).

### Retire / Replace (After Auth & Multi-Tenancy Cutover)
- `src/components/AdminAuth.tsx` (shared PIN UI) → Supabase Auth login + workspace guard.
- `src/lib/admin-fetch.ts` (`x-admin-pin` header) → cookie-authenticated fetch (same-origin SSR session).
- `src/server/admin-guard.ts` (shared PIN check) → `requireWorkspaceRole(invitationId, minRole)` & `requirePlatformAdmin()` helpers.
- `app/api/admin/calendar.ics/route.ts` → keep redirect/re-export for backward URL compatibility, or deprecate with telemetry.
- `NEXT_PUBLIC_ADMIN_PIN` env var → remove completely after auth cutover.

---

## 3. Route Migration Map

| Current Route | Status | Target Route / Behavior |
| --- | --- | --- |
| `/` | Preserved | Server component loads `is_legacy_root = true` published revision (falls back cleanly if DB unmigrated during transition) |
| `/[guest]` | Preserved | Loads legacy root invitation + resolves guest token **scoped to legacy `invitation_id`** |
| `/booth` | Preserved | Resolves legacy root invitation's photobooth; new tenants use `/i/[slug]/booth` |
| `/photowall` | Preserved | Resolves legacy root invitation's photowall; new tenants use `/i/[slug]/wall` |
| `/calendar.ics` | Preserved | Resolves legacy root invitation's events; new tenants use `/i/[slug]/calendar.ics` |
| `/admin` | Transition | Kept working behind legacy guard during Phase 1–2; in Phase 3 redirects authenticated owner to `/dashboard/[legacyInvitationId]` (optional feature-flagged cutover) |
| `/api/events`, `/api/rsvp`, `/api/photobooth/submit`, `/api/game-scores` | Preserved + Extended | Accept optional `invitationId` / `slug` parameter; default to `is_legacy_root` invitation when omitted so existing clients keep working 100% |
| `/api/admin/*` | Transition | Keep existing API contract during Phase 1–2; add `/api/studio/*` and `/api/platform/*` using Supabase Auth sessions |

---

## 4. Database Migration Sequence (Incremental, Non-Destructive)

Every migration must be idempotent (`IF NOT EXISTS`), backward compatible with live traffic, and accompanied by a rollback note.

1. **`001_003_baseline_docs`** *(documentation/verification only)*: Snapshot live schema of `wishes`, `rsvp_guests`, `guest_links`, `photobooth_photos`, and `record_guest_view()` into version control so fresh environments can bootstrap accurately.
2. **`016_core_tenancy_and_invitations.sql`**: Create `profiles`, `workspaces`, `workspace_members`, `invitations`, `invitation_revisions`, `invitation_events`, `guest_categories`, `invitation_assets`, `audit_logs`, plus helper SQL functions `is_workspace_member()`, `has_workspace_role()`, `is_platform_admin()`. Seed the Agung & Ayu workspace & `is_legacy_root = true` invitation (no breaking changes to existing tables).
3. **`017_add_invitation_id_nullable.sql`**: Add **nullable** `invitation_id uuid REFERENCES invitations(id)` to `guest_links`, `rsvp_guests`, `wishes`, `photobooth_photos`, `rundown_items`, `game_scores`, plus optional `guest_link_id` on `rsvp_guests`/`wishes`, `qr_token` + `checked_in_at` on `guest_links`, `category_key` on `guest_links`, and `event_id` / `group_label` on `rundown_items`.
4. **`018_backfill_legacy_invitation_id.sql`**: Populate `invitation_id` with Agung & Ayu's UUID on all existing rows; seed `invitation_events` (`akad-resepsi`, `ngunduh-mantu`) and `guest_categories` (`kudus`, `wonogiri`); create indexes on `(invitation_id, ...)` including composite indexes for Realtime & sorting.
5. **`019_enforce_not_null_and_scoped_uniques.sql`**: After deploying code that writes `invitation_id` on every insert, set `NOT NULL`, update `game_scores` PK to `(invitation_id, name_key)`, and replace global `guest_links.slug` uniqueness with `(invitation_id, slug)` (keeping global token uniqueness on `access_token`).
6. **`020_harden_rls_and_storage_policies.sql`**: Replace permissive legacy policies (`rsvp_guests` public SELECT, `guest_links` public SELECT/UPDATE/INSERT, conflicting `photobooth_photos` INSERT policies, global `authenticated` admin policies, duplicate `storage.objects` DELETE policies) with strict tenant-scoped RLS + Storage path prefix checks (`invitations/{invitation_id}/...`). Update `record_guest_view` RPC to require `invitation_id` (with a legacy overload for default root during transition).
7. **`021_templates_and_marketplace.sql`**: Create `templates`, `template_versions`, `packages`, `orders`, `order_events`, `entitlements`, `platform_settings`, and `whatsapp_jobs`.

---

## 5. Key Migration Dependencies & Blockers

- **Missing base schema (`001`–`003`) & RPC SQL:** Must dump live Supabase schema before writing migration `016` to avoid constraint/type mismatches (e.g. `bigint` vs `uuid` IDs on `wishes`, `rsvp_guests`, `guest_links`).
- **Missing `/images/tanpabg/*` files in repo:** Confirm whether production serves those files from elsewhere or should map to `public/images/*.jpg` before seeding the legacy `InvitationDocumentV1`.
- **Supabase Auth configuration:** Auth redirect URLs, email templates, and initial `platform_admin` user must be configured before retiring PIN auth.
- **Next.js `images.remotePatterns`:** Must allow Supabase Storage domain before rendering uploaded tenant assets with `next/image`.
