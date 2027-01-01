"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { rupees } from "@/lib/data";
import { call } from "@/lib/supabase";
import { useLive, useRows } from "@/lib/use-rows";
import { Slider } from "./slider";
import { Icon, Mark, type IconName } from "./ui";

export type PortalLink = { href: string; name: string; icon: IconName; count?: number };

/** The frame of both portals: a side menu, which becomes a row on small screens */
export function Portal({ name, links, note, children }: { name: string; links: PortalLink[]; note?: ReactNode; children: ReactNode }) {
  const path = usePathname();
  // On a small screen the menu is a row: bring the page you are on into it
  const side = useRef<HTMLElement>(null);
  useEffect(() => { side.current!.querySelector("nav [aria-current]")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [path, links.length]);
  return (
    <div className="portal">
      <header className="portal-side" ref={side}>
        <div className="portal-name"><Link href="/" aria-label="Giftd home"><Mark /></Link><b>{name}</b><Link href="/" className="to-shop">View shop</Link></div>
        {links.length > 0 && <Slider as="nav" whole aria-label={name}>{links.map((l) => <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}><Icon name={l.icon} fill={path === l.href} />{l.name}{!!l.count && <em className="dot">{l.count}</em>}</Link>)}</Slider>}
      </header>
      <main className="portal-main">{note}{children}</main>
    </div>
  );
}

export type Stats = { new_orders: number; making: number; month_orders: number; month_value: number; new_requests: number; discussing: number; quoted: number; live_pieces: number; pending_stores?: number; live_stores?: number; people?: number };
type Tile = { name: string; value: string | number; href: string; hot?: boolean };

/** Numbers for the front page. No store means all of Giftd. */
export function Overview({ store, tiles }: { store?: string; tiles: (s: Stats) => { title: string; tiles: Tile[] }[] }) {
  const { data, error, reload } = useRows(`stats-${store ?? "all"}`, () => call<Stats>("portal_stats", { p_store: store ?? null }));
  const filter = store && { filter: `store_id=eq.${store}` };
  useLive([{ table: "orders", ...filter }, { table: "requests", ...filter }], reload);
  return (
    <>
      <h1 className="big">Overview</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <div className="wait" aria-busy="true" />}
      {data && tiles(data).map((g) => (
        <section className="stats" key={g.title}><h2>{g.title}</h2>
          <ul>{g.tiles.map((t) => <li key={t.name}><Link href={t.href} data-hot={t.hot}><b>{t.value}</b><span>{t.name}</span></Link></li>)}</ul>
        </section>
      ))}
    </>
  );
}
export const monthTiles = (s: Stats, href: string): Tile[] => [{ name: "Orders", value: s.month_orders, href }, { name: "Order value", value: rupees(s.month_value), href }];
