import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeAuthNextPath } from "@/src/lib/safe-redirect";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/business/dashboard",
  "/business/onboarding",
  "/onboarding",
  "/platform-admin",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isSecureProxyRequest(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (proto === "https") return true;
  if (proto === "http") return false;
  if (req.nextUrl.protocol === "https:") return true;
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "")
    .split(",")[0]
    ?.trim()
    .toLowerCase();
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/.test(host)) return false;
  return process.env.NODE_ENV === "production";
}

function copyCookies(source: NextResponse, target: NextResponse): NextResponse {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie);
  }
  return target;
}

/**
 * Next.js 16 Proxy for Supabase SSR session refresh & optimistic protected-route redirects.
 * Server Components and API routes remain the authoritative authorization boundary.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return NextResponse.next({ request });
  }

  const { pathname, search } = request.nextUrl;
  const useSecure = isSecureProxyRequest(request);
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            secure: useSecure,
            sameSite: useSecure ? "none" : "lax",
            ...(useSecure ? { partitioned: true } : {}),
          });
        }
      },
    },
  });

  // Always call getUser() to verify and refresh expired access tokens.
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  if (!user && isProtectedPath(pathname)) {
    const nextPath = safeAuthNextPath(`${pathname}${search}`, "/dashboard");
    const loginUrl = new URL(`/login?next=${encodeURIComponent(nextPath)}`, request.url);
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("Cache-Control", "private, no-store");
    return copyCookies(supabaseResponse, redirectRes);
  }

  supabaseResponse.headers.set("Cache-Control", "private, no-store");
  return supabaseResponse;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/business/dashboard/:path*",
    "/business/onboarding/:path*",
    "/onboarding/:path*",
    "/platform-admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
