# 19 — Mobile Experience Spec

Breakpoints targeted: `320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`.

## Guarantees
- Minimum `44px` touch target for primary buttons, navigation links, and mobile menu controls.
- `1rem` font size on form inputs below `640px` to prevent iOS Safari zoom.
- Sticky header heights kept compact (`PublicHeader`: `64px`, `Builder` header: slim ivory bar + compact step strip) so mobile sticky chrome stays restrained.
- `ModalDialog` slides as a safe-area-aware bottom sheet on mobile (`pb-[max(1.25rem,env(safe-area-inset-bottom))]`).
- Horizontal underline navigation rails (`TemplateCatalogBrowser`, `DashboardClient`, `BusinessDashboardClient`, `CustomerAssistedEditorClient`) scroll smoothly with zero overflow clipping.
