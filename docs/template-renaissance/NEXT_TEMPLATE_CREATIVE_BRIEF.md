# KalaNikah Template Renaissance — Next Template Creative Brief

> **STATUS: STRATEGY BRIEF ONLY — NO IMPLEMENTATION STARTED.**  
> **Single Primary Redesign Candidate:** **`classic-burgundy`** (reimagined as **`classic-burgundy@2.0.0`** OR new slug under Strategy C + soft-archiving legacy `1.0.0` — final slug decision upon approval).

---

## 1. Strategic Objective

Transform KalaNikah's most misleading legacy clone (`classic-burgundy`, pitched as *"Mewah & seremonial adat"* yet rendering a generic Western bordered box) into **KalaNikah's first authentic, museum-grade Indonesian Ceremonial & Heritage Wedding Invitation** — deeply respectful of family, ritual, and regional craft, yet undeniably contemporary, refined, and zero-kitsch.

---

## 2. Hard Creative Anti-Patterns (Explicitly BANNED)

To prevent repeating old habits across **both** the legacy and new cohorts, this redesign **MUST NOT** use:
- ❌ Left-text / right-arched-photo desktop cover (already used by `TG`, `TR`, `TA`).
- ❌ Tiny top-center portrait over pale ghosted photo + bottom bar button (the legacy `RT`/`CN`/`CB` clone!).
- ❌ `IBM Plex Mono` uppercase micro-labels (`FIG. 00`, `PLATE 00`, `NO. 01`).
- ❌ Default `"THE CELEBRATION OF"` or `"Ketuk segel untuk membuka"` copy.
- ❌ Default 2-column side-by-side event cards (already used by **11/15 templates and 8/8 new templates!**).
- ❌ Default 2-column symmetrical couple card pair (already used by **14/15 templates!**).
- ❌ Clip-art golden cartoon *wayang*/batik clichés or cluttered loud borders.
- ❌ Mixed English/Indonesian labels — **100% cohesive dignified Indonesian copy** (`Dengan Memohon Rahmat`, `Kedua Mempelai`, `Rangkaian Acara`, `Kisah Perjalanan`, `Galeri Kenangan`, `Konfirmasi Kehadiran`, `Tanda Kasih`, `Doa & Restu`).

---

## 3. Three Materially Different Art Directions

### Direction A — **"Balai Keraton" (Modern Javanese / Sundanese Velvet Heritage)** *(Recommended)*
- **Creative Premise:** An architectural museum invitation inspired by a royal *pendopo* banquet hall — deep lacquer burgundy (`#2B0F14`–`#3D151B`), antique hand-brushed *sogan* gold (`#C5A059`), and warm bone silk (`#F6EFE4`) alternating **dark ceremonial hero/closing bands with serene warm-silk reading bands**.
- **Cover Composition (Unique!):** **Full-height symmetrical ceremonial gate (*Gebang / Gunungan* silhouette arch frame)** opening horizontally or parting vertically like woven silk curtains — works effortlessly **with OR without** a couple prewedding photo (optional portrait tucked cleanly inside the ornate architectural doorway, never stretching across names/faces!).
- **Typography:** Authoritative high-contrast serif display paired with warm bookish serif body (zero `Pinyon Script`, zero `Bodoni Moda`, zero `IBM Plex Mono` — explore `Cormorant Infant` / `Newsreader` or clean classical small-caps pairing with generous tracking!).
- **Section Architecture Breakthroughs:**
  - **Couple:** Vertical **editorial diptych alternating left-right** with delicate *kawung* corner medallions & generous parent/family honorific typography (*Putra/Putri dari Bapak & Ibu*).
  - **Events:** **Sacred ceremonial timeline ledger** (full-width horizontal chronological rows separating *Akad / Pemberkatan*, *Prosesi Adat / Sungkeman*, and *Resepsi* — zero 2-col card pair!).
  - **Gallery:** **Museum tapestry grid** — alternating panoramic wide frame + paired vertical contact plates framed in hairline gold borders.
  - **Closing:** Deep lacquer burgundy full-bleed hall with symmetrical woven motif and dignified *Turut Mengundang* family sign-off styling.
- **Asset & Craft Language:** Subtle woven *songket/silk* paper grain texture, delicate low-opacity vector *kawung* border lattice, crisp custom architectural *gunungan/pendopo* hairline arch emblem (`.webp` + clean `<svg>`).

### Direction B — **"Tenun & Songket" (Sumatran / Minang / Palembang Regal Textile)**
- **Creative Premise:** Celebrates the opulent geometric weave of Indonesian royal textiles — rich oxblood-maroon, burnished bronze-gold, and raw cream unbleached linen.
- **Cover Composition (Unique!):** **Horizontal split panoramic textile banner** — top half featuring a geometric woven *pucuk rebung* border tapestry & monumental centered family announcement; lower half hosting clean guest address plate & tactile ribbon-pull button (`Buka Undangan`).
- **Typography:** Strong architectural display caps paired with crisp humanist body (`Libre Baskerville` / `Source Serif 4` — zero script flourish!).
- **Section Architecture Breakthroughs:**
  - **Couple:** Stacked horizontal **portrait-plus-biography plaques** framed like framed textiles on a loom.
  - **Events:** **Stepped ribbon schedule** anchored by gold geometric diamond markers (*pucuk rebung*) down a central spine.
  - **Gallery:** Horizontal **filmstrip woven gallery** with tactile stitched-edge framing.
- **Emotional Tone:** Bold, proud, regal, joyous family heritage — distinctly warmer and more geometric than European `the-heritage`.

### Direction C — **"Gala Pelaminan" (Contemporary Dark Burgundy Ballroom)**
- **Creative Premise:** Ultra-refined modern Indonesian hotel ballroom wedding (*resepsi gedung* at Ritz/Mulia/Dharmawangsa) — rich **deep merlot/velvet dark canvas** contrasting softly against warm ivory typography & subtle chandelier bokeh ambiance.
- **Cover Composition (Unique!):** **Full-bleed moody portrait frame inset inside a thick gilded velvet mat** with **vertical date rail + centered monogram crest**, bottom-anchored clean guest card (gives KalaNikah its **2nd dark-mode canvas** alongside `the-noir` — balancing 1/15 → 2/15!).
- **Typography:** Dramatic high-contrast theatrical serif + refined wide-tracked sans UI.
- **Section Architecture Breakthroughs:**
  - **Couple:** Single dramatic paired portrait intro followed by **asymmetric magazine bio columns**.
  - **Events:** **Formal printed gala program card** (centered typographic menu layout — dress code, session times, valet/map links).
  - **Gallery:** **Darkroom velvet contact sheet** with subtle warm spotlight vignettes.
- **Emotional Tone:** Glamorous, modern-Indonesian luxury, timeless evening elegance — bridges traditional family approval and young couple taste.

---

## 4. Compatibility & Rollout Recommendation

- **Recommended Direction:** **Direction A ("Balai Keraton")** (runner-up: Direction C if prioritizing immediate dark-mode polarity balance — note Direction A's **alternating dark-burgundy ceremonial bands + warm bone silk reading bands** actually gives rich dark gravitas *without* sacrificing readability for older Indonesian wedding guests!).
- **Rollout Path:** Follow Hybrid Strategy B+C from `COMPATIBILITY_STRATEGY.md`:
  - Freeze legacy `classic-burgundy@1.0.0` so zero existing customer invitations mutate.
  - Ship new design as **`classic-burgundy@2.0.0`** (preserving reseller `tenant_template_settings` keys if keeping burgundy color anchor) OR new slug **`balai-keraton` / `the-kraton`** while soft-archiving `classic-burgundy@1.0.0`.
- **Verification Criteria Before Shipping:**
  1. Passes strict `assertCssIsStrictlyScoped`.
  2. Grayscale + silhouette + font-neutral comparison against **all 15 existing templates** scores `≤ 2/5` against every neighbor.
  3. Zero horizontal overflow `320px–1440px`, instant readable first-paint (`opacity: 1` within `0ms` on cover text/CTA!), strong WCAG contrast for older guests.
  4. Handles **photo-less akad invitations**, long Indonesian family names/titles (e.g., *dr. / H. / S.T.*), 1–4 events, and optional *Turut Mengundang* block gracefully.
