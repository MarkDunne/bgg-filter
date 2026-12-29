import type { Metadata } from "next";
import { ExperimentScript } from "@/components/experiment-script";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { GAME_COUNT } from "@/lib/game-count";
import { SITE_URL, SITE_NAME, SITE_TITLE } from "@/lib/site";
import { PageViews } from "@/components/page-views";
import "./globals.css";

// "optional" keeps the text still: a font that isn't there when the page is first drawn waits for the
// next page load, instead of breaking the lines anew. The last fallback is for phones without Arial.
const fraunces = Fraunces({
  variable: "--font-display-serif",
  subsets: ["latin"],
  display: "optional",
  fallback: ["serif"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-body",
  subsets: ["latin"],
  display: "optional",
  fallback: ["sans-serif"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  display: "optional",
  fallback: ["monospace"],
});

// Not in site.ts, which the browser loads as well
const SITE_DESCRIPTION = `Find a board game that suits your group. Filter ${GAME_COUNT} top-rated games by number of players, play time and complexity, and see the best rated at every level.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "find a board game",
    "board game finder",
    "best board games by complexity",
    "pareto optimal board games",
    "goldilocks board game score",
    "boardgamegeek complexity rating",
    "board games by player count",
    "best rated board games",
    "board game recommendations",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  verification: {
    google: "hIClPm2BruSvGVGWhfg8COQwGok0hkV6OCXa-iHJiCs",
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  // Title, description and picture come from each page's Open Graph tags.
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    applicationCategory: "EntertainmentApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
  };

  return (
    // A running A/B test marks <html> before React starts, which React would warn about.
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} font-sans antialiased`}
      >
        <ExperimentScript />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <PageViews />
        {children}
      </body>
    </html>
  );
}
