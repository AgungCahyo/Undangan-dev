import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const CHROME_PATH = "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const ROOT = path.resolve("tests/e2e/artifacts/the-garden");
const DIRS = ["covers", "sections", "fullpage", "modes", "responsive", "compare", "themes"];
for (const d of DIRS) mkdirSync(path.join(ROOT, d), { recursive: true });

const ALL_THEMES = [
  "gold", "red", "green", "pink", "navy", "sage", "burgundy", "lavender",
  "champagne", "rose-gold", "terracotta", "dusty-blue", "mocha", "forest",
  "peach", "slate", "emerald", "sapphire", "plum", "amber", "teal", "blush",
  "charcoal", "ivory", "wine", "mint", "copper", "olive",
];

async function settlePage(page) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    document.querySelectorAll("nextjs-portal,[data-next-badge-root],#__next-build-watcher").forEach((el) => el.remove());
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            const t = setTimeout(res, 6000);
            img.addEventListener("load", () => { clearTimeout(t); res(); }, { once: true });
            img.addEventListener("error", () => { clearTimeout(t); res(); }, { once: true });
          });
        }
        if (typeof img.decode === "function") {
          try { await img.decode(); } catch { /* ignore */ }
        }
      })
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function scrollAndRevealAll(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 520) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    await page.waitForTimeout(140);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);
}

// Inject inside browser context to compute actual rendered WCAG contrast ratio
const contrastHelperSrc = `
function parseRgba(str) {
  if (!str) return null;
  const m = str.match(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:[,\\/\\s]+([\\d.]+))?\\s*\\)/);
  if (m) return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 };
  return null;
}
function resolveColor(value, prop = "color") {
  const probe = document.createElement("span");
  probe.style[prop] = value;
  probe.style.display = "none";
  const root = document.querySelector(".kn-tpl-the-garden, .kn-tpl-the-heritage") || document.body;
  root.appendChild(probe);
  const comp = getComputedStyle(probe)[prop];
  probe.remove();
  return parseRgba(comp);
}
function lum({ r, g, b }) {
  const ch = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
function contrastRatio(c1, c2) {
  if (!c1 || !c2) return null;
  const l1 = lum(c1);
  const l2 = lum(c2);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}
`;

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const results = {
    generatedAt: new Date().toISOString(),
    responsive: [],
    contrastGarden: [],
    contrastHeritageBtn: [],
    perfGarden: null,
    consoleErrors: [],
  };

  try {
    // 1. Covers at 320, 390, 1440 (identical dataset via /e2e/template-compare)
    for (const vp of [{ w: 320, h: 640 }, { w: 390, h: 844 }, { w: 1440, h: 900 }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, reducedMotion: "no-preference" });
      const p = await ctx.newPage();
      p.on("pageerror", (e) => results.consoleErrors.push(`pageerror@${vp.w}: ${e.message}`));
      await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=cover&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      await p.waitForTimeout(450);
      await p.screenshot({ path: path.join(ROOT, "covers", `the-garden-cover-${vp.w}.png`) });
      await ctx.close();
    }

    // 2. Reduced-motion cover & content
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=cover&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      await p.screenshot({ path: path.join(ROOT, "modes", "the-garden-reduced-motion-cover.png") });
      await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=content&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      const animState = await p.evaluate(() => {
        const el = document.querySelector(".gd-breeze-sway");
        return el ? getComputedStyle(el).animationName : "none-in-content";
      });
      await p.screenshot({ path: path.join(ROOT, "modes", "the-garden-reduced-motion-content.png") });
      results.reducedMotionAnimCheck = animState;
      await ctx.close();
    }

    // 3. Full-page Desktop (1440) + Section crops + Interactive Gift reveal + RSVP check
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=content&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      await scrollAndRevealAll(p);
      await p.screenshot({ path: path.join(ROOT, "fullpage", "the-garden-fullpage-desktop.png"), fullPage: true });

      const sectionIds = ["couple", "quote", "countdown", "events", "story", "gallery", "rsvp", "gift", "wishes", "closing"];
      for (const id of sectionIds) {
        const loc = p.locator(`#${id}`);
        if (await loc.count()) {
          await loc.first().scrollIntoViewIfNeeded();
          await p.waitForTimeout(280);
          await loc.first().screenshot({ path: path.join(ROOT, "sections", `the-garden-${id}.png`) });
        }
      }

      // Click reveal Digital Gift & capture revealed state
      const revealBtn = p.getByRole("button", { name: /Buka Tanda Kasih/i });
      if (await revealBtn.count()) {
        await revealBtn.click();
        await p.waitForTimeout(250);
        await p.locator("#gift").screenshot({ path: path.join(ROOT, "sections", "the-garden-gift-revealed.png") });
      }

      // Measure actual computed WCAG contrast across ALL 28 themes!
      for (const theme of ALL_THEMES) {
        await p.evaluate((t) => {
          document.documentElement.setAttribute("data-theme", t);
          document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", t));
        }, theme);
        await p.waitForTimeout(30);
        const ratios = await p.evaluate(new Function(`${contrastHelperSrc}
          const paper = resolveColor("var(--gd-paper)", "backgroundColor");
          const paperAlt = resolveColor("var(--gd-paper-alt)", "backgroundColor");
          const card = resolveColor("var(--gd-card)", "backgroundColor");
          const ink = resolveColor("var(--gd-ink)", "color");
          const inkSoft = resolveColor("var(--gd-ink-soft)", "color");
          const muted = resolveColor("var(--gd-muted)", "color");
          const accent = resolveColor("var(--gd-accent)", "backgroundColor");
          const onAccent = resolveColor("var(--gd-on-accent)", "color");
          const err = resolveColor("var(--gd-error)", "color");
          return {
            inkOnPaper: contrastRatio(ink, paper),
            inkSoftOnPaper: contrastRatio(inkSoft, paper),
            mutedOnPaper: contrastRatio(muted, paper),
            mutedOnAlt: contrastRatio(muted, paperAlt),
            onAccentOnAccent: contrastRatio(onAccent, accent),
            accentOnPaper: contrastRatio(accent, paper),
            errOnCard: contrastRatio(err, card),
          };
        `));
        results.contrastGarden.push({ theme, ...ratios });
      }

      // Capture a couple of theme preset overrides (burgundy + champagne)
      for (const ov of ["burgundy", "champagne"]) {
        await p.evaluate((t) => {
          document.documentElement.setAttribute("data-theme", t);
          document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", t));
        }, ov);
        await p.waitForTimeout(120);
        await p.locator("#events").scrollIntoViewIfNeeded();
        await p.screenshot({ path: path.join(ROOT, "themes", `the-garden-theme-${ov}.png`) });
      }

      // Reset to default & capture full mobile page (390)
      await ctx.close();
    }

    // 4. Full-page Mobile (390) + 7-width responsive sweep
    for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=content&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      const metrics = await p.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth - window.innerWidth;
        const imgs = Array.from(document.querySelectorAll("img"));
        const brokenImgs = imgs.filter((i) => i.naturalWidth === 0).length;
        const h2s = Array.from(document.querySelectorAll("h2")).map((h) => ({
          text: h.textContent?.trim(),
          w: Math.round(h.getBoundingClientRect().width),
        }));
        const smallButtons = Array.from(document.querySelectorAll("button, a")).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.height < 40;
        }).length;
        return { overflowX, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, brokenImgs, imgCount: imgs.length, smallButtons, h2Count: h2s.length };
      });
      results.responsive.push({ width, ...metrics });
      if (width === 390) {
        await p.screenshot({ path: path.join(ROOT, "fullpage", "the-garden-fullpage-mobile.png"), fullPage: true });
      }
      if ([320, 768, 1440].includes(width)) {
        await p.screenshot({ path: path.join(ROOT, "responsive", `the-garden-body-${width}.png`) });
      }
      await ctx.close();
    }

    // 5. Editor / Preview / Published modes + Heritage contrast check across pale themes
    for (const mode of ["editor", "preview", "published"]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 }, reducedMotion: "reduce" });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=cover&mode=${mode}`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      const audioCount = await p.evaluate(() => document.querySelectorAll("audio").length);
      await p.screenshot({ path: path.join(ROOT, "modes", `the-garden-mode-${mode}.png`) });
      results[`mode_${mode}_audioCount`] = audioCount;
      await ctx.close();
    }

    // 6. Heritage button contrast across pale presets (champagne, gold, ivory, peach, amber)
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 }, reducedMotion: "reduce" });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/e2e/template-compare?template=the-heritage&screen=cover&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      for (const theme of ["ivory", "champagne", "gold", "peach", "amber", "forest", "burgundy"]) {
        await p.evaluate((t) => {
          document.documentElement.setAttribute("data-theme", t);
          document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", t));
        }, theme);
        await p.waitForTimeout(30);
        const ratio = await p.evaluate(new Function(`${contrastHelperSrc}
          const btn = document.querySelector(".hr-btn-primary");
          if (!btn) return null;
          const st = getComputedStyle(btn);
          return { fg: st.color, bg: st.backgroundColor, ratio: contrastRatio(parseRgba(st.color), parseRgba(st.backgroundColor)) };
        `));
        results.contrastHeritageBtn.push({ theme, ...ratio });
      }
      await ctx.close();
    }

    // 7. 4-Way Comparison on identical dataset (botanical-sage, the-heritage, the-magazine, the-garden)
    for (const tpl of ["botanical-sage", "the-heritage", "the-magazine", "the-garden"]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/e2e/template-compare?template=${tpl}&screen=cover&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      await p.screenshot({ path: path.join(ROOT, "compare", `${tpl}-cover.png`) });
      await p.goto(`${BASE}/e2e/template-compare?template=${tpl}&screen=content&mode=published`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      await p.screenshot({ path: path.join(ROOT, "compare", `${tpl}-body.png`) });
      await ctx.close();
    }

    // 8. Performance telemetry + /templates gallery showing all 10 real covers
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
      const p = await ctx.newPage();
      await p.goto(`${BASE}/templates/the-garden`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      results.perfGarden = await p.evaluate(() => {
        const res = performance.getEntriesByType("resource").map((r) => ({
          name: r.name.replace(location.origin, ""),
          type: r.initiatorType,
          transferSize: r.transferSize,
          duration: Math.round(r.duration),
        }));
        const gardenAssets = res.filter((r) => r.name.includes("garden-"));
        const fontsLoaded = Array.from(document.fonts || []).filter((f) => f.status === "loaded").map((f) => `${f.family} (${f.weight} ${f.style})`);
        const totalTransfer = res.reduce((acc, r) => acc + (r.transferSize || 0), 0);
        const nav = performance.getEntriesByType("navigation")[0];
        return {
          totalResources: res.length,
          totalTransferKB: Math.round(totalTransfer / 1024),
          domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
          loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
          fontsLoaded: Array.from(new Set(fontsLoaded)),
          gardenAssets,
        };
      });

      // Capture /templates gallery with all 10 real-cover cards
      await p.goto(`${BASE}/templates`, { waitUntil: "networkidle", timeout: 45000 });
      await settlePage(p);
      await p.screenshot({ path: path.join(ROOT, "modes", "templates-gallery-10.png"), fullPage: true });
      await ctx.close();
    }

    // Save JSON reports
    writeFileSync(path.join(ROOT, "contrast-report.json"), JSON.stringify({ garden: results.contrastGarden, heritageBtn: results.contrastHeritageBtn }, null, 2));
    writeFileSync(path.join(ROOT, "responsive-report.json"), JSON.stringify(results.responsive, null, 2));
    writeFileSync(path.join(ROOT, "perf-report.json"), JSON.stringify({ perfGarden: results.perfGarden, reducedMotionAnimCheck: results.reducedMotionAnimCheck, modesAudio: { editor: results.mode_editor_audioCount, preview: results.mode_preview_audioCount, published: results.mode_published_audioCount }, consoleErrors: results.consoleErrors }, null, 2));

    // Build HTML comparison board
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>The Garden — Visual Comparison Board</title>
<style>body{font-family:system-ui,sans-serif;background:#f4f2ec;color:#1d2a22;padding:32px;max-width:1440px;margin:0 auto}h1,h2{margin:0 0 12px}section{margin:36px 0}
.grid4{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
figure{margin:0;background:#fff;border:1px solid #d7d2c4;padding:10px}figcaption{font-size:12px;font-family:monospace;margin-top:6px;color:#46554b}
img{width:100%;height:auto;display:block;border:1px solid #e6e2d6}</style></head><body>
<h1>KalaNikah — The Garden Creative Pilot &amp; 4-Way Comparison Board</h1>
<p>Dataset identik pada <code>/e2e/template-compare</code> · 28 tema terukur WCAG · 7 viewport responsif</p>
<section><h2>4-Way Differentiation (Cover)</h2><div class="grid4">
${["botanical-sage", "the-heritage", "the-magazine", "the-garden"].map((t) => `<figure><img src="compare/${t}-cover.png"><figcaption>${t} — cover</figcaption></figure>`).join("")}
</div></section>
<section><h2>4-Way Differentiation (Interior Body)</h2><div class="grid4">
${["botanical-sage", "the-heritage", "the-magazine", "the-garden"].map((t) => `<figure><img src="compare/${t}-body.png"><figcaption>${t} — body</figcaption></figure>`).join("")}
</div></section>
<section><h2>The Garden Responsive Covers (320 / 390 / 1440)</h2><div class="grid3">
${[320, 390, 1440].map((w) => `<figure><img src="covers/the-garden-cover-${w}.png"><figcaption>${w}px cover</figcaption></figure>`).join("")}
</div></section>
<section><h2>The Garden Sections</h2><div class="grid3">
${["couple", "events", "story", "gallery", "gift-revealed", "rsvp", "wishes", "closing"].map((s) => `<figure><img src="sections/the-garden-${s}.png"><figcaption>${s}</figcaption></figure>`).join("")}
</div></section>
<section><h2>Phase 6 Library Experiments (A–F)</h2><div class="grid4">
<figure><img src="experiments/experiments-board.png"><figcaption>Standard motion experiments</figcaption></figure>
<figure><img src="experiments/experiment-reduced-motion.png"><figcaption>Reduced motion fallback</figcaption></figure>
</div></section>
<section><h2>/templates Gallery (10 Real Covers)</h2><figure><img src="modes/templates-gallery-10.png"><figcaption>/templates</figcaption></figure></section>
</body></html>`;
    writeFileSync(path.join(ROOT, "comparison-board.html"), html);

    // Quick summary stdout
    const minInk = Math.min(...results.contrastGarden.map((c) => c.inkOnPaper ?? 99));
    const minMuted = Math.min(...results.contrastGarden.map((c) => c.mutedOnPaper ?? 99));
    const minBtn = Math.min(...results.contrastGarden.map((c) => c.onAccentOnAccent ?? 99));
    const minAccentText = Math.min(...results.contrastGarden.map((c) => c.accentOnPaper ?? 99));
    const maxOverflow = Math.max(...results.responsive.map((r) => r.overflowX));
    console.log("QA_COMPLETE", JSON.stringify({
      themesTested: results.contrastGarden.length,
      minInkOnPaper: minInk,
      minMutedOnPaper: minMuted,
      minBtnTextOnAccent: minBtn,
      minAccentTextOnPaper: minAccentText,
      maxOverflowX: maxOverflow,
      reducedMotionAnimCheck: results.reducedMotionAnimCheck,
      heritageBtnMin: Math.min(...results.contrastHeritageBtn.map((h) => h.ratio ?? 99)),
      consoleErrors: results.consoleErrors.length,
    }, null, 2));
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
