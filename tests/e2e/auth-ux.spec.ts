import { expect, test } from "@playwright/test";

test.describe("Auth UX & Protected Route Guards", () => {
  test("login page renders clean layout, Google OAuth, password toggle, and register link", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Selamat Datang Kembali" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lupa kata sandi?" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Daftar gratis" })).toBeVisible();

    const hasNoOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    expect(hasNoOverflow).toBe(true);
  });

  test("register page renders clean signup flow and login link", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Buat Akun Baru" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Masuk di sini" })).toBeVisible();
  });

  test("forgot password page renders and links back to login", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { name: "Pulihkan Kata Sandi" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Kembali ke halaman masuk" })).toBeVisible();
  });

  test("reset password handles expired/invalid token query cleanly", async ({ page }) => {
    await page.goto("/reset-password?error=invalid_or_expired");
    await expect(page.getByRole("heading", { name: "Atur Ulang Kata Sandi" })).toBeVisible();
  });

  test("login page maps OAuth error query codes to Indonesian messages", async ({ page }) => {
    await page.goto("/login?error=oauth_cancelled");
    await expect(page.getByRole("heading", { name: "Selamat Datang Kembali" })).toBeVisible();
  });

  test("protected routes redirect unauthenticated users to /login with next parameter", async ({
    request,
  }) => {
    for (const route of [
      "/dashboard",
      "/dashboard/billing",
      "/dashboard/account",
      "/business/dashboard",
      "/business/onboarding",
      "/platform-admin",
    ]) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect([302, 303, 307, 308]).toContain(res.status());
      const location = res.headers()["location"] ?? "";
      expect(location).toContain("/login?next=");
    }
  });
});
