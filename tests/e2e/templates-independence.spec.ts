import { expect, test } from "@playwright/test";

const TEMPLATES = [
  {
    id: "botanical-sage",
    coupleRole: "botanical-couple-grid",
    displayLabel: "Botanical Sage",
  },
  {
    id: "editorial-gold",
    coupleRole: "editorial-plate",
    displayLabel: "Editorial Gold",
  },
  {
    id: "minimal-ivory",
    coupleRole: "modern-couple-grid",
    displayLabel: "Minimal Ivory",
  },
  {
    id: "rose-terracotta",
    coupleRole: "romantic-couple-grid",
    displayLabel: "Rose Terracotta",
  },
  {
    id: "coastal-navy",
    coupleRole: "gala-couple-grid",
    displayLabel: "Coastal Navy",
  },
  {
    id: "classic-burgundy",
    coupleRole: "luxury-couple-grid",
    displayLabel: "Classic Burgundy",
  },
  {
    id: "classic-signature",
    coupleRole: "signature-couple-grid",
    displayLabel: "Classic Signature",
  },
] as const;

const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 820, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

test.describe("Independent Template Architecture & Multi-Viewport Responsiveness", () => {
  for (const vp of VIEWPORTS) {
    test(`renders all 7 independent templates without horizontal overflow at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const tpl of TEMPLATES) {
        await page.goto(`/templates/${tpl.id}`);
        await page.waitForSelector(`[data-kn-template="${tpl.id}"]`);

        const cover = page.locator("[data-inv-cover]");
        await expect(cover).toBeVisible();
        await cover.locator("button").first().click();
        await expect(cover).toHaveCount(0);

        await expect(page.locator(`[data-kn-role="${tpl.coupleRole}"]`).first()).toBeVisible();

        const layoutMetrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          layoutMetrics.scrollWidth,
          `Horizontal overflow detected on ${tpl.id} at ${vp.name}`
        ).toBeLessThanOrEqual(layoutMetrics.innerWidth + 1);
      }
    });
  }

  test("distinct typography & interactive gallery lightbox work on desktop and mobile tap", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    const displayFonts = new Map<string, string>();
    for (const slug of ["botanical-sage", "minimal-ivory", "coastal-navy"] as const) {
      await page.goto(`/templates/${slug}`);
      await page.locator("[data-inv-cover] button").first().click();
      await expect(page.locator("[data-inv-cover]")).toHaveCount(0);

      const font = await page.evaluate(() => {
        const heading = document.querySelector("#couple h2, #couple h3, h1, h2");
        return heading ? window.getComputedStyle(heading).fontFamily : "";
      });
      displayFonts.set(slug, font);
    }

    expect(displayFonts.get("minimal-ivory")).not.toEqual(displayFonts.get("botanical-sage"));
    expect(displayFonts.get("coastal-navy")).not.toEqual(displayFonts.get("minimal-ivory"));

    // Test interactive touch/click gallery lightbox on Coastal Navy
    const gallerySection = page.locator("#gallery");
    await gallerySection.scrollIntoViewIfNeeded();
    const firstPhotoBtn = gallerySection.locator("button").first();
    await firstPhotoBtn.click();

    const dialog = page.getByRole("dialog", { name: /Photo gallery lightbox/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("01 /")).toBeVisible();
    await dialog.getByRole("button", { name: /Next/i }).click();
    await expect(dialog.getByText("02 /")).toBeVisible();
    await dialog.getByRole("button", { name: /Tutup galeri/i }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("Visual Studio template switching preserves content while swapping independent components and inspector capabilities", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 860 });
    await page.goto("/e2e/studio", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-inv-render-mode="editor"]');

    // Open Tema tab in Global Inspector (retry cleanly if initial click landed during hydration)
    await expect(async () => {
      await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
      await expect(page.getByRole("button", { name: "Tema", exact: true })).toBeVisible({
        timeout: 1000,
      });
    }).toPass({ timeout: 10000 });
    await page.getByRole("button", { name: "Tema", exact: true }).click();
    await page.getByRole("button", { name: /^Isi$/i }).click();

    // Switch through Botanical Sage -> Minimal Ivory -> Coastal Navy -> Classic Burgundy
    await page.getByRole("button", { name: /Minimal Ivory/i }).click();
    await expect(page.locator('[data-kn-template="minimal-ivory"]')).toBeVisible();
    await expect(page.locator('[data-kn-role="modern-couple-grid"]')).toBeVisible();
    await expect(page.getByText(/Nadia (Putri )?Larasati/i)).toBeVisible();
    await expect(page.getByText(/Dimas (Arya )?Pratama/i)).toBeVisible();

    await page.getByRole("button", { name: /Coastal Navy/i }).click();
    await expect(page.locator('[data-kn-template="coastal-navy"]')).toBeVisible();
    await expect(page.locator('[data-kn-role="gala-couple-grid"]')).toBeVisible();

    // Switch to Sampul tab and verify active template capabilities badge updates
    await page.getByRole("button", { name: "Sampul", exact: true }).nth(1).click();
    const capBox = page.getByTestId("active-template-capabilities");
    await expect(capBox).toHaveAttribute("data-template-id", "coastal-navy");
    await expect(capBox.getByText("Coastal Navy")).toBeVisible();
  });
});
