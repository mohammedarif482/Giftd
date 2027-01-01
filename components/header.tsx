"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { wordmark } from "@/lib/data";
import { SearchInput } from "./search-input";
import { ProfileMenu } from "./profile-menu";
import { useAuth } from "./auth";
import { Icon, Mark } from "./ui";

export function Header() {
  const params = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const unread = useAuth().unread.buying;
  // The search box works on whichever of these pages you are on. From anywhere else it searches the home page.
  const searched = path === "/" || path === "/explore";
  const current = searched ? params.get("q") ?? "" : "";
  const [text, setText] = useState(current);
  useEffect(() => setText(current), [current]);
  // While the hero is on the page the header is clear until the hero starts to scroll ("on"), white once something moves under it
  // ("moved"), and takes over the hero's search when that has scrolled away ("past").
  const market = path === "/";
  const [seen, setSeen] = useState("");
  useEffect(() => {
    const look = () => {
      const el = market && document.querySelector(".hero-search");
      // A hero that is still streaming in is in the document but not laid out yet
      if (!el || !el.getClientRects().length) return setSeen("");
      setSeen(el.getBoundingClientRect().bottom < 60 ? "past" : el.closest(".hero")!.getBoundingClientRect().top < -4 ? "moved" : "on");
    };
    look();
    addEventListener("scroll", look, { passive: true });
    const size = new ResizeObserver(look);
    size.observe(document.body);
    return () => { removeEventListener("scroll", look); size.disconnect(); };
  }, [market, current]);
  // Before the first look, assume the top of the page
  const hero = seen || (market && !current ? "on" : undefined);
  const go = (q: string) => {
    const next = new URLSearchParams(searched ? params.toString() : "");
    if (q.trim()) next.set("q", q.trim()); else next.delete("q");
    next.delete("view"); // a new search starts on All
    const s = next.toString();
    const to = searched ? path : "/";
    router.push(s ? `${to}?${s}` : to);
  };
  return (
    <header className="top" data-hero={hero}>
      <div className="wrap top-row">
        <Link href="/" className="logo" aria-label="Giftd home"><Mark /><img src={wordmark} alt="" /></Link>
        <form className="search mid" role="search" onSubmit={(e) => { e.preventDefault(); go(text); }}>
          <Icon name="search" />
          <SearchInput value={text} onChange={setText} onSearch={(q) => { setText(q); go(q); }} />
          {text && <button type="button" aria-label="Clear search" onClick={() => { setText(""); if (current) go(""); }}><Icon name="close" /></button>}
        </form>
        <nav className="actions" aria-label="Your account">
          <Link href="/explore" aria-label="Explore" data-on={path === "/explore"}><Icon name="explore" fill={path === "/explore"} /><span>Explore</span></Link>
          <Link href="/messages" aria-label={unread ? `Messages, ${unread} unread` : "Messages"} data-on={path === "/messages"}><Icon name="chat" fill={path === "/messages"} /><span>Messages</span>{unread > 0 && <em className="dot">{unread}</em>}</Link>
          <ProfileMenu path={path} />
        </nav>
      </div>
    </header>
  );
}
