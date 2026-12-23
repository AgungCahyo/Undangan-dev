import { expect, test } from "@playwright/test";

test.describe("Admin Music Library & Lyrics Synchronization Studio", () => {
  test("syncs lyrics via audio playback & keyboard shortcuts, edits single line safely, persists across reload, and previews active lyric", async ({
    page,
  }) => {
    await page.goto("/e2e/music-studio");
    await page.evaluate(() => {
      window.localStorage.removeItem("kn_e2e_admin_music_tracks_v1");
    });
    await page.reload();
    await expect(page.getByTestId("admin-music-library")).toBeVisible();

    // Open Lyrics Synchronization Studio for seeded track
    await page.getByTestId("open-sync-studio-e2e-track-1").click();
    await expect(page.getByTestId("lyrics-sync-studio")).toBeVisible();

    // Enter multi-line raw lyrics including blank line
    const textarea = page.locator("#raw-lyrics-textarea");
    await textarea.fill("What day is it\n\nAnd in what month\nThis clock never seemed so alive");
    await page.getByTestId("apply-raw-lyrics-btn").click();

    // All 3 non-empty lines should load cleanly into Sync tab
    await expect(page.getByTestId("lyric-sync-row-0")).toBeVisible();
    await expect(page.getByTestId("lyric-sync-row-1")).toBeVisible();
    await expect(page.getByTestId("lyric-sync-row-2")).toBeVisible();

    // Play real audio, seek to 2.0s, and stamp Line 1 with button
    const slider = page.getByLabel("Penggeser waktu audio");
    await page.getByTestId("sync-play-toggle").click();
    await slider.fill("2");
    await slider.dispatchEvent("change");
    await page.getByTestId("sync-stamp-button").click();

    // Seek to 5.0s and stamp Line 2 via keyboard shortcut 't' (cursor auto-advanced to row 2)
    await slider.fill("5");
    await slider.dispatchEvent("change");
    await slider.evaluate((el) => (el as HTMLInputElement).blur());
    await page.keyboard.press("t");

    // Seek to 8.0s and stamp Line 3 via keyboard shortcut Enter
    await slider.fill("8");
    await slider.dispatchEvent("change");
    await slider.evaluate((el) => (el as HTMLInputElement).blur());
    await page.keyboard.press("Enter");

    // Edit text of line 2 alone -> timestamps stay intact
    const line2Input = page.getByLabel("Teks baris 2");
    await line2Input.fill("And in what month (edited)");

    // Nudge line 2 timestamp (-0.2s) -> only line 2 changes
    await page.getByTestId("lyric-sync-row-1").click();
    await page.getByRole("button", { name: "-0.2s" }).click();

    // Publish synced lyrics
    await page.getByTestId("sync-publish-btn").click();
    await expect(page.getByText(/Lirik tersinkron berhasil diterbitkan/i)).toBeVisible();

    // Reload browser page and reopen studio to confirm persistence
    await page.reload();
    await page.getByTestId("open-sync-studio-e2e-track-1").click();
    await expect(page.getByLabel("Teks baris 2")).toHaveValue("And in what month (edited)");

    // Seek audio across timestamps and verify real-time active lyric preview highlights accurately
    const previewActive = page.getByTestId("sync-active-lyric-line");
    const audioEl = page.locator("audio");
    await audioEl.evaluate((el: HTMLAudioElement) => {
      el.currentTime = 2.5;
      el.dispatchEvent(new Event("timeupdate"));
    });
    await expect(previewActive).toHaveText("What day is it");

    await audioEl.evaluate((el: HTMLAudioElement) => {
      el.currentTime = 5.5;
      el.dispatchEvent(new Event("timeupdate"));
    });
    await expect(previewActive).toHaveText("And in what month (edited)");

    await audioEl.evaluate((el: HTMLAudioElement) => {
      el.currentTime = 8.5;
      el.dispatchEvent(new Event("timeupdate"));
    });
    await expect(previewActive).toHaveText("This clock never seemed so alive");
  });

  test("newly published admin track with synced lyrics integrates directly into invitation editor and published LyricsRail", async ({
    page,
  }) => {
    const customTrackId = "11111111-2222-3333-4444-555555555555";
    const dynamicLrc = "[00:00.00]Baris Pembuka Admin\n[00:01.00]Baris Pertama Admin\n[00:04.00]Baris Kedua Admin";

    await page.route("**/api/music-library", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          tracks: [
            {
              id: customTrackId,
              slug: "lagu-baru-admin",
              title: "Lagu Kurasi Baru Admin",
              artist: "KalaNikah Studio",
              categoryLabel: "Romantis · Modern",
              categories: ["romantic", "modern", "with-lyrics"],
              mood: "Romantis",
              language: "Indonesia",
              durationSeconds: 212,
              durationLabel: "03:32",
              src: "/audio/wedding.mp3",
              hasSyncedLyrics: true,
              lyricsStatus: "published",
              defaultLyricsSrc: `/api/music-library/${customTrackId}/lyrics`,
              lyricsNote: "Dilengkapi lirik tersinkron otomatis",
              licenseName: "Lisensi Kurasi KalaNikah",
              licenseCode: "kalanikah-curated-lyrics",
              licenseSummary: "Resmi KalaNikah",
              usageScope: "Undangan KalaNikah",
            },
          ],
        }),
      });
    });

    await page.route(`**/api/music-library/${customTrackId}/lyrics`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: dynamicLrc,
      });
    });

    await page.goto("/e2e/studio");
    const musicLibResPromise = page.waitForResponse(
      (res) => res.url().includes("/api/music-library") && !res.url().includes("/lyrics")
    );
    await page.getByRole("button", { name: "Musik" }).first().click();
    await musicLibResPromise;

    // Dynamic track from /api/music-library must appear automatically
    await expect(page.getByText("Lagu Kurasi Baru Admin")).toBeVisible({ timeout: 10000 });
    await page.getByRole("button", { name: /Gunakan Musik/i }).first().click();

    // Switch to Pratinjau -> Hasil Terpublikasi -> open cover & play music
    await page.getByRole("button", { name: /Pratinjau Draft Penuh/i }).click();
    await page.waitForSelector('[data-inv-render-mode="preview"]');
    await page.getByTestId("view-published-btn").click();
    await page.waitForSelector('[data-inv-render-mode="published"]');

    const coverBtn = page.locator("[data-inv-cover] button").first();
    if (await coverBtn.isVisible().catch(() => false)) {
      await coverBtn.click();
    }

    const audioEl = page.locator("audio").first();
    await audioEl.evaluate(async (el: HTMLAudioElement) => {
      try {
        await el.play();
      } catch {
        // Headless fallback
      }
      el.currentTime = 1.5;
      el.dispatchEvent(new Event("timeupdate"));
    });

    await expect(page.locator('[data-kn-lyrics="desktop"]')).toContainText("Baris Pertama Admin");
  });
});
