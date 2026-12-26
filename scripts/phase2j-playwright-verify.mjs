import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const OUT_DIR = path.resolve("docs/template-renaissance/phase-2j/evidence");
mkdirSync(OUT_DIR, { recursive: true });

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

function attachMonitors(page) {
  const consoleErrors = [];
  const hydrationWarnings = [];
  const pageErrors = [];
  const failedRequests = [];
  const mutatingRequests = [];

  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error") consoleErrors.push(text.slice(0, 240));
    if (/hydrat/i.test(text)) hydrationWarnings.push(text.slice(0, 240));
  });
  page.on("pageerror", (err) => pageErrors.push(String(err).slice(0, 240)));
  page.on("response", (res) => {
    if (res.status() >= 400) {
      failedRequests.push({ url: res.url().replace(BASE_URL, ""), status: res.status() });
    }
  });
  page.on("request", (req) => {
    const m = req.method().toUpperCase();
    if (m === "POST" || m === "PUT" || m === "PATCH" || m === "DELETE") {
      mutatingRequests.push({ method: m, url: req.url().replace(BASE_URL, "") });
    }
  });

  return { consoleErrors, hydrationWarnings, pageErrors, failedRequests, mutatingRequests };
}

async function waitReady(page) {
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]);
    }
  });
  await page.waitForTimeout(350);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: EXEC_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const results = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    templates: [],
    deepChecks: [],
    summary: {},
  };

  try {
    // 1. Smoke check all 15 active templates on mobile 390x844
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      reducedMotion: "no-preference",
    });
    await ctx.addInitScript(() => {
      window.__knCameraCalls = 0;
      const md = navigator.mediaDevices;
      if (md && typeof md.getUserMedia === "function") {
        const orig = md.getUserMedia.bind(md);
        md.getUserMedia = (...args) => {
          window.__knCameraCalls += 1;
          return orig(...args);
        };
      }
    });

    const page = await ctx.newPage();

    for (const tpl of ACTIVE_TEMPLATES) {
      const mon = attachMonitors(page);
      const coverUrl = `${BASE_URL}/e2e/template-compare?template=${tpl}&screen=cover&mode=preview`;
      const contentUrl = `${BASE_URL}/e2e/template-compare?template=${tpl}&screen=content&mode=preview`;

      const coverRes = await page.goto(coverUrl, { waitUntil: "domcontentloaded", timeout: 25000 });
      await waitReady(page);
      await page.screenshot({ path: path.join(OUT_DIR, `${tpl}-cover-mobile.png`) });

      const contentRes = await page.goto(contentUrl, { waitUntil: "domcontentloaded", timeout: 25000 });
      await waitReady(page);
      await page.screenshot({ path: path.join(OUT_DIR, `${tpl}-content-mobile.png`) });

      const metrics = await page.evaluate(() => {
        const overlay = Boolean(
          document.querySelector("nextjs-portal, [data-nextjs-dialog-overlay], #__next-build-error")
        );
        const overflowPx = Math.max(
          0,
          Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth)
        );
        const imgs = Array.from(document.querySelectorAll("img"));
        const brokenImages = imgs
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.getAttribute("src") || "(no-src)");
        return {
          overlay,
          overflowPx,
          brokenImages,
          cameraCallsOnLoad: window.__knCameraCalls || 0,
        };
      });

      // Open nav drawer, verify items, unique targets, Escape closes & returns focus
      let navCount = 0;
      let duplicateTargets = [];
      let missingTargets = [];
      let escapeClosedDrawer = false;
      let focusReturnedToTrigger = false;
      const trigger = page.locator("[data-kn-floating-nav-trigger='true']").first();
      if ((await trigger.count()) > 0) {
        await trigger.click();
        await page.waitForTimeout(200);
        await page.screenshot({ path: path.join(OUT_DIR, `${tpl}-nav-mobile.png`) });

        const navAudit = await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll("[data-kn-nav-target]"));
          const targets = btns.map((b) => b.getAttribute("data-kn-nav-target") || "");
          const seen = new Set();
          const dups = [];
          for (const t of targets) {
            if (seen.has(t)) dups.push(t);
            seen.add(t);
          }
          const missing = targets.filter((t) => t && t !== "top" && !document.getElementById(t));
          return { navCount: targets.length, duplicateTargets: dups, missingTargets: missing };
        });
        navCount = navAudit.navCount;
        duplicateTargets = navAudit.duplicateTargets;
        missingTargets = navAudit.missingTargets;

        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
        const afterEsc = await page.evaluate(() => {
          const panel = document.querySelector("[data-kn-floating-nav-panel='true']");
          const trig = document.querySelector("[data-kn-floating-nav-trigger='true']");
          return {
            closed: !panel,
            focusedTrigger: Boolean(trig && document.activeElement === trig),
          };
        });
        escapeClosedDrawer = afterEsc.closed;
        focusReturnedToTrigger = afterEsc.focusedTrigger;
      }

      const row = {
        template: tpl,
        coverStatus: coverRes?.status() ?? 0,
        contentStatus: contentRes?.status() ?? 0,
        overlay: metrics.overlay,
        overflowPx: metrics.overflowPx,
        navCount,
        duplicateTargets,
        missingTargets,
        brokenImages: metrics.brokenImages,
        cameraCallsOnLoad: metrics.cameraCallsOnLoad,
        escapeClosedDrawer,
        focusReturnedToTrigger,
        consoleErrors: mon.consoleErrors,
        hydrationWarnings: mon.hydrationWarnings,
        pageErrors: mon.pageErrors,
        failedRequests: mon.failedRequests,
      };
      results.templates.push(row);
      console.log(
        `[tpl] ${tpl}: http=${row.coverStatus}/${row.contentStatus} nav=${navCount} overflow=${row.overflowPx} esc=${escapeClosedDrawer}/${focusReturnedToTrigger} fails=${row.failedRequests.length}`
      );
      page.removeAllListeners("console");
      page.removeAllListeners("pageerror");
      page.removeAllListeners("response");
      page.removeAllListeners("request");
    }

    await ctx.close();

    // 2. Deep checks
    const addDeep = async (name, fn) => {
      const data = await fn();
      results.deepChecks.push({ name, ...data });
      console.log(`[deep] ${name}: pass=${data.pass}`);
    };

    // 2a. Editor mode: no audio element playing/mounted
    await addDeep("editor-no-audio", async () => {
      const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const p = await c.newPage();
      const mon = attachMonitors(p);
      await p.goto(`${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=editor`, {
        waitUntil: "domcontentloaded",
        timeout: 25000,
      });
      await waitReady(p);
      const audioCount = await p.locator("audio").count();
      await p.screenshot({ path: path.join(OUT_DIR, "deep-editor-no-audio.png") });
      await c.close();
      return { pass: audioCount === 0 && mon.pageErrors.length === 0, audioCount, pageErrors: mon.pageErrors };
    });

    // 2b. Responsive viewports
    const viewports = [
      { name: "viewport-320x640", template: "the-noir", width: 320, height: 640 },
      { name: "viewport-768x1024", template: "the-heritage", width: 768, height: 1024 },
      { name: "viewport-1024x768", template: "the-magazine", width: 1024, height: 768 },
      { name: "viewport-1440x900", template: "botanical-sage", width: 1440, height: 900 },
    ];
    for (const vp of viewports) {
      await addDeep(vp.name, async () => {
        const c = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        const p = await c.newPage();
        const mon = attachMonitors(p);
        await p.goto(`${BASE_URL}/e2e/template-compare?template=${vp.template}&screen=content&mode=preview`, {
          waitUntil: "domcontentloaded",
          timeout: 25000,
        });
        await waitReady(p);
        const overflowPx = await p.evaluate(() =>
          Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth))
        );
        await p.screenshot({ path: path.join(OUT_DIR, `deep-${vp.name}.png`) });
        await c.close();
        return { pass: overflowPx === 0 && mon.pageErrors.length === 0, template: vp.template, overflowPx };
      });
    }

    // 2c. Preview RSVP & Wishes produce zero mutating network requests
    await addDeep("preview-rsvp-wishes-no-write", async () => {
      const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const p = await c.newPage();
      const mon = attachMonitors(p);
      await p.goto(`${BASE_URL}/e2e/template-compare?template=editorial-gold&screen=content&mode=preview`, {
        waitUntil: "domcontentloaded",
        timeout: 25000,
      });
      await waitReady(p);

      // Submit RSVP in preview
      const rsvpSection = p.locator("#rsvp").first();
      let rsvpNotice = "";
      if ((await rsvpSection.count()) > 0) {
        await rsvpSection.scrollIntoViewIfNeeded();
        const nameInput = rsvpSection.locator("input[name='name'], input[type='text']").first();
        if ((await nameInput.count()) > 0) await nameInput.fill("Tamu Uji");
        const attendRadio = rsvpSection.locator("[role='radio']").first();
        if ((await attendRadio.count()) > 0) await attendRadio.click();
        const submitBtn = rsvpSection.locator("button[type='submit']").first();
        if ((await submitBtn.count()) > 0) {
          await submitBtn.click();
          await p.waitForTimeout(300);
        }
        rsvpNotice = (await rsvpSection.innerText()).includes("pratinjau") ? "preview-notice-visible" : "none";
      }

      // Submit Wish in preview
      const wishesSection = p.locator("#wishes").first();
      let wishesNotice = "";
      if ((await wishesSection.count()) > 0) {
        await wishesSection.scrollIntoViewIfNeeded();
        const nameInput = wishesSection.locator("input").first();
        const msgInput = wishesSection.locator("textarea").first();
        if ((await nameInput.count()) > 0) await nameInput.fill("Tamu Uji");
        if ((await msgInput.count()) > 0) await msgInput.fill("Selamat berbahagia!");
        const submitBtn = wishesSection.locator("button[type='submit']").first();
        if ((await submitBtn.count()) > 0 && (await submitBtn.isEnabled())) {
          await submitBtn.click();
          await p.waitForTimeout(300);
        }
        wishesNotice = (await wishesSection.innerText()).includes("pratinjau") ? "preview-notice-visible" : "none";
      }

      await c.close();
      return {
        pass: mon.mutatingRequests.length === 0 && mon.pageErrors.length === 0,
        mutatingRequests: mon.mutatingRequests,
        rsvpNotice,
        wishesNotice,
      };
    });

    // 2d. Reduced motion check
    await addDeep("reduced-motion", async () => {
      const c = await browser.newContext({
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
      });
      const p = await c.newPage();
      const mon = attachMonitors(p);
      await p.goto(`${BASE_URL}/e2e/template-compare?template=rose-terracotta&screen=content&mode=preview`, {
        waitUntil: "domcontentloaded",
        timeout: 25000,
      });
      await waitReady(p);
      const overflowPx = await p.evaluate(() =>
        Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth))
      );
      await c.close();
      return {
        pass: overflowPx === 0 && mon.pageErrors.length === 0,
        template: "rose-terracotta",
        overflowPx,
        errorCount: mon.pageErrors.length,
      };
    });

    const screenshots =
      ACTIVE_TEMPLATES.length * 3 + 5; // 45 mobile (cover+content+nav) + 5 deep screenshots
    results.summary = {
      activeTemplates: results.templates.length,
      smokePassCount: results.templates.filter(
        (t) =>
          t.coverStatus === 200 &&
          t.contentStatus === 200 &&
          !t.overlay &&
          t.overflowPx === 0 &&
          t.duplicateTargets.length === 0 &&
          t.missingTargets.length === 0 &&
          t.brokenImages.length === 0 &&
          t.pageErrors.length === 0 &&
          t.hydrationWarnings.length === 0 &&
          t.escapeClosedDrawer &&
          t.focusReturnedToTrigger &&
          t.cameraCallsOnLoad === 0
      ).length,
      zeroFailedRequestTemplates: results.templates.filter((t) => t.failedRequests.length === 0).length,
      templatesWithFailedRequests: results.templates
        .filter((t) => t.failedRequests.length > 0)
        .map((t) => ({ template: t.template, failedRequests: t.failedRequests })),
      deepPassCount: results.deepChecks.filter((d) => d.pass).length,
      deepTotal: results.deepChecks.length,
      screenshotCount: screenshots,
    };

    writeFileSync(path.join(OUT_DIR, "results.json"), JSON.stringify(results, null, 2));
    console.log("SUMMARY:", JSON.stringify(results.summary, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
