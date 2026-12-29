# 07 — Before Metrics (Baseline Snapshot)

Truthful baseline measurements collected prior to MC1–MC7 edits.

## Static Codebase Baseline (Measured via Node AST/Regex Scan)
| Metric | Before Value | Notes |
|---|---:|---|
| Source files scanned (excl. tests) | `491` | `app/`, `src/components/`, `src/features/`, `src/templates/` |
| App Router `page.tsx` routes | `35` | All routes inventoried in `01-mobile-surface-inventory.md` |
| Active templates / Archived v1 | `15` / `4` | From `src/templates/registry.ts` |
| `min-h-[20..42px]` occurrences | `444` | Potential `<44px` touch targets across platform + templates |
| `text-[8..10px]` occurrences | `544` | Concentrated in templates (`the-magazine`, `the-garden`, `the-riviera`, etc.) |
| `.ws-input` default mobile font-size | `15px` (`0.9375rem`) | Risks iOS Safari auto-zoom |
| `window.open(` occurrences | `2` | `UnifiedGuestWorkspace.tsx:454`, `GuestLinkGenerator.tsx:572` |
| `window.alert(` occurrences | `0` | Clean |
| Pronoun string literal split (non-template) | `69` `"Anda"` / `9` `"kamu/mu"` | Target: consistent `"Anda"` |
| Centralized product copy file | Missing | To be created at `src/config/product-copy.ts` in MC7 |
| Template Chrome swatch buttons `<44px` | `h-8 w-8` (`32px`) | Across editorial/v2 templates + `ThemeSwitcher.tsx` |

## Runtime Browser Metrics (Playwright)
- **Status:** `Blocked in MC0` — The headless Chromium audit script timed out inside the container sandbox (`RPC::DEADLINE_EXCEEDED`) before completing multi-viewport screenshots across all 9 viewports (`320×568` to `1440×900`).
- **Protected Routes (code-verified auth gates):** `/onboarding`, `/dashboard`, `/dashboard/billing`, `/dashboard/[invitationId]`, `/business/dashboard`, `/admin`, `/platform-admin`, `/share/edit/[token]` require session/token and are covered by full static audit rather than fabricated live captures.
- **Next step:** After implementing MC1–MC7, run targeted, lightweight verification (`vitest`, `compile_applet`, `lint_applet`, and bounded single-viewport checks) and record exact measured AFTER values cleanly.
