# Target State Architecture — Universal Digital Wedding Invitation Platform

**Architecture Style:** Modular Monolith  
**Core Stack:** Next.js App Router (TypeScript strict) + Tailwind CSS v4 + Motion + Supabase (PostgreSQL, Auth, Storage, Realtime)  
**Product Model:** Dual-track — Ready-made versioned templates **and** structured visual drag-and-drop invitation builder.

---

## 1. High-Level System Architecture

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                           Next.js Modular Monolith                         │
├──────────────────────┬──────────────────────────┬──────────────────────────┤
│   Public Runtime     │    Customer Studio       │     Platform Admin       │
│  /                   │  /app (dashboard)        │  /platform-admin         │
│  /[guest] (legacy)   │  /app/invitations/[id]   │  - templates & versions  │
│  /i/[slug]           │  /app/editor/[id]        │  - packages & orders     │
│  /i/[slug]/[guest]   │  /app/guests/[id]        │  - tenants & moderation  │
│  /i/[slug]/booth     │  /app/rsvp/[id]          │  - global settings       │
│  /i/[slug]/wall      │  /app/photos/[id]        │  - audit logs            │
├──────────────────────┴──────────────────────────┴──────────────────────────┤
│                        Domain Modules (src/modules/*)                      │
│  identity  | invitations | documents | templates | rendering | editor      │
│  guests    | rsvp        | wishes    | photobooth| rundown   | messaging   │
│  billing   | entitlements| analytics | media     | platform-admin          │
├────────────────────────────────────────────────────────────────────────────┤
│                   Shared Rendering Engine (Single Source)                  │
│  Document Schema v1 (Zod) -> Component Registry -> Responsive Renderer     │
│  (Used identically by Public Pages, OG Images, Template Previews & Editor) │
├────────────────────────────────────────────────────────────────────────────┤
│                        Supabase Backend (Multi-Tenant)                     │
│  PostgreSQL (RLS + tenant scoping) | Auth (SSR cookies) | Storage | RT     │
└────────────────────────────────────────────────────────────────────────────┘
```

### Routing Coexistence Strategy

- **Legacy production routes preserved untouched:** `/` and `/[guest]` (plus `/booth`, `/photowall`, `/calendar.ics`, `/admin` during transition) resolve to the pinned **default legacy invitation** (Agung & Ayu) via an environment-independent `is_legacy_root = true` DB flag (with graceful fallback to static seed snapshot if desired during cutover).
- **New canonical tenant routes:**
  - `/i/[slug]` — Public invitation page.
  - `/i/[slug]/[guest]` — Personalized guest link (`<encoded-slug>~<token>` or legacy `<slug>`).
  - `/i/[slug]/booth` — Scoped venue PhotoBooth QR entry.
  - `/i/[slug]/wall` — Scoped live Photo Wall (`robots: noindex`).
  - `/i/[slug]/calendar.ics` — Scoped dynamic calendar feed.
  - `/i/[slug]/opengraph-image` & `/i/[slug]/[guest]/opengraph-image` — Dynamic OG per tenant document.
  - Custom domains (Phase 5+): Middleware maps verified `Host` header to `invitations.custom_domain` → internal rewrite to `/i/[slug]`.
- **Authenticated workspaces:**
  - `/login`, `/signup`, `/auth/callback` — Supabase Auth (SSR cookie sessions via `@supabase/ssr`).
  - `/dashboard` — Customer account, invitations, billing/orders, usage limits.
  - `/dashboard/[invitationId]/*` — Guest links, RSVP, wishes, photobooth moderation, rundown, WA broadcast, QR check-in, analytics.
  - `/dashboard/[invitationId]/editor` — Structured visual drag-and-drop builder (isolated from global `<ThemeSwitcher />`).
  - `/platform-admin/*` — Template publishing, package management, order verification, tenant support, audit logs.

---

## 2. Multi-Tenant Data Architecture (PostgreSQL)

### 2.1 Tenancy & Identity

- **`profiles`**: `id uuid PK (= auth.users.id)`, `full_name`, `avatar_url`, `platform_role ('user' | 'platform_admin' | 'support')`, `created_at`, `updated_at`.
- **`workspaces`** *(optional team boundary, 1:1 personal workspace created on signup)*: `id uuid PK`, `owner_id uuid FK -> profiles`, `name`, `slug unique`, `created_at`.
- **`workspace_members`**: `workspace_id`, `user_id`, `role ('owner' | 'editor' | 'moderator' | 'viewer')`, PK `(workspace_id, user_id)`. Enables wedding planners, partners, and WO staff to collaborate safely.

### 2.2 Invitations & Versioning

- **`invitations`**:
  - `id uuid PK`
  - `workspace_id uuid FK -> workspaces`
  - `slug text unique` (URL segment for `/i/[slug]`)
  - `custom_domain text unique null`
  - `status text ('draft' | 'published' | 'archived' | 'suspended')`
  - `is_legacy_root boolean not null default false` (partial unique index `where is_legacy_root = true`)
  - `title text not null`
  - `event_timezone text not null default 'Asia/Jakarta'`
  - `primary_event_date date null`
  - `template_id uuid FK -> templates null`
  - `template_version_id uuid FK -> template_versions null`
  - `draft_revision_id uuid FK -> invitation_revisions null`
  - `published_revision_id uuid FK -> invitation_revisions null`
  - `published_at timestamptz null`
  - `expires_at timestamptz null`
  - `settings jsonb not null default '{}'` (module flags: photobooth enabled, auto-approve, wishes approval mode, catch-the-love enabled, theme rotation policy, WhatsApp defaults)
  - `created_at`, `updated_at`
- **`invitation_revisions`** (immutable snapshots for undo checkpoints, draft/publish separation, and rollback):
  - `id uuid PK`
  - `invitation_id uuid FK -> invitations`
  - `revision_number integer not null`
  - `schema_version integer not null` (starts at `1`)
  - `document jsonb not null` (validated `InvitationDocumentV1`)
  - `kind text ('autosave' | 'checkpoint' | 'published' | 'template_fork')`
  - `created_by uuid FK -> profiles null`
  - `created_at timestamptz not null default now()`
  - Unique `(invitation_id, revision_number)`

### 2.3 Domain Data (All Scoped by `invitation_id`)

- **`invitation_events`**: Replaces hardcoded `src/server/events.ts`!
  - `id uuid PK`, `invitation_id uuid FK`, `key text` (e.g. `akad-resepsi`, `ngunduh-mantu`), `title`, `event_type`, `date_iso date`, `day_name`, `time_label`, `end_time_label`, `venue`, `address`, `maps_url`, `is_main boolean`, `requires_rsvp boolean`, `allowed_category_keys text[]` (empty/null = public to all guests), `sort_order`, unique `(invitation_id, key)`.
- **`guest_categories`**: Replaces hardcoded `["kudus", "wonogiri"]`!
  - `id uuid PK`, `invitation_id uuid FK`, `key text`, `label text`, `is_default boolean`, unique `(invitation_id, key)`.
- **`guest_links`**: Existing table evolved with `invitation_id uuid FK`, `category_key text` (replacing global CHECK constraint via FK/validation), `qr_token text unique`, `checked_in_at timestamptz null`, `checked_in_by uuid null`, `max_guests integer null`. Unique `(invitation_id, slug)` (replacing global unique `slug` once multi-tenant).
- **`rsvp_guests`**: Existing table evolved with `invitation_id uuid FK`, `guest_link_id uuid FK null`, `event_responses jsonb`.
- **`wishes`**: Existing table evolved with `invitation_id uuid FK`, `guest_link_id uuid FK null`.
- **`photobooth_photos`**: Existing table evolved with `invitation_id uuid FK`, `storage_path` prefixed as `invitations/{invitation_id}/photos/{uuid}.jpg`.
- **`rundown_items`**: Existing table evolved with `invitation_id uuid FK`, `event_id uuid FK null` (replacing hardcoded `'groom' | 'bride'` limitation with flexible `group_label` / `side`).
- **`game_scores`**: Existing table evolved with `invitation_id uuid FK`, composite PK `(invitation_id, name_key)`.
- **`invitation_assets`**: `id uuid PK`, `invitation_id uuid FK null` (null for system template assets), `workspace_id uuid FK`, `storage_path`, `mime_type`, `byte_size`, `width`, `height`, `blur_data_url`, `alt_text`, `created_at`.
- **`app_settings`**: Kept for legacy compatibility; new per-tenant flags live in `invitations.settings`, and platform flags live in `platform_settings`.

### 2.4 Templates, Packages, Orders & Entitlements

- **`templates`**: `id uuid PK`, `slug unique`, `name`, `description`, `category` (e.g. `editorial`, `minimal`, `traditional`, `modern`), `tier ('free' | 'standard' | 'premium')`, `status ('draft' | 'published' | 'archived')`, `thumbnail_url`, `current_version_id uuid null`, `created_at`, `updated_at`.
- **`template_versions`**: `id uuid PK`, `template_id uuid FK`, `version integer`, `schema_version integer`, `document jsonb` (validated `InvitationDocumentV1`), `allowed_themes text[]`, `changelog`, `published_at`, unique `(template_id, version)`.
- **`packages`**: `id uuid PK`, `code unique`, `name`, `price_idr integer`, `billing_cycle ('one_time' | 'subscription')`, `entitlements jsonb` (e.g. `max_invitations`, `max_guests`, `custom_domain`, `photobooth`, `photowall`, `whatsapp_blast`, `remove_branding`, `premium_templates`, `max_storage_mb`), `is_active boolean`.
- **`orders`**: `id uuid PK`, `workspace_id uuid FK`, `invitation_id uuid FK null`, `package_id uuid FK`, `amount_idr integer`, `discount_idr integer default 0`, `status ('pending' | 'paid' | 'expired' | 'failed' | 'refunded')`, `payment_provider text` (e.g. Midtrans / Xendit / manual), `provider_ref text unique null`, `paid_at timestamptz null`, `metadata jsonb`, `created_at`.
- **`order_events`** (append-only webhook audit log): `id uuid PK`, `order_id uuid FK`, `provider_event_id unique`, `payload jsonb`, `received_at`.
- **`entitlements`**: Materialized per `workspace_id` / `invitation_id` from paid orders (never trusted from client state).
- **`whatsapp_jobs`** (replaces in-request loops for SaaS scale): `id uuid PK`, `invitation_id uuid FK`, `guest_link_id uuid FK`, `status ('queued' | 'sending' | 'sent' | 'failed')`, `attempts`, `scheduled_at`, `last_error`, `provider_message_id`.
- **`audit_logs`**: `id uuid PK`, `actor_user_id uuid`, `workspace_id uuid null`, `invitation_id uuid null`, `action text`, `target_type text`, `target_id text`, `diff jsonb`, `ip_hash text`, `created_at`.

---

## 3. Versioned Invitation Document Schema (`schemaVersion: 1`)

The document schema is the **single contract** between Templates, Visual Editor, Renderer, OG generator, and Published Snapshots. It must be validated with Zod (server + editor) before saving or publishing.

```ts
export interface InvitationDocumentV1 {
  schemaVersion: 1;
  meta: {
    title: string;
    description: string;
    ogImageAssetId?: string;
    locale: "id" | "en";
    timezone: string;
  };
  theme: {
    paletteId: string;            // references 28 existing ThemePalette presets or custom tokens
    customTokens?: Partial<ThemeTokenMap>;
    rotationEnabled: boolean;     // preserves existing auto-rotation as an opt-in
    rotationMinutes: number;
    rotationPaletteIds: string[];
    fonts: {
      display: string;            // allowlisted font ID
      body: string;
      script: string;
    };
    motionPreset: "editorial" | "gentle" | "none";
  };
  data: {
    couple: {
      partnerA: PersonProfile;    // groom / partner 1
      partnerB: PersonProfile;    // bride / partner 2
      displayOrder: "a-first" | "b-first";
      monogram?: string;          // explicit — eliminates fragile charAt(10) bug
      shortLabel: string;         // explicit — eliminates fragile split(" ")[2] bug
    };
    primaryDateISO: string;
    story: StoryItem[];
    gallery: GalleryItem[];
    quotes: QuoteItem[];
    gift: {
      note: string;
      methods: GiftMethod[];
    };
    audio?: {
      assetId?: string;
      src?: string;
      lyricsAssetId?: string;
      lyricsSrc?: string;
      autoplayOnOpen: boolean;
    };
    closing: {
      message: string;
      signature: string;
    };
    rsvp: {
      deadlineISO?: string;
      deadlineNote: string;
      maxGuestsPerRsvp: number;
      showGuestCount: boolean;
      waContactNumber?: string;
    };
    // Note: Restricted events (e.g., Ngunduh Mantu) NEVER live in the public document.
    // They are stored exclusively in `invitation_events` and merged server-side by token.
  };
  chrome: {
    opening: OpeningConfig;
    floatingBar: { enabled: boolean; autoScroll: boolean; themePicker: boolean };
    lyricsRail: { enabled: boolean };
    footer: { showMakerBranding: boolean; text?: string };
    modules: {
      photobooth: { enabled: boolean; frameIds: string[]; defaultFrameId: string };
      photowall: { enabled: boolean };
      catchTheLove: { enabled: boolean };
    };
  };
  rootOrder: string[];            // ordered section node IDs
  nodes: Record<string, DocumentNode>;
}

export interface DocumentNode {
  id: string;
  type: NodeType;                 // e.g. "section.hero", "section.couple", "section.events", "block.text"...
  variant: string;                // e.g. "editorial-centered", "arch-portrait", "timeline-minimal"
  visible: boolean;
  locked?: boolean;
  label?: string;                 // custom layer name in editor tree
  parentId?: string;
  children?: string[];            // structured container slots (never arbitrary x/y canvas)
  props: Record<string, unknown>; // validated per-type Zod schema
  bindings?: Record<string, string>; // e.g. { title: "data.couple.shortLabel" }
  style: {
    base: NodeStyleTokens;        // spacing, bg token, alignment, typography scale, border, radius
    tablet?: Partial<NodeStyleTokens>;
    mobile?: Partial<NodeStyleTokens>;
  };
}
```

### Schema Design Guarantees
1. **Strict separation of public vs. restricted data:** Private event addresses (`ngunduh-mantu`), guest tokens, phone numbers, and WA logs **never** enter `document` JSON.
2. **Normalized node map (`nodes` + `rootOrder`):** Fast O(1) selection/updates, clean JSON patches, trivial structural sharing for undo/redo history.
3. **Structured responsive overrides:** `base` (desktop), `tablet`, and `mobile` token overrides — never freeform pixel coordinates that break across mobile viewports.
4. **Migration pipeline:** `migrateDocument(doc)` upgrades `schemaVersion: N -> N+1` deterministically when evolving node schemas.
5. **Explicit bindings:** Avoids brittle string parsing (`charAt(10)`, `split(" ")[2]`).

---

## 4. Template Architecture

Templates are **data**, not forked codebases:
- A template defines a `template_versions.document` matching `InvitationDocumentV1`, default allowed theme palettes, preview sample data, and metadata (category, tier, thumbnail).
- **Selecting a template** forks `template_versions.document` into a new `invitation_revisions` row (`kind: 'template_fork'`). Subsequent template updates **never** mutate existing customer invitations (no silent breakage).
- **Template upgrades** (optional opt-in) preserve `document.data` bindings while swapping `nodes`, `rootOrder`, and `theme` presets.
- **Component Registry (`src/modules/rendering/registry.ts`):** Every `NodeType` registers:
  - `type`, `label`, `category` (`section` | `layout` | `content` | `interactive`)
  - `propsSchema` (Zod)
  - `defaultProps`, `defaultStyle`, `variants[]`
  - `inspectorSchema` (declarative field definitions for Properties Inspector)
  - `Component` (React component receiving resolved props, theme tokens, runtime mode, and invitation context)
  - `allowChildren` / `allowedParentTypes` / `capabilities` (e.g. `requiresModule: "photobooth"`)
  - `singleton` (e.g. `section.rsvp` or `section.opening` limit rules)

---

## 5. Visual Drag-and-Drop Editor Architecture

Structured website builder (Webflow / Framer-section hybrid, **not** a freeform Canva canvas). Seven strictly decoupled subsystems:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                             Editor Shell                                │
│  Top Bar: Invitation | Undo/Redo | Viewport | Save Status | Publish     │
├───────────────┬───────────────────────────────────┬─────────────────────┤
│ Left Panel    │           Canvas Viewport         │ Right Panel         │
│ - Layers Tree │   Iframe / Isolated Render Root   │ - Properties Insp.  │
│ - Add Section │   Desktop | Tablet | Mobile       │ - Content Bindings  │
│ - Templates   │   Selection Overlay + Drop Zones  │ - Style & Responsive│
│ - Theme/Audio │   Drag-and-Drop (@dnd-kit)        │ - Visibility Rules  │
└───────────────┴───────────────────────────────────┴─────────────────────┘
```

| Subsystem | Module | Responsibility |
| --- | --- | --- |
| 1. Document Store | `src/modules/editor/store.ts` | Holds `InvitationDocumentV1`, dirty state, revision pointer, pure immutable reducer actions (`INSERT_NODE`, `MOVE_NODE`, `UPDATE_PROPS`, `UPDATE_STYLE`, `DELETE_NODE`, `APPLY_TEMPLATE`). Zero React DOM or network logic. |
| 2. Canvas Renderer | `src/modules/rendering/DocumentRenderer.tsx` | Renders `InvitationDocumentV1` via Component Registry. Runs in `"public"` or `"editor"` mode inside an isolated viewport container (iframe strongly recommended so `@media` queries reflect real tablet/mobile widths and CSS doesn't bleed from editor chrome). |
| 3. Selection Engine | `src/modules/editor/selection.ts` | Tracks `selectedNodeId`, `hoveredNodeId`, multi-select (optional), drop target indicator (`before` / `after` / `inside`), keyboard navigation (`ArrowUp`/`Down`, `Escape`, `Delete`). |
| 4. Component Tree / Layers | `src/modules/editor/LayersPanel.tsx` | Displays `rootOrder` + nested `children`, drag-reorder via `@dnd-kit`, visibility toggle, lock toggle, rename, duplicate, delete. |
| 5. Properties Inspector | `src/modules/editor/InspectorPanel.tsx` | Dynamically renders controls from the selected node's `inspectorSchema` + data bindings picker + responsive style tabs (`Desktop`/`Tablet`/`Mobile`). |
| 6. History Engine | `src/modules/editor/history.ts` | Bounded past/present/future stack (e.g. 50 snapshots or JSON patches) with action coalescing for continuous inputs (typing, sliders) and `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z`. |
| 7. Persistence & Autosave | `src/modules/editor/autosave.ts` | Debounced save (e.g. 1.5s idle) to `PATCH /api/studio/invitations/[id]/draft` with optimistic concurrency (`expectedRevisionNumber`), conflict banner, retry backoff, and explicit **Publish** action creating an immutable `published` snapshot. |

### Draft vs. Published Semantics
- Guests **always** read `published_revision_id` (cached via Next.js tag `invitation:{slug}`, invalidated on publish).
- Customers edit `draft_revision_id` and preview via an auth-gated signed preview route (`/preview/[invitationId]`).
- Rollback = pointer swap to any previous `invitation_revisions` row + cache revalidation.
