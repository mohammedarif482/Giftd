import type { ReactNode } from "react";
import { PartnerPortal } from "@/components/partner";

export const metadata = { title: { default: "Partner portal", template: "%s | Giftd partner" }, robots: { index: false } };
export default function Layout({ children }: { children: ReactNode }) { return <PartnerPortal>{children}</PartnerPortal>; }
