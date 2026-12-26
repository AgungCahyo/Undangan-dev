import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const BASE_URL = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";
const OUT_DIR = path.resolve("docs/ux-refinement");
const CHROME_PATH = "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";

const VIEWPORTS = [
  { name: "320x640", width: 320, height: 640 },
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "412x915", width: 412, height: 915 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1920x1080", width: 1920, height: 1080 },
];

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

const AUTH_CHECK_ROUTES = [
  "/dashboard",
  "/dashboard/account",
  "/dashboard/billing",
  "/business/dashboard",
  "/admin",
  "/platform-admin",
];

const ACTIVE_TEMPLATES = [
  "botanical-sage-v2",
  "classic-burgundy-v2",
  "classic-signature-v2",
  "coastal-navy",
  "editorial-gold",
  "minimal-ivory",
  "rose-terracotta-v2",
  "the-atelier",
  "the-celebration",
  "the-garden",
  "the-heritage",
  "the-letter",
  "the-magazine",
  "the-noir",
  "the-riviera",
];

function isHydrationNoise(text) {
  return /hydration|did not match|server-rendered html/i.test(text);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    ...(existsSync(CHROME_PATH) ? { executablePath: CHROME_PATH } : {}),
  });

  const summary = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    publicRouteMatrix: [],
    authRoutes: [],
    builderE2E: {},
    templateMatrix: [],
    overflowFailures: [],
    consoleErrors: [],
    pageErrors: [],
    hydrationWarnings: [],
  };

  try {
    // 1. Check auth-gated routes honestly
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      for (const route of AUTH_CHECK_ROUTES) {
        try {
          const resp = await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 25000 });
          const finalUrl = page.url();
          const finalPath = new URL(finalUrl).pathname;
          const redirectedToAuth = finalPath.startsWith("/login") || finalPath.startsWith("/register");
          summary.authRoutes.push({
            route,
            status: resp?.status() ?? 0,
            finalPath,
            state: redirectedToAuth ? "AUTH_GATED" : "ACCESSIBLE",
          });
        } catch (err) {
          summary.authRoutes.push({ route, status: 0, state: "ERROR", error: String(err) });
        }
      }
      await ctx.close();
    }

    // 2. Global Public Route Viewport Matrix (all 10 viewports)
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);

      let routeConsoleErrors = [];
      let routePageErrors = [];
      let routeHydration = [];

      page.on("console", (msg) => {
        const text = msg.text();
        if (isHydrationNoise(text)) routeHydration.push(text);
        if (msg.type() === "error" && !/WebSocket|fonts\.googleapis|favicon/i.test(text)) {
          routeConsoleErrors.push(text);
        }
      });
      page.on("pageerror", (err) => {
        routePageErrors.push(err.message);
      });

      for (const route of PUBLIC_ROUTES) {
        routeConsoleErrors = [];
        routePageErrors = [];
        routeHydration = [];

        try {
          const resp = await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle", timeout: 30000 }).catch(() =>
            page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 })
          );
          await page.waitForTimeout(350);

          const metrics = await page.evaluate(() => {
            const docEl = document.documentElement;
            const body = document.body;
            const scrollW = Math.max(docEl.scrollWidth, body ? body.scrollWidth : 0);
            const innerW = window.innerWidth;
            const overflowPx = Math.max(0, Math.round(scrollW - innerW));
            const offenders = [];
            if (overflowPx > 1) {
              const all = Array.from(document.querySelectorAll("body *"));
              for (const el of all) {
                const rect = el.getBoundingClientRect();
                if (rect.right > innerW + 2 && rect.width > 0 && rect.height > 0) {
                  const tag = el.tagName.toLowerCase();
                  const cls = typeof el.className === "string" ? el.className.slice(0, 80) : "";
                  offenders.push({ tag, cls, right: Math.round(rect.right), width: Math.round(rect.width) });
                  if (offenders.length >= 6) break;
                }
              }
            }
            const brokenImages = Array.from(document.querySelectorAll("img"))
              .filter((img) => img.complete && img.naturalWidth === 0 && !img.getAttribute("src")?.startsWith("data:"))
              .map((img) => img.getAttribute("src"));

            return { scrollW, innerW, overflowPx, offenders, brokenImages };
          });

          const row = {
            route,
            viewport: vp.name,
            status: resp?.status() ?? 0,
            overflowPx: metrics.overflowPx,
            brokenImagesCount: metrics.brokenImages.length,
            consoleErrorsCount: routeConsoleErrors.length,
            pageErrorsCount: routePageErrors.length,
            hydrationWarningsCount: routeHydration.length,
          };
          summary.publicRouteMatrix.push(row);

          if (metrics.overflowPx > 1) {
            summary.overflowFailures.push({ route, viewport: vp.name, overflowPx: metrics.overflowPx, offenders: metrics.offenders });
          }
          if (routeConsoleErrors.length > 0) {
            summary.consoleErrors.push({ route, viewport: vp.name, errors: routeConsoleErrors });
          }
          if (routePageErrors.length > 0) {
            summary.pageErrors.push({ route, viewport: vp.name, errors: routePageErrors });
          }
          if (routeHydration.length > 0) {
            summary.hydrationWarnings.push({ route, viewport: vp.name, warnings: routeHydration });
          }

          // Capture key representative screenshots
          if (
            (vp.name === "320x640" && (route === "/" || route === "/pricing" || route === "/templates" || route === "/e2e/builder")) ||
            (vp.name === "390x844" && (route === "/" || route === "/templates" || route === "/login" || route === "/e2e/builder")) ||
            (vp.name === "1440x900" && (route === "/" || route === "/pricing" || route === "/e2e/builder"))
          ) {
            const safe = route === "/" ? "home" : route.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
            await page.screenshot({ path: path.join(OUT_DIR, `route-${safe}-${vp.name}.png`), fullPage: false });
          }
        } catch (err) {
          summary.publicRouteMatrix.push({ route, viewport: vp.name, status: 0, error: String(err) });
        }
      }
      await ctx.close();
    }

    // 3. Builder E2E Interactive Flow (mobile 320px + desktop 1440px)
    for (const vp of [
      { name: "320x640", width: 320, height: 640 },
      { name: "390x844", width: 390, height: 844 },
      { name: "1440x900", width: 1440, height: 900 },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const result = {
        stepsOverflow: {},
        modalScrollLockOk: false,
        modalEscapeOk: false,
        added3rdEventPersisted: false,
        deleteCancelKeptEvent: false,
        deleteConfirmRemovedEvent: false,
        previewContains3rdEvent: false,
        photoEditorLockOk: false,
      };

      await page.goto(`${BASE_URL}/e2e/builder`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(500);

      // Step 2 (default): Isi Data -> open events -> add 3rd event -> test cancel/confirm delete
      const eventsBtn = page.locator('[data-testid="builder-section-events"] > button');
      await eventsBtn.click();
      await page.waitForTimeout(250);

      const initialEventCount = await page.locator('[data-testid^="delete-event-"]').count();
      await page.getByRole("button", { name: "Tambah Acara" }).click();
      await page.waitForTimeout(250);

      const afterAddCount = await page.locator('[data-testid^="delete-event-"]').count();
      const thirdEventTitleInput = page.locator('input[id^="ev-"][id$="-title"]').nth(afterAddCount - 1);
      await thirdEventTitleInput.fill("Pemberkatan Sore Test");
      await page.waitForTimeout(150);

      if (vp.name === "320x640" || vp.name === "390x844") {
        await page.screenshot({ path: path.join(OUT_DIR, `builder-events-${vp.name}.png`), fullPage: false });
      }

      // Check overflow on events form
      result.stepsOverflow.events = await page.evaluate(() => Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth)));

      // Test switching to Photos -> PhotoEditorModal scroll lock -> Escape
      if (vp.width >= 640) {
        await page.locator('[data-testid="builder-step-tab-photos"]').click();
      } else {
        await page.getByRole("button", { name: "Daftar" }).click();
        await page.getByRole("button", { name: /3\.\s*Foto/ }).click();
      }
      await page.waitForTimeout(350);
      result.stepsOverflow.photos = await page.evaluate(() => Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth)));

      await page.locator('[data-testid="adjust-cover-photo"]').click();
      await page.waitForTimeout(300);
      const lockedInPhoto = await page.evaluate(() => document.body.style.overflow === "hidden");
      result.photoEditorLockOk = lockedInPhoto;
      if (vp.name === "390x844") {
        await page.screenshot({ path: path.join(OUT_DIR, `builder-photo-modal-${vp.name}.png`), fullPage: false });
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);

      // Step 1: Template modal scroll lock + Escape
      if (vp.width >= 640) {
        await page.locator('[data-testid="builder-step-tab-template"]').click();
      } else {
        await page.getByRole("button", { name: "Daftar" }).click();
        await page.getByRole("button", { name: /1\.\s*Template/ }).click();
      }
      await page.waitForTimeout(350);
      result.stepsOverflow.template = await page.evaluate(() => Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth)));

      await page.locator('[data-testid="template-card-editorial-gold"]').getByRole("button", { name: "Lihat Contoh" }).click();
      await page.waitForTimeout(450);
      result.modalScrollLockOk = await page.evaluate(() => document.body.style.overflow === "hidden");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);
      result.modalEscapeOk = await page.evaluate(() => document.body.style.overflow !== "hidden" && !document.querySelector('[role="dialog"]'));

      // Step 5: Preview contains our 3rd event!
      if (vp.width >= 640) {
        await page.locator('[data-testid="builder-step-tab-preview"]').click();
      } else {
        await page.getByRole("button", { name: "Daftar" }).click();
        await page.getByRole("button", { name: /5\.\s*Pratinjau/ }).click();
      }
      await page.waitForTimeout(800);
      result.stepsOverflow.preview = await page.evaluate(() => Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth)));
      result.previewContains3rdEvent = await page.getByText("Pemberkatan Sore Test").first().isVisible().catch(() => false);
      if (vp.name === "1440x900") {
        await page.screenshot({ path: path.join(OUT_DIR, `builder-preview-${vp.name}.png`), fullPage: false });
      }

      // Go back to Step 2 -> Events -> confirm persistence + delete cancel/confirm
      if (vp.width >= 640) {
        await page.locator('[data-testid="builder-step-tab-content"]').click();
      } else {
        await page.getByRole("button", { name: "Daftar" }).click();
        await page.getByRole("button", { name: /2\.\s*Isi Data/ }).click();
      }
      await page.waitForTimeout(300);
      const countAfterSwitch = await page.locator('[data-testid^="delete-event-"]').count();
      result.added3rdEventPersisted = countAfterSwitch === initialEventCount + 1;

      const lastDelBtn = page.locator('[data-testid^="delete-event-"]').nth(countAfterSwitch - 1);
      await lastDelBtn.click();
      await page.waitForTimeout(150);
      await page.getByRole("button", { name: "Batal" }).first().click();
      await page.waitForTimeout(150);
      result.deleteCancelKeptEvent = (await page.locator('[data-testid^="delete-event-"]').count()) === countAfterSwitch;

      await page.locator('[data-testid^="delete-event-"]').nth(countAfterSwitch - 1).click();
      await page.waitForTimeout(150);
      await page.getByRole("button", { name: "Ya, Hapus" }).first().click();
      await page.waitForTimeout(150);
      result.deleteConfirmRemovedEvent = (await page.locator('[data-testid^="delete-event-"]').count()) === initialEventCount;

      summary.builderE2E[vp.name] = result;
      await ctx.close();
    }

    // 4. All 15 Active Templates Overflow Check (320x640 content + 1440x900 content)
    for (const vp of [
      { name: "320x640", width: 320, height: 640 },
      { name: "1440x900", width: 1440, height: 900 },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(25000);

      for (const tpl of ACTIVE_TEMPLATES) {
        const errs = [];
        const onPageError = (e) => errs.push(e.message);
        page.on("pageerror", onPageError);
        const url = `${BASE_URL}/e2e/template-compare?template=${tpl}&screen=content&mode=preview`;
        try {
          await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
          await page.waitForTimeout(600);
          const metrics = await page.evaluate(() => {
            const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
            const brokenImages = Array.from(document.querySelectorAll("img"))
              .filter((img) => img.complete && img.naturalWidth === 0 && !img.getAttribute("src")?.startsWith("data:"))
              .map((img) => img.getAttribute("src"));
            return { overflowPx, brokenImages };
          });
          summary.templateMatrix.push({
            template: tpl,
            viewport: vp.name,
            overflowPx: metrics.overflowPx,
            brokenImagesCount: metrics.brokenImages.length,
            pageErrorsCount: errs.length,
          });
          if (metrics.overflowPx > 1) {
            summary.overflowFailures.push({ route: `/e2e/template-compare?template=${tpl}`, viewport: vp.name, overflowPx: metrics.overflowPx });
          }
          if (errs.length > 0) {
            summary.pageErrors.push({ route: `/e2e/template-compare?template=${tpl}`, viewport: vp.name, errors: errs });
          }
        } catch (err) {
          summary.templateMatrix.push({ template: tpl, viewport: vp.name, error: String(err) });
        } finally {
          page.off("pageerror", onPageError);
        }
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  await writeFile(path.join(OUT_DIR, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(
    JSON.stringify(
      {
        publicChecks: summary.publicRouteMatrix.length,
        overflowFailures: summary.overflowFailures.length,
        consoleErrors: summary.consoleErrors.length,
        pageErrors: summary.pageErrors.length,
        hydrationWarnings: summary.hydrationWarnings.length,
        builderE2E: summary.builderE2E,
        authRoutes: summary.authRoutes,
        templateChecks: summary.templateMatrix.length,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
