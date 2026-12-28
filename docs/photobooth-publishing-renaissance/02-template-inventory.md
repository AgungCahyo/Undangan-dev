# 02 — Template Registry & Photobooth Mapping Inventory

> **Status:** Unverified Non-Git Development Workspace (`/app/applet`)
> **Source:** `src/templates/registry.ts`, `src/templates/*/template.config.ts`, `src/features/photobooth/presets/template-presets.ts`

## 1. Active Invitation Templates (15 Total)

| # | Template ID | Active Default Version | Archived Legacy Version | Current Photobooth Default Frame | Current Ornament Style | Polarity |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `botanical-sage` | `2.0.0` | `1.0.0` (archived) | `botanical-floral` | `botanical` | dark |
| 2 | `editorial-gold` | `1.0.0` | — | `classic-monogram` | `monogram` | dark |
| 3 | `minimal-ivory` | `1.0.0` | — | `clean-minimal` | `minimal` | light |
| 4 | `rose-terracotta` | `2.0.0` | `1.0.0` (archived) | `romantic-terracotta` | `terracotta` | dark |
| 5 | `coastal-navy` | `1.0.0` | — | `classic-monogram` | `monogram` | dark |
| 6 | `classic-burgundy` | `2.0.0` | `1.0.0` (archived) | `heritage-ornamental` | `heritage` | dark |
| 7 | `classic-signature` | `2.0.0` | `1.0.0` (archived) | `classic-monogram` | `monogram` | dark |
| 8 | `the-heritage` | `1.0.0` | — | `heritage-ornamental` | `heritage` | dark |
| 9 | `the-magazine` | `1.0.0` | — | `editorial-magazine` | `editorial` | dark |
| 10 | `the-garden` | `1.0.0` | — | `botanical-floral` | `botanical` | dark |
| 11 | `the-riviera` | `1.0.0` | — | `clean-minimal` | `minimal` | dark |
| 12 | `the-letter` | `1.0.0` | — | `classic-monogram` | `monogram` | light |
| 13 | `the-atelier` | `1.0.0` | — | `editorial-magazine` | `editorial` | dark |
| 14 | `the-noir` | `1.0.0` | — | `editorial-magazine` | `editorial` | dark |
| 15 | `the-celebration` | `1.0.0` | — | `romantic-terracotta` | `terracotta` | dark |

## 2. Shared Frame Family Clustering (Baseline Limitation)

Before Batches B–D, all 15 template skins share only **6 generic procedural frame presets**:
- `classic-monogram` (4 templates): `editorial-gold`, `coastal-navy`, `classic-signature`, `the-letter`
- `editorial-magazine` (3 templates): `the-magazine`, `the-atelier`, `the-noir`
- `botanical-floral` (2 templates): `botanical-sage`, `the-garden`
- `romantic-terracotta` (2 templates): `rose-terracotta`, `the-celebration`
- `clean-minimal` (2 templates): `minimal-ivory`, `the-riviera`
- `heritage-ornamental` (2 templates): `classic-burgundy`, `the-heritage`

## 3. Compatibility Rule
Existing pinned `1.0.0` invitations for `botanical-sage`, `rose-terracotta`, `classic-burgundy`, and `classic-signature` remain permanently resolvable as archived snapshots.
