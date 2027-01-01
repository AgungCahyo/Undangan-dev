# 15 — Builder Experience Spec

Evolves the existing shared `InvitationBuilder.tsx` (zero duplicate builder engine).

## Visual & Ergonomic Direction
- **Calm Ivory Header**: Replaces heavy dark `--surface-ink` editing header with crisp elevated ivory (`--bg-elevated`) and subtle bottom hairline divider.
- **Always-Available Actions**: Left = back to dashboard + invitation title + quiet live autosave status. Right = quick `Pratinjau` button + `Tamu & RSVP` shortcut.
- **Clear Stepper Labels** (preserving all existing step IDs & `data-testid` values for full test and URL compatibility):
  1. `template` → `Desain`
  2. `content` → `Informasi`
  3. `photos` → `Foto`
  4. `personalization` → `Personalisasi`
  5. `preview` → `Pratinjau`
  6. `publish` → `Tinjau & Terbitkan`
- **Unified Status**: Workspace wrapper header (`edit`/`operations`/`preview` modes) uses unboxed `StatusText` instead of tiny `10px` bordered uppercase badges.
- **Safety Preserved**: Autosave debounce, `localStorage` draft recovery, conflict resolution (409), undo/redo, and flush-before-navigate remain untouched.
