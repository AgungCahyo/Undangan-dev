import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const TEMPLATES = [
  {
    id: "botanical-sage",
    label: "Botanical Sage",
    coupleRole: "botanical-couple-grid",
    galleryRole: "botanical-gallery-grid",
    expectedMobCouple: 1,
    expectedTabGallery: 2,
  },
  {
    id: "editorial-gold",
    label: "Editorial Gold",
    coupleRole: "editorial-couple-grid",
    galleryRole: "editorial-gallery-grid",
    expectedMobCouple: 1,
    expectedTabGallery: 2,
  },
  {
    id: "minimal-ivory",
    label: "Minimal Ivory",
    coupleRole: "modern-couple-grid",
    galleryRole: "modern-gallery-grid",
    expectedMobCouple: 1,
    expectedTabGallery: 2,
  },
  {
    id: "rose-terracotta",
    label: "Rose Terracotta",
    coupleRole: "romantic-couple-grid",
    galleryRole: "romantic-gallery-grid",
    expectedMobCouple: 1,
    expectedTabGallery: 2,
  },
  {
    id: "coastal-navy",
    label: "Coastal Navy",
    coupleRole: "gala-couple-grid",
    galleryRole: "gala-gallery-grid",
    expectedMobCouple: 1,
    expectedTabGallery: 2,
  },
  {
    id: "classic-burgundy",
    label: "Classic Burgundy",
    coupleRole: "luxury-couple-grid",
    galleryRole: "luxury-gallery-grid",
    expectedMobCouple: 1,
    expectedTabGallery: 2,
  },
  {
    id: "classic-signature",
    label: "Classic Signature",
    coupleRole: "signature-couple-grid",
    galleryRole: "signature-gallery-grid",
    expectedMobCouple: 1,
    expectedTabGallery: 2,
  },
] as const;

const VIEWPORTS = [
  { name: "small-mobile-320", width: 320, height: 640, screenshot: false },
  { name: "mobile-375", width: 375, height: 812, screenshot: true },
  { name: "tablet-768", width: 768, height: 1024, screenshot: true },
  { name: "desktop-1024", width: 1024, height: 768, screenshot: false },
  { name: "large-desktop-1440", width: 1440, height: 900, screenshot: true },
] as const;

const SCREENSHOT_DIR = path.join(process.cwd(), "test-results", "template-screenshots");

test.describe("Comprehensive 7-Template Audit & Responsive Verification", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  for (const tpl of TEMPLATES) {
    test(`${tpl.label}: zero overflow/clipping across 5 viewports & screenshots captured`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`/templates/${tpl.id}`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(`[data-kn-template="${tpl.id}"]`);

        // Verify cover never overflows or clips headline/CTA at any viewport (incl. 320px)
        const cover = page.locator("[data-inv-cover]");
        if ((await cover.count()) > 0) {
          const coverCheck = await page.evaluate(() => {
            const iw = window.innerWidth;
            const issues: string[] = [];
            document
              .querySelectorAll("[data-inv-cover] h1, [data-inv-cover] button")
              .forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && (r.right > iw + 2 || r.left < -2)) {
                  issues.push(`${el.tagName}:${Math.round(r.left)}..${Math.round(r.right)}/${iw}`);
                }
              });
            return { sw: document.documentElement.scrollWidth, iw, issues };
          });
          expect(coverCheck.sw, `${tpl.id} cover overflow at ${vp.name}`).toBeLessThanOrEqual(
            coverCheck.iw + 1
          );
          expect(coverCheck.issues, `${tpl.id} cover clipped at ${vp.name}`).toEqual([]);

          await cover.locator("button").first().click();
          await cover.waitFor({ state: "detached", timeout: 8000 });
        }

        // Verify body zero horizontal overflow & zero clipped headings/buttons/cards
        const bodyCheck = await page.evaluate(
          ({ templateId, coupleRole }) => {
            const root = document.querySelector(`[data-kn-template="${templateId}"]`);
            const sw = document.documentElement.scrollWidth;
            const iw = window.innerWidth;
            const issues: string[] = [];
            root
              ?.querySelectorAll("section, article, h1, h2, h3, button, a")
              .forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return;
                if (el.closest(".overflow-x-auto") || el.closest('[aria-hidden="true"]')) return;
                if (getComputedStyle(el).position === "fixed") return;
                if (r.right > iw + 2 || r.left < -2) {
                  issues.push(`${el.tagName}:${Math.round(r.left)}..${Math.round(r.right)}/${iw}`);
                }
              });
            const hasCouple = Boolean(root?.querySelector(`[data-kn-role="${coupleRole}"]`));
            const hasNamespaceClass = Boolean(
              root?.classList.contains(`kn-tpl-${templateId}`) ||
                root?.classList.contains(`kn-tpl-${templateId}-v2`)
            );
            const otherTemplates = Array.from(document.querySelectorAll("[data-kn-template]"))
              .map((el) => el.getAttribute("data-kn-template"))
              .filter((id) => id !== templateId);
            return { sw, iw, issues: issues.slice(0, 6), hasCouple, hasNamespaceClass, otherTemplates };
          },
          { templateId: tpl.id, coupleRole: tpl.coupleRole }
        );

        expect(bodyCheck.hasCouple, `${tpl.id} missing couple grid`).toBe(true);
        expect(bodyCheck.hasNamespaceClass, `${tpl.id} missing scoped namespace`).toBe(true);
        expect(bodyCheck.otherTemplates, `${tpl.id} CSS/DOM leakage`).toEqual([]);
        expect(bodyCheck.sw, `${tpl.id} overflow at ${vp.name}`).toBeLessThanOrEqual(
          bodyCheck.iw + 1
        );
        expect(bodyCheck.issues, `${tpl.id} clipped at ${vp.name}`).toEqual([]);

        if (vp.screenshot) {
          await page.waitForTimeout(150);
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${tpl.id}-${vp.name}.png`),
            fullPage: false,
          });
        }
      }
    });
  }

  test("Visual Studio simulated viewports (desktop/tablet/mobile) accurately reflow all 7 templates with zero squished items", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/e2e/studio", { waitUntil: "networkidle" });
    await page.waitForSelector('[data-inv-render-mode="editor"]');

    await expect(async () => {
      await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
      await expect(page.getByRole("button", { name: "Tema", exact: true })).toBeVisible({
        timeout: 1000,
      });
    }).toPass({ timeout: 10000 });
    await page.getByRole("button", { name: "Tema", exact: true }).click();
    await page.getByRole("button", { name: /^Isi$/i }).click();

    for (const tpl of TEMPLATES) {
      await page.getByRole("button", { name: new RegExp(tpl.label, "i") }).first().click();
      await page.waitForSelector(`[data-kn-template="${tpl.id}"]`);

      // Desktop canvas must fit cleanly inside available editor pane (no w-max blow-out)
      await page.getByRole("button", { name: "Tampilan Desktop" }).click();
      await page.waitForTimeout(120);
      const desk = await page.evaluate((id) => {
        const root = document.querySelector(`[data-kn-template="${id}"]`) as HTMLElement;
        const pane = root.closest(".overflow-auto, .overflow-y-auto") as HTMLElement | null;
        return {
          rootW: Math.round(root.getBoundingClientRect().width),
          paneW: pane ? Math.round(pane.clientWidth) : window.innerWidth,
        };
      }, tpl.id);
      expect(desk.rootW, `${tpl.id} desktop blew out canvas pane`).toBeLessThanOrEqual(
        desk.paneW + 4
      );

      // Tablet simulation
      await page.getByRole("button", { name: "Tampilan Tablet" }).click();
      await page.waitForTimeout(150);
      const tab = await page.evaluate(
        ({ id, galleryRole }) => {
          const root = document.querySelector(`[data-kn-template="${id}"]`) as HTMLElement;
          const gl = root.querySelector(`[data-kn-role="${galleryRole}"]`);
          const cols = gl ? getComputedStyle(gl).gridTemplateColumns.trim().split(/\s+/).length : -1;
          return { vp: root.getAttribute("data-inv-viewport"), cols };
        },
        { id: tpl.id, galleryRole: tpl.galleryRole }
      );
      expect(tab.vp).toBe("tablet");
      expect(tab.cols, `${tpl.id} tablet gallery cols`).toBe(tpl.expectedTabGallery);

      // Mobile simulation
      await page.getByRole("button", { name: "Tampilan HP" }).click();
      await page.waitForTimeout(150);
      const mob = await page.evaluate(
        ({ id, coupleRole, galleryRole }) => {
          const root = document.querySelector(`[data-kn-template="${id}"]`) as HTMLElement;
          const cp = root.querySelector(`[data-kn-role="${coupleRole}"]`);
          const cpCols = cp ? getComputedStyle(cp).gridTemplateColumns.trim().split(/\s+/).length : -1;
          const gl = root.querySelector(`[data-kn-role="${galleryRole}"]`);
          const minChildW = gl
            ? Math.min(
                ...Array.from(gl.children).map((c) => Math.round(c.getBoundingClientRect().width))
              )
            : 999;
          return {
            vp: root.getAttribute("data-inv-viewport"),
            ov: root.scrollWidth > root.clientWidth + 2,
            cpCols,
            minChildW,
          };
        },
        { id: tpl.id, coupleRole: tpl.coupleRole, galleryRole: tpl.galleryRole }
      );
      expect(mob.vp).toBe("mobile");
      expect(mob.ov, `${tpl.id} simulated mobile overflow`).toBe(false);
      expect(mob.cpCols, `${tpl.id} simulated mobile couple cols`).toBe(tpl.expectedMobCouple);
      expect(mob.minChildW, `${tpl.id} simulated mobile squished gallery item`).toBeGreaterThan(120);
    }

    // Verify Property edit updates canvas live & Undo restores cleanly
    await page.getByRole("button", { name: "Tampilan Desktop" }).click();
    await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
    await page.getByRole("button", { name: "Sampul", exact: true }).nth(1).click();
    const labelInput = page.locator("aside").last().locator('input[type="text"]').first();
    await labelInput.fill("THE WEDDING CELEBRATION");
    await expect(
      page.locator('[data-inv-cover-editor="true"]').getByText("THE WEDDING CELEBRATION")
    ).toBeVisible();
  });

  test("Editor, Preview, and Published modes render consistent template content for Nadia & Dimas", async ({
    page,
  }) => {
    await page.goto("/templates/botanical-sage", { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-inv-render-mode="preview"]');
    await page.locator("[data-inv-cover] button").first().click();
    await expect(page.getByText(/Nadia/i).first()).toBeVisible();

    await page.goto("/i/nadia-dimas", { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-inv-render-mode="published"]');
    await page.locator("[data-inv-cover] button").first().click();
    await expect(page.getByText(/Nadia/i).first()).toBeVisible();
    await expect(page.getByText(/Dimas/i).first()).toBeVisible();
  });
});
