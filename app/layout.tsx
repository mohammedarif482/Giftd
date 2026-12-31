import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@fontsource-variable/figtree";
import "./globals.css";
import { FloatingBag } from "@/components/floating-bag";
import { Footer } from "@/components/footer";
import { FooterScene, FooterSeam } from "@/components/footer-scene";
import { Header } from "@/components/header";
import { ShopProvider } from "@/components/shop";

export const metadata: Metadata = { title: { default: "Giftd", template: "%s | Giftd" }, description: "Handmade pieces, bought straight from the person making them." };
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  // Browser extensions can add attributes to <html> before React starts. This covers that one element only.
  return (
    <html lang="en" suppressHydrationWarning><body><ShopProvider>
      <Suspense fallback={<div className="top" style={{ height: 61 }} />}><Header /></Suspense>
      <Suspense>{children}</Suspense>
      <Suspense><Footer scene={<FooterScene />} seam={<FooterSeam />} /></Suspense>
      <Suspense><FloatingBag /></Suspense>
    </ShopProvider></body></html>
  );
}
