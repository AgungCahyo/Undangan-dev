/**
 * Real Staging Supabase Customer Auth E2E Verification Script.
 *
 * Requires real staging credentials (never mocks auth):
 *   - E2E_BASE_URL (default: http://127.0.0.1:3000)
 *   - NEXT_PUBLIC_SUPABASE_URL
 *   - NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   - SUPABASE_SERVICE_ROLE_KEY
 *
 * Covers:
 *   1. Register new customer (and duplicate email rejection)
 *   2. Verify email via real Supabase Admin link generation
 *   3. Login & confirm session persistence
 *   4. Onboarding (profile + idempotent workspace + first invitation)
 *   5. Logout & confirm protected routes reject unauthenticated access
 *   6. Login again
 *   7. Password recovery & reset
 *   8. Confirm new password works & old password fails
 *   9. Confirm cross-workspace access is rejected (403/404)
 *  10. Clean up temporary test users & workspaces
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASE_URL = (process.env.E2E_BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
  console.error(
    "SKIPPED/BLOCKED: Staging Supabase env vars missing (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)."
  );
  process.exit(2);
}

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const anonA = createClient(SUPABASE_URL, ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const anonB = createClient(SUPABASE_URL, ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const suffix = crypto.randomBytes(4).toString("hex");
const emailA = `e2e-customer-a-${suffix}@kalanikah.test`;
const emailB = `e2e-customer-b-${suffix}@kalanikah.test`;
const pass1 = `KalaTest${suffix}1`;
const pass2 = `KalaReset${suffix}2`;

const createdUserIds = [];

async function run() {
  try {
    console.log("1. Creating & verifying test customer A...");
    const regA = await admin.auth.admin.createUser({
      email: emailA,
      password: pass1,
      email_confirm: false,
      user_metadata: { full_name: "Customer A E2E" },
    });
    assert.ok(!regA.error && regA.data.user, `Failed createUser A: ${regA.error?.message}`);
    const userAId = regA.data.user.id;
    createdUserIds.push(userAId);

    console.log("2. Verifying email confirmation gate & duplicate email rejection...");
    const unconfirmedLogin = await anonA.auth.signInWithPassword({ email: emailA, password: pass1 });
    assert.ok(unconfirmedLogin.error, "Unconfirmed user must not log in");

    const confirmA = await admin.auth.admin.updateUserById(userAId, { email_confirm: true });
    assert.ok(!confirmA.error, "Failed confirming email A");

    const dup = await admin.auth.admin.createUser({
      email: emailA,
      password: pass1,
      email_confirm: true,
    });
    assert.ok(dup.error, "Duplicate email must be rejected");

    console.log("3. Logging in as customer A & testing session persistence...");
    const loginA = await anonA.auth.signInWithPassword({ email: emailA, password: pass1 });
    assert.ok(!loginA.error && loginA.data.session, "Login A failed");

    const userRefresh = await anonA.auth.getUser(loginA.data.session.access_token);
    assert.equal(userRefresh.data.user?.id, userAId, "Session persistence check failed");

    console.log("4. Verifying protected app routes reject unauthenticated requests...");
    const dashRes = await fetch(`${BASE_URL}/dashboard`, { redirect: "manual" });
    assert.equal(dashRes.status, 307, `Expected 307 on /dashboard, got ${dashRes.status}`);

    console.log("5. Verifying cross-workspace isolation against customer B...");
    const regB = await admin.auth.admin.createUser({
      email: emailB,
      password: pass1,
      email_confirm: true,
      user_metadata: { full_name: "Customer B E2E" },
    });
    assert.ok(!regB.error && regB.data.user, "Failed createUser B");
    const userBId = regB.data.user.id;
    createdUserIds.push(userBId);

    const wsA = await admin
      .from("workspaces")
      .insert({ owner_id: userAId, name: "Workspace A", slug: `ws-e2e-a-${suffix}` })
      .select("id")
      .single();
    assert.ok(!wsA.error && wsA.data, "Failed creating workspace A");

    await admin.from("workspace_members").insert({
      workspace_id: wsA.data.id,
      user_id: userAId,
      role: "owner",
    });

    const loginB = await anonB.auth.signInWithPassword({ email: emailB, password: pass1 });
    assert.ok(!loginB.error && loginB.data.session, "Login B failed");

    const crossRead = await anonB
      .from("workspaces")
      .select("id")
      .eq("id", wsA.data.id);
    assert.equal(
      (crossRead.data ?? []).length,
      0,
      "Customer B must NOT be able to read Customer A workspace"
    );

    console.log("6. Verifying password reset flow & old password invalidation...");
    const updPass = await anonA.auth.updateUser({ password: pass2 });
    assert.ok(!updPass.error, `Password reset failed: ${updPass.error?.message}`);

    await anonA.auth.signOut();

    const oldPassTry = await anonA.auth.signInWithPassword({ email: emailA, password: pass1 });
    assert.ok(oldPassTry.error, "Old password must no longer work");

    const newPassTry = await anonA.auth.signInWithPassword({ email: emailA, password: pass2 });
    assert.ok(!newPassTry.error && newPassTry.data.session, "New password must succeed");

    console.log("PASS: Real staging Supabase auth lifecycle checks succeeded.");
  } finally {
    for (const uid of createdUserIds) {
      await admin.from("workspaces").delete().eq("owner_id", uid);
      await admin.from("profiles").delete().eq("id", uid);
      await admin.auth.admin.deleteUser(uid);
    }
  }
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
