# 01 — Template Feature Matrix (15 Active + 4 Archived)

Statuses: `NOT_SUPPORTED` | `DECLARED_ONLY` | `PARTIALLY_WIRED` | `RENDERED` | `INTERACTIVE` | `VERIFIED`.  
Note: Live published DB persistence is **not** marked `VERIFIED` because `.env.local` is absent in this sandbox.

| Template@Version | Status | Nav Drawer (`FloatingBarNavButton`) | Events (`useResolvedEvents` + Normalizer) | RSVP (`feature-adapters`) | Wishes (`feature-adapters`) | Game (`CatchTheLove`) | PhotoBooth (Lazy) | Music (`MusicContext`) | Lyrics | Preview 12 IDs |
|---|---|---|---|---|---|---|---|---|---|---|
| `classic-signature@2.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE (sim tested) | INTERACTIVE (sim tested) | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `classic-burgundy@2.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED† |
| `botanical-sage@2.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `rose-terracotta@2.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `editorial-gold@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `minimal-ivory@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `coastal-navy@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-heritage@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-magazine@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-garden@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-riviera@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-letter@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-atelier@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-noir@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE (sim tested) | INTERACTIVE (sim tested) | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `the-celebration@1.0.0` | active | VERIFIED (12, 0 dup) | RENDERED | INTERACTIVE | INTERACTIVE | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | VERIFIED |
| `botanical-sage@1.0.0` | archived | NOT_SUPPORTED | RENDERED | PARTIALLY_WIRED | PARTIALLY_WIRED | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | Frozen |
| `rose-terracotta@1.0.0` | archived | NOT_SUPPORTED | RENDERED | PARTIALLY_WIRED | PARTIALLY_WIRED | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | Frozen |
| `classic-burgundy@1.0.0` | archived | NOT_SUPPORTED | RENDERED | PARTIALLY_WIRED | PARTIALLY_WIRED | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | Frozen |
| `classic-signature@1.0.0` | archived | NOT_SUPPORTED | RENDERED | PARTIALLY_WIRED | PARTIALLY_WIRED | RENDERED | RENDERED | INTERACTIVE | PARTIALLY_WIRED* | Frozen |

*\*`public/lyrics/wedding3.lrc` exists for `wedding3.mp3`; instrumental tracks have no `.lrc` by design.*  
*†`classic-burgundy@2.0.0` has all 12 DOM anchors present, but 3 image assets under `public/images/templates/balai-keraton/` return 400/404.*
