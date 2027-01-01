# KalaNikah Repository Size & Asset Optimization Audit

**Tanggal Audit:** 30 Desember 2026  
**Mode Audit:** Read-Only Verification (`AUDIT ONLY — NO CODE OR ASSET MODIFICATION`)  
**Target Laporan:** `docs/audit/REPOSITORY-SIZE-AND-ASSET-AUDIT.md`

---

## 1. Executive Summary

Audit menyeluruh berbasis bukti terhadap working tree repository **KalaNikah** menemukan bahwa ukuran aktual repository (di luar `node_modules`, `.next`, dan `.aistudio`) adalah **2.064 file** dengan total ukuran **318,67 MiB** (**334,15 MB** desimal / **334.154.785 byte**).

### Temuan Kunci

1. **Mengapa pengukuran awal terbaca ~227,22 MB vs aktual 318,67 MiB (334,15 MB)?**  
   Terdapat **7 file `.zip`** berukuran total **91,22 MiB** (`95.652.710 B`) di dalam `tests/e2e/artifacts/` (6 ZIP = `83,88 MiB`) dan `docs/template-renaissance/` (1 ZIP = `7,34 MiB`). Jika 7 file `.zip` tersebut dikecualikan, total ukuran menjadi **227,45 MiB** (`tests` menjadi tepat **89,33 MiB** dan `docs` menjadi tepat **33,21 MiB**), selaras dengan angka baseline awal pada brief audit.
2. **Pemborosan terbesar bukan di kode produksi, melainkan artefak QA/E2E & aset mentah AI:**
   - `tests/e2e/artifacts/` mengonsumsi **173,13 MiB** (**54,33%** seluruh repo), terdiri dari 6 `.zip` arsip + 265 screenshot/JSON/HTML output skrip QA satu-kali (`scripts/qa-*.mjs`). **Tidak ada satu pun test aktif** (`playwright` / `vitest`) yang membaca file dari folder ini sebagai baseline visual regression.
   - `src/assets/images/` mengonsumsi **52,70 MiB** (80 file `.jpg` mentah ber-timestamp `1798*`) dengan **0 referensi** di seluruh source code, skrip, atau test—dan 6 file di antaranya (`6,02 MiB`) merupakan duplikat identik (SHA-256) dari file di `public/images/templates/`.
   - `docs/` mengonsumsi **40,56 MiB**, di mana **39,89 MiB** (**98,3%**) berasal dari 1 file ZIP (`7,34 MiB`) dan 411 file screenshot/JSON QA historis, sementara seluruh **126 file dokumentasi Markdown (`.md`)** hanya berukuran **0,76 MiB**.
   - `remediation-shots/` mengonsumsi **8,56 MiB** (29 PNG output dari `tests/e2e/mobile-remediation.spec.ts`).
3. **Aset produksi `public/` relatif ramping (`35,88 MiB`), tetapi menyimpan inefisiensi spesifik:**
   - 6 file JPEG di `public/images/templates/botanical-sage-v2/` dan `rose-terracotta-v2/` disimpan pada **JPEG Quality 100** (`6,02 MiB` hanya untuk 6 gambar).
   - `public/assets/aistudio/` menyimpan 2 screenshot Chrome Android (`1,16 MiB`) yang tidak direferensikan di mana pun.
   - `public/images/templates/` masih menyimpan 4 file legacy `heritage-*` (`0,28 MiB`) yang sudah digantikan folder `the-heritage/*.webp`.
   - `public/images/tanpabg/` (yang sebelumnya dilaporkan ~82,39 MB) **sudah tidak ada** di repository saat ini; aset legacy `public/images/*.jpg` sudah di-downscale ke `1200×1800` Q=50 (`80–113 KiB`).
   - `public/audio/wedding.mp3` dan `wedding2.mp3` sebenarnya berkodek **AAC di dalam kontainer MP4/M4A** yang diberi ekstensi `.mp3`.
4. **Potensi penghematan realistis tanpa tumpang tindih:** **~284,2 – 286,7 MiB (~89% ukuran working tree)**, menyusutkan repository menjadi **~32–34 MiB** tanpa menyentuh fungsionalitas aplikasi maupun identitas visual ke-15 template.

---

## 2. Repository Baseline

### 2.1 Kondisi Git & Batasan Lingkungan Kerja

- **Status `.git`:** Direktori `.git/` **tidak tersedia** di `/app/applet` (lingkungan workspace merupakan salinan working tree tanpa metadata riwayat Git). Oleh karena itu:
  - Klasifikasi *Git-tracked* vs *Untracked* vs *Git-ignored* **tidak dapat dieksekusi langsung via `git ls-files`**.
  - Sebagai gantinya, dilakukan inspeksi terhadap `.gitignore` (43 baris) untuk memetakan file mana yang *seharusnya* di-ignore vs yang lolos masuk working tree.
  - Tidak ada pencampuran ukuran working tree dengan ukuran Git pack/history.
- **Direktori runtime/build lokal yang dikecualikan dari total ukuran repository:**
  - `node_modules/`: 34.605 file, **525,28 MiB** (di-ignore oleh `/node_modules` di `.gitignore`).
  - `.next/`: 524 file, **227,29 MiB** (di-ignore oleh `/.next/` di `.gitignore`).
  - `.aistudio/`: 411 file, **32,92 MiB** (metadata platform AI Studio).

### 2.2 Total Working Tree Aktual vs Baseline Brief

| Metrik | Brief Awal | Pengukuran Aktual (Tanpa `.zip`) | Pengukuran Aktual (Lengkap) | Catatan |
|---|---:|---:|---:|---|
| **Total File** | 2.049 | 2.057 | **2.064** | Selisih +7 file `.zip` & +8 file tambahan |
| **Total Ukuran** | 227,22 MB | **227,45 MiB** (238,50 MB) | **318,67 MiB** (334,15 MB) | 7 `.zip` menyumbang `91,22 MiB` |

> **Catatan Satuan:** Dalam laporan ini, **MiB** menggunakan basis biner (`1 MiB = 1.048.576 byte`), sedangkan **MB** menggunakan basis desimal (`1 MB = 1.000.000 byte`). Kedua angka ditampilkan pada tabel inti agar mudah dibandingkan dengan `du` maupun file explorer.

### 2.3 Evaluasi Cakupan `.gitignore` Saat Ini

Berdasarkan `/.gitignore`, aturan ignore hanya mencakup:
- `/node_modules`, `/.pnp`, `.yarn/*`, `/coverage`, `/.next/`, `/out/`, `/build`, `.DS_Store`, `*.pem`, `*.log*`, `.env*`, `.vercel`, `*.tsbuildinfo`, `next-env.d.ts`.

Aturan `.gitignore` **belum meng-ignore**:
- `/test-results/` (output default Playwright, saat ini `0,04 MiB`)
- `/remediation-shots/` (output `tests/e2e/mobile-remediation.spec.ts`, `8,56 MiB`)
- `/tests/e2e/artifacts/` (`173,13 MiB`)
- `*.zip` arsip QA/artefak (`91,22 MiB`)

---

## 3. Folder Size Analysis

Distribusi seluruh working tree (`2.064` file, `318,67 MiB` / `334,15 MB`):

| Folder | Jumlah File | Ukuran (Byte) | Ukuran (MiB) | Ukuran (MB) | Porsi (%) | Konsentrasi Utama |
|---|---:|---:|---:|---:|---:|---|
| `tests/` | 282 | 181.619.167 | 173,21 MiB | 181,62 MB | 54,35% | 99,95% di `tests/e2e/artifacts/` (PNG & ZIP) |
| `src/` | 635 | 61.969.642 | 59,10 MiB | 61,97 MB | 18,55% | 89,17% di `src/assets/images/` (80 JPG mentah) |
| `docs/` | 509 | 42.526.258 | 40,56 MiB | 42,53 MB | 12,73% | 93,65% di `docs/template-renaissance/` (PNG/JPG/ZIP) |
| `public/` | 376 | 37.623.151 | 35,88 MiB | 37,62 MB | 11,26% | `assets/wedding/` (`12,23 MiB`), `images/templates/` (`11,66 MiB`), `audio/` (`9,56 MiB`) |
| `remediation-shots/` | 29 | 8.975.239 | 8,56 MiB | 8,98 MB | 2,69% | 29 PNG hasil test `mobile-remediation.spec.ts` |
| `app/` | 141 | 434.580 | 0,41 MiB | 0,43 MB | 0,13% | Kode Next.js App Router + `app/globals.css` |
| `supabase/` | 49 | 429.018 | 0,41 MiB | 0,43 MB | 0,13% | Skema & 47 file migrasi SQL + `pg_policies.json` |
| `scripts/` | 22 | 277.150 | 0,26 MiB | 0,28 MB | 0,08% | Skrip QA Playwright & generator aset (`.mjs`) |
| `<root>` | 18 | 259.073 | 0,25 MiB | 0,26 MB | 0,08% | `bun.lock` (`140,9 KB`), `AUDIT-*.md`, konfigurasi |
| `test-results/` | 3 | 41.507 | 0,04 MiB | 0,04 MB | 0,01% | Output error Playwright (`error-context.md`) |
| **TOTAL** | **2.064** | **334.154.785** | **318,67 MiB** | **334,15 MB** | **100,00%** | — |

### Folder dengan Konsentrasi Aset Terbesar

1. **`tests/e2e/artifacts/`**: `173,13 MiB` (271 file) — konsentrasi artefak visual & arsip QA terbesar.
2. **`src/assets/images/`**: `52,70 MiB` (80 file) — konsentrasi gambar mentah terbesar di dalam kode sumber.
3. **`docs/template-renaissance/`**: `37,98 MiB` (386 file) — konsentrasi screenshot & ZIP verifikasi fase desain.
4. **`public/assets/wedding/`**: `12,23 MiB` (195 file) — konsentrasi aset foto produksi 15 template.
5. **`public/images/templates/`**: `11,66 MiB` (156 file) — konsentrasi ornamen, tekstur, dan thumbnail template.

---

## 4. File Type Analysis

Distribusi seluruh working tree berdasarkan ekstensi file:

| Ekstensi | Jumlah File | Total Byte | Ukuran (MiB) | Ukuran (MB) | Porsi (%) |
|---|---:|---:|---:|---:|---:|
| `.png` | 436 | 124.127.650 | 118,38 MiB | 124,13 MB | 37,15% |
| `.zip` | 7 | 95.652.710 | 91,22 MiB | 95,65 MB | 28,63% |
| `.jpg` | 351 | 78.135.282 | 74,52 MiB | 78,14 MB | 23,38% |
| `.webp` | 307 | 16.576.328 | 15,81 MiB | 16,58 MB | 4,96% |
| `.mp3` | 3 | 10.028.015 | 9,56 MiB | 10,03 MB | 3,00% |
| `.tsx` | 312 | 4.585.401 | 4,37 MiB | 4,59 MB | 1,37% |
| `.ts` | 398 | 2.643.677 | 2,52 MiB | 2,64 MB | 0,79% |
| `.md` | 133 | 942.051 | 0,90 MiB | 0,94 MB | 0,28% |
| `.sql` | 48 | 425.813 | 0,41 MiB | 0,43 MB | 0,13% |
| `.mjs` | 25 | 283.789 | 0,27 MiB | 0,28 MB | 0,08% |
| `.otf` | 2 | 269.972 | 0,26 MiB | 0,27 MB | 0,08% |
| `.json` | 28 | 189.014 | 0,18 MiB | 0,19 MB | 0,06% |
| `.lock` | 1 | 140.961 | 0,13 MiB | 0,14 MB | 0,04% |
| `.ttf` | 2 | 117.592 | 0,11 MiB | 0,12 MB | 0,04% |
| `.css` | 1 | 18.125 | 0,02 MiB | 0,02 MB | 0,01% |
| `.html` | 2 | 12.063 | 0,01 MiB | 0,01 MB | <0,01% |
| `.svg` | 5 | 3.314 | <0,01 MiB | <0,01 MB | <0,01% |
| `.lrc` | 1 | 1.981 | <0,01 MiB | <0,01 MB | <0,01% |
| `.example` | 1 | 553 | <0,01 MiB | <0,01 MB | <0,01% |
| `<no_ext>` (`.gitignore`) | 1 | 494 | <0,01 MiB | <0,01 MB | <0,01% |
| **TOTAL** | **2.064** | **334.154.785** | **318,67 MiB** | **334,15 MB** | **100,00%** |

**Sorotan Komposisi:**
- **Media & arsip (`.png`, `.zip`, `.jpg`, `.webp`, `.mp3`)** mendominasi **97,12%** ukuran repository (`309,50 MiB` dari `318,67 MiB`).
- **Seluruh kode aplikasi (`.tsx`, `.ts`, `.css`, `.mjs`, `.sql`, `.json`, `.md`)** hanya berukuran **9,14 MiB** (**2,87%** dari total repo).

---

## 5. Top 100 Largest Files

Daftar 100 file terbesar di working tree berdasarkan ukuran byte aktual beserta prefix SHA-256:

| # | Ukuran (Byte) | MiB | SHA-256 (10 char) | Path |
|---:|---:|---:|---|---|
| 1 | 23.933.466 | 22,82 | `1758d0d9c8` | `tests/e2e/artifacts/template-pilot/template-pilot-artifacts.zip` |
| 2 | 15.829.950 | 15,10 | `3e977cc97b` | `tests/e2e/artifacts/the-noir-artifacts.zip` |
| 3 | 13.467.212 | 12,84 | `b8132c0d6f` | `tests/e2e/artifacts/the-garden/the-garden-artifacts.zip` |
| 4 | 13.094.438 | 12,49 | `f780f396dd` | `tests/e2e/artifacts/the-letter/the-letter-artifacts.zip` |
| 5 | 12.872.943 | 12,28 | `47e2b37c95` | `tests/e2e/artifacts/the-atelier-artifacts.zip` |
| 6 | 8.755.356 | 8,35 | `018ce991a1` | `tests/e2e/artifacts/the-riviera/the-riviera-artifacts.zip` |
| 7 | 7.699.345 | 7,34 | `df052990c2` | `docs/template-renaissance/template-renaissance-artifacts.zip` |
| 8 | 3.513.661 | 3,35 | `7ab9b29533` | `public/audio/wedding.mp3` |
| 9 | 3.472.729 | 3,31 | `16fb6b9311` | `public/audio/wedding2.mp3` |
| 10 | 3.219.631 | 3,07 | `fe3507c75a` | `tests/e2e/artifacts/the-noir/comparison-7-templates.png` |
| 11 | 3.041.625 | 2,90 | `d353df5fc7` | `public/audio/wedding3.mp3` |
| 12 | 2.792.463 | 2,66 | `37d45d3dc4` | `tests/e2e/artifacts/the-letter/desktop-fullpage-body.png` |
| 13 | 2.733.153 | 2,61 | `3254425a18` | `tests/e2e/artifacts/the-atelier/desktop-fullpage-body.png` |
| 14 | 2.662.949 | 2,54 | `1ce2dbf60d` | `tests/e2e/artifacts/the-atelier/comparison-6-templates.png` |
| 15 | 2.475.607 | 2,36 | `41966a0355` | `tests/e2e/artifacts/the-garden/fullpage/the-garden-fullpage-desktop.png` |
| 16 | 2.313.628 | 2,21 | `3ffa6b9519` | `tests/e2e/artifacts/the-letter/comparison-5-templates.png` |
| 17 | 2.124.441 | 2,03 | `982dc6a540` | `remediation-shots/classic-signature-body-1440.png` |
| 18 | 1.996.084 | 1,90 | `feb5a9dffc` | `tests/e2e/artifacts/the-noir/poc/light-leak-blend-check.png` |
| 19 | 1.811.514 | 1,73 | `fefb5457f7` | `tests/e2e/artifacts/the-riviera/desktop-fullpage-body.png` |
| 20 | 1.766.002 | 1,68 | `e7ff70779f` | `tests/e2e/artifacts/the-riviera/comparison-4-templates.png` |
| 21 | 1.760.366 | 1,68 | `5ba4486d7c` | `tests/e2e/artifacts/the-atelier/responsive/tablet-768-body.png` |
| 22 | 1.612.480 | 1,54 | `f3b1d86042` | `remediation-shots/classic-signature-body-768.png` |
| 23 | 1.610.536 | 1,54 | `f1d752b7f7` | `tests/e2e/artifacts/the-letter/responsive/tablet-768-body.png` |
| 24 | 1.398.659 | 1,33 | `2dffdd2da9` | `tests/e2e/artifacts/the-riviera/responsive/tablet-768-body.png` |
| 25 | 1.339.080 | 1,28 | `67ba1be55a` | `tests/e2e/artifacts/the-atelier/responsive/mobile-375-body.png` |
| 26 | 1.317.028 | 1,26 | `c96832a3aa` | `tests/e2e/artifacts/the-noir/sections/06-gallery.png` |
| 27 | 1.237.418 | 1,18 | `775edcf84c` | `tests/e2e/artifacts/the-garden/fullpage/the-garden-fullpage-mobile.png` |
| 28 | 1.211.117 | 1,16 | `e2b471b94d` | `src/assets/images/conservatory_courtyard_1798120367059.jpg` |
| 29 | 1.211.117 | 1,16 | `e2b471b94d` | `public/images/templates/botanical-sage-v2/conservatory-courtyard.jpg` |
| 30 | 1.186.988 | 1,13 | `167af5eccd` | `src/assets/images/wedding_the_garden_1798514620142.jpg` |
| 31 | 1.177.967 | 1,12 | `9aa8d09059` | `tests/e2e/artifacts/template-pilot/modes/the-heritage-cover-editor.png` |
| 32 | 1.177.061 | 1,12 | `f47b6161ad` | `src/assets/images/rt2_courtyard_arch_1798122137154.jpg` |
| 33 | 1.177.061 | 1,12 | `f47b6161ad` | `public/images/templates/rose-terracotta-v2/courtyard-arch.jpg` |
| 34 | 1.171.850 | 1,12 | `f12d69f91b` | `tests/e2e/artifacts/template-pilot/pilots/the-heritage-cover-desktop.png` |
| 35 | 1.171.850 | 1,12 | `f12d69f91b` | `tests/e2e/artifacts/template-pilot/modes/the-heritage-cover-preview.png` |
| 36 | 1.171.850 | 1,12 | `f12d69f91b` | `tests/e2e/artifacts/template-pilot/modes/the-heritage-cover-published.png` |
| 37 | 1.147.174 | 1,09 | `7b4e539e17` | `src/assets/images/conservatory_hero_1798120366436.jpg` |
| 38 | 1.147.174 | 1,09 | `7b4e539e17` | `public/images/templates/botanical-sage-v2/conservatory-hero.jpg` |
| 39 | 1.132.197 | 1,08 | `68643a174e` | `src/assets/images/wedding_the_garden_1798516291202.jpg` |
| 40 | 1.095.769 | 1,05 | `646e90b319` | `tests/e2e/artifacts/the-noir/sections/01-couple.png` |
| 41 | 1.091.817 | 1,04 | `6dbca1d8d5` | `tests/e2e/artifacts/template-pilot/modes/the-heritage-public-preview.png` |
| 42 | 1.076.620 | 1,03 | `918f24727d` | `src/assets/images/silk_burgundy_1798254925956.jpg` |
| 43 | 1.073.930 | 1,02 | `85de16154f` | `src/assets/images/wedding_rose_terracotta_1798513164508.jpg` |
| 44 | 1.060.047 | 1,01 | `e009fe1bad` | `tests/e2e/artifacts/the-letter/responsive/mobile-375-body.png` |
| 45 | 1.054.056 | 1,01 | `ebf24781e9` | `src/assets/images/rt2_terracotta_tile_strip_1798122136521.jpg` |
| 46 | 1.054.056 | 1,01 | `ebf24781e9` | `public/images/templates/rose-terracotta-v2/terracotta-tile.jpg` |
| 47 | 1.022.014 | 0,97 | `61d70b273e` | `src/assets/images/wedding_the_heritage_1798516289279.jpg` |
| 48 | 996.522 | 0,95 | `1986b89f21` | `src/assets/images/cypress_silk_1798120367024.jpg` |
| 49 | 996.522 | 0,95 | `1986b89f21` | `public/images/templates/botanical-sage-v2/cypress-silk.jpg` |
| 50 | 980.213 | 0,93 | `0a04817408` | `src/assets/images/wedding_sheet_heritage_1798598462176.jpg` |
| 51 | 979.616 | 0,93 | `5e3833167b` | `src/assets/images/cb2_pendopo_arch_1798571008963.jpg` |
| 52 | 973.886 | 0,93 | `9f81428e83` | `src/assets/images/wedding_the_heritage_1798514617916.jpg` |
| 53 | 971.968 | 0,93 | `5e27a33b6a` | `src/assets/images/wedding_sheet_venues_1798598461283.jpg` |
| 54 | 961.204 | 0,92 | `083d4c78b3` | `src/assets/images/heritage_engraved_wreath_1798090979938.jpg` |
| 55 | 938.427 | 0,89 | `94779f77ca` | `src/assets/images/wedding_sheet_details_1798598461921.jpg` |
| 56 | 919.083 | 0,88 | `250c979065` | `src/assets/images/pendopo_arch_1798254926509.jpg` |
| 57 | 915.611 | 0,87 | `70ade567e4` | `src/assets/images/wedding_the_riviera_1798516291047.jpg` |
| 58 | 912.107 | 0,87 | `ebe2310be0` | `tests/e2e/artifacts/the-atelier/_cmp_the-heritage.png` |
| 59 | 908.228 | 0,87 | `03c2823b2f` | `tests/e2e/artifacts/the-garden/compare/the-heritage-cover.png` |
| 60 | 906.851 | 0,86 | `fd8647d37a` | `src/assets/images/wedding_sheet_botanical_1798598458996.jpg` |
| 61 | 901.680 | 0,86 | `1c3ec93218` | `public/assets/aistudio/Screenshot_20261228_144456_Chrome_1c3ec932.jpg` |
| 62 | 897.670 | 0,86 | `2539bf28f0` | `src/assets/images/wedding_the_celebration_1798525121771.jpg` |
| 63 | 891.574 | 0,85 | `1bc8089ecb` | `tests/e2e/artifacts/the-letter/poc/alpha-swatch-check.png` |
| 64 | 883.797 | 0,84 | `639d3246ea` | `tests/e2e/artifacts/the-letter/_cmp_the-heritage.png` |
| 65 | 877.688 | 0,84 | `26347bc290` | `src/assets/images/wedding_coastal_navy_1798513165274.jpg` |
| 66 | 863.245 | 0,82 | `8c40cc4fec` | `tests/e2e/artifacts/the-atelier/sections/01-couple.png` |
| 67 | 861.645 | 0,82 | `4c4cab164a` | `src/assets/images/wedding_sheet_editorial_1798598461080.jpg` |
| 68 | 861.564 | 0,82 | `75514ca069` | `src/assets/images/wedding_the_letter_1798514621494.jpg` |
| 69 | 849.396 | 0,81 | `e2f92c21bf` | `src/assets/images/wedding_the_letter_1798516292891.jpg` |
| 70 | 846.895 | 0,81 | `28f55ba098` | `src/assets/images/wedding_sheet_modern_1798598461310.jpg` |
| 71 | 846.779 | 0,81 | `08b9c02e3e` | `src/assets/images/bone_paper_1798254928234.jpg` |
| 72 | 846.346 | 0,81 | `4867fef36a` | `tests/e2e/artifacts/the-riviera/responsive/mobile-375-body.png` |
| 73 | 842.562 | 0,80 | `ff67f47f02` | `src/assets/images/celebration_disco_bouquet_1798111855846.jpg` |
| 74 | 842.104 | 0,80 | `d345a361c3` | `src/assets/images/wedding_the_riviera_1798514620094.jpg` |
| 75 | 804.449 | 0,77 | `dd5c940a7b` | `src/assets/images/heritage_corner_scroll_1798091000105.jpg` |
| 76 | 803.236 | 0,77 | `aac7b99054` | `tests/e2e/artifacts/template-pilot/baseline/classic-signature-cover-desktop.png` |
| 77 | 794.286 | 0,76 | `c15988b76d` | `src/assets/images/wedding_the_magazine_1798516290713.jpg` |
| 78 | 791.617 | 0,75 | `da5fc93e55` | `src/assets/images/celebration_risograph_paper_1798111855266.jpg` |
| 79 | 779.862 | 0,74 | `52ac1419fb` | `tests/e2e/artifacts/the-atelier/poc/alpha-swatch-check.png` |
| 80 | 777.225 | 0,74 | `2170c60589` | `src/assets/images/wedding_editorial_gold_1798513162625.jpg` |
| 81 | 769.062 | 0,73 | `33ad532459` | `src/assets/images/garden_fern_corner_1798095070829.jpg` |
| 82 | 768.346 | 0,73 | `dc68ce1dd5` | `remediation-shots/classic-signature-cover-390.png` |
| 83 | 759.664 | 0,72 | `9cc5561cbe` | `src/assets/images/lt_postmark_ring_1798592633037.jpg` |
| 84 | 758.937 | 0,72 | `8178f47f20` | `tests/e2e/artifacts/the-noir/desktop-cover.png` |
| 85 | 757.436 | 0,72 | `6421f7adc6` | `src/assets/images/wedding_the_atelier_1798525122042.jpg` |
| 86 | 749.911 | 0,72 | `a346cc1ae2` | `src/assets/images/wedding_the_magazine_1798514619214.jpg` |
| 87 | 743.361 | 0,71 | `a7174558aa` | `docs/template-renaissance/phase-2c/cover-1440x900.png` |
| 88 | 737.813 | 0,70 | `dd6d889b1c` | `tests/e2e/artifacts/the-noir/desktop-cover-with-preview-bar.png` |
| 89 | 730.514 | 0,70 | `a1e50e8939` | `src/assets/images/limestone_grain_1798120365537.jpg` |
| 90 | 730.514 | 0,70 | `a1e50e8939` | `public/images/templates/botanical-sage-v2/limestone-grain.jpg` |
| 91 | 728.798 | 0,70 | `47f2fe670a` | `src/assets/images/rt2_olive_sprig_crest_1798122136697.jpg` |
| 92 | 725.195 | 0,69 | `3a1b1478ec` | `src/assets/images/garden_herbarium_paper_1798095073393.jpg` |
| 93 | 721.895 | 0,69 | `2213d972fd` | `src/assets/images/wedding_the_noir_1798525120825.jpg` |
| 94 | 720.737 | 0,69 | `9bcda053ad` | `tests/e2e/artifacts/template-pilot/fullpage/the-heritage-fullpage-desktop.png` |
| 95 | 718.143 | 0,68 | `84d16a9264` | `tests/e2e/artifacts/template-pilot/baseline/editorial-gold-cover-desktop.png` |
| 96 | 707.269 | 0,67 | `62fda353a5` | `src/assets/images/heritage_cotton_paper_1798090978938.jpg` |
| 97 | 703.143 | 0,67 | `1e5a753280` | `tests/e2e/artifacts/the-garden/modes/templates-gallery-10.png` |
| 98 | 702.122 | 0,67 | `c45443d998` | `src/assets/images/celebration_cake_centerpiece_1798111858184.jpg` |
| 99 | 697.835 | 0,67 | `603633b3ee` | `remediation-shots/classic-signature-body-390.png` |
| 100 | 691.610 | 0,66 | `4daec00c31` | `src/assets/images/heritage_floral_spray_1798090980632.jpg` |

---

## 6. Tests Asset Audit

Total isi folder `tests/`: **282 file, 173,21 MiB** (dan di root terdapat `remediation-shots/` `8,56 MiB` + `test-results/` `0,04 MiB`).

### 6.1 Konfigurasi Testing Aktif

- **Playwright (`playwright.config.ts`)**: `testDir: "./tests/e2e"`, `trace: "on-first-retry"`. **Tidak ada** pemakaian `toHaveScreenshot()`, `toMatchSnapshot()`, maupun folder baseline snapshot.
- **Vitest (`vitest.config.ts`)**: `include: ["src/**/*.test.ts"]` — hanya menjalankan unit test di `src/`.
- **Grep seluruh `tests/`, `src/`, `app/`, `scripts/`** terhadap `toHaveScreenshot|toMatchSnapshot`: **0 hasil**.

### 6.2 Pengelompokan Artefak & Test

| Kelompok | Jumlah File | Ukuran | Lokasi | Dipakai Test Aktif? | Referensi Kode / Skrip | Risiko Jika Dihapus |
|---|---:|---:|---|---|---|---:|
| **Kode Test Playwright & E2E Aktif** | 11 | 0,09 MiB | `tests/auth-lifecycle.e2e.mjs`, `tests/e2e/*.spec.ts` | **YA (Wajib dipertahankan)** | `package.json` (`test:e2e`) | **KRITIS** — merusak test suite |
| **ZIP Hasil Pengujian E2E** | 6 | 83,88 MiB | `tests/e2e/artifacts/{template-pilot/template-pilot-artifacts.zip, the-noir-artifacts.zip, the-garden/the-garden-artifacts.zip, the-letter/the-letter-artifacts.zip, the-atelier-artifacts.zip, the-riviera/the-riviera-artifacts.zip}` | **TIDAK** | Tidak direferensikan di kode/test mana pun | **RENDAH** — hanya arsip duplikat dari folder sebelahnya |
| **Screenshot & Artefak QA Template (`tests/e2e/artifacts`)** | 265 | 89,25 MiB | `tests/e2e/artifacts/{template-pilot, the-letter, the-garden, the-riviera, the-noir, the-atelier}/` (242 PNG, 6 JPG, 15 JSON, 2 HTML) | **TIDAK** | Hanya menjadi **output directory** skrip `scripts/qa-*.mjs`, `scripts/capture-template-comparison.mjs`, `scripts/build-visual-artifact-pack.mjs` | **RENDAH** — dapat diregenerasi skrip QA kapan saja |
| **Screenshot Hasil Playwright (`remediation-shots`)** | 29 | 8,56 MiB | `remediation-shots/*.png` | **TIDAK (Output)** | Ditulis oleh `tests/e2e/mobile-remediation.spec.ts:5` (`OUT_DIR`) | **RENDAH** — output run E2E, bukan input baseline |
| **Artefak Failure / Temporary (`test-results`)** | 3 | 0,04 MiB | `test-results/floating-elements-*/error-context.md` | **TIDAK (Output)** | Output default Playwright + `tests/e2e/templates-comprehensive.spec.ts:72` | **RENDAH** — file hasil gagal/run sementara |
| **Screenshot Baseline Visual Regression** | 0 | 0 MiB | — | — | Tidak ditemukan snapshot baseline | — |
| **Fixture Gambar / Audio / Video** | 0 | 0 MiB | — | — | Fixture E2E memakai aset `public/` (`wedding.mp3`, `/images/*`) | — |

---

## 7. Source Asset Audit

Total ukuran folder `src/`: **635 file, 59,10 MiB** (`61.969.642 B`).

### 7.1 Komposisi Aset di dalam `src/`

| Subfolder | Jumlah File | Ukuran | Jenis File | Status Referensi |
|---|---:|---:|---|---|
| `src/assets/images/` | 80 | **52,70 MiB** | 80 file `.jpg` (`1024×1024`, `896×1200`, `1200×896`, `1376×768`) | **0 referensi** di seluruh `src/`, `app/`, `scripts/`, `tests/`, `docs/` |
| `src/**` (kode aplikasi & test) | 555 | **6,40 MiB** | `.tsx`, `.ts` (termasuk `src/data/blur-placeholders.ts` `92 KB`) | **Aktif** (kode TypeScript/React + Vitest) |

- **Font di `src/`:** 0 file.
- **Audio di `src/`:** 0 file.
- **SVG di `src/`:** 0 file statis (hanya inline JSX SVG di komponen).
- **JSON berisi data visual di `src/`:** 0 file (`src/data/blur-placeholders.ts` berbentuk modul TypeScript `92.272 B` berisi data-URI JPEG `~16×12px`).

### 7.2 Analisis Kritis `src/assets/images/` (52,70 MiB)

1. **Bukan aset runtime yang di-import komponen:** Pencarian di seluruh `.ts`, `.tsx`, `.js`, `.mjs`, `.css`, `.json` membuktikan **0 dari 80 file** di `src/assets/images/` pernah di-`import` (baik statis maupun dinamis / `import.meta.glob`).
2. **Sifat file:** Berupa file master AI image generation mentah dengan penamaan timestamp `*_1798*.jpg`, antara lain:
   - Contact sheet mentah: `wedding_sheet_heritage_1798598462176.jpg` (`980 KB`), `wedding_sheet_venues_1798598461283.jpg` (`972 KB`), `wedding_sheet_details_1798598461921.jpg` (`938 KB`), `wedding_sheet_botanical_1798598458996.jpg` (`907 KB`), `wedding_sheet_editorial_1798598461080.jpg` (`862 KB`), `wedding_sheet_modern_1798598461310.jpg` (`847 KB`), `hr_engraving_sheet1_*.jpg`, `rt2_mediterranean_sheet*.jpg`, dll.
   - **6 file di antaranya adalah duplikat byte-for-byte (SHA-256 identik)** dari file produksi yang sudah disalin ke `public/images/templates/` (`6,02 MiB` terbuang):
     - `src/assets/images/conservatory_courtyard_1798120367059.jpg` == `public/images/templates/botanical-sage-v2/conservatory-courtyard.jpg` (`1.211.117 B`)
     - `src/assets/images/rt2_courtyard_arch_1798122137154.jpg` == `public/images/templates/rose-terracotta-v2/courtyard-arch.jpg` (`1.177.061 B`)
     - `src/assets/images/conservatory_hero_1798120366436.jpg` == `public/images/templates/botanical-sage-v2/conservatory-hero.jpg` (`1.147.174 B`)
     - `src/assets/images/rt2_terracotta_tile_strip_1798122136521.jpg` == `public/images/templates/rose-terracotta-v2/terracotta-tile.jpg` (`1.054.056 B`)
     - `src/assets/images/cypress_silk_1798120367024.jpg` == `public/images/templates/botanical-sage-v2/cypress-silk.jpg` (`996.522 B`)
     - `src/assets/images/limestone_grain_1798120365537.jpg` == `public/images/templates/botanical-sage-v2/limestone-grain.jpg` (`730.514 B`)
3. **Kesimpulan lokasi:** File di `src/assets/images/` **tidak perlu dipindahkan ke `public/`** karena 6 file sudah berada di `public/images/templates/` dan 74 file lainnya adalah sumber mentah/sheet yang seharusnya dikeluarkan dari repo kode (diarsipkan di luar Git/cloud storage desain).

---

## 8. Public Asset Audit

Total isi folder `public/`: **376 file, 35,88 MiB** (`37.623.151 B`).

### 8.1 Pengelompokan Aset Produksi

| Kategori | Jumlah File | Ukuran (MiB) | Format | Status Penggunaan |
|---|---:|---:|---|---|
| **Foto Template Mempelai, Cover, Galeri & OG (`public/assets/wedding/*`)** | 195 | 12,23 MiB | 180 `.webp` + 15 `.jpg` (`og-*`) | **Aktif** via `makeSuite(id)` di `src/modules/invitations/templates-catalog.ts` |
| **Ornamen, Tekstur, Background & Thumbnail Template (`public/images/templates/*`)** | 156 | 11,66 MiB | 131 `.webp`, 22 `.jpg`, 3 `.png` | **152 Aktif**, **4 Legacy Unused** (`heritage-*`) |
| **Musik Latar (`public/audio/*`)** | 3 | 9,56 MiB | `.mp3` (2 AAC-in-M4A + 1 MP3) | **Aktif** via `music-library.ts`, `seeds/nadia-dimas.ts`, `invitation.ts` |
| **Screenshot Stray (`public/assets/aistudio/*`)** | 2 | 1,16 MiB | 2 `.jpg` (`1080×2340`) | **Tidak terpakai** (0 referensi) |
| **Foto Legacy Root (`public/images/*.jpg`)** | 9 | 0,83 MiB | 9 `.jpg` (`1200×1800`, Q=50) | Sebagian dipakai test/fallback (`templates-catalog.ts`, `parity.test.ts`, migrasi `021`) |
| **Font Kustom (`public/*.otf|ttf`, `public/fonts/*`)** | 4 | 0,37 MiB | 2 `.otf`, 2 `.ttf` | **Aktif** (`globals.css`, `icon.tsx`, `apple-icon.tsx`, `invitation-og.tsx`) |
| **OG Fallback (`public/og-image.jpg`)** | 1 | 0,06 MiB | `.jpg` (`1200×630` progressive) | **Aktif** (`src/data/invitation.ts`, `src/lib/og/invitation-og.tsx`) |
| **Lirik (`public/lyrics/wedding3.lrc`)** | 1 | <0,01 MiB | `.lrc` (`1.981 B`) | **Aktif** (`music-library.ts`, `supabase-music.ts`) |
| **Starter SVG (`public/{file,globe,next,vercel,window}.svg`)** | 5 | <0,01 MiB | `.svg` (`3.314 B`) | **Tidak terpakai** (0 referensi, sisa boilerplate Next.js) |
| **Aset PhotoBooth** | 0 | 0 MiB | — | PhotoBooth memakai rendering Canvas/vector/CSS (`photobooth.test.ts:389`) |

### 8.2 Verifikasi Khusus `public/images/tanpabg`

- **Status di repository saat ini:** Direktori `public/images/tanpabg/` **TIDAK ADA** (`exists: False`), dan **0 referensi kode** ke `tanpabg` tersisa di `src/` maupun `app/`.
- **Bukti historis:** `docs/architecture/legacy-asset-inventory.md` dan `docs/architecture/current-state.md` mencatat bahwa sebelumnya `src/data/invitation.ts` menunjuk ke `/images/tanpabg/{cover,groom,bride,1,2,3}.png`, dan `public/images/*.jpg` berukuran `4480×6720` (~2,2 MB per file). Pada kondisi repository saat ini:
  - `src/data/invitation.ts` sudah dimigrasikan ke `/assets/wedding/editorial-gold/*.webp`.
  - `public/images/{bride,groom,gallery-0..6}.jpg` sudah di-downscale menjadi `1200×1800` JPEG Q=50 (`80–113 KiB` per file).
  - `public/og-image.jpg` sudah berupa progressive JPEG `1200×630` (`61.818 B`), bukan SVG tersamar lagi.

### 8.3 Daftar Gambar Besar (`>= 200 KiB`) di `public/`

| Path | Format | Ukuran | Dimensi | Warna / Alpha | SHA-256 (12 char) | Keterangan |
|---|---|---:|---|---|---|---|
| `public/images/templates/botanical-sage-v2/conservatory-courtyard.jpg` | JPEG (Q=100) | 1,16 MiB (`1.211.117 B`) | `1200×896` | sRGB / `alpha=False` | `e2b471b94d7a` | Duplikat dgn `src/assets/images/` |
| `public/images/templates/rose-terracotta-v2/courtyard-arch.jpg` | JPEG (Q=100) | 1,12 MiB (`1.177.061 B`) | `896×1200` | sRGB / `alpha=False` | `f47b6161ad03` | Duplikat dgn `src/assets/images/` |
| `public/images/templates/botanical-sage-v2/conservatory-hero.jpg` | JPEG (Q=100) | 1,09 MiB (`1.147.174 B`) | `896×1200` | sRGB / `alpha=False` | `7b4e539e17f2` | Duplikat dgn `src/assets/images/` |
| `public/images/templates/rose-terracotta-v2/terracotta-tile.jpg` | JPEG (Q=100) | 1,01 MiB (`1.054.056 B`) | `1024×1024` | sRGB / `alpha=False` | `ebf24781e910` | Duplikat dgn `src/assets/images/` |
| `public/images/templates/botanical-sage-v2/cypress-silk.jpg` | JPEG (Q=100) | 0,95 MiB (`996.522 B`) | `1024×1024` | sRGB / `alpha=False` | `1986b89f2179` | Duplikat dgn `src/assets/images/` |
| `public/assets/aistudio/Screenshot_20261228_144456_Chrome_1c3ec932.jpg` | JPEG | 0,86 MiB (`901.680 B`) | `1080×2340` | sRGB / `alpha=False` | `1c3ec932184a` | Screenshot Chrome tak terpakai |
| `public/images/templates/botanical-sage-v2/limestone-grain.jpg` | JPEG (Q=100) | 0,70 MiB (`730.514 B`) | `1024×1024` | sRGB / `alpha=False` | `a1e50e8939dd` | Duplikat dgn `src/assets/images/` |
| `public/assets/aistudio/Screenshot_20261228_144506_Chrome_86bb32c0.jpg` | JPEG | 0,30 MiB (`315.575 B`) | `1080×2340` | sRGB / `alpha=False` | `86bb32c0f6a6` | Screenshot Chrome tak terpakai |
| `public/images/templates/riviera-amalfi-villa.webp` | WebP | 0,21 MiB (`220.664 B`) | `960×719` | sRGB / `alpha=False` | `7a82551f1731` | Aset foto aktif `the-riviera` |
| `public/images/templates/balai-keraton/pendopo-arch.jpg` | JPEG (Q=63) | 0,21 MiB (`215.937 B`) | `896×1200` | sRGB / `alpha=False` | `4da99d26c5df` | Aset arsitektur aktif `classic-burgundy-v2` |

### 8.4 Aset Transparan & Dimensi Seragam di `public/`

- **Ornamen Transparan (`alpha=True`, `srgba`):**
  - Terdapat **3 file PNG** yang seluruhnya berada di root `public/images/templates/` dan **sudah tidak direferensikan** karena digantikan versi `.webp` di `public/images/templates/the-heritage/`:
    - `public/images/templates/heritage-wreath.png` (`123.854 B`, `412×439`, `srgba`)
    - `public/images/templates/heritage-floral-spray.png` (`52.776 B`, `680×172`, `srgba`)
    - `public/images/templates/heritage-corner-scroll.png` (`48.438 B`, `240×255`, `srgba`)
  - Ornamen aktif seluruh template (79 file `.webp` dengan `alpha=True`, `srgba`) berukuran sangat efisien: mayoritas `8–60 KiB`, dengan hanya 5 ornamen berukuran `100–192 KiB` (`the-letter/postmark-ring.webp` `192,2 KiB`, `atelier-ink-brush.webp` `177,9 KiB`, `the-riviera/coastal-shell-stamp.webp` `134,6 KiB`, `garden-fern-corner.webp` `110,1 KiB`, `rose-terracotta-v2/olive-rose-sprig.webp` `101,3 KiB`, `the-riviera/majolica-corner.webp` `100,3 KiB`).
- **Dimensi Seragam di `public/assets/wedding/`:**
  - Setiap template memiliki dimensi seragam per peran slot: `cover.webp` (`800×1067`), `bride.webp` (`800×1067`), `groom.webp` (`800×1067`), `card.webp` (`800×1000`), `couple.webp` (`800×1000`), `detail-square.webp` (`900×900`), `moment-wide.webp` (`1200×675`), `og-*.jpg` (`1200×630`).
  - **Tidak ada duplikasi visual lintas template** (setiap template menggunakan foto berbeda yang disesuaikan palet & tema masing-masing). Duplikasi SHA-256 hanya terjadi **di dalam template yang sama** (lihat Bagian 10).

---

## 9. Docs Asset Audit

Total isi folder `docs/`: **509 file, 40,56 MiB** (`42.526.258 B`), ditambah 4 dokumen audit `.md` di root repository (`98,0 KiB`).

### 9.1 Komposisi File di `docs/`

- **`.png`**: 162 file (`21,04 MiB`)
- **`.jpg`**: 212 file (`11,29 MiB`)
- **`.zip`**: 1 file (`7,34 MiB` — `docs/template-renaissance/template-renaissance-artifacts.zip`)
- **`.md`**: 126 file (`0,76 MiB` — hanya **1,87%** dari total folder `docs/`)
- **`.json`**: 8 file (`0,12 MiB`)
- **`.pdf`**: 0 file

### 9.2 Klasifikasi Dokumentasi & Artefak

| Klasifikasi | Lokasi | Jumlah File | Ukuran | Keterangan |
|---|---|---:|---:|---|
| **1. Dokumentasi Aktif** | `docs/{SUPABASE_SETUP.md, GOOGLE_OAUTH_SETUP.md, WHATSAPP.md}`, `docs/architecture/*.md` (14), `docs/commercial/*.md` (10), `docs/security/*.md` (2), `docs/product/*.md` (3), `docs/roadmap/*.md` (2), `docs/guest-management/*.md` (2), `docs/guest-experience-theming/*.md` (4) | 41 | 0,38 MiB | Panduan setup, arsitektur, skema bisnis & keamanan aktif (**Pertahankan**) |
| **2. Referensi Historis Berguna (Markdown)** | `docs/template-renaissance/*.md` (14 root + laporan fase), `docs/photobooth-studio/README.md`, `docs/product-renaissance/*.md` (27), `docs/platform-renaissance/*.md` (6), `docs/photobooth-publishing-renaissance/*.md` (7), `docs/ux-audit/*.md`, `docs/ux-consolidation/*.md`, root `AUDIT-*.md` & `REFACTORING-FINAL-PLAN.md` | 89 | 0,48 MiB | Rekaman keputusan arsitektur & audit lama — ukuran sangat kecil (**Pertahankan**) |
| **3. Artefak QA (Screenshot & JSON)** | `docs/template-renaissance/{artifacts, phase-2, phase-2b, phase-2c, phase-2d, phase-2j}/` (371 PNG/JPG/JSON) & `docs/photobooth-studio/{evidence, modal-refinement, wall-integration}/` (40 PNG/JSON) | 411 | **32,55 MiB** | Bukti visual eksekusi QA fase lampau (bukan bagian runtime) |
| **4. Arsip Berpotensi Dipindah Keluar Repo** | `docs/template-renaissance/template-renaissance-artifacts.zip` | 1 | **7,34 MiB** | ZIP duplikat dari `docs/template-renaissance/artifacts/` (`164` entri) |
| **5. Duplikasi Dokumentasi / Evidence** | 30 pasang PNG duplikat (SHA-256) di `docs/template-renaissance/phase-2j/evidence/` & `phase-2/screenshots/` + duplikasi isi ZIP vs folder `artifacts/` | 30 pasang + 1 ZIP | **2,90 MiB** (PNG) + **7,34 MiB** (ZIP) | Contoh: `*-floatingbar-open.png` == `*-nav-mobile.png`, `*-cover-mobile.png` == `*-mobile-cover.png` |

---

## 10. Duplicate Asset Analysis

Analisis SHA-256 di seluruh working tree (`2.064` file) menemukan:
- **70 grup hash duplikat** yang melibatkan **144 file** (**74 salinan redundan**).
- Total ruang terbuang murni akibat duplikasi biner identik: **14,17 MiB** (`14.856.610 byte`) — **belum termasuk** 7 file `.zip` (`91,22 MiB`) yang membungkus salinan file yang sudah ada di folder sebelahnya!

### 10.1 Ringkasan Grup Duplikat per Kategori

| Kombinasi Lokasi | Grup Hash | Salinan Redundan | Ruang Terbuang | Contoh Bukti |
|---|---:|---:|---:|---|
| **`public/` + `src/`** | 6 | 6 | **6,02 MiB** (`6.316.444 B`) | `src/assets/images/conservatory_courtyard_1798120367059.jpg` == `public/images/templates/botanical-sage-v2/conservatory-courtyard.jpg` (`e2b471b94d7a`) |
| **`tests/` internal** | 3 | 7 | **3,70 MiB** (`3.877.089 B`) | `the-heritage-cover-{desktop,preview,published}.png` (3x, `f12d69f91bbf`); `the-magazine-cover-{desktop,editor,preview,published}.png` (4x, `fce7ec7ce80a`); `the-garden` (3x) |
| **`docs/` internal** | 30 | 30 | **2,90 MiB** (`3.044.591 B`) | 29 pasang di `phase-2j/evidence/` (`*-nav-mobile.png` == `*-floatingbar-open.png`, dll.) + 1 pasang identik `before/after` di `phase-2/screenshots/` |
| **`public/assets/wedding/` internal** | 28 | 28 | **1,54 MiB** (`1.612.942 B`) | `the-riviera/{detail-square,gallery-03}.webp` (`f18ea826d0c6`), `botanical-sage/{card,couple}.webp` (`d54991d5118b`), `coastal-navy/{detail-square,gallery-04}.webp` (`b6b4dc55e9a3`), dll. |
| **`supabase/` + `<root>`** | 1 | 1 | **<0,01 MiB** (`3.205 B`) | `table.json` == `supabase/snapshots/pg_policies.json` (`c26e3563ab8f`) |
| **`app/` OpenGraph & Twitter** | 2 | 2 | **<0,01 MiB** (`2.339 B`) | `app/{opengraph,twitter}-image.tsx` & `app/[guest]/{opengraph,twitter}-image.tsx` (**Sengaja / Konvensi Next.js — Jangan dihapus**) |

---

## 11. Image Optimization Opportunities

### 11.1 Foto & Background Non-Transparan

- **Temuan Prioritas Tinggi (6 JPEG `Q=100` di `public/images/templates/`):**
  - `botanical-sage-v2/conservatory-courtyard.jpg` (`1.211 KB`, `1200×896`, Q=100)
  - `rose-terracotta-v2/courtyard-arch.jpg` (`1.177 KB`, `896×1200`, Q=100)
  - `botanical-sage-v2/conservatory-hero.jpg` (`1.147 KB`, `896×1200`, Q=100)
  - `rose-terracotta-v2/terracotta-tile.jpg` (`1.054 KB`, `1024×1024`, Q=100)
  - `botanical-sage-v2/cypress-silk.jpg` (`997 KB`, `1024×1024`, Q=100)
  - `botanical-sage-v2/limestone-grain.jpg` (`731 KB`, `1024×1024`, Q=100)
  - **Evaluasi:** JPEG Quality 100 tidak memberikan keunggulan visual yang terukur dibanding WebP Q=82–85 atau JPEG progresif Q=82–85, namun membuat ukuran file **6–12× lebih besar**. Sebagai pembanding, `balai-keraton/bone-paper.jpg` (`480×480`, Q=86) hanya `11 KB`. Konversi ke WebP Q=82–85 (atau AVIF fallback via `next/image`) berpotensi menghemat **~5,2–5,5 MiB** di `public/`.
- **Status Next.js Image Optimization (`next.config.ts` & penggunaan di `src/`):**
  - `next.config.ts` sudah mengaktifkan `images.localPatterns` dan `remotePatterns` (tanpa `unoptimized: true`), dan `75` file di `src/` memakai `next/image`.
  - Namun masih ada **46 tag `<img>` mentah** dan **74 penggunaan CSS `backgroundImage`/`url(...)`** pada komponen template/preview, sehingga aset background seperti `cypress-silk.jpg` atau `limestone-grain.jpg` dikirim langsung tanpa transformasi AVIF/WebP otomatis oleh Next.js Image Optimizer.
- **Foto `public/assets/wedding/` (`180` WebP, `11,24 MiB` + `15` `og-*.jpg`, `0,99 MiB`):**
  - Mayoritas sudah sangat efisien (`25–95 KiB` pada dimensi `800×1000` / `800×1067` / `900×900` / `1200×675`).
  - Hanya 17 file WebP foto mempelai/galeri yang melebihi `100 KiB` (maksimum `133,6 KiB` pada `botanical-sage/gallery-01.webp`). Re-kompresi hanya bernilai marjinal dan **wajib visual comparison** agar tidak merusak gradasi kulit/kain.

### 11.2 Ornamen Transparan & Siluet

- **Ornamen aktif (79 WebP `srgba`):** Sudah dikonversi ke WebP dengan alpha channel. Mayoritas berukuran `3–60 KiB`.
- **Kandidat optimasi selektif (>100 KiB):**
  - `public/images/templates/the-letter/postmark-ring.webp` (`196,8 KB`, `480×479`, `srgba`) — sangat besar untuk ukuran `480×479`; kemungkinan memakai WebP lossless. Evaluasi konversi ke WebP lossy-alpha Q=85–90 atau SVG jika murni garis/stempel.
  - `public/images/templates/atelier-ink-brush.webp` (`182,1 KB`, `717×725`, `srgba`).
  - `public/images/templates/the-riviera/coastal-shell-stamp.webp` (`137,8 KB`, `478×480`, `srgba`).
  - `public/images/templates/garden-fern-corner.webp` (`112,7 KB`, `620×839`, `srgba`).
  - `public/images/templates/the-riviera/majolica-corner.webp` (`102,7 KB`, `676×680`, `srgba`).
  - `public/images/templates/rose-terracotta-v2/olive-rose-sprig.webp` (`103,8 KB`, `635×717`, `srgba`).
- **Catatan Aset Siluet/Mempelai Ber-Alpha:** Karena `/images/tanpabg/*.png` sudah tidak ada di repository, seluruh foto mempelai saat ini berupa WebP non-transparan (`alpha=False`) sehingga risiko kerusakan tepi rambut/kerudung pada alpha channel tidak lagi menjadi isu pada foto mempelai aktif—tetapi tetap berlaku untuk 79 ornamen WebP `srgba` (tidak boleh dikonversi ke JPEG atau dikompresi agresif tanpa inspeksi tepi transparansi).

---

## 12. Audio Optimization Opportunities

Hasil inspeksi `ffprobe` terhadap seluruh file di `public/audio/`:

| File | Ukuran | Durasi | Format Kontainer Aktual | Codec | Bitrate | Sample Rate / Channel | Status Penggunaan |
|---|---:|---:|---|---|---:|---|---|
| `public/audio/wedding.mp3` | 3,35 MiB (`3.513.661 B`) | 217,06 detik (3m37s) | **`mov,mp4,m4a,3gp,3g2,mj2`** | **`aac`** | 129,5 kbps | 44.100 Hz / Stereo | Aktif (`music-library.ts`, `seeds/nadia-dimas.ts`) |
| `public/audio/wedding2.mp3` | 3,31 MiB (`3.472.729 B`) | 214,53 detik (3m35s) | **`mov,mp4,m4a,3gp,3g2,mj2`** | **`aac`** | 129,5 kbps | 44.100 Hz / Stereo | Aktif (`music-library.ts`) |
| `public/audio/wedding3.mp3` | 2,90 MiB (`3.041.625 B`) | 190,07 detik (3m10s) | `mp3` | `mp3` | 128,0 kbps | 44.100 Hz / Stereo | Aktif (`invitation.ts`, `music-library.ts`, `wedding3.lrc`) |

### Temuan Penting Audio

1. **Ketidaksesuaian Ekstensi vs Kontainer:** `wedding.mp3` dan `wedding2.mp3` sebenarnya adalah file **MP4/M4A berkodek AAC** yang dinamai `.mp3`. Server statis mengirimkannya dengan `Content-Type: audio/mpeg`, yang berisiko gagal diputar di browser/WebView tertentu yang ketat terhadap MIME/header sniffing.
2. **Tidak ada duplikasi:** Ketiga file memiliki hash SHA-256, durasi, dan ukuran yang berbeda.
3. **Peluang Optimasi:** Untuk musik latar undangan berdurasi ~3–3,5 menit, transcoding standar ke **96 kbps AAC (`.m4a`)** atau **96–112 kbps MP3 stereo** (atau 64–96 kbps Opus dengan fallback MP3) berpotensi menghemat **~2,0–2,6 MiB** dari total `9,56 MiB`, sekaligus memperbaiki kesesuaian ekstensi-kontainer.

---

## 13. Template Asset Architecture

`src/templates/registry.ts` mendaftarkan **15 template aktif** beserta **4 snapshot versi v1 terarsip** (`botanical-sage@1.0.0`, `classic-burgundy@1.0.0`, `rose-terracotta@1.0.0`, `classic-signature@1.0.0`) untuk menjaga kompabilitas undangan lama yang ter-pin.

### 13.1 Arsitektur Bersama (Shared Layer)

- **Shared Runtime & Primitives (`src/templates/shared/`):** `FloatingBarNav.tsx`, `capabilities.ts`, `contracts.ts`, `default-copy.ts`, `feature-adapters.ts`, `hooks.tsx`, `motion-presets.tsx`, `navigation.ts`, `normalization.ts` — digunakan oleh seluruh 15 template.
- **Shared Section Components (`src/templates/components/`):** `TemplateClosing.tsx`, `TemplateCouple.tsx`, `TemplateEventDetails.tsx`, `TemplateGallery.tsx`.
- **Motion Library:** Seluruh 15 template menggunakan `motion/react` (melalui `templates/shared` atau impor langsung); `classic-signature-v2` juga mengimpor `gsap` (`@gsap/react`).
- **Font Architecture:**
  - `app/layout.tsx` memuat **26 keluarga Google Font** via `next/font/google` (`Cormorant Garamond`, `DM Sans`, `Playfair Display`, `Cinzel`, `Plus Jakarta Sans`, `Lora`, `Pinyon Script`, `Bodoni Moda`, `Marcellus`, `Libre Baskerville`, `Fraunces`, `Source Serif 4`, `IBM Plex Mono`, `Italiana`, `Outfit`, `Gilda Display`, `La Belle Aurore`, `EB Garamond`, `Syne`, `Bricolage Grotesque`, `Antonio`, `Instrument Serif`, `Oswald`, `Manrope`, `Unbounded`, `Chivo`, `Space Mono`).
  - `app/globals.css` memuat **3 font lokal** via `@font-face`: `/SymphonieCalligraphyDEMO-Regular.otf` (`98 KB`), `/Mollani-Regular.ttf` (`82 KB`), `/Maellen-e9j06.otf` (`166 KB`), plus `/fonts/DMSans-Regular.ttf` (`33 KB`) khusus untuk generator OG image (`src/lib/og/invitation-og.tsx`).

### 13.2 Pemetaan Aset per Template (15 Template)

Setiap template memakai **12 foto mempelai/galeri unik** di `public/assets/wedding/<slug>/` + `og-<slug>.jpg` di `public/assets/wedding/social/` (melalui `makeSuite(id)`), serta ornamen/tekstur masing-masing di `public/images/templates/`:

| # | Slug Template | Folder Implementasi Aktif | Aset Ornamen/Tekstur Spesifik (`public/images/templates/...`) | Aset Foto Wedding |
|---:|---|---|---|---|
| 1 | `botanical-sage` | `src/templates/botanical-sage-v2/` (+ arsip v1 `botanical-sage/`) | `botanical-sage-v2/*` (10 file: `4,06 MiB` — termasuk 4 JPEG Q=100) | `assets/wedding/botanical-sage/` (`1,24 MiB`) |
| 2 | `editorial-gold` | `src/templates/editorial-gold/` | `editorial-gold/*` (9 file: `0,20 MiB`) | `assets/wedding/editorial-gold/` (`0,73 MiB`) |
| 3 | `minimal-ivory` | `src/templates/minimal-ivory/` | `minimal-ivory/*` (8 file: `0,15 MiB`) | `assets/wedding/minimal-ivory/` (`0,45 MiB`) |
| 4 | `rose-terracotta` | `src/templates/rose-terracotta-v2/` (+ arsip v1 `rose-terracotta/`) | `rose-terracotta-v2/*` (15 file: `2,38 MiB` — termasuk 2 JPEG Q=100) | `assets/wedding/rose-terracotta/` (`1,02 MiB`) |
| 5 | `coastal-navy` | `src/templates/coastal-navy/` | `coastal-navy/*` (9 file: `0,28 MiB`) | `assets/wedding/coastal-navy/` (`0,60 MiB`) |
| 6 | `classic-burgundy` | `src/templates/classic-burgundy-v2/` (+ arsip v1 `classic-burgundy/`) | `classic-burgundy-v2/*` (6 file: `0,14 MiB`) + `balai-keraton/*` (3 file: `0,23 MiB`) | `assets/wedding/classic-burgundy/` (`1,03 MiB`) |
| 7 | `classic-signature` | `src/templates/classic-signature-v2/` (+ arsip v1 `classic-signature/`) | `classic-signature-v2/*` (8 file: `0,27 MiB`) | `assets/wedding/classic-signature/` (`0,73 MiB`) |
| 8 | `the-heritage` | `src/templates/the-heritage/` | `the-heritage/*` (10 file: `0,26 MiB`) | `assets/wedding/the-heritage/` (`0,78 MiB`) |
| 9 | `the-magazine` | `src/templates/the-magazine/` | `the-magazine/*` (9 file: `0,12 MiB`) | `assets/wedding/the-magazine/` (`0,48 MiB`) |
| 10 | `the-garden` | `src/templates/the-garden/` | `the-garden/*` (4) + root `garden-*.webp` (5) (`~0,46 MiB`) | `assets/wedding/the-garden/` (`0,96 MiB`) |
| 11 | `the-riviera` | `src/templates/the-riviera/` | `the-riviera/*` (4) + root `riviera-*.webp` (4) (`~0,89 MiB`) | `assets/wedding/the-riviera/` (`1,10 MiB`) |
| 12 | `the-letter` | `src/templates/the-letter/` | `the-letter/*` (4) + root `letter-*.webp` (4) (`~0,43 MiB`) | `assets/wedding/the-letter/` (`0,61 MiB`) |
| 13 | `the-atelier` | `src/templates/the-atelier/` | `the-atelier/*` (4) + root `atelier-*.webp` (4) (`~0,37 MiB`) | `assets/wedding/the-atelier/` (`0,43 MiB`) |
| 14 | `the-noir` | `src/templates/the-noir/` | `the-noir/*` (5) + root `noir-*.webp` (4) (`~0,26 MiB`) | `assets/wedding/the-noir/` (`0,38 MiB`) |
| 15 | `the-celebration` | `src/templates/the-celebration/` | `the-celebration/*` (4) + root `celebration-*.webp` (4) (`~0,47 MiB`) | `assets/wedding/the-celebration/` (`0,72 MiB`) |

**Catatan Penting Arsitektur:**
- **Tidak ada duplikasi aset antar-template:** Seluruh 15 template memuat aset spesifik identitasnya sendiri dan **tidak saling memuat ulang file template lain** saat satu undangan dirender (kecuali halaman komparasi `/e2e/template-compare` atau galeri `/templates` yang memang menampilkan thumbnail `thumb-*.jpg`, total hanya `0,50 MiB` untuk 15 thumbnail).
- **Split folder root vs subfolder:** Template 10–15 meletakkan 4 aset awal langsung di `public/images/templates/<prefix>-*.webp` dan 4–5 aset tambahan di `public/images/templates/<slug>/*.webp`. Keduanya aktif direferensikan—**jangan dipindahkan tanpa memperbarui URL di masing-masing file template**.

---

## 14. Unused Asset Candidates

Berikut kandidat file/folder yang terbukti tidak dipakai oleh aplikasi runtime maupun test aktif:

| Kandidat Path | Jumlah File | Ukuran | Penggunaan Aktual (Verifikasi) | Alasan & Risiko | Confidence |
|---|---:|---:|---|---|---|
| `tests/e2e/artifacts/*.zip` (6 file ZIP) | 6 | 83,88 MiB | 0 referensi di seluruh repo | Arsip ZIP duplikat dari screenshot di folder yang sama; Risiko: **Rendah** | **Tinggi** |
| `tests/e2e/artifacts/{template-pilot,the-*}/` | 265 | 89,25 MiB | Hanya output skrip `scripts/qa-*.mjs` | Tidak dibaca test/aplikasi; dapat diregenerasi; Risiko: **Rendah** | **Tinggi** |
| `src/assets/images/` (80 JPG mentah `1798*`) | 80 | 52,70 MiB | 0 referensi di kode/test/docs; 6 duplikat `public/` | Sumber mentah/contact sheet AI yang tidak pernah di-import; Risiko: **Rendah** | **Tinggi** |
| `docs/template-renaissance/template-renaissance-artifacts.zip` | 1 | 7,34 MiB | 0 referensi | Arsip ZIP duplikat dari `docs/template-renaissance/artifacts/`; Risiko: **Rendah** | **Tinggi** |
| `docs/template-renaissance/{artifacts,phase-2*}/` (PNG/JPG/JSON saja) | 371 | 30,52 MiB | Bukti QA fase desain lampau | Bukan runtime/test; `.md` tetap dipertahankan; Risiko: **Rendah** | **Tinggi** |
| `docs/photobooth-studio/{evidence,modal-refinement,wall-integration}/` (PNG/JSON) | 40 | 2,03 MiB | Bukti QA PhotoBooth lampau | Bukan runtime/test; `README.md` tetap dipertahankan; Risiko: **Rendah** | **Tinggi** |
| `remediation-shots/*.png` | 29 | 8,56 MiB | Output `tests/e2e/mobile-remediation.spec.ts` | Output hasil test, bukan input baseline; Risiko: **Rendah** | **Tinggi** |
| `test-results/*` | 3 | 0,04 MiB | Output Playwright error context | Artefak runtime test sementara; Risiko: **Rendah** | **Tinggi** |
| `public/assets/aistudio/Screenshot_*.jpg` | 2 | 1,16 MiB | 0 referensi di seluruh repo | Screenshot Chrome Android (`1080×2340`) tak sengaja masuk `public/`; Risiko: **Rendah** | **Tinggi** |
| `public/images/templates/heritage-{wreath,floral-spray,corner-scroll}.png` & `heritage-cotton-paper.jpg` | 4 | 0,28 MiB | 0 referensi di kode/test/sql | Digantikan oleh `public/images/templates/the-heritage/*.webp`; Risiko: **Rendah** | **Tinggi** |
| `public/{file,globe,next,vercel,window}.svg` | 5 | 0,003 MiB | 0 referensi di kode/test | Sisa template `create-next-app`; Risiko: **Rendah** | **Tinggi** |
| `table.json` (root) | 1 | 0,003 MiB | 0 referensi kode; duplikat `supabase/snapshots/pg_policies.json` | File dump root duplikat; Risiko: **Sedang** (pastikan bukan acuan manual) | **Sedang** |
| `public/images/gallery-{4,5,6}.jpg` | 3 | 0,26 MiB | 0 referensi kode saat ini (`gallery-0..3` ada di migrasi/test) | Kemungkinan sisa set 7 foto lama; **Verifikasi database live** sebelum hapus | **Sedang** |

---

## 15. Risk Assessment

| Parameter | Nilai per Kelompok Utama |
|---|---|
| **Hapus `tests/e2e/artifacts/*.zip` & `docs/*.zip`** | Ukuran: `91,22 MiB` \| Usage: Tidak aktif \| Risiko: **Rendah** \| Dampak Visual/Fungsional: **Tidak ada** \| Confidence: **Tinggi** |
| **Hapus/Gitignore output `tests/e2e/artifacts/`, `remediation-shots/`, `test-results/`** | Ukuran: `97,85 MiB` (di luar ZIP) \| Usage: Output QA (`scripts/qa-*.mjs`, E2E) \| Risiko: **Rendah** \| Dampak Visual/Fungsional: **Tidak ada** \| Confidence: **Tinggi** |
| **Arsipkan & hapus `src/assets/images/`** | Ukuran: `52,70 MiB` \| Usage: Tidak aktif (0 import) \| Risiko: **Rendah** \| Dampak Visual/Fungsional: **Tidak ada** (simpan cadangan di cloud desain jika sheet mentah masih dibutuhkan tim kreatif) \| Confidence: **Tinggi** |
| **Arsipkan screenshot/JSON QA di `docs/` (pertahankan semua `.md`)** | Ukuran: `32,55 MiB` \| Usage: Referensi QA historis \| Risiko: **Rendah** \| Dampak Visual/Fungsional: **Tidak ada** \| Confidence: **Tinggi** |
| **Hapus `public/assets/aistudio/`, 4 `heritage-*` legacy, 5 starter `.svg`** | Ukuran: `1,44 MiB` \| Usage: Tidak aktif \| Risiko: **Rendah** \| Dampak Visual/Fungsional: **Tidak ada** \| Confidence: **Tinggi** |
| **Kompresi 6 JPEG `Q=100` di `botanical-sage-v2` & `rose-terracotta-v2`** | Ukuran: `6,02 MiB` \| Usage: **Aktif di produksi** \| Risiko: **Sedang** (perlu update path jika ekstensi berubah ke `.webp` + visual check) \| Potensi hemat: `~5,2–5,5 MiB` \| Dampak Visual: **Minimal jika Q>=82 + inspeksi visual** \| Confidence: **Tinggi** |
| **Deduplikasi 28 pasang `public/assets/wedding/*`** | Ukuran: `1,54 MiB` \| Usage: **Aktif** via `makeSuite(id)` \| Risiko: **Sedang** (menghapus file langsung tanpa mengubah `makeSuite` / data JSON/DB akan menyebabkan **404**!) \| Dampak Fungsional: **Ada jika langsung hapus file** \| Confidence: **Tinggi** |
| **Re-encode audio (`wedding.mp3`, `wedding2.mp3`, `wedding3.mp3`)** | Ukuran: `9,56 MiB` \| Usage: **Aktif di produksi** \| Risiko: **Sedang** (`wedding3.lrc` tersinkron ke timestamp `wedding3.mp3`; pastikan durasi/offset tetap identik saat transcode, dan perbaiki ekstensi `.mp3` vs M4A/AAC) \| Confidence: **Sedang** |

---

## 16. Recommended Optimization Roadmap

Urutan paling aman dan berdampak paling besar (tanpa menyentuh fungsionalitas atau kualitas template):

1. **Tahap 1 — Quick Win Tanpa Risiko (`~101 MiB` hemat, 0 perubahan kode):**
   - Pindahkan/hapus 7 file `.zip` (`91,22 MiB`), `remediation-shots/` (`8,56 MiB`), `test-results/` (`0,04 MiB`), dan `public/assets/aistudio/` (`1,16 MiB`).
   - Tambahkan `tests/e2e/artifacts/`, `remediation-shots/`, `test-results/`, dan `*.zip` ke `.gitignore` agar tidak ter-commit kembali saat menjalankan QA/Playwright.
2. **Tahap 2 — Pembersihan Artefak Non-Runtime (`~174,8 MiB` hemat, 0 perubahan kode):**
   - Keluarkan folder `tests/e2e/artifacts/` (`89,25 MiB` sisa non-ZIP).
   - Pindahkan `src/assets/images/` (`52,70 MiB`) ke penyimpanan arsip desain eksternal (Google Drive / S3) karena 0 file dipakai di runtime/build.
   - Pindahkan folder screenshot/JSON QA di `docs/template-renaissance/{artifacts,phase-2*}` dan `docs/photobooth-studio/{evidence,modal-refinement,wall-integration}` (`32,55 MiB`) ke arsip QA eksternal, sambil **mempertahankan seluruh 126 file `.md`**.
   - Hapus 4 file orphan `public/images/templates/heritage-*` (`0,28 MiB`) dan 5 starter SVG (`0,003 MiB`).
3. **Tahap 3 — Optimasi Aset Produksi `public/` dengan Verifikasi Visual (`~7,5–9,5 MiB` hemat):**
   - Re-kompresi 6 JPEG `Q=100` di `public/images/templates/botanical-sage-v2/` dan `rose-terracotta-v2/` ke WebP Q=82–85 (atau JPEG progresif Q=82–85 jika tidak ingin mengubah path URL) + jalankan visual comparison side-by-side (`~5,2–5,5 MiB` hemat).
   - Audit 5 ornamen WebP `srgba` `>100 KiB` (`postmark-ring.webp`, `atelier-ink-brush.webp`, `coastal-shell-stamp.webp`, `garden-fern-corner.webp`, `majolica-corner.webp`) dengan perbandingan alpha-edge (`~0,4–0,6 MiB` hemat).
   - Untuk `public/assets/wedding/`, lakukan deduplikasi di level kode (`makeSuite` / `templates-catalog.ts`) sebelum menghapus 28 salinan ganda (`1,54 MiB`).
   - Standardisasi format & bitrate `public/audio/wedding*.mp3` (perbaiki mismatch kontainer M4A/AAC berekstensi `.mp3` pada `wedding.mp3` & `wedding2.mp3`, pertahankan sinkronisasi durasi `wedding3.mp3` terhadap `wedding3.lrc`).

---

## 17. Estimated Storage Savings (Non-Overlapping)

Seluruh angka di bawah ini dihitung **tanpa tumpang tindih** (setiap byte hanya dihitung 1 kali):

| Tahap / Kelompok Target | Ukuran Saat Ini | Estimasi Ukuran Sesudah | Potensi Penghematan | Confidence |
|---|---:|---:|---:|---|
| 7 arsip `.zip` (`tests/` & `docs/`) | 91,22 MiB | 0 MiB | **91,22 MiB** | Tinggi |
| `tests/e2e/artifacts/` (non-ZIP, 265 file) | 89,25 MiB | 0 MiB | **89,25 MiB** | Tinggi |
| `src/assets/images/` (80 JPG mentah, termasuk 6 duplikat `public/`) | 52,70 MiB | 0 MiB | **52,70 MiB** | Tinggi |
| `docs/` screenshot & JSON QA (non-ZIP, non-`.md`) | 32,55 MiB | 0 MiB | **32,55 MiB** | Tinggi |
| `remediation-shots/` + `test-results/` | 8,60 MiB | 0 MiB | **8,60 MiB** | Tinggi |
| `public/` file tak terpakai (`aistudio/`, 4 `heritage-*`, 5 `.svg`) | 1,44 MiB | 0 MiB | **1,44 MiB** | Tinggi |
| 6 JPEG `Q=100` di `public/images/templates/` (re-encode Q=82–85) | 6,02 MiB | 0,55–0,80 MiB | **5,22–5,47 MiB** | Tinggi |
| 28 duplikat internal `public/assets/wedding/` (via refactor `makeSuite`) | 1,54 MiB | 0 MiB | **1,54 MiB** | Sedang |
| Optimasi selektif WebP `>100 KiB` & audio `public/audio/*` (96k) | 12,40 MiB | 9,50–10,60 MiB | **1,80–2,90 MiB** | Sedang |
| **TOTAL REALISTIS NON-OVERLAPPING** | **318,67 MiB** | **~32,0–34,5 MiB** | **~284,3–285,7 MiB (~89%)** | **Tinggi** |

---

## 18. Files That Must Not Be Touched

1. **Seluruh kode & skema inti:** `app/**`, `src/**` (di luar `src/assets/images/`), `supabase/migrations/**`, `supabase/init_kalanikah_full.sql`, `supabase/snapshots/pg_policies.json`, `next.config.ts`, `package.json`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `bun.lock`.
2. **Seluruh kode test aktif:** `tests/auth-lifecycle.e2e.mjs`, `tests/e2e/*.spec.ts` (11 file), `src/**/*.test.ts`.
3. **Seluruh dokumentasi teks (`.md`):** `README.md`, `docs/**/*.md` (126 file `.md` berukuran hanya `0,76 MiB`), dan root `AUDIT-*.md` / `REFACTORING-FINAL-PLAN.md` (kecuali jika pemilik proyek sengaja mengarsipkan laporan lama).
4. **Seluruh arsitektur 15 template & v1 archived snapshots:** `src/templates/**`, `public/images/templates/<15-templates>/**`, `public/images/templates/thumb-*.jpg`, `public/assets/wedding/<15-templates>/**`, `public/assets/wedding/social/og-*.jpg`.
5. **Font, OG, & Lirik Produksi:** `public/Maellen-e9j06.otf`, `public/Mollani-Regular.ttf`, `public/SymphonieCalligraphyDEMO-Regular.otf`, `public/fonts/DMSans-Regular.ttf`, `public/og-image.jpg`, `public/lyrics/wedding3.lrc`.
6. **File pasangan Next.js Metadata Route:** `app/twitter-image.tsx` & `app/[guest]/twitter-image.tsx` (walau hash-nya sama dengan `opengraph-image.tsx`, keduanya merupakan konvensi rute Next.js).

---

## 19. Verification Methodology & Limitations

### Metodologi Verifikasi
- **Inventarisasi & Hashing:** Pemindaian seluruh working tree menggunakan Python `os.walk` & `hashlib.sha256` (mengecualikan `.git`, `node_modules`, `.next`, `.aistudio`).
- **Inspeksi Metadata Gambar & Audio:** Memakai ImageMagick `identify` (`%m`, `%w`, `%h`, `%[colorspace]`, `%[channels]`, `%A`, `%Q`), utilitas `file`, dan `ffprobe` (`codec_name`, `format_name`, `bit_rate`, `duration`, `sample_rate`).
- **Inspeksi Arsip ZIP:** Memakai Python `zipfile.ZipFile` untuk memverifikasi jumlah entri & ukuran uncompressed seluruh 7 `.zip`.
- **Pencocokan Referensi Kode & Pola Dinamis:** Pemindaian seluruh `.ts`, `.tsx`, `.js`, `.mjs`, `.css`, `.json`, `.sql` untuk impor statis, template literal (`makeSuite`, `thumb-${slug}`, `/images/gallery-*`), dan konfigurasi `next.config.ts`.

### File Tidak Dapat Diverifikasi & Keterbatasan Audit
1. **Riwayat Git & Status Tracking (`git ls-files`):** Direktori `.git/` tidak tersedia di workspace `/app/applet`, sehingga pemisahan pasti antara file *tracked* vs *untracked* dan ukuran objek `.git/objects` (packfile) **tidak dapat diverifikasi**.
2. **Referensi Data Produksi di Live Supabase Database:** Audit tidak mengakses database Supabase live; oleh karena itu, untuk 3 gambar legacy root yang 0-referensi di kode (`public/images/gallery-4.jpg`, `gallery-5.jpg`, `gallery-6.jpg`), status penggunaannya oleh baris data lama di tabel `invitations` produksi **belum terverifikasi** dan perlu dicek sebelum penghapusan.
3. **Lisensi Font:** `public/SymphonieCalligraphyDEMO-Regular.otf` menyandang label `DEMO` (juga dicatat dalam `docs/architecture/milestone-1b-notes.md`), namun verifikasi lisensi komersial berada di luar cakupan audit teknis ukuran file.
