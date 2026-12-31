import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/src/config/brand";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/templates`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/pricing`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/business`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];

  const templateRoutes: MetadataRoute.Sitemap = TEMPLATE_CATALOG.map((tpl) => ({
    url: `${siteUrl}/templates/${tpl.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...templateRoutes];
}

