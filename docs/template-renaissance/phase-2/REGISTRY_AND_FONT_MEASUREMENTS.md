# Registry & Font Measurements Report — Phase 2A

*Proposal and measurement only. Per Phase 2A scope, neither the eager registry nor global font loading was refactored.*

---

## 1. Current Registry Dependency Graph & Source Size

`src/templates/registry.ts` statically and eagerly imports **both** the design-system config **and** the full 15-component React bundle for all **15** templates.

Measured directly on the repository (`src/templates/`):

| Scope | Files | `.tsx` Lines | `.ts` Lines | `.css` Lines | Raw Size |
|---|---|---|---|---|---|
| 15 template folders (`src/templates/<slug>/`) | — | `32,414` | `7,738` | `0` *(CSS-in-TS strings)* | `1,459.1 KB` |
| Shared template utilities (`src/templates/shared/`) | `4` | — | `1,805` total | — | `55.0 KB` |
| Global app CSS (`app/*.css`) | `1` | — | — | `433` | `9.5 KB` |

Because `DocumentRenderer.tsx`, `InvitationBuilder.tsx`, `TemplatePreviewClient.tsx`, and dashboard helpers import from `src/templates/registry.ts`, Next.js/Turbopack bundles all 15 component trees into a single shared client chunk whenever any route renders an invitation or preview.

---

## 2. Measured Production Build Bundle (Next.js 16.3.1 Turbopack)

Measured from `NODE_ENV=production npm run build` (post-Phase 2A):

- **Total client JS chunks:** `80`
- **Total client CSS chunks:** `2` (`208.0 KB`, `86.7 KB`)
- **Single multi-template client chunk:** `28j_ou19x2r2n.js` = **`192.1 KB`** containing **all 15 templates** (`36` `kn-tpl-*` markers covering all 15 template CSS scopes, keyframe names, and font variables).
  - Baseline pre-Phase 2A chunk: `138b_jjojsskt.js` = **`189.5 KB`** (`+2.6 KB` / `+1.4%` delta from `default-copy.ts` + versioned registry metadata).
- **Top 8 largest JS chunks (post-Phase 2A):**

| Chunk | Size |
|---|---|
| `1ilxt04tsdnoh.js` | `803.4 KB` *(contains shared `kn-tpl-font-mono` ref)* |
| `3kc4ksvv9kemd.js` | `382.9 KB` |
| `2xm53_g_6rm_1.js` | `225.1 KB` |
| `3_dxz60c621c5.js` | `223.7 KB` |
| `28j_ou19x2r2n.js` | `192.1 KB` *(all 15 templates eagerly bundled)* |
| `0vu55vt63-amd.js` | `167.9 KB` |
| `1a9yct252he6q.js` | `152.2 KB` |
| `0o_ruq2krc0bx.js` | `132.7 KB` |

*(5 smaller chunks — `3gx57l46asbx3.js` 113.3 KB, `3uo3qdw8-oy8n.js` 59.3 KB, `3rscczbz32zek.js` 58.2 KB, `039ntmn07w38o.js` 40.2 KB, `0-i6540hlls0_.js` 39.4 KB — reference only `kn-tpl-font-body` / `kn-tpl-font-display` token names.)*

---

## 3. Global Font Loading (`app/layout.tsx`)

- **Total `next/font/google` instances loaded in `app/layout.tsx`:** **`27`**
- **Implicit default preload (`preload` not set to `false`):** **`2`**
  - `Cormorant_Garamond`
  - `DM_Sans`
- **Explicit `preload: false`:** **`25`**
  - `Playfair_Display`, `Cinzel`, `Plus_Jakarta_Sans`, `Lora`, `Pinyon_Script`, `Bodoni_Moda`, `Marcellus`, `Libre_Baskerville`, `Fraunces`, `Source_Serif_4`, `IBM_Plex_Mono`, `Italiana`, `Outfit`, `Gilda_Display`, `La_Belle_Aurore`, `EB_Garamond`, `Syne`, `Bricolage_Grotesque`, `Antonio`, `Instrument_Serif`, `Oswald`, `Manrope`, `Unbounded`, `Chivo`, `Space_Mono`

**Practical impact:** Because `preload: false` is already set on 25 of 27 fonts, initial network preload pressure is modest; however, all 27 `@font-face` declarations and CSS variables are attached to the root document HTML on every route (including `/`, `/login`, `/dashboard`, and single-template public links `/i/[slug]`).

---

## 4. Can Next.js Effectively Split Template Components?

**Yes.** Turbopack cleanly code-splits `next/dynamic` / `import()` targets when the metadata registry (`TemplateDesignSystem` configs) is separated from the React component bundles (`TemplateComponentOverrides`). Right now, splitting is blocked only because `src/templates/registry.ts` statically imports all 15 component bundles in the same module as the metadata registry.

---

## 5. Proposed Lazy-Loading & Font-Scoping Architecture (Future Phase)

### A. Split Metadata Registry vs Async Component Loader
1. **Lightweight metadata registry (`src/templates/metadata-registry.ts`):** Export only `TemplateDesignSystem` configs, `DEFAULT_TEMPLATE_VERSIONS`, `TEMPLATE_DEFAULT_COPY`, and `getCatalogVisibleTemplates()` — safe for dashboard/catalog/API routes with zero component JS cost.
2. **Async versioned component loader (`src/templates/component-loaders.ts`):** Map `${id}@${version}` → `() => import("./<slug>/components")`.
3. **SSR-safe public rendering:** Resolve the single pinned `(id, version)` module server-side (or via `next/dynamic` with SSR enabled) on `/i/[slug]` and `/i/[slug]/[guest]` so guests download **~12–18 KB** for 1 template instead of **`192.1 KB`** for 15 (projected ~85–90% reduction in template JS, growing even larger once v2 templates coexist).
4. **Editor compatibility:** Preload the active template immediately; keep `applyTemplateToDocument` metadata sync instant while showing a lightweight transition state only while a newly selected template chunk downloads.

### B. Route-Scoped Font Loading
1. Keep core brand fonts (`Cormorant_Garamond`, `DM_Sans`, `Plus_Jakarta_Sans`, `IBM_Plex_Mono`) in `app/layout.tsx`.
2. Move template-exclusive display/script fonts (e.g., `Syne`, `Bricolage_Grotesque`, `Antonio`, `Unbounded`, `La_Belle_Aurore`, `Pinyon_Script`) into per-template font loader modules imported only by the matching template's component bundle (or route group CSS variables).
3. Verify font variables in `DocumentRenderer` so Visual Studio custom font overrides continue working for every allowed font choice.

---

## 6. Compatibility Risks & Recommended Phase

| Risk | Mitigation |
|---|---|
| Flash of unstyled/fallback template on initial SSR load | Resolve dynamic loader with SSR enabled on `/i/[slug]` routes; keep unit tests asserting immediate cover visibility |
| Existing synchronous `getTemplateComponentOverrides()` callers & tests | Keep synchronous registry export temporarily alongside async loader until all callers migrate |
| Missing `@font-face` when a user picks a custom font in Visual Studio | Keep Visual Studio's selectable font picker loaded on editor routes, and scope only unreferenced template-exclusive fonts |
| Coexisting v1/v2 bundle growth | Dynamic `id@version` loaders prevent every new v2 template from bloating v1 public invitation payloads |

**Recommended implementation phase:** **Phase 2C (After Balai Keraton v2 ships and proves `id@version` coexistence in staging)** — lowest risk once the second versioned bundle exists to validate splitting both by slug and by version.
