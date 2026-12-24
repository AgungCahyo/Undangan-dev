# KalaNikah Template Renaissance — Architecture Capability Audit

**Audit Date:** 2026-12-24  
**Files Inspected:** `src/templates/registry.ts`, `src/templates/types.ts`, `src/templates/shared/{contracts.ts,hooks.tsx,motion-presets.tsx}`, `src/components/invitation/{DocumentRenderer.tsx,InvitationShell.tsx}`, `app/layout.tsx`, `src/components/templates/*`, `src/modules/invitations/{schema.ts,templates-catalog.ts}`.

---

## 1. What Is Shared vs What Is Template-Specific

### Shared Platform Contracts (Healthy Boundaries)
- **Data Contract (`InvitationDocumentV1`):** Single validated schema drives templates, drafts, Visual Editor, previews, and published `/i/[slug]` pages.
- **Section Wrappers & Editor Controls (`DocumentRenderer.tsx`):** Handles selection outlines, lock badges, visibility per viewport, section quick-actions, custom overlays, and scoped override stylesheets (`data-inv-override-style`).
- **Functional Hooks (`src/templates/shared/hooks.tsx` — 38,935 bytes):** Reuses RSVP submission, wishes auto-scrolling, digital gift copy-to-clipboard, countdown timer, gallery lightbox/carousel, theme controls, and PhotoBooth triggers across all 15 templates without duplicating business logic.
- **CSS Namespace Isolation (`assertCssIsStrictlyScoped` in `src/templates/types.ts:249–351`):** Programmatically rejects `@import`, `@font-face`, bare global selectors, cross-template `.kn-tpl-*` references, and unscoped `@keyframes`. **Verified effective:** zero cross-template CSS bleed observed.
- **Editor vs Published Parity (`sheet-parity.jpg`):** Pixel-verified identical layout & styling between `mode=editor` and `mode=published` across `classic-signature`, `botanical-sage`, and `the-celebration` (only the editor-mode badge `"KUTIPAN"` differs by design).

### Template-Specific Bundles (`src/templates/<id>/`)
- Each registered template owns an independent 15-slot `TemplateComponentOverrides` bundle (`opening`, `couple`, `quote`, `events`, `countdown`, `imageBreak`, `story`, `gallery`, `rsvp`, `wishes`, `digitalGift`, `closing`, `footer`, `musicWidget`, `floatingBar`) plus its own `baseCss` / `responsiveCss` and `capabilities`.

---

## 2. Verified Architectural Bottlenecks & Constraints

| # | Bottleneck | Evidence | Impact on Scale & Creativity |
|---|---|---|---|
| **1** | **Eager Static Registry Imports** | `src/templates/registry.ts:8–32` statically imports ALL 15 design systems and ALL 15 React component bundles (`~37,775`+ TSX lines combined) at module top level. | Any route importing `registry.ts` (including single published `/i/[slug]` invitations!) drags the module graph of all 14 unused templates. Does **not** scale gracefully to 20–30+ templates. |
| **2** | **Root-Level 27-Font Loading** | `app/layout.tsx:2–30, 287` instantiates **27 Google Fonts** and binds all 27 CSS variable classes to `<html>` globally. | Although 25 fonts use `preload: false`, CSS `@font-face` declarations inflate global CSS payload across landing, dashboard, and every single invitation. No per-template dynamic font chunking exists. |
| **3** | **Hardcoded 4-Bucket Taxonomy** | `src/templates/types.ts:213` restricts `category` to `"editorial" \| "botanical" \| "minimal" \| "classic"`. | Forces 7/15 templates into `"editorial"` and mislabels `coastal-navy` as `"minimal"`. Blocks cultural/adat, gala, party, bohemian, or destination discovery filters. |
| **4** | **Leaking Global Copy Defaults** | `"Ketuk segel untuk membuka"` hardcoded in `schema.ts:661`, `hooks.tsx:130`, `starter.ts:211`, `nadia-dimas.ts:32`. `"THE CELEBRATION OF"` hardcoded in covers. | Forces wax-seal copy onto non-seal templates (`the-celebration`, `the-atelier`, `the-noir`, `the-garden`, `the-riviera`, `the-magazine`, `botanical-sage`). Templates lack a declarative `defaultCopy` override contract. |
| **5** | **Editor Motion Divergence (`SignatureOpening`)** | `SignatureOpening.tsx:241–377` skips `motion.div` fade delays in `isEditorMode`, but runs `0.25s–0.85s` sequential `opacity: 0` delays in preview/published. | Causes blank/ghost first-paint in published/preview that the editor author **never sees**! |
| **6** | **Shared Gallery Chrome Uniformity** | `TemplateGalleryCarousel` & `TemplateGalleryLightbox` in `shared/hooks.tsx` render identical button/control chrome unless overridden. | Encourages uniform gallery aesthetics across otherwise distinct templates. |
| **7** | **Orphaned Legacy Files** | `src/templates/components/{TemplateClosing,TemplateCouple,TemplateEventDetails,TemplateGallery}.tsx` have **0 live imports**. | Dead maintenance surface that confuses contributors about whether templates share UI components. |
| **8** | **Legacy Seed Entanglement** | `templates-catalog.ts:1778` still binds `editorial-gold` to `agungTikaDocument`; `GuestLinkGenerator.tsx:111,173` hardcodes `/agung-tika/`. | Contradicts KalaNikah's SaaS separation goal. |
| **9** | **No Per-Template Decorative Slot Toggle / Cultural Slots** | `InvitationDocumentV1` supports standard Western/universal sections (`couple`, `events`, `story`, `gallery`, `rsvp`, `digitalGift`, `wishes`, `closing`). | No structured optional slots for authentic **Indonesian cultural modules** (e.g., *Doa / Ayat*, *Turut Mengundang*, *Protokol/Dress Code*, *Live Streaming*, *Cultural Blessing / Sungkeman*). |

---

## 3. Architectural Readiness Verdict

- **Can the architecture support truly independent templates?** **YES** — `the-noir`, `the-atelier`, `the-celebration`, `the-heritage`, and `the-letter` prove the 15-slot override + strict CSS namespace model works cleanly without breaking Visual Editor or published parity!
- **Does the architecture need a rewrite?** **NO.** Targeted incremental upgrades are sufficient:
  1. Per-template `defaultCopy` (`openHint`, eyebrow, section heading defaults) so templates stop inheriting `"Ketuk segel"` / `"THE CELEBRATION OF"`.
  2. Expand `category` union + add rich taxonomy metadata tags (`mood`, `ceremony`, `polarity`, `culturalStyle`).
  3. Dynamic `import()` code-splitting per template in `registry.ts` (before scaling past 15–20 templates).
  4. Per-template font variable scoping (load only the active template's 2–4 font families on `/i/[slug]`).
  5. Remove dead `src/templates/components/` files once confirmed unreferenced in tests/external scripts.
