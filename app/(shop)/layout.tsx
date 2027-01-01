import { Suspense, type ReactNode } from "react";
import { FloatingBag } from "@/components/floating-bag";
import { Footer } from "@/components/footer";
import { FooterScene, FooterSeam } from "@/components/footer-scene";
import { Header } from "@/components/header";

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="top" style={{ height: 61 }} />}><Header /></Suspense>
      <Suspense>{children}</Suspense>
      <Suspense><Footer scene={<FooterScene />} seam={<FooterSeam />} /></Suspense>
      <Suspense><FloatingBag /></Suspense>
    </>
  );
}
