import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import { ClientLayout } from "@/src/components/ClientLayout";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";
import { defaultTheme, getThemeCss, getThemeInitScript } from "../src/data/theme";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-sans",
  display: "swap",
});

const defaultDescription =
  "Platform undangan pernikahan digital untuk membuat, menyesuaikan secara visual, mengelola tamu, RSVP, ucapan, dan PhotoBooth dalam satu ruang kerja.";

export const metadata: Metadata = {
  title: BRAND_META_SUFFIX,
  description: defaultDescription,
  applicationName: BRAND_NAME,
  keywords: [
    "undangan pernikahan digital",
    "website undangan pernikahan",
    "template undangan pernikahan",
    "RSVP pernikahan",
    BRAND_NAME,
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: BRAND_NAME,
    title: BRAND_META_SUFFIX,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND_META_SUFFIX,
    description: defaultDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-theme={defaultTheme}
      suppressHydrationWarning
      className={`scroll-smooth ${cormorant.variable} ${dmSans.variable}`}
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: getThemeCss() }} />
        <script
          dangerouslySetInnerHTML={{
            __html: getThemeInitScript(),
          }}
        />
      </head>
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
