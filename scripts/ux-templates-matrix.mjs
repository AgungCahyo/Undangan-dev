import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT_DIR = path.resolve("docs/ux-refinement");
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";

const ACTIVE_TEMPLATES = [
  "botanical-sage",
  "rose-terracotta",
  "classic-burgundy",
  "classic-signature",
  "editorial-gold",
  "minimal-ivory",
  "coastal-navy",
  "the-heritage",
  "the-magazine",
  "the-garden",
  "the-riviera",
  "the-letter",
  "the-atelier",
  "the-noir",
  "the-celebration",
];

async function main() {
  const watchdog = setTimeout(() => {
    console.error("WATCHDOG: ux-templates-matrix exceeded 95s");
    process.exit(2);
  }, 95000);
  watchdog.unref();

  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: EXEC_PATH,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const results = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 320, height: 640 },
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(18000);

    for (const id of ACTIVE_TEMPLATES) {
      const pageErrors = [];
      const consoleErrors = [];
      const onPageError = (err) => pageErrors.push(String(err?.message || err).slice(0, 180));
      const onConsole = (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 180));
      };
      page.on("pageerror", onPageError);
      page.on("console", onConsole);

      const entry = {
        id,
        overflow320: 0,
        overflow1440: 0,
        brokenImages: [],
        pageErrors: [],
        consoleErrors: [],
        textLength: 0,
      };

      try {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(
          `${BASE_URL}/e2e/template-compare?template=${encodeURIComponent(id)}&screen=content&mode=preview`,
          { waitUntil: "domcontentloaded", timeout: 20000 }
        );
        await page.waitForTimeout(350);

        const m320 = await page.evaluate(() => ({
          overflow: Math.max(
            document.documentElement.scrollWidth - window.innerWidth,
            document.body.scrollWidth - window.innerWidth
          ),
          textLength: (document.body.innerText || "").trim().length,
          brokenImgs: Array.from(document.querySelectorAll("img"))
            .filter((img) => img.complete && img.naturalWidth === 0 && !img.src.startsWith("data:"))
            .map((img) => img.getAttribute("src") || "(no-src)")
            .slice(0, 8),
        }));

        entry.overflow320 = m320.overflow;
        entry.textLength = m320.textLength;
        entry.brokenImages = m320.brokenImgs;

        await page.setViewportSize({ width: 1440, height: 900 });
        await page.waitForTimeout(150);
        entry.overflow1440 = await page.evaluate(() =>
          Math.max(
            document.documentElement.scrollWidth - window.innerWidth,
            document.body.scrollWidth - window.innerWidth
          )
        );
      } catch (err) {
        entry.error = String(err?.message || err).slice(0, 180);
      } finally {
        entry.pageErrors = pageErrors.slice(0, 4);
        entry.consoleErrors = consoleErrors.slice(0, 4);
        results.push(entry);
        page.off("pageerror", onPageError);
        page.off("console", onConsole);
      }
    }

    await context.close();
  } finally {
    await browser.close();
    clearTimeout(watchdog);
  }

  await writeFile(
    path.join(OUT_DIR, "templates-summary.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), count: results.length, results }, null, 2)
  );

  console.log(`=== TEMPLATES MATRIX (${results.length}) ===`);
  for (const r of results) {
    console.log(
      `${r.id} | ov320=${r.overflow320} | ov1440=${r.overflow1440} | brokenImgs=${r.brokenImages.length} | pageErr=${r.pageErrors.length} | consoleErr=${r.consoleErrors.length} | textLen=${r.textLength}`
    );
    if (r.brokenImages.length > 0) console.log(`  broken: ${r.brokenImages.join(", ")}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
