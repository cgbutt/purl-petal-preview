import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchModal } from "@/components/search/SearchModal";
import { SmoothScrollProvider } from "@/components/layout/SmoothScrollProvider";

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Purl & Petal — handmade crochet & mindful gifting",
  description:
    "An artisanal boutique celebrating handmade crochet creations, botanical bouquets, and heirloom gifts. Consciously crafted in India.",
  keywords: ["crochet flowers", "handmade bouquet", "crochet plushies", "gifting India", "purl and petal"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${plusJakarta.variable}`}>
      <body className="bg-cream text-charcoal antialiased min-h-screen flex flex-col selection:bg-brand-red selection:text-cream">
        <SmoothScrollProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <SearchModal />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
