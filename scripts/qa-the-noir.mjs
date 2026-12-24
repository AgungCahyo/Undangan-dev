import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const ART_DIR = "tests/e2e/artifacts/the-noir";
const SEC_DIR = `${ART_DIR}/sections`;
const CHROME_PATH = "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";

mkdirSync(SEC_DIR, { recursive: true });
mkdirSync("public/images/templates", { recursive: true });

async function hideOverlays(page) {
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
      header.sticky.top-0.z-\\[60\\] {
        display: none !important;
      }
      .sm\\:p-6 {
        padding: 0 !important;
      }
      :root {
        --kn-preview-header-h: 0px !important;
      }
    `,
  });
}

async function waitMediaReady(page, timeoutMs = 4500) {
  await page.evaluate(async (tMs) => {
    try {
      if (document.fonts?.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]);
      }
    } catch {}
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            const t = setTimeout(res, tMs);
            img.addEventListener("load", () => { clearTimeout(t); res(); }, { once: true });
            img.addEventListener("error", () => { clearTimeout(t); res(); }, { once: true });
          });
        }
        if (typeof img.decode === "function") {
          try { await Promise.race([img.decode(), new Promise((r) => setTimeout(r, 1500))]); } catch {}
        }
      })
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, timeoutMs);
}

async function openCover(page, mode = "click", waitMs = 1350) {
  const btn = page.getByRole("button", { name: /buka undangan/i }).first();
  if ((await btn.count()) === 0) return false;
  if (mode === "enter") {
    await btn.focus();
    await page.keyboard.press("Enter");
  } else {
    await btn.click();
  }
  await page.waitForTimeout(waitMs);
  return await page.evaluate(() => !document.querySelector("[data-inv-cover]"));
}

async function sampleContrastRatio(page, bgSel, txtSel) {
  return page.evaluate(({ b, t }) => {
    const parseColor = (str) => {
      if (!str) return null;
      const mRgb = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (mRgb) return [Number(mRgb[1]), Number(mRgb[2]), Number(mRgb[3])];
      const mSrgb = str.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
      if (mSrgb) {
        return [
          Math.round(Number(mSrgb[1]) * 255),
          Math.round(Number(mSrgb[2]) * 255),
          Math.round(Number(mSrgb[3]) * 255),
        ];
      }
      return null;
    };
    const lum = ([r, g, bVal]) => {
      const c = [r, g, bVal].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const bgEl = document.querySelector(b);
    const txEl = document.querySelector(t);
    if (!bgEl || !txEl) return null;
    const bg = parseColor(getComputedStyle(bgEl).backgroundColor);
    const fg = parseColor(getComputedStyle(txEl).color);
    if (!bg || !fg) return null;
    const l1 = Math.max(lum(bg), lum(fg));
    const l2 = Math.min(lum(bg), lum(fg));
    return Number(((l1 + 0.05) / (l2 + 0.05)).toFixed(2));
  }, { b: bgSel, t: txtSel });
}

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const consoleErrors = [];
  const report = {
    template: "the-noir",
    desktopOverflow: 0,
    responsive: {},
    responsiveMaxOverflow: 0,
    brokenDesktopImgs: 0,
    themesTested: 0,
    themesPassed: 0,
    themeFailures: [],
    previewParityOk: false,
    openingKeyboardOk: false,
    lightboxOk: false,
    reducedMotionOk: false,
    consoleErrors: 0,
  };

  try {
    // 1. Fresh Thumbnail (1200x900 -> 640x480 4:3)
    console.log("[1/5] Generating thumb-the-noir.jpg...");
    {
      const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/templates/the-noir`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector("[data-inv-cover]", { timeout: 20000 });
      await hideOverlays(page);
      await waitMediaReady(page);
      await page.waitForTimeout(350);
      await page.screenshot({ path: "/tmp/tmp-thumb-the-noir.jpg", type: "jpeg", quality: 92 });
      execFileSync("convert", [
        "/tmp/tmp-thumb-the-noir.jpg",
        "-resize", "640x480^",
        "-gravity", "center",
        "-crop", "640x480+0+0",
        "+repage",
        "-strip",
        "-quality", "85",
        "-interlace", "Plane",
        "public/images/templates/thumb-the-noir.jpg",
      ]);
      execFileSync("rm", ["-f", "/tmp/tmp-thumb-the-noir.jpg"]);
      await ctx.close();
      console.log("  -> thumb ok");
    }

    // 2. Desktop 1440px cover + keyboard enter + sections + fullpage + lightbox + 28-theme contrast
    console.log("[2/5] Desktop QA & section captures...");
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => consoleErrors.push(err.message));

      await page.goto(`${BASE_URL}/templates/the-noir`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector("[data-inv-cover]", { timeout: 20000 });
      await waitMediaReady(page);
      const hasPreviewBar = await page.evaluate(() => Boolean(document.querySelector("header.sticky.top-0")));
      await page.screenshot({ path: `${ART_DIR}/desktop-cover-with-preview-bar.png` });

      await hideOverlays(page);
      await waitMediaReady(page);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${ART_DIR}/desktop-cover.png` });

      report.openingKeyboardOk = await openCover(page, "enter", 1450);
      console.log(`  -> openingKeyboardOk=${report.openingKeyboardOk}`);
      await page.waitForSelector('[data-kn-template-component="noir-couple"]', { timeout: 15000 });
      await waitMediaReady(page);

      const totalH = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y <= totalH; y += 750) {
        await page.evaluate((pos) => window.scrollTo(0, pos), y);
        await page.waitForTimeout(140);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(400);

      const deskAudit = await page.evaluate(() => {
        const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        const imgs = Array.from(document.querySelectorAll("img"));
        const broken = imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src"));
        return { overflow, brokenCount: broken.length, broken };
      });
      report.desktopOverflow = deskAudit.overflow;
      report.brokenDesktopImgs = deskAudit.brokenCount;
      report.previewParityOk = hasPreviewBar && deskAudit.brokenCount === 0;
      console.log(`  -> desktopAudit=${JSON.stringify(deskAudit)}`);

      const sections = [
        ["01-couple.png", '[data-kn-template-component="noir-couple"]'],
        ["02-quote.png", '[data-kn-template-component="noir-quote"]'],
        ["03-countdown.png", '[data-kn-template-component="noir-countdown"]'],
        ["04-events.png", '[data-kn-template-component="noir-events"]'],
        ["04b-image-break.png", '[data-kn-template-component="noir-image-break"]'],
        ["05-story.png", '[data-kn-template-component="noir-story"]'],
        ["06-gallery.png", '[data-kn-template-component="noir-gallery"]'],
        ["07-rsvp.png", '[data-kn-template-component="noir-rsvp"]'],
        ["08-gift.png", '[data-kn-template-component="noir-digital-gift"]'],
        ["09-wishes.png", '[data-kn-template-component="noir-wishes"]'],
        ["09b-catch-the-love.png", "#game"],
        ["10-closing.png", '[data-kn-template-component="noir-closing"]'],
      ];

      for (const [file, sel] of sections) {
        const loc = page.locator(sel).first();
        if ((await loc.count()) > 0) {
          await loc.scrollIntoViewIfNeeded();
          await page.waitForTimeout(260);
          await loc.screenshot({ path: `${SEC_DIR}/${file}` });
        }
      }

      // Lightbox test
      const galleryBtn = page.locator('[data-kn-template-component="noir-gallery"] button.nr-gallery-btn').first();
      if (await galleryBtn.count()) {
        await galleryBtn.scrollIntoViewIfNeeded();
        await galleryBtn.click();
        await page.waitForSelector('[role="dialog"]', { timeout: 5000 }).catch(() => null);
        await page.waitForTimeout(350);
        const dialogOpen = (await page.locator('[role="dialog"]').count()) > 0;
        await page.screenshot({ path: `${ART_DIR}/desktop-lightbox.png` });
        await page.keyboard.press("Escape");
        let dialogClosed = false;
        try {
          await page.locator('[role="dialog"]').waitFor({ state: "detached", timeout: 2500 });
          dialogClosed = true;
        } catch {
          dialogClosed = (await page.locator('[role="dialog"]').count()) === 0;
        }
        report.lightboxOk = dialogOpen && dialogClosed;
        console.log(`  -> lightboxOk=${report.lightboxOk} (open=${dialogOpen}, closed=${dialogClosed})`);
      }

      // 28-Theme WCAG AA Contrast Sweep (direct attribute sweep works even with allowGuestThemeSwitch: false)
      const ALL_THEMES = [
        "gold","red","green","pink","navy","sage","burgundy","lavender","champagne","rose-gold",
        "terracotta","dusty-blue","mocha","forest","peach","slate","emerald","sapphire","plum","amber",
        "teal","blush","charcoal","ivory","wine","mint","copper","olive"
      ];
      report.themesTested = ALL_THEMES.length;

      for (const themeName of ALL_THEMES) {
        await page.evaluate((tName) => {
          document.documentElement.setAttribute("data-theme", tName);
          document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", tName));
        }, themeName);
        await page.waitForTimeout(30);
        const bodyRatio = await sampleContrastRatio(
          page,
          '[data-kn-template-component="noir-couple"]',
          '[data-kn-template-component="noir-couple"] h2'
        );
        const accentRatio = await sampleContrastRatio(
          page,
          '[data-kn-template-component="noir-couple"]',
          '[data-kn-template-component="noir-couple"] .nr-condensed'
        );
        const btnRatio = await sampleContrastRatio(
          page,
          '[data-kn-template-component="noir-rsvp"] .nr-btn-primary',
          '[data-kn-template-component="noir-rsvp"] .nr-btn-primary'
        );
        const ok = (bodyRatio ?? 0) >= 4.5 && (accentRatio ?? 0) >= 4.5 && (btnRatio ?? 0) >= 4.5;
        if (ok) report.themesPassed += 1;
        else report.themeFailures.push({ label: themeName, bodyRatio, accentRatio, btnRatio });
      }
      console.log(`  -> themes=${report.themesPassed}/${report.themesTested}`);
      await ctx.close();
    }

    // 3. Responsive Matrix
    console.log("[3/5] Responsive matrix (320, 375, 390, 430, 768)...");
    for (const vp of [
      { name: "mobile-320", width: 320, height: 740 },
      { name: "mobile-375", width: 375, height: 812 },
      { name: "mobile-390", width: 390, height: 844 },
      { name: "mobile-430", width: 430, height: 932 },
      { name: "tablet-768", width: 768, height: 1024 },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/templates/the-noir`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector("[data-inv-cover]", { timeout: 20000 });
      await hideOverlays(page);
      await waitMediaReady(page);
      await page.waitForTimeout(220);
      await page.screenshot({ path: `${ART_DIR}/${vp.name}-cover.png` });

      await openCover(page, "click", 1250);
      await waitMediaReady(page);
      const ov = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
      report.responsive[vp.name] = ov;
      report.responsiveMaxOverflow = Math.max(report.responsiveMaxOverflow, ov);
      if (vp.name === "mobile-375" || vp.name === "tablet-768") {
        const couple = page.locator('[data-kn-template-component="noir-couple"]').first();
        if (await couple.count()) {
          await couple.scrollIntoViewIfNeeded();
          await page.waitForTimeout(200);
          await couple.screenshot({ path: `${ART_DIR}/${vp.name}-couple.png` });
        }
        const events = page.locator('[data-kn-template-component="noir-events"]').first();
        if (await events.count()) {
          await events.scrollIntoViewIfNeeded();
          await page.waitForTimeout(200);
          await events.screenshot({ path: `${ART_DIR}/${vp.name}-events.png` });
        }
      }
      await ctx.close();
      console.log(`  -> ${vp.name} overflow=${ov}`);
    }

    // 4. Reduced Motion Check
    console.log("[4/5] Reduced motion check...");
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/templates/the-noir`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector("[data-inv-cover]", { timeout: 20000 });
      await hideOverlays(page);
      await waitMediaReady(page);
      const leakAnim = await page.evaluate(() => {
        const leak = document.querySelector(".nr-leak-drift");
        return leak ? getComputedStyle(leak).animationName : "none";
      });
      await openCover(page, "click", 650);
      const revealCount = await page.evaluate(() => document.querySelectorAll('[data-kn-reveal="static"]').length);
      report.reducedMotionOk = leakAnim === "none" && revealCount > 0;
      console.log(`  -> reducedMotionOk=${report.reducedMotionOk} (leakAnim=${leakAnim}, staticReveals=${revealCount})`);
      await ctx.close();
    }

    // 5. Catalog Card Screenshot
    console.log("[5/5] Catalog card screenshot...");
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/templates`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForSelector('a[href*="/templates/the-noir"]', { timeout: 20000 });
      await hideOverlays(page);
      await waitMediaReady(page);
      // Force fresh thumbnail image in case browser/Next optimizer cached an earlier draft
      await page.evaluate(() => {
        document.querySelectorAll('img[src*="thumb-the-noir"]').forEach((img) => {
          img.removeAttribute("srcset");
          img.src = `/images/templates/thumb-the-noir.jpg?v=${Date.now()}`;
        });
      });
      await waitMediaReady(page);
      const card = page.locator('article:has(a[href*="/templates/the-noir"]), div.group:has(a[href*="/templates/the-noir"])').first();
      if (await card.count()) {
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(250);
        await card.screenshot({ path: `${ART_DIR}/catalog-the-noir-card.png` });
      }
      await ctx.close();
    }

    const realConsoleErrors = consoleErrors.filter(
      (e) => !/supabase|ERR_CONNECTION_REFUSED|favicon|ws:\/\/|WebSocket/i.test(e)
    );
    report.consoleErrors = realConsoleErrors.length;
    if (realConsoleErrors.length > 0) report.consoleErrorMessages = realConsoleErrors;

    writeFileSync(`${ART_DIR}/qa-report.json`, JSON.stringify(report, null, 2));
    console.log("QA_REPORT:", JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
