# 14 — Asset Readiness

| Asset / Path | Classification | Impact | Status |
|---|---|---|---|
| `public/images/templates/balai-keraton/pendopo-arch.jpg` | Missing required asset | HTTP 400 via `/_next/image` in `classic-burgundy@2.0.0` | **Production blocker** for `classic-burgundy@2.0.0` |
| `public/images/templates/balai-keraton/silk-burgundy.jpg` | Missing required asset | HTTP 404 background texture in `classic-burgundy@2.0.0` | **Production blocker** for `classic-burgundy@2.0.0` |
| `public/images/templates/balai-keraton/bone-paper.jpg` | Missing required asset | HTTP 404 background texture in `classic-burgundy@2.0.0` | **Production blocker** for `classic-burgundy@2.0.0` |
| `public/lyrics/wedding3.lrc` (`1981 bytes`) | Present valid asset | Paired with `/audio/wedding3.mp3` (`kalanikah-you-and-me`) | Ready |
| `public/audio/wedding.mp3`, `wedding2.mp3` | Instrumental tracks | No `.lrc` needed by design (`hasSyncedLyrics: false`) | Non-blocking |
| All other 14 template asset sets | Present & loaded | Zero `brokenImgs` / zero `failedAssets` across 14/15 Playwright checks | Ready |

No fake or unrelated stock images were substituted for `balai-keraton/`.
