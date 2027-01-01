# 02 — Visual & Design System Audit (Phase P0)

This audit evaluates the current platform shell against the **Editorial Romance** working direction: warm, composed, editorial, strong typographic hierarchy, meaningful photography, and distinct audience surfaces — without altering invitation templates themselves.

---

## 1. Typography & Font Loading (`app/layout.tsx`)

- **Finding**: `app/layout.tsx` configures **27 `next/font/google` font definitions** (lines 36 onward: `Cormorant_Garamond`, `DM_Sans`, `Playfair_Display`, `Cinzel`, `Plus_Jakarta_Sans`, and 22 additional template fonts) and attaches them at the root HTML layout.
- **Impact**: Every marketing, auth, personal dashboard, reseller, and admin page carries CSS variable declarations for fonts that are only needed inside specific invitation templates (`/i/[slug]` and `/templates/[slug]`).
- **Recommendation (for P2)**: Keep `Cormorant Garamond` and `DM Sans` (or the finalized P1 editorial pairing) at the root platform shell, and investigate scoping the remaining 25 template fonts to invitation/preview route layouts without regressing template parity.

---

## 2. Global CSS & Scrollbar Suppression (`app/globals.css`)

- **Finding (`app/globals.css:103-115`)**:
  ```css
  /* Hide distracting visual scroll indicators/scrollbars while preserving scrolling */
  html, body, * {
    scrollbar-width: none;
    ...
  }
  *::-webkit-scrollbar {
    display: none;
  }
  ```
- **Impact**: Hiding scrollbars globally reduces discoverability of horizontal scrolling on wide operational tables (`BusinessDashboardClient`, `PlatformAdminClient`, personal billing orders) and long mobile drawers/modals.
- **Recommendation (for P2)**: Preserve clean aesthetics on editorial pages and invitation covers, while restoring subtle, accessible scrollbar affordances (or scroll fade indicators) inside overflow tables and authenticated panels.

---

## 3. Component & Layout Aesthetic Gaps

| Area | Evidence | Observation |
| --- | --- | --- |
| Shared Primitives | `src/components/ui/primitives.tsx:640` | `SectionBlockHeader` is structured explicitly as a SaaS block header; most containers repeat identical 1px bordered flat cards (`border-[var(--border)] bg-[var(--bg-elevated)]`) across unrelated audiences. |
| Public Homepage | `app/page.tsx:111,122,312` | Relies on a single static image (`/images/gallery-0.jpg`, `"Botanical Sage"`) instead of rich, curated editorial imagery across sections. The pricing section uses `paidPlans.map(...)` alongside the free card in a multi-column grid that leaves awkward balance when only 1 paid Personal plan is active. |
| Public Footer | `src/components/public/PublicFooter.tsx` | Single horizontal bar containing only 5 links (`Desain`, `Harga`, `Contoh Undangan`, `Untuk WO & Jasa Undangan`, `Masuk`). Lacks editorial brand note, support/WhatsApp entry point, FAQ, privacy policy, and terms of service. |
| Reseller Customer Form | `src/components/business/CustomerAssistedEditorClient.tsx:299-494` | Visual language is a plain single-column flat card with no editorial welcome, no design thumbnail/preview of the couple's chosen template, and raw inline `<input>` classes instead of shared `.input-box`. |
| Platform Admin | `src/components/platform-admin/PlatformAdminClient.tsx:243` | Intentionally uses a distinct dark ink header to separate platform admin from customer workspaces — a strong functional distinction worth refining rather than flattening. |
| Legacy `/admin` | `app/admin/page.tsx` | Separate legacy visual language and route surface coexisting with `/platform-admin`. |

---

## 4. Visual Asset Integrity

- **Missing directory**: `public/images/templates/balai-keraton/` does **not** exist on disk (`ls: cannot access 'public/images/templates/balai-keraton/'`).
- **Effect**: Accounts for 3 pre-existing failing assertions in the test suite (`p0-stability.test.ts` and `baseline-contract.test.ts` referenced from prior baseline run in this workspace).
- **Recommendation**: Restore or remap the missing `balai-keraton` assets before running visual regression tests in later phases.

---

## 5. Audience Separation Readiness

| Audience | Desired Tone | Current Gap |
| --- | --- | --- |
| Public Marketing (`/`, `/templates`, `/pricing`, `/business`) | Editorial, romantic, confident, warm studio | Too close to a sparse SaaS template showcase with limited photography and minimal footer. |
| Personal Dashboard & Builder (`/dashboard/*`) | Calm, reassuring, wedding-studio workspace | Functional and responsive after prior refinement, but step labels and card rhythm still feel utilitarian. |
| Reseller Dashboard (`/business/dashboard`) | Efficient, trustworthy partner studio | Dense bordered tables with hidden scrollbars and technical jargon (`slug`, `workspace`). |
| Reseller Customer Form (`/share/edit/[token]`) | Welcoming, effortless, whitelabel-respectful | Feels like an internal draft form; misses couple-facing preview, photo thumbnails, and mobile input sizing. |
| Platform Admin (`/platform-admin`) | Crisp, high-clarity operational console | Dark header separation is good; terminology mixes `workspace`, `tenant`, `override`, `slug`. |

---

## 6. Screenshot Evidence Index (Strict Honesty)

No screenshots were fabricated or reused from external sources.

| Page / State | Capture Status | Reason |
| --- | --- | --- |
| Public pages (`/`, `/templates`, `/templates/[slug]`, `/pricing`, `/business`) — desktop & mobile | **UNVERIFIED (HTTP 200 only)** | Playwright Chromium binary is not installed in `/home/appuser/.cache/ms-playwright/`. |
| Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`) | **UNVERIFIED** | Chromium unavailable; Supabase auth env vars unset. |
| Personal Dashboard, Builder, Publish, Billing, Account | **UNVERIFIED** | Chromium unavailable; Supabase DB/auth env vars unset. |
| Reseller Onboarding & Dashboard | **UNVERIFIED** | Chromium unavailable; Supabase DB/auth env vars unset. |
| Reseller Customer Form (`/share/edit/[token]`) | **UNVERIFIED** | Chromium unavailable; requires live share token in Supabase. |
| Platform Admin (`/platform-admin`) & Legacy `/admin` | **UNVERIFIED** | Chromium unavailable; requires authenticated admin session. |

To unlock visual screenshot verification in P1/P2+, install the Playwright browser binary in the environment and run against a seeded Supabase instance (or dedicated preview harnesses).
