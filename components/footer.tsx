"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { categories, grain, type Store } from "@/lib/data";
import { occasions } from "@/lib/explore";
import { useCatalogue } from "./catalogue";
import { Icon } from "./ui";

const email = "hello@giftd.me";
const instagram = { name: "@giftd.me", href: "https://www.instagram.com/giftd.me/" };

// The line at the very bottom. Change the words here.
const signOff = "Featuring Giftd talents, one handmade piece at a time";

const groups = (stores: Store[]) => [
  { name: "Shop", links: [{ name: "Explore all", href: "/explore" }, ...categories.map((c) => ({ name: c.name, href: `/?category=${c.id}#shelves` }))] },
  { name: "Occasions", links: occasions.map((o) => ({ name: o.name, href: `/explore?occasion=${o.id}` })) },
  { name: "Artisans", links: stores.slice(0, 6).map((s) => ({ name: s.maker, href: `/stores/${s.slug}` })) },
  { name: "Yours", links: [{ name: "Orders", href: "/orders" }, { name: "Messages", href: "/messages" }, { name: "Wishlist", href: "/wishlist" }, { name: "Bag", href: "/bag" }, { name: "Account", href: "/account" }, { name: "Preferences", href: "/preferences" }, { name: "Sell on Giftd", href: "/partner" }] },
];

const Contact = () => (
  <>
    <a href={`mailto:${email}`}><Icon name="mail" />{email}</a>
    <a href={instagram.href} target="_blank" rel="noopener noreferrer" aria-label={`Giftd on Instagram, ${instagram.name}, opens in a new tab`}><Icon name="instagram" />{instagram.name}</a>
  </>
);

// The sky slides a little behind the street as the pointer moves
const lean = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  e.currentTarget.style.setProperty("--lean", (e.clientX / innerWidth - 0.5).toFixed(3));
};

/** scene and seam come in from the layout, already drawn on the server */
export function Footer({ scene, seam }: { scene: ReactNode; seam: ReactNode }) {
  const { stores } = useCatalogue();
  // Someone paying should not be pulled away, so the bag only gets a way to ask for help
  if (usePathname() === "/bag") return <footer className="foot-quiet"><div className="wrap"><span>Need a hand with your order?</span><Contact /></div></footer>;
  return (
    <footer className="foot" style={{ "--paper": `url(${grain("paper")})` } as CSSProperties} onPointerMove={lean}>
      <div className="wrap foot-in">
        <div className="foot-say"><p>Handmade pieces, bought straight from the person making them.</p><div className="foot-contact"><Contact /></div></div>
        <nav aria-label="Footer">
          {groups(stores).map((g) => <div key={g.name}><h2>{g.name}</h2><ul>{g.links.map((l) => <li key={l.href}><Link href={l.href}>{l.name}</Link></li>)}</ul></div>)}
        </nav>
      </div>
      {scene}
      {seam}
      <div className="foot-bar"><div className="wrap"><p>{signOff} <span aria-hidden="true">♥</span></p><p>© 2026 Giftd</p></div></div>
    </footer>
  );
}
