# 09 — Music & Lyrics Runtime

Audited against `src/context/MusicContext.tsx`, `src/modules/invitations/music-library.ts`, and `public/`:

- **Authoritative playback:** Single `MusicProvider` per invitation surface with `claimActiveAudio` / `releaseActiveAudio` coordinator (`src/lib/audio-coordinator.ts`) preventing duplicate concurrent audio playback.
- **Editor mode:** `activeSrc = isEditorMode ? null : normalizedSrc`; releases audio and ignores `play` calls when in Visual Builder canvas.
- **Preview vs Published:** Autoplay on opening click is strictly restricted to `renderMode === "published"` (`options?.fromOpening && (!autoplayOnOpen || renderMode !== "published")`). Preview allows explicit user play/pause and live volume control (`0–100%`) synced with `FloatingBarNavButton`.
- **Cleanup & visibility:** Removes `play`/`pause`/`ended`/`loadedmetadata`/`visibilitychange` listeners on unmount and pauses cleanly when `document.hidden`.
- **Lyrics assets (corrected baseline finding):**
  - `public/lyrics/wedding3.lrc` **EXISTS** (`1981 bytes`) and is paired with `kalanikah-you-and-me` (`/audio/wedding3.mp3`).
  - `public/audio/wedding.mp3` and `public/audio/wedding2.mp3` are instrumental tracks (`hasSyncedLyrics: false` by design; no `.lrc` fabricated).
  - `InvitationShell.tsx` hides `LyricsRail` whenever `!doc.features.lyricsRail` or neither `lyricsSrc` nor `lyricsText` is present.
