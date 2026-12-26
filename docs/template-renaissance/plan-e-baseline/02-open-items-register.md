# Plan E — Open Items Register

> Every missing, invalid, unverified, or blocked item is explicitly tracked as **OPEN** until fixed and re-verified.

| ID | Category | Item | Current Status | Evidence / Impact |
|---|---|---|---|---|
| OI-01 | Asset | Missing `public/images/templates/balai-keraton/{pendopo-arch.jpg,silk-burgundy.jpg,bone-paper.jpg}` | **OPEN — BROKEN** | 3 HTTP errors (`404`/`400`/`404`) on `classic-burgundy` v2 + broken catalog preview image references. Tests check string only, not disk existence. |
| OI-02 | Runtime / SSR | Opening hydration warning under `reducedMotion: "reduce"` | **OPEN** | Recorded across 12/15 active templates in `playwright-batch{1,2}.json`. Prime suspect: `useReducedMotion()` branching `rootAnimate` during render in `src/components/Opening.tsx:86,144-152` (verify across template-specific Openings too). |
| OI-03 | Visual Evidence | 14/15 Phase 2H screenshots invalid (`docs/template-renaissance/phase-2h/screenshots/`) | **OPEN — INVALID** | Stale Turbopack Build Error overlays (`Module not found: Can't resolve './feature-adapters'`); preserved untouched. Only `the-noir-320-nav.png` is valid UI. |
| OI-04 | Build | Production build (`npm run build`) unverified | **OPEN — UNVERIFIED / BLOCKED** | Prior Phase 2H run compiled cleanly (`30.8s`), then stalled at `Running TypeScript ...` (`RPC::DEADLINE_EXCEEDED`) in `4.0Gi` RAM / `0B` swap sandbox alongside dev server. |
| OI-05 | Tests | Missing `src/templates/phase2g-contract.test.ts` (`51` tests) & `docs/template-renaissance/phase-2g/` | **OPEN — MISSING** | Original unavailable without historical Git repo. Requires a **new** contract test suite explicitly labeled as replacement (never presented as original Phase 2G). |
| OI-06 | Architecture | `resolveTemplateCapabilities()` (`src/templates/shared/capabilities.ts:307`) has 0 non-test callers | **OPEN — PARTIAL** | Capabilities are declared on all 19 configs and read raw in builder components, but the shared resolver is not wired into runtime rendering. |
| OI-07 | Code Hygiene | 3 pre-existing ESLint warnings | **OPEN — LOW** | `scripts/qa-and-artifacts-the-garden.mjs:1:36` (unused `readFileSync`), `src/components/e2e/BuilderE2EHarness.tsx:187:19` (`no-img-element`), `src/components/photobooth/PhotoWall.tsx:483:27` (`no-img-element`). |
| OI-08 | External / Live | Live Supabase staging verification | **OPEN — NOT VERIFIED** | `.env.local` absent in sandbox; DB/Auth/Storage/RLS/RPC behavior untested against live staging. |
| OI-09 | Provenance | No Git repository / no remote origin | **OPEN — DEFERRED (PLAN E)** | Explicitly acknowledged under Plan E. Do not run `git init`, invent origin, or commit/push without separate approval. |
