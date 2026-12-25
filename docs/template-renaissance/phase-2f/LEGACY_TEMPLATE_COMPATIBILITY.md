# Legacy Template Compatibility — Phase 2F

## Kebijakan Kompatibilitas & Version Pinning

Sesuai kebijakan Phase 2F:
- **Tidak ada upgrade diam-diam** pada undangan terbitan legacy v1 menuju v2.
- **4 versi arsip v1 dibekukan secara visual** agar tata letak, palet, ornamen, dan proporsi asli tetap utuh bagi undangan lama yang ter-pin ke versi tersebut:
  1. `classic-signature@1.0.0`
  2. `classic-burgundy@1.0.0`
  3. `botanical-sage@1.0.0`
  4. `rose-terracotta@1.0.0`

## Bukti Version Pinning
- Teruji otomatis dalam `src/templates/phase2f-completeness.test.ts` menggunakan `resolveTemplateVersion(doc)`:
  - Seluruh 4 versi arsip mengembalikan `ok: true`, `isArchivedVersion: true`, `resolvedVersion: "1.0.0"`, dan tetap me-resolve ke definisi komponen v1 yang sesuai.
- Seluruh 15 template aktif memiliki lengkap **15 override** pada `entry.components` (`opening, couple, quote, events, countdown, imageBreak, story, gallery, rsvp, wishes, digitalGift, closing, footer, musicWidget, floatingBar`).

## Perbaikan Non-Visual yang Diwarisi Otomatis oleh Versi Arsip v1
Tanpa mengubah desain atau markup toolbar v1:
- **`BAR_BUTTON` (`text-current`, `>=44px`, focus-visible ring):** Aman untuk latar terang/elevated seluruh toolbar v1.
- **`MusicContext.tsx`:** Perlindungan anti-autoplay di `preview` / `editor` dan pencegahan audio ganda (`claimActiveAudio`/`releaseActiveAudio`).
- **`AutoScroll.tsx`:** Mulai paused di `preview`, `editor`, dan `prefers-reduced-motion: reduce`; cleanup listener bersih.
- **`scrollToInvitationTarget`:** Navigasi container-aware (dan perbaikan `scrollHeight > clientHeight + 2`).
- **`PhotoBoothModal.tsx` & `CatchTheLove.tsx`:** Guard preview-safe sehingga interaksi di pratinjau tidak mencemari data produksi atau menggantung pada state loading.

## Rekomendasi Migrasi
- Biarkan seluruh undangan terbitan lama tetap ter-pin ke `1.0.0` kecuali pemilik undangan memilih secara eksplisit untuk beralih ke `2.0.0` melalui editor/settings.
- Bila suatu saat pemilik undangan ingin menikmati navigasi drawer & slider volume terpadu (`FloatingBarNav`), sediakan tombol migrasi opt-in ke versi `2.0.0` dengan pratinjau penuh sebelum disimpan.
