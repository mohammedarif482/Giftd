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

// Coloured in by hand: one side bigger than the other, a wobbly edge, and streaks the crayon missed
const DrawnHeart = () => (
  <svg className="drawn-heart" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M22.6 13.2 20.9 10.4 18.7 8.6 16.2 7 13.4 6.7 10.3 7.1 7.6 8.3 5.2 10.6 3.4 13.3 2.9 16.5 2.3 19.4 3.5 22.9 4.6 26 7.1 29.3 9 32.4 12.2 35.2 14.4 38.3 17.6 40.7 19.5 43.3 22.9 46.2 25.4 43 28.3 40.4 30.5 36.9 33.9 33.4 36 29.8 39.3 26.1 41.2 22.3 43.9 18.4 44.8 14.3 45.6 10.5 44.3 7.1 42.2 4.1 38.9 2.2 35.3 1.9 31.7 2.7 28.6 4.5 25.9 7 24 9.9Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M40.6 9.4 33.8 17.6M38.9 18.6 27.4 32.6M24.4 21.2 14.6 32.4" fill="none" stroke="var(--bg)" strokeWidth="2.3" strokeLinecap="round" />
    <path d="M12.8 11.6 8.2 17.2M15.2 15.8 11 21.4M30.6 7.6 28 10.6M24.4 36.8 22 39.6" fill="none" stroke="var(--bg)" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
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
      <div className="foot-bar"><div className="wrap"><p>{signOff} <DrawnHeart /></p><p><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>© 2026 Giftd. All rights reserved</p></div></div>
    </footer>
  );
}
