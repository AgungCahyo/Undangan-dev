import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const OUT_DIR = path.resolve("docs/photobooth-studio/wall-integration");
mkdirSync(OUT_DIR, { recursive: true });

function attachMonitors(page) {
  const consoleErrors = [];
  const hydrationWarnings = [];
  const pageErrors = [];
  const mutatingRequests = [];

  page.on("console", (msg) => {
    const t = msg.text();
    if (msg.type() === "error") consoleErrors.push(t.slice(0, 260));
    if (/hydrat/i.test(t)) hydrationWarnings.push(t.slice(0, 260));
  });
  page.on("pageerror", (err) => pageErrors.push(String(err).slice(0, 260)));
  page.on("request", (req) => {
    const method = req.method();
    const url = req.url();
    if (
      (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE") &&
      (url.includes("/api/photobooth") || url.includes("supabase"))
    ) {
      mutatingRequests.push(`${method} ${url}`);
    }
  });

  return { consoleErrors, hydrationWarnings, pageErrors, mutatingRequests };
}

async function waitPage(page) {
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(450);
}

async function openPhotobooth(page) {
  const btn = page.locator('button[aria-label*="Photo Booth" i]').first();
  await btn.waitFor({ state: "visible", timeout: 12000 });
  await btn.click();
  await page.getByTestId("photobooth-studio").waitFor({ state: "visible", timeout: 12000 });
  await page.waitForTimeout(250);
}

async function captureToResult(page, { useSimulation = false } = {}) {
  const simBtn = page.getByTestId("photobooth-start-simulation");
  if (useSimulation && (await simBtn.count()) > 0 && (await simBtn.isVisible())) {
    await simBtn.click();
  } else {
    const camBtn = page.getByTestId("photobooth-enable-camera");
    if ((await camBtn.count()) > 0 && (await camBtn.isVisible())) {
      await camBtn.click();
    } else {
      await page.getByTestId("photobooth-enable-camera-editor").click();
    }
    await page.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
  }
  await page.waitForTimeout(450);

  // Turn off countdown timer if active (visible button on mobile or desktop).
  const timerBtn = page.locator('[data-testid="photobooth-toggle-timer"]:visible').first();
  if ((await timerBtn.count()) > 0) {
    const txt = (await timerBtn.textContent()) || "";
    if (/3s/i.test(txt)) {
      await timerBtn.click();
      await page.waitForTimeout(100);
    }
  }

  const desktopCap = page.getByTestId("photobooth-capture-button-desktop");
  if ((await desktopCap.count()) > 0 && (await desktopCap.isVisible())) {
    await desktopCap.click();
  } else {
    await page.getByTestId("photobooth-capture-button").click();
  }
  await page.getByTestId("photobooth-result").waitFor({ state: "visible", timeout: 15000 });
  await page.waitForTimeout(350);
}

async function getOverflow(page) {
  return page.evaluate(() =>
    Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth))
  );
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: EXEC_PATH,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });

  const report = {
    timestamp: new Date().toISOString(),
    environment: "Local dev server, NO Supabase staging env vars configured in container",
    previewDesktop: {},
    mobile390: {},
    mobile320: {},
    editorDesktop: {},
    publishedUnconfigured: {},
    publicPhotosApi: {},
  };

  try {
    // 1. Desktop Preview Mode
    const dCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      permissions: ["camera"],
    });
    const dPage = await dCtx.newPage();
    const dMon = attachMonitors(dPage);

    await dPage.goto(
      `${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=preview&photobooth=1`,
      { waitUntil: "domcontentloaded", timeout: 30000 }
    );
    await waitPage(dPage);
    await openPhotobooth(dPage);
    await captureToResult(dPage, { useSimulation: false });

    const previewMode = await dPage.getByTestId("photobooth-studio").getAttribute("data-render-mode");
    const submitBtn = dPage.getByTestId("photobooth-wall-submit");

    // Attempt submit without consent -> must show error, zero network mutation
    await submitBtn.click();
    await dPage.waitForTimeout(150);
    const noConsentMsg = await dPage.getByTestId("photobooth-wall-status").textContent();

    // Fill name, check consent, rapid double-click submit
    await dPage.getByTestId("photobooth-wall-guest-name").fill("Budi Santoso");
    await dPage.getByTestId("photobooth-wall-consent").check();
    await submitBtn.dblclick();
    await dPage.waitForTimeout(300);

    const wallState = await submitBtn.getAttribute("data-wall-state");
    const wallMsg = await dPage.getByTestId("photobooth-wall-status").textContent();
    const downloadEnabled = await dPage.getByTestId("photobooth-download").isEnabled();
    await dPage.screenshot({ path: path.join(OUT_DIR, "01-desktop-preview-simulated.png") });

    report.previewDesktop = {
      renderMode: previewMode,
      noConsentErrorShown: /persetujuan/i.test(noConsentMsg || ""),
      wallStateAfterSubmit: wallState,
      wallMessage: wallMsg,
      downloadEnabled,
      mutatingRequests: dMon.mutatingRequests.length,
      overflowPx: await getOverflow(dPage),
      consoleErrors: dMon.consoleErrors,
      hydrationWarnings: dMon.hydrationWarnings,
      pageErrors: dMon.pageErrors,
    };
    await dCtx.close();

    // 2. Mobile 390x844 Preview Result + Wall Panel
    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: ["camera"],
    });
    const mPage = await mCtx.newPage();
    const mMon = attachMonitors(mPage);
    await mPage.goto(
      `${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=preview&photobooth=1`,
      { waitUntil: "domcontentloaded", timeout: 30000 }
    );
    await waitPage(mPage);
    await openPhotobooth(mPage);
    await captureToResult(mPage, { useSimulation: true });
    await mPage.screenshot({ path: path.join(OUT_DIR, "02-mobile-390-result-wall.png") });
    report.mobile390 = {
      overflowPx: await getOverflow(mPage),
      wallPanelVisible: await mPage.getByTestId("photobooth-wall-panel").isVisible(),
      downloadVisible: await mPage.getByTestId("photobooth-download").isVisible(),
      retakeVisible: await mPage.getByTestId("photobooth-retake").isVisible(),
      doneVisible: await mPage.getByTestId("photobooth-done").isVisible(),
      mutatingRequests: mMon.mutatingRequests.length,
      consoleErrors: mMon.consoleErrors,
    };
    await mCtx.close();

    // 3. Mobile 320x640 Preview Result + Wall Panel
    const sCtx = await browser.newContext({
      viewport: { width: 320, height: 640 },
      permissions: ["camera"],
    });
    const sPage = await sCtx.newPage();
    const sMon = attachMonitors(sPage);
    await sPage.goto(
      `${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=preview&photobooth=1`,
      { waitUntil: "domcontentloaded", timeout: 30000 }
    );
    await waitPage(sPage);
    await openPhotobooth(sPage);
    await captureToResult(sPage, { useSimulation: true });
    await sPage.screenshot({ path: path.join(OUT_DIR, "03-mobile-320-result-wall.png") });
    report.mobile320 = {
      overflowPx: await getOverflow(sPage),
      wallPanelVisible: await sPage.getByTestId("photobooth-wall-panel").isVisible(),
      downloadVisible: await sPage.getByTestId("photobooth-download").isVisible(),
      mutatingRequests: sMon.mutatingRequests.length,
      consoleErrors: sMon.consoleErrors,
    };
    await sCtx.close();

    // 4. Desktop Editor Mode
    const eCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      permissions: ["camera"],
    });
    const ePage = await eCtx.newPage();
    const eMon = attachMonitors(ePage);
    await ePage.goto(
      `${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=editor&photobooth=1`,
      { waitUntil: "domcontentloaded", timeout: 30000 }
    );
    await waitPage(ePage);
    await openPhotobooth(ePage);
    await captureToResult(ePage, { useSimulation: true });
    await ePage.getByTestId("photobooth-wall-consent").check();
    await ePage.getByTestId("photobooth-wall-submit").click();
    await ePage.waitForTimeout(250);
    await ePage.screenshot({ path: path.join(OUT_DIR, "04-desktop-editor-simulated.png") });

    report.editorDesktop = {
      renderMode: await ePage.getByTestId("photobooth-studio").getAttribute("data-render-mode"),
      wallState: await ePage.getByTestId("photobooth-wall-submit").getAttribute("data-wall-state"),
      wallMessage: await ePage.getByTestId("photobooth-wall-status").textContent(),
      mutatingRequests: eMon.mutatingRequests.length,
      consoleErrors: eMon.consoleErrors,
    };
    await eCtx.close();

    // 5. Published Mode (real dev server has Supabase configured; intercept network to avoid polluting live DB)
    const pCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      permissions: ["camera"],
    });
    const pPage = await pCtx.newPage();
    const pMon = attachMonitors(pPage);

    let storagePutCount = 0;
    let submitPostCount = 0;
    let shouldFailSubmit = true;
    const capturedPayload = [];

    await pPage.route("**/storage/v1/object/photobooth/**", async (route) => {
      if (route.request().method() === "POST" || route.request().method() === "PUT") {
        storagePutCount += 1;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ Key: "photobooth/mock.jpg" }),
        });
        return;
      }
      if (route.request().method() === "DELETE") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([]),
        });
        return;
      }
      await route.continue();
    });

    await pPage.route("**/api/photobooth/submit", async (route) => {
      submitPostCount += 1;
      const body = route.request().postDataJSON();
      capturedPayload.push(body);
      await new Promise((r) => setTimeout(r, 150));
      if (shouldFailSubmit) {
        shouldFailSubmit = false;
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Simulasi gagal simpan database." }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          photo: {
            id: body.id,
            created_at: new Date().toISOString(),
            guest_name: body.guest_name,
            storage_path: body.storage_path,
            status: "pending",
          },
        }),
      });
    });

    await pPage.goto(
      `${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=published&photobooth=1`,
      { waitUntil: "domcontentloaded", timeout: 30000 }
    );
    await waitPage(pPage);
    await openPhotobooth(pPage);
    await captureToResult(pPage, { useSimulation: true });

    await pPage.getByTestId("photobooth-wall-guest-name").fill("Siti Aminah");
    await pPage.getByTestId("photobooth-wall-consent").check();

    // First attempt -> intercepted 500 failure (verify retry button & Download still enabled)
    await pPage.getByTestId("photobooth-wall-submit").click();
    await pPage.waitForTimeout(450);
    const failState = await pPage.getByTestId("photobooth-wall-submit").getAttribute("data-wall-state");
    const failButtonText = await pPage.getByTestId("photobooth-wall-submit").textContent();
    const failMessage = await pPage.getByTestId("photobooth-wall-status").textContent();
    const downloadStillEnabledOnFail = await pPage.getByTestId("photobooth-download").isEnabled();
    await pPage.screenshot({ path: path.join(OUT_DIR, "05-desktop-published-retry-mocked.png") });

    // Second attempt (rapid double-click!) -> must deduplicate to ONE submit request and show pending
    const beforeRetryCount = submitPostCount;
    await pPage.getByTestId("photobooth-wall-submit").dblclick();
    await pPage.waitForTimeout(600);
    const retryDelta = submitPostCount - beforeRetryCount;
    const pendingState = await pPage.getByTestId("photobooth-wall-submit").getAttribute("data-wall-state");
    const pendingMessage = await pPage.getByTestId("photobooth-wall-status").textContent();
    await pPage.screenshot({ path: path.join(OUT_DIR, "06-desktop-published-pending-mocked.png") });

    report.publishedMockedFlow = {
      note: "Browser-intercepted mock for Storage PUT and /api/photobooth/submit (does NOT write to live Supabase DB)",
      renderMode: await pPage.getByTestId("photobooth-studio").getAttribute("data-render-mode"),
      storagePutCount,
      submitPostCount,
      retryDeltaOnDoubleClick: retryDelta,
      failState,
      failButtonText,
      failMessage,
      downloadStillEnabledOnFail,
      pendingState,
      pendingMessage,
      payloadGuestName: capturedPayload[0]?.guest_name ?? null,
      payloadStoragePathExt: capturedPayload[0]?.storage_path?.endsWith(".jpg") ?? false,
      consoleErrors: pMon.consoleErrors,
    };

    // 6. Non-mutating live server API contract checks
    const getPhotos = await pPage.request.get(`${BASE_URL}/api/photobooth/photos`);
    const badSubmit = await pPage.request.post(`${BASE_URL}/api/photobooth/submit`, {
      data: { id: "not-a-uuid", guest_name: "Check", storage_path: "invalid.png" },
    });
    report.liveServerApiChecks = {
      getPhotosStatus: getPhotos.status(),
      getPhotosBody: (await getPhotos.text()).slice(0, 200),
      invalidSubmitStatus: badSubmit.status(),
      invalidSubmitBody: (await badSubmit.text()).slice(0, 200),
    };
    await pCtx.close();

    writeFileSync(path.join(OUT_DIR, "summary.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
