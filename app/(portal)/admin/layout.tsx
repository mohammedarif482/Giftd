import type { ReactNode } from "react";
import { AdminPortal } from "@/components/admin";

export const metadata = { title: { default: "Admin", template: "%s | Giftd admin" }, robots: { index: false } };
export default function Layout({ children }: { children: ReactNode }) { return <AdminPortal>{children}</AdminPortal>; }
