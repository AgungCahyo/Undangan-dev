import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  __resetRateLimits,
  checkRateLimit,
  clientIp,
  enforceRateLimit,
} from "./rate-limit";

describe("rate-limit", () => {
  beforeEach(() => {
    __resetRateLimits();
  });

  it("allows requests within limit and blocks once exceeded with retryAfterSeconds", () => {
    const rule = { bucket: "test-bucket", limit: 2, windowMs: 10_000 };

    const first = checkRateLimit("ip-1", rule, 1_000);
    expect(first).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });

    const second = checkRateLimit("ip-1", rule, 2_000);
    expect(second).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });

    const blocked = checkRateLimit("ip-1", rule, 3_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(8);
  });

  it("isolates limits across keys and recovers after window expiry", () => {
    const rule = { bucket: "window-bucket", limit: 1, windowMs: 5_000 };

    expect(checkRateLimit("ip-a", rule, 1_000).allowed).toBe(true);
    expect(checkRateLimit("ip-a", rule, 2_000).allowed).toBe(false);
    expect(checkRateLimit("ip-b", rule, 2_000).allowed).toBe(true);
    expect(checkRateLimit("ip-a", rule, 6_001).allowed).toBe(true);
  });

  it("extracts client IP from x-forwarded-for or x-real-ip", () => {
    const fwdReq = new Request("http://localhost:3000/api/test", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    expect(clientIp(fwdReq)).toBe("203.0.113.10");

    const realReq = new Request("http://localhost:3000/api/test", {
      headers: { "x-real-ip": "198.51.100.5" },
    });
    expect(clientIp(realReq)).toBe("198.51.100.5");

    const bareReq = new Request("http://localhost:3000/api/test");
    expect(clientIp(bareReq)).toBe("unknown");
  });

  it("returns 429 with Retry-After header when enforceRateLimit triggers", () => {
    const rule = { bucket: "http-bucket", limit: 1, windowMs: 60_000 };
    const req = new Request("http://localhost:3000/api/wishes", {
      headers: { "x-forwarded-for": "192.0.2.42" },
    });

    expect(enforceRateLimit(req, rule)).toBeNull();
    const res = enforceRateLimit(req, rule);
    expect(res).not.toBeNull();
    expect(res?.status).toBe(429);
    expect(Number(res?.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
  });
});
