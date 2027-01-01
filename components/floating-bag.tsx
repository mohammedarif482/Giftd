"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShop } from "./shop";
import { Icon } from "./ui";

// On every page except the bag itself, where it would link to the page you are on and sit over the checkout form, and
// messages, where it would sit over the Send button
export function FloatingBag() {
  const { count } = useShop();
  if (["/bag", "/messages"].includes(usePathname())) return null;
  return <Link href="/bag" className="float-bag" aria-label={`Bag, ${count} ${count === 1 ? "piece" : "pieces"}`}><Icon name="bag" fill={count > 0} />{count > 0 && <em>{count > 99 ? "99+" : count}</em>}</Link>;
}
