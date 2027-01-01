# 17 — KalaNikah Experience System Spec

## Color Tokens (Warm Ivory & Antique Bronze-Gold, WCAG AA Verified)
- Canvas (`--bg-primary`): `#faf8f3`
- Secondary surface (`--bg-secondary`): `#f3f0eb`
- Linen accent surface (`--surface-linen`): `#f0ebe1`
- Elevated surface (`--bg-elevated`): `#ffffff`
- Primary ink (`--text-primary`): `#2b2520` (~14:1 on ivory)
- Secondary ink (`--text-secondary`): `#544c44` (~8.1:1 on ivory)
- Tertiary ink (`--text-tertiary`): `#6c6157` (~5.8:1 on ivory — upgraded from `#8b7f76`!)
- Ornamental gold accent (`--accent`): `#b89a72` (borders/highlights/large accents)
- Accessible gold text (`--accent-text`): `#8a6d45` (~4.6:1 on ivory/white — used for small accent text/links!)
- Hairline border (`--border`): `#e3ddd5`, subtle (`--border-subtle`): `#ece8e2`
- Espresso contrast band (`--surface-ink`): `#1c1713` (reserved strictly for marketing storytelling bands)

## Typography (2-Font Rule + Tabular Numerals)
- Display: `Cormorant Garamond` (`--font-display`) with `text-wrap: balance`
- Body & UI: `DM Sans` (`--font-body`)
- Tabular figures (`tabular-nums`) for prices, dates, points, and counts.
- Minimum readable micro-label: `12px` (`0.75rem`) with gentle tracking (`0.06em`–`0.12em`), sentence/title case preferred over loud all-caps.

## Shape, Elevation & Controls
- Subtle warm radius: `--radius-control: 6px`, `--radius-surface: 10px` (never bubbly pill SaaS).
- Single-level elevation: `--shadow-soft: 0 1px 2px rgba(43, 37, 32, 0.04), 0 8px 24px rgba(43, 37, 32, 0.04)`.
- Buttons (`btn-editorial-filled`, `btn-editorial-sm`, `btn-editorial-danger`): warm readable sentence/title case, `min-height: 40px` (`44px` on primary/mobile actions).
- Zero decorative status dots, zero static pill enclosures, zero thick left accent borders.

## Template Isolation Guarantee
- Published wedding invitations (`src/templates/*`) keep their own template theme tokens and typography untouched.
