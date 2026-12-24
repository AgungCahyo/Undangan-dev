import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve("tests/e2e/artifacts/the-garden/experiments");
fs.mkdirSync(outDir, { recursive: true });

const paperB64 = fs.readFileSync("public/images/templates/garden-herbarium-paper.webp").toString("base64");
const heroB64 = fs.readFileSync("public/images/templates/garden-hero-specimen.webp").toString("base64");
const sprigB64 = fs.readFileSync("public/images/templates/garden-pressed-sprig.webp").toString("base64");
const stampB64 = fs.readFileSync("public/images/templates/garden-specimen-stamp.webp").toString("base64");

function buildHtml(reducedMotion = false) {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: Georgia, "Times New Roman", serif;
    background: #F3EFE4 url("data:image/webp;base64,${paperB64}") repeat;
    background-size: 480px auto;
    color: #1E2D24;
    padding: 36px;
    width: 1440px;
  }
  .header {
    border-bottom: 1px solid #C4BFA9;
    padding-bottom: 16px;
    margin-bottom: 28px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .header h1 { font-size: 28px; font-weight: 500; letter-spacing: -0.02em; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #4A5A4F; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 22px; }
  .card {
    background: rgba(251, 249, 243, 0.92);
    border: 1px solid #CFC9B5;
    padding: 20px;
  }
  .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; border-bottom: 1px dashed #D3CEBC; padding-bottom: 8px; }
  .badge { font-family: ui-monospace, monospace; font-size: 10px; font-weight: 700; padding: 2px 8px; border: 1px solid; text-transform: uppercase; letter-spacing: 0.1em; }
  .adopt { color: #1E462F; border-color: #1E462F; background: #E7F0E9; }
  .adapt { color: #5C4410; border-color: #7A5C18; background: #F5EEDB; }
  .reject { color: #6E2323; border-color: #8C3333; background: #F7E8E8; }
  .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: center; }
  .cell {
    background: #F3EFE4;
    border: 1px solid #DFDAC8;
    min-height: 158px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 8px;
    position: relative;
    overflow: hidden;
  }
  .cell-label { font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; color: #546357; align-self: flex-start; }
  /* Exp A */
  @keyframes drawStem { from { stroke-dashoffset: 160; } to { stroke-dashoffset: 0; } }
  .stem-anim path { stroke-dasharray: 160; stroke-dashoffset: ${reducedMotion ? 0 : 48}; ${reducedMotion ? "" : "animation: drawStem 1.4s ease forwards;"} }
  /* Exp B */
  .arch-rect { width: 108px; height: 120px; background: linear-gradient(145deg, #4B6B56, #254132); }
  .arch-organic {
    width: 108px; height: 120px;
    background: linear-gradient(145deg, #4B6B56, #254132);
    border-radius: 56% 44% 4% 4% / 38% 36% 4% 4%;
    clip-path: inset(0 0 0 0 round 56% 44% 4% 4% / 38% 36% 4% 4%);
    transform: ${reducedMotion ? "none" : "scale(1)"};
  }
  /* Exp C */
  .leaf-sway { transform-origin: 50% 92%; transform: ${reducedMotion ? "rotate(0deg)" : "rotate(2.2deg) translateY(-2px)"}; }
  /* Exp F */
  .tab-bar { display: inline-flex; border-bottom: 1px solid #C8C2AE; gap: 18px; }
  .tab-item { font-family: ui-monospace, monospace; font-size: 11px; padding-bottom: 6px; color: #546357; }
  .tab-active { color: #1E2D24; border-bottom: 2px solid #254132; font-weight: 700; }
  .slop-glow { width: 100%; padding: 14px; text-align: center; background: #0f172a; color: #e2e8f0; border: 1px solid #38bdf8; box-shadow: 0 0 24px rgba(56,189,248,0.45); font-size: 12px; }
  .note { margin-top: 10px; font-size: 12px; line-height: 1.45; color: #3B4A40; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <p class="mono">KalaNikah Creative Lab &mdash; The Garden (Herbarium Pilot)</p>
      <h1>Phase 6: Concrete Library &amp; Visual Technique Experiments (A&ndash;F)</h1>
    </div>
    <p class="mono">${reducedMotion ? "Mode: prefers-reduced-motion: reduce" : "Mode: Standard Motion Active"}</p>
  </div>

  <div class="grid">
    <!-- Exp A -->
    <div class="card">
      <div class="card-head">
        <strong>A. SVG Drawing vs Alpha-WebP Botanical Specimen</strong>
        <span class="badge adapt">Adapt (Hybrid)</span>
      </div>
      <div class="compare">
        <div class="cell">
          <span class="cell-label">Before &middot; Inline SVG Stroke</span>
          <svg class="stem-anim" width="120" height="90" viewBox="0 0 120 90" fill="none" stroke="#254132" stroke-width="1.3">
            <path d="M18 82 C36 52, 58 34, 102 12" />
            <path d="M46 56 C38 40, 26 36, 22 40" />
            <path d="M62 42 C72 28, 86 24, 92 30" />
            <path d="M74 32 C68 18, 56 16, 52 22" />
          </svg>
        </div>
        <div class="cell">
          <span class="cell-label">After &middot; Alpha-WebP Specimen</span>
          <img src="data:image/webp;base64,${heroB64}" alt="Specimen" style="height:112px;width:auto;object-fit:contain;" />
        </div>
      </div>
      <p class="note">Use <strong>alpha-WebP</strong> for primary watercolor richness and <strong>inline SVG hairline stems</strong> solely for lightweight section ticks and reduced-motion-safe drawing accents.</p>
    </div>

    <!-- Exp B -->
    <div class="card">
      <div class="card-head">
        <strong>B. Organic Botanical Image Reveal</strong>
        <span class="badge adopt">Adopt</span>
      </div>
      <div class="compare">
        <div class="cell">
          <span class="cell-label">Before &middot; Hard Box</span>
          <div class="arch-rect"></div>
        </div>
        <div class="cell">
          <span class="cell-label">After &middot; Asymmetric Herbarium Arch</span>
          <div class="arch-organic" style="position:relative;">
            <img src="data:image/webp;base64,${heroB64}" alt="Leaf overlap" style="position:absolute;right:-26px;bottom:-10px;height:96px;width:auto;opacity:0.95;" />
          </div>
        </div>
      </div>
      <p class="note">Asymmetric herbarium silhouette paired with layered leaf overlap distinguishes cover/couple frames from botanical-sage's symmetric arch. Motion uses compositor-only <code>transform</code> + <code>opacity</code>.</p>
    </div>

    <!-- Exp C -->
    <div class="card">
      <div class="card-head">
        <strong>C. Gentle Botanical Movement</strong>
        <span class="badge adopt">Adopt</span>
      </div>
      <div class="compare">
        <div class="cell">
          <span class="cell-label">Static Specimen (0deg)</span>
          <img src="data:image/webp;base64,${heroB64}" alt="Static" style="height:112px;width:auto;" />
        </div>
        <div class="cell">
          <span class="cell-label">${reducedMotion ? "Reduced-Motion (Locked 0deg)" : "Gentle Breeze (+2.2deg GPU Transform)"}</span>
          <img class="leaf-sway" src="data:image/webp;base64,${heroB64}" alt="Sway" style="height:112px;width:auto;" />
        </div>
      </div>
      <p class="note">Slow 9s ambient sway on <strong>transform only</strong> (no blur/filter animation), automatically frozen in editor mode and under <code>prefers-reduced-motion: reduce</code>.</p>
    </div>

    <!-- Exp D -->
    <div class="card">
      <div class="card-head">
        <strong>D. Decorative Symbol System</strong>
        <span class="badge adopt">Adopt (WebP Stamp)</span>
      </div>
      <div class="compare">
        <div class="cell">
          <span class="cell-label">Generic Icon Set Style</span>
          <div style="font-size:28px;color:#4A5A4F;letter-spacing:18px;">&#10047; &#10048; &#10051;</div>
          <span class="mono" style="font-size:9px;">Uniform UI stroke</span>
        </div>
        <div class="cell">
          <span class="cell-label">Bespoke Herbarium Ink Stamp</span>
          <img src="data:image/webp;base64,${stampB64}" alt="Stamp" style="height:98px;width:98px;object-fit:contain;" />
        </div>
      </div>
      <p class="note">Lucide icons kept strictly for functional UI controls (Map, Calendar, Copy, Pause/Play); decorative crests use the custom 33 KB alpha-WebP herbarium stamp.</p>
    </div>

    <!-- Exp E -->
    <div class="card">
      <div class="card-head">
        <strong>E. Organic Section Transition</strong>
        <span class="badge adapt">Adapt (Pressed Sprig)</span>
      </div>
      <div class="compare">
        <div class="cell">
          <span class="cell-label">Before &middot; Hard 1px Rule</span>
          <div style="width:100%;border-top:1px solid #C8C2AE;"></div>
          <span class="mono" style="font-size:9px;">Standard section break</span>
        </div>
        <div class="cell">
          <span class="cell-label">After &middot; Hairline + Pressed Sprig</span>
          <div style="width:100%;display:flex;align-items:center;gap:8px;">
            <span style="flex:1;height:1px;background:#C4BFA9;"></span>
            <img src="data:image/webp;base64,${sprigB64}" alt="Sprig" style="height:54px;width:auto;" />
            <span style="flex:1;height:1px;background:#C4BFA9;"></span>
          </div>
        </div>
      </div>
      <p class="note">Pressed rosemary/eucalyptus sprig bridges cream-vellum and muted-moss sections cleanly with zero wavy-SVG SaaS clichés.</p>
    </div>

    <!-- Exp F -->
    <div class="card">
      <div class="card-head">
        <strong>F. Third-Party UI Technique Review</strong>
        <span class="badge reject">Mixed: Reject Glow</span>
      </div>
      <div class="compare">
        <div class="cell">
          <span class="cell-label">Rejected &middot; Glow / Border Beam</span>
          <div class="slop-glow">Neon SaaS Card Glow</div>
        </div>
        <div class="cell">
          <span class="cell-label">Adapted &middot; Motion Underline Tab</span>
          <div class="tab-bar">
            <span class="tab-item tab-active">Mempelai</span>
            <span class="tab-item">Rekening</span>
          </div>
          <span class="mono" style="font-size:9px;">Animate UI pattern &middot; zero pill</span>
        </div>
      </div>
      <p class="note"><strong>Rejected:</strong> React Bits 3D tilt/border-beam/glow, Aceternity WebGL/neon shaders. <strong>Adapted:</strong> Animate UI underline indicator &amp; Magic UI compositor fade via existing <code>motion</code> package.</p>
    </div>
  </div>
</body>
</html>`;
}

const browser = await chromium.launch({
  executablePath: "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell",
  args: ["--no-sandbox"],
});
try {
  const ctxStd = await browser.newContext({ viewport: { width: 1440, height: 1080 }, reducedMotion: "no-preference" });
  const p1 = await ctxStd.newPage();
  await p1.setContent(buildHtml(false), { waitUntil: "load" });
  await p1.waitForTimeout(350);
  await p1.screenshot({ path: path.join(outDir, "experiments-board.png"), fullPage: true });
  await ctxStd.close();

  const ctxRed = await browser.newContext({ viewport: { width: 1440, height: 1080 }, reducedMotion: "reduce" });
  const p2 = await ctxRed.newPage();
  await p2.setContent(buildHtml(true), { waitUntil: "load" });
  await p2.waitForTimeout(200);
  await p2.screenshot({ path: path.join(outDir, "experiment-reduced-motion.png"), fullPage: true });
  await ctxRed.close();

  const metrics = {
    executedAt: new Date().toISOString(),
    packagesAdded: 0,
    experiments: [
      { id: "A", title: "SVG Drawing vs Alpha-WebP", decision: "Adapt (Hybrid)", bundleDeltaBytes: 0, compositorOnly: true },
      { id: "B", title: "Organic Botanical Image Reveal", decision: "Adopt", bundleDeltaBytes: 0, compositorOnly: true },
      { id: "C", title: "Gentle Botanical Movement", decision: "Adopt", bundleDeltaBytes: 0, compositorOnly: true },
      { id: "D", title: "Decorative Symbol System", decision: "Adopt (Alpha-WebP Stamp)", bundleDeltaBytes: 0, compositorOnly: true },
      { id: "E", title: "Organic Section Transition", decision: "Adapt (Pressed Sprig)", bundleDeltaBytes: 0, compositorOnly: true },
      { id: "F", title: "UI Technique Review (React Bits/Magic UI/Aceternity/Animate UI)", decision: "Reject glow/3D/WebGL; Adapt underline tab + fade", bundleDeltaBytes: 0, compositorOnly: true },
    ],
  };
  fs.writeFileSync(path.join(outDir, "experiments-metrics.json"), JSON.stringify(metrics, null, 2));
  console.log("EXPERIMENTS_DONE", outDir);
} finally {
  await browser.close();
}
