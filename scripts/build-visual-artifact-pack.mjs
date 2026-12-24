import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const CHROME_PATH = "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const OUT_ROOT = "tests/e2e/artifacts/template-pilot";
const FULL_DIR = `${OUT_ROOT}/fullpage`;
const MODES_DIR = `${OUT_ROOT}/modes`;

mkdirSync(FULL_DIR, { recursive: true });
mkdirSync(MODES_DIR, { recursive: true });

async function hideDevBadge(page) {
  await page.addStyleTag({
    content: `
      nextjs-portal,
      [data-nextjs-dialog-overlay],
      [data-nextjs-toast],
      [data-next-badge-root],
      #__next-build-watcher,
      #next-route-announcer {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
    `,
  });
}

async function waitForPageReady(page) {
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((resolve) => {
          const t = setTimeout(resolve, 5000);
          img.addEventListener("load", () => { clearTimeout(t); resolve(); }, { once: true });
          img.addEventListener("error", () => { clearTimeout(t); resolve(); }, { once: true });
        });
      })
    );
  });
  await page.waitForTimeout(450);
}

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  try {
    // 1. Desktop 1440x900 full-page & gallery captures
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    const dPage = await desktopCtx.newPage();

    // Updated /templates gallery with ALL 9 real cover thumbnails
    console.log("[artifact] /templates gallery");
    await dPage.goto(`${BASE_URL}/templates`, { waitUntil: "networkidle", timeout: 45000 });
    await hideDevBadge(dPage);
    await dPage.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await dPage.waitForTimeout(600);
    await dPage.evaluate(() => window.scrollTo(0, 0));
    await waitForPageReady(dPage);
    await dPage.screenshot({
      path: `${MODES_DIR}/templates-gallery.png`,
      fullPage: true,
    });

    // Homepage featured templates section
    console.log("[artifact] / homepage featured templates");
    await dPage.goto(`${BASE_URL}/`, { waitUntil: "networkidle", timeout: 45000 });
    await hideDevBadge(dPage);
    await waitForPageReady(dPage);
    const tplSection = dPage.locator("#templates");
    if ((await tplSection.count()) > 0) {
      await tplSection.scrollIntoViewIfNeeded();
      await dPage.waitForTimeout(250);
      await tplSection.screenshot({
        path: `${MODES_DIR}/homepage-templates.png`,
      });
    }

    // Updated pilots full-page desktop + refreshed cover/modes
    for (const slug of ["the-heritage", "the-magazine"]) {
      console.log(`[artifact] ${slug} desktop fullpage + modes`);
      // Cover desktop (published)
      await dPage.goto(`${BASE_URL}/e2e/template-compare?template=${slug}&screen=cover&mode=published`, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      await hideDevBadge(dPage);
      await waitForPageReady(dPage);
      await dPage.screenshot({ path: `${OUT_ROOT}/pilots/${slug}-cover-desktop.png` });
      await dPage.screenshot({ path: `${MODES_DIR}/${slug}-cover-published.png` });

      // Cover editor
      await dPage.goto(`${BASE_URL}/e2e/template-compare?template=${slug}&screen=cover&mode=editor`, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      await hideDevBadge(dPage);
      await waitForPageReady(dPage);
      await dPage.screenshot({ path: `${MODES_DIR}/${slug}-cover-editor.png` });

      // Cover preview
      await dPage.goto(`${BASE_URL}/e2e/template-compare?template=${slug}&screen=cover&mode=preview`, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      await hideDevBadge(dPage);
      await waitForPageReady(dPage);
      await dPage.screenshot({ path: `${MODES_DIR}/${slug}-cover-preview.png` });

      // Full-page desktop content
      await dPage.goto(`${BASE_URL}/e2e/template-compare?template=${slug}&screen=content&mode=published`, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      await hideDevBadge(dPage);
      await waitForPageReady(dPage);
      await dPage.screenshot({
        path: `${FULL_DIR}/${slug}-fullpage-desktop.png`,
        fullPage: true,
      });
    }

    await desktopCtx.close();

    // 2. Mobile 390x844 full-page + cover captures
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    const mPage = await mobileCtx.newPage();

    for (const slug of ["the-heritage", "the-magazine"]) {
      console.log(`[artifact] ${slug} mobile cover + fullpage`);
      await mPage.goto(`${BASE_URL}/e2e/template-compare?template=${slug}&screen=cover&mode=published`, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      await hideDevBadge(mPage);
      await waitForPageReady(mPage);
      await mPage.screenshot({ path: `${OUT_ROOT}/pilots/${slug}-cover-mobile.png` });

      await mPage.goto(`${BASE_URL}/e2e/template-compare?template=${slug}&screen=content&mode=published`, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      await hideDevBadge(mPage);
      await waitForPageReady(mPage);
      await mPage.screenshot({
        path: `${FULL_DIR}/${slug}-fullpage-mobile.png`,
        fullPage: true,
      });
    }

    await mobileCtx.close();

    // 3. Build self-contained HTML comparison board
    const baselines = [
      "classic-signature",
      "editorial-gold",
      "botanical-sage",
      "classic-burgundy",
      "rose-terracotta",
      "coastal-navy",
      "minimal-ivory",
    ];
    const pilots = ["the-heritage", "the-magazine"];
    const card = (label, imgPath, note) =>
      existsSync(`${OUT_ROOT}/${imgPath}`)
        ? `<figure><h3>${label}</h3><img src="${imgPath}" alt="${label}" /><figcaption>${note}</figcaption></figure>`
        : "";

    const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>KalaNikah — Template Comparison Board</title>
<style>
  body { font-family: system-ui, sans-serif; background: #f6f3ee; color: #1c1917; margin: 0; padding: 32px; }
  h1, h2 { font-family: Georgia, serif; font-weight: 500; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 20px; margin-bottom: 40px; }
  figure { margin: 0; background: #fff; border: 1px solid #d6d0c4; padding: 12px; }
  figure h3 { margin: 0 0 8px; font-size: 14px; letter-spacing: 0.04em; text-transform: uppercase; }
  figure img { width: 100%; height: auto; display: block; border: 1px solid #eeeae2; }
  figcaption { font-size: 12px; color: #57534e; margin-top: 8px; }
</style>
</head>
<body>
  <h1>KalaNikah — Visual Comparison Board</h1>
  <p>Baseline 7 template existing vs. Pilot <strong>The Heritage</strong> &amp; <strong>The Magazine</strong>.</p>
  <h2>Pilot Templates (Desktop &amp; Mobile Covers)</h2>
  <div class="grid">
    ${pilots.map((s) => card(`${s} — Desktop Cover`, `pilots/${s}-cover-desktop.png`, "1440×900 published cover")).join("")}
    ${pilots.map((s) => card(`${s} — Mobile Cover`, `pilots/${s}-cover-mobile.png`, "390×844 published cover")).join("")}
  </div>
  <h2>Pilot Sections (Story, Events, Gallery, Closing)</h2>
  <div class="grid">
    ${pilots.flatMap((s) =>
      ["couple", "story", "events", "gallery", "rsvp", "gift", "closing"].map((sec) =>
        card(`${s} — ${sec}`, `pilots/${s}-${sec}-desktop.png`, `Desktop section: ${sec}`)
      )
    ).join("")}
  </div>
  <h2>Mode Compatibility (Editor / Preview / Published) &amp; Gallery</h2>
  <div class="grid">
    ${card("/templates Gallery (9 Real Cover Thumbnails)", "modes/templates-gallery.png", "All 9 preview cards use actual rendered template covers")}
    ${card("Homepage Featured Templates", "modes/homepage-templates.png", "No dark overlay hiding template typography")}
    ${pilots.flatMap((s) =>
      ["editor", "preview", "published"].map((m) =>
        card(`${s} — ${m}`, `modes/${s}-cover-${m}.png`, `Render mode: ${m}`)
      )
    ).join("")}
  </div>
  <h2>Baseline 7 Existing Templates (Covers)</h2>
  <div class="grid">
    ${baselines.map((s) => card(`${s} — Baseline Cover`, `baseline/${s}-cover-desktop.png`, "1440×900 baseline render")).join("")}
  </div>
  <h2>Full-Page Renders (Desktop &amp; Mobile)</h2>
  <div class="grid">
    ${pilots.map((s) => card(`${s} — Full Page Desktop`, `fullpage/${s}-fullpage-desktop.png`, "1440px full scroll")).join("")}
    ${pilots.map((s) => card(`${s} — Full Page Mobile`, `fullpage/${s}-fullpage-mobile.png`, "390px full scroll")).join("")}
  </div>
</body>
</html>`;

    writeFileSync(`${OUT_ROOT}/comparison-board.html`, html, "utf8");
    console.log(`[artifact] wrote ${OUT_ROOT}/comparison-board.html`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
