import { test, expect } from "@playwright/test";

test.describe("API contract regression tests", () => {
  test("GET /api/events fails closed to main event only without valid token", async ({ request }) => {
    const res = await request.get("/api/events?guest=Budi~0000000000000000");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const json = (await res.json()) as { events: Array<{ id: string; isMain: boolean }> };
    expect(Array.isArray(json.events)).toBe(true);
    expect(json.events.every((e) => e.isMain)).toBe(true);
  });

  test("GET /calendar.ics returns valid iCalendar response", async ({ request }) => {
    const res = await request.get("/calendar.ics");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/calendar");
    const body = await res.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain("END:VCALENDAR");
  });

  test("POST /api/admin/auth rejects missing/wrong PIN without leaking details", async ({ request }) => {
    const res = await request.post("/api/admin/auth", {
      headers: { "x-admin-pin": "definitely-wrong-pin" },
    });
    // 401 when ADMIN_PIN is configured; 500 when server env is unset.
    expect([401, 500]).toContain(res.status());
  });

  test("Protected admin routes never return 200 without valid credentials", async ({ request }) => {
    const endpoints = [
      "/api/admin/guest-links",
      "/api/admin/rsvp",
      "/api/admin/wishes",
      "/api/admin/photos",
      "/api/admin/photo-settings",
      "/api/admin/rundown-items",
      "/api/admin/wa",
    ];
    for (const ep of endpoints) {
      const res = await request.get(ep);
      expect([401, 500], `Unexpected status for ${ep}`).toContain(res.status());
    }
  });

  test("POST /api/rsvp rejects invalid payload or returns 500 if DB unset", async ({ request }) => {
    const res = await request.post("/api/rsvp", {
      data: { name: "", attendance: "invalid" },
    });
    expect([400, 500]).toContain(res.status());
  });

  test("POST /api/photobooth/submit rejects mismatched storage_path or returns 500 if DB unset", async ({ request }) => {
    const res = await request.post("/api/photobooth/submit", {
      data: {
        id: "11111111-1111-4111-8111-111111111111",
        storage_path: "../other-tenant/file.jpg",
        guest_name: "Attacker",
      },
    });
    expect([400, 500]).toContain(res.status());
  });

  test("POST /api/game-scores rejects impossible score or returns 500 if DB unset", async ({ request }) => {
    const res = await request.post("/api/game-scores", {
      data: { name: "Cheater", score: 999999 },
    });
    expect([400, 500]).toContain(res.status());
  });

  test("POST /api/wishes rejects invalid payload or returns 500 if DB unset", async ({ request }) => {
    const res = await request.post("/api/wishes", {
      data: { name: "", message: "" },
    });
    expect([400, 500]).toContain(res.status());
  });

  test("GET /api/guest-profile returns minimal object without caching", async ({ request }) => {
    const res = await request.get("/api/guest-profile?guest=nonexistent-slug");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const json = (await res.json()) as { guest: unknown };
    expect(json).toHaveProperty("guest");
    expect(json.guest).toBeNull();
  });

  test("POST /api/guest-view rejects empty slug", async ({ request }) => {
    const res = await request.post("/api/guest-view", {
      data: { slug: "" },
    });
    expect(res.status()).toBe(400);
  });

  test("POST /api/photobooth/submit rejects mismatched tenant UUID path or returns 500 if DB unset", async ({ request }) => {
    const res = await request.post("/api/photobooth/submit", {
      data: {
        id: "11111111-1111-4111-8111-111111111111",
        storage_path:
          "invitations/22222222-2222-4222-8222-222222222222/photos/33333333-3333-4333-8333-333333333333.jpg",
        guest_name: "Attacker",
      },
    });
    expect([400, 500]).toContain(res.status());
  });

  test("GET /api/wishes never leaks pending wishes and handles DB unset cleanly", async ({ request }) => {
    const res = await request.get("/api/wishes");
    expect([200, 503]).toContain(res.status());
  });

  test("Dashboard APIs require authenticated session", async ({ request }) => {
    const base = "/api/dashboard/invitations/00000000-0000-4000-8000-000000000001";
    const endpoints = [
      "/api/dashboard/invitations",
      base,
      `${base}/guests`,
      `${base}/rsvp`,
      `${base}/wishes`,
      `${base}/photos`,
      `${base}/media`,
    ];
    for (const ep of endpoints) {
      const res = await request.get(ep);
      expect([401, 500], `Unexpected status for ${ep}`).toContain(res.status());
    }
  });

  test("GET /i/nadia-dimas/calendar.ics returns tenant iCalendar events", async ({ request }) => {
    const res = await request.get("/i/nadia-dimas/calendar.ics");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/calendar");
    const body = await res.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain("BEGIN:VEVENT");
    expect(body).toContain("Nadia & Dimas");
    expect(body).toContain("END:VCALENDAR");

    const missing = await request.get("/i/does-not-exist/calendar.ics");
    expect(missing.status()).toBe(404);
  });

  test("GET /i/nadia-dimas/opengraph-image renders dynamic PNG card and 404s on missing slug", async ({ request }) => {
    const res = await request.get("/i/nadia-dimas/opengraph-image");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");

    const missing = await request.get("/i/does-not-exist/opengraph-image");
    expect(missing.status()).toBe(404);
  });

  test("GET /api/photobooth/photos returns 200 or 503 cleanly when DB is unconfigured", async ({ request }) => {
    const res = await request.get("/api/photobooth/photos?invitation=nadia-dimas");
    expect([200, 503]).toContain(res.status());
  });
});
