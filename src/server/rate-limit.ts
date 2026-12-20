import "server-only";

import { NextResponse } from "next/server";

/**
 * Sliding-window per-instance rate limiter.
 * Suitable for single-node deployments and immediate burst protection.
 * For horizontally scaled production environments, back this interface with
 * a shared store (Redis / Upstash / Postgres token bucket).
 */
export interface RateLimitRule {
  bucket: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const buckets = new Map<string, number[]>();
const MAX_KEYS = 10_000;

function pruneExpired(now: number, maxWindowMs: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, timestamps] of buckets) {
    const fresh = timestamps.filter((t) => now - t < maxWindowMs);
    if (fresh.length === 0) buckets.delete(key);
    else buckets.set(key, fresh);
  }
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function checkRateLimit(key: string, rule: RateLimitRule, now = Date.now()): RateLimitResult {
  pruneExpired(now, rule.windowMs);
  const fullKey = `${rule.bucket}:${key}`;
  const recent = (buckets.get(fullKey) ?? []).filter((t) => now - t < rule.windowMs);

  if (recent.length >= rule.limit) {
    const oldest = recent[0];
    const retryAfterMs = Math.max(1000, rule.windowMs - (now - oldest));
    buckets.set(fullKey, recent);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  recent.push(now);
  buckets.set(fullKey, recent);
  return {
    allowed: true,
    remaining: Math.max(0, rule.limit - recent.length),
    retryAfterSeconds: 0,
  };
}

export function enforceRateLimit(req: Request, rule: RateLimitRule, extraKey = ""): NextResponse | null {
  const id = extraKey ? `${clientIp(req)}:${extraKey}` : clientIp(req);
  const result = checkRateLimit(id, rule);
  if (result.allowed) return null;

  return NextResponse.json(
    { error: "Terlalu banyak permintaan. Silakan coba lagi nanti." },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfterSeconds) },
    }
  );
}

/** Test helper to clear limiter buckets between unit tests. */
export function __resetRateLimits() {
  buckets.clear();
}
