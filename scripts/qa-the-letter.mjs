import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const CHROME_PATH = "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const OUT_DIR = resolve("tests/e2e/artifacts/the-letter");
const SECTIONS_DIR = resolve(OUT_DIR, "sections");
const RESPONSIVE_DIR = resolve(OUT_DIR, "responsive");
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(SECTIONS_DIR, { recursive: true });
mkdirSync(RESPONSIVE_DIR, { recursive: true });

const THEMES_28 = [
  "gold", "red", "green", "pink", "navy", "sage", "burgundy", "lavender",
  "champagne", "rose-gold", "terracotta", "dusty-blue", "mocha", "forest",
  "peach", "slate", "emerald", "sapphire", "plum", "amber", "teal", "blush",
  "charcoal", "ivory", "wine", "mint", "copper", "olive",
];

async function stripPreviewChrome(page) {
  await page.addStyleTag({
    content: `
      html { scroll-behavior: auto !important; }
      nextjs-portal,
      [data-nextjs-dialog-overlay],
      [data-nextjs-toast],
      [data-next-badge-root],
      #__next-build-watcher,
      #next-route-announcer {
        display: none !important;
      }
      header.sticky.top-0.z-\\[60\\] {
        display: none !important;
      }
      .kn-tpl-the-letter,
      .kn-tpl-the-riviera,
      .kn-tpl-the-garden,
      .kn-tpl-the-magazine,
      .kn-tpl-the-heritage,
      .kn-tpl-editorial-gold {
        --kn-preview-header-h: 0px !important;
      }
    `,
  });
}

async function waitLoadedMedia(page) {
  await page.evaluate(async () => {
    const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, waitMs(2500)]);
    }
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            const t = setTimeout(res, 2500);
            img.addEventListener("load", () => { clearTimeout(t); res(); }, { once: true });
            img.addEventListener("error", () => { clearTimeout(t); res(); }, { once: true });
          });
        }
        try {
          if (typeof img.decode === "function") {
            await Promise.race([img.decode(), waitMs(1500)]);
          }
        } catch {}
      })
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function openInvitation(page) {
  const btn = page.locator('button[aria-label="Buka undangan"]').first();
  if ((await btn.count()) > 0 && (await btn.isVisible())) {
    await btn.click({ timeout: 8000 });
    await page.waitForTimeout(1300);
  }
}

async function measureOverflowAndImages(page) {
  return page.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
    const brokenImgs = Array.from(document.querySelectorAll("img"))
      .filter((img) => {
        const s = window.getComputedStyle(img);
        return s.display !== "none" && img.complete && img.naturalWidth === 0;
      })
      .map((img) => img.getAttribute("src"));

    const hiddenSections = Array.from(document.querySelectorAll("section[id], [data-kn-reveal]"))
      .filter((el) => parseFloat(window.getComputedStyle(el).opacity || "1") === 0)
      .map((el) => el.id || el.getAttribute("data-kn-template-component") || "unknown");

    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      overflowPx: Math.max(0, docOverflow),
      brokenImgs,
      hiddenSections,
    };
  });
}

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--disable-dev-shm-usage", "--no-sandbox"],
  });
  const consoleErrors = [];
  const report = {
    template: "the-letter",
    desktop: null,
    responsive: [],
    previewParity: null,
    envelopeKeyboardOk: false,
    lightboxOk: false,
    reducedMotionOk: false,
    contrastThemes: [],
    gameThemesCaptured: [],
    consoleErrors: [],
  };

  try {
    console.log("[1/7] Desktop cover, preview viewport modes & envelope interaction...");
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    page.setDefaultTimeout(12000);
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(String(err)));

    await page.goto(`${BASE_URL}/templates/the-letter`, { waitUntil: "load", timeout: 25000 });

    const rootLocator = page.locator(".kn-tpl-the-letter").first();
    const initialMode = await rootLocator.getAttribute("data-inv-render-mode");
    const vpGroup = page.locator('[aria-label="Ukuran layar pratinjau"]');
    await vpGroup.locator('button:has-text("Mobile")').click({ timeout: 5000 });
    await page.waitForTimeout(150);
    const mobileVpAttr = await rootLocator.getAttribute("data-inv-viewport");
    await vpGroup.locator('button:has-text("Tablet")').click({ timeout: 5000 });
    await page.waitForTimeout(150);
    const tabletVpAttr = await rootLocator.getAttribute("data-inv-viewport");
    await vpGroup.locator('button:has-text("Desktop")').click({ timeout: 5000 });
    await page.waitForTimeout(150);
    const desktopVpAttr = await rootLocator.getAttribute("data-inv-viewport");
    report.previewParity = {
      renderMode: initialMode,
      mobileVpAttr,
      tabletVpAttr,
      desktopVpAttr: desktopVpAttr ?? "desktop (default)",
      ok:
        mobileVpAttr === "mobile" &&
        tabletVpAttr === "tablet" &&
        (desktopVpAttr === null || desktopVpAttr === "desktop"),
    };

    await stripPreviewChrome(page);
    await waitLoadedMedia(page);
    await page.screenshot({ path: resolve(OUT_DIR, "desktop-cover.png"), animations: "disabled", timeout: 10000 });
    console.log("  -> saved desktop-cover.png");

    // Keyboard Enter test on wax seal trigger
    const waxBtn = page.locator('[data-kn-role="letter-wax-trigger"]').first();
    if ((await waxBtn.count()) > 0) {
      await waxBtn.focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(260);
      const flapOpenAttr = await page.locator(".lt-envelope-stage").first().getAttribute("data-open");
      await page.waitForTimeout(2100);
      const coverStillVisible = await page.locator("[data-inv-cover]").count();
      report.envelopeKeyboardOk = flapOpenAttr === "true" && coverStillVisible === 0;
      console.log(`  -> envelope keyboard Enter: flapOpen=${flapOpenAttr}, coverRemoved=${coverStillVisible === 0}`);
    } else {
      await openInvitation(page);
    }

    const totalHeight = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= totalHeight; y += 650) {
      await page.evaluate((pos) => window.scrollTo(0, pos), y);
      await page.waitForTimeout(90);
    }
    await waitLoadedMedia(page);

    const giftBtn = page.locator('button:has-text("Buka Amplop Tanda Kasih")');
    if ((await giftBtn.count()) > 0) {
      await giftBtn.first().evaluate((el) => el.scrollIntoView({ block: "center" }));
      await giftBtn.first().click({ timeout: 8000 });
      await page.waitForTimeout(220);
    }

    const sectionCaptures = [
      { id: "couple", file: "01-couple.png" },
      { id: "quote", file: "02-quote.png" },
      { id: "countdown", file: "03-countdown.png" },
      { id: "events", file: "04-events.png" },
      { id: "story", file: "05-story.png" },
      { id: "gallery", file: "06-gallery.png" },
      { id: "rsvp", file: "07-rsvp.png" },
      { id: "gift", file: "08-gift.png" },
      { id: "wishes", file: "09-wishes.png" },
      { id: "game", file: "09b-catch-the-love.png" },
      { id: "closing", file: "10-closing.png" },
    ];

    // Hide fixed floating chrome only during individual section crops so it never overlaps text
    const hideChromeTag = await page.addStyleTag({
      content: `[data-kn-template-component="letter-floating-bar"], [data-kn-template-component="letter-music-widget"] { visibility: hidden !important; }`,
    });

    for (const sc of sectionCaptures) {
      const loc = page.locator(`#${sc.id}`).first();
      if ((await loc.count()) > 0) {
        await loc.evaluate((el) => el.scrollIntoView({ block: "start" }));
        await page.waitForTimeout(180);
        await loc.screenshot({ path: resolve(SECTIONS_DIR, sc.file), animations: "disabled", timeout: 10000 });
        console.log("  -> saved", sc.file);
      }
    }

    const ib = page.locator('[data-kn-template-component="letter-image-break"]').first();
    if ((await ib.count()) > 0) {
      await ib.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(120);
      await ib.screenshot({ path: resolve(SECTIONS_DIR, "04b-image-break.png"), animations: "disabled", timeout: 10000 });
    }

    await hideChromeTag.evaluate((el) => el.remove());

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    await page.screenshot({ path: resolve(OUT_DIR, "desktop-fullpage-body.png"), fullPage: true, animations: "disabled", timeout: 15000 });
    report.desktop = await measureOverflowAndImages(page);

    console.log("[2/7] Gallery Lightbox test...");
    const firstGalleryBtn = page.locator('#gallery button[aria-label^="Lihat foto"]').first();
    if ((await firstGalleryBtn.count()) > 0) {
      await firstGalleryBtn.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await firstGalleryBtn.click({ timeout: 8000 });
      const lbDialog = page.locator('[role="dialog"][aria-label="Pratinjau foto galeri"]');
      await lbDialog.waitFor({ state: "visible", timeout: 3000 });
      const dialogOpen = await lbDialog.isVisible();
      await page.keyboard.press("Escape");
      await lbDialog.waitFor({ state: "detached", timeout: 3000 });
      const dialogClosed = (await lbDialog.count()) === 0;
      report.lightboxOk = dialogOpen && dialogClosed;
    }

    console.log("[3/7] 28-Theme WCAG Contrast sampling...");
    report.contrastThemes = await page.evaluate((themeNamesList) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      function resolveRgb(cssColor) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = "#000000";
        ctx.fillStyle = cssColor;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b];
      }

      function luminance([r, g, b]) {
        const a = [r, g, b].map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
      }

      function contrastRatio(c1, c2) {
        const l1 = luminance(c1), l2 = luminance(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }

      const root = document.querySelector(".kn-tpl-the-letter");
      const out = [];
      for (const theme of themeNamesList) {
        const tempStyle = document.createElement("div");
        tempStyle.setAttribute("data-theme", theme);
        tempStyle.style.position = "fixed";
        tempStyle.style.left = "-9999px";
        document.body.appendChild(tempStyle);

        const csTheme = window.getComputedStyle(tempStyle);
        root.style.setProperty("--bg-primary", csTheme.getPropertyValue("--bg-primary").trim());
        root.style.setProperty("--bg-secondary", csTheme.getPropertyValue("--bg-secondary").trim());
        root.style.setProperty("--bg-elevated", csTheme.getPropertyValue("--bg-elevated").trim());
        root.style.setProperty("--text-primary", csTheme.getPropertyValue("--text-primary").trim());
        root.style.setProperty("--accent", csTheme.getPropertyValue("--accent").trim());

        const cs = window.getComputedStyle(root);
        const cream = resolveRgb(cs.getPropertyValue("--lt-cream"));
        const blush = resolveRgb(cs.getPropertyValue("--lt-blush"));
        const ink = resolveRgb(cs.getPropertyValue("--lt-ink"));
        const inkSoft = resolveRgb(cs.getPropertyValue("--lt-ink-soft"));
        const waxDeep = resolveRgb(cs.getPropertyValue("--lt-wax-deep"));
        const onWax = resolveRgb(cs.getPropertyValue("--lt-on-wax"));
        const wax = resolveRgb(cs.getPropertyValue("--lt-wax"));
        const inkBand = resolveRgb(cs.getPropertyValue("--lt-ink-band"));

        const inkRatio = Number(contrastRatio(ink, cream).toFixed(2));
        const softRatio = Number(contrastRatio(inkSoft, blush).toFixed(2));
        const waxBtnRatio = Number(contrastRatio(onWax, waxDeep).toFixed(2));
        const waxInkRatio = Number(contrastRatio(wax, cream).toFixed(2));
        const bandRatio = Number(contrastRatio(onWax, inkBand).toFixed(2));

        out.push({
          theme,
          inkRatio,
          softRatio,
          waxBtnRatio,
          waxInkRatio,
          bandRatio,
          pass:
            inkRatio >= 4.5 &&
            softRatio >= 4.5 &&
            waxBtnRatio >= 4.5 &&
            waxInkRatio >= 4.5 &&
            bandRatio >= 4.5,
        });
        document.body.removeChild(tempStyle);
      }
      return out;
    }, THEMES_28);

    console.log("[4/7] Catalog showcase...");
    await page.goto(`${BASE_URL}/templates`, { waitUntil: "load", timeout: 25000 });
    const ltCard = page.locator('article:has(a[href="/templates/the-letter"])').first();
    if ((await ltCard.count()) > 0) {
      await ltCard.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(300);
      await waitLoadedMedia(page);
      await ltCard.screenshot({ path: resolve(OUT_DIR, "catalog-the-letter-card.png"), animations: "disabled", timeout: 10000 });
      console.log("  -> saved catalog-the-letter-card.png");
    }
    await desktopCtx.close();

    console.log("[5/7] Responsive matrix (320, 375, 390, 430, 768)...");
    const viewports = [
      { name: "mobile-320", width: 320, height: 568 },
      { name: "mobile-375", width: 375, height: 812 },
      { name: "mobile-390", width: 390, height: 844 },
      { name: "mobile-430", width: 430, height: 932 },
      { name: "tablet-768", width: 768, height: 1024 },
    ];
    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      await p.goto(`${BASE_URL}/templates/the-letter`, { waitUntil: "load", timeout: 25000 });
      await stripPreviewChrome(p);
      await waitLoadedMedia(p);
      await p.screenshot({ path: resolve(RESPONSIVE_DIR, `${vp.name}-cover.png`), animations: "disabled", timeout: 10000 });
      const coverAudit = await measureOverflowAndImages(p);

      await openInvitation(p);
      const h = await p.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y <= h; y += 650) {
        await p.evaluate((pos) => window.scrollTo(0, pos), y);
        await p.waitForTimeout(70);
      }
      await waitLoadedMedia(p);
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(100);
      if (vp.name === "mobile-375" || vp.name === "tablet-768") {
        await p.screenshot({ path: resolve(RESPONSIVE_DIR, `${vp.name}-body.png`), fullPage: true, animations: "disabled", timeout: 15000 });
      }
      const bodyAudit = await measureOverflowAndImages(p);
      report.responsive.push({ viewport: vp.name, width: vp.width, coverAudit, bodyAudit });
      console.log(`  -> ${vp.name} coverOverflow=${coverAudit.overflowPx}px, bodyOverflow=${bodyAudit.overflowPx}px`);
      await ctx.close();
    }

    console.log("[6/7] Reduced-motion check...");
    const rmCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const rmPage = await rmCtx.newPage();
    rmPage.setDefaultTimeout(12000);
    await rmPage.goto(`${BASE_URL}/templates/the-letter`, { waitUntil: "domcontentloaded", timeout: 25000 });
    await openInvitation(rmPage);
    await waitLoadedMedia(rmPage);
    const rmAudit = await measureOverflowAndImages(rmPage);
    report.reducedMotionOk = rmAudit.hiddenSections.length === 0;
    await rmCtx.close();

    console.log("[7/7] 5-template comparison & Catch the Love themed shots...");
    const cmpCtx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const cmpPage = await cmpCtx.newPage();
    cmpPage.setDefaultTimeout(12000);
    const cmpThumbs = [];
    const gameShots = [];
    for (const slug of ["the-heritage", "the-magazine", "the-garden", "the-riviera", "the-letter"]) {
      console.log("  -> capturing comparison", slug);
      await cmpPage.goto(`${BASE_URL}/templates/${slug}`, { waitUntil: "load", timeout: 25000 });
      await stripPreviewChrome(cmpPage);
      await waitLoadedMedia(cmpPage);
      await cmpPage.waitForTimeout(750);
      const tmp = resolve(OUT_DIR, `_cmp_${slug}.png`);
      await cmpPage.screenshot({ path: tmp, animations: "disabled", timeout: 10000 });
      cmpThumbs.push(tmp);
    }

    // Build 5-template horizontal/grid montage (3x2 with neutral linen background)
    execFileSync("montage", [
      ...cmpThumbs,
      "-resize", "480x320",
      "-tile", "3x2",
      "-geometry", "+12+12",
      "-background", "#ede4dc",
      resolve(OUT_DIR, "comparison-5-templates.png"),
    ], { timeout: 20000 });

    // Capture themed Catch the Love mini-game across templates that have #game visible
    const gameTemplates = ["the-letter", "editorial-gold"];
    for (const slug of gameTemplates) {
      await cmpPage.goto(`${BASE_URL}/templates/${slug}`, { waitUntil: "load", timeout: 25000 });
      await stripPreviewChrome(cmpPage);
      await cmpPage.addStyleTag({
        content: `[data-kn-template-component$="-floating-bar"], [data-kn-template-component$="-music-widget"] { visibility: hidden !important; }`,
      });
      await openInvitation(cmpPage);
      const gameLoc = cmpPage.locator("#game").first();
      if ((await gameLoc.count()) > 0) {
        await gameLoc.evaluate((el) => el.scrollIntoView({ block: "center" }));
        await cmpPage.waitForTimeout(350);
        const box = await gameLoc.boundingBox();
        const gameShot = resolve(OUT_DIR, `_game_${slug}.png`);
        if (box && box.width > 10 && box.height > 10) {
          const clipY = Math.max(0, box.y);
          const clipH = Math.min(box.height, Math.max(10, 800 - clipY));
          await cmpPage.screenshot({
            path: gameShot,
            clip: { x: Math.max(0, box.x), y: clipY, width: Math.min(box.width, 1200 - Math.max(0, box.x)), height: clipH },
            animations: "disabled",
            timeout: 10000,
          });
          gameShots.push(gameShot);
          report.gameThemesCaptured.push(slug);
          console.log("  -> captured themed game:", slug);
        }
      }
    }
    if (gameShots.length >= 2) {
      execFileSync("montage", [
        ...gameShots,
        "-resize", "520x420",
        "-tile", gameShots.length <= 2 ? "2x1" : "2x2",
        "-geometry", "+12+12",
        "-background", "#ece3dc",
        resolve(OUT_DIR, "game-themes-comparison.png"),
      ], { timeout: 20000 });
    }
    await cmpCtx.close();

    report.consoleErrors = consoleErrors;
    writeFileSync(resolve(OUT_DIR, "qa-report.json"), JSON.stringify(report, null, 2));
    console.log("QA Summary:", JSON.stringify({
      desktopOverflow: report.desktop.overflowPx,
      brokenDesktopImgs: report.desktop.brokenImgs.length,
      previewParityOk: report.previewParity.ok,
      envelopeKeyboardOk: report.envelopeKeyboardOk,
      lightboxOk: report.lightboxOk,
      reducedMotionOk: report.reducedMotionOk,
      themesPassed: report.contrastThemes.filter((t) => t.pass).length + "/" + report.contrastThemes.length,
      responsiveMaxOverflow: Math.max(...report.responsive.map((r) => Math.max(r.coverAudit.overflowPx, r.bodyAudit.overflowPx))),
      gameThemesCaptured: report.gameThemesCaptured,
      consoleErrors: report.consoleErrors.length,
    }, null, 2));
  } finally {
    await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]);
  }
}

setTimeout(() => { console.error("QA watchdog timeout 180s"); process.exit(2); }, 180_000).unref();
run().catch((err) => { console.error(err); process.exit(1); });
