import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OnboardingClient } from "@/src/components/onboarding/OnboardingClient";

export const metadata: Metadata = {
  title: "Onboarding Preview Harness",
  robots: { index: false, follow: false },
};

export default function E2EOnboardingPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <OnboardingClient
      initialTemplateKey="editorial-gold"
      hasPreselectedTemplate={true}
      hasExistingInvitations={false}
    />
  );
}
