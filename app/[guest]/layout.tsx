import type { Metadata } from "next";
import { invitation } from "@/src/data/invitation";

const { meta, wedding, couple } = invitation;
const pageTitle = `${meta.title} | ${wedding.displayDate}`;

export const metadata: Metadata = {
  title: pageTitle,
  description: meta.description,
  keywords: [
    "undangan pernikahan",
    "wedding invitation",
    couple.groom.name,
    couple.bride.name,
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: meta.title,
    title: pageTitle,
    description: meta.description,
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: meta.description,
  },
};

export default function GuestInvitationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
