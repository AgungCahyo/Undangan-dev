import zlib from "node:zlib";
import { expect, test, type Page } from "@playwright/test";

const ALL_VIEWPORTS = [
  { width: 320, height: 667, isMobile: true },
  { width: 360, height: 740, isMobile: true },
  { width: 375, height: 812, isMobile: true },
  { width: 390, height: 844, isMobile: true },
  { width: 430, height: 932, isMobile: true },
  { width: 768, height: 1024, isMobile: false },
  { width: 1024, height: 768, isMobile: false },
  { width: 1280, height: 800, isMobile: false },
  { width: 1440, height: 900, isMobile: false },
] as const;

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createSolidPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 3;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function attachRuntimeMonitors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const networkFailures: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(String(err));
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && !res.url().includes("favicon.ico")) {
      networkFailures.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    assertClean: (contextLabel: string) => {
      expect(pageErrors, `${contextLabel}: uncaught page errors`).toEqual([]);
      expect(consoleErrors, `${contextLabel}: console errors`).toEqual([]);
      expect(networkFailures, `${contextLabel}: HTTP >= 400 responses`).toEqual([]);
    },
  };
}

async function scrollStepwiseThroughPage(page: Page) {
  const totalHeight = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= totalHeight; y += 350) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    await page.waitForTimeout(140);
  }
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
}

test.describe("Classic Signature — Complete Template E2E", () => {
  test("1. All sections render with Sekar & Damar dynamic data, interactive lightbox/gift/RSVP, loaded images, and clean console/network", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const monitors = attachRuntimeMonitors(page);

    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto("/templates/classic-signature", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-kn-template="classic-signature"]');

    // Cover checks before open
    const cover = page.locator('[data-kn-template-component="signature-opening"]');
    await expect(cover).toBeVisible();
    await expect(cover.getByText(/Sekar/i).first()).toBeVisible();
    await expect(cover.getByText(/Damar/i).first()).toBeVisible();
    await expect(cover.getByText(/12 September 2027/i)).toBeVisible();

    // Open invitation with mouse click on wax seal button
    await page.locator('[data-kn-role="signature-open-btn"]').click();
    await cover.waitFor({ state: "detached", timeout: 8000 });

    // Verify all expected sections exist and contain clean Sekar & Damar data (no stale Laras/Agung leaked data)
    for (const selector of [
      '[data-kn-template-component="signature-couple"]',
      '[data-kn-template-component="signature-quote"]',
      '[data-kn-template-component="signature-events"]',
      '[data-kn-template-component="signature-countdown"]',
      '[data-kn-template-component="signature-image-break"]',
      '[data-kn-template-component="signature-story"]',
      '[data-kn-template-component="signature-gallery"]',
      '[data-kn-template-component="signature-rsvp"]',
      '[data-kn-template-component="signature-wishes"]',
      "#game",
      '[data-kn-template-component="signature-digital-gift"]',
      '[data-kn-template-component="signature-closing"]',
      '[data-kn-template-component="signature-footer"]',
      '[data-kn-template-component="signature-floating-bar"]',
    ]) {
      await expect(page.locator(selector), `Missing ${selector}`).toBeVisible();
    }

    // Dynamic Sekar & Damar content checks
    await expect(page.locator("#couple")).toContainText("Sekarayu");
    await expect(page.locator("#couple")).toContainText("Damar");
    await expect(page.locator("#closing")).toContainText("Sekar & Damar");

    // Gallery lightbox interaction (open -> Next -> Escape close)
    const firstGalleryItem = page
      .locator('[data-kn-template-component="signature-gallery"] button')
      .first();
    await firstGalleryItem.scrollIntoViewIfNeeded();
    await firstGalleryItem.click();
    const lightbox = page.getByRole("dialog", { name: /Photo gallery lightbox/i });
    await expect(lightbox).toBeVisible();
    await lightbox.getByRole("button", { name: /Next/i }).click();
    await expect(lightbox.getByText("02 / 03")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(lightbox).toHaveCount(0);

    // Digital gift reveal & owner tabs use dynamic Sekar / Damar names
    const gift = page.locator("#gift");
    await gift.scrollIntoViewIfNeeded();
    await gift.getByRole("button", { name: /Lihat Rekening/i }).click();
    await expect(gift.getByRole("tab", { name: /Sekar/i })).toBeVisible();
    await expect(gift.getByRole("tab", { name: /Damar/i })).toBeVisible();
    await expect(gift).toContainText("Sekarayu Larasati");
    await gift.getByRole("tab", { name: /Damar/i }).click();
    await expect(gift).toContainText("Damar Kusuma Putra");
    await expect(gift).not.toContainText("Laras Ayu Kirana");
    await gift.getByRole("button", { name: /Sembunyikan/i }).click();

    // RSVP interaction check (validation + attending toggle reveals 1..5 guest counts)
    const rsvp = page.locator("#rsvp");
    await rsvp.scrollIntoViewIfNeeded();
    await rsvp.getByRole("radio", { name: "Hadir", exact: true }).first().click();
    await expect(rsvp.getByRole("radiogroup", { name: "Jumlah tamu" })).toBeVisible();
    await rsvp.getByRole("radio", { name: "3" }).click();

    // Step through entire page so all lazy images decode
    await scrollStepwiseThroughPage(page);

    // Ensure every rendered image is completely loaded
    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img"))
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src") || img.src)
    );
    expect(brokenImages, "Broken images found in Classic Signature").toEqual([]);

    monitors.assertClean("Classic Signature Desktop Full Flow");
  });

  test("2. Cover & all sections are responsive without overflow, overlap, or clipping across all 9 breakpoints (320..1440)", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const monitors = attachRuntimeMonitors(page);

    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/templates/classic-signature", { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[data-kn-template="classic-signature"]');
      await page.waitForTimeout(250);

      // Cover audit
      const coverAudit = await page.evaluate(() => {
        const iw = window.innerWidth;
        const ih = window.innerHeight;
        const header = document.querySelector("header");
        const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
        const monogram = document.querySelector('[data-inv-cover-monogram="true"]');
        const monoTop = monogram ? monogram.getBoundingClientRect().top : headerBottom + 10;
        const openBtn = document.querySelector('[data-kn-role="signature-open-btn"]');
        const btnRect = openBtn?.getBoundingClientRect() ?? null;
        const clipped: string[] = [];

        document
          .querySelectorAll(
            '[data-kn-role="signature-cover-stage"] h1, [data-kn-role="signature-cover-stage"] p, [data-kn-role="signature-open-btn"]'
          )
          .forEach((el) => {
            const st = getComputedStyle(el);
            if (st.display === "none" || st.visibility === "hidden") return;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return;
            if (r.right > iw + 2 || r.left < -2) {
              clipped.push(`${el.tagName}:${Math.round(r.left)}..${Math.round(r.right)}/${iw}`);
            }
          });

        return {
          sw: document.documentElement.scrollWidth,
          iw,
          ih,
          headerBottom: Math.round(headerBottom),
          monoTop: Math.round(monoTop),
          btnTop: btnRect ? Math.round(btnRect.top) : -1,
          btnBottom: btnRect ? Math.round(btnRect.bottom) : -1,
          btnWidth: btnRect ? Math.round(btnRect.width) : 0,
          btnHeight: btnRect ? Math.round(btnRect.height) : 0,
          clipped,
        };
      });

      expect(coverAudit.sw, `Cover overflow at ${vp.width}px`).toBeLessThanOrEqual(
        coverAudit.iw + 1
      );
      expect(
        coverAudit.monoTop,
        `Cover monogram collided with preview header at ${vp.width}px`
      ).toBeGreaterThanOrEqual(coverAudit.headerBottom);
      expect(coverAudit.btnTop, `Open CTA top out of viewport at ${vp.width}px`).toBeGreaterThan(
        coverAudit.headerBottom
      );
      expect(coverAudit.btnBottom, `Open CTA bottom below fold at ${vp.width}px`).toBeLessThanOrEqual(
        coverAudit.ih + 4
      );
      expect(coverAudit.btnWidth).toBeGreaterThanOrEqual(44);
      expect(coverAudit.btnHeight).toBeGreaterThanOrEqual(44);
      expect(coverAudit.clipped, `Cover elements clipped at ${vp.width}px`).toEqual([]);

      // Dismiss cover
      const openBtn = page.locator('[data-kn-role="signature-open-btn"]');
      await openBtn.click();
      await page.locator("[data-inv-cover]").waitFor({ state: "detached", timeout: 8000 });

      // Reveal gift so we also validate revealed tabs/cards at every breakpoint
      const giftReveal = page.locator('#gift button', { hasText: /Lihat Rekening/i });
      await giftReveal.scrollIntoViewIfNeeded();
      await giftReveal.click();

      await page.evaluate(() =>
        window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" })
      );
      await page.waitForTimeout(200);

      const bodyAudit = await page.evaluate(() => {
        const iw = window.innerWidth;
        const root = document.querySelector('[data-kn-template="classic-signature"]');
        const clipped: string[] = [];
        root
          ?.querySelectorAll("section, article, h1, h2, h3, p, button, a")
          .forEach((el) => {
            const st = getComputedStyle(el);
            if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") return;
            if (el.closest(".overflow-x-auto") || el.closest('[aria-hidden="true"]')) return;
            if (st.position === "fixed") return;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return;
            if (r.right > iw + 2 || r.left < -2) {
              clipped.push(
                `${el.tagName}(${(el.textContent || "").trim().slice(0, 24)}):${Math.round(r.left)}..${Math.round(r.right)}/${iw}`
              );
            }
          });

        const mobDivider = root?.querySelector('[data-kn-role="signature-couple-divider-mobile"]');
        const deskDivider = root?.querySelector('[data-kn-role="signature-couple-divider"]');
        const mobDivVisible = mobDivider ? getComputedStyle(mobDivider).display !== "none" : false;
        const deskDivVisible = deskDivider ? getComputedStyle(deskDivider).display !== "none" : false;

        const footerLinks = Array.from(
          document.querySelectorAll('[data-kn-template-component="signature-footer"] p')
        );
        const lastFooterBottom = footerLinks.length
          ? Math.round(footerLinks[footerLinks.length - 1]!.getBoundingClientRect().bottom)
          : 0;
        const fab = document.querySelector(
          '[data-kn-template-component="signature-floating-bar"] [role="toolbar"]'
        );
        const fabRect = fab?.getBoundingClientRect() ?? null;

        return {
          sw: document.documentElement.scrollWidth,
          iw,
          clipped: clipped.slice(0, 6),
          mobDivVisible,
          deskDivVisible,
          lastFooterBottom,
          fabTop: fabRect ? Math.round(fabRect.top) : 9999,
          fabRightOverflow: fabRect ? fabRect.right > iw + 1 : false,
        };
      });

      expect(bodyAudit.sw, `Body overflow at ${vp.width}px`).toBeLessThanOrEqual(bodyAudit.iw + 1);
      expect(bodyAudit.clipped, `Body elements clipped at ${vp.width}px`).toEqual([]);
      expect(bodyAudit.fabRightOverflow, `Floating bar clipped at ${vp.width}px`).toBe(false);
      expect(
        bodyAudit.lastFooterBottom,
        `Footer text overlaps floating bar at ${vp.width}px`
      ).toBeLessThanOrEqual(bodyAudit.fabTop + 2);

      if (vp.width < 768) {
        expect(bodyAudit.mobDivVisible, `Mobile couple divider hidden at ${vp.width}px`).toBe(true);
        expect(bodyAudit.deskDivVisible, `Desktop couple divider visible at ${vp.width}px`).toBe(
          false
        );
      } else {
        expect(bodyAudit.mobDivVisible, `Mobile couple divider shown at ${vp.width}px`).toBe(false);
        expect(bodyAudit.deskDivVisible, `Desktop couple divider hidden at ${vp.width}px`).toBe(
          true
        );
      }
    }

    monitors.assertClean("Classic Signature All 9 Breakpoints");
  });

  test("3. Touch interaction (.tap()) on mobile device opens Wax Seal & iris transition cleanly", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const monitors = attachRuntimeMonitors(page);

    try {
      await page.goto("/templates/classic-signature", { waitUntil: "networkidle" });
      await page.waitForSelector('[data-kn-template="classic-signature"]');

      const sealBtn = page.locator('[data-kn-role="signature-open-btn"]');
      await expect(sealBtn).toBeVisible();
      await sealBtn.tap();

      await page.locator("[data-inv-cover]").waitFor({ state: "detached", timeout: 8000 });
      await expect(page.locator("#couple")).toBeVisible();
      monitors.assertClean("Classic Signature Mobile Touch Tap");
    } finally {
      await context.close();
    }
  });

  test("4. Visual Studio full editing, cover/section variants, long names, varying image aspect ratios, Preview, and Published parity", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const monitors = attachRuntimeMonitors(page);

    const landscapeCover = "/e2e-test-img/landscape-800x200.png";
    const squareBride = "/e2e-test-img/square-400x400.png";
    const tallGroom = "/e2e-test-img/portrait-200x800.png";

    const fixtures: Record<string, Buffer> = {
      [landscapeCover]: createSolidPng(800, 200, 124, 101, 72),
      [squareBride]: createSolidPng(400, 400, 155, 107, 92),
      [tallGroom]: createSolidPng(200, 800, 74, 93, 82),
    };
    await page.route("**/e2e-test-img/*.png", async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const body = fixtures[pathname];
      if (!body) {
        await route.abort();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "image/png",
        body,
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      "/e2e/studio?template=classic-signature&guest=Bapak%20Hendra%20Wijaya%20Suryokusumo",
      { waitUntil: "networkidle" }
    );
    await page.waitForSelector('[data-kn-template="classic-signature"][data-inv-render-mode="editor"]');

    // 1. Open Sampul inspector, verify cover renders inline & edits reflect immediately
    const editorCover = page.locator('[data-inv-cover-editor="true"]');
    await expect(async () => {
      await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
      await expect(editorCover).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10000 });
    await page.getByRole("tab", { name: "Sampul" }).click();
    await expect(editorCover).toBeVisible();

    const inspector = page.locator("aside").last();
    const textInputs = inspector.locator('input[type="text"]');
    await textInputs.nth(0).fill("PERAYAAN PERNIKAHAN ADAT");
    await textInputs.nth(1).fill("Kepada Yang Terhormat Tamu Mulia");
    await textInputs.nth(2).fill("Silakan sentuh segel lilin");

    await expect(editorCover.getByText("PERAYAAN PERNIKAHAN ADAT")).toBeVisible();
    await expect(editorCover.getByText("Kepada Yang Terhormat Tamu Mulia")).toBeVisible();
    await expect(editorCover.getByText("Silakan sentuh segel lilin")).toBeVisible();

    // Cover layout variants: centered -> editorial -> asymmetric
    await page.getByLabel("Tata Letak Sampul").selectOption("centered");
    await expect(editorCover.locator('[data-inv-cover-layout="centered"]')).toBeVisible();
    await page.getByLabel("Tata Letak Sampul").selectOption("editorial");
    await expect(editorCover.locator('[data-inv-cover-layout="editorial"]')).toBeVisible();
    await page.getByLabel("Tata Letak Sampul").selectOption("asymmetric");
    await expect(editorCover.locator('[data-inv-cover-layout="asymmetric"]')).toBeVisible();

    // Pick custom ultra-wide landscape image for cover
    await page.evaluate((url) => {
      (window as unknown as { __knE2eNextMediaUrl?: string }).__knE2eNextMediaUrl = url;
    }, landscapeCover);
    await inspector.getByRole("button", { name: /Ganti Foto Sampul/i }).click();
    await expect(editorCover.locator("img").first()).toHaveAttribute("src", landscapeCover);

    // 2. Switch to Body view and edit Couple with VERY LONG names + square/tall portrait photos
    await page.getByRole("button", { name: /^Isi$/i }).click();
    const coupleSec = page.locator('[data-section-type="couple"]');
    await coupleSec.scrollIntoViewIfNeeded();
    await coupleSec.click();
    await expect(inspector.getByText("Mempelai Wanita")).toBeVisible();

    const coupleInputs = inspector.locator('input[type="text"]');
    // Order: [0] sectionLabel, [1] bride fullName, [2] bride shortName, [3] bride initial, [4] bride ig,
    //        [5] groom fullName, [6] groom shortName, [7] groom initial, [8] groom ig
    await coupleInputs.nth(1).fill("Anastasia Kusumawardhani Putriwijaya Suryaningrat");
    await coupleInputs.nth(2).fill("Anastasia Kusumawardhani");
    await coupleInputs.nth(5).fill("Muhammad Radityaprasetyo Kusumonegoro Wicaksono");
    await coupleInputs.nth(6).fill("Radityaprasetyo");

    const changePhotoButtons = inspector.getByRole("button", { name: /Ganti Foto/i });
    await page.evaluate((url) => {
      (window as unknown as { __knE2eNextMediaUrl?: string }).__knE2eNextMediaUrl = url;
    }, squareBride);
    await changePhotoButtons.nth(0).click();

    await page.evaluate((url) => {
      (window as unknown as { __knE2eNextMediaUrl?: string }).__knE2eNextMediaUrl = url;
    }, tallGroom);
    await changePhotoButtons.nth(1).click();

    // Check couple editorial & portrait layout variants work inside Studio
    const coupleLayoutSelect = inspector.locator("select").first();
    await coupleLayoutSelect.selectOption("editorial");
    await expect(page.locator('[data-kn-variant="editorial"]')).toBeVisible();
    await coupleLayoutSelect.selectOption("portrait");
    await expect(page.locator('[data-kn-variant="portrait"]')).toBeVisible();
    await coupleLayoutSelect.selectOption("side-by-side");

    // 3. Edit Events venue + check timeline/minimal/cards variants
    const eventsSec = page.locator('[data-section-type="events"]');
    await eventsSec.scrollIntoViewIfNeeded();
    await eventsSec.click();
    await inspector.locator("select").first().selectOption("timeline");
    await inspector.locator('input[placeholder="Nama lokasi / gedung"]').first().fill("Gedung Arsip Nasional Jakarta Pusat");
    await expect(page.locator("#events")).toContainText("Gedung Arsip Nasional Jakarta Pusat");

    // 4. Edit Story & Gallery layout variants
    const storySec = page.locator('[data-section-type="story"]');
    await storySec.scrollIntoViewIfNeeded();
    await storySec.click();
    await inspector.locator("select").first().selectOption("timeline");
    const gallerySec = page.locator('[data-section-type="gallery"]');
    await gallerySec.scrollIntoViewIfNeeded();
    await gallerySec.click();
    await inspector.locator("select").first().selectOption("carousel");
    await expect(page.locator('#gallery button[aria-label="Slide foto berikutnya"]')).toBeVisible();
    await inspector.locator("select").first().selectOption("grid");

    // 5. Edit Closing signature heading
    const closingSec = page.locator('[data-section-type="closing"]');
    await closingSec.scrollIntoViewIfNeeded();
    await closingSec.click();
    await inspector.locator('input[type="text"]').nth(1).fill("Anastasia & Radityaprasetyo");
    await expect(page.locator("#closing")).toContainText("Anastasia & Radityaprasetyo");

    // 6. Test Studio Simulated Mobile Viewport with Long Names & Mixed Aspect Ratio Images
    await page.getByRole("button", { name: "Tampilan HP" }).click();
    await page.waitForTimeout(200);
    const simulatedMobile = await page.evaluate(() => {
      const root = document.querySelector('[data-kn-template="classic-signature"]') as HTMLElement;
      const mobDiv = root.querySelector('[data-kn-role="signature-couple-divider-mobile"]');
      return {
        vp: root.getAttribute("data-inv-viewport"),
        overflow: root.scrollWidth > root.clientWidth + 2,
        mobDivVisible: mobDiv ? getComputedStyle(mobDiv).display !== "none" : false,
      };
    });
    expect(simulatedMobile.vp).toBe("mobile");
    expect(simulatedMobile.overflow, "Simulated mobile overflow with long names").toBe(false);
    expect(simulatedMobile.mobDivVisible).toBe(true);

    // 7. Verify Full Preview (renderMode="preview") reflects all edits + guest name + landscape cover + long couple names
    await page.getByRole("button", { name: /Pratinjau Draft Penuh/i }).click();
    await page.waitForSelector('[data-kn-template="classic-signature"][data-inv-render-mode="preview"]');

    const previewCover = page.locator('[data-kn-template-component="signature-opening"]');
    await expect(previewCover).toContainText("PERAYAAN PERNIKAHAN ADAT");
    await expect(previewCover).toContainText("Anastasia Kusumawardhani");
    await expect(previewCover).toContainText("Radityaprasetyo");
    await expect(previewCover).toContainText("Bapak Hendra Wijaya Suryokusumo");
    await expect(previewCover.locator("img").first()).toHaveAttribute("src", landscapeCover);

    // Check Preview on narrow 320px viewport with long names + landscape cover
    await page.setViewportSize({ width: 320, height: 667 });
    await page.waitForTimeout(250);
    const longCoverOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(longCoverOverflow, "Long couple name cover overflowed at 320px").toBe(false);

    // Open preview cover at 320px and verify edited couple photos/names/events/closing render cleanly
    await page.locator('[data-kn-role="signature-open-btn"]').click();
    await previewCover.waitFor({ state: "detached", timeout: 8000 });
    await expect(page.locator("#couple")).toContainText(
      "Anastasia Kusumawardhani Putriwijaya Suryaningrat"
    );
    await expect(page.locator("#events")).toContainText("Gedung Arsip Nasional Jakarta Pusat");
    await expect(page.locator("#closing")).toContainText("Anastasia & Radityaprasetyo");

    const previewImgStats = await page.evaluate(() =>
      Array.from(document.querySelectorAll("#couple img")).map((img) => ({
        src: img.getAttribute("src"),
        complete: (img as HTMLImageElement).complete,
        nw: (img as HTMLImageElement).naturalWidth,
        nh: (img as HTMLImageElement).naturalHeight,
      }))
    );
    expect(previewImgStats[0]).toMatchObject({ src: squareBride, complete: true, nw: 400, nh: 400 });
    expect(previewImgStats[1]).toMatchObject({ src: tallGroom, complete: true, nw: 200, nh: 800 });

    const longBodyOverflow320 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(longBodyOverflow320, "Long name preview body overflowed at 320px").toBe(false);

    // 8. Switch to Published Simulation (renderMode="published" via DocumentInvitationView) and verify 100% parity
    await page.getByTestId("view-published-btn").click();
    await page.waitForSelector(
      '[data-kn-template="classic-signature"][data-inv-render-mode="published"]'
    );

    const publishedCover = page.locator('[data-kn-template-component="signature-opening"]');
    await expect(publishedCover).toContainText("PERAYAAN PERNIKAHAN ADAT");
    await expect(publishedCover).toContainText("Anastasia Kusumawardhani");
    await expect(publishedCover).toContainText("Radityaprasetyo");
    await expect(publishedCover).toContainText("Bapak Hendra Wijaya Suryokusumo");
    await expect(publishedCover.locator("img").first()).toHaveAttribute("src", landscapeCover);

    await page.locator('[data-kn-role="signature-open-btn"]').click();
    await publishedCover.waitFor({ state: "detached", timeout: 8000 });

    await expect(page.locator("#couple")).toContainText(
      "Anastasia Kusumawardhani Putriwijaya Suryaningrat"
    );
    await expect(page.locator("#couple")).toContainText(
      "Muhammad Radityaprasetyo Kusumonegoro Wicaksono"
    );
    await expect(page.locator("#events")).toContainText("Gedung Arsip Nasional Jakarta Pusat");
    await expect(page.locator("#closing")).toContainText("Anastasia & Radityaprasetyo");

    const pubBodyOverflow320 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(pubBodyOverflow320, "Published body overflowed at 320px").toBe(false);

    monitors.assertClean("Classic Signature Studio + Preview + Published Parity");
  });
});
