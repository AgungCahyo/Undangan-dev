import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MusicStudioE2EHarness } from "@/src/components/e2e/MusicStudioE2EHarness";

export const metadata: Metadata = {
  title: "Music Library Sync Studio Test Harness",
  robots: { index: false, follow: false },
};

export default function E2EMusicStudioPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <MusicStudioE2EHarness />;
}
