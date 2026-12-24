# Cover Concept Comparison — Directions A, B, and C

Before locking the default cover composition of `classic-signature@2.0.0`, three materially different compositions were built inside `/app/e2e/cs2-prototypes`, captured at desktop (`1440×900`) and mobile (`375×812`), and audited empirically.

---

## 1. Visual Archive

- **Direction A — The Monogram Seal (`centered`):** [`screenshots/direction-a-desktop-1440.png`](./screenshots/direction-a-desktop-1440.png) | [`screenshots/direction-a-mobile-375.png`](./screenshots/direction-a-mobile-375.png)
- **Direction B — The Couture Editorial (`asymmetric` — Default Selected):** [`screenshots/direction-b-desktop-1440.png`](./screenshots/direction-b-desktop-1440.png) | [`screenshots/direction-b-mobile-375.png`](./screenshots/direction-b-mobile-375.png)
- **Direction C — The Engraved Invitation (`editorial`):** [`screenshots/direction-c-desktop-1440.png`](./screenshots/direction-c-desktop-1440.png) | [`screenshots/direction-c-mobile-375.png`](./screenshots/direction-c-mobile-375.png)
- **Production Default Live Captures (`classic-signature@2.0.0`):** `v2-cover-desktop-1440.png`, `v2-cover-tablet-768.png`, `v2-cover-mobile-375.png`, `v2-cover-compact-320.png`.

---

## 2. Evaluation Matrix

| Criterion | Direction A: Monogram Seal (`centered`) | Direction B: Couture Editorial (`asymmetric` — DEFAULT) | Direction C: Engraved Invitation (`editorial`) |
|---|---|---|---|
| **Structural Differentiation** | Symmetrical letter card framed cleanly like `The Heritage` parchment card, though rendered with Didone crest & chamfered miniature portrait. Strong monogram focus, slightly closer in macro silhouette to `The Heritage`. | **Highest differentiation across all 15 templates:** Narrow obsidian ink left spine (`S · D`), massive translucent watermark initials (`ND`), guilloché seal + split-screen chamfered portrait (`MONOGRAM EDITION`) on desktop; compact crest + right-corner thumbnail on mobile. Zero templates share this obsidian-rail + monogram-folio silhouette. | Obsidian surround mat framing an off-white engraved letterpress plate with horizontal flanked couple title (`Date | Names | Venue`) and narrow slit landscape frame. Strong editorial prestige. |
| **Visual Identity ("Art of Monogram")** | Purest crest centerpiece (`xl` guilloché seal centered top). | Balanced union of oversized initials (`ND` watermark), animated crest seal (`S&D`), Didone headline typography, and tactile portrait plate. | Formal horizontal banquet-card hierarchy ideal for black-tie receptions. |
| **Readability & Contrast** | Crisp `#151311` on `#F7F1E6`, though stacked vertical density becomes tall on `320×568` screens if portrait + crest + guest card all show. | **Optimal scan flow:** Spine -> Date/Crest -> Oversized Names -> Engraved Rule -> Guest Slip -> Obsidian Seal CTA fits cleanly inside `568px` height (`btnBottom=548/568` at `320×568`). | Clean plate readability; landscape photo strip crops tight tall couple portraits to `16:5` horizontal aspect unless cropped cautiously. |
| **Responsive & Photo-less Handling** | Works cleanly with/without photo; portrait shrinks gracefully to octagonal medallion. | On desktop (`>= lg`), photo occupies dedicated right atelier panel (`atelier-still.jpg` when photo-less); on compact mobile (`>= 360px`), tucked cleanly top-right without colliding with typography; hidden safely below `360px` (`320px`) so CTA stays above fold. | Plate stacks cleanly on mobile, keeping black mat frame intact. |
| **Complexity & Performance** | Low CSS complexity. | Clean 3-track CSS grid (`64px` / `1.08fr` / `0.92fr`) on desktop collapsing cleanly on `< 1024px`. | Low complexity flexbox centering. |

---

## 3. Selection Decision

- **Primary Default Cover (`coverLayout="asymmetric"`):** **Direction B — The Couture Editorial** — delivers unmatched structural uniqueness in full-color, grayscale, silhouette, and font-neutral audits, fits cleanly inside `320×568` compact mobile phones above the fold (`scrollH=568/568`), and gracefully showcases either the couple portrait or bespoke `atelier-still.jpg` stationery photography.
- **Preserved Customizer Layout Variants (`coverLayout` selector):** All three directions are shipped inside production `SignatureV2Opening.tsx` (`asymmetric` = Direction B, `centered` = Direction A, `editorial` = Direction C), empowering studio couples to switch stationery editions live with zero parity loss!
