import { test, expect, type Page } from "@playwright/test";

const TEMPLATES = [
  { id: "botanical-sage", label: /Botanical Sage/i, bar: "botanical-floating-bar", music: "botanical-music-widget" },
  { id: "editorial-gold", label: /Editorial Gold/i, bar: "editorial-floating-bar", music: "editorial-music-widget" },
  { id: "minimal-ivory", label: /Minimal Ivory/i, bar: "minimal-floating-bar", music: "minimal-music-widget" },
  { id: "rose-terracotta", label: /Rose Terracotta/i, bar: "rose-floating-bar", music: "rose-music-widget" },
  { id: "coastal-navy", label: /Coastal Navy/i, bar: "coastal-floating-bar", music: "coastal-music-widget" },
  { id: "classic-burgundy", label: /Balai Keraton/i, bar: "burgundy-floating-bar", music: "burgundy-music-widget" },
  { id: "classic-signature", label: /Classic Signature/i, bar: "signature-floating-bar", music: "signature-music-widget" },
] as const;

const VIEWPORT_BUTTONS = [
  { key: "Desktop", roleName: "Tampilan Desktop" },
  { key: "Tablet", roleName: "Tampilan Tablet" },
  { key: "HP", roleName: "Tampilan HP" },
] as const;

function rectsOverlap(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number }
) {
  return !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);
}

async function openGlobalTab(page: Page, tabName: "Sampul" | "Tema" | "Musik" | "Lainnya") {
  await expect(async () => {
    const tabBtn = page.getByRole("tab", { name: tabName, exact: true }).last();
    if (!(await tabBtn.isVisible())) {
      await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
    }
    await expect(tabBtn).toBeVisible({ timeout: 1000 });
    await tabBtn.click();
  }).toPass({ timeout: 10000 });
}

async function checkEditorFloatingGeometry(page: Page, expectedBar: string, expectedMusic?: string) {
  return page.evaluate(
    ({ barId, musicId }) => {
      const layer = document.querySelector('[data-inv-editor-floating-layer="true"]');
      const scope = document.querySelector("[data-inv-scope]");
      const barWrap = document.querySelector(`[data-kn-template-component="${barId}"]`);
      const barToolbar = barWrap?.querySelector('[role="toolbar"]') as HTMLElement | null;
      const musicWrap = musicId
        ? (document.querySelector(`[data-kn-template-component="${musicId}"]`) as HTMLElement | null)
        : null;

      const scopeRect = scope?.getBoundingClientRect() ?? null;
      const barRect = barToolbar?.getBoundingClientRect() ?? null;
      const musicRect = musicWrap?.getBoundingClientRect() ?? null;

      const barComputedPos = barWrap ? window.getComputedStyle(barWrap).position : null;
      const musicComputedPos = musicWrap ? window.getComputedStyle(musicWrap).position : null;

      return {
        hasLayer: Boolean(layer),
        domAudioCount: document.querySelectorAll("audio").length,
        barComputedPos,
        musicComputedPos,
        scopeRect: scopeRect
          ? { left: scopeRect.left, right: scopeRect.right, top: scopeRect.top, bottom: scopeRect.bottom, width: scopeRect.width }
          : null,
        barRect: barRect
          ? { left: barRect.left, right: barRect.right, top: barRect.top, bottom: barRect.bottom, width: barRect.width, height: barRect.height }
          : null,
        musicRect: musicRect
          ? { left: musicRect.left, right: musicRect.right, top: musicRect.top, bottom: musicRect.bottom, width: musicRect.width, height: musicRect.height }
          : null,
        barVisible: Boolean(barRect && barRect.width > 0 && barRect.height > 0 && window.getComputedStyle(barToolbar!).opacity !== "0"),
        musicVisible: Boolean(musicRect && musicRect.width > 0 && musicRect.height > 0),
      };
    },
    { barId: expectedBar, musicId: expectedMusic ?? null }
  );
}

test.describe("Floating Elements in Visual Studio Editor & Preview", () => {
  test.use({ viewport: { width: 1366, height: 860 } });

  test("all 7 templates show scoped floating bar inside editor canvas across Desktop, Tablet, and Mobile simulated viewports", async ({ page }) => {
    await page.goto("/e2e/studio", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-inv-render-mode="editor"]');

    // Enable PhotoBooth & ThemeSwitch so the floating bar contains multiple real controls
    await openGlobalTab(page, "Lainnya");
    await page.getByLabel("PhotoBooth Tamu").check();
    await page.getByLabel("Izinkan Tamu Ganti Tema").check();

    // Switch to Tema tab to switch between all 6 templates, and keep canvas on "Isi" body view
    await openGlobalTab(page, "Tema");
    await page.getByRole("button", { name: /^Isi$/i }).first().click();

    for (const tpl of TEMPLATES) {
      await page.getByRole("button", { name: tpl.label }).first().click();
      await expect(page.locator(`[data-kn-template="${tpl.id}"]`)).toBeVisible();

      for (const vp of VIEWPORT_BUTTONS) {
        await page.getByRole("button", { name: vp.roleName }).click();
        await page.waitForTimeout(180);

        const g = await checkEditorFloatingGeometry(page, tpl.bar);
        expect(g.hasLayer, `${tpl.id} ${vp.key}: missing editor floating layer`).toBe(true);
        expect(g.domAudioCount, `${tpl.id} ${vp.key}: audio element must not mount in editor`).toBe(0);
        expect(g.barComputedPos, `${tpl.id} ${vp.key}: bar must be scoped absolute inside canvas`).toBe("absolute");
        expect(g.barVisible, `${tpl.id} ${vp.key}: floating bar must be visible`).toBe(true);
        expect(g.scopeRect, `${tpl.id} ${vp.key}: missing scopeRect`).not.toBeNull();
        expect(g.barRect, `${tpl.id} ${vp.key}: missing barRect`).not.toBeNull();
        expect(g.barRect!.left, `${tpl.id} ${vp.key}: bar escaped left canvas edge`).toBeGreaterThanOrEqual(g.scopeRect!.left - 1);
        expect(g.barRect!.right, `${tpl.id} ${vp.key}: bar escaped right canvas edge`).toBeLessThanOrEqual(g.scopeRect!.right + 1);
      }

      // Reset to Desktop before next template switch
      await page.getByRole("button", { name: "Tampilan Desktop" }).click();
    }
  });

  test("floating music widget renders inside editor canvas for corner positions, avoids collision, clicks open Properties, and toggles respect config", async ({ page }) => {
    await page.goto("/e2e/studio", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-inv-render-mode="editor"]');

    // Click floating bar music button directly -> opens Musik tab in Properties!
    const editorBar = page.locator('[data-kn-floating-role="bar"] [role="toolbar"]');
    await expect(editorBar).toBeVisible();
    await expect(async () => {
      await editorBar.getByRole("button", { name: /Putar |Jeda /i }).click();
      await expect(page.getByText("Musik Undangan")).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10000 });

    // Switch to Fitur tab, enable PhotoBooth & ThemeSwitch, verify buttons appear in FloatingBar
    await openGlobalTab(page, "Lainnya");
    await page.getByLabel("PhotoBooth Tamu").check();
    await page.getByLabel("Izinkan Tamu Ganti Tema").check();
    await expect(editorBar.getByRole("button", { name: /Buka Photo Booth/i })).toBeVisible();
    await expect(editorBar.getByRole("button", { name: /Pilih tema warna/i })).toBeVisible();

    // Disable FloatingBar -> disappears cleanly from editor canvas
    const floatingBarToggle = page.getByLabel("Tombol Menu Bawah");
    await floatingBarToggle.uncheck();
    await expect(page.locator('[data-kn-floating-role="bar"]')).toHaveCount(0);

    // Fallback standalone music widget should appear automatically when FloatingBar is off!
    const activeTpl = await page.locator("[data-kn-template]").first().getAttribute("data-kn-template");
    const tplMeta = TEMPLATES.find((t) => t.id === activeTpl) ?? TEMPLATES[0];
    await expect(page.locator(`[data-kn-template-component="${tplMeta.music}"]`)).toBeVisible();

    // Re-enable FloatingBar -> reappears immediately
    await floatingBarToggle.check();
    await expect(editorBar).toBeVisible();

    // Switch to Musik tab and test bottom-right Editorial Card across Desktop/Tablet/Mobile
    await openGlobalTab(page, "Musik");
    await page.getByRole("button", { name: /Pengaturan musik lainnya/i }).click();
    await page.getByRole("button", { name: /Kanan Bawah/i }).click();
    await page.getByRole("button", { name: /Editorial Card/i }).click();
    await page.waitForTimeout(150);

    for (const vp of VIEWPORT_BUTTONS) {
      await page.getByRole("button", { name: vp.roleName }).click();
      await page.waitForTimeout(180);

      const g = await checkEditorFloatingGeometry(page, tplMeta.bar, tplMeta.music);
      expect(g.domAudioCount, `${vp.key}: zero audio in editor`).toBe(0);
      expect(g.musicComputedPos, `${vp.key}: music widget must be scoped absolute`).toBe("absolute");
      expect(g.musicVisible, `${vp.key}: music widget must be visible`).toBe(true);
      expect(g.barVisible, `${vp.key}: floating bar must be visible`).toBe(true);
      expect(g.musicRect!.left, `${vp.key}: music widget escaped left edge`).toBeGreaterThanOrEqual(g.scopeRect!.left - 1);
      expect(g.musicRect!.right, `${vp.key}: music widget escaped right edge`).toBeLessThanOrEqual(g.scopeRect!.right + 1);
      expect(rectsOverlap(g.barRect!, g.musicRect!), `${vp.key}: music widget overlaps floating bar`).toBe(false);
    }

    // Verify top-right position renders cleanly inside canvas too
    await page.getByRole("button", { name: "Tampilan Desktop" }).click();
    await page.getByRole("button", { name: /Kanan Atas/i }).click();
    await page.waitForTimeout(150);
    const topGeo = await checkEditorFloatingGeometry(page, tplMeta.bar, tplMeta.music);
    expect(topGeo.musicVisible).toBe(true);
    expect(topGeo.musicRect!.right).toBeLessThanOrEqual(topGeo.scopeRect!.right + 1);
    expect(rectsOverlap(topGeo.barRect!, topGeo.musicRect!)).toBe(false);

    // Verify clicking music widget keeps audio off and stays in Musik tab
    await page.locator('[data-kn-floating-role="music"] button').first().click();
    expect(await page.locator("audio").count()).toBe(0);
  });

  test("real mobile 320px and tablet 768px preview routes have visible floating bar inside viewport without overflow", async ({ page }) => {
    for (const size of [
      { width: 320, height: 640 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/templates/editorial-gold", { waitUntil: "networkidle" });
      const coverBtn = page.locator("[data-inv-cover] button");
      if (await coverBtn.count()) {
        await coverBtn.click();
        await expect(page.locator("[data-inv-cover]")).toHaveCount(0);
      }
      await page.waitForTimeout(1100);
      const toolbar = page.locator('[data-kn-template-component="editorial-floating-bar"] [role="toolbar"]');
      await expect(toolbar).toBeVisible();
      const box = await toolbar.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
    }
  });
});
