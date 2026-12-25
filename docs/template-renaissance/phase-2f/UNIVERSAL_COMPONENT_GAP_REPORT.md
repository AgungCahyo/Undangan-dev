# Universal Component Gap Report — Phase 2F

## A. Akar Masalah yang Ditemukan & Diselesaikan

1. **Tidak ada navigasi section / active observer di FloatingBar (0/19 template)** — Diselesaikan di 15 template aktif melalui komponen bersama `FloatingBarNavButton` + `useFloatingBarController`.
2. **Tidak ada kontrol volume di toolbar ArchB (9/19 template)** — Seluruh 15 template aktif kini memiliki slider volume `0–100%` dan Mute/Unmute di dalam panel `FloatingBarNav`.
3. **Kontras teks gelap-di-atas-gelap pada 4 template Renaissance v2** — `BAR_BUTTON` menggunakan hardcoded `text-[var(--text-primary)]`; diperbaiki menjadi `text-current` dan `ThemeMenuButton` diberi `text-[var(--text-primary)]`.
4. **Autoplay aktif saat `fromOpening` di Preview** — Dibatasi pada `MusicContext.tsx` hanya untuk `renderMode === "published"`.
5. **`AutoScroll` & `scrollToGameSection` mengasumsikan `window`** — Dialihkan ke helper container-aware `resolveScrollContainer` & `scrollToInvitationTarget` serta mulai paused pada `editor`, `preview`, dan `prefers-reduced-motion: reduce`.
6. **Bug `resolveScrollContainer` `>=` pada wrapper non-scrolling** *(ditemukan saat verifikasi Playwright Phase 2F)* — Diubah menjadi `cur.scrollHeight > cur.clientHeight + 2` sehingga navigasi `/templates/[slug]` benar-benar menggulir `window` ke section tujuan (`0→2484px` pada `classic-signature`).
7. **Overflow vertikal panel navigasi pada layar pendek `320×568`** *(ditemukan saat inspeksi screenshot)* — Panel diubah menjadi `flex flex-col` dengan grid `<nav>` scrollable dan header/kontrol musik/aksi `shrink-0` sehingga slider volume selalu terlihat tanpa scroll tambahan.
8. **Delay masuk `EditorialFloatingBar` terlalu lambat (`0.8s + 0.6s`)** — Dipersingkat menjadi `delay: 0.1s, duration: 0.35s` di `EditorialChrome.tsx`.
9. **Guard preview `PhotoBoothModal` & `CatchTheLove`** — Upload foto diblokir aman di Preview; leaderboard `CatchTheLove` tidak lagi menggantung di `"Memuat…"` dan lulus ESLint `react-hooks/set-state-in-effect`.
10. **Prop `FloatingBar` tidak lengkap di `InvitationShell.tsx`** — `floatingBarSections`, `photoWallHref`, `showPhotoWallEntry`, dan `renderMode` sekarang diteruskan di ketiga mode render.
11. **Posisi `containedInFrame` z-index & `LyricsRail`** — Anchor bawah dinaikkan ke `z-40` dan posisi `LyricsRail` desktop disesuaikan.
12. **ESLint `react-hooks/refs` (33 error) di `FloatingBarNav.tsx`** — Diperbaiki dengan mendestrukturisasi `wrapRef` terpisah dari state/callback di `FloatingBarNavButton`.

## B. Temuan & Keterbatasan yang Masih Ada (Jujur / Tidak Ditutupi)

1. **Aset gambar hilang pada demo `classic-burgundy@2.0.0` (Balai Keraton v2 — pre-existing):**
   - `/_next/image?url=%2Fimages%2Ftemplates%2Fbalai-keraton%2Fpendopo-arch.jpg&w=384&q=75` → HTTP `400`
   - `/images/templates/balai-keraton/silk-burgundy.jpg` → HTTP `404`
   - `/images/templates/balai-keraton/bone-paper.jpg` → HTTP `404`
   - Tidak dimodifikasi dalam fase ini agar tetap di luar redesign visual template; disarankan dipulihkan pada tindak lanjut aset Balai Keraton.
2. **Environment Blocked — Live Supabase (`.env.local` tidak tersedia):**
   - Penulisan live RSVP, Wishes, upload PhotoBooth, penyimpanan skor `CatchTheLove`, fetch/realtime Photo Wall, dan live LRC fetch tidak dapat diuji terhadap DB produksi/staging di sandbox ini.
3. **Environment Blocked — `npm run build`:**
   - Pada sesi sebelumnya di container RAM 4 GB / 0 swap ini (saat dev server berjalan), `npm run build` terhenti pada tahap `Running TypeScript ...`. Sebagai gantinya `npx tsc --noEmit` (exit `0`), `npm run lint` (exit `0`, 0 error), dan Vitest (`phase2f-completeness.test.ts` 5/5 lulus) telah dijalankan berurutan tanpa error.
4. **Halaman katalog `/templates`:**
   - Saat diuji dengan Playwright, `/templates` menautkan langsung ke halaman preview `/templates/[slug]` (tidak membuka modal preview contained dari tombol publik tanpa autentikasi). Perilaku contained frame divalidasi melalui Vitest SSR (`phase2f-completeness.test.ts`) dan inspeksi kode `InvitationShell.tsx`.
5. **3 ESLint Warning Pre-Existing (bukan error):**
   - `scripts/qa-and-artifacts-the-garden.mjs` (`readFileSync` unused)
   - `src/components/e2e/BuilderE2EHarness.tsx` (`<img>` warning)
   - `src/components/photobooth/PhotoWall.tsx` (`<img>` warning)
