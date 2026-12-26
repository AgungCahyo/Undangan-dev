import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT_DIR = path.resolve("docs/ux-refinement");
const EXEC_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell";

async function main() {
  const watchdog = setTimeout(() => {
    console.error("WATCHDOG: ux-builder-e2e exceeded 95s");
    process.exit(2);
  }, 95000);
  watchdog.unref();

  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: EXEC_PATH,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const checks = [];
  const consoleErrors = [];
  const pageErrors = [];
  const record = (name, pass, detail = "") => {
    checks.push({ name, pass, detail });
    console.log(`${pass ? "PASS" : "FAIL"} | ${name}${detail ? ` — ${detail}` : ""}`);
  };

  try {
    const context = await browser.newContext({
      viewport: { width: 320, height: 640 },
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 220));
    });
    page.on("pageerror", (err) => {
      pageErrors.push(String(err?.message || err).slice(0, 220));
    });

    await page.goto(`${BASE_URL}/e2e/builder`, {
      waitUntil: "domcontentloaded",
      timeout: 25000,
    });
    await page.waitForTimeout(600);

    // 1. Check 320x640 header & bottom nav overflow
    const m320 = await page.evaluate(() => ({
      overflow: Math.max(
        document.documentElement.scrollWidth - window.innerWidth,
        document.body.scrollWidth - window.innerWidth
      ),
      smallInputs: Array.from(document.querySelectorAll("input, select, textarea"))
        .filter((el) => {
          const type = (el.getAttribute("type") || "").toLowerCase();
          if (["hidden", "checkbox", "radio", "file", "color", "range"].includes(type)) return false;
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })
        .map((el) => ({
          id: el.id || el.getAttribute("placeholder") || el.tagName,
          fontSize: parseFloat(window.getComputedStyle(el).fontSize || "16"),
        }))
        .filter((x) => x.fontSize < 15.5),
    }));
    record("builder-320-no-overflow", m320.overflow <= 1, `overflow=${m320.overflow}px`);
    record(
      "builder-320-inputs-16px",
      m320.smallInputs.length === 0,
      m320.smallInputs.length ? JSON.stringify(m320.smallInputs) : "all >= 16px"
    );

    // 2. Open Informasi Acara, add 3rd dynamic event
    await page.locator('[data-testid="builder-section-events"] > button').click();
    await page.waitForTimeout(250);
    const initialDeleteBtns = await page.locator('[data-testid^="delete-event-"]').count();
    await page.getByRole("button", { name: /Tambah Acara/i }).click();
    await page.waitForTimeout(250);
    const afterAddDeleteBtns = await page.locator('[data-testid^="delete-event-"]').count();
    record(
      "events-add-dynamic-event",
      afterAddDeleteBtns === initialDeleteBtns + 1,
      `before=${initialDeleteBtns}, after=${afterAddDeleteBtns}`
    );

    // Fill the newly added event title
    const lastEventTitle = page.locator('[id^="b-ev-"][id$="-title"]').last();
    await lastEventTitle.fill("Pemberkatan Sore Test");
    await page.waitForTimeout(150);

    // Check overflow at 320px with Events expanded + capture
    const eventsOverflow320 = await page.evaluate(() =>
      Math.max(
        document.documentElement.scrollWidth - window.innerWidth,
        document.body.scrollWidth - window.innerWidth
      )
    );
    record("events-expanded-320-no-overflow", eventsOverflow320 <= 1, `overflow=${eventsOverflow320}px`);
    await page.screenshot({ path: path.join(OUT_DIR, "builder-events-320x640.png"), fullPage: false });

    // Capture at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT_DIR, "builder-events-390x844.png"), fullPage: false });

    // 3. Test inline delete confirmation (cancel keeps event, confirm deletes)
    const lastDeleteBtn = page.locator('[data-testid^="delete-event-"]').last();
    await lastDeleteBtn.click();
    await page.waitForTimeout(150);
    await page.getByRole("button", { name: /^Batal$/i }).click();
    await page.waitForTimeout(150);
    const countAfterCancel = await page.locator('[data-testid^="delete-event-"]').count();
    record(
      "events-delete-cancel-keeps-item",
      countAfterCancel === afterAddDeleteBtns,
      `count=${countAfterCancel}`
    );

    // 4. Test persistence across steps (Foto -> Personalisasi -> Pratinjau)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);
    await page.locator('[data-testid="builder-step-tab-photos"]').click();
    await page.waitForTimeout(350);

    // Test PhotoEditorModal scroll lock + Escape close + focus restoration
    const adjustCoverBtn = page.locator('[data-testid="adjust-cover-photo"]');
    await adjustCoverBtn.focus();
    await adjustCoverBtn.click();
    await page.waitForTimeout(350);
    const photoModalOverflow = await page.evaluate(() => document.body.style.overflow);
    record("photo-modal-scroll-lock", photoModalOverflow === "hidden", `overflow="${photoModalOverflow}"`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT_DIR, "builder-photo-modal-390x844.png"), fullPage: false });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    const photoModalClosedOverflow = await page.evaluate(() => document.body.style.overflow);
    const restoredFocusTestId = await page.evaluate(() =>
      document.activeElement?.getAttribute("data-testid") || document.activeElement?.tagName || "none"
    );
    record(
      "photo-modal-escape-unlocks-scroll",
      photoModalClosedOverflow !== "hidden",
      `overflow="${photoModalClosedOverflow}"`
    );
    record(
      "photo-modal-restores-focus",
      restoredFocusTestId === "adjust-cover-photo",
      `activeElement=${restoredFocusTestId}`
    );

    // Check Personalisasi step & Pratinjau desktop
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);
    await page.locator('[data-testid="builder-step-tab-personalization"]').click();
    await page.waitForTimeout(300);
    await page.locator('[data-testid="builder-step-tab-preview"]').click();
    await page.waitForTimeout(900);
    const previewHasEvent = await page.evaluate(() =>
      (document.body.innerText || "").includes("Pemberkatan Sore Test")
    );
    record("events-persist-in-preview", previewHasEvent, previewHasEvent ? "found in preview" : "not found in preview");
    await page.screenshot({ path: path.join(OUT_DIR, "builder-preview-1440x900.png"), fullPage: false });

    // Check Template preview modal scroll lock + Escape close
    await page.locator('[data-testid="builder-step-tab-template"]').click();
    await page.waitForTimeout(400);
    const lihatContohBtn = page.getByRole("button", { name: /Lihat Contoh/i }).first();
    await lihatContohBtn.click();
    await page.waitForTimeout(500);
    const tplLock = await page.evaluate(() => document.body.style.overflow);
    record("template-modal-scroll-lock", tplLock === "hidden", `overflow="${tplLock}"`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    const tplUnlock = await page.evaluate(() => document.body.style.overflow);
    record("template-modal-escape-unlocks-scroll", tplUnlock !== "hidden", `overflow="${tplUnlock}"`);

    // Go back to Isi Data -> Informasi Acara -> confirm delete removes the event
    await page.locator('[data-testid="builder-step-tab-content"]').click();
    await page.waitForTimeout(250);
    await page.locator('[data-testid="builder-section-events"] > button').click();
    await page.waitForTimeout(200);
    await page.locator('[data-testid^="delete-event-"]').last().click();
    await page.waitForTimeout(150);
    await page.locator('[data-testid^="confirm-delete-event-"]').last().click();
    await page.waitForTimeout(200);
    const finalCount = await page.locator('[data-testid^="delete-event-"]').count();
    record("events-delete-confirm-removes-item", finalCount === initialDeleteBtns, `final=${finalCount}, expected=${initialDeleteBtns}`);

    // Desktop stepper semantics
    const desktopStepperCount = await page.evaluate(() =>
      document.querySelectorAll('[data-testid^="builder-step-tab-"][aria-current="step"]').length
    );
    const orphanTabs = await page.evaluate(() =>
      document.querySelectorAll('[data-testid^="builder-step-tab-"][role="tab"]').length
    );
    record(
      "desktop-stepper-aria-current",
      desktopStepperCount === 1 && orphanTabs === 0,
      `ariaCurrent=${desktopStepperCount}, orphanRoleTab=${orphanTabs}`
    );

    await context.close();
  } finally {
    await browser.close();
    clearTimeout(watchdog);
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    passed: checks.filter((c) => c.pass).length,
    total: checks.length,
    checks,
    consoleErrors,
    pageErrors,
  };
  await writeFile(path.join(OUT_DIR, "builder-summary.json"), JSON.stringify(summary, null, 2));
  console.log(`\nBUILDER E2E: ${summary.passed}/${summary.total} passed | consoleErr=${consoleErrors.length} | pageErr=${pageErrors.length}`);
  if (consoleErrors.length) console.log("consoleErrors:", consoleErrors);
  if (pageErrors.length) console.log("pageErrors:", pageErrors);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
