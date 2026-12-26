import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT_DIR = path.resolve("docs/ux-refinement");
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

const CAPTURE_SET = new Set(["320x640", "390x844", "1440x900"]);
const SCREENSHOT_ROUTES = new Set(["/", "/templates", "/pricing", "/login"]);

const PUBLIC_ROUTES = [
  "/",
  "/templates",
  "/templates/editorial-gold",
  "/pricing",
  "/login",
  "/register",
  "/forgot-password",
  "/business",
  "/onboarding",
  "/e2e/builder",
];

const AUTH_GATED_ROUTES = [
  "/dashboard",
  "/dashboard/account",
  "/dashboard/billing",
  "/business/dashboard",
  "/admin",
  "/platform-admin",
];

function slugifyRoute(route) {
  if (route === "/") return "home";
  return route.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
}

async function main() {
  const watchdog = setTimeout(() => {
    console.error("WATCHDOG: ux-routes-matrix exceeded 95s");
    process.exit(2);
  }, 95000);
  watchdog.unref();

  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: EXEC_PATH,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    authGatedChecks: [],
    publicRouteChecks: [],
  };

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);

    for (const route of AUTH_GATED_ROUTES) {
      const consoleErrors = [];
      const onConsole = (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 180));
      };
      page.on("console", onConsole);
      try {
        const res = await page.goto(`${BASE_URL}${route}`, {
          waitUntil: "domcontentloaded",
          timeout: 15000,
        });
        await page.waitForTimeout(250);
        const finalPath = new URL(page.url()).pathname;
        const redirectedToAuth =
          finalPath !== route &&
          (finalPath.includes("login") || finalPath.includes("auth") || finalPath === "/");
        report.authGatedChecks.push({
          route,
          status: res ? res.status() : null,
          finalPath,
          result: redirectedToAuth ? "AUTH_GATED" : "REACHABLE",
          consoleErrors: consoleErrors.slice(0, 3),
        });
      } catch (err) {
        report.authGatedChecks.push({
          route,
          result: "ERROR",
          error: String(err?.message || err).slice(0, 180),
        });
      } finally {
        page.off("console", onConsole);
      }
    }

    for (const route of PUBLIC_ROUTES) {
      const consoleErrors = [];
      const pageErrors = [];
      const hydrationWarnings = [];
      const onConsole = (msg) => {
        const text = msg.text();
        if (/hydration|did not match|Text content does not match/i.test(text)) {
          hydrationWarnings.push(text.slice(0, 220));
        }
        if (msg.type() === "error") {
          consoleErrors.push(text.slice(0, 220));
        }
      };
      const onPageError = (err) => {
        pageErrors.push(String(err?.message || err).slice(0, 220));
      };
      page.on("console", onConsole);
      page.on("pageerror", onPageError);

      const entry = {
        route,
        httpStatus: null,
        finalPath: null,
        overflowViewports: [],
        brokenImages: [],
        smallInputsMobile: [],
        consoleErrors: [],
        pageErrors: [],
        hydrationWarnings: [],
        screenshots: [],
        viewports: [],
      };

      try {
        await page.setViewportSize({ width: 1280, height: 800 });
        const res = await page.goto(`${BASE_URL}${route}`, {
          waitUntil: "domcontentloaded",
          timeout: 20000,
        });
        entry.httpStatus = res ? res.status() : null;
        entry.finalPath = new URL(page.url()).pathname;
        await page.waitForTimeout(350);

        for (const vp of VIEWPORTS) {
          await page.setViewportSize(vp);
          await page.waitForTimeout(100);
          const vpKey = `${vp.width}x${vp.height}`;

          const metrics = await page.evaluate(() => {
            const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
            const bodyOverflow = document.body.scrollWidth - window.innerWidth;
            const brokenImgs = Array.from(document.querySelectorAll("img"))
              .filter((img) => img.complete && img.naturalWidth === 0 && !img.src.startsWith("data:"))
              .map((img) => img.getAttribute("src") || "(no-src)")
              .slice(0, 8);
            const smallInputs =
              window.innerWidth === 390
                ? Array.from(document.querySelectorAll("input, select, textarea"))
                    .filter((el) => {
                      const type = (el.getAttribute("type") || "").toLowerCase();
                      if (["hidden", "checkbox", "radio", "file", "color", "range"].includes(type)) {
                        return false;
                      }
                      const rect = el.getBoundingClientRect();
                      return rect.width > 0 && rect.height > 0;
                    })
                    .map((el) => ({
                      tag: el.tagName.toLowerCase(),
                      name: el.getAttribute("id") || el.getAttribute("name") || el.getAttribute("placeholder") || "field",
                      fontSize: parseFloat(window.getComputedStyle(el).fontSize || "16"),
                    }))
                    .filter((x) => x.fontSize < 15.5)
                    .slice(0, 6)
                : [];
            return {
              scrollWidth: document.documentElement.scrollWidth,
              docOverflow,
              bodyOverflow,
              brokenImgs,
              smallInputs,
            };
          });

          entry.viewports.push({
            vp: vpKey,
            overflow: Math.max(metrics.docOverflow, metrics.bodyOverflow),
            scrollWidth: metrics.scrollWidth,
          });

          if (metrics.docOverflow > 1 || metrics.bodyOverflow > 1) {
            entry.overflowViewports.push({
              vp: vpKey,
              docOverflow: metrics.docOverflow,
              bodyOverflow: metrics.bodyOverflow,
            });
          }
          for (const src of metrics.brokenImgs) {
            if (!entry.brokenImages.includes(src)) entry.brokenImages.push(src);
          }
          if (vp.width === 390 && metrics.smallInputs.length > 0) {
            entry.smallInputsMobile = metrics.smallInputs;
          }
          if (SCREENSHOT_ROUTES.has(route) && CAPTURE_SET.has(vpKey)) {
            const filename = `route-${slugifyRoute(route)}-${vpKey}.png`;
            await page.screenshot({ path: path.join(OUT_DIR, filename), fullPage: false });
            entry.screenshots.push(filename);
          }
        }
      } catch (err) {
        entry.error = String(err?.message || err).slice(0, 200);
      } finally {
        entry.consoleErrors = consoleErrors.slice(0, 6);
        entry.pageErrors = pageErrors.slice(0, 6);
        entry.hydrationWarnings = hydrationWarnings.slice(0, 6);
        report.publicRouteChecks.push(entry);
        page.off("console", onConsole);
        page.off("pageerror", onPageError);
      }
    }

    await context.close();
  } finally {
    await browser.close();
    clearTimeout(watchdog);
  }

  await writeFile(path.join(OUT_DIR, "routes-summary.json"), JSON.stringify(report, null, 2));

  console.log("=== AUTH GATED ROUTES ===");
  for (const r of report.authGatedChecks) {
    console.log(`${r.route} -> ${r.result} (${r.finalPath || r.error})`);
  }
  console.log("\n=== PUBLIC ROUTES (10 VIEWPORTS) ===");
  for (const r of report.publicRouteChecks) {
    const ov = r.overflowViewports.map((x) => `${x.vp}(+${Math.max(x.docOverflow, x.bodyOverflow)})`).join(", ");
    console.log(
      `${r.route} | status=${r.httpStatus} | overflow=[${ov || "none"}] | brokenImgs=${r.brokenImages.length} | smallInputs390=${r.smallInputsMobile.length} | pageErr=${r.pageErrors.length} | consoleErr=${r.consoleErrors.length} | hydr=${r.hydrationWarnings.length}`
    );
    if (r.brokenImages.length > 0) console.log(`  brokenImgs: ${r.brokenImages.join(", ")}`);
    if (r.smallInputsMobile.length > 0) console.log(`  smallInputs390: ${JSON.stringify(r.smallInputsMobile)}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
