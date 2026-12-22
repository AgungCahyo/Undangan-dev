import { test, expect, type Page } from "@playwright/test";

async function installAudioTelemetry(page: Page) {
  await page.addInitScript(() => {
    const win = window as unknown as {
      __audioEvents?: Array<{
        type: "play" | "pause";
        src: string;
        at: number;
      }>;
      __activeAudioSet?: Set<HTMLMediaElement>;
      __maxConcurrentAudio?: number;
    };
    win.__audioEvents = [];
    win.__activeAudioSet = new Set();
    win.__maxConcurrentAudio = 0;

    const origPlay = HTMLMediaElement.prototype.play;
    const origPause = HTMLMediaElement.prototype.pause;

    HTMLMediaElement.prototype.play = function patchedPlay(this: HTMLMediaElement) {
      const src = this.currentSrc || this.getAttribute("src") || "";
      win.__audioEvents!.push({ type: "play", src, at: Date.now() });
      win.__activeAudioSet!.add(this);
      if (win.__activeAudioSet!.size > (win.__maxConcurrentAudio ?? 0)) {
        win.__maxConcurrentAudio = win.__activeAudioSet!.size;
      }
      return origPlay.apply(this).catch(() => undefined);
    };

    HTMLMediaElement.prototype.pause = function patchedPause(this: HTMLMediaElement) {
      const src = this.currentSrc || this.getAttribute("src") || "";
      win.__audioEvents!.push({ type: "pause", src, at: Date.now() });
      win.__activeAudioSet!.delete(this);
      return origPause.apply(this);
    };
  });
}

async function getAudioTelemetry(page: Page) {
  return page.evaluate(() => {
    const win = window as unknown as {
      __audioEvents?: Array<{ type: "play" | "pause"; src: string; at: number }>;
      __activeAudioSet?: Set<HTMLMediaElement>;
      __maxConcurrentAudio?: number;
    };
    return {
      events: win.__audioEvents ?? [],
      activeCount: win.__activeAudioSet?.size ?? 0,
      maxConcurrent: win.__maxConcurrentAudio ?? 0,
      domAudioCount: document.querySelectorAll("audio").length,
    };
  });
}

test.describe("Visual Studio Editor vs Preview vs Published Modes", () => {
  test.use({ viewport: { width: 1366, height: 860 } });

  test("1-4 & 9: editor never autoplays music, manual preview works cleanly with zero duplicate audio, and leaving stops playback", async ({
    page,
  }) => {
    await installAudioTelemetry(page);
    await page.goto("/e2e/studio");
    await page.waitForSelector('[data-inv-render-mode="editor"]');

    // Wait briefly to guarantee no delayed autoplay fires on open
    await page.waitForTimeout(350);
    let telemetry = await getAudioTelemetry(page);
    expect(telemetry.events.filter((e) => e.type === "play")).toHaveLength(0);
    expect(telemetry.domAudioCount).toBe(0);
    expect(telemetry.activeCount).toBe(0);

    // Open Music panel and select another library song -> still zero autoplay!
    await page.getByRole("button", { name: "Musik" }).first().click();
    await expect(page.getByTestId("music-preview-toggle")).toBeVisible();

    const useButtons = page.getByRole("button", { name: /^Gunakan Musik$/i });
    if ((await useButtons.count()) > 0) {
      await useButtons.first().click();
      await page.waitForTimeout(150);
    }
    telemetry = await getAudioTelemetry(page);
    expect(telemetry.events.filter((e) => e.type === "play")).toHaveLength(0);

    // Switch templates -> zero autoplay!
    await page.getByRole("button", { name: "Tema", exact: true }).click();
    await page.getByRole("button", { name: /Coastal Navy/i }).click();
    await page.getByRole("button", { name: /Classic Burgundy/i }).click();
    await page.waitForTimeout(150);
    telemetry = await getAudioTelemetry(page);
    expect(telemetry.events.filter((e) => e.type === "play")).toHaveLength(0);

    // Go back to Musik and explicitly click Play preview control
    await page.getByRole("button", { name: "Musik" }).first().click();
    const previewToggle = page.getByTestId("music-preview-toggle");
    await previewToggle.click();
    await page.waitForTimeout(150);

    telemetry = await getAudioTelemetry(page);
    expect(telemetry.events.filter((e) => e.type === "play")).toHaveLength(1);
    expect(telemetry.activeCount).toBe(1);
    expect(telemetry.maxConcurrent).toBe(1);

    // Triggering another track sample button preempts the previous sample (no overlap)
    const sampleButtons = page.getByRole("button", { name: /^Dengar /i });
    if ((await sampleButtons.count()) > 0) {
      await sampleButtons.first().click();
      await page.waitForTimeout(150);
      telemetry = await getAudioTelemetry(page);
      expect(telemetry.maxConcurrent).toBe(1);
      expect(telemetry.activeCount).toBe(1);
    }

    // Leaving music panel stops preview playback cleanly
    await page.getByRole("button", { name: "Sampul" }).nth(1).click();
    await page.waitForTimeout(150);
    telemetry = await getAudioTelemetry(page);
    expect(telemetry.activeCount).toBe(0);

    // Also verify switching to Preview while sample is playing stops the sample cleanly
    await page.getByRole("button", { name: "Musik" }).first().click();
    await page.getByTestId("music-preview-toggle").click();
    await page.waitForTimeout(100);
    expect((await getAudioTelemetry(page)).activeCount).toBe(1);

    await page.getByRole("button", { name: /Pratinjau Draft Penuh/i }).click();
    await page.waitForSelector('[data-inv-render-mode="preview"]');
    await page.waitForTimeout(150);
    // Switching out of editor stopped editor sample; preview waits for user to open cover
    telemetry = await getAudioTelemetry(page);
    expect(telemetry.activeCount).toBe(0);

    // Closing Preview stops any started audio when returning to Editor
    await page.locator("[data-inv-cover] button").click();
    await page.waitForTimeout(200);
    await page.getByTestId("exit-preview-btn").click();
    await page.waitForSelector('[data-inv-render-mode="editor"]');
    await page.waitForTimeout(150);
    telemetry = await getAudioTelemetry(page);
    expect(telemetry.activeCount).toBe(0);
    expect(telemetry.domAudioCount).toBe(0);
  });

  test("4 & 5 & 8: cover renders inline non-blocking in editor, stays editable via Structure/Properties, across all 7 templates", async ({
    page,
  }) => {
    await installAudioTelemetry(page);
    await page.goto("/e2e/studio", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-inv-render-mode="editor"]');

    // Select Sampul via Structure panel ("Sampul, Tema & Global")
    const editorCover = page.locator('[data-inv-cover-editor="true"]');
    await expect(async () => {
      await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
      await expect(editorCover).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10000 });

    const coverPosition = await editorCover.evaluate((el) => {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return { position: style.position, width: rect.width, height: rect.height };
    });
    expect(coverPosition.position).not.toBe("fixed");
    expect(coverPosition.height).toBeGreaterThan(400);

    // Toolbar & Structure remain unblocked and interactive while cover is displayed
    await expect(page.getByRole("button", { name: /^Isi$/i })).toBeEnabled();
    await page.getByRole("button", { name: /Isi/i }).first().click();
    await expect(editorCover).toHaveCount(0);

    // Switch back to Cover via top toolbar "Sampul" button
    await page.getByRole("button", { name: /^Sampul$/i }).first().click();
    await expect(editorCover).toBeVisible();

    // Clicking the cover wax seal / button selects Cover in editor instead of dismissing or playing music
    await editorCover.locator("button").click();
    await expect(editorCover).toBeVisible();
    expect((await getAudioTelemetry(page)).events.filter((e) => e.type === "play")).toHaveLength(0);

    // Edit Cover label, layout, and monogram via Properties
    await page.getByLabel("Tata Letak Sampul").selectOption("centered");
    await expect(page.locator('[data-inv-cover-layout="centered"]')).toBeVisible();

    const labelInput = page.locator('aside').last().locator('input[type="text"]').first();
    await labelInput.fill("UNDANGAN SAKRAL");
    await expect(editorCover.getByText("UNDANGAN SAKRAL")).toBeVisible();

    const monogramCheckbox = page.getByLabel("Monogram Pasangan");
    await monogramCheckbox.uncheck();
    await expect(page.locator('[data-inv-cover-monogram="true"]')).toHaveCount(0);

    // Switch across all 7 templates and verify each renders editor mode + inline cover
    const templateButtons = [
      /Editorial Gold/i,
      /Botanical Sage/i,
      /Minimal Ivory/i,
      /Rose Gold/i,
      /Coastal Navy/i,
      /Classic Burgundy/i,
      /Classic Signature/i,
    ];
    await page.getByRole("button", { name: "Tema", exact: true }).click();
    for (const labelRegex of templateButtons) {
      await page.getByRole("button", { name: labelRegex }).first().click();
      await expect(page.locator('[data-inv-render-mode="editor"]').first()).toBeVisible();
      await expect(page.locator('[data-inv-cover-editor="true"]')).toBeVisible();
    }
    expect((await getAudioTelemetry(page)).events.filter((e) => e.type === "play")).toHaveLength(0);
  });

  test("6 & 7: dedicated preview and published invitations retain production-like cover and audio behavior", async ({
    page,
  }) => {
    await installAudioTelemetry(page);

    // 1. Dedicated Preview via /templates/minimal-ivory
    await page.goto("/templates/minimal-ivory");
    await page.waitForSelector('[data-inv-render-mode="preview"]');

    const previewCover = page.locator("[data-inv-cover]");
    await expect(previewCover).toBeVisible();
    const previewPos = await previewCover.evaluate(
      (el) => window.getComputedStyle(el).position
    );
    expect(previewPos).toBe("fixed");

    // Top bar remains accessible above cover to switch viewports or navigate back
    await expect(page.getByRole("button", { name: "Mobile" })).toBeVisible();

    // Clicking Buka Undangan dismisses preview cover
    await previewCover.locator("button").click();
    await expect(previewCover).toHaveCount(0);

    // 2. Published Document route /i/nadia-dimas
    await page.goto("/i/nadia-dimas");
    await page.waitForSelector('[data-inv-render-mode="published"]');
    const pubCover = page.locator("[data-inv-cover]");
    await expect(pubCover).toBeVisible();
    expect(
      await pubCover.evaluate((el) => window.getComputedStyle(el).position)
    ).toBe("fixed");
    await pubCover.locator("button").click();
    await expect(pubCover).toHaveCount(0);
    await expect(page.getByText(/Nadia Larasati/i)).toBeVisible();

    // 3. Legacy Agung & Tika published route /agung-tika
    await page.goto("/agung-tika");
    const legacyCover = page.locator("[data-inv-cover]");
    await expect(legacyCover).toBeVisible();
    expect(
      await legacyCover.evaluate((el) => window.getComputedStyle(el).position)
    ).toBe("fixed");
    await legacyCover.locator("button").click();
    await expect(legacyCover).toHaveCount(0);
    expect((await getAudioTelemetry(page)).events.filter((e) => e.type === "play").length).toBeGreaterThanOrEqual(1);
  });
});
