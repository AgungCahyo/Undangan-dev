# FloatingBar Feature Parity — Phase 2F

## Arsitektur Bersama (`FloatingBarNav`)

Seluruh **15 template aktif** kini menggunakan primitive bersama:
- **`src/templates/shared/FloatingBarNav.tsx`** (`FloatingBarDrawerTheme`, `useFloatingBarController`, `FloatingBarNavButton`)
- **`src/lib/floating-bar.ts`** (`BAR_BUTTON` dengan `text-current` & `min-w-[44px] min-h-[44px]`, `resolveScrollContainer`, `scrollToInvitationTarget`, `prefersReducedMotion`)
- **`src/templates/shared/contracts.ts`** (ekstensi `TemplateFloatingBarProps`: `sections?`, `photoWallHref?`, `showPhotoWall?`, `renderMode?`)

Pemisahan tanggung jawab:
- **Logika bersama:** State buka/tutup, `Escape` & outside-click close, navigasi section dinamis, `IntersectionObserver` aktif pada container scroll yang tepat, kontrol musik (status `Memutar`/`Jeda`, Play/Pause, Mute/Unmute, slider volume `0–100%`), akses PhotoBooth & Photo Wall, aksesibilitas keyboard/ARIA (`role="dialog"`, `aria-expanded`, `aria-current="location"`, `aria-pressed`), layout flex-column responsif (`320px` safe) dengan header & kontrol musik `shrink-0` selalu terlihat.
- **Identitas visual per template:** Warna permukaan panel, teks, aksen, border, radius sudut, bayangan, tipografi label, dan siluet toolbar tetap dimiliki masing-masing file `*Chrome.tsx`.

## Matriks Paritas Fitur FloatingBar (19 Versi)

| Template @ Versi | Nav Drawer | Active Section Obs. | Container Scroll | Play/Pause | Live Volume Slider | Mute | AutoScroll Guard | PhotoBooth | Photo Wall | Game Trigger | `Escape` Close | `>=44px` Touch | Mobile `320px` Safe | Gaya Visual Khusus |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `classic-signature@2.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Obsidian `#151311`, brass `#d2b47c`, `0px` |
| `classic-burgundy@2.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Mahogany `#260c11`, gold `#c8a25a`, `0px` |
| `botanical-sage@2.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Cypress `#16291e`, brass `#e2d2ae`, `4px` |
| `rose-terracotta@2.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Espresso `#4a1d14`, cream `#f6e7d6`, `4px` |
| `editorial-gold@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Ivory & warm gold, `0px` editorial frame |
| `minimal-ivory@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Pure ivory hairline minimal |
| `coastal-navy@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Deep coastal navy & sand |
| `the-heritage@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | ArchB heritage card (`Escape` theme menu) |
| `the-magazine@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | ArchB editorial magazine (`Escape` theme menu) |
| `the-garden@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | ArchB botanical garden (`Escape` theme menu) |
| `the-riviera@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | ArchB Riviera coastal (`Escape` theme menu) |
| `the-letter@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | ArchB stationery letter (`Escape` theme menu) |
| `the-atelier@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | ArchB studio atelier (`Escape` theme menu) |
| `the-noir@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Cinema dark charcoal & crimson velvet |
| `the-celebration@1.0.0` | YES | YES | YES | YES | YES | YES | YES | YES | YES (guard) | YES* | YES | YES | YES | Poster cream, vermilion active, hard shadow |
| `classic-signature@1.0.0` | FROZEN | FROZEN | INHERITED | YES | NO | YES | INHERITED | YES | NO | INHERITED | N/A | YES | YES | Legacy v1 (dibekukan) |
| `classic-burgundy@1.0.0` | FROZEN | FROZEN | INHERITED | YES | NO | YES | INHERITED | YES | NO | INHERITED | N/A | YES | YES | Legacy v1 (dibekukan) |
| `botanical-sage@1.0.0` | FROZEN | FROZEN | INHERITED | YES | NO | YES | INHERITED | YES | NO | INHERITED | N/A | YES | YES | Legacy v1 (dibekukan) |
| `rose-terracotta@1.0.0` | FROZEN | FROZEN | INHERITED | YES | NO | YES | INHERITED | YES | NO | INHERITED | N/A | YES | YES | Legacy v1 (dibekukan) |

`*` Ditampilkan hanya bila bagian `catch_the_love` aktif dan `showGameButton !== false`.

## Bukti Visual & Responsif (Tersimpan di `docs/template-renaissance/phase-2f/`)
- `01-classic-signature-v2-desktop-nav-open.png`
- `02-classic-signature-v2-mobile-320-nav-open.png` — lebar `296px`, `x=12px`, `overflow: false`, slider volume terlihat di viewport (`y=454` dari `568px`).
- `03-classic-burgundy-v2-desktop-nav-open.png`
- `04-botanical-sage-v2-desktop-nav-open.png`
- `05-rose-terracotta-v2-desktop-nav-open.png`
- `06-editorial-gold-desktop-nav-open.png` — menampilkan tombol Photo Booth & Photo Wall.
- `07-the-celebration-desktop-nav-open.png` — termasuk tombol Game karena section aktif.
- `08-the-noir-mobile-375-nav-open.png` — lebar `304px`, `x=35.5px`, `overflow: false`.
- `09-classic-signature-scrolled-active-section.png` — bukti scroll ke `#events` (`0→2484px`) dan indikator aktif berubah ke `Jadwal Acara`.
