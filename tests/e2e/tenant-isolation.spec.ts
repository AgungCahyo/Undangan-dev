import { test, expect } from "@playwright/test";

/**
 * Multi-tenant & RLS regression suite.
 * Requires a dedicated STAGING Supabase project (never run against production).
 * Tests stay explicitly skipped until staging env vars are provided so there
 * are zero mock backends or false-green passes.
 */
const STAGING_URL = process.env.TEST_SUPABASE_URL;
const STAGING_ANON_KEY = process.env.TEST_SUPABASE_ANON_KEY;
const TENANT_A_TOKEN = process.env.TEST_TENANT_A_JWT;
const TENANT_B_TOKEN = process.env.TEST_TENANT_B_JWT;
const TENANT_B_INVITATION_ID = process.env.TEST_TENANT_B_INVITATION_ID;

const hasAnonEnv = Boolean(STAGING_URL && STAGING_ANON_KEY);
const hasTenantEnv = Boolean(
  hasAnonEnv && TENANT_A_TOKEN && TENANT_B_TOKEN && TENANT_B_INVITATION_ID
);

test.describe("Anonymous RLS regression checks (staging only)", () => {
  test.skip(!hasAnonEnv, "Set TEST_SUPABASE_URL and TEST_SUPABASE_ANON_KEY against staging.");

  test("anon cannot SELECT rsvp_guests rows", async ({ request }) => {
    const res = await request.get(`${STAGING_URL}/rest/v1/rsvp_guests?select=*`, {
      headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${STAGING_ANON_KEY!}` },
    });
    const rows = (await res.json().catch(() => [])) as unknown[];
    expect(res.status() === 401 || res.status() === 403 || rows.length === 0).toBe(true);
  });

  test("anon cannot SELECT guest_links access_token, phone, or bulk rows", async ({ request }) => {
    const res = await request.get(`${STAGING_URL}/rest/v1/guest_links?select=slug,access_token,phone`, {
      headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${STAGING_ANON_KEY!}` },
    });
    expect([401, 403]).toContain(res.status());
  });

  test("anon cannot read hidden or pending wishes", async ({ request }) => {
    const res = await request.get(
      `${STAGING_URL}/rest/v1/wishes?select=id,status&status=in.(pending,hidden)`,
      { headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${STAGING_ANON_KEY!}` } }
    );
    const rows = (await res.json().catch(() => [])) as unknown[];
    expect(res.status() === 401 || res.status() === 403 || rows.length === 0).toBe(true);
  });

  test("anon cannot INSERT photobooth_photos with status=approved", async ({ request }) => {
    const id = "22222222-2222-4222-8222-222222222222";
    const res = await request.post(`${STAGING_URL}/rest/v1/photobooth_photos`, {
      headers: {
        apikey: STAGING_ANON_KEY!,
        Authorization: `Bearer ${STAGING_ANON_KEY!}`,
        "content-type": "application/json",
      },
      data: { id, guest_name: "Bypass", storage_path: `${id}.jpg`, consent: true, status: "approved" },
    });
    expect([401, 403, 400]).toContain(res.status());
  });
});

test.describe("Cross-tenant isolation checks (Milestone 1B+ staging)", () => {
  test.skip(
    !hasTenantEnv,
    "Requires TEST_TENANT_A_JWT, TEST_TENANT_B_JWT, and TEST_TENANT_B_INVITATION_ID."
  );

  test("Tenant A cannot read Tenant B photobooth_photos", async ({ request }) => {
    const res = await request.get(
      `${STAGING_URL}/rest/v1/photobooth_photos?select=*&invitation_id=eq.${TENANT_B_INVITATION_ID}`,
      { headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${TENANT_A_TOKEN!}` } }
    );
    const rows = (await res.json().catch(() => [])) as unknown[];
    expect(res.status() === 403 || rows.length === 0).toBe(true);
  });

  test("Tenant A cannot delete Tenant B storage object", async ({ request }) => {
    const res = await request.delete(
      `${STAGING_URL}/storage/v1/object/photobooth/invitations/${TENANT_B_INVITATION_ID}/photos/nonexistent.jpg`,
      { headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${TENANT_A_TOKEN!}` } }
    );
    expect([400, 403, 404]).toContain(res.status());
  });

  test("Tenant A cannot read Tenant B RSVP, guest_links, wishes, or rundown_items", async ({ request }) => {
    for (const table of ["rsvp_guests", "guest_links", "wishes", "rundown_items"]) {
      const res = await request.get(
        `${STAGING_URL}/rest/v1/${table}?select=*&invitation_id=eq.${TENANT_B_INVITATION_ID}`,
        { headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${TENANT_A_TOKEN!}` } }
      );
      const rows = (await res.json().catch(() => [])) as unknown[];
      expect(res.status() === 403 || rows.length === 0, `Leak on ${table}`).toBe(true);
    }
  });
});

test.describe("Phase 7 & 8 Reseller and White-Label RLS checks (staging only)", () => {
  test.skip(!hasAnonEnv, "Set TEST_SUPABASE_URL and TEST_SUPABASE_ANON_KEY against staging.");

  test("anon cannot SELECT customers, reseller_orders, invitation_edit_links, or tenant_template_settings", async ({ request }) => {
    for (const table of [
      "customers",
      "reseller_orders",
      "invitation_edit_links",
      "tenant_template_settings",
    ]) {
      const res = await request.get(`${STAGING_URL}/rest/v1/${table}?select=*`, {
        headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${STAGING_ANON_KEY!}` },
      });
      const rows = (await res.json().catch(() => [])) as unknown[];
      expect(res.status() === 401 || res.status() === 403 || rows.length === 0, `Anon leak on ${table}`).toBe(true);
    }
  });

  test("anon cannot read domain verification tokens from public.domains", async ({ request }) => {
    const res = await request.get(`${STAGING_URL}/rest/v1/domains?select=hostname,verification_token`, {
      headers: { apikey: STAGING_ANON_KEY!, Authorization: `Bearer ${STAGING_ANON_KEY!}` },
    });
    const rows = (await res.json().catch(() => [])) as Array<{ verification_token?: string | null }>;
    const leaked = Array.isArray(rows) && rows.some((r) => Boolean(r.verification_token));
    expect(res.status() === 401 || res.status() === 403 || !leaked).toBe(true);
  });
});
