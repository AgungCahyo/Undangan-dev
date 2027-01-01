# Phase 2J — J6: Template Presentation Isolation

## 1. Zero Visual Redesign Guarantee

Phase 2J modified **0 template-specific visual/layout/CSS files** across all 15 active templates and all 4 archived v1 versions.

All runtime capability, normalization, navigation, and adapter changes were isolated to shared boundaries:
- `src/templates/shared/capabilities.ts`
- `src/context/InvitationRuntimeContext.tsx`
- `src/templates/shared/navigation.ts`
- `src/components/invitation/DocumentRenderer.tsx`
- `src/components/invitation/InvitationShell.tsx`
- `src/templates/shared/FloatingBarNav.tsx`
- `src/templates/shared/hooks.tsx`
- `src/components/EventDetails.tsx`
- `src/components/CatchTheLove.tsx`
- `src/components/RSVP.tsx`
- `src/components/Wishes.tsx`

## 2. Active & Archived Template Preservation

- **15 active templates**: retain independent typography, palettes, motifs, section layouts, and floating bar silhouettes while sharing the canonical capability, navigation, and adapter contracts.
- **4 archived v1 versions**: remain pinned to version `1.0.0` (`isArchivedTemplateVersion: true`). Legacy `*FloatingBar` components are explicitly preserved by `preserveLegacyArchivedBar` in `InvitationShell.tsx` without forcing migration to the Phase 2F drawer.
