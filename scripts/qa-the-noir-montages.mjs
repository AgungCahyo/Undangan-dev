import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const ART_DIR = "tests/e2e/artifacts/the-noir";
const CHROME_PATH = "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";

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

async function waitMediaReady(page) {
  await page.evaluate(async () => {
    try {
      if (document.fonts?.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
      }
    } catch {}
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            const t = setTimeout(res, 4000);
            img.addEventListener("load", () => { clearTimeout(t); res(); }, { once: true });
            img.addEventListener("error", () => { clearTimeout(t); res(); }, { once: true });
          });
        }
      })
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  try {
    // 1. 7-template gen-2 comparison montage
    console.log("[montage 1/2] 7-template gen-2 comparison...");
    const gen2 = ["the-heritage", "the-magazine", "the-garden", "the-riviera", "the-letter", "the-atelier", "the-noir"];
    const cmpPaths = [];
    const ctx1 = await browser.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const p1 = await ctx1.newPage();
    for (const slug of gen2) {
      console.log(`  -> ${slug}`);
      await p1.goto(`${BASE_URL}/templates/${slug}`, { waitUntil: "domcontentloaded", timeout: 60000 });
      await p1.getByRole("button", { name: /buka undangan/i }).first().waitFor({ state: "visible", timeout: 45000 });
      await hideOverlays(p1);
      await waitMediaReady(p1);
      await p1.waitForTimeout(450);
      const out = `/tmp/cmp-${slug}.png`;
      await p1.screenshot({ path: out });
      cmpPaths.push(out);
    }
    await ctx1.close();
    execFileSync("montage", [
      ...cmpPaths,
      "-geometry", "480x320+10+10",
      "-tile", "4x2",
      "-background", "#0d0b0e",
      `${ART_DIR}/comparison-7-templates.png`,
    ]);
    execFileSync("rm", ["-f", ...cmpPaths]);

    // 2. Catch the Love 3-theme comparison montage
    console.log("[montage 2/2] Catch the Love 3-theme comparison...");
    const gameTpls = [
      { slug: "the-noir", waitMs: 1350 },
      { slug: "the-atelier", waitMs: 1350 },
      { slug: "the-letter", waitMs: 2100 },
    ];
    const gamePaths = [];
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const p2 = await ctx2.newPage();
    for (const t of gameTpls) {
      console.log(`  -> game ${t.slug}`);
      await p2.goto(`${BASE_URL}/templates/${t.slug}`, { waitUntil: "domcontentloaded", timeout: 45000 });
      await p2.waitForSelector("[data-inv-cover]", { timeout: 20000 });
      await hideOverlays(p2);
      await waitMediaReady(p2);
      const btn = p2.getByRole("button", { name: /buka undangan/i }).first();
      if (await btn.count()) {
        await btn.click();
        await p2.waitForTimeout(t.waitMs);
      }
      await waitMediaReady(p2);
      const g = p2.locator("#game").first();
      if (await g.count()) {
        await g.scrollIntoViewIfNeeded();
        await p2.waitForTimeout(300);
        const out = `/tmp/game-${t.slug}.png`;
        await g.screenshot({ path: out });
        gamePaths.push(out);
      }
    }
    await ctx2.close();
    if (gamePaths.length > 0) {
      execFileSync("montage", [
        ...gamePaths,
        "-geometry", "560x480+12+12",
        "-tile", `${gamePaths.length}x1`,
        "-background", "#0d0b0e",
        `${ART_DIR}/game-themes-comparison.png`,
      ]);
      execFileSync("rm", ["-f", ...gamePaths]);
    }
    console.log("MONTAGES_DONE");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
