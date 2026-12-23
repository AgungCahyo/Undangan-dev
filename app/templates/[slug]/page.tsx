import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";
import { TemplatePreviewClient } from "@/src/components/templates/TemplatePreviewClient";
import { BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = getTemplateCatalogItem(slug);
  if (!item) return { title: "Template Tidak Ditemukan" };

  return {
    title: `Pratinjau ${item.label} — Template Undangan ${BRAND_NAME}`,
    description: item.description,
  };
}

export default async function TemplatePreviewPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { from } = await searchParams;
  const item = getTemplateCatalogItem(slug);
  if (!item) {
    notFound();
  }

  const returnContext =
    from === "dashboard" ? "dashboard" : from === "business" ? "business" : "public";

  return (
    <TemplatePreviewClient
      slug={item.slug}
      label={item.label}
      tagline={item.tagline}
      document={item.document}
      returnContext={returnContext}
    />
  );
}
