# 06 — Current Design System Audit

Inspected from `app/globals.css`, `app/layout.tsx`, and `src/components/ui/primitives.tsx`.

## Foundations Present
- **Display Font**: `Cormorant Garamond` (`--font-display`)
- **Body Font**: `DM Sans` (`--font-body`)
- **Base Palette**: Warm ivory (`#faf8f3`), soft linen (`#efeae1`), deep charcoal-brown ink (`#2b2520`), muted antique gold accent (`#b89a72`), espresso surface (`#1c1713`), hairline borders (`#e3ddd5` / `#ece8e2`).
- **Semantic Tokens**: `--status-success`, `--status-warning`, `--status-error`, `--status-info` (with light backgrounds and borders).
- **Accessible Primitives**: `StatusText`, `InlineFeedback`, `EmptyState`, `ModalDialog` (with focus trap & restore), `ConfirmDialog`, `FlowProgressStepper`, `PaginationBar`, skeleton loaders.

## Issues Found in Current Tokens
1. **`.eyebrow` is too small & overly wide**: `0.625rem` (10px mobile) / `0.6875rem` (11px desktop), `letter-spacing: 0.32em`, forced `uppercase`. Violates comfortable legibility and creates mechanical rigidity.
2. **`.btn-editorial` & `.btn-editorial-filled` feel rigid**: `0.6875rem` (11px), `letter-spacing: 0.25em`, forced `uppercase`. Consumers respond faster and warmer to readable `0.875rem` sentence/title-case controls with gentle radius.
3. **Sharp 0px corners everywhere**: While crisp print lines suit marketing lookbooks, platform workspaces (buttons, inputs, cards, modals) benefit from a subtle warm radius token (`--radius-control: 6px`, `--radius-surface: 10px`) without turning into bubbly rounded-full SaaS cards.
4. **Hardcoded `text-[10px]` & `uppercase tracking-[0.22em]`** scattered across pricing, billing, workspace header, reseller, and auth components.
5. **Decorative dot in `BusinessDashboardClient.tsx`** (`rounded-full bg-[var(--status-success)]`).

## Isolation Rule
- All platform token refinements stay strictly in platform CSS classes and components.
- Wedding invitation templates (`src/templates/*`) keep their own template themes, fonts, and visual DNA untouched.
