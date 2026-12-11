import type { Metadata, Viewport } from "next";
import {
  Jost,
  Newsreader,
  Playfair_Display,
  Cinzel,
  Great_Vibes,
  Poppins,
  Cormorant_Garamond,
  Work_Sans,
  EB_Garamond,
  Abril_Fatface,
  Dancing_Script,
  Sacramento,
  Special_Elite,
  Courier_Prime,
  Manrope,
} from "next/font/google";
import { PwaRegister } from "@/components/PwaRegister";
import { CookieNotice } from "@/components/CookieNotice";
import { getLocale } from "@/lib/i18n";
import "./globals.css";

// Eine Schriftfamilie fuer Ueberschriften (Newsreader, aufrecht; die zweite
// Zeile grosser Ueberschriften kursiv) und eine fuer Text und Bedienung (Jost).
// Mehr Schriften gibt es auf den eigenen Seiten bewusst nicht (Nutzerwunsch:
// einheitlich, nicht "zusammengewuerfelt"). --font-accent, --font-fraunces und
// --font-karla zeigen in globals.css auf diese beiden.
const newsreader = Newsreader({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});
const jost = Jost({ variable: "--font-body", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"] });

// Kuratierte Zusatz-Schriften fuer die Design-Anpassung (Vorlagen-Editor
// ohne Anmeldung) — bewusst eine kleine, kuratierte Auswahl statt eines
// vollen Font-Pickers, damit jede Kombination gut aussieht.
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], weight: ["500", "700"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["500", "700"] });
const greatVibes = Great_Vibes({ variable: "--font-script", subsets: ["latin"], weight: ["400"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600"] });
// "Cormorant" und "Work Sans" in der Schriftart-Auswahl (src/lib/fonts.ts)
// zeigten bislang faelschlich auf --font-display/--font-body (App-Chrom-
// Schriften) statt auf eigene Fonts — dadurch aenderte diese Auswahl
// sichtbar nichts auf der Einladungskarte.
const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});
const workSans = Work_Sans({ variable: "--font-worksans", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"] });
// Erweiterte Schriftbibliothek fuer den WYSIWYG-Editor (kategorisiert in
// src/lib/fonts.ts: Modern/Klassisch/Schreibmaschine/Handschrift/Auffaellig)
// — bewusst nur "latin", wie bei den bestehenden Cinzel/Playfair/Great-Vibes/
// Poppins-Schriften oben, da diese dekorativen/Schreibmaschinen-Schriften
// kein "latin-ext" anbieten.
const ebGaramond = EB_Garamond({ variable: "--font-garamond", subsets: ["latin"], weight: ["500", "600"] });
const abrilFatface = Abril_Fatface({ variable: "--font-abril", subsets: ["latin"], weight: ["400"] });
const dancingScript = Dancing_Script({ variable: "--font-dancing", subsets: ["latin"], weight: ["500", "700"] });
const sacramento = Sacramento({ variable: "--font-sacramento", subsets: ["latin"], weight: ["400"] });
const specialElite = Special_Elite({ variable: "--font-special-elite", subsets: ["latin"], weight: ["400"] });
const courierPrime = Courier_Prime({ variable: "--font-courier-prime", subsets: ["latin"], weight: ["400", "700"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"] });


const title = "einladi – Digital Event Studio";
const description =
  "Fotos, Videos & Gästebuch digital sammeln — plus digitale Einladungen und Event-Webseiten für Hochzeiten, Geburtstage, Familienfeiern und Business-Events.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title,
  description,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "einladi",
  },
  openGraph: {
    type: "website",
    locale: "de_DE",
    siteName: "einladi",
    title,
    description,
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#faf8f4",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className={`${newsreader.variable} ${jost.variable} ${playfair.variable} ${cinzel.variable} ${greatVibes.variable} ${poppins.variable} ${cormorantGaramond.variable} ${workSans.variable} ${ebGaramond.variable} ${abrilFatface.variable} ${dancingScript.variable} ${sacramento.variable} ${specialElite.variable} ${courierPrime.variable} ${manrope.variable}`}
    >
      <body>
        {children}
        <PwaRegister />
        <CookieNotice />
      </body>
    </html>
  );
}
