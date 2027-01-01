"use client";
import Link from "next/link";
import { requestWords, type RequestRow } from "@/lib/types";
import { unreadFor } from "./auth";
import { Thread, type Side } from "./thread";

/** A list of conversations beside the open one. Which one is open lives in the address. */
export function Inbox({ list, side, base, openId, onChange }: { list: RequestRow[]; side: Side; base: string; openId: string; onChange: () => Promise<unknown> }) {
  const open = list.find((r) => r.id === openId);
  return (
    <div className="inbox" data-open={!!open}>
      <nav className="chats" aria-label="Conversations">
        {list.map((r) => {
          const unread = side !== "admin" && unreadFor(r, side);
          return (
            <Link key={r.id} href={`${base}?request=${r.id}`} aria-current={r.id === openId ? "page" : undefined} data-unread={unread} scroll={false}>
              <span><b>{r.title}</b><small className="status" data-status={r.status}>{requestWords[r.status]}</small></span>
              <small>{side === "buyer" ? r.store_name : side === "seller" ? r.buyer_name : `${r.buyer_name} and ${r.store_name}`}</small>
              <small className="last">{unread && <span className="sr">Unread: </span>}{r.last_text}</small>
            </Link>
          );
        })}
      </nav>
      <div>
        {open ? <><Link href={base} className="back">All conversations</Link><Thread key={open.id} request={open} side={side} onChange={onChange} /></> : <p className="pick-one muted">{openId ? "This conversation is not available." : "Choose a conversation to read it."}</p>}
      </div>
    </div>
  );
}
