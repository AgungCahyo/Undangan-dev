import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const OUT_DIR = path.resolve("docs/photobooth-studio/evidence");
mkdirSync(OUT_DIR, { recursive: true });

function attachMonitors(page) {
  const consoleErrors = [];
  const hydrationWarnings = [];
  const pageErrors = [];
  const mutatingRequests = [];

  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error") consoleErrors.push(text.slice(0, 260));
    if (/hydrat/i.test(text)) hydrationWarnings.push(text.slice(0, 260));
  });
  page.on("pageerror", (err) => pageErrors.push(String(err).slice(0, 260)));
  page.on("request", (req) => {
    const m = req.method().toUpperCase();
    if (m === "POST" || m === "PUT" || m === "PATCH" || m === "DELETE") {
      mutatingRequests.push({ method: m, url: req.url().replace(BASE_URL, "") });
    }
  });

  return { consoleErrors, hydrationWarnings, pageErrors, mutatingRequests };
}

async function waitPageReady(page) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500);
}

async function findAndOpenPhotobooth(page) {
  const cameraBtn = page
    .locator(
      'button[aria-label*="Photo Booth" i], button[aria-label*="Kamera" i], button[aria-label*="Camera" i]'
    )
    .first();
  await cameraBtn.waitFor({ state: "visible", timeout: 12000 });
  const count = await page
    .locator('button[aria-label*="Photo Booth" i]')
    .count();
  await cameraBtn.click();
  await page.getByTestId("photobooth-studio").waitFor({ state: "visible", timeout: 12000 });
  return count;
}

async function checkOverflow(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    overflowPx: Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth)),
  }));
}

async function installCameraSpy(page) {
  await page.addInitScript(() => {
    window.__pbSpy = {
      getUserMediaCalls: 0,
      tracksStopped: 0,
      totalTracks: 0,
      forceDenied: false,
    };
    const md = navigator.mediaDevices;
    if (md && typeof md.getUserMedia === "function") {
      const orig = md.getUserMedia.bind(md);
      md.getUserMedia = async (constraints) => {
        window.__pbSpy.getUserMediaCalls += 1;
        if (window.__pbSpy.forceDenied) {
          const err = new DOMException("Permission denied by test", "NotAllowedError");
          throw err;
        }
        const stream = await orig(constraints);
        stream.getTracks().forEach((track) => {
          window.__pbSpy.totalTracks += 1;
          const origStop = track.stop.bind(track);
          track.stop = () => {
            window.__pbSpy.tracksStopped += 1;
            return origStop();
          };
        });
        return stream;
      };
    }
  });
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

  const summary = {
    timestamp: new Date().toISOString(),
    environment: "Chromium headless shell with --use-fake-device-for-media-stream (NOT physical camera)",
    checks: {},
    monitors: {},
  };

  try {
    // --- 1. Main Flow (Botanical Sage, Mobile 390x844, Preview mode) ---
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: ["camera"],
    });
    const page = await ctx.newPage();
    await installCameraSpy(page);
    const mon = attachMonitors(page);

    await page.goto(`${BASE_URL}/e2e/template-compare?template=botanical-sage&screen=content&mode=preview&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPageReady(page);
    await page.screenshot({ path: path.join(OUT_DIR, "01-floatingbar-preview.png") });

    const callsBeforeOpen = await page.evaluate(() => window.__pbSpy?.getUserMediaCalls ?? 0);
    summary.checks.noCameraOnPageLoad = callsBeforeOpen === 0;

    const triggerCount = await findAndOpenPhotobooth(page);
    summary.checks.singleFloatingBarTrigger = triggerCount <= 1;
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT_DIR, "02-permission-state.png") });

    const callsBeforeClick = await page.evaluate(() => window.__pbSpy?.getUserMediaCalls ?? 0);
    summary.checks.noCameraBeforeUserClick = callsBeforeClick === 0;

    // Click enable camera -> live fake stream
    await page.getByTestId("photobooth-enable-camera").click();
    await page.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT_DIR, "03-camera-live-ready.png") });

    const callsAfterClick = await page.evaluate(() => window.__pbSpy?.getUserMediaCalls ?? 0);
    summary.checks.cameraRequestedOnUserClick = callsAfterClick >= 1;

    const videoDims = await page.evaluate(() => {
      const v = document.querySelector('[data-testid="photobooth-video"]');
      return v ? { readyState: v.readyState, w: v.videoWidth, h: v.videoHeight } : null;
    });
    summary.checks.fakeStreamLive = Boolean(videoDims && videoDims.w > 0 && videoDims.h > 0);
    summary.checks.videoDims = videoDims;

    // Verify 8 filters and switch to Rose Blush
    const filterCount = await page.locator('[data-testid^="photobooth-filter-"]').count();
    summary.checks.filterCount = filterCount;
    await page.getByTestId("photobooth-filter-rose-blush").click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT_DIR, "04-filter-picker-rose-blush.png") });

    // Verify 6 frames and switch to Heritage Ornamental
    await page.getByTestId("photobooth-tab-frame").click();
    const frameCount = await page.locator('[data-testid^="photobooth-frame-"]').count();
    summary.checks.frameCount = frameCount;
    await page.getByTestId("photobooth-frame-heritage-ornamental").click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT_DIR, "05-frame-picker-heritage.png") });

    // Verify 4 layouts
    await page.getByTestId("photobooth-tab-layout").click();
    const layoutCount = await page.locator('[data-testid^="photobooth-layout-"]').count();
    summary.checks.layoutCount = layoutCount;
    await page.getByTestId("photobooth-layout-photostrip").click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT_DIR, "06-layout-picker-photostrip.png") });

    // Switch back to Single layout and capture with countdown screenshot
    await page.getByTestId("photobooth-layout-single").click();
    await page.waitForTimeout(150);
    await page.getByTestId("photobooth-capture-button").click();
    await page.getByTestId("photobooth-countdown").waitFor({ state: "visible", timeout: 4000 });
    await page.screenshot({ path: path.join(OUT_DIR, "07-single-countdown.png") });

    // Wait for result
    await page.getByTestId("photobooth-result").waitFor({ state: "visible", timeout: 10000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT_DIR, "08-single-result.png") });

    const singleResultInfo = await page.evaluate(() => {
      const img = document.querySelector('[data-testid="photobooth-result-image"]');
      return img ? { complete: img.complete, w: img.naturalWidth, h: img.naturalHeight, srcPrefix: img.src.slice(0, 12) } : null;
    });
    summary.checks.singleResultValid = Boolean(singleResultInfo && singleResultInfo.w > 0 && singleResultInfo.h > 0);
    summary.checks.singleResultInfo = singleResultInfo;

    // Live frame change on result without retaking
    await page.getByTestId("photobooth-frame-editorial-magazine").click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT_DIR, "09-result-frame-changed.png") });

    // Verify Download button triggers download event
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 6000 }),
      page.getByTestId("photobooth-download").click(),
    ]);
    summary.checks.downloadFilename = download.suggestedFilename();
    summary.checks.downloadValidName = /^kalanikah-photobooth-.*\.png$/i.test(download.suggestedFilename());

    // Retake -> Photostrip multi-capture (timer off for fast deterministic sequence)
    await page.getByTestId("photobooth-retake").click();
    await page.getByTestId("photobooth-tab-layout").click();
    await page.getByTestId("photobooth-layout-photostrip").click();
    await page.getByTestId("photobooth-toggle-timer").click(); // 3d -> 0d
    await page.getByTestId("photobooth-capture-button").click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(OUT_DIR, "10-photostrip-progress.png") });
    await page.getByTestId("photobooth-result").waitFor({ state: "visible", timeout: 14000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT_DIR, "11-photostrip-result.png") });

    const stripInfo = await page.evaluate(() => {
      const img = document.querySelector('[data-testid="photobooth-result-image"]');
      return img ? { w: img.naturalWidth, h: img.naturalHeight } : null;
    });
    summary.checks.photostripResultValid = Boolean(stripInfo && stripInfo.w > 0 && stripInfo.h > 0);
    summary.checks.photostripInfo = stripInfo;

    // Collage 2x2 result
    await page.getByTestId("photobooth-retake").click();
    await page.getByTestId("photobooth-tab-layout").click();
    await page.getByTestId("photobooth-layout-collage").click();
    await page.getByTestId("photobooth-capture-button").click();
    await page.getByTestId("photobooth-result").waitFor({ state: "visible", timeout: 14000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT_DIR, "12-collage-result.png") });

    // Close & verify tracks stopped
    await page.keyboard.press("Escape");
    await page.getByTestId("photobooth-studio").waitFor({ state: "detached", timeout: 6000 });
    const spyAfterClose = await page.evaluate(() => ({
      totalTracks: window.__pbSpy?.totalTracks ?? 0,
      tracksStopped: window.__pbSpy?.tracksStopped ?? 0,
    }));
    summary.checks.tracksCleanedOnClose =
      spyAfterClose.totalTracks > 0 && spyAfterClose.tracksStopped >= spyAfterClose.totalTracks;
    summary.checks.spyAfterClose = spyAfterClose;

    // Reopen & test permission denied state
    await page.evaluate(() => {
      window.__pbSpy.forceDenied = true;
    });
    await findAndOpenPhotobooth(page);
    await page.getByTestId("photobooth-enable-camera").click();
    await page.getByTestId("photobooth-error-state").waitFor({ state: "visible", timeout: 6000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT_DIR, "13-permission-denied.png") });
    const errorCode = await page.getByTestId("photobooth-error-state").getAttribute("data-error-code");
    summary.checks.permissionDeniedHandled = errorCode === "permission-denied";

    summary.checks.overflow390 = await checkOverflow(page);
    summary.monitors.mainFlow = mon;
    await ctx.close();

    // --- 2. Responsive 320px ---
    const ctx320 = await browser.newContext({ viewport: { width: 320, height: 640 }, permissions: ["camera"] });
    const page320 = await ctx320.newPage();
    await installCameraSpy(page320);
    await page320.goto(`${BASE_URL}/e2e/template-compare?template=botanical-sage&screen=content&mode=preview&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPageReady(page320);
    await findAndOpenPhotobooth(page320);
    await page320.getByTestId("photobooth-enable-camera").click();
    await page320.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
    await page320.waitForTimeout(450);
    summary.checks.overflow320 = await checkOverflow(page320);
    await page320.screenshot({ path: path.join(OUT_DIR, "14-responsive-320px.png") });
    await ctx320.close();

    // --- 3. Desktop 1280x800 ---
    const ctxDesk = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["camera"] });
    const pageDesk = await ctxDesk.newPage();
    await installCameraSpy(pageDesk);
    await pageDesk.goto(`${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=preview&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPageReady(pageDesk);
    await findAndOpenPhotobooth(pageDesk);
    await pageDesk.getByTestId("photobooth-enable-camera").click();
    await pageDesk.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
    await pageDesk.waitForTimeout(450);
    summary.checks.overflow1280 = await checkOverflow(pageDesk);
    await pageDesk.screenshot({ path: path.join(OUT_DIR, "15-responsive-desktop-1280px.png") });
    await pageDesk.screenshot({ path: path.join(OUT_DIR, "16-theme-editorial-gold.png") });
    await ctxDesk.close();

    // --- 4. Dark editorial theme (the-magazine) ---
    const ctxMag = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["camera"] });
    const pageMag = await ctxMag.newPage();
    await installCameraSpy(pageMag);
    await pageMag.goto(`${BASE_URL}/e2e/template-compare?template=the-magazine&screen=content&mode=preview&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPageReady(pageMag);
    await findAndOpenPhotobooth(pageMag);
    await pageMag.getByTestId("photobooth-enable-camera").click();
    await pageMag.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
    await pageMag.waitForTimeout(400);
    await pageMag.screenshot({ path: path.join(OUT_DIR, "17-theme-the-magazine.png") });
    await ctxMag.close();

    // --- 5. Editor Simulation Mode (zero camera requests) ---
    const ctxEd = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageEd = await ctxEd.newPage();
    await installCameraSpy(pageEd);
    await pageEd.goto(`${BASE_URL}/e2e/template-compare?template=rose-terracotta&screen=content&mode=editor&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPageReady(pageEd);
    await findAndOpenPhotobooth(pageEd);
    await pageEd.getByTestId("photobooth-start-simulation").click();
    await pageEd.getByTestId("photobooth-simulation-feed").waitFor({ state: "visible", timeout: 8000 });
    await pageEd.waitForTimeout(300);
    await pageEd.screenshot({ path: path.join(OUT_DIR, "18-editor-simulation-mode.png") });
    const editorCamCalls = await pageEd.evaluate(() => window.__pbSpy?.getUserMediaCalls ?? 0);
    summary.checks.editorZeroCameraCalls = editorCamCalls === 0;
    await ctxEd.close();

    writeFileSync(path.join(OUT_DIR, "summary.json"), JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("PHOTOBOOTH_PLAYWRIGHT_FAILED:", err);
  process.exit(1);
});
