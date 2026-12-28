# T0 — Template Theme Propagation & Version Compatibility Audit

> **Workspace Disclaimer**: Non-Git controlled workspace `/app/applet`. Authoritative Git repository and Playwright Chromium are unavailable.

## 1. Template Inventory

- **15 Active Default Templates** in `TEMPLATE_DESIGN_SYSTEMS`:
  1. `editorial-gold` (v1)
  2. `botanical-sage` (v2)
  3. `minimal-ivory` (v1)
  4. `rose-terracotta` (v2)
  5. `coastal-navy` (v1)
  6. `classic-burgundy` (v2)
  7. `classic-signature` (v2)
  8. `the-heritage` (v1)
  9. `the-magazine` (v1)
  10. `the-garden` (v1)
  11. `the-riviera` (v1)
  12. `the-letter` (v1)
  13. `the-atelier` (v1)
  14. `the-noir` (v1)
  15. `the-celebration` (v1)
- **4 Archived Legacy v1 Snapshots** (MUST be preserved):
  - `botanical-sage@1.0.0`
  - `classic-burgundy@1.0.0`
  - `rose-terracotta@1.0.0`
  - `classic-signature@1.0.0`
  - Note: `ARCHIVED_V1_CAPABILITIES.floatingBar === false` preserves legacy `*FloatingBar` in `InvitationShell.tsx:197-200`.

## 2. Portal Scope Leaks (Root Cause of Un-Themed Modals)

Both guest-facing portals mount directly to `document.body`, escaping `[data-inv-scope]` and `.kn-tpl-*`:
1. `TemplateGalleryLightbox` (`src/templates/shared/hooks.tsx:412,493`): reads `var(--overlay)`, `var(--accent)`, `var(--background)` from root `document.documentElement` instead of active template tokens. Fix: resolve active template identity via `useInvitationRuntime()` + unified Guest Experience Theme helper, scope CSS variables & typography directly on the portal root, and render template-matched chrome/shapes/captions.
2. `PhotoboothStudio` (`src/features/photobooth/components/PhotoboothStudio.tsx:969`): already injects `--pb-*` CSS vars onto the portal root, **but** leaks hardcoded colors (`#141210`, `#FFFDF9`, `#FFFFFF`, `#dc2626`), omits `controlBorderRadius` on desktop toolbar/result buttons, lacks a lazy-load fallback in `PhotoBooth.tsx`, and uses one identical layout across all 15 templates.

## 3. Shared Identity Architecture (Target T1 Foundation)

To eliminate drift between `TemplateDesignSystem`, `modal-chrome.ts`, `photowall-theme.ts`, and `catch-love-themes.ts` without duplicating 15 feature engines, T1 introduces a single version-aware helper:
- `src/lib/guest-experience-theme.ts`
- Resolves `templateId` + `templateVersion` → unified tokens:
  - `polarity` (`"light"` | `"dark"`)
  - `compositionArchetype`: `"editorial"` | `"botanical"` | `"minimal"` | `"warm-arch"` | `"coastal"` | `"burgundy-hall"` | `"signature-letter"` | `"heritage"` | `"magazine"` | `"garden"` | `"riviera-postcard"` | `"letter-wax"` | `"atelier"` | `"cinema-noir"` | `"celebration-poster"`
  - `shape` (`radius`, `controlRadius`, `badgeRadius`, `isSharp`, `isRounded`, `isPoster`)
  - `surface` (`bg`, `surface`, `ink`, `inkSoft`, `inkMuted`, `accent`, `accentInk`, `border`, `overlayBg`, `overlayInk`, `overlayControlBg`, `overlayControlBorder`, `error`, `errorBg`, `subtleRowTint`)
  - `fonts` (`display`, `names`, `body`)
  - `motif` (`ornament`, `lyricsStyle`, `welcomeStyle`, `lightboxStyle`, `photoboothLayout`)
- Strictly preserves **Platform Renaissance** separation: platform chrome (dashboard, builder sidebar, pricing, catalog shell) NEVER reads `guest-experience-theme.ts`.

## 4. Preview vs Published Entitlement Parity Gap

- `src/modules/invitations/public-loader.ts` returns `{ document, slug, id, photoBoothEntitled, photoWallEntitled }`.
- `app/i/[slug]/page.tsx` and `app/i/[slug]/[guest]/page.tsx` did **NOT** pass `entitlements={{ photoBooth: resolved.photoBoothEntitled, photoWall: resolved.photoWallEntitled }}` to `DocumentInvitationView` / `DocumentGuestInvitationView`.
- Passing `entitlements` aligns published invitations with `/i/[slug]/booth` and `/i/[slug]/wall` gating so unpaid add-ons are not erroneously offered inside published guest pages.
- Preview mode (`TemplatePreviewClient`, builder preview) continues passing `renderMode="preview"` safely.
