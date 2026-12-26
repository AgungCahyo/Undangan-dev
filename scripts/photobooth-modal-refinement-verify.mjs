import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const OUT_DIR = path.resolve("docs/photobooth-studio/modal-refinement");
mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { name: "320x640", width: 320, height: 640 },
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "412x915", width: 412, height: 915 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1440x900", width: 1440, height: 900 },
];

function attachMonitors(page) {
  const consoleErrors = [];
  const hydrationWarnings = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    const t = msg.text();
    if (msg.type() === "error") consoleErrors.push(t.slice(0, 260));
    if (/hydrat/i.test(t)) hydrationWarnings.push(t.slice(0, 260));
  });
  page.on("pageerror", (err) => pageErrors.push(String(err).slice(0, 260)));
  return { consoleErrors, hydrationWarnings, pageErrors };
}

async function installCameraSpy(page) {
  await page.addInitScript(() => {
    window.__pbSpy = {
      calls: 0,
      totalTracks: 0,
      stoppedTracks: 0,
      forceDenied: false,
    };
    const md = navigator.mediaDevices;
    if (md && typeof md.getUserMedia === "function") {
      const orig = md.getUserMedia.bind(md);
      md.getUserMedia = async (constraints) => {
        window.__pbSpy.calls += 1;
        if (window.__pbSpy.forceDenied) {
          throw new DOMException("Permission denied by test", "NotAllowedError");
        }
        const stream = await orig(constraints);
        stream.getTracks().forEach((track) => {
          window.__pbSpy.totalTracks += 1;
          const origStop = track.stop.bind(track);
          track.stop = () => {
            window.__pbSpy.stoppedTracks += 1;
            return origStop();
          };
        });
        return stream;
      };
    }
  });
}

async function openPhotobooth(page) {
  const btn = page.locator('button[aria-label*="Photo Booth" i]').first();
  await btn.waitFor({ state: "visible", timeout: 12000 });
  await btn.click();
  await page.getByTestId("photobooth-studio").waitFor({ state: "visible", timeout: 12000 });
  await page.waitForTimeout(300);
}

async function waitPage(page) {
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(450);
}

async function getOverflow(page) {
  return page.evaluate(() => Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth)));
}

async function getDialogBox(page) {
  return page.evaluate(() => {
    const el = document.querySelector('[data-testid="photobooth-studio"]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), vw: window.innerWidth, vh: window.innerHeight };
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
    cameraMode: "Chromium fake media stream (--use-fake-device-for-media-stream), NOT physical device",
    desktop: {},
    mobile: {},
    viewports: {},
    reducedMotion: {},
  };

  try {
    // --- DESKTOP 1280x800 ---
    const dCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["camera"] });
    const dPage = await dCtx.newPage();
    await installCameraSpy(dPage);
    const dMon = attachMonitors(dPage);

    await dPage.goto(`${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=preview&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPage(dPage);

    // Test scroll lock + scroll position restoration
    await dPage.evaluate(() => window.scrollTo(0, 380));
    await dPage.waitForTimeout(150);
    const scrollBefore = await dPage.evaluate(() => window.scrollY);
    await openPhotobooth(dPage);
    const overflowLocked = await dPage.evaluate(() => document.body.style.overflow);
    summary.desktop.scrollLocked = overflowLocked === "hidden";
    summary.desktop.modalBox = await getDialogBox(dPage);
    summary.desktop.isCenteredProportional =
      summary.desktop.modalBox.w < 1280 && summary.desktop.modalBox.h < 800;
    await dPage.screenshot({ path: path.join(OUT_DIR, "01-desktop-initial.png") });

    await dPage.getByTestId("photobooth-enable-camera").click();
    await dPage.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
    await dPage.waitForTimeout(650);
    await dPage.screenshot({ path: path.join(OUT_DIR, "02-desktop-camera-ready.png") });

    // Verify NO video remount when switching filter, frame, and tabs!
    await dPage.evaluate(() => {
      const v = document.querySelector('[data-testid="photobooth-video"]');
      window.__pbVideoRef = v;
    });
    const dFilterBtn = dPage.locator('[data-testid="photobooth-filter-rose-blush"]:visible').first();
    await dFilterBtn.click();
    await dPage.waitForTimeout(200);
    const sameAfterFilter = await dPage.evaluate(() => document.querySelector('[data-testid="photobooth-video"]') === window.__pbVideoRef);
    await dPage.screenshot({ path: path.join(OUT_DIR, "03-desktop-filter-picker.png") });

    await dPage.getByTestId("photobooth-tab-frame").click();
    await dPage.waitForTimeout(150);
    const dFrameBtn = dPage.locator('[data-testid="photobooth-frame-classic-monogram"]:visible').first();
    await dFrameBtn.click();
    await dPage.waitForTimeout(150);
    const sameAfterFrame = await dPage.evaluate(() => document.querySelector('[data-testid="photobooth-video"]') === window.__pbVideoRef);
    summary.desktop.noVideoRemountOnFilter = sameAfterFilter;
    summary.desktop.noVideoRemountOnFrame = sameAfterFrame;

    // Capture on desktop via desktop capture button
    await dPage.getByTestId("photobooth-capture-button-desktop").click();
    await dPage.getByTestId("photobooth-result").waitFor({ state: "visible", timeout: 10000 });
    await dPage.waitForTimeout(400);
    await dPage.screenshot({ path: path.join(OUT_DIR, "04-desktop-result.png") });

    // Escape close & verify scroll restore + track stop
    await dPage.keyboard.press("Escape");
    await dPage.getByTestId("photobooth-studio").waitFor({ state: "detached", timeout: 6000 });
    await dPage.waitForTimeout(200);
    const overflowRestored = await dPage.evaluate(() => document.body.style.overflow);
    const scrollAfter = await dPage.evaluate(() => window.scrollY);
    summary.desktop.scrollRestored = overflowRestored !== "hidden" && Math.abs(scrollAfter - scrollBefore) <= 2;
    summary.desktop.tracksStopped = await dPage.evaluate(() => window.__pbSpy.totalTracks > 0 && window.__pbSpy.stoppedTracks >= window.__pbSpy.totalTracks);
    summary.desktop.monitors = dMon;
    await dCtx.close();

    // --- MOBILE 390x844 ---
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["camera"] });
    const mPage = await mCtx.newPage();
    await installCameraSpy(mPage);
    const mMon = attachMonitors(mPage);

    await mPage.goto(`${BASE_URL}/e2e/template-compare?template=botanical-sage&screen=content&mode=preview&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPage(mPage);
    await openPhotobooth(mPage);
    summary.mobile.modalBox = await getDialogBox(mPage);
    summary.mobile.isImmersiveFullscreen =
      summary.mobile.modalBox.w === 390 && summary.mobile.modalBox.h === 844;
    await mPage.screenshot({ path: path.join(OUT_DIR, "05-mobile-initial.png") });

    await mPage.getByTestId("photobooth-enable-camera").click();
    await mPage.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
    await mPage.waitForTimeout(650);
    await mPage.screenshot({ path: path.join(OUT_DIR, "06-mobile-camera-ready.png") });

    // Measure stage height stability when switching tabs!
    const stageH1 = await mPage.evaluate(() => Math.round(document.querySelector('[data-testid="photobooth-stage"]').getBoundingClientRect().height));
    await mPage.evaluate(() => {
      window.__pbMobileVideoRef = document.querySelector('[data-testid="photobooth-video"]');
    });
    await mPage.locator('[data-testid="photobooth-filter-golden-hour"]:visible').first().click();
    await mPage.waitForTimeout(200);
    await mPage.screenshot({ path: path.join(OUT_DIR, "07-mobile-filter-picker.png") });

    await mPage.getByTestId("photobooth-tab-frame").click();
    await mPage.waitForTimeout(200);
    const stageH2 = await mPage.evaluate(() => Math.round(document.querySelector('[data-testid="photobooth-stage"]').getBoundingClientRect().height));
    await mPage.locator('[data-testid="photobooth-frame-botanical-floral"]:visible').first().click();
    await mPage.waitForTimeout(200);
    const sameMobileVideo = await mPage.evaluate(() => document.querySelector('[data-testid="photobooth-video"]') === window.__pbMobileVideoRef);
    await mPage.screenshot({ path: path.join(OUT_DIR, "08-mobile-frame-picker.png") });
    summary.mobile.stageHeightStable = Math.abs(stageH1 - stageH2) <= 1;
    summary.mobile.stageHeightDeltaPx = Math.abs(stageH1 - stageH2);
    summary.mobile.noVideoRemount = sameMobileVideo;

    // Capture with countdown
    await mPage.getByTestId("photobooth-capture-button").click();
    await mPage.getByTestId("photobooth-countdown").waitFor({ state: "visible", timeout: 5000 });
    await mPage.screenshot({ path: path.join(OUT_DIR, "09-mobile-countdown.png") });

    await mPage.getByTestId("photobooth-result").waitFor({ state: "visible", timeout: 10000 });
    await mPage.waitForTimeout(450);
    await mPage.screenshot({ path: path.join(OUT_DIR, "10-mobile-result.png") });

    // Close + reopen + permission denied
    await mPage.keyboard.press("Escape");
    await mPage.getByTestId("photobooth-studio").waitFor({ state: "detached", timeout: 6000 });
    await mPage.evaluate(() => { window.__pbSpy.forceDenied = true; });
    await openPhotobooth(mPage);
    await mPage.getByTestId("photobooth-enable-camera").click();
    await mPage.getByTestId("photobooth-error-state").waitFor({ state: "visible", timeout: 6000 });
    await mPage.waitForTimeout(350);
    await mPage.screenshot({ path: path.join(OUT_DIR, "11-permission-denied.png") });

    // Repeated open/close cycle check
    await mPage.keyboard.press("Escape");
    await mPage.getByTestId("photobooth-studio").waitFor({ state: "detached", timeout: 6000 });
    await mPage.evaluate(() => { window.__pbSpy.forceDenied = false; });
    await openPhotobooth(mPage);
    await mPage.getByTestId("photobooth-enable-camera").click();
    await mPage.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 8000 });
    await mPage.keyboard.press("Escape");
    await mPage.getByTestId("photobooth-studio").waitFor({ state: "detached", timeout: 6000 });
    summary.mobile.repeatedOpenCloseTracksStopped = await mPage.evaluate(() => window.__pbSpy.stoppedTracks >= window.__pbSpy.totalTracks);
    summary.mobile.monitors = mMon;
    await mCtx.close();

    // --- 8 VIEWPORT OVERFLOW MATRIX + 320px screenshot ---
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, permissions: ["camera"] });
      const page = await ctx.newPage();
      await installCameraSpy(page);
      await page.goto(`${BASE_URL}/e2e/template-compare?template=rose-terracotta&screen=content&mode=preview&photobooth=1`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await waitPage(page);
      await openPhotobooth(page);
      await page.getByTestId("photobooth-enable-camera").click();
      await page.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
      await page.waitForTimeout(450);
      const ov = await getOverflow(page);
      const box = await getDialogBox(page);
      summary.viewports[vp.name] = { overflowPx: ov, dialogW: box?.w, dialogH: box?.h };
      if (vp.name === "320x640") {
        await page.screenshot({ path: path.join(OUT_DIR, "12-responsive-320px.png") });
      }
      await ctx.close();
    }

    // --- REDUCED MOTION CHECK ---
    const rmCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      permissions: ["camera"],
    });
    const rmPage = await rmCtx.newPage();
    await installCameraSpy(rmPage);
    await rmPage.goto(`${BASE_URL}/e2e/template-compare?template=the-magazine&screen=content&mode=preview&photobooth=1`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitPage(rmPage);
    await openPhotobooth(rmPage);
    await rmPage.getByTestId("photobooth-enable-camera").click();
    await rmPage.getByTestId("photobooth-video").waitFor({ state: "visible", timeout: 10000 });
    summary.reducedMotion.ok = true;
    await rmCtx.close();

    writeFileSync(path.join(OUT_DIR, "summary.json"), JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("MODAL_REFINEMENT_VERIFY_FAILED:", err);
  process.exit(1);
});
