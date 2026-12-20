import { test, expect } from "@playwright/test";

test.describe("Legacy route smoke tests", () => {
  test("public home page (/) renders opening cover without console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();
    await expect(page.getByText(/THE WEDDING OF/i)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("personalized guest link (/[guest]) decodes guest name and handles legacy bare slug", async ({ page }) => {
    const res = await page.goto("/Budi%20Santoso");
    expect(res?.status()).toBe(200);
    await expect(page.getByText("Budi Santoso")).toBeVisible();
  });

  test("malformed percent-encoding in /[guest] does not crash the route", async ({ page }) => {
    const res = await page.goto("/%E0%A4%A");
    expect(res?.status()).toBeLessThan(500);
  });

  test("admin login gate (/admin) renders PIN prompt", async ({ page }) => {
    const res = await page.goto("/admin");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /Masukkan PIN Admin/i })).toBeVisible();
  });

  test("direct photobooth entry (/booth) renders without server error", async ({ page }) => {
    const res = await page.goto("/booth?name=SmokeTest");
    expect(res?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();
  });

  test("photowall (/photowall) sets noindex robots metadata", async ({ page }) => {
    const res = await page.goto("/photowall");
    expect(res?.status()).toBe(200);
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots ?? "").toContain("noindex");
  });
});

test.describe("DocumentRenderer (/i/[slug]) smoke tests", () => {
  test("renders published Agung & Ayu document via /i/agung-tika", async ({ page }) => {
    const res = await page.goto("/i/agung-tika");
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/THE WEDDING OF/i)).toBeVisible();
    await expect(page.getByText(/Agung Cahyo/i)).toBeVisible();
  });

  test("renders independent Nadia & Dimas document via /i/nadia-dimas", async ({ page }) => {
    const res = await page.goto("/i/nadia-dimas");
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/THE CELEBRATION OF/i)).toBeVisible();
    await expect(page.getByText(/Nadia Larasati/i)).toBeVisible();
    await expect(page.getByText(/Dimas Pratama/i)).toBeVisible();
    await expect(
      page.locator('[data-invitation-theme="sage"]')
    ).toBeVisible();
  });

  test("returns 404 for unknown or unpublished slug", async ({ page }) => {
    const res = await page.goto("/i/does-not-exist-slug");
    expect(res?.status()).toBe(404);
  });

  test("renders tenant personalized guest route (/i/nadia-dimas/[guest])", async ({ page }) => {
    const res = await page.goto("/i/nadia-dimas/Budi%20Santoso");
    expect(res?.status()).toBe(200);
    await expect(page.getByText("Budi Santoso")).toBeVisible();
    await expect(page.getByText(/Nadia & Dimas/i).first()).toBeVisible();
  });

  test("renders tenant photobooth (/i/nadia-dimas/booth) and noindex photowall (/i/nadia-dimas/wall)", async ({ page }) => {
    const boothRes = await page.goto("/i/nadia-dimas/booth?name=Budi");
    expect(boothRes?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();

    const wallRes = await page.goto("/i/nadia-dimas/wall");
    expect(wallRes?.status()).toBe(200);
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots ?? "").toContain("noindex");

    const missingWall = await page.goto("/i/does-not-exist/wall");
    expect(missingWall?.status()).toBe(404);
  });
});

test.describe("Auth & Customer Dashboard guards", () => {
  test("renders /login editorial sign-in page without errors", async ({ page }) => {
    const res = await page.goto("/login");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /Masuk ke Dashboard/i })).toBeVisible();
  });

  test("redirects unauthenticated /dashboard requests to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });
});

test.describe("Public Template Gallery (/templates)", () => {
  test("lists curated templates on /templates and renders /templates/[slug]", async ({ page }) => {
    const res = await page.goto("/templates");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /Koleksi Template Undangan/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Minimal Ivory/i })).toBeVisible();

    const previewRes = await page.goto("/templates/minimal-ivory");
    expect(previewRes?.status()).toBe(200);
    await expect(page.getByText(/Clara Wijaya/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Gunakan Template Ini/i })).toBeVisible();

    const missing = await page.goto("/templates/does-not-exist");
    expect(missing?.status()).toBe(404);
  });
});
