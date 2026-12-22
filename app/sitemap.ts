import type { MetadataRoute } from "next";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://kalanikah.id").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/templates`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
  ];

  const templateRoutes: MetadataRoute.Sitemap = TEMPLATE_CATALOG.map((tpl) => ({
    url: `${SITE_URL}/templates/${tpl.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...templateRoutes];
}
