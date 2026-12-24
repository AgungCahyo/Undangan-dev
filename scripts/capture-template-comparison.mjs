import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";

const OUT_ROOT = path.resolve("tests/e2e/artifacts/template-pilot");
fs.mkdirSync(OUT_ROOT, { recursive: true });

const MODE = process.argv[2] || "baseline";

const EXISTING = [
  "classic-signature",
  "editorial-gold",
  "botanical-sage",
  "classic-burgundy",
  "rose-terracotta",
  "coastal-navy",
  "minimal-ivory",
];

const PILOTS = ["the-heritage", "the-magazine"];

const ALL = [...EXISTING, ...PILOTS];

async function waitStable(page) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]);
    }
  });
  await page.waitForTimeout(700);
}

async function scrollAndCaptureSection(page, selector, outPath, fallbackY = null) {
  const loc = page.locator(selector).first();
  const count = await loc.count();
  if (count > 0) {
    await loc.scrollIntoViewIfNeeded();
    await page.waitForTimeout(650);
    await page.screenshot({ path: outPath });
    return true;
  }
  if (fallbackY !== null) {
    await page.evaluate((y) => window.scrollTo(0, y), fallbackY);
    await page.waitForTimeout(500);
    await page.screenshot({ path: outPath });
  }
  return false;
}

async function captureTemplateSet(browser, templates, subdir, options = {}) {
  const dir = path.join(OUT_ROOT, subdir);
  fs.mkdirSync(dir, { recursive: true });

  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();

  const metrics = {};

  for (const tpl of templates) {
    console.log(`[${subdir}] Capturing ${tpl}...`);
    const coverUrl = `${BASE_URL}/e2e/template-compare?template=${tpl}&screen=cover&mode=${options.renderMode || "preview"}`;
    await page.goto(coverUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await waitStable(page);
    await page.screenshot({ path: path.join(dir, `${tpl}-cover-desktop.png`) });

    const contentUrl = `${BASE_URL}/e2e/template-compare?template=${tpl}&screen=content&mode=${options.renderMode || "preview"}`;
    await page.goto(contentUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await waitStable(page);

    // Measure document scroll height and key styles
    const docStats = await page.evaluate(() => {
      const root = document.querySelector("[data-kn-template]");
      const h = document.documentElement.scrollHeight;
      const w = document.documentElement.scrollWidth;
      const vw = window.innerWidth;
      const sectionCount = document.querySelectorAll("section[id]").length;
      return { scrollHeight: h, scrollWidth: w, overflowX: w > vw + 1, sectionCount, hasRoot: Boolean(root) };
    });
    metrics[tpl] = { desktop1440: docStats };

    await scrollAndCaptureSection(page, "#couple", path.join(dir, `${tpl}-couple-desktop.png`));
    await scrollAndCaptureSection(page, "#story", path.join(dir, `${tpl}-story-desktop.png`));
    await scrollAndCaptureSection(page, "#events", path.join(dir, `${tpl}-events-desktop.png`));
    await scrollAndCaptureSection(page, "#gallery", path.join(dir, `${tpl}-gallery-desktop.png`));
    await scrollAndCaptureSection(page, "#closing, footer", path.join(dir, `${tpl}-closing-desktop.png`));
    if (options.captureExtras) {
      await scrollAndCaptureSection(page, "#gift", path.join(dir, `${tpl}-gift-desktop.png`));
      await scrollAndCaptureSection(page, "#rsvp", path.join(dir, `${tpl}-rsvp-desktop.png`));
      await scrollAndCaptureSection(page, "#wishes", path.join(dir, `${tpl}-wishes-desktop.png`));
    }
  }

  await ctx.close();

  // Mobile 390px covers + couple/events for selected set
  const mCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const mPage = await mCtx.newPage();
  for (const tpl of templates) {
    await mPage.goto(`${BASE_URL}/e2e/template-compare?template=${tpl}&screen=cover&mode=${options.renderMode || "preview"}`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitStable(mPage);
    await mPage.screenshot({ path: path.join(dir, `${tpl}-cover-mobile.png`) });
  }
  await mCtx.close();

  fs.writeFileSync(path.join(dir, "metrics.json"), JSON.stringify(metrics, null, 2));
}

async function runResponsiveQA(browser, templates) {
  const widths = [320, 360, 390, 430, 768, 1024, 1440];
  const dir = path.join(OUT_ROOT, "responsive");
  fs.mkdirSync(dir, { recursive: true });
  const report = {};

  for (const tpl of templates) {
    report[tpl] = {};
    for (const width of widths) {
      const height = width <= 430 ? 844 : width <= 1024 ? 900 : 900;
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();

      await page.goto(`${BASE_URL}/e2e/template-compare?template=${tpl}&screen=cover&mode=published`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await waitStable(page);
      const coverOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      }));

      await page.goto(`${BASE_URL}/e2e/template-compare?template=${tpl}&screen=content&mode=published`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await waitStable(page);
      const contentOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollHeight: document.documentElement.scrollHeight,
      }));

      report[tpl][width] = { cover: coverOverflow, content: contentOverflow };

      if (width === 320 || width === 768 || width === 1440) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(dir, `${tpl}-content-${width}.png`) });
      }
      await ctx.close();
    }
  }

  fs.writeFileSync(path.join(dir, "responsive-report.json"), JSON.stringify(report, null, 2));
  console.log("Responsive QA report:", JSON.stringify(report, null, 2));
}

async function main() {
  const browser = await chromium.launch({ executablePath: EXEC_PATH, headless: true });
  try {
    if (MODE === "baseline") {
      await captureTemplateSet(browser, EXISTING, "baseline");
    } else if (MODE === "pilots") {
      await captureTemplateSet(browser, PILOTS, "pilots", { captureExtras: true });
      // Also capture editor + published modes for both pilots
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const modeDir = path.join(OUT_ROOT, "modes");
      fs.mkdirSync(modeDir, { recursive: true });
      for (const tpl of PILOTS) {
        for (const mode of ["editor", "preview", "published"]) {
          await page.goto(`${BASE_URL}/e2e/template-compare?template=${tpl}&screen=cover&mode=${mode}`, {
            waitUntil: "domcontentloaded",
            timeout: 30000,
          });
          await waitStable(page);
          await page.screenshot({ path: path.join(modeDir, `${tpl}-cover-${mode}.png`) });
        }
        // Public template preview page
        await page.goto(`${BASE_URL}/templates/${tpl}`, { waitUntil: "domcontentloaded", timeout: 30000 });
        await waitStable(page);
        await page.screenshot({ path: path.join(modeDir, `${tpl}-public-preview.png`) });
      }
      // Template gallery page
      await page.goto(`${BASE_URL}/templates`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await waitStable(page);
      await page.screenshot({ path: path.join(modeDir, "templates-gallery.png"), fullPage: true });
      // Builder harness (template picker proof)
      await page.goto(`${BASE_URL}/e2e/builder`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await waitStable(page);
      await page.screenshot({ path: path.join(modeDir, "builder-picker.png") });
      await ctx.close();
      await runResponsiveQA(browser, PILOTS);
    } else if (MODE === "all") {
      await captureTemplateSet(browser, ALL, "compare-all");
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
