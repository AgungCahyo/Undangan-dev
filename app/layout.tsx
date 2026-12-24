import type { Metadata } from "next";
import {
  Antonio,
  Bodoni_Moda,
  Bricolage_Grotesque,
  Chivo,
  Cinzel,
  Cormorant_Garamond,
  DM_Sans,
  EB_Garamond,
  Fraunces,
  Gilda_Display,
  IBM_Plex_Mono,
  Instrument_Serif,
  Italiana,
  La_Belle_Aurore,
  Libre_Baskerville,
  Lora,
  Manrope,
  Marcellus,
  Oswald,
  Outfit,
  Pinyon_Script,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Source_Serif_4,
  Space_Mono,
  Syne,
  Unbounded,
} from "next/font/google";
import { ClientLayout } from "@/src/components/ClientLayout";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";
import { defaultTheme, getThemeCss, getThemeInitScript } from "../src/data/theme";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
  preload: false,
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  preload: false,
});

const lora = Lora({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pinyon",
  display: "swap",
  preload: false,
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
  preload: false,
});

const marcellus = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marcellus",
  display: "swap",
  preload: false,
});

const baskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-baskerville",
  display: "swap",
  preload: false,
});

const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
  display: "swap",
  preload: false,
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-mono",
  display: "swap",
  preload: false,
});

const italiana = Italiana({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-italiana",
  display: "swap",
  preload: false,
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
  preload: false,
});

const gilda = Gilda_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-gilda",
  display: "swap",
  preload: false,
});

const laBelle = La_Belle_Aurore({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-la-belle",
  display: "swap",
  preload: false,
});

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
  preload: false,
});

const syne = Syne({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
  preload: false,
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-bricolage",
  display: "swap",
  preload: false,
});

const antonio = Antonio({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-antonio",
  display: "swap",
  preload: false,
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
  preload: false,
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-oswald",
  display: "swap",
  preload: false,
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
  preload: false,
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-unbounded",
  display: "swap",
  preload: false,
});

const chivo = Chivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-chivo",
  display: "swap",
  preload: false,
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
  preload: false,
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
      className={`scroll-smooth ${cormorant.variable} ${dmSans.variable} ${playfair.variable} ${cinzel.variable} ${jakarta.variable} ${lora.variable} ${pinyon.variable} ${bodoni.variable} ${marcellus.variable} ${baskerville.variable} ${fraunces.variable} ${sourceSerif.variable} ${ibmMono.variable} ${italiana.variable} ${outfit.variable} ${gilda.variable} ${laBelle.variable} ${ebGaramond.variable} ${syne.variable} ${bricolage.variable} ${antonio.variable} ${instrumentSerif.variable} ${oswald.variable} ${manrope.variable} ${unbounded.variable} ${chivo.variable} ${spaceMono.variable}`}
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
