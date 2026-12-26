import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/components/Cart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Analytics from "@/components/Analytics";
import { SITE_URL, getProducts, getPromo, getSettings, payText, peso } from "@/lib/shop";

export const revalidate = 60; // product and settings changes in AV-AR show within a minute

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "AV Fragrance — Perfume for Him and Her in the Philippines | Define Your Presence", template: "%s | AV Fragrance" },
  description: "AV Fragrance by Rolan & Shon: affordable luxury fragrances for him and for her in the Philippines. Shop online, pay by GCash, delivered to your door.",
  keywords: ["men's perfume Philippines", "women's perfume Philippines", "affordable perfume Philippines", "affordable luxury perfume", "AV Fragrance"],
  openGraph: { type: "website", siteName: "AV Fragrance", locale: "en_PH", title: "AV Fragrance — Define Your Presence", description: "Affordable luxury fragrances for him and for her in the Philippines." },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#101010" };

// Applies the saved theme before the page paints (no flash). Dark is the default.
const THEME_BOOT = `try{if(localStorage.getItem('avf-theme')==='light')document.documentElement.classList.add('light')}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, promo, products] = await Promise.all([getSettings(), getPromo(), getProducts()]);
  // the regular price shown crossed out in the promo bar, when every scent has the same price (₱399)
  const prices = [...new Set(products.filter((p) => !p.is_demo).flatMap((p) => p.variants.map((v) => v.price)))];
  const regular = prices.length === 1 ? prices[0] : null;
  const ship = s.free_shipping_min ? `Free shipping on orders of ${peso(s.free_shipping_min)} or more` : s.ship_fee_metro === 0 ? "Free delivery in Metro Manila · We ship nationwide" : "We ship nationwide";
  return (
    <html lang="en-PH" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <CartProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-3">Skip to content</a>
          <Header notice={`Pay by ${payText(s)} · ${ship}`} promo={promo} regular={regular} />
          <main id="main">{children}</main>
          <Footer s={s} />
        </CartProvider>
        <Analytics />
      </body>
    </html>
  );
}
