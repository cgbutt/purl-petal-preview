import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchModal } from "@/components/search/SearchModal";

const cormorant = localFont({
  src: "./fonts/cormorant-garamond-latin.woff2",
  variable: "--font-serif",
  weight: "300 700",
  display: "swap",
});

const plusJakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  variable: "--font-sans",
  weight: "300 700",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#F9EDD4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Nani Ki Dukaan — Handmade crochet flowers, dolls & décor",
  description:
    "Shop handmade crochet flowers, dolls and décor from Nani Ki Dukaan.",
  keywords: ["crochet flowers", "handmade bouquet", "crochet plushies", "gifting India", "nani ki dukaan"],
  icons: { icon: "/assets/nani-ki-dukaan.webp" },
  openGraph: {
    title: "Nani Ki Dukaan — Handmade crochet flowers, dolls & décor",
    description:
      "Shop handmade crochet flowers, dolls and décor from Nani Ki Dukaan.",
    images: ["/assets/nani-ki-dukaan.webp"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nani Ki Dukaan — Handmade crochet flowers, dolls & décor",
    description:
      "Shop handmade crochet flowers, dolls and décor from Nani Ki Dukaan.",
    images: ["/assets/nani-ki-dukaan.webp"],
  },
  other: {
    "page-type": "product",
    "site-kind": "other",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-type="product"
      data-radius="square"
      data-buttons="square"
      data-motion="on"
      className={`${cormorant.variable} ${plusJakarta.variable}`}
    >
      <head>
        <link rel="stylesheet" href="/assets/taste/motion/motion.css" />
      </head>
      <body className="bg-cream text-charcoal antialiased min-h-screen flex flex-col selection:bg-brand-red selection:text-cream">
        <Navbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        <CartDrawer />
        <SearchModal />
      </body>
    </html>
  );
}
