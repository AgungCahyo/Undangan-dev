import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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

const THEME_VARS = [
  "--background", "--foreground", "--bg-primary", "--bg-secondary", "--bg-elevated",
  "--text-primary", "--text-secondary", "--text-tertiary", "--muted",
  "--accent", "--accent-muted", "--border", "--border-subtle", "--overlay",
];

async function scrollAndDecodeAll(page) {
  await page.evaluate(async () => {
    const step = Math.max(400, Math.floor(window.innerHeight * 0.7));
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((r) => setTimeout(r, 150));

    // Force eager loading on all remaining lazy images and await decode
    const imgs = Array.from(document.querySelectorAll("img"));
    imgs.forEach((img) => {
      if (img.loading === "lazy") img.loading = "eager";
    });
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            const t = setTimeout(res, 4000);
            img.addEventListener("load", () => { clearTimeout(t); res(); }, { once: true });
            img.addEventListener("error", () => { clearTimeout(t); res(); }, { once: true });
          });
        }
        if (typeof img.decode === "function") {
          try { await Promise.race([img.decode(), new Promise((r) => setTimeout(r, 2500))]); } catch { /* ignore */ }
        }
      })
    );
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 120));
    document.querySelectorAll("nextjs-portal,[data-next-badge-root],#__next-build-watcher").forEach((el) => el.remove());
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]);
    }
  });
}

const sampleContrastFnSrc = `
const canvas = document.createElement("canvas");
canvas.width = 1;
canvas.height = 1;
const ctx2d = canvas.getContext("2d");
function sampleCssColor(value, prop = "backgroundColor", host) {
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style[prop] = value;
  (host || document.body).appendChild(probe);
  const comp = getComputedStyle(probe)[prop];
  probe.remove();
  ctx2d.clearRect(0, 0, 1, 1);
  ctx2d.fillStyle = "#000000";
  ctx2d.fillStyle = comp;
  ctx2d.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx2d.getImageData(0, 0, 1, 1).data;
  const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  return { r, g, b, hex };
}
function lum({ r, g, b }) {
  const ch = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
function ratio(c1, c2) {
  const l1 = lum(c1), l2 = lum(c2);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}
`;

async function applyRealTheme(page, theme, vars) {
  await page.evaluate(({ t, varNames }) => {
    document.documentElement.setAttribute("data-theme", t);
    const rootStyle = getComputedStyle(document.documentElement);
    const target = document.querySelector("[data-kn-template]");
    if (!target) return;
    target.setAttribute("data-theme", t);
    for (const v of varNames) {
      const val = rootStyle.getPropertyValue(v).trim();
      if (val) target.style.setProperty(v, val);
    }
  }, { t: theme, varNames: vars });
}

const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  headless: true,
  args: ["--no-sandbox"],
});

const report = {
  generatedAt: new Date().toISOString(),
  contrastGarden: [],
  contrastHeritageBtn: [],
  hiddenRevealsReduced: 0,
  hiddenRevealsNormal: 0,
  imageCheck: null,
  longGuestOverflow: null,
  consoleErrors: [],
};

try {
  // Context 1: Reduced Motion verification & captures
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => report.consoleErrors.push(e.message));

  // Fixed 320px cover + long guest name check
  console.log("[1/5] Cover 320px & long guest edge check");
  await p.setViewportSize({ width: 320, height: 640 });
  await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=cover&mode=published`, { waitUntil: "load" });
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll("nextjs-portal,[data-next-badge-root],#__next-build-watcher").forEach((el) => el.remove()));
  await p.screenshot({ path: path.join(ROOT, "covers", "the-garden-cover-320.png"), animations: "disabled" });

  await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=cover&mode=published&guest=${encodeURIComponent("Prof. Dr. Raden Bagus Suryadipura Wicaksono & Keluarga Besar")}`, { waitUntil: "load" });
  await p.waitForTimeout(450);
  await p.evaluate(() => document.querySelectorAll("nextjs-portal,[data-next-badge-root],#__next-build-watcher").forEach((el) => el.remove()));
  report.longGuestOverflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await p.screenshot({ path: path.join(ROOT, "covers", "the-garden-cover-long-guest-320.png"), animations: "disabled" });

  // Body content: scroll, decode all lazy images, confirm ZERO hidden reveals
  console.log("[2/5] Body sections, lazy images & reveal check (reducedMotion)");
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=content&mode=published`, { waitUntil: "load" });
  await p.waitForTimeout(600);
  await scrollAndDecodeAll(p);

  const check = await p.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute("src"));
    const hiddenReveals = Array.from(document.querySelectorAll("[data-kn-reveal]")).filter((el) => Number(getComputedStyle(el).opacity) < 0.99).length;
    const sampleCoupleOp = Array.from(document.querySelectorAll("#couple figure, #events .gd-specimen-card, #story .gd-specimen-card")).map((el) => {
      let cur = el, min = 1;
      while (cur) { min = Math.min(min, Number(getComputedStyle(cur).opacity || 1)); cur = cur.parentElement; }
      return min;
    });
    return {
      totalImgs: imgs.length,
      brokenCount: broken.length,
      broken,
      hiddenReveals,
      minCardAncestorOpacity: sampleCoupleOp.length ? Math.min(...sampleCoupleOp) : null,
      cardCount: sampleCoupleOp.length,
    };
  });
  report.hiddenRevealsReduced = check.hiddenReveals;
  report.imageCheck = check;
  console.log("Image/Reveal Check (reduced):", JSON.stringify(check));

  await p.screenshot({ path: path.join(ROOT, "fullpage", "the-garden-fullpage-desktop.png"), fullPage: true, animations: "disabled" });

  for (const sel of [
    { id: "couple", out: "the-garden-couple.png" },
    { id: "events", out: "the-garden-events.png" },
    { id: "story", out: "the-garden-story.png" },
    { id: "closing", out: "the-garden-closing.png" },
  ]) {
    const loc = p.locator(`#${sel.id}`);
    await loc.scrollIntoViewIfNeeded();
    await p.waitForTimeout(150);
    await loc.screenshot({ path: path.join(ROOT, "sections", sel.out), animations: "disabled" });
  }
  const imgBreak = p.locator('[data-kn-template-component="garden-image-break"]');
  if (await imgBreak.count()) {
    await imgBreak.scrollIntoViewIfNeeded();
    await p.waitForTimeout(150);
    await imgBreak.screenshot({ path: path.join(ROOT, "sections", "the-garden-image-break.png"), animations: "disabled" });
  }

  // Real 28-Theme Contrast measurement for The Garden
  console.log("[3/5] TRUE 28-theme WCAG contrast measurement (The Garden)");
  for (const theme of ALL_THEMES) {
    await applyRealTheme(p, theme, THEME_VARS);
    await p.waitForTimeout(25);
    const ratios = await p.evaluate(new Function(`${sampleContrastFnSrc}
      const host = document.querySelector(".kn-tpl-the-garden");
      const rawAccent = getComputedStyle(host).getPropertyValue("--accent").trim();
      const paper = sampleCssColor("var(--gd-paper)", "backgroundColor", host);
      const paperAlt = sampleCssColor("var(--gd-paper-alt)", "backgroundColor", host);
      const card = sampleCssColor("var(--gd-card)", "backgroundColor", host);
      const ink = sampleCssColor("var(--gd-ink)", "color", host);
      const inkSoft = sampleCssColor("var(--gd-ink-soft)", "color", host);
      const muted = sampleCssColor("var(--gd-muted)", "color", host);
      const accent = sampleCssColor("var(--gd-accent)", "backgroundColor", host);
      const onAccent = sampleCssColor("var(--gd-on-accent)", "color", host);
      const err = sampleCssColor("var(--gd-error)", "color", host);
      return {
        rawAccent,
        accentHex: accent.hex,
        paperHex: paper.hex,
        inkOnPaper: ratio(ink, paper),
        inkSoftOnPaper: ratio(inkSoft, paper),
        mutedOnPaper: ratio(muted, paper),
        mutedOnAlt: ratio(muted, paperAlt),
        onAccentOnAccent: ratio(onAccent, accent),
        accentOnPaper: ratio(accent, paper),
        errOnCard: ratio(err, card),
      };
    `));
    report.contrastGarden.push({ theme, ...ratios });
  }

  // Real theme screenshots (burgundy & champagne)
  for (const ov of ["burgundy", "champagne"]) {
    await applyRealTheme(p, ov, THEME_VARS);
    await p.locator("#events").scrollIntoViewIfNeeded();
    await p.waitForTimeout(120);
    await p.screenshot({ path: path.join(ROOT, "themes", `the-garden-theme-${ov}.png`), animations: "disabled" });
  }

  // Restore forest & capture crisp mobile fullpage
  await applyRealTheme(p, "forest", THEME_VARS);
  await p.setViewportSize({ width: 390, height: 844 });
  await scrollAndDecodeAll(p);
  await p.screenshot({ path: path.join(ROOT, "fullpage", "the-garden-fullpage-mobile.png"), fullPage: true, animations: "disabled" });

  // Refresh the-garden compare body shot
  await p.setViewportSize({ width: 1280, height: 800 });
  await scrollAndDecodeAll(p);
  await p.screenshot({ path: path.join(ROOT, "compare", "the-garden-body.png"), animations: "disabled" });

  // Real Heritage button contrast check on pale/dark themes
  console.log("[4/5] Real Heritage primary button contrast across 7 themes");
  await p.goto(`${BASE}/e2e/template-compare?template=the-heritage&screen=cover&mode=published`, { waitUntil: "load" });
  await p.waitForTimeout(500);
  for (const theme of ["ivory", "champagne", "gold", "peach", "amber", "forest", "burgundy"]) {
    await applyRealTheme(p, theme, THEME_VARS);
    await p.waitForTimeout(30);
    const res = await p.evaluate(new Function(`${sampleContrastFnSrc}
      const btn = document.querySelector(".hr-btn-primary");
      if (!btn) return null;
      const host = document.querySelector("[data-kn-template]") || document.body;
      const st = getComputedStyle(btn);
      const fg = sampleCssColor(st.color, "color", host);
      const bg = sampleCssColor(st.backgroundColor, "backgroundColor", host);
      return { rawAccent: getComputedStyle(host).getPropertyValue("--accent").trim(), fg: fg.hex, bg: bg.hex, ratio: ratio(fg, bg) };
    `));
    report.contrastHeritageBtn.push({ theme, ...res });
  }
  await ctx.close();

  // Context 2: Normal motion progressive scroll check
  console.log("[5/5] Normal motion progressive scroll-reveal check");
  const ctxNorm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  const pn = await ctxNorm.newPage();
  await pn.goto(`${BASE}/e2e/template-compare?template=the-garden&screen=content&mode=published`, { waitUntil: "load" });
  await pn.waitForTimeout(400);
  await pn.evaluate(async () => {
    const step = 450;
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 140));
    }
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((r) => setTimeout(r, 1150)); // wait past 0.98s garden duration
  });
  report.hiddenRevealsNormal = await pn.evaluate(() =>
    Array.from(document.querySelectorAll("[data-kn-reveal]")).filter((el) => Number(getComputedStyle(el).opacity) < 0.95).length
  );
  await ctxNorm.close();

  // Persist updated JSON reports
  writeFileSync(path.join(ROOT, "contrast-report.json"), JSON.stringify({
    measuredMethod: "1x1 canvas pixel sampling with inline [data-kn-template] CSS variable override per theme",
    garden: report.contrastGarden,
    heritageBtn: report.contrastHeritageBtn,
  }, null, 2));

  const existingPerf = JSON.parse(readFileSync(path.join(ROOT, "perf-report.json"), "utf8"));
  existingPerf.imageCheck = report.imageCheck;
  existingPerf.hiddenRevealsReduced = report.hiddenRevealsReduced;
  existingPerf.hiddenRevealsNormal = report.hiddenRevealsNormal;
  existingPerf.longGuestOverflow320 = report.longGuestOverflow;
  existingPerf.recheckErrors = report.consoleErrors;
  writeFileSync(path.join(ROOT, "perf-report.json"), JSON.stringify(existingPerf, null, 2));

  const uniqueAccents = new Set(report.contrastGarden.map((c) => c.rawAccent)).size;
  const minStats = {
    themesTested: report.contrastGarden.length,
    uniqueThemeAccents: uniqueAccents,
    minInkOnPaper: Math.min(...report.contrastGarden.map((c) => c.inkOnPaper)),
    minInkSoftOnPaper: Math.min(...report.contrastGarden.map((c) => c.inkSoftOnPaper)),
    minMutedOnPaper: Math.min(...report.contrastGarden.map((c) => c.mutedOnPaper)),
    minMutedOnAlt: Math.min(...report.contrastGarden.map((c) => c.mutedOnAlt)),
    minBtnTextOnAccent: Math.min(...report.contrastGarden.map((c) => c.onAccentOnAccent)),
    minAccentTextOnPaper: Math.min(...report.contrastGarden.map((c) => c.accentOnPaper)),
    minErrOnCard: Math.min(...report.contrastGarden.map((c) => c.errOnCard)),
    heritageBtn: report.contrastHeritageBtn.map((h) => `${h.theme}:${h.ratio}(${h.bg})`),
    hiddenRevealsReduced: report.hiddenRevealsReduced,
    hiddenRevealsNormal: report.hiddenRevealsNormal,
    totalImgs: report.imageCheck.totalImgs,
    brokenImgs: report.imageCheck.brokenCount,
    longGuestOverflow320: report.longGuestOverflow,
    consoleErrors: report.consoleErrors.length,
  };
  console.log("RECHECK_DONE", JSON.stringify(minStats, null, 2));
} finally {
  await browser.close();
}
