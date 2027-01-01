"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Gate, useAuth } from "./auth";
import { Inbox } from "./inbox";
import { OrderList } from "./orders";
import { PieceList } from "./piece-list";
import { monthTiles, Overview, Portal } from "./portal";
import { ApplyForm } from "./store-editor";
import { StoryList } from "./story-list";
import { Icon } from "./ui";

/** Everything under /partner. Its pages only ever show for someone with a store that wasn't turned down. */
export function PartnerPortal({ children }: { children: ReactNode }) {
  const { store, unread } = useAuth();
  const inside = store && store.status !== "rejected";
  const links = inside ? [
    { href: "/partner", name: "Overview", icon: "overview" as const }, { href: "/partner/requests", name: "Requests", icon: "chat" as const, count: unread.selling },
    { href: "/partner/orders", name: "Orders", icon: "orders" as const }, { href: "/partner/pieces", name: "Pieces", icon: "gift" as const }, { href: "/partner/stories", name: "Stories", icon: "photo" as const }, { href: "/partner/store", name: "Your store", icon: "store" as const },
  ] : [];
  const note = store?.status === "pending" ? <p className="notice"><b>Waiting for approval.</b> You can add your pieces now. They go on sale when Giftd approves your store.</p>
    : store?.status === "paused" ? <p className="notice"><b>Your store is paused,</b> so buyers can’t see it. You can still finish open orders and requests.{store.review_note && ` From Giftd: ${store.review_note}`}</p> : undefined;
  return <Portal name={inside ? store.name : "Giftd for makers"} links={links} note={note}><Gate why="Use the account you want your store to belong to.">{inside ? children : <ApplyForm />}</Gate></Portal>;
}

export const PartnerOverview = () => {
  const { store } = useAuth();
  return <Overview store={store!.id} tiles={(s) => [
    { title: "Needs you", tiles: [{ name: "New requests", value: s.new_requests, href: "/partner/requests", hot: s.new_requests > 0 }, { name: "In discussion", value: s.discussing, href: "/partner/requests" }, { name: "New orders", value: s.new_orders, href: "/partner/orders", hot: s.new_orders > 0 }, { name: "Being made", value: s.making, href: "/partner/orders" }] },
    { title: "Last 30 days", tiles: monthTiles(s, "/partner/orders") },
    { title: "Your store", tiles: [{ name: "Quotes waiting for the buyer", value: s.quoted, href: "/partner/requests" }, { name: "Pieces on sale", value: s.live_pieces, href: "/partner/pieces" }] },
  ]} />;
};

export function PartnerRequests() {
  const { selling, reloadChats } = useAuth();
  const openId = useSearchParams().get("request") ?? "";
  if (!selling.length) return <><h1 className="big">Requests</h1><div className="empty"><Icon name="chat" /><h2>No requests yet</h2><p>Buyers write to you here when they want something personalised.</p><Link href="/partner/pieces" className="btn solid go">See your pieces</Link></div></>;
  return <><h1 className="big">Requests</h1><Inbox list={selling} side="seller" base="/partner/requests" openId={openId} onChange={reloadChats} /></>;
}
export const PartnerOrders = () => { const { store } = useAuth(); return <><h1 className="big">Orders</h1><OrderList side="seller" by={{ column: "store_id", id: store!.id }} /></>; };
export const PartnerPieces = () => <PieceList storeId={useAuth().store!.id} />;
export const PartnerStories = () => <StoryList store={useAuth().store!} />;
