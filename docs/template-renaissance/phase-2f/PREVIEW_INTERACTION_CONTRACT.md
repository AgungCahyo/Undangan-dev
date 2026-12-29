# Preview Interaction Contract — Phase 2F

## 1. Mode Render & Visibilitas FloatingBar

| Mode | `renderMode` | FloatingBar Tampil? | Perilaku Scroll | Autoplay Musik |
| :--- | :--- | :---: | :--- | :--- |
| Editor Canvas | `"editor"` | YA | Mengikuti frame editor / `window` | Dilarang |
| Contained Preview (Modal/Frame) | `"preview"` | YA (`z-40`) | Mengikuti container `overflow-y-auto` terdekat yang benar-benar overflow (`scrollHeight > clientHeight + 2`) | Dilarang (kecuali klik eksplisit user) |
| Full-Page Preview (`/templates/[slug]`) | `"preview"` | YA (`z-40`) | Mengikuti `window` (wrapper `overflow: auto` dengan tinggi sama tidak salah dipilih) | Dilarang (kecuali klik eksplisit user) |
| Published Invitation | `"published"` | YA (`z-40`) | Mengikuti `window` | Diizinkan dari `Opening` CTA (`fromOpening: true`) sesuai dukungan browser |

## 2. Kontrak Scroll Container (`resolveScrollContainer`)

Root bug yang ditemukan saat pengujian browser:
- Versi awal memakai `cur.scrollHeight >= cur.clientHeight`. Pada `/templates/[slug]`, terdapat wrapper `bg-[var(--bg-primary)] transition-[max-width]` dengan `overflow-y: auto` yang tingginya selalu sama dengan anaknya (`8524px === 8524px`). Akibatnya `scrollToInvitationTarget` memanggil `scrollTo` pada wrapper non-scrollable sehingga tombol navigasi dan `AutoScroll` tidak menggerakkan layar.
- **Perbaikan:** Syarat diubah menjadi `cur.scrollHeight > cur.clientHeight + 2`. Bila tidak ada container yang benar-benar overflow, fungsi mengembalikan `null` sehingga scroll diarahkan ke `window`. Pada pengujian ulang, 5/5 template bergerak mulus ke `#events` (`2330px–2484px`) dan `IntersectionObserver` memperbarui label aktif dari `Sampul` ke `Jadwal Acara`.

## 3. Kebijakan Autoplay & Audio Tunggal
- `MusicContext.startMusic({ fromOpening: true })` menolak autoplay ketika `renderMode !== "published"`.
- Pemutaran manual via tombol Play/Pause dan penyesuaian slider volume `0–100%` tetap dapat diuji di Preview.
- `claimActiveAudio` / `releaseActiveAudio` menjaga tidak ada audio ganda saat berpindah template dan membersihkan audio saat unmount.
- Terverifikasi Playwright di 10 template aktif: `autoplayBlocked: true` (`0` elemen `<audio>` bermain otomatis).

## 4. Guard Penulisan Data di Preview (Preview-Safe Interactions)
- **PhotoBooth (`PhotoBoothModal.tsx`):** `sendToScreen()` memblokir upload ketika `runtime.isPreview || runtime.renderMode !== "published"` dengan state `"failed"` dan pesan `"Simulasi pratinjau — foto tidak diunggah ke server."`.
- **CatchTheLove (`CatchTheLove.tsx`):**
  - Dalam mode `isPreview`, leaderboard langsung menampilkan `"Mode pratinjau — papan peringkat aktif di undangan terbitan."` tanpa macet di `"Memuat…"` dan tanpa pemanggilan `setState` sinkron di dalam `useEffect`.
  - Pengiriman skor diblokir dengan pesan preview tanpa tombol `"Coba lagi"`.
- **Photo Wall (`FloatingBarNav.tsx`):** Tautan Photo Wall menampilkan guard preview-safe pada mode pratinjau.
- **AutoScroll (`AutoScroll.tsx`):** Mulai dalam keadaan paused di `editor`, `preview`, dan saat `prefers-reduced-motion: reduce`; membersihkan listener `wheel`/`touchmove` pada `window` maupun container.

## 5. Hierarki Z-Index & Layout Contained
- `InvitationShell.tsx` meneruskan `floatingBarSections` (memfilter section hidden, `image_break`, dan `custom`), `photoWallHref`, `showPhotoWallEntry`, dan `renderMode` ke semua `<FloatingBarComp />`.
- Anchor bawah `containedInFrame` dinaikkan dari `z-30` menjadi `z-40` agar tetap di atas konten dan di bawah chrome editor shell.
- `LyricsRail` desktop dalam mode `containedInFrame` diposisikan relatif aman (`top: auto; bottom: 5.5rem; right: 1rem; transform: none; max-height: 45vh`).
- Panel `FloatingBarNav` memakai `left-1/2 -translate-x-1/2 w-[min(19rem,calc(100vw-1.5rem))]` dan layout `flex-col` agar header + kontrol musik/volume selalu terlihat bahkan pada `320×568`.
