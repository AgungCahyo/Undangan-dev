import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/src/config/brand";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/templates", "/pricing", "/business"],
        disallow: [
          "/dashboard",
          "/api/",
          "/admin",
          "/platform-admin",
          "/business/dashboard",
          "/business/onboarding",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/onboarding",
          "/share/",
          "/e2e/",
        ],
      },
    ],
    host: siteUrl,
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

