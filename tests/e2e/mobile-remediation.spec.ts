import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const OUT_DIR = path.resolve(process.cwd(), "remediation-shots");
fs.mkdirSync(OUT_DIR, { recursive: true });

const TEMPLATES = [
  "botanical-sage",
  "editorial-gold",
  "minimal-ivory",
  "rose-terracotta",
  "coastal-navy",
  "classic-burgundy",
  "classic-signature",
] as const;

const WIDTHS = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
] as const;

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const scrollW = Math.max(doc.scrollWidth, body.scrollWidth);
    const innerW = window.innerWidth;
    const offenders: string[] = [];
    if (scrollW > innerW + 1) {
      for (const el of Array.from(document.querySelectorAll("*"))) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > innerW + 2 || r.left < -2) {
          const style = getComputedStyle(el);
          if (style.position === "fixed" || r.width < 1) continue;
          const tag = el.tagName.toLowerCase();
          const role = el.getAttribute("data-kn-role") || el.getAttribute("data-kn-template-component") || "";
          offenders.push(`${tag}${role ? `[${role}]` : ""}(l:${Math.round(r.left)},r:${Math.round(r.right)})`);
          if (offenders.length >= 6) break;
        }
      }
    }
    return { scrollW, innerW, offenders };
  });
  expect(
    result.scrollW,
    `Horizontal overflow in ${contextLabel}: scrollWidth=${result.scrollW} > innerWidth=${result.innerW} offenders=${result.offenders.join(", ")}`
  ).toBeLessThanOrEqual(result.innerW + 1);
}

async function assertFloatingNoCollision(page: Page, label: string) {
  const check = await page.evaluate(() => {
    const bar = document.querySelector('[data-kn-template-component$="-floating-bar"] [role="toolbar"]');
    const widget = document.querySelector('[data-kn-template-component$="-music-widget"]');
    const lyrics = document.querySelector('[data-kn-lyrics-mobile], aside[aria-label*="lirik" i]');
    const boxes: Array<{ name: string; r: DOMRect }> = [];
    for (const [name, el] of [
      ["bar", bar],
      ["widget", widget],
      ["lyrics", lyrics],
    ] as const) {
      if (!el) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) boxes.push({ name, r });
    }
    const collisions: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i].r;
        const b = boxes[j].r;
        const overlap = a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        if (overlap) collisions.push(`${boxes[i].name}<->${boxes[j].name}`);
      }
    }
    const outOfBounds = boxes
      .filter((x) => x.r.left < -1 || x.r.right > window.innerWidth + 1)
      .map((x) => `${x.name}(l:${Math.round(x.r.left)},r:${Math.round(x.r.right)})`);
    return { collisions, outOfBounds };
  });
  expect(check.collisions, `Floating collision in ${label}: ${check.collisions.join(", ")}`).toEqual([]);
  expect(check.outOfBounds, `Floating out of bounds in ${label}: ${check.outOfBounds.join(", ")}`).toEqual([]);
}

test.describe.configure({ mode: "serial" });

for (const slug of TEMPLATES) {
  test(`template ${slug} responsive audit`, async ({ page }) => {
    test.setTimeout(60_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`console.error: ${msg.text()}`);
    });

    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`/templates/${slug}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-inv-cover]", { timeout: 20_000 });
    await page.waitForTimeout(450);

    // Single-row preview header check at 320px
    const headerHeight = await page.evaluate(() => {
      const h = document.querySelector("header");
      return h ? Math.round(h.getBoundingClientRect().height) : 0;
    });
    expect(headerHeight, `${slug} preview header height at 320px`).toBeLessThanOrEqual(64);

    // Cover overflow & CTA check across 320px
    await assertNoHorizontalOverflow(page, `${slug} cover 320x568`);
    const coverBtn = page.locator('[data-inv-cover] button[aria-label*="Buka" i]').first();
    await expect(coverBtn).toBeVisible();
    const coverCheck320 = await page.evaluate(() => {
      const cover = document.querySelector("[data-inv-cover]");
      const btn = document.querySelector('[data-inv-cover] button[aria-label*="Buka" i]');
      const title = document.querySelector("[data-inv-cover] h1");
      const cr = cover?.getBoundingClientRect();
      const br = btn?.getBoundingClientRect();
      const tr = title?.getBoundingClientRect();
      return {
        btnInX: br ? br.left >= -1 && br.right <= window.innerWidth + 1 : false,
        btnBottom: br ? Math.round(br.bottom) : -1,
        btnTop: br ? Math.round(br.top) : -1,
        titleInX: tr ? tr.left >= -1 && tr.right <= window.innerWidth + 1 : false,
        titleTop: tr ? Math.round(tr.top) : -1,
        coverScrollH: cover ? Math.round(cover.scrollHeight) : 0,
        coverClientH: cover ? Math.round(cover.clientHeight) : 0,
        headerH: Math.round(document.querySelector("header")?.getBoundingClientRect().height ?? 0),
        coverW: cr ? Math.round(cr.width) : 0,
      };
    });
    expect(coverCheck320.btnInX, `${slug} cover CTA X bounds at 320`).toBe(true);
    expect(coverCheck320.titleInX, `${slug} cover title X bounds at 320`).toBe(true);
    await page.screenshot({ path: path.join(OUT_DIR, `${slug}-cover-320.png`) });

    // Capture cover at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await assertNoHorizontalOverflow(page, `${slug} cover 390x844`);
    await page.screenshot({ path: path.join(OUT_DIR, `${slug}-cover-390.png`) });

    // Open invitation
    await coverBtn.click();
    await page.waitForSelector("[data-inv-cover]", { state: "detached", timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(600);

    // Multi-viewport overflow & floating collision checks
    for (const vp of WIDTHS) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(160);
      await assertNoHorizontalOverflow(page, `${slug} body ${vp.width}x${vp.height}`);
      await assertFloatingNoCollision(page, `${slug} ${vp.width}x${vp.height}`);

      if (vp.width === 390) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(200);
        await page.screenshot({ path: path.join(OUT_DIR, `${slug}-body-390.png`) });
      }
      if (vp.width === 768) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(OUT_DIR, `${slug}-body-768.png`) });
      }
      if (vp.width === 1440) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(OUT_DIR, `${slug}-body-1440.png`) });
      }
    }

    // Component-level deep checks at 320x568
    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForTimeout(200);

    // RSVP radio & validation overflow check at 320px
    const rsvp = page.locator("#rsvp");
    if ((await rsvp.count()) > 0) {
      await rsvp.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await rsvp.locator('button[type="submit"]').click();
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `${slug} RSVP validation 320x568`);
      await page.screenshot({ path: path.join(OUT_DIR, `${slug}-rsvp-320.png`) });
    }

    // DigitalGift reveal overflow check at 320px
    const gift = page.locator("#gift");
    if ((await gift.count()) > 0) {
      await gift.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      const revealBtn = gift.locator("button", { hasText: /Lihat Rekening|Buka Tanda Kasih/i }).first();
      if ((await revealBtn.count()) > 0) {
        await revealBtn.click();
        await page.waitForTimeout(300);
      }
      await assertNoHorizontalOverflow(page, `${slug} DigitalGift revealed 320x568`);
      await page.screenshot({ path: path.join(OUT_DIR, `${slug}-gift-320.png`) });
    }

    // Gallery lightbox check at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    const gallery = page.locator("#gallery");
    if ((await gallery.count()) > 0) {
      await gallery.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const firstPhotoBtn = gallery.locator("button").first();
      if ((await firstPhotoBtn.count()) > 0) {
        await firstPhotoBtn.click();
        await page.waitForTimeout(250);
        const closeBtn = page.locator('button[aria-label*="Tutup" i]').last();
        if ((await closeBtn.count()) > 0 && (await closeBtn.isVisible())) {
          const r = await closeBtn.boundingBox();
          expect(r && r.x >= 0 && r.x + r.width <= 391 && r.y >= 0, `${slug} lightbox close bounds`).toBe(true);
          if (slug === "botanical-sage") {
            await page.screenshot({ path: path.join(OUT_DIR, `${slug}-lightbox-390.png`) });
          }
          await closeBtn.click();
          await page.waitForTimeout(150);
        }
      }
    }

    // CatchTheLove idle overlay check at 320x568 (capture on first template)
    await page.setViewportSize({ width: 320, height: 568 });
    const game = page.locator("#game, canvas").first();
    if ((await game.count()) > 0) {
      await game.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await assertNoHorizontalOverflow(page, `${slug} CatchTheLove 320x568`);
      if (slug === "botanical-sage") {
        await page.screenshot({ path: path.join(OUT_DIR, `${slug}-game-320.png`) });
      }
    }

    console.log(
      `[OK] ${slug}: headerH=${headerHeight} cover320(titleTop=${coverCheck320.titleTop},btnBottom=${coverCheck320.btnBottom},scrollH=${coverCheck320.coverScrollH}/${coverCheck320.coverClientH}) consoleErrors=${consoleErrors.length}`
    );
    const pageErrors = consoleErrors.filter((e) => e.startsWith("pageerror:"));
    const assetOrOtherErrors = consoleErrors.filter(
      (e) =>
        !e.startsWith("pageerror:") &&
        !e.includes("favicon") &&
        !e.includes("ERR_FAILED")
    );
    expect(pageErrors, `${slug} uncaught page errors`).toEqual([]);
    if (assetOrOtherErrors.length > 0) {
      console.warn(`[WARN] ${slug} non-fatal console errors (${assetOrOtherErrors.length}):`, assetOrOtherErrors[0]);
    }
  });
}

test("published invitation route /i/nadia-dimas mobile check", async ({ page }) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/i/nadia-dimas", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-inv-cover]", { timeout: 20_000 });
  await page.waitForTimeout(400);
  await assertNoHorizontalOverflow(page, "published 320x568 cover");
  await page.screenshot({ path: path.join(OUT_DIR, "published-cover-320.png") });

  const coverBtn = page.locator('[data-inv-cover] button[aria-label*="Buka" i]').first();
  await coverBtn.click();
  await page.waitForSelector("[data-inv-cover]", { state: "detached", timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(500);
  await assertNoHorizontalOverflow(page, "published 320x568 body");
  await assertFloatingNoCollision(page, "published 320x568");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT_DIR, "published-body-390.png") });
});

test("visual studio mobile viewport simulation", async ({ page }) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/e2e/studio", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  const mobileToggle = page.locator('button[aria-label="Tampilan HP"], button[aria-label*="HP" i]').first();
  await expect(mobileToggle, "Visual Studio HP viewport toggle button").toBeVisible({ timeout: 10_000 });
  await mobileToggle.click();
  await page.waitForTimeout(450);

  const hasMobileFrame = await page.locator('[data-inv-viewport="mobile"]').count();
  expect(hasMobileFrame, "Visual Studio mobile frame should render data-inv-viewport=mobile").toBeGreaterThan(0);

  const frameBox = await page.locator('[data-inv-viewport="mobile"]').first().boundingBox();
  console.log("[STUDIO] mobile frame:", frameBox);
  await page.screenshot({ path: path.join(OUT_DIR, "studio-mobile.png") });

  // Switch back to desktop and verify state preserved
  const desktopToggle = page.locator('button[aria-label="Tampilan Desktop"]').first();
  await expect(desktopToggle).toBeVisible();
  await desktopToggle.click();
  await page.waitForTimeout(350);
  expect(await page.locator('[data-inv-viewport="desktop"]').count()).toBeGreaterThan(0);
});
