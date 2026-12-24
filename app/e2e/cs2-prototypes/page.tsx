import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cs2PrototypesWorkbench } from "@/src/components/e2e/Cs2PrototypesWorkbench";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Classic Signature v2 Creative Prototypes",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ view?: string }>;
}

export default async function Cs2PrototypesPage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const sp = await searchParams;
  const raw = sp.view?.trim();
  const view =
    raw === "cover-a" || raw === "cover-b" || raw === "cover-c"
      ? raw
      : "prototypes";

  return <Cs2PrototypesWorkbench view={view} />;
}
