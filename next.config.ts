import type { NextConfig } from "next";

function resolveSupabaseHost(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return null;
  try {
    return new URL(raw).hostname;
  } catch {
    return null;
  }
}

const extraHost = resolveSupabaseHost();

const isVercel = Boolean(process.env.VERCEL);

const nextConfig: NextConfig = {
  ...(isVercel ? {} : { output: "standalone" }),
  allowedDevOrigins: ["localhost", "127.0.0.1", "**.run.app"],
  images: {
    localPatterns: [
      {
        pathname: "/images/**",
        search: "?v=20261230",
      },
      {
        pathname: "/images/**",
        search: "?v=20260820",
      },
      {
        pathname: "/images/**",
        search: "",
      },
      {
        pathname: "/assets/wedding/**",
        search: "",
      },
      {
        pathname: "/assets/wedding/**",
      },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      ...(extraHost
        ? [
            {
              protocol: "https" as const,
              hostname: extraHost,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
