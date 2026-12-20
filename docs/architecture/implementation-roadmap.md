# Implementation Roadmap — Multi-Tenant Invitation Platform

Each milestone is independently deliverable, tested, and deployable while keeping the Agung & Ayu production invitation at `/` and `/[guest]` fully operational.

**Dependency order:** Baseline & Auth/Security → Document Schema & Renderer → Multi-Tenant Backend & Studio → Template Engine → Visual Editor → Commercialization (Orders/Payments/Platform Admin) → Scale & Custom Domains.

---

## Pre-Phase 1 Prerequisites (User Inputs Needed)

1. Dump/export live Supabase schema (`wishes`, `rsvp_guests`, `guest_links`, `photobooth_photos`, `record_guest_view` RPC, and Storage bucket config) because base migrations `001`–`003` are not in the repo.
2. Clarify the missing `/images/tanpabg/*` assets referenced by `src/data/invitation.ts` (whether to map to `public/images/*.jpg` or supply original PNGs).
3. Approve Supabase Auth configuration (email/password + optional Google OAuth) and payment gateway choice (e.g., Midtrans / Xendit).

---

## Phase 1 — Foundation, Auth & Immediate Security Hardening

**Goal:** Eliminate critical RLS/auth blockers and establish multi-tenant database foundations without changing what guests see on `/` or `/[guest]`.

- Add Zod (minimal dependency justification: schema validation for documents, APIs, and payments).
- Reconstruct & version full baseline schema (`001`–`003` docs/SQL snapshot).
- Run migrations `016`–`020`:
  - Core tenancy tables (`profiles`, `workspaces`, `workspace_members`, `invitations`, `invitation_revisions`, `invitation_events`, `guest_categories`, `invitation_assets`, `audit_logs`).
  - Seed Agung & Ayu workspace and `is_legacy_root = true` invitation (including `akad-resepsi`, `ngunduh-mantu`, `kudus`, `wonogiri`).
  - Add & backfill `invitation_id` across all existing domain tables; enforce `NOT NULL` + tenant-scoped uniques.
  - **Immediately fix** `rsvp_guests`, `guest_links`, `wishes`, conflicting `photobooth_photos` INSERT policies, and global `authenticated` admin/storage policies.
- Wire Supabase Auth SSR (`@supabase/ssr`) with `/login`, `/signup`, `/auth/callback`, and `requireWorkspaceRole()` / `requirePlatformAdmin()` guards.
- Fix `POST /api/wishes` (move insert server-side) and `POST /api/photobooth/submit` (verify uploaded object + tenant prefix).
- Add Playwright + integration test skeleton covering legacy `/`, `/[guest]`, `/api/events`, `/api/rsvp`, and RLS cross-tenant isolation tests.

**Exit Criteria:** Existing Agung & Ayu invitation passes smoke & E2E tests unchanged; anon key cannot read `rsvp_guests`/`guest_links`/hidden `wishes`; two test users cannot read/write each other's rows or photos.

---

## Phase 2 — Document Schema v1 & Decoupled Rendering Engine

**Goal:** Make invitation rendering 100% data-driven via a stable, versioned `InvitationDocumentV1` schema before building any visual editor.

- Define `InvitationDocumentV1` + Zod schemas + migration harness in `src/modules/documents/`.
- Define Component Registry (`src/modules/rendering/registry.ts`) with declarative `inspectorSchema`, variants, and constraints.
- Refactor existing 12 sections + `Opening`, `Footer`, `FloatingBar`, `LyricsRail`, `MusicContext`, `PhotoBoothModal`, `PhotoWall`, `invitation-og.tsx`, and `calendar.ts` to read from props/context instead of static `src/data/invitation.ts`.
- Fix fragile hardcoded helpers (`Opening.tsx:33` `charAt(10)`, `couple.ts:15` `split(" ")[2]`, global `ThemeSwitcher` leaking onto non-invitation routes).
- Build `DocumentRenderer` (`mode: "public" | "editor"`).
- Seed Agung & Ayu's `InvitationDocumentV1` snapshot into `invitation_revisions` and switch `/` and `/[guest]` to render from `published_revision_id` (verified visually identical).
- Add new public multi-tenant routes: `/i/[slug]`, `/i/[slug]/[guest]`, `/i/[slug]/booth`, `/i/[slug]/wall`, `/i/[slug]/calendar.ics`, `/i/[slug]/opengraph-image`.

**Exit Criteria:** Zero invitation components import `src/data/invitation.ts` directly; `/` and `/i/agung-ayu` render identically; unit tests validate schema round-trips and registry lookups.

---

## Phase 3 — Customer Dashboard, Tenant Operations & Media Library

**Goal:** Turn the single-couple `/admin` tools into a multi-invitation SaaS dashboard for customers.

- Build `/dashboard` (list/create/duplicate/archive invitations, workspace switcher, usage overview).
- Build `/dashboard/[invitationId]/*` reusing existing admin modules scoped by `invitationId`:
  - **Guest Management:** Decompose `GuestLinkGenerator.tsx` (1,004 lines); add dynamic `guest_categories`, CSV import/export, and **per-guest QR code generation & check-in scanner**.
  - **Events Manager:** CRUD for `invitation_events` (replaces hardcoded `src/server/events.ts`) with category visibility rules.
  - **RSVP, Wishes, PhotoBooth/PhotoWall, Rundown:** Dynamic event labels (no hardcoded `"Ngunduh Mantu"`), pagination, search, tenant-scoped Realtime PhotoWall.
  - **Media Library:** Direct upload to `invitation-media` bucket with automatic `blur_data_url` generation, MIME/size checks, and `next.config.ts` `remotePatterns`.
  - **Settings:** Slug, timezone, theme/rotation settings, module toggles (`photobooth`, `photowall`, `catchTheLove`, `autoApprove`), WhatsApp sender config.
- Move WhatsApp broadcasts to background `whatsapp_jobs` queue to eliminate 60s serverless timeouts.
- Retire shared PIN auth and `NEXT_PUBLIC_ADMIN_PIN`.

**Exit Criteria:** Two customer accounts independently create invitations, manage guests/events/RSVPs/photos/rundowns, scan QR check-in codes, and run PhotoBooth/PhotoWall with zero cross-tenant leakage.

---

## Phase 4 — Versioned Template System

**Goal:** Launch the ready-made templates track using the exact same `InvitationDocumentV1` + `DocumentRenderer`.

- Migration `021_templates_and_marketplace.sql` (`templates`, `template_versions`).
- Create 4–6 curated launch templates (e.g., Editorial Gold — seeded from Agung & Ayu style, Minimal Ivory, Modern Arch, Botanical Sage, Dark Luxe, Traditional Classic) with multiple section variants and preview sample data.
- Build public Template Gallery (`/templates`, `/templates/[slug]`) with live interactive desktop/mobile preview using `DocumentRenderer`.
- Implement **Use Template** flow (forks `template_versions.document` into a new invitation's `draft_revision_id` without coupling to future template edits).
- Build draft/publish workflow with revision history and one-click rollback.

**Exit Criteria:** New customer selects a template, fills basic couple/event details in a guided form, previews draft, and publishes a live `/i/[slug]` invitation in under 5 minutes.

---

## Phase 5 — Visual Drag-and-Drop Editor

**Goal:** Deliver the structured website builder on top of the proven `InvitationDocumentV1` contract.

- Add `@dnd-kit/core` + `@dnd-kit/sortable` (lightweight, accessible DnD).
- Implement the 7 separated subsystems in `src/modules/editor/`:
  1. Immutable **Document Store** (normalized `nodes` + `rootOrder`)
  2. Isolated **Canvas Renderer** (iframe preview at Desktop `1280px` / Tablet `768px` / Mobile `390px` so media queries and container styles are true-to-life)
  3. **Selection Engine** (hover/select overlays, drop zones, keyboard nav)
  4. **Component Tree / Layers Panel** (drag reorder, visibility, lock, duplicate, delete, rename)
  5. **Properties Inspector** (schema-driven controls, data bindings, responsive style overrides)
  6. **History Engine** (50-step undo/redo with coalescing for typing/sliders)
  7. **Persistence & Autosave** (debounced save, optimistic concurrency revision check, retry backoff, conflict resolution, explicit Publish action)
- Add Playwright E2E tests covering drag-reorder, prop edit, undo/redo, autosave reload persistence, viewport switching, and draft/publish isolation.

**Exit Criteria:** Edits in draft never appear on the live published URL until **Publish** is clicked; undo/redo, autosave, and responsive overrides work reliably on all registered section types.

---

## Phase 6 — Commercialization, Billing & Platform Administration

**Goal:** Enable revenue collection, entitlements enforcement, and platform operations.

- Implement `packages`, `orders`, `order_events`, and `entitlements` (free trial/draft, Standard, Premium, Add-ons like PhotoBooth/WA Blast/Custom Domain).
- Integrate chosen payment gateway (webhook HMAC verification, idempotency, transactional entitlement grant, invoice/receipt UI).
- Enforce entitlements **server-side** on publish, guest count, storage quota, PhotoBooth, PhotoWall, WhatsApp blast, premium templates, and custom domains.
- Build `/platform-admin/*`:
  - Template Studio (author/publish/version templates using the same Visual Editor!)
  - Package & pricing management
  - Orders & manual payment verification/refunds
  - Tenant management (search, suspend, quota override, audited support view)
  - Content moderation queue & global audit logs
- Implement optional custom domains mapping via Next.js middleware + automated domain verification.

**Exit Criteria:** End-to-end paid checkout unlocks entitlements reliably via idempotent webhook; unentitled accounts cannot publish premium features via direct API calls.

---

## Phase 7 — Production Polish, Observability & Scale

- Rate limiting across all public write endpoints & guest lookups.
- CSP and hardened HTTP security headers.
- Structured error tracking, slow-query indexes, and storage cleanup cron for abandoned uploads/expired invitations.
- Analytics dashboard per invitation (views, unique guests, RSVP conversion, wish count, photobooth captures).
- Performance audit (LCP/CLS on mobile 3G/4G networks, dynamic font loading, asset optimization).
- Optional i18n expansion (Indonesian & English UI/copy per invitation locale).

---

## Recommended First Implementation Milestone (Milestone 1A)

Start with **Phase 1A: Baseline Schema Lock + Safe Security Hardening + Tenancy Foundation**, specifically:
1. Capture live Supabase schema snapshot (`001`–`003` equivalent) and resolve the `/images/tanpabg/*` asset status.
2. Add `016`–`018` migrations (additive only — zero breakage to live `/`, `/[guest]`, or `/admin`) and fix the critical `authenticated` PhotoBooth/Storage policies **before** enabling signup.
3. Wire Playwright smoke tests for `/`, `/[guest]`, `/api/events`, and `/api/rsvp` as our safety net for all subsequent phases.

This gives the highest risk reduction per hour while keeping the production invitation 100% intact.
