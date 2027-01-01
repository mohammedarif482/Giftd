"use client";
import Link from "next/link";
import { useState } from "react";
import { img, rupees } from "@/lib/data";
import { call, db, rows } from "@/lib/supabase";
import { orderColumns, orderWords, when, type OrderRow, type OrderStatus } from "@/lib/types";
import { useLive, useRows } from "@/lib/use-rows";
import { Gate, useAuth } from "./auth";
import { Confirm } from "./dialog";
import { useAct } from "./shop";
import { Icon } from "./ui";
import type { Side } from "./thread";

const nextStep: Partial<Record<OrderStatus, { to: OrderStatus; name: string }>> = {
  placed: { to: "making", name: "Start making" }, making: { to: "dispatched", name: "Mark as dispatched" }, dispatched: { to: "delivered", name: "Mark as delivered" },
};

function Order({ order, side, onChange }: { order: OrderRow; side: Side; onChange: () => Promise<unknown> }) {
  const { busy, error, act } = useAct();
  const [asking, setAsking] = useState(false);
  const set = (status: OrderStatus) => act(async () => { await call("set_order_status", { p_order: order.id, p_status: status }); await onChange(); }, `Order ${order.number} is ${orderWords[status].toLowerCase()}`);
  const next = side !== "buyer" && nextStep[order.status];
  const canCancel = order.status === "placed" || (side !== "buyer" && order.status === "making");
  const chat = order.request_id && `${side === "buyer" ? "/messages" : side === "seller" ? "/partner/requests" : "/admin/requests"}?request=${order.request_id}`;
  return (
    <article className="order panel">
      <header><div><h2>Order {order.number}</h2><p className="muted">{when(order.created_at)}{side !== "seller" && `, ${order.store_name}`}</p></div><span className="status" data-status={order.status}>{orderWords[order.status]}</span></header>
      <ul>
        {order.order_items.map((i) => (
          <li key={i.id}>{i.image && <img src={img(i.image)} alt="" />}
            <span><b>{i.name}</b><small>{[...Object.values(i.choice), `${i.qty} × ${rupees(i.unit_price)}`].join(", ")}</small>{i.details && <small className="quote-details">{i.details}</small>}</span>
            <b>{rupees(i.unit_price * i.qty)}</b>
          </li>
        ))}
      </ul>
      <p className="sum"><span>Total</span><b>{rupees(order.total)}</b></p>
      <address>{order.name}, <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`}>{order.phone}</a><br />{order.address}, {order.pin}</address>
      {(next || canCancel || chat) && (
        <div className="btns">
          {next && <button type="button" className="btn solid go" disabled={busy} onClick={() => set(next.to)}>{next.name}</button>}
          {chat && <Link href={chat} className="btn line"><Icon name="chat" />Open the chat</Link>}
          {canCancel && <button type="button" className="btn line" disabled={busy} onClick={() => setAsking(true)}>Cancel order</button>}
        </div>
      )}
      {asking && <Confirm title={`Cancel order ${order.number}?`} text="This can’t be undone." yes="Cancel order" no="Keep it" busy={busy} error={error} onClose={() => setAsking(false)} onYes={async () => { if (await set("cancelled")) setAsking(false); }} />}
    </article>
  );
}

const shows = [{ id: "open", name: "In progress", of: ["placed", "making", "dispatched"] }, { id: "done", name: "Delivered", of: ["delivered"] }, { id: "cancelled", name: "Cancelled", of: ["cancelled"] }];

/** Orders for a buyer, a store, or for an admin all of them */
export function OrderList({ side, by }: { side: Side; by?: { column: "buyer_id" | "store_id"; id: string } }) {
  const [show, setShow] = useState("open");
  const [limit, setLimit] = useState(30);
  const of = shows.find((s) => s.id === show)!.of;
  const { data, error, reload } = useRows<OrderRow[]>(`orders-${side}-${by?.id}-${show}-${limit}`, () => {
    let q = db().from("orders").select(orderColumns).in("status", of).order("created_at", { ascending: false }).limit(limit + 1);
    if (by) q = q.eq(by.column, by.id);
    return rows<OrderRow[]>(q);
  });
  useLive([{ table: "orders", ...(by && { filter: `${by.column}=eq.${by.id}` }) }], reload);
  return (
    <>
      <div className="seg" role="group" aria-label="Show">{shows.map((s) => <button type="button" key={s.id} aria-pressed={show === s.id} onClick={() => { setShow(s.id); setLimit(30); }}>{s.name}</button>)}</div>
      {error && <p className="error" role="alert">{error}</p>}
      {!data ? !error && <div className="wait" aria-busy="true" /> : data.length === 0 ? <div className="empty"><Icon name="orders" /><h2>{show === "open" ? "No orders in progress" : show === "done" ? "Nothing delivered yet" : "No cancelled orders"}</h2></div> : (
        <div className="orders">{data.slice(0, limit).map((o) => <Order key={o.id} order={o} side={side} onChange={reload} />)}</div>
      )}
      {data && data.length > limit && <button type="button" className="btn line" onClick={() => setLimit(limit + 30)}>Show more</button>}
    </>
  );
}

function Mine() {
  const { user } = useAuth();
  return <><h1 className="big">Orders</h1><OrderList side="buyer" by={{ column: "buyer_id", id: user!.id }} /></>;
}
export const MyOrdersView = () => <main className="wrap page orders-page"><Gate why="Your orders are kept with your account."><Mine /></Gate></main>;
