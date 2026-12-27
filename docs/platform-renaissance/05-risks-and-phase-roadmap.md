# 05 — Risks & Phased Roadmap (Phase P0 Proposal)

No implementation steps below may begin until the **Authoritative Repository Gate** is resolved (or explicitly waived) and **Phase P1 Art Direction** is approved.

---

## 1. Key Technical & Product Risks

| Risk | Severity | Mitigation |
| --- | --- | --- |
| **Unverified Git repository (`/app/applet` lacks `.git`)** | **Blocker** | Resolve authoritative checkout before editing code so diffs, branches, and rollbacks are safe and auditable. |
| **CSS / token leakage into published invitation templates (`/i/[slug]`)** | **High** | Scope Editorial Romance tokens and overrides under a platform wrapper (e.g., `[data-surface="platform"]`) so none of the 15 invitation templates change accidentally. Verify with cover-parity tests. |
| **Root 27-font footprint in `app/layout.tsx`** | **Medium** | Move non-platform template fonts down to `/templates/[slug]`, `/i/[slug]`, `/tenant/[hostname]`, and builder preview layouts only after verifying zero font flash or missing variables in `InvitationShell`. |
| **Reseller customer form schema expansion (`/share/edit/[token]`)** | **Medium** | Keep backward compatibility with existing share tokens and API scopes (`media` vs text-only). Validate any new fields server-side in `/api/share/edit/[token]` without granting billing or publish permissions. |
| **Reseller model confusion (Self-serve vs Admin approval)** | **Medium** | Confirm whether KalaNikah keeps the existing self-serve point activation (`app/business/page.tsx:174-175`) before rewriting `/business` and `/business/onboarding`. |
| **Missing `balai-keraton` template image assets** | **Medium** | Restore the 3 missing images under `public/images/templates/balai-keraton/` so `p0-stability.test.ts` and `baseline-contract.test.ts` return to 100% green before visual regression sweeps. |
| **Lack of Playwright Chromium + live Supabase in current environment** | **Medium** | Visual screenshots and authenticated E2E verification cannot run reliably until a browser binary and seeded Supabase test project (or isolated harnesses) are available. |
| **Dual admin routes (`/admin` vs `/platform-admin`)** | **Low** | Confirm whether legacy `/admin` is still actively used before removing or restyling it. |

---

## 2. Proposed Platform Renaissance Roadmap (P1–P8)

| Phase | Scope | Exit Gate |
| --- | --- | --- |
| **P0 (Done)** | Read-only discovery, route/component inventory, design/copy/UX audit, `/share/edit/[token]` review, P0 docs. | Docs committed/reviewed; repo gate resolved. |
| **P1 — Art Direction Exploration** | Define Editorial Romance visual system: palette, typography (`Cormorant Garamond` + `DM Sans` refinement), spacing rhythm, editorial photography direction, and distinct mood per audience (Public, Personal, Reseller, Customer Form, Admin). | User approves art direction before CSS/UI edits. |
| **P2 — Design System & Shell Foundations** | Scoped platform CSS tokens, non-SaaS editorial primitives, restore accessible scrollbars on overflow tables, enrich `PublicFooter`, add missing `loading.tsx`, and isolate template font loading (if safe). | Zero impact on `/i/[slug]` templates; build/lint green. |
| **P3 — Copywriting & Reseller Customer Form (`/share/edit/[token]`)** | Execute Indonesian copy replacements from `04-indonesian-copy-inventory.md` (`bayar sekali` clarification, `slug`/`workspace`/`add-on` removal, consistent CTAs). Upgrade `/share/edit/[token]` (16px inputs, 44px touch targets, gallery thumbnails/delete, upfront 5 MB guidance, draft preview, unsaved-changes guard, fuller couple fields). | Tested on mobile viewport; no iOS zoom; whitelabel preserved. |
| **P4 — Public Experience Redesign** | Redesign `/`, `/templates`, `/templates/[slug]` chrome, `/pricing`, `/business` with genuine editorial rhythm, stronger photography, and balanced pricing grid. | Desktop & mobile screenshots verified; zero broken links. |
| **P5 — Auth & Onboarding Polish** | Redesign `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`, and specify Indonesian Supabase Auth email copy. | Auth flows verified; warm studio tone. |
| **P6 — Personal Dashboard & Builder Refinement** | Refine `/dashboard`, `/dashboard/[invitationId]` (studio step labels), `/publish`, `/account`, `/billing` without touching payment/entitlement logic. | Builder parity tests pass; responsive audit green. |
| **P7 — Reseller & Platform Admin Polish** | Refine `/business/onboarding`, `/business/dashboard`, and `/platform-admin` copy/tables (keeping dark ink header separation). Confirm status of legacy `/admin`. | All reseller point/publish/share workflows untouched functionally. |
| **P8 — Full Verification & Release Readiness** | Run `tsc`, `eslint`, Vitest (including restored `balai-keraton` assets), production build, and live Playwright screenshot verification across all audiences & viewports. | Zero regressions; final Indonesian copy & visual sign-off. |
