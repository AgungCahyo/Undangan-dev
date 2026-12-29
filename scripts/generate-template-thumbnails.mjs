import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUT_DIR = "public/images/templates";
const CHROME_PATH = "/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell";

const TEMPLATES = [
  "botanical-sage",
  "editorial-gold",
  "minimal-ivory",
  "rose-terracotta",
  "coastal-navy",
  "classic-burgundy",
  "classic-signature",
  "the-heritage",
  "the-magazine",
  "the-garden",
  "the-riviera",
  "the-letter",
  "the-atelier",
  "the-noir",
  "the-celebration",
];

mkdirSync(OUT_DIR, { recursive: true });

async function hideDevOverlays(page) {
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
      [data-kn-preview-bar],
      header.fixed.top-0.inset-x-0.z-\\[60\\] {
        display: none !important;
      }
      :root {
        --kn-preview-header-h: 0px !important;
      }
    `,
  });
}

async function waitForCoverReadiness(page) {
  const report = await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    // Hide any fixed/sticky preview header bar (z >= 60) and zero its CSS var
    document.querySelectorAll("div, header, nav").forEach((el) => {
      if (el instanceof HTMLElement && el.style.getPropertyValue("--kn-preview-header-h")) {
        el.style.setProperty("--kn-preview-header-h", "0px");
      }
      const style = window.getComputedStyle(el);
      if (
        (style.position === "fixed" || style.position === "sticky") &&
        parseInt(style.zIndex || "0", 10) >= 60
      ) {
        el.style.display = "none";
      }
    });

    const cover = document.querySelector("[data-inv-cover]");
    const imgs = Array.from((cover ?? document).querySelectorAll("img"));

    // Trigger eager decode for every image in the cover
    const imgResults = await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((resolve) => {
            const timer = setTimeout(resolve, 8000);
            img.addEventListener("load", () => { clearTimeout(timer); resolve(); }, { once: true });
            img.addEventListener("error", () => { clearTimeout(timer); resolve(); }, { once: true });
          });
        }
        if (typeof img.decode === "function") {
          try { await img.decode(); } catch { /* ignore broken decorative fallback */ }
        }
        // Check ancestor opacity inside cover (catches stalled whileInView reveals!)
        let minOpacity = 1;
        let cur = img;
        while (cur && cur !== document.body) {
          const op = parseFloat(window.getComputedStyle(cur).opacity || "1");
          if (Number.isFinite(op)) minOpacity = Math.min(minOpacity, op);
          cur = cur.parentElement;
        }
        return {
          src: img.getAttribute("src") || "",
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          minAncestorOpacity: Number(minOpacity.toFixed(2)),
        };
      })
    );

    // Wait two animation frames after images decode and fonts settle
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return {
      hasCover: Boolean(cover),
      fontsLoaded: Array.from(document.fonts || []).filter((f) => f.status === "loaded").length,
      imgCount: imgResults.length,
      invisibleImgs: imgResults.filter((i) => i.minAncestorOpacity === 0 || i.naturalWidth === 0),
    };
  });

  return report;
}

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 900 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();

    const failures = [];
    for (const slug of TEMPLATES) {
      const url = `${BASE_URL}/templates/${slug}`;
      process.stdout.write(`[thumb] ${slug} -> `);
      await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
      await hideDevOverlays(page);
      const report = await waitForCoverReadiness(page);
      await page.waitForTimeout(350);

      if (report.invisibleImgs.length > 0) {
        failures.push({ slug, invisibleImgs: report.invisibleImgs });
        console.log(`WARN invisible/undecoded imgs: ${JSON.stringify(report.invisibleImgs)}`);
      }

      const rawPath = `${OUT_DIR}/.tmp-thumb-${slug}.jpg`;
      const outPath = `${OUT_DIR}/thumb-${slug}.jpg`;
      await page.screenshot({
        path: rawPath,
        type: "jpeg",
        quality: 90,
        fullPage: false,
      });

      // Downscale cleanly to crisp 640x480 4:3 card thumbnail
      try {
        execFileSync("convert", [
          rawPath,
          "-resize", "640x480^",
          "-gravity", "center",
          "-crop", "640x480+0+0",
          "+repage",
          "-strip",
          "-quality", "84",
          "-interlace", "Plane",
          outPath,
        ]);
        execFileSync("rm", ["-f", rawPath]);
      } catch {
        execFileSync("mv", [rawPath, outPath]);
      }

      console.log(`ok (fonts=${report.fontsLoaded}, imgs=${report.imgCount})`);
    }

    await context.close();
    if (failures.length > 0) {
      console.error("THUMBNAIL_READINESS_WARNINGS:", JSON.stringify(failures, null, 2));
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
