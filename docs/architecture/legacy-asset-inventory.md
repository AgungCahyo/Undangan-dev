# Legacy Asset Inventory & Missing File Investigation

**Date:** 2026-12-19  
**Strict Rule Honored:** Zero original photographs were replaced with generated or unrelated assets.

---

## 1. Investigation Scope & Recovery Status

| Source Checked | Finding |
| --- | --- |
| Git history (`.git`) | **Not present** in this imported workspace (`fatal: not a git repository`). Commit history cannot be searched here. |
| `public/images/` | Contains **9 JPEG files** only; **no `tanpabg/` subdirectory exists**. |
| `scripts/generate-blur-placeholders.mjs` | Only scans top-level `public/images/` (non-recursive). |
| `src/data/blur-placeholders.ts` | Contains base64 blur placeholders for the **9 existing `.jpg` files** only — zero entries for `tanpabg/*`. |
| Upstream recovery needed? | **YES.** Original `/images/tanpabg/*.png` files **cannot be recovered from this workspace**. They must be retrieved from the original GitHub repository (if committed on another branch/LFS) or the owner's local design archive before migrating Agung & Ayu's invitation document to Supabase Storage. |

---

## 2. Missing Asset References (`/images/tanpabg/*.png`)

All 6 unique missing PNG paths are defined in `src/data/invitation.ts` (9 references total) and consumed across 6 components:

| Missing Path | Declared In (`src/data/invitation.ts`) | Query String | Consuming Component(s) | Blur Placeholder Exists? |
| --- | --- | --- | --- | --- |
| `/images/tanpabg/cover.png` | Line 18 (`cover.image`) | `?v=20260820` | `src/components/Opening.tsx:67,73,74` | No (`undefined`) |
| `/images/tanpabg/groom.png` | Line 27 (`couple.groom.photo`) | `?v=20260820` | `src/components/Couple.tsx:67,72,73,126` | No (`undefined`) |
| `/images/tanpabg/bride.png` | Line 36 (`couple.bride.photo`) | `?v=20260820` | `src/components/Couple.tsx:67,72,73,126` | No (`undefined`) |
| `/images/tanpabg/1.png` | Line 50 (`breather.image`) & Line 126 (`gallery[1].src`) | `?v=20260820` | `src/components/ImageBreak.tsx:28`, `src/components/Gallery.tsx:76,126` | No (`undefined`) |
| `/images/tanpabg/2.png` | Line 59 (`quoteImage.image`) & Line 120 (`gallery[0].src`) | `?v=20260820` | `src/components/Quote.tsx:14` (`SectionBackdrop`), `src/components/Gallery.tsx:76,126` | No (`undefined`) |
| `/images/tanpabg/3.png` | Line 55 (`storyImage.image`) & Line 132 (`gallery[2].src`) | `?v=20260820` | `src/components/Story.tsx:15` (`SectionBackdrop`), `src/components/Gallery.tsx:76,126` | No (`undefined`) |

**Additional note:** `next.config.ts` pins `images.localPatterns` to `{ pathname: "/images/**", search: "?v=20260820" }`. Any missing file under `/images/tanpabg/` returns `404` from Next.js image optimization.

---

## 3. Complete Inventory of Existing Assets in `public/`

### 3.1 Couple & Gallery Photographs (`public/images/`)

All 9 existing photos are genuine high-resolution **Canon EOS R JPEG** originals (`4480 × 6720`, RGB, 8-bit):

| File | Size | Format / Dimensions | Blur Placeholder | Currently Referenced? |
| --- | --- | --- | --- | --- |
| `public/images/bride.jpg` | 2,058,419 B (2.0 MB) | JPEG `4480×6720` | Yes | **No** (orphaned while `invitation.ts` points to `tanpabg/bride.png`) |
| `public/images/groom.jpg` | 2,270,425 B (2.2 MB) | JPEG `4480×6720` | Yes | **No** (orphaned while `invitation.ts` points to `tanpabg/groom.png`) |
| `public/images/gallery-0.jpg` | 2,072,042 B (2.0 MB) | JPEG `4480×6720` | Yes | **No** |
| `public/images/gallery-1.jpg` | 2,339,830 B (2.3 MB) | JPEG `4480×6720` | Yes | **No** |
| `public/images/gallery-2.jpg` | 2,120,894 B (2.1 MB) | JPEG `4480×6720` | Yes | **No** |
| `public/images/gallery-3.jpg` | 2,110,488 B (2.1 MB) | JPEG `4480×6720` | Yes | **No** |
| `public/images/gallery-4.jpg` | 2,108,594 B (2.1 MB) | JPEG `4480×6720` | Yes | **No** |
| `public/images/gallery-5.jpg` | 2,185,531 B (2.1 MB) | JPEG `4480×6720` | Yes | **No** |
| `public/images/gallery-6.jpg` | 2,104,976 B (2.0 MB) | JPEG `4480×6720` | Yes | **No** |

> **Recommendation:** Keep all 9 originals safely archived (note they are ~2 MB each — when uploading to `invitation-media` in Phase 3, generate optimized WebP/AVIF derivatives for mobile bandwidth while keeping originals untouched).

### 3.2 Audio & Lyrics

| File | Size | Referenced By | Status |
| --- | --- | --- | --- |
| `public/audio/wedding3.mp3` | 3,041,625 B (2.9 MB) | `src/data/invitation.ts:211` → `MusicContext.tsx:101` | **Active** |
| `public/lyrics/wedding3.lrc` | 1,981 B | `src/data/invitation.ts:212` → `LyricsRail.tsx:8` | **Active** |
| `public/audio/wedding.mp3` | 3,513,661 B (3.4 MB) | Unreferenced | Unused / archive candidate |
| `public/audio/wedding2.mp3` | 3,472,729 B (3.3 MB) | Unreferenced | Unused / archive candidate |

### 3.3 Fonts

| File | Size | Referenced By | Status |
| --- | --- | --- | --- |
| `public/Maellen-e9j06.otf` | 169,800 B | `app/globals.css:22`, `app/icon.tsx:12`, `app/apple-icon.tsx:12`, `src/lib/og/invitation-og.tsx:41` | **Active** (check commercial redistribution license before offering to SaaS tenants) |
| `public/Mollani-Regular.ttf` | 84,208 B | `app/globals.css:14` | **Active** (check license for SaaS) |
| `public/SymphonieCalligraphyDEMO-Regular.otf` | 100,172 B | `app/globals.css:6` | **Active** (**DEMO font** — verify/replace license before commercial launch!) |
| `public/fonts/DMSans-Regular.ttf` | 33,384 B | `src/lib/og/invitation-og.tsx:42` | **Active** (SIL OFL) |

### 3.4 Other / Anomaly Files

| File | Size | Forensic Finding |
| --- | --- | --- |
| `public/og-image.jpg` | 915 B | **Anomaly:** File content is actually **SVG** (`SVG Scalable Vector Graphics image`) with a `.jpg` extension! Referenced in `src/data/invitation.ts:14` (though dynamic `app/opengraph-image.tsx` handles primary OG rendering). Should be fixed or removed when refactoring OG generation. |
| `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` | 128–1,375 B | Default Next.js scaffold icons; unused. |

---

## 4. Required Owner Decisions Before Phase 2 Media Migration

1. **Supply or remap `/images/tanpabg/*.png`:** Either provide the original transparent-background PNGs (`cover.png`, `groom.png`, `bride.png`, `1.png`, `2.png`, `3.png`) OR explicitly approve remapping Agung & Ayu's invitation document to `public/images/bride.jpg`, `groom.jpg`, and `gallery-0.jpg`–`gallery-6.jpg`.
2. **Font licensing audit:** Confirm commercial SaaS licensing for `SymphonieCalligraphyDEMO-Regular.otf` (explicitly marked `DEMO`), `Maellen-e9j06.otf`, and `Mollani-Regular.ttf` before exposing them in the multi-tenant template library.
3. **Unused audio tracks:** Confirm whether `wedding.mp3` and `wedding2.mp3` should be moved into the platform audio library for tenants or removed from `public/`.
