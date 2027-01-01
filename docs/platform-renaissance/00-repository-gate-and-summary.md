# 00 — Repository Gate & Executive Summary (Phase P0)

- **Initiative**: KalaNikah — Platform Renaissance (Design + Human-Centered Indonesian Copywriting)
- **Phase Completed**: **Phase P0 — Platform Discovery & Audit (Read-Only)**
- **Date**: 2026-12-26
- **Workspace Inspected**: `/app/applet`
- **Source Code Modified in P0**: **None** (`app/`, `src/`, `public/`, `package.json`, and tests were not edited).

---

## 1. Authoritative Repository Gate — HARD STOP

| Check | Result |
| --- | --- |
| Working directory (`pwd`) | `/app/applet` |
| `.git` directory presence | **Absent** (`fatal: not a git repository (or any of the parent directories): .git`) |
| Branch / Remote `origin` / `HEAD` | **Cannot be verified** |
| Working tree status | **Cannot be verified** |
| Git actions executed (`init`, remote, commit, push) | **None** |

**Gate Verdict**: Because the authoritative Git repository cannot be verified, **implementation is HARD STOPPED** per Section 1 of the Platform Renaissance mandate. Only this read-only P0 documentation suite under `/docs/platform-renaissance/` has been produced.

> Before proceeding to Phase P1/P2+ implementation, resolve whether to execute against a verified Git checkout or explicitly waive the Git gate for this session (and separately approve the Phase P1 art direction).

---

## 2. Verification Scope & Environment Limits

| Method | Status | Detail |
| --- | --- | --- |
| Static source code inspection | **Completed** | App Router tree, `src/components/`, `app/layout.tsx`, `app/globals.css`, `src/components/ui/primitives.tsx`, public marketing pages, `/share/edit/[token]`, builder, auth, reseller, and platform-admin components. |
| Targeted codebase grep | **Completed** | Indonesian jargon exposure, `window.alert`/`window.confirm` usage (0 runtime calls), transactional email templates (none custom in repo), font loading, and gallery limits. |
| Local HTTP status checks (`localhost:3000`) | **Completed (prior P0 check)** | `/`, `/templates`, all 15 `/templates/[slug]`, `/pricing`, `/photowall`, `/login`, `/business`, `/dashboard` return HTTP `200`; `/api/photobooth/photos` returns `503 {"photos":[],"notConfigured":true}` when Supabase is unset. |
| Real browser screenshots (Playwright) | **Blocked** | Chromium binary is not installed in `/home/appuser/.cache/ms-playwright/` (only `b` and `daemon` exist). |
| Live database / authenticated flows | **Blocked** | `NEXT_PUBLIC_SUPABASE_URL` and anon key are not configured in this environment. |
| Baseline build / lint / tests (from prior session work in same workspace) | **Recorded** | `tsc --noEmit` PASS; `npm run lint` PASS (3 pre-existing `<img>` warnings); `NODE_ENV=production npm run build` PASS; `npm test` 48/51 files PASS (3 pre-existing failures due to missing `public/images/templates/balai-keraton/` assets). |

---

## 3. Executive Findings (Top 8)

1. **Generic SaaS visual grammar dominates the platform**: `src/components/ui/primitives.tsx:640` literally frames the shared section header as `SaaS Section Block Header`. Public, dashboard, reseller, and customer pages rely on repetitive 1px bordered flat rectangular boxes with little editorial photography or typographic contrast.
2. **Global font footprint is heavy**: `app/layout.tsx` instantiates **27 `next/font/google` font loaders** at the root layout level, registering CSS variables on `<html>` for every route (including marketing, auth, reseller, and admin).
3. **Global scrollbar suppression hurts table usability**: `app/globals.css:107-115` hides scrollbars globally (`scrollbar-width: none`, `*::-webkit-scrollbar { display: none }`), reducing horizontal-scroll discoverability on dashboard, billing, reseller, and platform-admin tables.
4. **Homepage & pricing copy inconsistency**: `app/page.tsx:103` states *"Bayar sekali saat siap tayang"*, whereas `app/pricing/page.tsx:221,327` clarifies *"12 bulan sejak publikasi berhasil"*. Additionally, `app/page.tsx:111` showcases only a single static photo (`/images/gallery-0.jpg`, labeled `"Botanical Sage"`).
5. **Reseller customer data-entry (`/share/edit/[token]`) has high-impact UX & mobile defects**:
   - Uses inline `text-sm` (14px) inputs instead of `.input-box`, triggering **iOS Safari auto-zoom** on focus.
   - Photo upload buttons use `min-h-[38px]` (`CustomerAssistedEditorClient.tsx:676`), below the 44px mobile touch target.
   - Gallery cap is **12 photos** (vs **24** in `BuilderPhotosStep.tsx:440`) with **no thumbnails, preview, or delete button** for uploaded gallery items.
   - Only reads/edits `times[0]` (`app/share/edit/[token]/page.tsx:88`) and omits `mapsUrl`, `parentLabel`, Instagram handles, Love Story, Digital Gift, draft preview link, and unsaved-changes guard.
6. **Jargon leaks into customer- and reseller-facing Indonesian copy**: Terms such as `slug`, `workspace`, `add-on`, `draft`, `"ruang kerja"`, and `"penyedia layanan Anda"` appear in `app/business/page.tsx`, `app/pricing/page.tsx`, `BusinessDashboardClient.tsx`, `BusinessOnboardingClient.tsx`, `LoginFormClient.tsx`, and `CustomerAssistedEditorClient.tsx`.
7. **Product-model discrepancy (Reseller approval vs self-serve)**: The Platform Renaissance brief references *"Reseller application / Pending approval"*, while the actual codebase (`app/business/page.tsx:174-175`) implements **self-serve automatic activation** after paying for a prepaid point package (*"Tidak perlu menunggu persetujuan admin"*). Copy and UX plans must align with the actual commercial model.
8. **Missing public pages, routes & assets**:
   - No `/terms`, `/privacy`, `/contact` or FAQ/help route; `PublicFooter.tsx` contains only 5 links.
   - No `loading.tsx` for `/templates`, `/pricing`, `/business`, `/login`, `/register`, `/forgot-password`, `/reset-password`, or `/share/edit/[token]`.
   - No custom transactional email templates in repo (uses Supabase Auth default templates).
   - Missing `public/images/templates/balai-keraton/` directory on disk (causes 3 pre-existing test failures).
   - Two separate admin portals coexist: legacy `/admin` and modern `/platform-admin`.

---

## 4. Recommended Priorities

1. **P0 Follow-up (Non-redesign blocker)**: Confirm Git repository resolution (or waiver) and restore missing `balai-keraton` image assets.
2. **P1 — Art Direction Exploration**: Define Editorial Romance visual tokens (isolated from `/i/[slug]` invitation templates), typography pairing (`Cormorant Garamond` + `DM Sans`), photography strategy, and surface hierarchy for Public vs Authenticated vs Reseller Customer vs Admin audiences.
3. **P2 — Design System & Layout Foundations**: Remove global scrollbar hiding on data tables, scope template fonts away from platform shell if feasible, enrich `PublicFooter`, add missing `loading.tsx` skeletons, and introduce non-generic editorial primitives.
4. **P3 — Customer-Facing Fixes & Copy Refinement**: Upgrade `/share/edit/[token]` (16px inputs, 44px touch targets, gallery thumbnails/delete/preview, complete couple fields, unsaved-changes guard) and apply Indonesian copy replacements across public, auth, personal dashboard, and reseller pages.
5. **P4 — Core Journey Redesign**: Public (`/`, `/templates`, `/pricing`, `/business`), Personal Dashboard & Builder step naming (`Pilih Desain / Isi Cerita / Tambah Foto / Percantik / Lihat Hasil / Terbitkan`), Reseller Dashboard, and `/platform-admin` consolidation plan (without altering billing, entitlements, or template renderers).

---

## 5. Document Index

- `00-repository-gate-and-summary.md` — Repo gate verdict, executive summary, blockers, priorities
- `01-platform-inventory-and-route-matrix.md` — Complete App Router route matrix, API count, layouts, loading states, component inventory
- `02-visual-and-design-system-audit.md` — Typography, CSS tokens, scrollbar suppression, SaaS patterns, footer, assets, screenshot evidence limits
- `03-ux-friction-and-reseller-customer-audit.md` — Journey friction, commercial/copy discrepancies, exhaustive `/share/edit/[token]` audit
- `04-indonesian-copy-inventory.md` — Evidence-backed table of jargon/awkward strings with natural Indonesian replacements
- `05-risks-and-phase-roadmap.md` — Technical/product risks and proposed P1–P8 rollout plan
