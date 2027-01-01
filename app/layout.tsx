import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@fontsource-variable/figtree";
import "./globals.css";
import "./portal.css";
import { AuthProvider } from "@/components/auth";
import { CatalogueProvider } from "@/components/catalogue";
import { ShopProvider } from "@/components/shop";
import { loadCatalogue } from "@/lib/catalogue";

export const metadata: Metadata = { title: { default: "Giftd", template: "%s | Giftd" }, description: "Handmade pieces, bought straight from the person making them." };
export const viewport: Viewport = { themeColor: "#ffffff" };

// What the shop and both portals share. Each has its own layout inside this one.
export default async function RootLayout({ children }: { children: ReactNode }) {
  const { stores, pieces, home } = await loadCatalogue();
  // Browser extensions can add attributes to <html> before React starts. This covers that one element only.
  return (
    <html lang="en" suppressHydrationWarning><body>
      <CatalogueProvider stores={stores} pieces={pieces} home={home}><AuthProvider><ShopProvider><Suspense>{children}</Suspense></ShopProvider></AuthProvider></CatalogueProvider>
    </body></html>
  );
}
