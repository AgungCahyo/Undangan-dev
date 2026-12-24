import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const CHROME_PATH = "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";
const ROOT = path.resolve("tests/e2e/artifacts/the-garden");
for (const d of ["covers", "sections", "fullpage", "modes", "responsive", "compare", "themes"]) {
  mkdirSync(path.join(ROOT, d), { recursive: true });
}

const ALL_THEMES = [
  "gold", "red", "green", "pink", "navy", "sage", "burgundy", "lavender",
  "champagne", "rose-gold", "terracotta", "dusty-blue", "mocha", "forest",
  "peach", "slate", "emerald", "sapphire", "plum", "amber", "teal", "blush",
  "charcoal", "ivory", "wine", "mint", "copper", "olive",
];

async function settle(page, waitMs = 350) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]);
    }
    document.querySelectorAll("nextjs-portal,[data-next-badge-root],#__next-build-watcher").forEach((el) => el.remove());
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            const t = setTimeout(res, 3000);
            img.addEventListener("load", () => { clearTimeout(t); res(); }, { once: true });
            img.addEventListener("error", () => { clearTimeout(t); res(); }, { once: true });
          });
        }
        if (typeof img.decode === "function") {
          try { await Promise.race([img.decode(), new Promise((r) => setTimeout(r, 2000))]); } catch { /* ignore */ }
        }
      })
    );
  });
  await page.waitForTimeout(waitMs);
}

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

const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  headless: true,
  args: ["--no-sandbox"],
});

const out = {
  generatedAt: new Date().toISOString(),
  responsive: [],
  contrastGarden: [],
  contrastHeritageBtn: [],
  perfGarden: null,
  reducedMotionAnimCheck: null,
  modesAudio: {},
  consoleErrors: [],
};

try {
  // Single reduced-motion context for fast deterministic layout/contrast/comparison captures
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => out.consoleErrors.push(e.message));

  // 1. Garden Covers: 320, 390, 1440
  console.log("[1/6] Covers");
  await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=cover&mode=published`, { waitUntil: "load" });
  await settle(p, 500);
  for (const vp of [{ w: 1440, h: 900 }, { w: 390, h: 844 }, { w: 320, h: 640 }]) {
    await p.setViewportSize({ width: vp.w, height: vp.h });
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(ROOT, "covers", `the-garden-cover-${vp.w}.png`), animations: "disabled" });
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.screenshot({ path: path.join(ROOT, "modes", "the-garden-reduced-motion-cover.png"), animations: "disabled" });

  // 2. Modes (editor / preview / published)
  console.log("[2/6] Modes");
  for (const mode of ["editor", "preview", "published"]) {
    await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=cover&mode=${mode}`, { waitUntil: "load" });
    await settle(p, 350);
    out.modesAudio[mode] = await p.evaluate(() => document.querySelectorAll("audio").length);
    await p.screenshot({ path: path.join(ROOT, "modes", `the-garden-mode-${mode}.png`), animations: "disabled" });
  }

  // 3. Body + Sections + 28-Theme WCAG Contrast + Fullpage Desktop + Mobile
  console.log("[3/6] Body, sections & 28-theme contrast");
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=content&mode=published`, { waitUntil: "load" });
  await settle(p, 500);
  out.reducedMotionAnimCheck = await p.evaluate(() => {
    const el = document.querySelector(".gd-breeze-sway");
    return el ? getComputedStyle(el).animationName : "frozen-or-none";
  });
  await p.screenshot({ path: path.join(ROOT, "fullpage", "the-garden-fullpage-desktop.png"), fullPage: true, animations: "disabled" });

  for (const id of ["couple", "quote", "countdown", "events", "story", "gallery", "rsvp", "gift", "wishes", "closing"]) {
    const loc = p.locator(`#${id}`);
    if (await loc.count()) {
      await loc.first().scrollIntoViewIfNeeded();
      await p.waitForTimeout(150);
      await loc.first().screenshot({ path: path.join(ROOT, "sections", `the-garden-${id}.png`), animations: "disabled" });
    }
  }
  const revealBtn = p.getByRole("button", { name: /Buka Tanda Kasih/i });
  if (await revealBtn.count()) {
    await revealBtn.click();
    await p.waitForTimeout(200);
    await p.locator("#gift").screenshot({ path: path.join(ROOT, "sections", "the-garden-gift-revealed.png"), animations: "disabled" });
  }

  // Measure actual computed WCAG contrast across ALL 28 themes!
  for (const theme of ALL_THEMES) {
    await p.evaluate((t) => {
      document.documentElement.setAttribute("data-theme", t);
      document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", t));
    }, theme);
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
    out.contrastGarden.push({ theme, ...ratios });
  }

  for (const ov of ["burgundy", "champagne"]) {
    await p.evaluate((t) => {
      document.documentElement.setAttribute("data-theme", t);
      document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", t));
    }, ov);
    await p.locator("#events").scrollIntoViewIfNeeded();
    await p.waitForTimeout(100);
    await p.screenshot({ path: path.join(ROOT, "themes", `the-garden-theme-${ov}.png`), animations: "disabled" });
  }

  // Restore forest theme for responsive sweep
  await p.evaluate(() => {
    document.documentElement.setAttribute("data-theme", "forest");
    document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", "forest"));
    window.scrollTo(0, 0);
  });

  // 4. 7-width responsive sweep (reusing loaded page!)
  console.log("[4/6] 7-width responsive sweep");
  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    await p.waitForTimeout(150);
    const m = await p.evaluate(() => {
      const overflowX = document.documentElement.scrollWidth - window.innerWidth;
      const imgs = Array.from(document.querySelectorAll("img"));
      const brokenImgs = imgs.filter((i) => i.naturalWidth === 0).length;
      const smallButtons = Array.from(document.querySelectorAll("button, a")).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.height < 40;
      }).length;
      return { overflowX, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, brokenImgs, imgCount: imgs.length, smallButtons };
    });
    out.responsive.push({ width, ...m });
    if (width === 390) {
      await p.screenshot({ path: path.join(ROOT, "fullpage", "the-garden-fullpage-mobile.png"), fullPage: true, animations: "disabled" });
    }
    if ([320, 768, 1440].includes(width)) {
      await p.screenshot({ path: path.join(ROOT, "responsive", `the-garden-body-${width}.png`), animations: "disabled" });
    }
  }

  // 5. 4-Way Comparison + Heritage pale-theme button contrast
  console.log("[5/6] 4-way comparison");
  await p.setViewportSize({ width: 1280, height: 800 });
  for (const tpl of ["botanical-sage", "the-heritage", "the-magazine", "the-garden"]) {
    await p.goto(`${BASE}/e2e/template-compare?template=${tpl}&screen=cover&mode=published`, { waitUntil: "load" });
    await settle(p, 400);
    await p.screenshot({ path: path.join(ROOT, "compare", `${tpl}-cover.png`), animations: "disabled" });
    if (tpl === "the-heritage") {
      for (const theme of ["ivory", "champagne", "gold", "peach", "amber", "forest", "burgundy"]) {
        await p.evaluate((t) => {
          document.documentElement.setAttribute("data-theme", t);
          document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", t));
        }, theme);
        const ratio = await p.evaluate(new Function(`${contrastHelperSrc}
          const btn = document.querySelector(".hr-btn-primary");
          if (!btn) return null;
          const st = getComputedStyle(btn);
          return { fg: st.color, bg: st.backgroundColor, ratio: contrastRatio(parseRgba(st.color), parseRgba(st.backgroundColor)) };
        `));
        out.contrastHeritageBtn.push({ theme, ...ratio });
      }
    }
    await p.goto(`${BASE}/e2e/template-compare?template=${tpl}&screen=content&mode=published`, { waitUntil: "load" });
    await settle(p, 400);
    await p.screenshot({ path: path.join(ROOT, "compare", `${tpl}-body.png`), animations: "disabled" });
  }

  // 6. Perf telemetry + /templates 10-card gallery
  console.log("[6/6] Perf & /templates gallery");
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(`${BASE}/templates/the-garden`, { waitUntil: "load" });
  await settle(p, 400);
  out.perfGarden = await p.evaluate(() => {
    const res = performance.getEntriesByType("resource").map((r) => ({
      name: r.name.replace(location.origin, ""),
      type: r.initiatorType,
      transferSize: r.transferSize,
      duration: Math.round(r.duration),
    }));
    const nav = performance.getEntriesByType("navigation")[0];
    return {
      totalResources: res.length,
      totalTransferKB: Math.round(res.reduce((a, r) => a + (r.transferSize || 0), 0) / 1024),
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
      fontsLoaded: Array.from(new Set(Array.from(document.fonts || []).filter((f) => f.status === "loaded").map((f) => f.family))),
      gardenAssets: res.filter((r) => r.name.includes("garden-")),
    };
  });

  await p.goto(`${BASE}/templates`, { waitUntil: "load" });
  await settle(p, 450);
  await p.screenshot({ path: path.join(ROOT, "modes", "templates-gallery-10.png"), fullPage: true, animations: "disabled" });

  writeFileSync(path.join(ROOT, "contrast-report.json"), JSON.stringify({ garden: out.contrastGarden, heritageBtn: out.contrastHeritageBtn }, null, 2));
  writeFileSync(path.join(ROOT, "responsive-report.json"), JSON.stringify(out.responsive, null, 2));
  writeFileSync(path.join(ROOT, "perf-report.json"), JSON.stringify({ perfGarden: out.perfGarden, reducedMotionAnimCheck: out.reducedMotionAnimCheck, modesAudio: out.modesAudio, consoleErrors: out.consoleErrors }, null, 2));

  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>The Garden — Visual Comparison Board</title>
<style>body{font-family:system-ui,sans-serif;background:#f4f2ec;color:#1d2a22;padding:32px;max-width:1440px;margin:0 auto}h1,h2{margin:0 0 12px}section{margin:36px 0}
.grid4{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
figure{margin:0;background:#fff;border:1px solid #d7d2c4;padding:10px}figcaption{font-size:12px;font-family:monospace;margin-top:6px;color:#46554b}
img{width:100%;height:auto;display:block;border:1px solid #e6e2d6}</style></head><body>
<h1>KalaNikah — The Garden Creative Pilot &amp; 4-Way Comparison Board</h1>
<p>Dataset identik pada <code>/e2e/template-compare</code> &middot; 28 tema terukur WCAG &middot; 7 viewport responsif</p>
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

  console.log("QA_COMPLETE", JSON.stringify({
    themesTested: out.contrastGarden.length,
    minInkOnPaper: Math.min(...out.contrastGarden.map((c) => c.inkOnPaper ?? 99)),
    minInkSoftOnPaper: Math.min(...out.contrastGarden.map((c) => c.inkSoftOnPaper ?? 99)),
    minMutedOnPaper: Math.min(...out.contrastGarden.map((c) => c.mutedOnPaper ?? 99)),
    minMutedOnAlt: Math.min(...out.contrastGarden.map((c) => c.mutedOnAlt ?? 99)),
    minBtnTextOnAccent: Math.min(...out.contrastGarden.map((c) => c.onAccentOnAccent ?? 99)),
    minAccentTextOnPaper: Math.min(...out.contrastGarden.map((c) => c.accentOnPaper ?? 99)),
    minErrOnCard: Math.min(...out.contrastGarden.map((c) => c.errOnCard ?? 99)),
    heritageBtnRatios: out.contrastHeritageBtn.map((h) => `${h.theme}:${h.ratio}`),
    maxOverflowX: Math.max(...out.responsive.map((r) => r.overflowX)),
    brokenImgsAny: out.responsive.some((r) => r.brokenImgs > 0),
    modesAudio: out.modesAudio,
    reducedMotionAnimCheck: out.reducedMotionAnimCheck,
    fontsLoaded: out.perfGarden.fontsLoaded,
    totalTransferKB: out.perfGarden.totalTransferKB,
    consoleErrors: out.consoleErrors.length,
  }, null, 2));
} finally {
  await browser.close();
}
